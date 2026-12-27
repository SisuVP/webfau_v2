# Model de contingut (Sanity)

Projecte `e497m7tn`, dataset `production`, API version `2026-01-01`.

**Font de veritat dels schemas:** `studio/schemas/`.
`sanity/schemas/index.ts` és una còpia antiga (contracte inicial) que **no s'usa** ni té tots els camps actuals; no editar-la pensant que canvia l'Studio.

Cinc tipus de document:

1. `edicio`
2. `recorregut`
3. `pagina`
4. `sponsor`
5. `faq`

---

## `edicio` — `studio/schemas/edicio.ts`

Any de la cursa. La web agafa l'edició amb `estat == "actual"` per a home, programa, reglament i JSON-LD; totes les edicions (ordenades per `any desc`) alimenten resultats i galeries.

| Camp | Tipus | Ús a la web |
| :-- | :-- | :-- |
| `any` | number (obligatori, min 2007) | Títol de secció, claus d'edició, preview |
| `data` | date (obligatori) | Data de la cursa a home, JSON-LD, targeta |
| `estat` | `propera` \| `actual` \| `historica` | Selecciona l'edició actual; filtra visibilitat de resultats |
| `previsualitzar` | boolean | Només en edicions `propera`: si és `true`, la web la mostra com a edició actual (vista prèvia) sense canviar quin document té `estat: actual` |
| `cartell` | image (hotspot) | Cartell de la home |
| `heroFons` | image (hotspot) | Fons del hero; si és buit, fallback a la portada d'un recorregut |
| `recorreguts` | array de referències a `recorregut` | Recorreguts de l'edició a la home |
| `programa` | array de `block` | Pàgina `/programa` |
| `reglament` | array de `block` | Pàgina `/reglament` |
| `inscripcionsUrl` | url | Enllaç directe a CronoCheck (només `https`) |
| `inscripcionsInici` | datetime | Inici del període d'inscripcions (estat `propera`/`oberta`) |
| `inscripcionsFi` | datetime | Fi del període d'inscripcions (estat `tancada`) |
| `inscripcionsEmbedUrl` | url (opcional) | URL de l'iframe si difereix de l'enllaç directe |
| `resultatsEmbed` | url | Iframe legacy de resultats |
| `resultatsLinks` | array `{ titol, url }` | Enllaços externs / PDFs de classificacions |
| `resultatsEvents` | array `{ nom, eventId }` | Events de l'API Sportmaniacs; `eventId` és l'UUID de l'event |
| `resultatsSnapshots` | array `{ nom, dades (file JSON), actualitzat }` | Snapshot immutable de classificacions; aparellat per `nom` normalitzat |
| `resultatsFontNom` | string | Nom del proveïdor mostrat (per defecte Sportmaniacs) |
| `resultatsMode` | `auto` \| `json` \| `api` \| `iframe` | Força la font de resultats |
| `galeries` | array `{ titol, url, portada }` | Pàgina `/imatges`, targetes per edició |

Notes:

- `nom` de `resultatsEvents` i `resultatsSnapshots` s'ha de correspondre amb la distància (`24 km`, `18 km`, `9 km`) perquè l'aparellament amb `recorreguts` funcioni.
- Cada edició amb resultats genera la seva pròpia URL (`/resultats/AAAA/`); el `nom` de cada distància també dona la clau d'URL (`?dist=24km`). Si canvieu el nom a l'Studio, canvieu la clau d'URL d'aquella distància.
- `estat` s'ha de gestionar amb un protocol clar (vegeu `docs/OPERACIONS.md`): només una edició hauria de ser `actual`.
- Les inscripcions són externes (CronoCheck): el formulari només s'incrusta a `/inscripcions/` quan l'estat calculat és `oberta`. El document `pagina` amb slug `inscripcions` es fa servir només com a text introductori quan està obert i no genera `/pagina/inscripcions/` (redirect 301).

---

## `recorregut` — `studio/schemas/recorregut.ts`

Distància/recorregut de la cursa.

