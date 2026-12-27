# Operacions

Procediments habituals per mantenir i desplegar la web.

## Desplegament

### Web (Cloudflare Pages)

El projecte de Cloudflare Pages està connectat al repo `SisuVP/webfau_v2`:

- **Branca de producció:** `master`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Root directory:** `/`

Variables d'entorn (Production + Preview):

- `PUBLIC_SANITY_PROJECT_ID=e497m7tn`
- `PUBLIC_SANITY_DATASET=production`
- `PUBLIC_CF_BEACON_TOKEN` (opcional, analytics de Cloudflare)

El domini canònic es defineix a `astro.config.mjs` (`site`), que és la font única per a canonical, sitemap i JSON-LD. Els push a `master` despleguen a producció. Els pull requests generen previews.

### Studio de Sanity

L'Studio viu a `studio/` i es publica a `https://cursadelfau.sanity.studio`:

```powershell
cd studio
npm install
npm run deploy
```

Cal confirmació abans de desplegar canvis de schema, perquè afecten els editors immediatament.

> **Pendent de desplegar (27/12/2026):** el schema `faq` (preguntes freqüents de `/faqs/`) ja és al repo i el contingut (15 preguntes) i la pàgina de voluntaris són a Sanity, però l'Studio publicat encara no inclou el tipus `faq` fins que es faci `npm run deploy` a `studio/` amb confirmació.

### Rebuild automàtic en publicar a Sanity

1. Cloudflare Pages → Settings → Builds → **Build hooks** → build hook `main` (URL secreta).
2. Sanity Manage (projecte `e497m7tn`) → API → **Webhooks**:
   - URL: la del build hook
   - Dataset: `production`
   - Trigger: Create, Update, Delete
   - Filtre recomanat: ignorar esborranys (`!(_id in path("drafts.**"))`)

Cada publicació a l'Studio regenera la web (~1 min).

## Capçaleres de seguretat i CSP

`public/_headers` (format Cloudflare Pages) defineix per a `/*`:

- `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options` i `Referrer-Policy`.
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- `Content-Security-Policy` en mode **enforcing**. La política actual és:

```text
default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self';
script-src 'self' https://static.cloudflareinsights.com;
style-src 'self' 'unsafe-inline';
img-src 'self' data: https://cdn.sanity.io https://geoserveis.icgc.cat https://tilemaps.icgc.cat;
font-src 'self';
connect-src 'self' https://cloudflareinsights.com https://static.cloudflareinsights.com;
frame-src https://cronocheck.com https://sportmaniacs.com https://www.google.com;
upgrade-insecure-requests
```

- Per a `/_astro/*` es manté `Cache-Control: public, max-age=31536000, immutable`. Mai s'ha de cachejar l'HTML amb `immutable`.
- Els scripts de component d'Astro surten com a fitxers externs perquè `astro.config.mjs` té `vite.build.assetsInlineLimit: 0`; d'aquesta manera `script-src` pot ser estricte sense hashes ni `unsafe-inline`. Només queden blocs de dades inline (`application/ld+json` i `application/json`), que no són codi executable.
- `style-src` permet `'unsafe-inline'` perquè Leaflet i alguns components fan servir atributs `style`; és una excepció acceptada per als estils.

### Com afegir un domini o servei de tercers

