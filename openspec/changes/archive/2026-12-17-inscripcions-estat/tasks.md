# Tasks

## 1. Preparació i Sanity

- [x] 1.1 Exportar el dataset de Sanity a un fitxer fora del repo i verificar que el backup es pot obrir
- [x] 1.2 Afegir `inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi` i `inscripcionsEmbedUrl` (opcional) a `studio/schemas/edicio.ts` i verificar amb `cd studio && npm run build`
- [x] 1.3 Desplegar l'Studio amb confirmació i deixar-hi disponibles els camps nous (`inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi`, `inscripcionsEmbedUrl` i `previsualitzar`); les dates i la URL de CronoCheck de cada edició s'ompliran a l'Studio quan es coneguin
- [x] 1.4 Actualitzar `queries.edicioActual` i afegir `edicioInscripcions` a `src/lib/sanity.ts` i verificar amb `npm run check`

## 2. Lògica d'estat i CTA

- [x] 2.1 Implementar `src/lib/inscripcions.ts` amb els estats cursa-passada/propera/oberta/tancada/desconegut i proves de funció amb dates límit (incloent zona horària i URL invàlides)
- [x] 2.2 Mostrar la data de l'edició i el CTA condicional a `src/pages/recorregut/[slug].astro` (amb proves unitàries dels estats i test E2E de la fitxa)
- [x] 2.3 Adaptar el CTA principal de `src/pages/index.astro` segons l'estat i verificar que no convida a inscriure's quan la cursa ha passat
- [x] 2.4 Marcar els preus com a «Preu de referència» a home, fitxa de recorregut i `/inscripcions/`, amb la nota que preval el preu de CronoCheck; pendent revisar numèricament amb el proveïdor quan torni a estar actiu

## 3. Pàgina d'inscripcions

- [x] 3.1 Crear `src/pages/inscripcions.astro` amb estat, dates, preus de referència, enllaç directe i formulari directe només quan està `oberta`; quan no està oberta no es renderitza cap iframe
- [x] 3.2 Reaprofitar el text de Sanity de `pagina/inscripcions` a la pàgina nova quan està oberta, afegir el redirect 301 de `/pagina/inscripcions/` a `/inscripcions/` a `public/_redirects` i actualitzar enllaços interns i `docs/redirects-migracio.txt`
- [x] 3.3 Verificar a preview/test els estats amb les dades actuals (2026 `cursa-passada`; 2027 `desconegut` amb la vista prèvia activa i sense iframe) i la resta d'estats (oberta, propera, tancada, zona horària) amb proves unitàries; pendent una prova visual amb una edició oberta real quan es configurin les dates i la URL

## 4. Cicle de l'edició, tests i documentació

- [x] 4.1 Documentar a `docs/OPERACIONS.md` el cicle de vida d'edició i els camps d'inscripcions, indicant que el rebuild programat als límits de dates requereix configuració a Cloudflare (pendent)
- [x] 4.2 Afegir tests E2E i unitaris per als estats, el CTA de recorregut/home, la pàgina d'inscripcions, la privacitat i el redirect antic, i verificar que `npm run test:e2e` passa
- [x] 4.3 Actualitzar `docs/MODEL-CONTINGUT.md` i `docs/ARQUITECTURA.md` amb els camps nous i el flux d'estat
- [x] 4.4 Executar `npm run check`, `npm run build` i `npm run test:e2e` i deixar constància dels resultats