| Camp | Tipus | Ús a la web |
| :-- | :-- | :-- |
| `nom` | string (obligatori) | Títol de fitxa i targetes |
| `slug` | slug (source: nom) | URL `/recorregut/[slug]/` |
| `distanciaKm` | number | Fitxa, targetes, descripcions |
| `desnivell` | number (m positius) | Fitxa, targetes |
| `preu` | number (€) | Fitxa i home |
| `perA` | string | Fitxa tècnica |
| `horaSortida` | string | Fitxa; pendent d'usar al JSON-LD `subEvent` |
| `tempsMaxim` | string | Fitxa |
| `alcadaMin` / `alcadaMax` | number (m) | Fitxa |
| `avituallaments` | array `{ punt, km }` | Marcadors del perfil SVG, del mapa (interpolats pel km) i taula de fitxa |
| `talls` | array `{ punt, horaLimit }` | Fitxa |
| `mapaEmbedUrl` | url | Enllaç «Veure'l a Wikiloc» i fallback si no hi ha GPX (ja no s'incrusta com a iframe) |
| `perfil` | image | Fallback si no es pot generar el perfil SVG del GPX |
| `puntSortida` | string | Fitxa |
| `trackGpx` | file (`.gpx`) | Genera el perfil SVG i el mapa en build i s'ofereix com a descàrrega |
| `imatge` | image (hotspot) | Portada de targeta/fitxa i fallback del hero |
| `descripcio` | array `block` \| `image` | Cos de la fitxa (Portable Text) |

---

## `pagina` — `studio/schemas/pagina.ts`

Pàgines lliures (El Fau, Maçanet de Cabrenys, Localitzacions, Contacte…). `palmares` ja no és una pàgina activa: el document antic queda a Sanity com a llegat i `/pagina/palmares/` fa un redirect 301 a `/palmares/` (vegeu la secció «Palmarès i rànquing»).

| Camp | Tipus | Ús a la web |
| :-- | :-- | :-- |
| `titol` | string (obligatori) | Títol i capçalera |
| `slug` | slug (source: titol) | URL `/pagina/[slug]/` |
| `cos` | array `block` \| `image` | Contingut Portable Text (la marca «code» no es fa servir i es renderitza com a text normal); les imatges han de portar `alt` |
| `embedUrl` | url | A Localitzacions, font del mapa propi (KML del My Maps en build) i de l'enllaç «Obre a Google Maps»; a la resta, iframe opcional amb façana click-to-load |
| `mostraAlMenu` | boolean (initial: true) | Si true, apareix al menú/footer (`paginesMenu`) |
| `ordre` | number | Ordre al menú |

A **Localitzacions**, el mapa propi tradueix els noms dels placemarks del Google My Maps: `Sortida - Arribada` (bandera), `Aparcament`, `Dutxes`, `Recollida de dorsals` (recollida el dia abans a la Seu del CEM, símbol vectorial del CEM) i `Cursa del Fau` (recollida el dia de la cursa al Camp de Futbol, icona de dorsal). Si s'afegeix un placemark nou amb un altre nom, surt amb icona de pin i el mateix nom. Els logos originals del CEM són a `docs/logos/`.

---

## `faq` — `studio/schemas/faq.ts`

Preguntes freqüents de `/faqs/`. Cada document és una pregunta; es mostren ordenades per `ordre` i generen el JSON-LD `FAQPage`.

| Camp | Tipus | Ús a la web |
| :-- | :-- | :-- |
| `pregunta` | string (obligatori) | Títol del desplegable |
| `resposta` | array de `block` | Cos de la resposta (Portable Text) i text del JSON-LD |
| `ordre` | number | Ordre de les preguntes (menor a major) |

## Pàgines pròpies

A més de `/pagina/[slug]/`, hi ha rutes pròpies que no generen duplicat a `/pagina/...`:

- `/inscripcions/` — estat i formulari; el document `pagina` amb slug `inscripcions` només és el text introductori.
- `/palmares/` i `/ranking/` — generades des de `src/data/`.
- `/faqs/` — preguntes freqüents des dels documents `faq`.
- `/voluntaris/` — el document `pagina` amb slug `voluntaris` s'edita a Sanity però té ruta pròpia; `/pagina/voluntaris/` fa redirect 301.

## `sponsor` — `studio/schemas/sponsor.ts`

| Camp | Tipus | Ús a la web |
| :-- | :-- | :-- |
| `nom` | string (obligatori) | Nom accessible del logo |
| `logo` | image | Logo mostrat |
| `url` | url | Enllaç extern |
| `categoria` | `principal` \| `colaborador` \| `institucional` | Agrupació a la home |
| `ordre` | number | Ordre |
| `colorFons` | `blanc` \| `negre` \| `taronja` \| `gris` | Fons de targeta |
| `colorHex` | string `#rrggbb` o `#rgb` | Fons personalitzat; té prioritat sobre el preset |

---

## Queries GROQ

Totes les consultes són a `src/lib/sanity.ts` (`queries`):

- `edicioActual` — edició `actual` + recorreguts referenciats.
- `recorreguts` — tots els recorreguts (targetes).
- `recorregutSlugs` — slugs per a `getStaticPaths`.
- `recorregutBySlug` — detall complet d'un recorregut (inclòs `trackGpxUrl`).
- `sponsors` — sponsors ordenats.
- `edicionsResultats` — edicions amb configuració de resultats.
- `edicionsGaleries` — edicions amb galeries.
- `paginaSlugs` — slugs de pàgines.
- `paginaBySlug` — detall d'una pàgina.
- `paginesMenu` — pàgines marcades per al menú/footer.
- `faqs` — preguntes freqüents ordenades per `ordre`.

