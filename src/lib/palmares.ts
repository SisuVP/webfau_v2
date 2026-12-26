// Dades, validació i càlcul del rànquing de podis del palmarès.
// La font és `src/data/palmares.json` (transcrit literalment dels PDF de docs/).
import dadesJson from '../data/palmares.json';
import referenciaJson from '../data/ranking-referencia.json';

export type Genere = 'M' | 'F';
export type TipusProva = 'oficial' | 'virtual' | 'provisional' | 'sense-dades';

export type Podi = {
  pos: 1 | 2 | 3;
  corredorId?: string;
  nom?: string;
  temps?: string | null;
  pendent?: boolean;
};

export type Prova = {
  id: string;
  etiqueta: string;
  tipus: TipusProva;
  nota: string | null;
  comptaRanking: boolean;
  podis: Record<Genere, Podi[]>;
};

export type Edicio = {
  any: number;
  roma: string;
  proves: Prova[];
};

export type DadesPalmares = {
  corredors: Record<string, string>;
  edicions: Edicio[];
};

export type FilaRanking = {
  posicio: number;
  corredorId: string;
  nom: string;
  podis: number;
  detall: string[];
};

type FilaReferencia = {
  posicio: number;
  nom: string;
  podis: number;
  detall: string[];
};

type Referencia = {
  finsA: number;
  masculi: FilaReferencia[];
  femeni: FilaReferencia[];
};

const dades = dadesJson as unknown as DadesPalmares;
const referencia = referenciaJson as unknown as Referencia;

const TIPUS: TipusProva[] = ['oficial', 'virtual', 'provisional', 'sense-dades'];
const TEMPS_RE = /^\d{2}:\d{2}:\d{2}$/;
const ORDINAL: Record<Genere, Record<number, string>> = {
  M: { 1: '1r', 2: '2n', 3: '3r' },
  F: { 1: '1a', 2: '2a', 3: '3a' },
};
const collator = new Intl.Collator('ca', { sensitivity: 'base' });

function detallPodi(any: number, prova: Prova, podi: Podi, genere: Genere): string {
  const posicio = ORDINAL[genere][podi.pos];
  return prova.tipus === 'virtual'
    ? `${any}* · ${posicio}`
    : `${any} · ${prova.etiqueta} · ${posicio}`;
}

type Acumulat = {
  corredorId: string;
  podis: number;
  primers: number;
  segons: number;
  detalls: { any: number; virtual: boolean; text: string }[];
};

function calculaRankingIntern(genere: Genere, finsA?: number): FilaRanking[] {
  const acumulats = new Map<string, Acumulat>();

  for (const edicio of dades.edicions) {
    if (finsA !== undefined && edicio.any > finsA) continue;
    for (const prova of edicio.proves) {
      if (!prova.comptaRanking) continue;
      for (const podi of prova.podis[genere]) {
        if (podi.pendent || !podi.corredorId) continue;
        const actual =
          acumulats.get(podi.corredorId) ??
          { corredorId: podi.corredorId, podis: 0, primers: 0, segons: 0, detalls: [] };
        actual.podis += 1;
        if (podi.pos === 1) actual.primers += 1;
        if (podi.pos === 2) actual.segons += 1;
        actual.detalls.push({
          any: edicio.any,
          virtual: prova.tipus === 'virtual',
          text: detallPodi(edicio.any, prova, podi, genere),
        });
        acumulats.set(podi.corredorId, actual);
      }
    }
  }

  const ordenats = [...acumulats.values()].sort(
    (a, b) =>
      b.podis - a.podis ||
      b.primers - a.primers ||
      b.segons - a.segons ||
      collator.compare(dades.corredors[a.corredorId] ?? '', dades.corredors[b.corredorId] ?? ''),
  );

  return ordenats.slice(0, 20).map((fila, index) => ({
    posicio: index + 1,
    corredorId: fila.corredorId,
    nom: dades.corredors[fila.corredorId],
    podis: fila.podis,
    detall: fila.detalls
      .sort((a, b) => a.any - b.any || Number(a.virtual) - Number(b.virtual) || a.text.localeCompare(b.text, 'ca'))
      .map((d) => d.text),
  }));
}

function comparaReferencia(genere: Genere, files: FilaRanking[], esperat: FilaReferencia[]): string[] {
  const errors: string[] = [];
  if (files.length !== esperat.length) {
    errors.push(`El rànquing ${genere} té ${files.length} files i la referència en té ${esperat.length}`);
  }
  const max = Math.max(files.length, esperat.length);
  for (let i = 0; i < max; i++) {
    const a = files[i];
    const b = esperat[i];
    if (!a || !b) {
      errors.push(`Fila ${i + 1} del rànquing ${genere}: falta en una de les dues bandes`);
      continue;
    }
    if (a.nom !== b.nom || a.podis !== b.podis || JSON.stringify(a.detall) !== JSON.stringify(b.detall)) {
      errors.push(
        `Fila ${i + 1} del rànquing ${genere} no coincideix amb el PDF: calculat ${JSON.stringify({ nom: a.nom, podis: a.podis, detall: a.detall })}; esperat ${JSON.stringify(b)}`,
      );
    }
  }
  return errors;
}

