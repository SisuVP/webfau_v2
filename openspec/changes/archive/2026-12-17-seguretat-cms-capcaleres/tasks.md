# Tasks

## 1. Contingut segur i validació d'URLs

- [x] 1.1 Crear `src/lib/seguretat.ts` amb escapament d'atributs/text, validació d'URLs externes (http/https) i allowlist d'iframes https, i afegir proves de funció amb casos invàlids (`javascript:`, http a iframe, domini desconegut) a `e2e/seguretat.spec.ts`
- [x] 1.2 Escapar tot el text i atributs de Sanity a `src/components/PortableText.astro` i generar les imatges amb `urlFor`, verificant amb un cas de prova amb cometes i `<`/`>`
- [x] 1.3 Validar `embedUrl`, `mapaEmbedUrl`, `resultatsEmbed` i URLs de sponsors a les pàgines i components corresponents, amb avís de build si són invàlides
- [x] 1.4 Revisar tots els iframes i enllaços externs i afegir `sandbox`, `referrerpolicy`, `loading="lazy"`, `title` i `rel="noopener noreferrer"` de forma consistent

## 2. Mapa propi i façana click-to-load

- [x] 2.1 Ampliar `src/lib/perfil.ts` amb `carregaTraca`, `simplificaTraca` i `puntAKm` per reutilitzar el GPX del perfil al mapa, sense descarregar-lo dues vegades
- [x] 2.2 Crear `src/components/MapaRecorregut.astro`: Leaflet amb teseles obertes de l'ICGC, selector segmentat Satèl·lit (per defecte: ortofoto + toponímia) / Mapa (Mapa Base Simplificat), track, sortida/arribada i avituallaments, carregat a l'inici (sense façana) i amb atribució visible dins del mapa
- [x] 2.3 Substituir l'iframe de Wikiloc a `recorregut/[slug].astro` pel mapa propi; deixar Wikiloc com a enllaç extern i documentar que `mapaEmbedUrl` passa a ser un enllaç, no un embed
- [x] 2.4 Afegir un test E2E que comprovi el mapa propi i que no hi ha cap petició a `wikiloc.com` a `/recorregut/cursa-del-fau-24-km/`
- [x] 2.5 Crear el component de façana reutilitzable amb botó accessible i estat carregat i verificar que el DOM inicial no conté l'iframe
- [x] 2.6 Aplicar la façana a l'iframe legacy de resultats i incrustar directament el formulari de CronoCheck (inscripcions) amb `EmbedDirecte.astro`, verificant que els dos embeds funcionen
- [x] 2.7 Substituir el mapa de Google Maps de Localitzacions per un mapa propi (Leaflet + ICGC) amb els punts del Google My Maps llegits en build (`src/lib/localitzacions.ts`), amb icones (bandera, aparcament, dutxa, dorsal, seu), detalls de lloc, llegenda i test E2E (`e2e/localitzacions.spec.ts`), sense iframe ni petició a Google

## 3. Capçaleres de seguretat i CSP

- [x] 3.1 Afegir `Permissions-Policy` a `public/_headers` i verificar amb `curl -I` al preview/test que les capçaleres existents i la cache immutable es mantenen
- [x] 3.2 Desplegar `Content-Security-Policy-Report-Only` amb la política restrictiva al preview i recollir les violacions navegant per home, resultats, recorreguts, pàgines i imatges (0 violacions inesperades)
- [x] 3.3 Resoldre les violacions: `vite.build.assetsInlineLimit: 0` fa externs els scripts d'Astro (sense inline executables) i s'ajusten les allowlists de la CSP; verificar que menú, resultats, mapes, façanes i beacon funcionen
- [x] 3.4 Activar la CSP en mode enforcing al preview/test, verificar zero errors de consola (17 rutes + E2E 22/22) i documentar la política i les allowlists a `docs/ARQUITECTURA.md`

## 4. Pàgines legals i documentació

- [x] 4.1 Crear les pàgines d'Avís legal, Política de privacitat i Política de cookies (contingut esborrany marcat per a revisió) i verificar que es generen amb URL pròpia
- [x] 4.2 Enllaçar les tres pàgines al footer de totes les pàgines i verificar que els enllaços funcionen i tenen contrast i focus visibles
- [x] 4.3 Documentar a `docs/MODEL-CONTINGUT.md` i `docs/OPERACIONS.md` com editar el contingut legal, els tercers usats i com afegir dominis a l'allowlist
- [x] 4.4 Executar `npm run check`, `npm run build` i `npm run test:e2e`, i revisar les capçaleres finals a test/preview
