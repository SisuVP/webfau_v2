# Arquitectura

Visió general de com funciona `webfau_v2`.

## Peces

| Peça | On | Paper |
| :-- | :-- | :-- |
| Web estàtica | `src/` | Genera HTML a `dist/` en el build |
| CMS | Sanity (`e497m7tn/production`) | Font de continguts dels editors |
| Studio | `studio/` | Interfície d'edició; es desplega a `cursadelfau.sanity.studio` |
| Hosting/CDN | Cloudflare Pages | Serveix `dist/`; test a `test.cursadelfau.org` |
| CI | `.github/workflows/ci.yml` | `check` + `build` + E2E a push/PR |
| Webhook | Sanity → Build hook Cloudflare | Rebuild automàtic en publicar |

## Flux de dades

Tot el contingut es resol **en temps de build**:

```text
Editors → Sanity (producció)
              │  publish
              ▼
      Sanity webhook → Cloudflare Build Hook
              │
              ▼
      npm run build (Astro)
        ├─ queries GROQ (src/lib/sanity.ts, useCdn: false)
        ├─ Sportmaniacs API / snapshots JSON → src/lib/resultats-edicio.ts
        ├─ src/data/palmares.json i src/data/ranking.json → validació (src/lib/palmares.ts)
        ├─ GPX de Sanity → perfil SVG i traça del mapa (src/lib/perfil.ts)
        └─ imatges de Sanity optimitzades en build (sharp)
              │
              ▼
        dist/ → Cloudflare Pages
```

Conseqüències pràctiques:

- Publicar a Sanity dispara un rebuild (~1 min). El HTML final queda cachejat a Cloudflare.
- Els canvis de codi o de dades de Sanity no són visibles fins que hi ha un build nou.
- Si el build falla, la web queda amb l'última versió desplegada.
- Tot el que depèn de la data actual (`Date.now()`) es calcula en build; cal rebuild per actualitzar-ho.

## Rutes

| Ruta | Fitxer | Contingut |
| :-- | :-- | :-- |
| `/` | `src/pages/index.astro` | Home: edició actual, recorreguts, patrocinadors, JSON-LD |
| `/recorregut/[slug]/` | `src/pages/recorregut/[slug].astro` | Fitxa tècnica, perfil SVG i mapa propi des del GPX, avituallaments, talls |
| `/pagina/[slug]/` | `src/pages/pagina/[slug].astro` | Pàgines lliures de Sanity (portable text + embed opcional; excepte `inscripcions` i `palmares`) |
| `/palmares/` | `src/pages/palmares.astro` | Palmarès històric de podis per edició i distància (dades literals de `src/data/palmares.json`) |
| `/ranking/` | `src/pages/ranking.astro` | Rànquing de podis top 20 M/F (dades literals de `src/data/ranking.json`) |
| `/inscripcions/` | `src/pages/inscripcions.astro` | Estat d'inscripcions, dates, preus de referència, enllaç directe a CronoCheck i formulari directe només quan està obert |
| `/resultats/` | `src/pages/resultats/index.astro` | Índex d'edicions amb enllaços (sense taules) |
| `/resultats/[any]/` | `src/pages/resultats/[any].astro` | Classificacions d'una edició per distància i categoria |
| `/imatges/` | `src/pages/imatges/index.astro` | Índex d'edicions amb galeries (sense miniatures) |
| `/imatges/[any]/` | `src/pages/imatges/[any].astro` | Galeries de fotos d'una edició (enllaços externs) |
| `/programa/` | `src/pages/programa.astro` | Programa de l'edició actual (Portable Text) |
| `/reglament/` | `src/pages/reglament.astro` | Reglament de l'edició actual (Portable Text) |
| `/avis-legal/` | `src/pages/avis-legal.astro` | Avís legal (esborrany pendent de revisió) |
| `/privacitat/` | `src/pages/privacitat.astro` | Política de privacitat (esborrany pendent de revisió) |
| `/cookies/` | `src/pages/cookies.astro` | Política de cookies (esborrany pendent de revisió) |
| `/404` | `src/pages/404.astro` | Pàgina no trobada (`noindex`) |

Totes les rutes són estàtiques; `recorregut/[slug]`, `pagina/[slug]` i `resultats/[any]` generen les pàgines amb `getStaticPaths()` a partir de Sanity.

### Peu de pàgina

