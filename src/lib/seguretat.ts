// Ajudes per renderitzar contingut provinent del CMS de forma segura.
// No fem servir cap dependència externa: només escapament d'atributs i
// validació d'URLs amb l'API URL del navegador/Node.

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Escapa text o valors que s'interpolen dins d'HTML o d'un atribut. */
export function escapaHtml(valor: unknown): string {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

export const escapaAtribut = escapaHtml;

function avisaUrlRebutjada(context: string, valor: unknown): void {
  const resum = String(valor ?? '').slice(0, 120);
  console.warn(`[seguretat] URL rebutjada${context ? ` (${context})` : ''}: ${resum}`);
}

/**
 * Valida una URL per a un enllaç extern: només http(s) absoluts.
 * Es manté http per compatibilitat amb enllaços antics de patrocinadors;
 * qualsevol altre esquema (javascript:, data:, vbscript...) es rebutja.
 */
export function urlExternaSegura(valor: unknown, context = ''): string | null {
  if (typeof valor !== 'string' || !valor.trim()) return null;
  try {
    const u = new URL(valor.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      avisaUrlRebutjada(context, valor);
      return null;
    }
    return u.toString();
  } catch {
    avisaUrlRebutjada(context, valor);
    return null;
  }
}

// Dominis permesos per incrustar contingut de tercers en un iframe.
// Per afegir-ne un, actualitzar també la CSP (vegeu docs/ARQUITECTURA.md).
// Wikiloc ja no hi és: el mapa del recorregut es dibuixa amb el GPX
// (`src/components/MapaRecorregut.astro`) i només se n'ofereix l'enllaç.
const DOMINIS_IFRAME_PERMESOS = [
  'google.com',
  'sportmaniacs.com',
  'cronocheck.com',
];

/**
 * Valida una URL per a un iframe: només https i domini de la llista permesa.
 */
export function urlIframePermesa(valor: unknown, context = ''): string | null {
  if (typeof valor !== 'string' || !valor.trim()) return null;
  try {
    const u = new URL(valor.trim());
    if (u.protocol !== 'https:') {
      avisaUrlRebutjada(context, valor);
      return null;
    }
    const host = u.hostname.toLowerCase();
    const permes = DOMINIS_IFRAME_PERMESOS.some((domini) => host === domini || host.endsWith(`.${domini}`));
    if (!permes) {
      avisaUrlRebutjada(context, valor);
      return null;
    }
    return u.toString();
  } catch {
    avisaUrlRebutjada(context, valor);
    return null;
  }
}

// Permisos mínims comuns per als iframes de tercers actuals (mapes, formularis
// d'inscripció, classificacions). Es pot ajustar per embed quan calgui.
export const SANDBOX_IFRAME = 'allow-scripts allow-same-origin allow-forms allow-popups';

/** Nom visible del servei incrustat segons el domini de la URL validada. */
export function origenEmbed(url: string): string {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || !u.hostname) return 'un servei extern';
    const host = u.hostname.toLowerCase();
    if (host === 'google.com' || host.endsWith('.google.com')) return 'Google Maps';
    if (host === 'cronocheck.com' || host.endsWith('.cronocheck.com')) return 'CronoCheck';
    if (host === 'sportmaniacs.com' || host.endsWith('.sportmaniacs.com')) return 'Sportmaniacs';
    return host;
  } catch {
    return 'un servei extern';
  }
}
