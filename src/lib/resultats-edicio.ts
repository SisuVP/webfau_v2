// Càrrega i normalització de resultats per edició (en build).
// Cada pàgina d'edició processa només les seves dades; l'índex només
// consulta les metadades, sense baixar cap classificació.
import { sanity, queries } from './sanity';
import { obteClassificacio, normNom, type Classificacio, type FilaResultat } from './resultats';
import { urlExternaSegura, urlIframePermesa } from './seguretat';

export type EventRes = { nom?: string; eventId?: string };
export type SnapRes = { nom?: string; actualitzat?: string; dadesUrl?: string };
export type EnllacResultats = { titol?: string; url: string };
export type FontResultats = 'json' | 'api';
export type Categoria = 'general' | 'masculina' | 'femenina';

export const CATEGORIES: { id: Categoria; curta: string; sencera: string }[] = [
  { id: 'general', curta: 'General', sencera: 'General' },
  { id: 'masculina', curta: 'Masc.', sencera: 'Masculina' },
  { id: 'femenina', curta: 'Fem.', sencera: 'Femenina' },
];

export type TaulaEvent = {
  /** Nom tal com arriba de Sanity ("24 km") */
  nom: string;
  /** Clau estable per a l'URL (?dist=24km) */
  clau: string;
  eventId: string;
  font: FontResultats;
  dataRef: string;
  fontNom: string;
  enllac: string;
  total: number;
  /** Dorsal → posició relativa per gènere ("1 M", "8 F") */
  genere: Record<string, string>;
  files: Record<Categoria, FilaResultat[]>;
};

export type EdicioResultats = {
  any: number;
  estat?: string;
  data?: string;
  /** Ja s'ha disputat (mateix criteri que la home: dia de la cursa a les 12:00) */
  passada: boolean;
  embedSegur?: string;
  linksSegurs: EnllacResultats[];
  /** Noms de les distàncies conegudes, sense baixar classificacions */
  distancies: string[];
  teDades: boolean;
  /** Només s'omple a la pàgina de l'edició */
  taules: TaulaEvent[];
};

type EdicioSanity = {
  any: number;
  estat?: string;
  data?: string;
  resultatsEmbed?: string;
  resultatsMode?: string;
  resultatsFontNom?: string;
  resultatsEvents?: EventRes[];
  resultatsSnapshots?: SnapRes[];
  resultatsLinks?: { titol?: string; url?: string }[];
};

const fmtData = (iso: string) =>
  new Date(iso).toLocaleDateString('ca-ES', { day: 'numeric', month: 'numeric', year: 'numeric' });

/** Data de referència per a les dades que venen de l'API (no porten data pròpia). */
const dataAvui = () =>
  new Date().toLocaleDateString('ca-ES', { day: 'numeric', month: 'numeric', year: 'numeric' });

/** Clau d'URL d'una distància, única dins de l'edició. */
function slugDistancia(nom: string, usades: Set<string>): string {
  const base = normNom(nom) || 'distancia';
  let clau = base;
  let i = 2;
  while (usades.has(clau)) clau = `${base}-${i++}`;
  usades.add(clau);
  return clau;
}

/** Metadades de totes les edicions. No baixa cap classificació. */
export async function carregaEdicions(): Promise<EdicioResultats[]> {
  const edicions = await sanity.fetch<EdicioSanity[]>(queries.edicionsResultats);
  const ara = Date.now();

  return edicions.map((e) => {
    const embedSegur = urlIframePermesa(e.resultatsEmbed, `resultats ${e.any}`) ?? undefined;
    const linksSegurs = (e.resultatsLinks ?? [])
      .map((l): EnllacResultats => ({
        titol: l.titol,
        url: urlExternaSegura(l.url, `resultats ${e.any}`) ?? '',
      }))
      .filter((l) => l.url !== '');

    // Unió de distàncies per nom normalitzat: events (API) i snapshots (JSON)
    // poden no coincidir, però han de sortir una sola vegada.
    const noms = new Map<string, string>();
    for (const ev of e.resultatsEvents ?? []) {
      const clau = normNom(ev.nom ?? ev.eventId);
      if (clau && !noms.has(clau)) noms.set(clau, ev.nom ?? ev.eventId ?? '');
    }
    for (const s of e.resultatsSnapshots ?? []) {
      const clau = normNom(s.nom);
      if (clau && !noms.has(clau)) noms.set(clau, s.nom ?? '');
    }
    const distancies = [...noms.values()].filter(Boolean);

    return {
      any: e.any,
      estat: e.estat,
      data: e.data,
      passada: !e.data || ara >= new Date(`${e.data}T12:00:00`).getTime(),
      embedSegur,
      linksSegurs,
      distancies,
      teDades: !!embedSegur || linksSegurs.length > 0 || distancies.length > 0,
      taules: [],
    };
  });
}

