// Esborrany d'entrada del palmarès per a una edició a partir dels resultats
// (snapshot JSON → API Sportmaniacs). Només llegeix i imprimeix JSON per stdout:
// no escriu a Sanity ni modifica src/data/palmares.json.
// Ús: node scripts/palmares-edicio.mjs 2026   (o npm run palmares:edicio 2026)

import { createClient } from '@sanity/client';
import { buildSync } from 'esbuild';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const projectId = process.env.PUBLIC_SANITY_PROJECT_ID ?? 'e497m7tn';
const dataset = process.env.PUBLIC_SANITY_DATASET ?? 'production';
const client = createClient({ projectId, dataset, apiVersion: '2026-01-01', useCdn: false });

const normNom = (nom) => (nom ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const TEMPS_RE = /^\d{2}:\d{2}:\d{2}$/;
const slug = (nom) =>
  (nom ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function aRoma(num) {
  const valors = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const lletres = ['M', 'CM', 'D', 'CD', 'C', 'XC', 'L', 'XL', 'X', 'IX', 'V', 'IV', 'I'];
  let n = num;
  let sortida = '';
  for (let i = 0; i < valors.length; i++) {
    while (n >= valors[i]) {
      sortida += lletres[i];
      n -= valors[i];
    }
  }
  return sortida;
}

const filtreAny =
  process.argv.find((a) => a.startsWith('--any='))?.split('=')[1] ??
  process.argv.slice(2).find((a) => /^\d{4}$/.test(a));

if (!filtreAny) {
  console.error('Indica un any: node scripts/palmares-edicio.mjs 2026');
  process.exit(1);
}
const any = Number(filtreAny);

const edicio = await client.fetch(
  `*[_type == "edicio" && any == $any][0]{
    any,
    resultatsEvents[]{nom, eventId},
    resultatsSnapshots[]{nom, actualitzat, "dadesUrl": dades.asset->url}
  }`,
  { any },
);

if (!edicio) {
  console.error(`No hi ha cap edició ${any} a Sanity.`);
  process.exit(1);
}

// Reutilitza el descàrrega de Sportmaniacs de src/lib/resultats.ts
const bundle = join(tmpdir(), `resultats-palmares-${Date.now()}.cjs`);
buildSync({
  entryPoints: [join(root, 'src', 'lib', 'resultats.ts')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: bundle,
  logLevel: 'error',
});
const { obteClassificacio } = await import(pathToFileURL(bundle).href);

async function baixaSnapshot(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const j = await res.json();
    if (!j || !Array.isArray(j.masculina) || !Array.isArray(j.femenina)) return null;
    return j;
  } catch {
    return null;
  }
}

const distancies = new Map();
for (const ev of edicio.resultatsEvents ?? []) {
  const clau = normNom(ev.nom ?? ev.eventId);
  if (!clau) continue;
  const actual = distancies.get(clau) ?? { nom: ev.nom ?? ev.eventId ?? '' };
  actual.ev = ev;
  if (ev.nom) actual.nom = ev.nom;
  distancies.set(clau, actual);
}
for (const s of edicio.resultatsSnapshots ?? []) {
  const clau = normNom(s.nom);
  if (!clau) continue;
  const actual = distancies.get(clau) ?? { nom: s.nom ?? '' };
  actual.snap = s;
  distancies.set(clau, actual);
}

const proves = [];
for (const [clau, d] of distancies) {
  let cls = d.snap?.dadesUrl ? await baixaSnapshot(d.snap.dadesUrl) : null;
  if (!cls && d.ev?.eventId) cls = await obteClassificacio(d.ev.eventId);
  if (!cls) {
    console.error(`Sense classificació per a ${d.nom || clau}; s'omet.`);
    continue;
  }
  const podis = { M: [], F: [] };
  for (const [genere, files] of [
    ['M', cls.masculina],
    ['F', cls.femenina],
  ]) {
    for (const fila of files.slice(0, 3)) {
      podis[genere].push({
        pos: podis[genere].length + 1,
        corredorId: slug(fila.nom),
        nom: fila.nom,
        temps: TEMPS_RE.test(fila.temps ?? '') ? fila.temps : null,
      });
    }
  }
  if (podis.M.length === 0 && podis.F.length === 0) continue;
  const etiqueta = d.nom || 'Distància';
  proves.push({
    id: `${any}-${slug(etiqueta) || clau}`,
    etiqueta,
    tipus: 'oficial',
    nota: null,
    comptaRanking: true,
    podis,
  });
}

const esborrany = { any, roma: aRoma(any - 2007), proves };
console.log(JSON.stringify(esborrany, null, 2));
