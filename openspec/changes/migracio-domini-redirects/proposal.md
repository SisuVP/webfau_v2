# Proposal

## Why

El domini principal definitiu serà `https://cursadelfau.cat`, però avui `cursadelfau.cat` encara redirigeix cap a la web antiga (WordPress) a `cursadelfau.org`. La web nova viu a `test.cursadelfau.org`, el canonical/sitemap i molts valors de codi apunten a `.org`, els enllaços interns no porten barra final mentre Cloudflare respon amb `308`, i l'entorn de test és indexable. Cal preparar el canvi de `.org` (antic) → `.cat` (nou) sense perdre SEO ni enllaços antics.

## What Changes

- Fixar `https://cursadelfau.cat` (sense `www`) com a domini canònic de la web i fer que `https://www.cursadelfau.cat` hi redirigeixi amb `301`.
- Actualitzar `site`, `SITE_URL`, `robots.txt`, canonical, Open Graph, JSON-LD, sitemap i valors de reserva perquè apuntin a `.cat`.
- Fixar una única política de barra final (`trailingSlash: 'always'`) i alinear-hi enllaços interns, canonical, sitemap, JSON-LD i redirects.
- Mantenir `cursadelfau.org` i `www.cursadelfau.org` com a dominis de redirecció `301` cap a `.cat`; eliminar el WordPress antic, però **no** eliminar el domini `.org` ni els seus redirects.
- Activar `public/_redirects` a partir de `docs/redirects-migracio.txt`, revisant destinacions i codis (301/302) i resolent els redirects pendents.
- Retirar la redirecció actual de `cursadelfau.cat` → `cursadelfau.org` (CDMON) perquè no creï bucles.
- Marcar l'entorn de test amb `X-Robots-Tag: noindex, nofollow`, sense bloquejar-lo a `robots.txt`: durant el politge `test.cursadelfau.org` i, després del cutover, `test.cursadelfau.cat` (amb `test.cursadelfau.org` temporalment fins que el nou estigui verificat).
- Traslladar el DNS de `.cat` i `.org` de CDMON a Cloudflare per gestionar custom domains i redirects des del mateix lloc.
- Aquest change s'executa **després del politge de la web**; no es toca DNS ni canonical `.cat` abans.
- Afegir comprovacions que detectin enllaços interns que provoquen redireccions innecessàries i destinacions de redirect inexistents.

## Capabilities

### New Capabilities

- `url-routing`: domini canònic `.cat`, política de barra final coherent, redirects del WordPress antic (`.org` → `.cat`) i protecció de l'entorn de test.

### Modified Capabilities

## Impact

- `astro.config.mjs` (`site` i `trailingSlash`).
- `src/pages/index.astro` i `src/pages/recorregut/[slug].astro` (valors `SITE` hardcoded), `src/layouts/Layout.astro`, enllaços interns i JSON-LD.
- `public/robots.txt`, `public/_redirects` (nou, a partir de `docs/redirects-migracio.txt`).
- Configuració de Cloudflare i DNS (fora del repo, requereix confirmació): DNS de `.cat`/`.org`, custom domains de Pages, TLS, Redirect Rules/Worker/Bulk Redirects, regla `X-Robots-Tag`.
- Entorn `.env` i variables de Cloudflare Pages (`SITE_URL`).
- Tests E2E i documentació (`docs/ARQUITECTURA.md`, `docs/OPERACIONS.md`, `README.md`, `AGENTS.md`).
- Search Console: propietat `.cat`, sitemap nou i Change of Address des de `.org`.
