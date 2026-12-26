// Dades i validació del palmarès i del rànquing de podis.
// Les dues fonts són transcripcions literals dels PDF de docs/:
// - src/data/palmares.json (podis per edició i distància)
// - src/data/ranking.json (top 20 de podis)
import dadesJson from '../data/palmares.json';
import rankingJson from '../data/ranking.json';

export type Genere = 'M' | 'F';
export type TipusProva = 'oficial' | 'virtual' | 'provisional' | 'sense-dades';

export type Podi = {
  pos: 1 | 2 | 3;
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
  edicions: Edicio[];
};

export type FilaRanking = {
  posicio: number;
  nom: string;
  podis: number;
  detall: string[];
};

export type DadesRanking = {
  masculi: FilaRanking[];
  femeni: FilaRanking[];
};

const dades = dadesJson as unknown as DadesPalmares;
const ranking = rankingJson as unknown as DadesRanking;

const TIPUS: TipusProva[] = ['oficial', 'virtual', 'provisional', 'sense-dades'];
const TEMPS_RE = /^\d{2}:\d{2}:\d{2}$/;

export function validaPalmares(): void {
  const errors: string[] = [];
  const { edicions } = dades;

  if (!edicions || !Array.isArray(edicions) || edicions.length === 0) {
    errors.push('No hi ha edicions a les dades del palmarès');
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
            if (podi.nom) errors.push(`${r}: una posició pendent no pot tenir nom`);
          } else if (!podi.nom || typeof podi.nom !== 'string') {
            errors.push(`${r}: falta el nom`);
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
}

export function validaRanking(): void {
  const errors: string[] = [];
  for (const [clau, nom] of [
    ['masculi', 'masculí'],
    ['femeni', 'femení'],
  ] as const) {
    const files = ranking[clau];
    if (!Array.isArray(files) || files.length !== 20) {
      errors.push(`Rànquing ${nom}: ha de tenir 20 files`);
      continue;
    }
    files.forEach((fila, index) => {
      const ref = `Rànquing ${nom}, fila ${index + 1}`;
      if (fila.posicio !== index + 1) errors.push(`${ref}: la posició ha de ser ${index + 1}`);
      if (!fila.nom || typeof fila.nom !== 'string' || fila.nom.trim() === '') errors.push(`${ref}: falta el nom`);
      if (!Number.isInteger(fila.podis) || fila.podis < 1) errors.push(`${ref}: total de podis invàlid`);
      if (!Array.isArray(fila.detall) || fila.detall.length !== fila.podis) {
        errors.push(`${ref}: el detall ha de tenir tantes entrades com podis`);
      } else if (fila.detall.some((d) => typeof d !== 'string' || d.trim() === '')) {
        errors.push(`${ref}: hi ha cap entrada de detall buida`);
      }
    });
  }
  if (errors.length > 0) {
    throw new Error(`Rànquing amb dades invàlides:\n- ${errors.join('\n- ')}`);
  }
}

export function carregaPalmares(): { edicions: Edicio[] } {
  validaPalmares();
  return {
    edicions: [...dades.edicions].sort((a, b) => b.any - a.any),
  };
}

export function carregaRanking(): DadesRanking {
  validaRanking();
  return {
    masculi: ranking.masculi,
    femeni: ranking.femeni,
  };
}