1. **Identifica el tipus de recurs**: script, imatge, connexió (`fetch`/XHR/beacon), iframe, font, mitjà o formulari.
2. **Actualitza la directiva corresponent** de `Content-Security-Policy` a `public/_headers` (p. ex. `img-src` per a imatges, `frame-src` per a iframes, `connect-src` per a peticions, `script-src` per a JS extern). Escriu el domini concret amb `https://` (evita `*` si no és imprescindible).
3. **Si és un iframe**, afegeix el domini també a `DOMINIS_IFRAME_PERMESOS` de `src/lib/seguretat.ts`, valida la URL amb `urlIframePermesa` a la pàgina i, si ha de carregar-se després d'una acció de l'usuari, fes servir `FacanaEmbed.astro` (o `EmbedDirecte.astro` si és contingut directe sol·licitat, com CronoCheck).
4. **Actualitza les pàgines legals**: Privacitat (destinatari, finalitat, base jurídica i enllaç a la seva política) i Cookies (taula de serveis i si instal·len cookies o emmagatzematge). Si és una xarxa social o un servei nou, revisa també `src/pages/cookies.astro`.
5. **Si el tercer instal·la cookies o emmagatzematge**, valora si cal consentiment previ; per defecte, els embeds no essencials es carreguen amb façana click-to-load.
6. **Valida-ho** abans i després de desplegar:
   - `npm run build` i `npm run test:e2e` (el test `e2e/capcaleres.spec.ts` comprova la política i que no hi hagi scripts inline executables; `e2e/seguretat.spec.ts` valida la llista d'iframes).
   - Al preview/test, comprova capçaleres amb `curl -I https://cursadelfau.org/` (o la URL de preview) i navega per home, resultats, recorreguts, localitzacions, inscripcions, imatges i pàgines legals recollint possibles violacions de CSP a la consola del navegador.
   - Per provar una política nova sense risc, desplega-la primer com a `Content-Security-Policy-Report-Only` (només informa, no bloqueja), corregeix les violacions i passa-la a `Content-Security-Policy` quan estigui neta. Es pot comprovar un canvi a la CSP localment amb un servidor estàtic que afegeixi la capçalera, perquè `astro preview` no llegeix `_headers`.

## Backups de Sanity

Abans de canvis d'esquema o operacions massives, exportar el dataset:

```powershell
cd studio
npx sanity dataset export production ../backup-sanity-YYYYMMDD.tar.gz
```

Comprovar que el fitxer existeix i tenir-lo fora de Git (`*.tar.gz` no s'ha de cometre). Es recomana programar exports periòdics i conservar-los en un lloc segur.

## Snapshot de resultats

Actualitza els JSON de classificacions a `resultatsSnapshots` de cada edició (escriu al dataset de producció):

```powershell
npm run snapshot:resultats            # totes les edicions amb resultatsEvents
npm run snapshot:resultats -- 2026    # només una edició
```

Requisits:

- `SANITY_WRITE_TOKEN` o sessió de `sanity login` (`~/.config/sanity/config.json`).
- Accés a l'API de Sportmaniacs.
- Confirmació explícita abans d'executar-ho contra producció.
- Cada execució puja un fitxer nou; pendent afegir neteja/retenció d'assets antics.

## Resultats: mides i pressupost

`npm run build` executa `astro build && node scripts/mides-resultats.mjs`. El build **falla** si:

- `/resultats/` (índex) supera **150 KB** d'HTML;
- qualsevol `/resultats/[any]/` supera **600 KB** d'HTML.

Referència del build de desembre de 2026: índex 12 KB; edicions de 319 a 387 KB (35–42 KB amb gzip). Si una edició creix massa, revisar si s'estan duplicant categories al DOM: la general va a l'HTML i masculina/femenina es construeixen al client a partir del JSON incrustat.

## Cicle de vida d'una edició

1. **Durant l'any:** l'edició en curs té `estat: "actual"`; la següent, `estat: "propera"`.
2. **En acabar la cursa:** pujar resultats (snapshots o events) i galeries a l'edició que acaba de passar.
3. **En obrir la següent edició:**
   - passar l'edició anterior a `estat: "historica"`;
   - passar la nova a `estat: "actual"` amb data, recorreguts, programa, reglament i cartell;
   - publicar a Sanity (dispara rebuild).
4. Verificar que només hi ha **una** edició `actual` i que la home, programa, reglament i JSON-LD mostren l'any correcte.

### Inscripcions (CronoCheck)

- Els camps `inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi` i `inscripcionsEmbedUrl` (opcional) es configuren a l'edició `actual` de Sanity. Les URL han de ser `https` i el domini de l'iframe ha de ser a l'allowlist (CronoCheck).
- Estats calculats en build: `cursa-passada` (si la data de la cursa ja ha passat), `propera` (abans d'inici, també amb la data d'inici configurada i encara sense URL), `tancada` (després de fi), `oberta` (dins del període) o `desconegut` (sense configurar). El formulari només es carrega a `/inscripcions/` quan l'estat és `oberta`; la home i les fitxes de recorregut adapten el CTA.
- Estat el 27/12/2026: edició **2027 actual** (`data: 2027-08-08`, `inscripcionsInici: 2027-03-01T00:00:00+01:00`, encara sense URL ni data de tancament confirmades) i edició **2026 historica**. S'hi ha copiat el **programa** i el **reglament** de 2026 adaptant dates (6–8 d'agost de 2027), categories per any de naixement (SUB13 2015+, SUB16 2012+, SUB18 2010+), obertura d'inscripcions (1 de març), nom al dorsal (fins l'1 d'agost) i preus (19–24 €). El tancament d'inscripcions (5 d'agost) i la resta de detalls queden pendents de confirmació per l'organització. També s'ha pujat la **foto de portada** de 2027 (`heroFons`, 1568×882). Quan Davi confirmi la URL de CronoCheck i el tancament d'inscripcions, cal omplir `inscripcionsUrl` i `inscripcionsFi` a la 2027.
- El rebuild programat als límits d'inici/fi s'ha de configurar a Cloudflare (cron o build hook); mentrestant, cada publicació a Sanity o un rebuild manual actualitza l'estat.

### Vista prèvia d'una edició propera

- Per veure com queda la web amb una edició `propera` (p. ex. 2027) sense canviar l'edició `actual`, activa el camp **`previsualitzar`** (bool) d'aquella edició a Sanity i publica. La web (home, programa, reglament, recorreguts i inscripcions) la tractarà com a edició actual.
- Per deshabilitar la vista prèvia, desactiva `previsualitzar` i publica: la web torna immediatament a l'edició amb `estat: "actual"`. Els resultats i les imatges del menú continuen apuntant a l'última edició amb dades.
- Quan l'edició sigui definitiva, fes el canvi de cicle normal (l'anterior `actual` → `historica`, la nova `actual`) i desactiva `previsualitzar`. No hi ha d'haver mai dues edicions `actual` alhora.

## Palmarès i rànquing de podis

Les dades són a `src/data/palmares.json` (podis per edició, transcrits dels PDF de `docs/`) i `src/data/ranking.json` (top 20 M/F transcrit del PDF de rànquing). No hi ha càlcul de rànquing: cada fitxer és la font de veritat del seu contingut i `src/lib/palmares.ts` només en valida l'estructura. Per afegir una edició nova:

1. Generar un esborrany a partir dels resultats publicats (només imprimeix JSON, no escriu res):

   ```powershell
   npm run palmares:edicio 2026
   ```

2. Revisar l'esborrany: noms i distàncies literals, posicions i temps. Si hi ha un PDF definitiu nou, transcriure'n els valors literals.
3. Afegir l'entrada a `edicions` de `src/data/palmares.json`.
4. Si hi ha un PDF nou de rànquing, actualitzar `src/data/ranking.json` amb el top 20 transcrit literalment (noms, total i detall). Si el rànquing no canvia, es pot deixar com està.
5. Executar `npm run check`, `npm run build` (valida l'estructura de les dades) i `npm run test:e2e`.

No s'ha d'escriure res a Sanity. El document antic `pagina/palmares` queda com a llegat: no genera ruta i `/pagina/palmares/` fa un redirect 301 a `/palmares/` des de `public/_redirects`. No cal esborrar el document; si mai es vol retirar, cal confirmació i exportació prèvia del dataset.

## Redirects i migració de domini

`public/_redirects` ja està actiu amb els redirects 301 de `/privatitat/` → `/privacitat/`, `/pagina/inscripcions/` → `/inscripcions/` i `/pagina/palmares/` → `/palmares/`. `docs/redirects-migracio.txt` és l'esborrany dels redirects de la web antiga, encara **no actiu**. Per activar-lo:

1. Comprovar que cada destí existeix al build (`dist/`).
2. Revisar el bloc `PENDENT` i decidir 301/302.
3. Copiar-lo a `public/_redirects`, decidir la política de barra final (`trailingSlash`) i desplegar.
4. Rastrejar enllaços trencats després del canvi (Screaming Frog, lychee…).
5. Enviar el sitemap a Search Console.

## Entorn de test i noindex

`functions/_middleware.js` afegeix `X-Robots-Tag: noindex, nofollow` a totes les respostes HTML que no siguin del domini definitiu (`cursadelfau.cat` o `www.cursadelfau.cat`). Això cobreix `test.cursadelfau.org`, el futur `test.cursadelfau.cat`, els dominis antics durant la migració i els previews `*.pages.dev`. `public/_routes.json` exclou els fitxers estàtics (`/_astro/*`, imatges, sitemaps) perquè la funció només s'executi a les pàgines HTML.

No bloquejar l'entorn de test a `robots.txt`, o el `noindex` no es veurà. Per comprovar-ho després de desplegar:

```powershell
curl.exe -sI https://test.cursadelfau.org/ | Select-String -Pattern 'x-robots-tag'
curl.exe -sI https://test.cursadelfau.org/resultats/ | Select-String -Pattern 'x-robots-tag'
```

La resposta ha de portar `X-Robots-Tag: noindex, nofollow` al test i no portar-lo a `https://cursadelfau.cat/` (quan hi sigui desplegat).

## Secrets i accessos

- `.env` i `.env.production` estan ignorats per Git.
- Tokens de Sanity (`SANITY_WRITE_TOKEN`), build hooks de Cloudflare i credencials no s'han de cometre ni exposar en captures o xats.
- Els tokens públics (`PUBLIC_*`) acaben al client; no hi posar secrets.

## Comprovacions abans de tancar una tasca

```powershell
npm run check
npm run build
npm run preview          # en un terminal
npm run test:e2e         # en un altre, amb el preview actiu
```

Comprovar manualment la pàgina afectada al preview o a `test.cursadelfau.org`.