/**
 * Classificacions d'una edició, amb cascada per distància: snapshot JSON → API.
 * Si una distància no dona cap resultat, simplement no apareix.
 */
export async function carregaTaulesEdicio(edicio: EdicioResultats): Promise<TaulaEvent[]> {
  const crua = (await sanity.fetch<EdicioSanity[]>(queries.edicionsResultats)).find(
    (e) => e.any === edicio.any,
  );
  if (!crua) return [];

  const mode = crua.resultatsMode ?? 'auto';
  if (mode === 'iframe') return [];
  const vies: FontResultats[] = mode === 'auto' ? ['json', 'api'] : [mode as FontResultats];

  const distancies = new Map<string, { nom: string; ev?: EventRes; snap?: SnapRes }>();
  for (const ev of crua.resultatsEvents ?? []) {
    const clau = normNom(ev.nom ?? ev.eventId);
    if (!clau) continue;
    const actual = distancies.get(clau) ?? { nom: ev.nom ?? ev.eventId ?? '' };
    actual.ev = ev;
    if (ev.nom) actual.nom = ev.nom;
    distancies.set(clau, actual);
  }
  for (const s of crua.resultatsSnapshots ?? []) {
    const clau = normNom(s.nom);
    if (!clau) continue;
    const actual = distancies.get(clau) ?? { nom: s.nom ?? '' };
    actual.snap = s;
    distancies.set(clau, actual);
  }

  const taules: TaulaEvent[] = [];
  const clausUsades = new Set<string>();

  for (const [clauDist, d] of distancies) {
    let cls: Classificacio | null = null;
    let font: FontResultats = 'json';
    let dataRef = '';

    for (const via of vies) {
      if (via === 'json') {
        if (d.snap?.dadesUrl) {
          const c = await baixaSnapshot(d.snap.dadesUrl);
          if (c) {
            cls = c;
            font = 'json';
            dataRef = d.snap.actualitzat ? fmtData(d.snap.actualitzat) : dataAvui();
          }
        }
      } else if (d.ev?.eventId) {
        const c = await obteClassificacio(d.ev.eventId);
        if (c) {
          cls = c;
          font = 'api';
          dataRef = dataAvui();
        }
      }
      if (cls) break;
    }
    if (!cls) continue;

    const genere: Record<string, string> = {};
    for (const f of cls.masculina) genere[f.dorsal] = `${f.pos} M`;
    for (const f of cls.femenina) genere[f.dorsal] = `${f.pos} F`;

    taules.push({
      nom: d.nom || 'General',
      clau: slugDistancia(d.nom || `distancia-${clauDist}`, clausUsades),
      eventId: d.ev?.eventId ?? '',
      font,
      dataRef,
      fontNom: crua.resultatsFontNom ?? 'Sportmaniacs',
      enllac: urlIframePermesa(crua.resultatsEmbed, `resultats ${edicio.any}`) ?? '',
      total: cls.total,
      genere,
      files: { general: cls.general, masculina: cls.masculina, femenina: cls.femenina },
    });
  }

  return taules;
}

async function baixaSnapshot(url: string): Promise<Classificacio | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const j = await res.json();
    if (!j || !Array.isArray(j.general) || !Array.isArray(j.masculina) || !Array.isArray(j.femenina)) {
      return null;
    }
    return j as Classificacio;
  } catch {
    return null;
  }
}

/** Files compactes per al client: [pos, dorsal, nom, club, temps]. */
export type FilaCompacta = [number, string, string, string, string];
export const compacta = (files: FilaResultat[]): FilaCompacta[] =>
  files.map((f) => [f.pos, f.dorsal, f.nom, f.club, f.temps]);

/**
 * Dades que es passen al client: només les categories que no són a l'HTML.
 * La general ja ve renderitzada a la pàgina (SEO i funcionament sense JS).
 */
export function dadesClient(taules: TaulaEvent[]): string {
  const dades: Record<string, { m?: FilaCompacta[]; f?: FilaCompacta[] }> = {};
  for (const t of taules) {
    dades[t.clau] = {
      m: t.files.masculina.length ? compacta(t.files.masculina) : undefined,
      f: t.files.femenina.length ? compacta(t.files.femenina) : undefined,
    };
  }
  // `<` escapat perquè el JSON no pugui tancar el <script> que el conté.
  return JSON.stringify(dades).replace(/</g, '\\u003c');
}
