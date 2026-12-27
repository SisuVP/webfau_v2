# Revisió de la web — desembre 2026

Revisió de `webfau_v2` (Astro + Sanity + Cloudflare Pages) feta el 15/12/2026 a partir de:

- Lectura del codi (`src/`, `studio/`, `public/`, `scripts/`, CI).
- Revisió del build local (`dist/`) i de la web de test (`https://test.cursadelfau.org`).
- Consultes a l'API pública de Sanity (`e497m7tn/production`).
- Anàlisi de les funcionalitats de `https://www.matxos.cat` (chunks JS i rutes).

> Part de la revisió d'octubre (`docs/REVISIO-2026-10.md`) ja està resolta: canonical, `og:url`, OG 1200×630, descripcions per pàgina, cache immutable a `/_astro/*`, perfil SVG generat del GPX, snapshots de resultats, etc. Aquest document se centra en **el que queda pendent** i en **troballes noves**.

---

## Resum executiu

La base tècnica és sòlida: Astro estàtic, Sanity com a CMS, Cloudflare Pages, imatges optimitzades, tipografia pròpia, JSON-LD, tests de fum, cache immutable i capçaleres de seguretat bàsiques. El que més pesa ara mateix és:

1. **`/resultats/` pesa ~2,4 MB de HTML** perquè renderitza totes les edicions i categories alhora.
2. **Les URLs internes no porten barra final** mentre canonical i sitemap sí: cada navegació interna fa un `308`.
3. **El domini principal `cursadelfau.org` retorna 500** (segueix sent el WordPress antic) i l'entorn de test és indexable.
4. **El track GPX ja és a Sanity per als 3 recorreguts, però no s'ofereix cap enllaç de descàrrega.**
5. **Hi ha missatges de debug visibles al públic** si Sanity falla o està buit.
6. **La seguretat del contingut CMS** (PortableText, URLs d'iframes/enllaços) es pot endurir.

---

## P0 — Prioritat alta

- [x] **1. Reduir el pes de `/resultats/`** — una pàgina per edició (`/resultats/[any]/`) amb la general a l'HTML i masculina/femenina sota demanda; índex a `/resultats/`.
  - `src/pages/resultats.astro` renderitzava totes les edicions, totes les distàncies i les 3 categories (general/masc./fem.) alhora, amagades amb `hidden`.
  - Fet el 16/12/2026: 2,4 MB / 180 KB gzip / 31.247 nodes → 319–387 KB / 35–42 KB gzip / ~4.000 nodes per edició, amb pressupost de mides al build.
  - Afegir `id="edicio-2026"` a cada secció i aprofitar-ho per als redirects de la web antiga.

- [x] **2. Unificar la barra final de les URLs** — `trailingSlash: 'always'` i enllaços interns normalitzats.
  - El canonical i el sitemap generen `/resultats/`, `/recorregut/.../`, però els enllaços interns (Header, Footer, home, targetes…) són `/resultats`, `/imatges`, `/pagina/...`.
  - Cloudflare Pages respon `308 Permanent Redirect` a cada navegació interna (comprovat a `test.cursadelfau.org/resultats`).
  - Decidir `trailingSlash: 'always'` (o `'never'`) a `astro.config.mjs` i alinear enllaços, canonical, sitemap i redirects.

- [ ] **3. Protegir l'entorn de test i prioritzar la migració de domini**
  - `test.cursadelfau.org` no té `noindex` (ni meta ni capçalera `X-Robots-Tag`) i el seu `robots.txt` apunta al sitemap de producció.
  - Comprovat el 16/12/2026: els previews de branca a `*.pages.dev` ja porten `X-Robots-Tag: noindex` automàticament; el domini de test, no.
  - Solució: regla de capçalera a Cloudflare per al host de test: `X-Robots-Tag: noindex, nofollow` (no bloquejar-lo a `robots.txt`, o Google no veurà el `noindex`).
  - En el moment de la revisió, `https://cursadelfau.org` retorna **500** (segueix sent el WordPress antic).
  - Cal activar el pla de migració: `docs/redirects-migracio.txt` com a `public/_redirects`, redirigir `www`/`http`, crear o redirigir `Inscrits`, `Samarreta` i `Documents`, i enviar el sitemap a Search Console.

- [x] **4. Treure els missatges de desenvolupador de la web pública** — estats buits amables i avís només al log del build.
  - A `src/pages/index.astro`: “Mostrant dades de mostra (Sanity no disponible en build)” i “Pendent d'omplir: edita l'Studio…”.
  - Cal un estat buit amable o amagar-ho (i registrar-ho al build).

- [x] **5. Oferir la descàrrega del track GPX** — botó «Descarrega el track (GPX)» a la fitxa del recorregut.
  - Els 3 recorreguts tenen `trackGpx` pujat a Sanity i `recorregut/[slug].astro` ja el consulta (`trackGpxUrl`), però només s'usa per generar el perfil SVG. A la pàgina desplegada hi ha **0 enllaços `.gpx`**.
  - Afegir un botó “Descarrega el track (GPX)” amb `download` i nom de fitxer net (p. ex. `cursa-del-fau-24-km.gpx`), indicant format i potser pes. També a la futura pàgina de Documents.

- [x] **6. Endurir la seguretat del contingut provinent de Sanity** — escapat, validació d'URLs, allowlist d'iframes i `rel` segur; les façanes i la CSP es tracten a #16 i #18.
  - `src/components/PortableText.astro` interpola `value.alt` directament dins l'atribut HTML (`alt="${alt}"`) sense escapar; també cal revisar les URLs d'imatge.
  - `embedUrl`, `mapaEmbedUrl`, `resultatsEmbed` i `s.url` de patrocinadors s'usen directament en `iframe src` / `href`. Cal validar protocol (només `https://`) i, si és possible, llista de dominis permesos.
  - Afegir `referrerpolicy` i `sandbox` als iframes, i `rel="noopener noreferrer"` de forma consistent.

- [ ] **7. Desacoblar la visibilitat de resultats/estat de l'esdeveniment del moment del build**
  - `src/lib/resultats-edicio.ts` filtra les edicions passades amb `Date.now()` en build; si no es rebuildeja el dia de la cursa, els resultats d'aquella edició no apareixeran fins al pròxim publish.
  - Igual amb `eventStatus` del JSON-LD.
  - Solució: rebuild programat (cron de Cloudflare / build hook) el dia de la cursa, o gestionar-ho en client.

---

## P1 — SEO i contingut

- [ ] **8. Fer dinàmics títol, descripció i H1 de la home**
  - `Layout.astro` té `title` i `description` hardcoded amb “9 d'agost de 2026”; la home no agafa data, any ni distàncies de Sanity.
  - L'H1 és només “Més que una cursa de muntanya”; no conté “Cursa del Fau”. Mantenir el disseny però incloure la marca/edició al títol i H1.
  - Generar `title`, `description` i `og:*` des de l'edició actual.

- [ ] **9. Polir el JSON-LD**
  - `startDate`/`endDate` sense zona horària (`+02:00` a l'agost).
  - A la home tots els `subEvent` surten a les `07:30`; caldria fer servir el `horaSortida` de cada recorregut (cal afegir-lo a la query).
  - URLs dels `subEvent` sense barra final mentre el canonical en porta.
  - `endDate` fix a `13:00` pot no coincidir amb els talls reals.
  - Afegir `sport` a l'esdeveniment principal, `sameAs` (Facebook/Instagram) a l'organitzador i `BreadcrumbList` a pàgines internes.

- [x] **10. Imatge OG per defecte** — `public/og-default.jpg` i fallback al `Layout`.
  - Les pàgines sense `image` (`programa`, `reglament`, `resultats`, `imatges`, `pagina/*`) no tenen `og:image` ni `twitter:image`.
  - Crear una imatge de marca 1200×630 a `public/` i fer-la servir com a fallback al `Layout`.

- [x] **11. Unificar la font de `SITE`** — `Astro.site` + helper `src/lib/site.ts`.
  - `index.astro` i `recorregut/[slug].astro` fan servir `import.meta.env.SITE_URL ?? 'https://cursadelfau.org'`, mentre el canonical usa `Astro.site`.
  - Cal una sola font de veritat per evitar divergències entre canonical, JSON-LD i sitemap.

- [ ] **12. Detalls petits de SEO/HTML**
  - [x] `favicon.ico` afegit (i enllaçat al `Layout`).
  - No hi ha `site.webmanifest`.
  - Sitemap sense `lastmod` (opcional).
  - Descripcions de `pagina/[slug].astro` hardcoded i amb “2026”; millor un camp `descripcioSeo` a Sanity amb fallback.
  - Afegir `aria-current="page"` a la navegació.

---

## P1 — Rendiment

- [ ] **13. Optimitzar els logos de patrocinadors**
  - `SponsorLogo.astro` fa servir `<img>` amb `?w=400/600` sense `width`/`height` ni `srcset`/`sizes`. Amb ~40 logos a la home això genera CLS i descàrregues sobreres.
  - Passar-ho per `Imatge.astro` o generar `srcset` amb Sanity i mides reals; reduir amplades a 240–320 px si és suficient.
  - Mesurat el 16/12/2026: `/imatges/` descarrega **841 KB** en miniatures; vegeu «Mesures en directe».

- [ ] **14. Optimitzar les imatges de PortableText**
  - `PortableText.astro` genera un `<img>` amb `?w=1200&auto=format` fix, sense `srcset`, `width`, `height` ni `decoding`.
  - Millorar-ho amb el mateix component `Imatge` o un `srcset` de Sanity.

- [ ] **15. Revisar les fonts**
  - S'importen 8 pesos (Oswald 500/600/700 + Inter 400/500/600/700/800).
  - Valorar **fonts variables** (`@fontsource-variable/*`) o eliminar pesos que no s'usen; mantenir només els 2 preloads crítics.

- [x] **16. Façana click-to-load per als iframes de tercers**
  - **Fet (16/12/2026)**: Wikiloc s'ha substituït pel mapa propi Leaflet + ICGC i Google Maps de Localitzacions per un mapa propi amb els punts del My Maps llegits en build. CronoCheck (`pagina/inscripcions`) i l'iframe legacy de Sportmaniacs (`resultats/[any]`) passen per `FacanaEmbed`: el DOM inicial no conté cap iframe i es crea amb `sandbox`/`referrerpolicy` després del clic, amb estat de càrrega.
  - Mesurat el 16/12/2026: l'iframe de Wikiloc afegia **29 peticions de tercers en 17 dominis**; vegeu «Mesures en directe».

- [ ] **17. Optimitzar les crides a Sanity/GPX en build**
  - `Footer` consulta Sanity a cada pàgina; memoïtzar consultes globals (`paginesMenu`, `edicioActual`, etc.).
  - `carregaPerfil()` fa `fetch(gpxUrl)` sense timeout: si el CDN penja, el build penja. Afegir `AbortSignal.timeout`.
  - `src/lib/resultats-edicio.ts` pot fer moltes crides sequencials a Sportmaniacs. Prioritzar snapshots JSON i, si cal API, paral·lelitzar.

---

## P1 — Seguretat i compliment

- [x] **18. Endurir capçaleres** — **Fet (17/12/2026)**
  - `Permissions-Policy` (`camera=(), microphone=(), geolocation=()`) i **CSP enforcing** a `public/_headers`; es mantenen HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` i la cache immutable de `/_astro/*`.
  - `script-src` estricte (`'self'` + beacon de Cloudflare, sense `unsafe-inline`): `vite.build.assetsInlineLimit: 0` fa que els scripts d'Astro surtin a fitxers externs; només queden blocs de dades JSON-LD/JSON. `style-src` admet `'unsafe-inline'` per Leaflet/atributs `style`.
  - Validat amb Report-Only primer i enforcing després (0 violacions de CSP i 0 errors de consola a totes les rutes). Allowlists documentades a `docs/ARQUITECTURA.md` i procediment a `docs/OPERACIONS.md`. Pendents opcionals: `Cross-Origin-Opener-Policy`/`Cross-Origin-Resource-Policy` (no aplicats per no arriscar iframes).

- [x] **19. Pàgines legals i privacitat** — **Fet (17/12/2026); textos validats per l'organització el 27/12/2026 i sense avís d'esborrany**
  - Publicades `/avis-legal/`, `/privacitat/` i `/cookies/` (estàtiques, `PaginaLegal.astro`), enllaçades a la barra legal del footer de totes les pàgines.
  - Privacitat i Cookies identifiquen els tercers (Cloudflare, CronoCheck, Sportmaniacs, Google Maps, Wikiloc, ICGC, Sanity, Facebook/Instagram), finalitats, base jurídica, drets i gestió de cookies. Dades identificatives del Club Excursionista Maçanetenc (CIF G17822032) i correu `info@clubexcursionistamassanetenc.cat` posades; queda pendent la revisió legal del text per treure l'avís d'esborrany.

- [ ] **20. Webhook i backups**
  - Filtrar el webhook de Sanity per no rebildar amb esborranys (`!(_id in path("drafts.**"))`).
  - Protegir el build hook de Cloudflare i programar exportacions/backups del dataset de Sanity.

---

## P1 — UX/UI i accessibilitat

- [x] **21. Navegació i focus** — **Fet (17/12/2026)**
  - **Skip link** (“Salta al contingut”) a `Layout.astro` i `<main id="contingut" tabindex="-1">` a totes les pàgines.
  - `html { scroll-padding-top: 4.5rem }` perquè els anchors no quedin tapats pel header fix.
  - Cercador de resultats amb `focus-visible` d'alt contrast; també s'han corregit els noms accessibles de Contacte, els encapçalaments de Programa/Reglament/Palmarès (h3→h2), els desbordaments a 320/1024 px i els marcadors solapats de Localitzacions.

- [ ] **22. Menú mòbil**
  - Tancar amb `Escape`, bloqueig de scroll del body, gestió de focus (tornar al botó) i actualitzar `aria-label` quan es tanca clicant un enllaç (ara queda “Tancar menú”).
  - Bloquejar el scroll del fons mentre és obert.

- [ ] **23. Revisar la navegació principal**
  - “La Cursa” porta a `/#curses` (recorreguts), però no inclou Programa, Reglament ni Palmarès, que només són al footer.
  - Proposo renombrar a “Recorreguts” o fer un desplegable “La Cursa” amb Recorreguts, Programa, Reglament i Palmarès; revisar també l'agrupació del footer (“El territori” ve de `mostraAlMenu` i pot duplicar enllaços).

- [ ] **24. Millorar la fitxa de recorregut**
  - El botó “Inscriu-t'hi” es mostra sempre, també després de la cursa. Canviar-lo segons la data (Resultats/Imatges) i mostrar la data de l'edició.
  - Contrast de “Powered by Wikiloc”: `text-stone-500` sobre `stone-100` no arriba a 4,5:1; passar a `text-stone-600`.
  - Afegir-hi el botó de descàrrega GPX esmentat a P0.

- [ ] **25. Millorar la pàgina de resultats**
  - Les pestanyes `role="tab"` no tenen `aria-controls`, `id`, navegació amb fletxes ni `tabindex` rotatiu.
  - Afegir `aria-live="polite"` a “Pàgina X de Y”.
  - Enllaços externs amb `rel="noopener noreferrer"`.
  - Estat d'URL per edició/distància/pestanya (enllaç compartible) i anchors `#edicio-YYYY`.

- [ ] **26. Imatges i galeries**
  - Les targetes de galeria sense `portada` queden blanques; afegir una imatge/placeholder de fallback amb l'any.
  - Afegir `id="imatges-YYYY"` per als redirects antics.

- [ ] **27. Detalls d'accessibilitat i motion**
  - `prefers-reduced-motion` per desactivar `hover:-translate-y-1`, `scale-105` i animacions.
  - Footer: `md:grid-cols-2 lg:grid-cols-4`, `break-all` a l'email i més padding/tap targets als enllaços. *(Fet el 17/12/2026: `min-w-0` i `wrap-anywhere` a l'email per evitar el desbordament a 1024 px; resta pendent el padding/tap targets.)*
  - Bons estats buits a `programa` i `reglament` si Sanity no retorna contingut. *(Fet.)*

---

## Contingut i producte pendent (de la revisió d'octubre)

- [x] **28. Estat de les inscripcions** — **Fet (17/12/2026)**
  - Nous camps a `edicio`: `inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi`, `inscripcionsEmbedUrl` i `previsualitzar` (vista prèvia de l'edició propera), desplegats a l'Studio.
  - Nova pàgina `/inscripcions/` amb estat, dates, preus de referència i formulari de CronoCheck carregat directament només quan està oberta; quan no ho està no es carrega cap iframe. CTA de home i recorreguts adaptat (incloent Resultats/Imatges quan la cursa ha passat).

- [ ] **29. Contingut que ajuda a convertir**
  - Info pràctica a la home (data, hora, lloc, pàrquing, recollida de dorsals).
  - FAQ, “Què inclou la inscripció”, calendari `.ics` / Google Calendar, pàgina d'Inscrits, Samarreta i Documents pendents. *(Fet el 27/12/2026: `/faqs/` amb 15 preguntes a Sanity i JSON-LD `FAQPage`, i `/voluntaris/`.)*
  - Palmarès estructurat com a dades en lloc de PortableText lliure. *(Fet el 26/12/2026: `src/data/palmares.json` i `src/data/ranking.json` transcrits literalment dels PDF, `/palmares/` i `/ranking/`.)*

- [x] **30. Cicle de vida de l'edició** — **Fet (27/12/2026)**
  - Protocol documentat a `docs/OPERACIONS.md`. A Sanity, la 2027 ha passat a `actual` amb `inscripcionsInici` l'1/3/2027 i la 2026 a `historica`; la web ja mostra la cursa de 2027.

---

## Model de contingut i manteniment

- [ ] **31. Sanity**
  - Esborrar o documentar la còpia vella `sanity/schemas/index.ts` (no s'usa i no té els camps actuals).
  - Validacions: `slug` obligatori/únic, `any` únic i només una edició `actual`, mínims en preus/distàncies, `alt` obligatori a imatges de PortableText, `avituallaments.km` dins de la distància, `resultatsSnapshots.nom` coherent amb els events.
  - Camps útils: `descripcioSeo`, `ogImage`, `inscripcions*`, `faq`, `infoPractica`, `documents`.

- [ ] **32. Script de snapshots**
  - `scripts/snapshot-resultats.mjs` depèn d'`esbuild` transitiu; afegir-lo a `devDependencies`.
  - Cada execució puja un asset nou a Sanity sense netejar l'anterior; afegir retenció/netedat.

- [ ] **33. CI i proves**
  - Afegir `permissions: contents: read`, `concurrency`, artefactes de Playwright en fallar, `axe-core`, link checker i proves de redirects.
  - Els tests depenen de Sanity de producció i de l'API de Sportmaniacs; fer-los estables amb fixtures o interceptant l'API.
  - Afegir comprovació de build de `studio/` si es toca, Dependabot/Renovate i, opcionalment, Lighthouse CI amb pressupostos.
  - Afegir `.nvmrc` (Node 24 o 22.12+) i un formatter/linter si es vol.

- [ ] **34. Documentació**
  - El README diu que l'Studio no es desplega, però `studio/sanity.cli.ts` té `studioHost: 'cursadelfau'` i script `deploy`; actualitzar-ho.
  - `AGENTS.md` i `CLAUDE.md` són genèrics; afegir comandes reals, mapa de carpetes i convencions.
  - Actualitzar `docs/REVISIO-2026-10.md` amb el que ja s'ha fet (canonical, OG, cache, etc.).

---

## Idees de `matxos.cat` que val la pena agafar

`matxos.cat` és una SPA Angular (165 KB de `main` + ~300 KB de chunk, sense HTML pre-renderitzat, `user-scalable=no`, Analytics antic…). **No cal copiar l'arquitectura**; sí les funcionalitats:

| Idea de Matxos | Encaix a Cursa del Fau | Esforç |
|---|---|---|
| **Botó “Descarrega el track (GPX)”** a cada recorregut | Altíssim: les dades ja existeixen a Sanity, només falta mostrar l'enllaç | Molt baix |
| **Strava embed / enllaç a Strava + Wikiloc** al recorregut | Bo: ja tenim Wikiloc; afegir enllaç “Veure a Wikiloc/Strava” i, si es vol, embed de Strava amb càrrega diferida | Mitjà |
| **Countdown** a la home fins a la propera cursa | Molt fàcil i útil per a la nova edició; complementa el cartell i la data | Baix |
| **Pàgina “Inscrits” i consulta de la meva inscripció** | Bo: un llistat públic d'inscrits i un enllaç directe a CronoCheck; muntar un sistema d'inscripcions propi seria excessiu | Baix-mitjà (depèn del proveïdor) |
| **Material obligatori** (pàgina + modal des del recorregut) | Molt útil en trail; es pot estructurar a Sanity i enllaçar des del reglament | Baix |
| **Pàgina de FAQs** amb acordió | Molt útil per SEO i conversió; afegir-hi `FAQPage` JSON-LD | Baix |
| **Informació pràctica** (horari per dies, com arribar, pàrquing, mapa) | Ja tenim `Localitzacions`, però es pot enriquir i posar un resum a la home | Mitjà |
| **Resultats en directe / línia d'arribada** (WebSocket/SSE) | Molt atractiu el dia de la cursa, però depèn que CronoCheck/Sportmaniacs ofereixin API o embed en temps real; es pot fer servir un iframe oficial mentrestant | Mitjà-alt |
| **Comentaris/testimonis de corredors** al recorregut | Nice to have; començar amb 2–3 cites curades a Sanity | Baix |
| **Arxiu d'edicions / cartells / història** | Bo per marca i SEO; ja tenim galeries i palmarès, es pot fer una pàgina “Història” amb cartells | Baix-mitjà |
| **Projectes solidaris / cursa infantil / voluntaris** | Depèn de si l'organització ho vol comunicar; encaixa amb les pàgines que faltaven de voluntaris/col·labora | Mitjà |
| **Pàgines legals de cookies i protecció de dades** | Necessari per compliment, no només per Matxos | Baix |

---

## Ordre suggerit d'execució

### Setmana 1 — Crítics

- [ ] `noindex` a test, decidir barra final, migració/redirects i domini.
- [ ] Botó GPX als recorreguts.
- [ ] Treure missatges de debug.
- [ ] Escapar contingut Sanity i validar URLs.

### Setmana 2 — Rendiment i seguretat

- [ ] Partir `/resultats` per edició.
- [ ] Optimitzar logos de patrocinadors i imatges PortableText.
- [ ] Façanes click-to-load per als iframes.
- [x] Capçaleres de seguretat (Permissions-Policy, CSP enforcing) i pàgines legals.

### Setmana 3 — SEO, accessibilitat i producte

- [ ] Títol/descripció/JSON-LD dinàmics i OG per defecte.
- [ ] Skip link, menú mòbil, `scroll-margin-top`, tabs accessibles i contrast.
- [x] Estat d'inscripcions i CTA de recorregut segons la data.

### Més endavant

- [ ] Contingut nou: FAQ, material obligatori, inscrits, documents, calendari `.ics`, countdown.
- [ ] Idees de Matxos segons prioritat de producte.
- [ ] Millores de Sanity, CI i documentació.

---

## Mesures en directe (16/12/2026)

Mesures fetes amb el navegador contra `test.cursadelfau.org` (abans, `a97b3d3`) i el preview de la branca `feat/politge-2a` (després, `82a8f31`), amb caché desactivat. El bloc 2.A no va empitjorar cap mètrica.

### Lighthouse

| Categoria | test | preview |
| :-- | :--: | :--: |
| Accessibilitat | 100 | 100 |
| Bons pràctiques | 100 | 100 |
| SEO | 100 | 100 |

### Web Vitals i pes

| Pàgina | Mètrica | test | preview |
| :-- | :-- | --: | --: |
| `/` | FCP / LCP | 200 / 200 ms | 148 / 148 ms |
| `/` | CLS | 0 | 0,001 |
| `/` | HTML (brotli) | 7,4 KB | 7,4 KB |
| `/resultats/` | HTML cru | 2.356 KB | 2.356 KB |
| `/resultats/` | HTML (brotli) | 177,5 KB | 177,5 KB |
| `/resultats/` | nodes del DOM | 31.240 | 31.247 |
| `/resultats/` | taules / files | 36 / 3.040 | 36 / 3.040 |
| `/recorregut/cursa-del-fau-24-km/` | FCP / LCP | 116 / 116 ms | 100 / 100 ms |
| `/recorregut/cursa-del-fau-24-km/` | peticions (pròpies / tercers) | 10 / 29 | 10 / 29 |
| `/imatges/` | imatges | 841 KB | 841 KB |

### Resultats per edició (fet el 16/12/2026)

Canvi a `resultats-per-edicio`: `/resultats/` passa a ser un índex i cada edició té la seva pàgina. Mesures del build local (`npm run build`), amb el navegador contra el preview:

| Pàgina | HTML cru | gzip | brotli | nodes | Taules / files |
| :-- | --: | --: | --: | --: | --: |
| `/resultats/` (abans) | 2.356 KB | 177,5 KB | — | 31.240 | 36 / 3.040 |
| `/resultats/` (índex nou) | 12 KB | 2,7 KB | **2,2 KB** | 156 | 0 / 0 |
| `/resultats/2025/` (nova) | 386 KB | 42,0 KB | **26,5 KB** | 4.642 | 3 / 548 |

Rang de les edicions amb dades (2023–2026): 357–386 KB crus, 38,9–42,0 KB gzip, 24,5–26,5 KB brotli, 4.290–4.642 nodes. Les categories masculina/femenina es construeixen al client en triar-les (uns 50 KB crus més al DOM, sense cost a la càrrega inicial). Lighthouse al preview: accessibilitat, bones pràctiques i SEO a 100. La comprovació de mides (`scripts/mides-resultats.mjs`) forma part de `npm run build`.

### Troballes i decisió

1. **`/resultats/`**: 2,4 MB d'HTML i 31.000 nodes del DOM. **Fet** amb el change `resultats-per-edicio` (#1): índex de 2,2 KB brotli i 24,5–26,5 KB per edició.
2. **Iframe de Wikiloc**: 29 peticions de tercers en 17 dominis (Facebook, Pinterest, Spotify, Reddit, OpenAI…) en una pàgina que només en fa 10 de pròpies. **Fet** (#16/#19) amb un mapa propi: Leaflet + teseles topogràfiques de l'ICGC dibuixat a partir del GPX de Sanity, carregat a l'inici (sense façana). Passa d'1 iframe i 17 dominis a **0 iframes i 1 sol domini de tercers** (`geoserveis.icgc.cat`, 12 teseles ~350 KB amb cache de 3 dies); Wikiloc queda només com a enllaç. Mesurat al preview local: 24 peticions, 2 dominis, 0 errors de consola. Vegeu `openspec/changes/archive/2026-12-17-seguretat-cms-capcaleres/design.md`.
3. **`/imatges/`**: 841 KB de miniatures de galeria. **Fet (16/12/2026)**: `/imatges/` ara és un índex d'edicions sense miniatures, com `/resultats/`, i cada edició té la seva pàgina `/imatges/AAAA/` amb les galeries; els enllaços antics `/imatges/#imatges-AAAA` redirigeixen a la pàgina de l'edició.
4. **Beacon de Cloudflare Insights**: no es carrega al preview (16 → 14 peticions a la home); sembla que `PUBLIC_CF_BEACON_TOKEN` només està definit a Production. Revisar les variables d'entorn de Preview a Cloudflare Pages. **Operatiu; pendent de confirmació.**
5. **SEO**: cap error ni regressió. El preview afegeix `og:image` a totes les pàgines (5/5 etiquetes OG) i `X-Robots-Tag: noindex` automàtic a `*.pages.dev`. La resta de pendents són els ja llistats (#8, #9, #12).
