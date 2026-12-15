// Font única del domini: `site` d'astro.config.mjs (Astro.site).
// Els valors de reserva només s'utilitzen si Astro.site no està definit.

export const SITE_FALLBACK = 'https://cursadelfau.org';

export function siteBase(site?: URL): URL {
  return site ?? new URL(SITE_FALLBACK);
}

export function siteUrl(site?: URL): string {
  return siteBase(site).origin;
}
