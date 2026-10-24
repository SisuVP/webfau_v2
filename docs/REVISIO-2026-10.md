# Revisió de la web — octubre 2026

Revisió de `webfau_v2` (Astro + Sanity + Cloudflare Pages) a partir de:

- Lectura del codi del repositori (`src/`, `studio/`, `e2e/`, `public/`, CI).
- Consultes a l'API pública de Sanity (`e497m7tn/production`).
- Audit de la v2 desplegada a **https://test.cursadelfau.org** (Lighthouse, HTML, capçaleres, mides reals). La mateixa build també respon a `webfau-v2.pages.dev`.
- Comparació amb la web antiga que encara respon a **https://cursadelfau.org** (WordPress).

> Nota de validació: la revisió és de codi + web desplegada. El 24/10/2026 s'ha instal·lat Node 24.22.1 i s'ha executat la bateria local: `npm run check` (0 errors), `npm run build` (15 pàgines) i `npm run test:e2e` (2/2 OK). Lighthouse no s'ha tornat a executar en local.

---

## Resum executiu

La base és molt bona: Astro estàtic, Sanity com a CMS, Cloudflare Pages, imatges optimitzades, tipografia pròpia, JSON-LD, tests de fum i una v2 que ja funciona a `test.cursadelfau.org`. El Lighthouse de les pàgines principals dona **100/100/100** en accessibilitat, bones pràctiques i SEO (escriptori).

El que més pesa ara mateix no és el disseny, sinó **la migració i l'explotació**:

1. **La web nova encara no és al domini.** `cursadelfau.org` continua servint WordPress. Cal un pla de redirects 301 o es perdrà SEO i enllaços externs.
2. **Falten pàgines de la web antiga**: `Inscrits`, `Samarreta 2026` i `Documents` (declaració responsable). També falten URLs per edició de resultats i imatges.
3. **`/resultats` pesa 2,3 MB de HTML** (31.235 nodes, 4.076 files). És el pitjor problema de rendiment del lloc.
4. **Les inscripcions no tenen estat ni enllaç directe.** El formulari està incrustat en un iframe de 480 px; quan està tancat, la pàgina no explica bé què pot fer l'usuari.
5. **Falten metadades SEO bàsiques**: `canonical`, `og:url`, descripcions úniques i imatge OG 1200×630. `test.cursadelfau.org` és indexable i el seu `robots.txt` apunta al sitemap de producció.
6. **Els assets amb hash no es cachegen** (`cache-control: max-age=0, must-revalidate`).

### Què està molt bé (no ho trenquis)

- **Astro estàtic + JS mínim**: la majoria d'interaccions són HTML/CSS; els scripts són petits i localitzats (CTA, menú, resultats).
- **Sanity ben aprofitat**: contingut editable, imatges amb hotspot, resultats i galeries per edició.
- **Cascada de resultats** JSON → API → iframe: bona resiliència si un proveïdor falla.
- **Perfil d'elevació SVG generat del GPX**: lleuger, sense dependències i amb l'estil de la marca.
- **Imatges optimitzades** amb `astro:assets` i `widths`/`sizes` (hero, targetes, fitxes).
- **JSON-LD de `SportsEvent`** a la home i a les fitxes, amb `subEvent` i ofertes.
- **Accessibilitat de base** molt bona: Lighthouse 100 a les pàgines principals, taules amb `scope`, botons amb `aria-label`, iframes amb `title`.
- **CI + Playwright** des del primer dia, amb entorn de test desplegat a Cloudflare Pages.
- **Disseny coherent**: Oswald + Inter, paleta `night`/`fau`, hero i targetes amb personalitat.
- **Contingut real** (no placeholders) a la majoria de pàgines.

---

## Top 10 accions per impacte

| # | Acció | Per què | Esforç |
|---|---|---|---|
| 1 | Pla de migració + `_redirects` 301 | Evita perdre tràfic i enllaços de la web antiga | 1 dia |
| 2 | Separar resultats per edició (`/resultats/2026`) | Redueix 2,3 MB i 31k nodes a una pàgina manejable | 1–2 dies |
| 3 | Estat d'inscripcions + enllaç directe a CronoCheck | És l'objectiu principal del web; ara és un cul-de-sac | mig dia |
| 4 | Canòniques, `og:url`, descripcions úniques i OG 1200×630 | SEO i compartició social | mig dia |
| 5 | `noindex` a l'entorn de test i a la 404 | Evita contingut duplicat i indexació de proves | 1 hora |
| 6 | Cache immutable per `/_astro/*` | Cada visita no ha de revalidar imatges i JS | 15 min |
| 7 | Recuperar `Inscrits`, `Samarreta` i `Documents` | Paritat amb la web antiga | 1 dia |
| 8 | CTA de la fitxa de recorregut segons la data | Després de la cursa no ha de dir "Inscriu-t'hi" | 1 hora |
| 9 | `scroll-margin-top` + skip link + focus al menú mòbil | Navegació i accessibilitat real | mig dia |
| 10 | Lighthouse/axe i tests amb dades fixes al CI | Els tests actuals depenen de Sanity i de Sportmaniacs | 1 dia |