## Pàgines legals

Les pàgines **Avís legal** (`/avis-legal/`), **Política de privacitat** (`/privacitat/`) i **Política de cookies** (`/cookies/`) són pàgines estàtiques d'Astro (no són a Sanity):

- `src/pages/avis-legal.astro`
- `src/pages/privacitat.astro`
- `src/pages/cookies.astro`
- El marc comú (Layout, Header, Footer, títol i avís d'esborrany) és `src/components/PaginaLegal.astro`; l'estil del text és la classe `.legal` de `src/styles/global.css`.

Com editar-les:

1. El text és dins de cada pàgina `.astro`; els elements habituals són `<h2>`, `<p>`, `<ul>`, `<a href="...">`, i a Cookies una `<table>` dins d'un `<div class="overflow-x-auto">`.
2. Les pàgines legals es van revisar el desembre de 2026 i ja no porten l'avís d'esborrany; mostren la data «Darrera actualització: desembre de 2026» des de `PaginaLegal.astro`. Si es tornen a modificar de fons, cal actualitzar la data. Les dades identificatives del Club Excursionista Maçanetenc (CIF G17822032, C/ Rectoria 16, 17720 Maçanet de Cabrenys) i el correu `info@clubexcursionistamassanetenc.cat` ja són a Avís legal i Privacitat; si canvien, cal actualitzar-les totes dues pàgines.
3. Si s'afegeix o es canvia un servei de tercers (script, imatge, iframe, analítica, xarxa social), cal actualitzar:
   - la pàgina de **Privacitat** (responsable, finalitat, base jurídica, destinatari i enllaç a la seva política);
   - la pàgina de **Cookies** (taula de serveis, si instal·len cookies o emmagatzematge i quan es carreguen);
   - la CSP de `public/_headers` i, si és un iframe, `DOMINIS_IFRAME_PERMESOS` a `src/lib/seguretat.ts` (vegeu `docs/OPERACIONS.md`);
   - el footer només si cal afegir un enllaç legal nou (la barra inferior enllaça les tres pàgines legals a través de `Footer.astro`).
4. Les pàgines legals les enllaça el footer de totes les pàgines (`<nav aria-label="Legal">`), i hi ha tests a `e2e/legal.spec.ts` que comproven les URL, els títols, la data d'actualització (i que no queda cap avís d'esborrany) i que les polítiques esmentin els tercers.

## Palmarès i rànquing de podis

Les pàgines `/palmares/` i `/ranking/` no surten de Sanity: es generen en build a partir de dos fitxers transcrits literalment dels PDF de `docs/`, que són la font definitiva. Els noms, accents, noms de distància i temps no es corregeixen ni s'unifiquen visiblement, i no hi ha cap càlcul de rànquing al build.

- `src/data/palmares.json` — podis de 2008–2026 transcrits del PDF de palmarès.
  - `edicions`: `any`, `roma` i `proves`. Cada prova té `id`, `etiqueta` (distància o títol especial com `Podi publicat` o `Volta a l’Arnera`), `tipus` (`oficial`, `virtual`, `provisional`, `sense-dades`), `nota`, `comptaRanking` (metadada informativa del PDF) i `podis` M/F amb `pos`, `nom` (literal) i `temps` (`null` si no n'hi ha).
  - Excepcions transcrites: 2017 amb 8 i 14 km `sense-dades`; 2020 amb el podi virtual (marcat `2020*` al rànquing) i la Volta a l’Arnera provisional; 2021 amb temps `null`.
- `src/data/ranking.json` — top 20 M/F transcrit del PDF de rànquing: `masculi` i `femeni`, amb `posicio`, `nom`, `podis` i `detall` (`any · distància · posició`). Inclou el marcatge `2020*` i les exclusions que ja figuren al PDF.

`src/lib/palmares.ts` només carrega i valida l'estructura d'aquests dos fitxers (`validaPalmares()` i `validaRanking()`); `/palmares/` i `/ranking/` mostren directament aquestes dades. El document `pagina/palmares` de Sanity queda com a llegat: no genera ruta i `/pagina/palmares/` redirigeix 301 a `/palmares/`.

## Camps candidats (no existeixen encara)

Proposats a `docs/REVISIO-2026-12.md`:

- `edicio`: `descripcioSeo`, `ogImage`, `inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi`, `faq`, `infoPractica`, `documents`.
- `pagina`: `descripcioSeo`.
- Validacions: slug únic/obligatori, `any` únic, només una edició `actual`, `alt` obligatori a imatges de Portable Text.