export function validaPalmares(): void {
  const errors: string[] = [];
  const { edicions, corredors } = dades;

  if (!edicions || !Array.isArray(edicions) || edicions.length === 0) {
    errors.push('No hi ha edicions a les dades del palmarès');
  }
  if (!corredors || typeof corredors !== 'object') {
    errors.push('Falta el mapa de corredors');
  } else {
    for (const [id, nom] of Object.entries(corredors)) {
      if (!id || typeof nom !== 'string' || nom.trim() === '') {
        errors.push(`Corredor invàlid al mapa: ${JSON.stringify(id)}`);
      }
    }
  }

  const anys = new Set<number>();
  const idsProves = new Set<string>();
  for (const edicio of edicions ?? []) {
    if (!Number.isInteger(edicio.any)) errors.push(`Edició amb any invàlid: ${JSON.stringify(edicio.any)}`);
    if (anys.has(edicio.any)) errors.push(`Edició duplicada: ${edicio.any}`);
    anys.add(edicio.any);
    if (!edicio.roma || typeof edicio.roma !== 'string') errors.push(`Edició ${edicio.any}: falta el número romà`);
    if (!Array.isArray(edicio.proves) || edicio.proves.length === 0) {
      errors.push(`Edició ${edicio.any}: no té proves`);
      continue;
    }
    for (const prova of edicio.proves) {
      const ref = `Edició ${edicio.any} / ${prova.id ?? '?'}`;
      if (!prova.id || typeof prova.id !== 'string') errors.push(`${ref}: falta l'id`);
      else if (idsProves.has(prova.id)) errors.push(`${ref}: id de prova duplicat`);
      else idsProves.add(prova.id);
      if (!prova.etiqueta || typeof prova.etiqueta !== 'string') errors.push(`${ref}: falta l'etiqueta`);
      if (!TIPUS.includes(prova.tipus)) errors.push(`${ref}: tipus de prova invàlid (${String(prova.tipus)})`);
      if (prova.nota !== null && typeof prova.nota !== 'string') errors.push(`${ref}: nota invàlida`);
      if (typeof prova.comptaRanking !== 'boolean') errors.push(`${ref}: comptaRanking ha de ser booleà`);
      if ((prova.tipus === 'sense-dades' || prova.tipus === 'provisional') && prova.comptaRanking) {
        errors.push(`${ref}: una prova ${prova.tipus} no pot comptar per al rànquing`);
      }
      if ((prova.tipus === 'oficial' || prova.tipus === 'virtual') && !prova.comptaRanking) {
        errors.push(`${ref}: una prova ${prova.tipus} ha de comptar per al rànquing`);
      }
      for (const genere of ['M', 'F'] as Genere[]) {
        const podis = prova.podis?.[genere];
        if (!Array.isArray(podis)) {
          errors.push(`${ref} (${genere}): falten els podis`);
          continue;
        }
        if (prova.tipus === 'sense-dades') {
          if (podis.length !== 0) errors.push(`${ref} (${genere}): una prova sense dades no pot tenir podis`);
          continue;
        }
        if (podis.length !== 3) errors.push(`${ref} (${genere}): ha de tenir 3 posicions`);
        const posicions = new Set<number>();
        for (const podi of podis) {
          const r = `${ref} (${genere}) posició ${podi.pos}`;
          if (![1, 2, 3].includes(podi.pos)) errors.push(`${r}: posició invàlida`);
          if (posicions.has(podi.pos)) errors.push(`${r}: posició duplicada`);
          posicions.add(podi.pos);
          if (podi.temps !== null && podi.temps !== undefined && !TEMPS_RE.test(String(podi.temps))) {
            errors.push(`${r}: temps amb format invàlid (${String(podi.temps)})`);
          }
          if (podi.pendent) {
            if (podi.nom || podi.corredorId) errors.push(`${r}: una posició pendent no pot tenir nom ni corredor`);
          } else {
            if (!podi.nom || typeof podi.nom !== 'string') errors.push(`${r}: falta el nom`);
            if (!podi.corredorId || typeof podi.corredorId !== 'string') {
              errors.push(`${r}: falta corredorId`);
            } else if (!corredors || !(podi.corredorId in corredors)) {
              errors.push(`${r}: corredorId desconegut (${podi.corredorId})`);
            }
          }
        }
        for (const pos of [1, 2, 3]) {
          if (!posicions.has(pos)) errors.push(`${ref} (${genere}): falta la posició ${pos}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Palmarès amb dades invàlides:\n- ${errors.join('\n- ')}`);
  }

  if (!referencia || !Array.isArray(referencia.masculi) || !Array.isArray(referencia.femeni)) {
    throw new Error('El fitxer de referència del rànquing no té el format esperat');
  }
  errors.push(...comparaReferencia('M', calculaRankingIntern('M', referencia.finsA), referencia.masculi));
  errors.push(...comparaReferencia('F', calculaRankingIntern('F', referencia.finsA), referencia.femeni));
  if (errors.length > 0) {
    throw new Error(`El rànquing calculat no coincideix amb la referència del PDF:\n- ${errors.join('\n- ')}`);
  }
}

export function carregaPalmares(): { edicions: Edicio[]; corredors: Record<string, string> } {
  validaPalmares();
  return {
    edicions: [...dades.edicions].sort((a, b) => b.any - a.any),
    corredors: dades.corredors,
  };
}

export function calculaRanking(genere: Genere, finsA?: number): FilaRanking[] {
  validaPalmares();
  return calculaRankingIntern(genere, finsA);
}
