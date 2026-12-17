# Design

## Context

Vegeu `proposal.md` i els specs `seguretat-contingut`, `capcaleres-seguretat` i `legal-privacitat`. Estat actual:

- `PortableText.astro` interpola `alt` directament en un atribut HTML i construeix imatges amb `?w=1200`.
- Diverses pàgines fan servir `embedUrl`, `mapaEmbedUrl`, `resultatsEmbed` i URLs de sponsors directament en `iframe src`/`href`.
- Alguns iframes no tenen `sandbox` ni `referrerpolicy`; els iframes de tercers es carreguen a l'inici.
- `public/_headers` té HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` i cache immutable, però no `Permissions-Policy` ni CSP (documentat explícitament com a exclòs).
- No hi ha pàgines legals ni política de cookies.

## Goals / Non-Goals

**Goals:**

- Eliminar vectors d'injecció HTML/URL des de Sanity.
- Reduir exposició a tercers i cookies abans d'interacció.
- Capçaleres de seguretat modernes amb una migració segura de CSP.
- Pàgines legals bàsiques enllaçades.

**Non-Goals:**

- Substituir el proveïdor d'analítica si no és necessari.
- Gestionar un banner de consentiment complex si finalment només s'usen recursos essencials/sense cookies i embeds click-to-load.
- Fer una auditoria legal completa (el contingut legal l'ha de validar l'organització).

## Decisions

### Escapament i validació centralitzats

- Crear `src/lib/seguretat.ts` amb helpers d'escapament d'atributs/text i validació d'URLs:
  - `urlExternaSegura(url)`: només `https:`.
  - `urlIframePermesa(url)`: `https:` + allowlist de dominis (Wikiloc, Google Maps, Sportmaniacs, CronoCheck, Strava si s'afegeix).
- `PortableText.astro` ha d'escapar tot valor abans d'interpolar-lo o passar-lo per l'escape del renderer; les imatges es generen amb `urlFor` i atributs controlats.
- En URLs invàlides: no renderitzar l'element i fer `console.warn` al build; opcionalment fallar en mode estricte.

### Mapa propi del recorregut en lloc de l'iframe de Wikiloc

- **Problema**: l'iframe de Wikiloc a `recorregut/[slug].astro` afegeix 29 peticions en 17 dominis (el seu JS, estils, teseles i píxels) i no es pot limitar des de fora: `sandbox` sense `allow-scripts` el trenca i `loading="lazy"` només ajorna la càrrega.
- **Decisió**: deixar de fer servir l'iframe i dibuixar el mapa nosaltres amb **Leaflet** (BSD, ~45 KB gzip) i les **teseles obertes de l'ICGC** (`geoserveis.icgc.cat` + `tilemaps.icgc.cat`), amb atribució «© ICGC» dins del mapa. Hi ha un selector segmentat amb **Satèl·lit** per defecte (ortofoto + toponímia) i **Mapa** (Mapa Base Simplificat de l'ICGC); només es carrega la capa activa. El track surt del **GPX que ja es descarrega en build** per al perfil d'elevació, així que no cal cap dada nova ni cap pas d'edició.
- **Per què**: el mapa es veu des del primer moment (com a `matxos.cat`), passa d'1 iframe a 1 proveïdor de tercers (`icgc.cat`), desapareixen les cookies d'enquestes/píxels de Wikiloc, i podem estilitzar el track amb la marca (taronja, sortida/arribada, avituallaments amb km de Sanity). El satèl·lit combina ortofoto (JPEG lleuger) + toponímia (PNG de 4 KB), tan lleuger com el topogràfic.
- **Conseqüències**: el mapa requereix JavaScript; amb `<noscript>` s'ofereix el GPX i l'enllaç a Wikiloc. Si un recorregut no té GPX no s'incrusta res: es mostra un enllaç al mapa extern. `mapaEmbedUrl` deixa de ser una URL d'iframe i passa a ser un enllaç extern (es manté la validació d'esquema https).
- **Alternatives descartades**: imatge de mapa generada en build (més lleugera però sense zoom) i façana damunt de Wikiloc (manté les 17 connexions després del clic).

### Mapa de localitzacions propi

- El Google My Maps de Localitzacions s'obre en build (`src/lib/localitzacions.ts`): es descarrega el seu KML amb el mateix `mid` de l'`embedUrl` i s'extreuen els placemarks (nom i coordenades).
- `MapaPunts.astro` els dibuixa amb `creaMapa()` (`src/lib/mapa.ts`, compartit amb el mapa dels recorreguts): Leaflet + ICGC, selector Satèl·lit/Mapa (Mapa Base Simplificat), marcadors amb icones (bandera, aparcament, dutxa, dorsal, seu), popup i llegenda accessible. `Cursa del Fau` es mostra com a «Recollida de dorsals · dia de la cursa» (Camp de Futbol, icona de dorsal) i `Recollida de dorsals` com a «dia abans» (Seu del CEM · Rectoria, icona de seu). El visitant no rep cap petició a Google i no ha de clicar cap botó.
- L'enllaç «Obre a Google Maps» queda a la capçalera de la secció. Si el KML falla en build, es cau a `FacanaEmbed`.

### Façana click-to-load

- Component `FacanaEmbed.astro` amb props `url`, `titol`, `text`, `origen`, `accio`, `alcada` i `sandbox`.
- Renderitza una targeta amb el botó accessible; només en fer clic crea l'iframe amb `sandbox`, `referrerpolicy="strict-origin-when-cross-origin"`, `loading="lazy"` i `title`, i gestiona els estats `inicial` → `carregant` → `carregat`.
- S'aplica a l'iframe legacy de Sportmaniacs (`resultats/[any].astro`); Google Maps de Localitzacions ja no és un iframe, Wikiloc tampoc, i el formulari de CronoCheck (`pagina/inscripcions`) s'incrusta directament amb `EmbedDirecte.astro` sense façana ni clic.
- Benefici de rendiment i privacitat; el detall de `resultats` es coordina amb els altres changes.

### Capçaleres i CSP

- `public/_headers`: `Permissions-Policy: camera=(), microphone=(), geolocation=()` i `Content-Security-Policy` enforcing amb allowlists tancades (script-src self + beacon de Cloudflare; img-src self, data:, cdn.sanity.io i teseles ICGC; connect-src self + cloudflareinsights.com; frame-src cronocheck.com, sportmaniacs.com i www.google.com; style-src self + unsafe-inline per Leaflet/atributs style). Es mantenen HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy i la cache immutable de `/_astro/*`.
- Per evitar `unsafe-inline` a `script-src`, `astro.config.mjs` defineix `vite.build.assetsInlineLimit: 0`: tots els scripts de component surten a fitxers externs a `/_astro/*.js`. Els únics blocs inline que queden són dades JSON-LD/JSON, no executables. Estils: `'unsafe-inline'` es manté perquè Leaflet i components posen atributs `style`.
- Fases: primera passada amb `Content-Security-Policy-Report-Only` al preview recollint `securitypolicyviolation` (0 violacions), i després canvi a enforcing validat amb 0 violacions de CSP, 0 errors de consola i l'E2E complet. Cada tercer nou s'afegeix a `_headers` + `DOMINIS_IFRAME_PERMESOS` + pàgines legals (procediment a `docs/OPERACIONS.md`).

### Pàgines legals

- `src/pages/avis-legal.astro`, `src/pages/privatitat.astro` i `src/pages/cookies.astro` són pàgines estàtiques amb el marc comú `PaginaLegal.astro`; s'enllacen des de la barra legal del footer de totes les pàgines.
- El text legal és responsabilitat de l'organització: cada pàgina mostra un avís visible d'esborrany i cal completar NIF/domicili abans de publicar. Privacitat i Cookies identifiquen Cloudflare, CronoCheck, Sportmaniacs, Google Maps, Wikiloc, ICGC, Sanity i Facebook/Instagram, finalitats, base jurídica, drets i gestió de cookies.
- Els embeds no essencials (Sportmaniacs legacy i fallback de Google Maps) es carreguen amb façana click-to-load; CronoCheck a Inscripcions és el contingut sol·licitat i es carrega directament.

## Risks / Trade-offs

- [CSP trenca funcionalitats] → fase Report-Only i revisió de violacions a test abans d'enforcing; proves E2E de menú, resultats i embeds.
- [Allowlist d'iframes massa restrictiva] → centralitzar dominis en un sol lloc i documentar com afegir-ne.
- [Iframes sandbox massa restrictiu] → provar cada embed amb els permisos mínims necessaris (scripts, same-origin, popups) i documentar.
- [Contingut legal inadequat] → marcar com a esborrany i demanar revisió abans de publicar; no inventar dades de contacte o base jurídica.
- [Canvis de render Portable Text] → tests visuals/E2E de pàgines amb imatges i text.

## Migration Plan

1. Implementar helpers i escapat, validació i façanes; verificar pàgines amb contingut ric i embeds a preview.
2. Afegir `Permissions-Policy` i CSP Report-Only; recollir i resoldre violacions a test.
3. Publicar les pàgines legals (amb text revisat) i enllaços al footer.
4. Activar CSP enforcing després de verificació; monitoritzar errors.
5. Rollback: retirar la capçalera CSP o tornar-la a Report-Only; revertir canvis de components si alguna pàgina queda afectada.

## Open Questions

- Qui redacta i valida el text legal (Avís legal, Privacitat, Cookies)?
- Es pot eliminar o mantenir el beacon de Cloudflare? Determina si cal banner de consentiment.
- Cal afegir Strava a la llista de dominis permesos en el futur?
