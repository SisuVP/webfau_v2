# Tasks

## 1. Domini canònic .cat i política d'URLs

- [ ] 1.1 Actualitzar `astro.config.mjs` amb `site: 'https://cursadelfau.cat'` i `trailingSlash: 'always'` i verificar amb `npm run build` que les rutes generen `dist/<ruta>/index.html`
- [ ] 1.2 Actualitzar `SITE_URL` a `.env.example`, README i Cloudflare Pages (Production/Preview) a `https://cursadelfau.cat` i unificar la font del domini a `index.astro`, `recorregut/[slug].astro` i `public/robots.txt`
- [ ] 1.3 Normalitzar amb barra final tots els enllaços interns de `src/components/`, `src/pages/` i `src/layouts/` i verificar amb una cerca d'`href` que no queda cap ruta interna sense barra final
- [ ] 1.4 Alinear canonical, `og:url`, JSON-LD i sitemap amb `.cat` i verificar al HTML de `dist/` que totes les URLs coincideixen
- [ ] 1.5 Actualitzar els selectors d'enllaços dels tests E2E quan correspongui i verificar que `npm run test:e2e` passa

## 2. Redirects del WordPress antic (.org → .cat)

- [ ] 2.1 Inventariar les URLs antigues rellevants (sitemap de WordPress i `docs/redirects-migracio.txt`), decidir destinacions `.cat` i 301/302 dels blocs pendents, verificant que cada destinació existeix a `dist/`: `inscrits` → `/inscrits/` (302 provisional a `/inscripcions/`), `samarreta-*` → `/samarreta/` (302 provisional a `/inscripcions/`), `declaracio-responsable` → `/documents/` (302 provisional a `/reglament/`)
- [ ] 2.2 Crear `public/_redirects` amb els redirects revisats i destinacions `.cat` amb barra final, i verificar que el fitxer es copia a `dist/_redirects`
- [ ] 2.3 Preparar el mapa de redirects de `.org`/`www.org` → `.cat` (Worker o Bulk Redirects a Cloudflare) amb un sol salt, incloent les rutes `/index.php/...`, i validar-lo amb una llista de URLs de prova
- [ ] 2.4 Afegir una comprovació automàtica que validi que les destinacions finals dels redirects existeixen al build i verificar que falla amb una destinació inventada
- [ ] 2.5 Actualitzar `docs/redirects-migracio.txt` (marcar-lo com a actiu o eliminar l'esborrany) i `docs/OPERACIONS.md` amb el procediment de migració i el manteniment de `.org`

## 3. Entorn de test

- [x] 3.1 Implementar `functions/_middleware.js` i `public/_routes.json` per afegir `X-Robots-Tag: noindex, nofollow` a tot host que no sigui `cursadelfau.cat`/`www.cursadelfau.cat` (test i previews) i verificar amb `curl -I` que apareix a `/` i `/resultats/` — **Fet (17/12/2026)**: verificat a `test.cursadelfau.org` (també a `/resultats/2026/`, `/inscripcions/` i legals), amb CSP i `Permissions-Policy` intactes.
- [ ] 3.2 Després del cutover, crear `test.cursadelfau.cat` apuntant al mateix projecte Pages amb `noindex`, verificar que `robots.txt` no bloqueja el rastreig i mantenir `test.cursadelfau.org` amb `noindex` fins que el nou test estigui verificat

## 4. DNS i cutover

- [ ] 4.1 Executar aquesta fase només quan la web estigui polida i validada a test; exportar tots els registres DNS de `cursadelfau.cat` i `cursadelfau.org` (A/AAAA/CNAME/MX/TXT/CAA, especialment SPF i verificacions) i guardar una còpia fora del repo
- [ ] 4.2 Baixar el TTL dels registres a moure i verificar que la propagació és correcta abans del canvi
- [ ] 4.3 Afegir `cursadelfau.cat` i `www.cursadelfau.cat` com a custom domains del projecte Cloudflare Pages i verificar que el certificat TLS s'emet correctament (amb confirmació prèvia)
- [ ] 4.4 Traslladar el DNS de `.cat` i `.org` a Cloudflare (replicant tots els registres), eliminar el redirect antic `.cat` → `.org` i configurar `www.cursadelfau.cat` → `https://cursadelfau.cat/` amb `301`
- [ ] 4.5 Configurar `cursadelfau.org` i `www.cursadelfau.org` perquè redirigeixin amb `301` cap a les URLs finals `.cat` en un sol salt i eliminar el WordPress antic quan ja no serveixi cap pàgina
- [ ] 4.6 Verificar amb `curl -I` home, rutes principals, URLs antigues, `www`, `http`, sitemap, canonical, robots i TLS; comprovar que no hi ha bucles ni cadenes de redirects

## 5. Search Console, verificació final i documentació

- [ ] 5.1 Donar d'alta la propietat `cursadelfau.cat` a Search Console, enviar `https://cursadelfau.cat/sitemap-index.xml` i sol·licitar Change of Address des de `cursadelfau.org` després de verificar els 301
- [ ] 5.2 Executar `npm run check`, `npm run build` i `npm run test:e2e`, i rastrejar enllaços trencats/404 a producció
- [ ] 5.3 Actualitzar `docs/ARQUITECTURA.md`, `docs/OPERACIONS.md`, `README.md` i `AGENTS.md` amb el domini `.cat`, la política de redirects de `.org` i el calendari de renovació
- [ ] 5.4 Programar una revisió del trànsit residual de `.org` al cap de 6 i 12 mesos abans de decidir res sobre el domini antic
