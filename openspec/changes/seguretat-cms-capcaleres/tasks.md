# Tasks

## 1. Contingut segur i validació d'URLs

- [x] 1.1 Crear `src/lib/seguretat.ts` amb escapament d'atributs/text, validació d'URLs externes (http/https) i allowlist d'iframes https, i afegir proves de funció amb casos invàlids (`javascript:`, http a iframe, domini desconegut) a `e2e/seguretat.spec.ts`
- [x] 1.2 Escapar tot el text i atributs de Sanity a `src/components/PortableText.astro` i generar les imatges amb `urlFor`, verificant amb un cas de prova amb cometes i `<`/`>`
- [x] 1.3 Validar `embedUrl`, `mapaEmbedUrl`, `resultatsEmbed` i URLs de sponsors a les pàgines i components corresponents, amb avís de build si són invàlides
- [x] 1.4 Revisar tots els iframes i enllaços externs i afegir `sandbox`, `referrerpolicy`, `loading="lazy"`, `title` i `rel="noopener noreferrer"` de forma consistent

## 2. Façana click-to-load

- [ ] 2.1 Crear el component de façana reutilitzable amb botó accessible i estat carregat i verificar que el DOM inicial no conté l'iframe
- [ ] 2.2 Aplicar la façana a Wikiloc (`recorregut/[slug].astro`), Google Maps (`pagina/[slug].astro`) i als embeds de resultats i inscripcions, verificant que cada embed funciona després del clic
- [ ] 2.3 Afegir un test E2E que comprovi que l'iframe no existeix fins al clic a `/recorregut/cursa-del-fau-24-km/` i que després del clic es carrega

## 3. Capçaleres de seguretat i CSP

- [ ] 3.1 Afegir `Permissions-Policy` a `public/_headers` i verificar amb `curl -I` al preview/test que les capçaleres existents i la cache immutable es mantenen
- [ ] 3.2 Desplegar `Content-Security-Policy-Report-Only` amb la política restrictiva a test i recollir les violacions navegant per home, resultats, recorreguts, pàgines i imatges
- [ ] 3.3 Resoldre les violacions (moure scripts inline a fitxers o afegir hashes) i verificar que les funcionalitats de menú, resultats, façanes i beacon funcionen
- [ ] 3.4 Activar la CSP en mode enforcing a test, verificar zero errors de consola i documentar la política i les allowlists a `docs/ARQUITECTURA.md`

## 4. Pàgines legals i documentació

- [ ] 4.1 Crear les pàgines d'Avís legal, Política de privacitat i Política de cookies (contingut esborrany marcat per a revisió) i verificar que es generen amb URL pròpia
- [ ] 4.2 Enllaçar les tres pàgines al footer de totes les pàgines i verificar que els enllaços funcionen i tenen contrast i focus visibles
- [ ] 4.3 Documentar a `docs/MODEL-CONTINGUT.md` i `docs/OPERACIONS.md` com editar el contingut legal, els tercers usats i com afegir dominis a l'allowlist
- [ ] 4.4 Executar `npm run check`, `npm run build` i `npm run test:e2e`, i revisar les capçaleres finals a test