- El footer té quatre blocs: marca i «Organitza: Club Excursionista Maçanetenc», **La cursa** (Recorreguts, Inscripcions, Programa, Reglament, Resultats, Palmarès, Rànquing i Imatges), **Territori** (les pàgines de Sanity amb `mostraAlMenu` excepte Contacte) i **Contacte** (correu, Facebook, Instagram i enllaç a la pàgina de contacte). Contacte no barreja amb Territori ni els canals directes amb La cursa. A sota hi ha una barra amb l'any, l'organitzador i els enllaços legals (Avís legal, Privacitat i Cookies).

### Barra de navegació

- **Escriptori (`lg` i superior)**: `Recorreguts ▾` (l'enllaç va a `/#curses` i el desplegable mostra les fitxes de Sanity ordenades per distància), Inscripcions, Resultats (darrera edició), Imatges (darrera edició) i `La Cursa ▾` (Localitzacions, El Fau, Maçanet de Cabrenys i Contacte). Els desplegables s'obren amb hover o focus, amb `aria-expanded`, i els elements són en majúscules com la resta del menú.
- **Tauletes i mòbils (`< lg`)**: menú hamburger amb un primer bloc de navegació (Recorreguts → `/#curses`, Inscripcions, Resultats, Imatges) i un segon bloc **La Cursa** (Localitzacions, El Fau, Maçanet de Cabrenys, Contacte); així no cal baixar fins al footer per arribar-hi.
- Les dades del menú (`carregaPaginesMenu`, `carregaRecorregutsMenu`, `enllacosEdicioActual`) es demanen una sola vegada per build (`src/lib/navegacio.ts` i `src/lib/enllacos.ts`) i es comparteixen amb el footer i la home.

## Biblioteques interns

- **`src/lib/sanity.ts`**: client Sanity, `urlFor()` i objecte `queries` amb totes les consultes GROQ. Qualsevol query nova va aquí.
- **`src/lib/resultats.ts`**: descarrega pàgines de `https://sportmaniacs.com/ca/api/rankings`, normalitza files i retorna `Classificacio` (general, masculina, femenina). Retorna `null` si l'API falla per deixar pas al fallback.
- **`src/lib/resultats-edicio.ts`**: carrega les edicions (metadades) i, per a una edició, resol les taules amb la cascada snapshot → API. També serialitza les dades compactes que rep el client.
- **`src/lib/resultats-client.ts`**: comportament al navegador de la pàgina d'edició (menú de distàncies, tabs accessibles, cerca, paginació i estat a l'URL).
- **`src/lib/perfil.ts`**: descarrega el GPX del recorregut una sola vegada, calcula distància acumulada i elevació, suavitza i genera un SVG inline; també simplifica la traça (Douglas-Peucker) per al mapa i interpola coordenades per quilòmetre. Si falla, es fa servir la imatge `perfil` de Sanity.

## Resultats: ordre de preferència

A `src/lib/resultats-edicio.ts`, per a cada distància de l'edició:

