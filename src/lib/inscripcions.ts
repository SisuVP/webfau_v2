// Estat de les inscripcions d'una edició, calculat en build a partir de les
// dates i les URL configurades a Sanity. Els canvis de data requereixen rebuild
// (publicació a Sanity o rebuild programat).
import { urlExternaSegura, urlIframePermesa } from './seguretat';

export type EstatInscripcions =
  | 'cursa-passada'
  | 'propera'
  | 'tancada'
  | 'oberta'
  | 'desconegut';

export type ConfigInscripcions = {
  any?: number;
  /** Data de la cursa (YYYY-MM-DD) */
  data?: string | null;
  /** Enllaç directe al proveïdor (p. ex. CronoCheck) */
  inscripcionsUrl?: string | null;
  /** Inici del període d'inscripcions (ISO datetime amb zona) */
  inscripcionsInici?: string | null;
  /** Fi del període d'inscripcions (ISO datetime amb zona) */
  inscripcionsFi?: string | null;
  /** URL opcional de l'iframe si difereix de l'enllaç directe */
  inscripcionsEmbedUrl?: string | null;
};

export type InfoInscripcions = {
  estat: EstatInscripcions;
  url: string | null;
  embedUrl: string | null;
  inici: Date | null;
  fi: Date | null;
  dataCursa: Date | null;
};

function dataValida(valor?: string | null): Date | null {
  if (!valor) return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function estatInscripcions(
  ed: ConfigInscripcions,
  ara: Date = new Date(),
): InfoInscripcions {
  const inici = dataValida(ed.inscripcionsInici);
  const fi = dataValida(ed.inscripcionsFi);
  // Mateix criteri que la resta de la web: la cursa acaba el mateix dia a les 12:00.
  const dataCursa = ed.data ? dataValida(`${ed.data}T12:00:00`) : null;
  const urlExterna = urlExternaSegura(ed.inscripcionsUrl, `inscripcions ${ed.any ?? ''}`.trim());
  const url = urlExterna?.startsWith('https://') ? urlExterna : null;
  const embedUrl =
    urlIframePermesa(ed.inscripcionsEmbedUrl ?? ed.inscripcionsUrl, `inscripcions ${ed.any ?? ''}`.trim()) ?? null;
  const base = { url, embedUrl, inici, fi, dataCursa };

  if (dataCursa && ara.getTime() >= dataCursa.getTime()) {
    return { estat: 'cursa-passada', ...base };
  }
  // Si la data d'inici és futura, ja podem anunciar quan s'obriran les
  // inscripcions encara que l'URL del proveïdor no estigui configurada.
  if (inici && ara.getTime() < inici.getTime()) return { estat: 'propera', ...base };
  // Sense URL ni formulari no inventem cap estat obert o tancat.
  if (!url && !embedUrl) return { estat: 'desconegut', ...base };
  if (fi && ara.getTime() > fi.getTime()) return { estat: 'tancada', ...base };
  // Amb data d'inici i (opcionalment) de fi dins del període.
  if (inici && ara.getTime() >= inici.getTime()) return { estat: 'oberta', ...base };
  return { estat: 'desconegut', ...base };
}

const fmtDiaMesAny = new Intl.DateTimeFormat('ca-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Madrid',
});

const fmtHoraMinut = new Intl.DateTimeFormat('ca-ES', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Europe/Madrid',
});

const fmtDataHora = new Intl.DateTimeFormat('ca-ES', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Europe/Madrid',
});

const fmtDataCursa = new Intl.DateTimeFormat('ca-ES', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formataDataHora(data: Date | null): string {
  if (!data) return '';
  // Si l'hora és exactament mitjanit (data sense hora concreta), mostrem
  // només el dia perquè el missatge quedi net ("1 de març de 2027").
  return fmtHoraMinut.format(data) === '00:00'
    ? fmtDiaMesAny.format(data)
    : `${fmtDiaMesAny.format(data)}, a les ${fmtDataHora.format(data)}`;
}

export function formataDataCursa(data?: string | null): string {
  if (!data) return '';
  const d = dataValida(`${data}T12:00:00Z`);
  return d ? fmtDataCursa.format(d) : '';
}