---

## 1. Migració i paritat amb la web antiga

### 1.1 El domini encara apunta a WordPress

`https://cursadelfau.org` i `https://www.cursadelfau.org` retornen la web antiga (Apache/WordPress). La v2 és a **`https://test.cursadelfau.org`** (i a `webfau-v2.pages.dev`), encara no al domini principal.

Abans del canvi de DNS cal:

- Inventariar les URLs antigues (ja fet; vegeu l'annex A).
- Decidir quines es mantenen, quines es redirigeixen i quines desapareixen.
- Crear les pàgines que falten o redirigir-les amb criteri.
- Configurar `www` → àpex i `http` → `https` amb redirects 301 (millor a Cloudflare Rules que a `_redirects`, perquè `_redirects` treballa per path, no per host).
- Mantenir la web antiga en lectura uns mesos i tenir un pla de rollback.

### 1.2 Pàgines que falten respecte de la web antiga

La web antiga té al menú:

- **Inscrits** → `/index.php/inscrits/`
- **Samarreta 2026** → `/index.php/samarreta-2026/`
- **Documents** → `/index.php/declaracio-responsable/`
- Resultats per any (`/resultats-2026/`, `/resultats-2025/`, …)
- Imatges per any (`/imatges-2026/`, `/imatges-2025/`, …)
- CEM, El Fau, Maçanet, Localitzacions, Contacte, Palmarès

La web nova té El Fau, Maçanet, Localitzacions, Contacte, Palmarès, Programa, Reglament, Resultats i Imatges. **No té Inscrits, Samarreta ni Documents.** Si es fa el canvi de DNS tal com està, aquests enllaços externs i cerques quedaran trencats.

Recomanació:

- Crear `/pagina/inscrits` amb l'enllaç al llistat de CronoCheck o una taula pròpia.
- Crear `/pagina/samarreta` amb talles, preu, data límit i com comprar-la.
- Crear `/pagina/documents` amb reglament PDF, track GPX, declaració responsable i qualsevol document necessari.
- Afegir aquestes pàgines al footer o a un desplegable "La cursa".

### 1.3 Redirects mínims

Afegir un `public/_redirects` amb les equivalències principals. Exemple:

```text
# Reglament i programa
/index.php/reglament-2019/          /reglament                  301
/index.php/reglament-2020/          /reglament                  301
/index.php/programa-2021/           /programa                   301

# Pàgines
/index.php/ermita-del-fau/          /pagina/el-fau              301
/index.php/macanet-de-cabrenys/     /pagina/macanet-de-cabrenys 301
/index.php/localitzacions/          /pagina/localitzacions      301
/index.php/contact/                 /pagina/contacte            301
/index.php/inscripcions/            /pagina/inscripcions        301
/index.php/inscrits/                /pagina/inscrits            301
/index.php/samarreta-2026/          /pagina/samarreta           301
/index.php/declaracio-responsable/  /pagina/documents           301

# Resultats i imatges per any
/index.php/classificacions/         /resultats                  301
/index.php/classificacions-2020/    /resultats                  301
/index.php/resultats-2023/          /resultats#edicio-2023      301
/index.php/resultats-2024/          /resultats#edicio-2024      301
/index.php/resultats-2025/          /resultats#edicio-2025      301
/index.php/resultats-2026/          /resultats#edicio-2026      301
/index.php/imatges-2024/            /imatges#imatges-2024       301
/index.php/imatges-2025/            /imatges#imatges-2025       301
/index.php/imatges-2026/            /imatges#imatges-2026       301
/index.php/media/                   /imatges                    301
/index.php/media-2/                 /imatges                    301
/index.php/media-3/                 /imatges                    301

# Recorreguts antics
/index.php/puja-i-baixa-per-fontfreda-18km/ /recorregut/puja-i-baixa-18-km 301
/index.php/volta-a-larnera/                 /recorregut/cursa-del-fau-24-km 301
/index.php/cronoescalda-al-fau/             /resultats                       301

# WordPress
/sitemap.xml        /sitemap-index.xml  301
/feed/              /                   301
/comments/feed/     /                   301
/xmlrpc.php         /                   301
/wp-admin/*         /                   301
/wp-json/*          /                   301
```

> Cloudflare Pages `_redirects` admet 200/301/302/303/307/308. Si voleu un `410 Gone` de veritat per a URLs de WordPress, cal una Redirect Rule o un Worker; un 301 a `/` és acceptable com a mal menor.

Comprovacions:

- `curl -I` de cada URL antiga → 301 + `Location` correcte.
- Cap 404 en un rastreig amb Screaming Frog o `lychee`.
- Actualitzar enllaços externs (CronoCheck, xarxes socials, premsa i patrocinadors) cap a les URLs noves.
- Enviar el nou `sitemap-index.xml` a Google Search Console.

> Els anchors (`#edicio-2026`) només funcionen si abans afegim `id` a les seccions de resultats i imatges. Ara no en tenen.

---

## 2. Rendiment

### 2.1 `/resultats` és massa gran

Mesurat a `test.cursadelfau.org`:

- **2.355 KB** de HTML sense comprimir (105 KB amb Brotli).
- **31.235 nodes** al DOM.
- **4.076 files** `<tr>` de 6 edicions alhora.
- `domInteractive` ~214 ms en escriptori; en mòbil baix serà bastant pitjor.

El problema no és només el pes: són tres taules per edició (general, masculina, femenina) i totes les edicions alhora, encara que estiguin amagades.

Recomanació forta: **una pàgina per edició**.

- `/resultats` → índex amb targetes (2026, 2025, …) i, com a molt, l'última edició resumida.
- `/resultats/2026` → taules completes d'aquella edició.
- `/resultats/2025`, etc. → `getStaticPaths` des de Sanity.
- Els redirects antics apunten a `/resultats/2026` (millor que un anchor).
- Beneficis: menys HTML per pàgina, millor SEO per any, enllaços compartibles, menys feina al navegador.

Si no es vol canviar l'URL:

- Renderitzar només l'edició seleccionada i carregar la resta sota demanda des d'un JSON.
- O com a mínim, no renderitzar les taules de les edicions tancades fins que l'usuari les obri.
- Afegir `content-visibility: auto` a les seccions llunyanes.

### 2.2 Fonts

S'importen 8 pesos (Inter 400/500/600/700/800 i Oswald 500/600/700). A la home es descarreguen ~100 KB de woff2. Canviar a **fonts variables** (`@fontsource-variable/inter` i `@fontsource-variable/oswald`) redueix peticions i pes, i simplifica el manteniment. Mantenir els `preload` dels dos fitxers crítics.

Comprovar també si `Inter 500` i `Inter 800` s'utilitzen de veritat; si no, eliminar-los.

### 2.3 Logos de patrocinadors

A `SponsorLogo.astro` es fa servir un `<img>` directe amb `?w=400` / `?w=600`:

- No té `width`/`height` → risc de CLS.
- No té `srcset` → mòbil descarrega més del necessari.
- No passa per `Imatge.astro`.

Passar-los pel component `Imatge` o, com a mínim, afegir `width`, `height`, `srcset` i `sizes`. Per a logos petits, 240–320 px sol ser suficient.

### 2.4 Imatges de PortableText

`PortableText.astro` genera `<img src="...?w=1200&auto=format">` sense `srcset`, `width`, `height` ni `decoding`. Passar-ho a `Imatge` o generar un `srcset` amb Sanity. També cal un camp `alt` obligatori a l'Studio.

### 2.5 Cache

`test.cursadelfau.org` retorna:

```text
cache-control: public, max-age=0, must-revalidate
```

per als assets amb hash de `/_astro/*`. Afegir a `public/_headers`:

```text
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
```

I, si es vol, una regla equivalent per a `/fonts/*` o per als fitxers estàtics que no canvien de nom. No posar `immutable` a l'HTML.

### 2.6 Mapes i iframes

Els mapes de Wikiloc i Google Maps es carreguen directament. A més del cost, són tercers que poden instal·lar cookies. Fer una **façana click-to-load**:

- Imatge estàtica + botó "Veure el mapa".
- En clicar, es crea l'iframe.
- Avantatge: menys peticions, millor LCP i compliment més fàcil de la normativa de cookies.

El comentari de `public/_headers` ja parla d'una "façana del mapa", però el codi no la implementa.

---

## 3. Inscripcions i conversió

### 3.1 La pàgina d'inscripcions és un iframe

`/pagina/inscripcions` mostra un text i un iframe de 480 px amb `https://cronocheck.com/fau2026/form`. Quan el període està tancat, l'iframe diu "El període d'inscripcions ha finalitzat" però la resta del web continua venent "Inscripcions" com si res.

Problemes:

- Sense enllaç directe al formulari (si l'iframe falla o el mòbil el talla, no hi ha pla B).
- Alçada fixa de 480 px: el formulari real pot necessitar scroll dins de scroll.
- Sense estat visible a la home/nav (obert/tancat).
- Sense informació de preus, què inclou, devolucions, canvis de dorsal o documentació.

Recomanació:

- Afegir a `edicio` a Sanity: `inscripcionsUrl` (URL), `inscripcionsInici`, `inscripcionsFi` (datetime) i, si cal, `inscripcionsTancades` (boolean).
- Mostrar a la home i a la pàgina un estat clar: "Inscripcions obertes fins al …" o "Inscripcions tancades. Consulta els resultats".
- Posar sempre un enllaç directe "Obre el formulari en una finestra nova" a més de l'iframe.
- Quan estigui tancat, amagar o desactivar el CTA d'inscripció i prioritzar Resultats/Imatges.
- Afegir "Què inclou la inscripció", "Política de devolucions", "Canvi de dorsal" i "Documentació obligatòria".

### 3.2 Preus: hi ha una discrepància

A Sanity, els recorreguts tenen:

- 24 km → 24 €
- 18 km → 22 €
- 9 km → 19 €

El JSON-LD de CronoCheck per a `fau2026` declara `"price": "26.00"`. Pot ser el preu base, el preu final amb despeses o un remain de l'any anterior, però **cal verificar-ho** i alinear-ho. Un visitant que vegi 24 € al web i 26 € al formulari perdrà confiança.

### 3.3 CTA de la fitxa de recorregut

A `src/pages/recorregut/[slug].astro` el botó "Inscriu-t'hi" es mostra sempre, també després de la cursa. La home ja canvia a Resultats/Imatges; la fitxa no. Cal el mateix comportament:

- Abans de la cursa → "Inscriu-t'hi".
- Després de la cursa → "Veure resultats" / "Veure imatges".
- Mostrar la data de l'edició a la fitxa (ara no es veu).

### 3.4 Navegació

- "La Cursa" porta a `/#curses` (recorreguts), no a una visió general. Canviar el nom a "Recorreguts" o fer un desplegable "La Cursa" amb Recorreguts, Programa, Reglament i Palmarès.
- "Inscripcions" sempre és al menú. Quan estigui tancat, cal un estat visual o un desplegable amb "Inscripcions" + "Inscrits".
- Afegir `aria-current="page"` a l'enllaç actiu.
- Al mòbil, el menú no tanca amb `Escape`, no bloqueja el scroll del body i no gestiona el focus. Afegir-ho.

---

## 4. SEO i metadades

### 4.1 El que falta

A `Layout.astro` no hi ha:

- `<link rel="canonical">`
- `<meta property="og:url">`
- `og:image:width` / `og:image:height`
- `twitter:card` quan no hi ha imatge
- `theme-color`
- `manifest`
- `favicon.ico` (els navegadors el demanen; ara dona 404)

A més:

- `resultats`, `programa`, `reglament`, `imatges`, `inscripcions`, `el-fau`, etc. fan servir la **descripció genèrica de la home**. Cal una descripció pròpia per pàgina (120–155 caràcters).
- El títol de la fitxa és `Cursa del Fau 24 km — Cursa del Fau` (marca duplicada). Un template `%s — Cursa del Fau` o un títol específic ho arregla.
- La imatge OG de la home és 1772×1181 → `?w=1200` dona 1200×800, no 1200×630. Afegir `&h=630&fit=crop`.
- La 404 no té `noindex`.
- `test.cursadelfau.org` és indexable: no té `noindex` i el seu `robots.txt` apunta al sitemap de producció (`https://cursadelfau.org/sitemap-index.xml`). Cal protegir l'entorn de test.

Exemple de canònica:

```astro
const canonical = new URL(Astro.url.pathname, Astro.site);
<link rel="canonical" href={canonical} />
<meta property="og:url" content={canonical} />
```

Per a l'entorn de test hi ha dues opcions:

1. **Si test és un projecte/branca separada de Cloudflare Pages**: una variable `PUBLIC_NOINDEX=1` a l'entorn de test i, al layout:

```astro
const esTest = import.meta.env.PUBLIC_NOINDEX === '1';
...
{(noindex || esTest) && <meta name="robots" content="noindex, nofollow" />}
```

2. **Si test és un domini personalitzat de la mateixa build de producció** (és el cas més probable): el build no pot distingir el host, així que cal una **Response Header Rule** a Cloudflare per al host `test.cursadelfau.org`:

```text
X-Robots-Tag: noindex, nofollow
```

Això no afecta `cursadelfau.org`. També es pot fer amb un Worker que afegeixi la capçalera només al host de test. No poseu `Disallow: /` al `robots.txt` de test: si no es pot rastrejar, Google no veurà el `noindex`.

Quan es faci el canvi de DNS, eliminar la regla de test i comprovar que producció no hereta el `noindex`.

### 4.2 JSON-LD

- `startDate` i `endDate` no porten zona horària. Afegir `+02:00` (estiu) o, millor, desar un datetime amb zona a Sanity.
- La home assigna `07:30` a tots els `subEvent`, però cada recorregut té la seva `horaSortida`. Fer servir la de cada recorregut.
- `eventStatus` es calcula en build; si no es rebuildeja després de la cursa, queda "Scheduled". Millor calcular-ho en build i programar un rebuild el dia de la cursa, o fer-ho client-side (menys ideal per SEO).
- Afegir `sameAs` (Facebook/Instagram) a l'organitzador.
- Escapar `</script>` al JSON:

```ts
set:html={JSON.stringify(jsonLd).replace(/</g, '\\u003c')}
```

### 4.3 Sitemap i robots

- `robots.txt` apunta a `https://cursadelfau.org/sitemap-index.xml`, correcte per a producció.
- Quan es migri, redirigir `/sitemap.xml` (WordPress) a `/sitemap-index.xml`.
- Afegir `lastmod` al sitemap si es vol; no és imprescindible.
- Assegurar que les pàgines internes o de proves no surtin al sitemap.

---

## 5. Accessibilitat i UX

Lighthouse dona 100 a la home, resultats i imatges. A la fitxa de recorregut dona **96** per un contrast:

- `Powered by Wikiloc`: `text-stone-500` (#79716b) sobre `stone-100` (#f5f5f4) → **4.38:1** (cal 4.5:1). Canviar a `text-stone-600`.

Altres punts que Lighthouse no detecta:

- **Skip link** ("Salta al contingut") i `<main id="contingut">`.
- **`scroll-margin-top`** a les seccions amb `id` (`#curses`, `#programa`, `#sponsors`, etc.). Amb el header fix, l'ancoratge queda tapat.
- **Menú mòbil**: `Escape`, focus trap, retorn del focus al botó, `aria-expanded` (ja hi és), bloqueig del scroll.
- **Pestanyes de resultats**: `role="tab"` sense `aria-controls` ni `id`; sense navegació amb fletxes; sense `tabindex` rotatiu.
- **Paginació**: afegir `aria-live="polite"` al text "Pàgina X de Y" perquè els lectors de pantalla ho anunciïn.
- **Footer**: l'email `info.cursadelfau@gmail.com` pot desbordar a 768–900 px (`md:grid-cols-4` deixa columnes molt estretes). Fer `md:grid-cols-2 lg:grid-cols-4` i `break-all` a l'email.
- **Tap targets**: els enllaços del footer són petits; afegir `py-2` o `min-h-11`.
- **`prefers-reduced-motion`**: les targetes fan `hover:-translate-y-1` i `scale-105`; desactivar-ho si l'usuari ho demana.
- **Galeries sense portada**: diverses targetes surten blanques. Cal una imatge de fallback o un placeholder amb l'any.

---

## 6. Contingut i producte

Més enllà de la paritat, trobo a faltar contingut que un corredor busca abans d'inscriure's:

- **Info pràctica a la home**: data, hora de sortida, lloc, parking, com arribar, recollida de dorsals.
- **FAQ**: material obligatori, avituallaments, talls, devolucions, canvis de dorsal, menors, gossos, auriculars, polseres, guarda-roba, dutxes.
- **"Què inclou la inscripció"**: samarreta, avituallament, assegurança, dorsal, xip, medalla, sorteigs.
- **Calendari**: botó "Afegir al calendari" (`.ics`) i enllaç a Google Calendar. Molt fàcil i molt útil.
- **Com arribar**: mapa, parking, transport públic, horaris.
- **Inscrits**: llistat o enllaç al llistat oficial.
- **Samarreta**: talles, preu, data límit.
- **Documents**: reglament PDF, track GPX, declaració responsable.
- **Voluntaris**: formulari o correu de contacte.
- **Col·labora / patrocina**: moltes curses tenen una pàgina per captar patrocinadors.
- **Palmarès**: ara és PortableText amb formats inconsistents (`1:46:31` vs `01:46:31`, `1r` vs `1a`). Millor estructurar-ho com a dades (any, guanyador, temps) i generar una taula.
- **Història**: 19 edicions donen molt de si; una línia temporal ajuda a la marca.
- **Premsa**: dossier, logos, fotos de premsa.
- **Legal**: Avís legal, Privacitat i Cookies. Es fan servir incrustacions de tercers (CronoCheck, Wikiloc, Google Maps) i fotos de menors; cal informar-ne.

No cal fer-ho tot de cop. Prioritzaria: info pràctica + FAQ + calendari + inscrits + samarreta + documents + legal.

---

## 7. Model de contingut (Sanity)

### 7.1 Una sola font de veritat

Hi ha **dos** jocs d'schemes:

- `studio/schemas/*` → el que fa servir l'Studio real.
- `sanity/schemas/index.ts` → una còpia antiga/incompleta que no s'usa.

La còpia de `sanity/schemas` no té `heroFons`, `resultats*`, `galeries`, etc. És un parany per a qui hi toqui. Esborrar-la o convertir-la en un README que apunti a `studio/schemas`.

### 7.2 Validacions que falten

A l'Studio:

- `slug` no és obligatori ni únic.
- `any` no és únic.
- No hi ha validació que només hi hagi una edició `estat == "actual"`.
- `preu`, `distanciaKm`, `desnivell` no tenen mínims.
- `avituallaments.km` no es valida contra `distanciaKm`.
- `resultatsSnapshots.nom` hauria de coincidir amb un `resultatsEvents.nom`.
- Les imatges de PortableText no tenen `alt` obligatori.
- `galeries.url` i `embedUrl` no tenen validació d'URL més enllà del tipus.

Afegir validacions evita builds trencats i contingut inconsistent.

### 7.3 Camps que ajudarien

A `edicio`:

- `inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi`, `inscripcionsTancades`.
- `samarreta` (text + imatge + data límit).
- `documents[]` (títol, fitxer, categoria).
- `faq[]` (pregunta/resposta).
- `infoPractica` (parking, transport, recollida).
- `ogImage` (imatge 1200×630 per compartir).
- `resum` / `descripcioSeo` per a metadades.

A `pagina`:

- `descripcioSeo`, `ogImage`.
- `esLegal` o `mostraAlFooter` per separar pàgines legals.

A `recorregut`:

- `resum` per a metadades.
- `desnivellNegatiu` (si es vol mostrar).
- `records` (opcional).

### 7.4 Tipus generats

`@sanity/client` es fa servir amb tipus manuals i `any` a `urlFor`. Sanity pot generar tipus amb `sanity typegen` a partir de l'schema. Això detecta camps que canvien i evita errors de build. És una millora de manteniment gran per poc esforç.

---

## 8. Build, CI i qualitat

### 8.1 Els tests depenen de dades reals

`e2e/home.spec.ts` i `e2e/resultats.spec.ts` van contra Sanity de producció i, en build, contra l'API de Sportmaniacs. Si canvia un resultat, falla un nom o l'API cau, el CI falla per motius aliens al codi.

Recomanació:

- Tests de fum amb **fixtures** o un dataset de test.
- Per als resultats, interceptar l'API amb `page.route()` o generar un build amb snapshots locals.
- Deixar un test separat "contingut de producció" que es pugui executar manualment o programat, no a cada PR.
- Afegir `@axe-core/playwright` a home, resultats, fitxa i inscripcions.
- Afegir un link checker i un test de redirects (301).
- Afegir Lighthouse CI amb pressupostos: LCP < 2,5 s, CLS < 0,1, HTML < 300 KB per pàgina.

### 8.2 CI

`ci.yml` està bé, però:

- Afegir `permissions: contents: read`.
- Afegir `concurrency` per cancel·lar runs antics.
- Pujar traces de Playwright com a artifact si falla.
- Actualitzar `actions/checkout` i `actions/setup-node` a les versions actuals.
- Afegir Dependabot o Renovate.
- Afegir un job de `studio` (typecheck/build) si es toca l'Studio.
- No cal tornar a fer build dins de `preview`: ja es fa servir el build del CI.

### 8.3 Build i dades

- `sanity.fetch` es fa a cada pàgina; el `Footer` consulta Sanity a **cada** pàgina. Es pot memoïtzar amb una promesa a nivell de mòdul o passar les dades globals des d'un layout.
- `resultats.astro` fa crides a Sportmaniacs en build per a cada distància i categoria. Amb `resultatsMode: auto` i sense snapshot, pot fer desenes de peticions. Per a producció, prioritzar **snapshots JSON** i deixar l'API per a un script programat.
- `scripts/snapshot-resultats.mjs` depèn d'`esbuild` transitiu. Afegir-lo a `devDependencies` o fer servir `tsx`.
- L'script puja un asset nou a cada execució i no esborra l'anterior. Afegir neteja o versionat.
- `useCdn: false` està bé per a frescor, però encareix el build. Valorar `useCdn: true` amb revalidació o cache de build.

### 8.4 Errors de Sanity

La home i el footer tenen `try/catch`, però `programa`, `reglament`, `imatges`, `resultats` i les rutes dinàmiques no. Si Sanity falla, el build falla. Per a un web petit pot ser acceptable (fallar fort), però cal decidir-ho i documentar-ho. Si es vol degradar, cal un estat buit i un avís.

---

## 9. Seguretat i compliment

- Afegir `Permissions-Policy` (camera, microphone, geolocation) i, si es pot, `Cross-Origin-Opener-Policy`.
- CSP: ara no n'hi ha. Es pot començar amb `Content-Security-Policy-Report-Only`, moure els scripts inline a mòduls i permetre només `cdn.sanity.io`, `static.cloudflareinsights.com`, `cronocheck.com`, `es.wikiloc.com` i `google.com` segons calgui.
- Escapar el JSON-LD (`</script>`).
- No posar mai un token d'escriptura de Sanity al client. L'Studio i els scripts han de ser els únics que l'usin.
- Filtrar els webhooks de Sanity perquè no rebildin amb esborranys: `!(_id in path("drafts.**"))`.
- Backups: exportació programada del dataset (`sanity dataset export`) i conservació de les 2–3 últimes.
- Monitoratge: UptimeRobot/Better Stack i alertes de fallada de build.
- Privacitat: pàgina de cookies/privacitat i consentiment per a mapes i iframes de tercers. Cloudflare Analytics és sense cookies, però Google Maps i Wikiloc no.

---

## 10. Documentació i manteniment

- `README.md` diu que l'Studio **no es desplega**, però `cursadelfau.sanity.studio` respon i `sanity.cli.ts` té `studioHost: 'cursadelfau'`. Actualitzar el README: l'Studio sí que es desplega amb `npm run deploy` des de `studio/`.
- `AGENTS.md` i `CLAUDE.md` són gairebé iguals i només tenen instruccions genèriques d'Astro. Afegir-hi:
  - Comandes reals (`check`, `build`, `test:e2e`, `snapshot:resultats`).
  - Mapa de carpetes i responsabilitats.
  - Convencions: català, `Imatge.astro`, `PortableText`, `sanity.ts` com a únic lloc de queries, no duplicar schemes.
  - Definition of Done: check + build + test + Lighthouse/axe + redirects.
  - Què no tocar: `dist/`, `.astro/`, `studio/.sanity/`.
- Crear `docs/` amb `ARQUITECTURA.md`, `MODEL-CONTINGUT.md`, `DESPLEGAMENT.md`, `MIGRACIO.md` i un `specs/` lleuger.
- Afegir un `CHANGELOG.md` o mantenir releases etiquetades.
- Afegir un `.editorconfig` i un formatter (Biome o Prettier + plugin d'Astro).
- Afegir un `LICENSE` si el repo és públic i voleu permetre'n l'ús; si no, valorar fer-lo privat.

---

## 11. Sobre Gentle-AI i OpenSpec

### Resposta curta

**No instal·laria Gentle-AI ara mateix. OpenSpec només el provaria per a canvis grans i concrets** (migració, resultats per edició, model d'inscripcions). Per al dia a dia, un `AGENTS.md` fort + `docs/` + una plantilla de spec és millor retorn amb menys complexitat.

### Què és cada cosa

| Eina | Què fa | Encaix aquí |
|---|---|---|
| **OpenSpec** | Flux de *spec-driven development*: proposal → specs → tasks → apply → archive. Crea `openspec/specs` (estat actual) i `openspec/changes` (canvis actius). Compatible amb OpenCode. | Bo si hi ha diversos canvis grans en paral·lel o cal un rastre de decisions. Massa cerimònia per a retocs de contingut o CSS. |
| **Gentle-AI** | Configura els agents (OpenCode, Claude Code, Cursor, Codex…) amb memòria persistent, skills, MCP, persones i revisió opcional. | Útil si treballes amb diversos agents/repos i vols homogeneïtzar. Aquí ja tens `AGENTS.md` i un sol repositori; afegeix fitxers generats i una capa que cal mantenir. |
| **GitHub Spec Kit** | `specify → plan → tasks → implement`, amb `/speckit.*`. | Més pesat que OpenSpec; pensat per a equips i projectes més grans. No el prioritzaria. |
| **BMAD** | Metodologia completa amb rols/agents. | Massa per a aquest web. |

### Per què no Gentle-AI (ara)

- No et falta un framework d'agents: et falta **documentació del projecte** i **criteris d'acceptació**. Això es resol amb `AGENTS.md` i `docs/`.
- Gentle-AI afegeix memòria persistent i skills; la memòria pot quedar desactualitzada i contradir el codi. En un web que canvia de contingut cada temporada, això és un risc.
- El cost real no és instal·lar-lo, és mantenir la configuració i ensenyar els agents a no desviar-se.
- Té sentit si: treballes amb 2+ repos, 2+ agents i vols compartir memòria/skills. No és el cas ara.

### Quan sí OpenSpec

Adoptaria OpenSpec si es compleix alguna d'aquestes:

- Hi ha **2 o més features grans en paral·lel** (migració + resultats + inscripcions).
- Entra **una altra persona o agent** que ha de poder reprendre el context sense haver de parlar amb tu.
- Necessites **traçabilitat** de per què es va prendre una decisió (SEO, redirects, model de dades).
- Els canvis toquen **dades i URL pública**, on un error és car.
- Vols que cada PR tingui una spec amb criteris d'acceptació verificables.

No l'adoptaria per a:

- Canvis de text, imatges o colors.
- Retocs de CSS.
- Bugs petits.
- Si no tens temps de mantenir `openspec/changes` net.

### Pla mínim que recomano (sense framework)

1. **`AGENTS.md`** amb comandes, arquitectura, convencions i Definition of Done.
2. **`docs/ARQUITECTURA.md`**: flux Sanity → build → Cloudflare, queries, rutes.
3. **`docs/MODEL-CONTINGUT.md`**: documents, camps, validacions, cicle de vida de l'edició.
4. **`docs/MIGRACIO.md`**: inventari d'URLs, redirects, checklist de DNS i Search Console.
5. **`docs/specs/`** amb una plantilla:

```md
# Títol
## Context
## Objectiu
## Fora d'abast
## Criteris d'acceptació
## Pla de proves
## Desplegament i rollback
```

6. **Checklist de PR**: check + build + e2e + axe + redirects + mida de pàgina.

Amb això ja tens el 80% del valor d'OpenSpec sense la corba d'aprenentatge.

### Si vols provar OpenSpec

```bash
npx @fission-ai/openspec@latest init
```

(Comprova la comanda a la documentació actual; pot variar.)

Després:

- Crea un canvi només per a `migracio-web-vella`, un altre per a `resultats-per-edicio` i un altre per a `inscripcions-estat`.
- Mantén les specs curtes (1 pàgina) i amb criteris verificables.
- No specifiquis canvis de contingut ni CSS.
- Arxiva els canvis quan es despleguin.
- Revisa `openspec/changes` al PR; si no s'actualitza, no serveix.

---

## 12. Pla suggerit

### Setmana 1 — P0

- [ ] `_redirects` + regles `www`/`http` + pla de DNS.
- [ ] Pàgines `Inscrits`, `Samarreta`, `Documents` (o redirects temporals).
- [ ] Estat d'inscripcions + enllaç directe a CronoCheck.
- [ ] Canònica, `og:url`, descripcions úniques, OG 1200×630.
- [ ] `noindex` a `test.cursadelfau.org` i a la 404.
- [ ] Cache immutable a `/_astro/*`.
- [ ] `id` a les seccions de resultats/imatges.

### Setmana 2 — rendiment i UX

- [ ] Separar `/resultats/[any]`.
- [ ] CTA de la fitxa segons la data + data de l'edició.
- [ ] `scroll-margin-top`, skip link, focus al menú mòbil.
- [ ] Contrast de "Powered by Wikiloc".
- [ ] Footer responsive + tap targets.
- [ ] Portades de galeria amb fallback.

### Setmana 3 — qualitat

- [ ] Tipus generats de Sanity + neteja de schemes duplicats.
- [ ] Validacions a l'Studio.
- [ ] Tests amb fixtures + axe + link checker + redirects.
- [ ] Lighthouse CI amb pressupostos.
- [ ] `docs/` + `AGENTS.md` + plantilla de specs.

### Més endavant

- [ ] Fonts variables, logos amb `srcset`, façana de mapes.
- [ ] FAQ, info pràctica, calendari `.ics`, pàgina de voluntaris/patrocinadors.
- [ ] i18n (castellà/anglès) si interessa públic de fora.
- [ ] Resultats en directe, si el proveïdor ho permet.

---

## Annexe A — Inventari de la web antiga

URLs trobades al sitemap de `www.cursadelfau.org`:

- Pàgines: `ermita-del-fau`, `inscripcions`, `macanet-de-cabrenys`, `reglament-2019`, `reglament-2020`, `classificacions`, `programa-2021`, `volta-a-larnera`, `cronoescalda-al-fau`, `classificacions-2020`, `declaracio-responsable`, `localitzacions`, `media`, `media-2`, `media-3`, `puja-i-baixa-per-fontfreda-18km`, `resultats-2023`, `resultats-2024`, `imatges-2024`, `inscrits`, `samarreta-2026`, `resultats-2025`, `imatges-2025`, `resultats-2026`, `imatges-2026`, `contact`.
- Posts i categories de WordPress: irrellevants per al web nou; redirigir o 410.

També hi ha `www` i `http` servint sense redirect a àpex/https. Cal corregir-ho alhora que el DNS.

---

## Annexe B — Què he mirat

- `src/layouts/Layout.astro`, `src/pages/*`, `src/components/*`, `src/lib/*`.
- `studio/schemas/*`, `sanity/schemas/index.ts`, `studio/sanity.config.ts`, `studio/sanity.cli.ts`.
- `e2e/*`, `playwright.config.ts`, `.github/workflows/ci.yml`.
- `public/_headers`, `public/robots.txt`, `README.md`, `AGENTS.md`, `.gitignore`.
- Sanity: edició actual, recorreguts, sponsors, pàgines, galeries.
- `test.cursadelfau.org`: home, resultats, fitxa 24 km, imatges, programa, inscripcions; Lighthouse; capçaleres; mides; HTML; sitemap; robots.
- Web antiga: sitemap de WordPress i enllaços del menú.

---

## Annexe C — Mesures

| Mètrica | Valor |
|---|---|
| `/resultats` HTML sense comprimir | 2.355 KB |
| `/resultats` amb Brotli | ~105 KB |
| `/resultats` nodes DOM | 31.235 |
| `/resultats` files `<tr>` | 4.076 |
| Home: recursos totals | ~525 KB |
| Home: imatges | ~383 KB (37 imatges) |
| Home: fonts woff2 | ~100 KB (7 fitxers) |
| Sponsor logos sense `width`/`height` | 32 |
| Lighthouse home/resultats/imatges | 100 / 100 / 100 |
| Lighthouse fitxa 24 km (accessibilitat) | 96 (contrast 4,38:1) |
| `cache-control` d'un asset `/_astro/*` | `public, max-age=0, must-revalidate` |
| Canonical / `og:url` | absents |
| `noindex` a `test.cursadelfau.org` | absent (i `robots.txt` apunta al sitemap de producció) |