1. **Snapshot JSON** pujat com a `file` a `resultatsSnapshots` (immutable, no depèn de l'API).
2. **API Sportmaniacs** en directe en build (`resultatsEvents`), si no hi ha snapshot i el mode ho permet.
3. **Iframe legacy** (`resultatsEmbed`), o enllaços externs (`resultatsLinks`).

El mode es pot forçar amb `resultatsMode` (`auto` | `json` | `api` | `iframe`).

### Pàgines de resultats

- **`/resultats/`** és un índex: només metadades de Sanity, sense baixar cap classificació.
- **`/resultats/[any]/`** conté la classificació **general de cada distància renderitzada en HTML** (SEO i funcionament sense JS) i un JSON compacte amb les categories masculina i femenina, que es construeixen al DOM quan es tria la pestanya.
- Les pestanyes segueixen el patró WAI-ARIA (`tablist`, `aria-controls`, `tabindex` rotatiu, fletxes/Inici/Fi) i la paginació s'anuncia per `aria-live`.
- L'estat es pot compartir a l'URL: `?dist=<clau>&cat=<general|masculina|femenina>`. Els enllaços antics `/resultats/#edicio-YYYY` redirigeixen a la pàgina de l'edició.
- Els enllaços entre edicions fan servir `data-astro-prefetch` (estratègia `hover`, configurada a `astro.config.mjs`), així el canvi d'any és immediat sense fer servir una SPA.
- `scripts/mides-resultats.mjs` s'executa dins de `npm run build` i fa fallar el build si l'índex supera 150 KB o una pàgina d'edició supera 600 KB.

### Palmarès i rànquing de podis

- La font és `src/data/palmares.json` per a `/palmares/` i `src/data/ranking.json` per a `/ranking/`, transcrits literalment dels PDF de `docs/` (2008–2026). No surt de Sanity: el document `pagina/palmares` queda com a llegat i deixa de generar ruta.
- `/palmares/` mostra l'índex d'anys i les taules de podis absoluts M/F per edició i distància, amb les excepcions tal com figuren als PDF (2017 amb 8 i 14 km sense dades, 2020 amb podi virtual i Volta a l’Arnera provisional, 2021 amb temps pendents).
- `/ranking/` mostra el top 20 M/F directament des de `src/data/ranking.json`, transcrit del PDF de rànquing (inclou el detall `any · distància · posició`, el marcatge `2020*` i les notes d'exclusió). No hi ha cap càlcul de rànquing al build.
- `src/lib/palmares.ts` només valida l'estructura de les dades de palmarès i rànquing (`validaPalmares()` i `validaRanking()`); si són invàlides, el build falla.
- `scripts/palmares-edicio.mjs` (`npm run palmares:edicio <any>`) proposa un esborrany d'entrada per a una edició futura a partir dels resultats, només per stdout i sense escriure a Sanity ni al JSON. Si hi ha un PDF nou de rànquing, el top 20 s'actualitza manualment a `src/data/ranking.json`.
- Els noms, accents i noms de distància no es corregeixen ni s'unifiquen visiblement.
- `/pagina/palmares/` fa un redirect 301 a `/palmares/`; el document de Sanity no s'esborra.

### Inscripcions

- Les inscripcions les gestiona externament **CronoCheck**. A `edicio` de Sanity hi ha `inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi` i `inscripcionsEmbedUrl` (opcional).
- `src/lib/inscripcions.ts` calcula en build l'estat (`cursa-passada`, `propera`, `oberta`, `tancada` o `desconegut`) a partir de la data de la cursa i del període d'inscripcions (zona Europa/Madrid). Si la cursa ja ha passat té prioritat; sense URL ni formulari l'estat és `desconegut` i no s'inventa res.
- `/inscripcions/` mostra l'estat, les dates, els preus de referència i un enllaç directe a CronoCheck (pestanya nova) sempre que hi hagi URL i la cursa no hagi passat. El formulari de CronoCheck (`EmbedDirecte`) es carrega directament **només quan l'estat és `oberta`**; en qualsevol altre estat no es renderitza cap iframe. El text introductori surt del document Sanity `pagina/inscripcions` quan està obert.
- La home i les fitxes de recorregut adapten el CTA: «Inscriu-t'hi» si està oberta; «Informació d'inscripcions» si és propera/tancada/desconeguda; «Resultats» i «Imatges» si la cursa ja ha passat. La fitxa mostra la data de l'edició i els preus com a «Preu de referència».
- `/pagina/inscripcions/` fa un redirect 301 a `/inscripcions/` (a `public/_redirects`) i s'exclou de `getStaticPaths()` de `pagina/[slug].astro`.
- Els canvis de data requereixen rebuild: publicar a Sanity dispara el webhook; el rebuild programat als límits d'inici/fi s'ha de configurar a Cloudflare (pendent).

### Mapa del recorregut

- `src/components/MapaRecorregut.astro` dibuixa el track amb **Leaflet** (autoallotjat via npm) i teseles obertes de l'**ICGC** (atribució «© ICGC» dins del mapa). El mapa es crea a l'inici, sense façana ni clic previ.
- **Selector segmentat** dins del mapa amb dues capes base de l'ICGC: **Satèl·lit** (per defecte: ortofoto del Servei Mapa Base de l'ICGC + capa de toponímia de `tilemaps.icgc.cat`) i **Mapa** (Mapa Base Simplificat de l'ICGC). Només es demanen les teseles de la capa activa; les de l'altra no es baixen fins que es tria.
- Els punts surten del mateix GPX que el perfil: `carregaTraca` + `simplificaTraca` (uns 500 punts en 24 km, ~9 KB dins l'HTML) i `puntAKm` situa els avituallaments pel quilòmetre.
- Un sol proveïdor de tercers (`icgc.cat`) i cap cookie. Les teseles es cachegen 3 dies (Servei Mapa Base) o 41 dies (MapFactory).
- Si el recorregut no té GPX no s'incrusta res: s'ofereix l'enllaç a Wikiloc (`mapaEmbedUrl`, que ja no és una URL d'iframe).
- L'enllaç «Veure a Wikiloc» va a la capçalera de la secció, separat de l'atribució; el GPX es descarrega igualment.
- El contenidor porta `isolate` perquè els panes de Leaflet (`z-index` 400–700) no tapin el header sticky; el selector i l'atribució són overlays propis amb `z-index` 900.

### Mapa de localitzacions

- `src/components/MapaPunts.astro` dibuixa el mapa de `/pagina/localitzacions/` amb el mateix `creaMapa()` de `src/lib/mapa.ts` (Leaflet + ICGC, selector Satèl·lit/Mapa).
- Els punts surten del Google My Maps en build: `carregaPuntsMyMaps()` (`src/lib/localitzacions.ts`) descarrega el KML amb el `mid` de l'`embedUrl`, n'extreu nom i coordenades i els classifica: `Sortida - Arribada` (bandera), `Aparcament`, `Dutxes`, `Recollida de dorsals` (dia abans, símbol del CEM i detall «Seu del CEM · Rectoria») i `Cursa del Fau` (recollida de dorsals el dia de la cursa, icona de dorsal i detall «Camp de Futbol»). El símbol del CEM (`seu` a `src/lib/icones.ts`) és una adaptació vectorial del pictograma de les versions minimalistes de `docs/logos`, sense anella, text circular, «CEM» ni «1988». Qualsevol punt nou rep una icona de pin genèrica. L'ordre de la llegenda deixa les dues recollides de costat.
- Al navegador del visitant no hi ha iframe ni peticions a Google; només l'enllaç «Obre a Google Maps» a la capçalera. Els marcadors són icones amb popup i llegenda accessible a sota. Si el KML no es pot llegir, es mostra la façana de l'iframe de Google Maps.

### Façanes click-to-load

- `src/components/FacanaEmbed.astro` mostra una targeta amb el botó accessible (`data-facana-boto`) i no posa cap `<iframe>` al DOM inicial. En clicar crea l'iframe amb `sandbox`, `referrerpolicy="strict-origin-when-cross-origin"`, `loading="lazy"` i `title`, i passa pels estats `inicial` → `carregant` → `carregat` (amb `role="status"`).
- S'usa a `resultats/[any].astro` per a l'iframe legacy de Sportmaniacs. `src/components/EmbedDirecte.astro` fa el mateix iframe amb els mateixos atributs de seguretat però incrustat directament, sense façana ni clic: és el que s'usa per al formulari de CronoCheck a `/inscripcions/` només quan l'estat de les inscripcions és obert. Wikiloc i Google Maps ja no són iframes en les seves pàgines.
- Si cal afegir un servei nou: afegir el domini a `DOMINIS_IFRAME_PERMESOS` de `src/lib/seguretat.ts` (i a la CSP quan s'activi).

- Enllaços a la darrera edició: el `Header`, el `Footer` i els botons de la home (`src/lib/enllacos.ts`, calculat una vegada per build) de Resultats i Imatges apunten directament a la pàgina de l'última edició disputada / amb fotografies. Els índexs `/resultats/` i `/imatges/` es mantenen i s'hi arriba des del qualificador «← Totes les edicions» de cada pàgina d'edició.
- Les pàgines d'edició inclouen un selector d'anys per saltar entre edicions.

### Edició actual i vista prèvia

- Les queries `edicioActual` i `edicioInscripcions` (`src/lib/sanity.ts`) seleccionen l'edició amb `estat == "actual"` o, amb prioritat, una edició `propera` amb `previsualitzar == true`. Això permet veure com queda la web amb l'edició següent sense canviar l'estat de l'edició en curs; el camp `previsualitzar` es pot desactivar i tornar a activar des de Sanity (vegeu `docs/OPERACIONS.md`).

## Imatges i estils

- Imatges remotes de `cdn.sanity.io` permeses a `astro.config.mjs` (`image.domains`).
- Component `Imatge.astro` per imatges optimitzades; `SponsorLogo.astro` i `PortableText.astro` encara tenen punts de millora (vegeu `docs/REVISIO-2026-12.md`).
- Tailwind v4 via `@tailwindcss/vite`; tokens i estils globals a `src/styles/global.css`.
- Fonts `@fontsource/inter` i `@fontsource/oswald` autoallotjades.

## SEO i capçaleres

- `Layout.astro` concentra `<title>`, `description`, canonical, Open Graph, Twitter, JSON-LD i beacon de Cloudflare (`PUBLIC_CF_BEACON_TOKEN`, opcional). Si una pàgina no indica `image`, fa servir `/og-default.jpg`.
- `astro.config.mjs` defineix `site: 'https://cursadelfau.org'`, `trailingSlash: 'always'` (totes les rutes públiques amb barra final) i la integració `@astrojs/sitemap`.
- `src/lib/site.ts` és la font única per construir URLs absolutes a partir d'`Astro.site`.
- `src/lib/seguretat.ts` valida URLs de Sanity (enllaços `http(s)` i iframes `https` amb allowlist de dominis) i escapa atributs com l'`alt` de Portable Text. Wikiloc no és a l'allowlist: el mapa es dibuixa al propi lloc.
- `public/robots.txt` apunta al sitemap de producció.
- `public/_headers` defineix les capçaleres de seguretat: HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (`camera=(), microphone=(), geolocation=()`) i una **CSP enforcing** (`Content-Security-Policy`), a més de la cache immutable per a `/_astro/*`.
- La CSP és estricta en scripts (`'self'` + `https://static.cloudflareinsights.com`, sense `unsafe-inline` ni `unsafe-eval`). Els scripts de component d'Astro s'emeten com a fitxers externs gràcies a `vite.build.assetsInlineLimit: 0` a `astro.config.mjs`; només resten blocs de dades inline (`application/ld+json` i `application/json`), que no són codi executable. `style-src` admet `'unsafe-inline'` perquè Leaflet i alguns components fan servir atributs `style`.
- Allowlist actual de la CSP:
  - `script-src`: `'self'`, `https://static.cloudflareinsights.com` (beacon de Cloudflare).
  - `img-src`: `'self'`, `data:`, `https://cdn.sanity.io`, `https://geoserveis.icgc.cat`, `https://tilemaps.icgc.cat`.
  - `connect-src`: `'self'`, `https://cloudflareinsights.com`, `https://static.cloudflareinsights.com`.
  - `frame-src`: `https://cronocheck.com` (formulari d'inscripcions), `https://sportmaniacs.com` (iframe legacy de resultats), `https://www.google.com` (fallback de Localitzacions si falla el KML).
  - `font-src 'self'`; `object-src 'none'`; `base-uri 'self'`; `frame-ancestors 'self'`; `form-action 'self'`; `upgrade-insecure-requests`.
- En afegir un servei de tercers cal actualitzar alhora la CSP de `public/_headers`, la llista `DOMINIS_IFRAME_PERMESOS` de `src/lib/seguretat.ts` si és un iframe, i les pàgines legals (vegeu `docs/OPERACIONS.md`).
- Les pàgines legals (`/avis-legal/`, `/privacitat/`, `/cookies/`) són estàtiques (`PaginaLegal.astro`), enllaçades des de la barra inferior del footer, i mostren un avís d'esborrany fins que l'organització en validi el text. A més, hi ha un avís amb enllaç a la política de privacitat als punts on es recullen dades: el formulari d'inscripcions (Inscripcions) i els canals de contacte (Contacte).
- `public/_redirects` conté de moment els redirects 301 de `/privatitat/` cap a `/privacitat/`, `/pagina/inscripcions/` cap a `/inscripcions/` i `/pagina/palmares/` cap a `/palmares/`. `docs/redirects-migracio.txt` és l'esborrany de redirects de la web antiga; **no està actiu** fins que es copiï a `public/_redirects`.

## Entorns

- **Producció:** `https://cursadelfau.org` (Cloudflare Pages, branca `master`).
- **Test/preview:** `https://test.cursadelfau.org` i previews `*.pages.dev` (mateix build; `functions/_middleware.js` hi afegeix `X-Robots-Tag: noindex, nofollow`; només el domini definitiu `cursadelfau.cat` queda indexable).
- **Local:** `npm run dev` (port 4321) o `npm run preview` sobre `dist/`.

Variables d'entorn:

- `PUBLIC_SANITY_PROJECT_ID`
- `PUBLIC_SANITY_DATASET`
- `PUBLIC_CF_BEACON_TOKEN` (opcional, analytics de Cloudflare)
- `SANITY_WRITE_TOKEN` (només per a `scripts/snapshot-resultats.mjs`)

## CI

`.github/workflows/ci.yml` s'executa a push a `master` i a pull requests:

1. `npm ci`
2. `npm run check`
3. `npm run build`
4. Instal·la Chromium de Playwright, aixeca `npm run preview` i executa `npm run test:e2e` amb `PLAYWRIGHT_BASE_URL=http://localhost:4321`.

Els tests E2E depenen de les dades reals de Sanity i de l'API de Sportmaniacs (vegeu riscos a `docs/TREBALL-AMB-IA.md`).
