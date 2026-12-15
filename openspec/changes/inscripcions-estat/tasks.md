# Tasks

## 1. Preparació i Sanity

- [ ] 1.1 Exportar el dataset de Sanity a un fitxer fora del repo i verificar que el backup es pot obrir
- [ ] 1.2 Afegir `inscripcionsUrl`, `inscripcionsInici`, `inscripcionsFi` i `inscripcionsEmbedUrl` (opcional) a `studio/schemas/edicio.ts` i verificar amb `cd studio && npm run build`
- [ ] 1.3 Provar l'Studio en local, desplegar-lo amb confirmació i omplir les dades de l'edició actual i propera verificant que es desen
- [ ] 1.4 Actualitzar `queries.edicioActual` (i la consulta de recorregut si cal) a `src/lib/sanity.ts` i verificar amb `npm run check`

## 2. Lògica d'estat i CTA

- [ ] 2.1 Implementar `src/lib/inscripcions.ts` amb els estats propera/oberta/tancada/cursa passada i proves unitàries o de funció amb dates límit (incloent zona horària)
- [ ] 2.2 Mostrar la data de l'edició i el CTA condicional a `src/pages/recorregut/[slug].astro` i verificar els quatre estats amb dades de prova o canviant dates en local
- [ ] 2.3 Adaptar el CTA principal de `src/pages/index.astro` segons l'estat i verificar que no convida a inscriure's quan la cursa ha passat
- [ ] 2.4 Revisar i corregir els preus de les distàncies a Sanity respecte al proveïdor (o indicar "preu de referència") i verificar la coincidència a la web

## 3. Pàgina d'inscripcions

- [ ] 3.1 Crear `src/pages/inscripcions.astro` amb estat, dates, preus, enllaç directe i iframe carregat només després d'un clic, i verificar que l'iframe no apareix al DOM inicial
- [ ] 3.2 Migrar el contingut útil de la pàgina `inscripcions` de Sanity i afegir el redirect 301 de `/pagina/inscripcions/` a `/inscripcions/` a `public/_redirects`, actualitzant enllaços interns i `docs/redirects-migracio.txt`
- [ ] 3.3 Verificar a preview/test que `/inscripcions/` funciona en estat obert, tancat i sense configuració

## 4. Cicle de l'edició, tests i documentació

- [ ] 4.1 Documentar a `docs/OPERACIONS.md` el cicle de vida d'edició (passar actual→historica i propera→actual) i el rebuild programat als límits de dates, i verificar el procediment amb una simulació local
- [ ] 4.2 Afegir tests E2E per als estats del CTA i la pàgina d'inscripcions (enllaç directe, iframe no carregat) i verificar que `npm run test:e2e` passa
- [ ] 4.3 Actualitzar `docs/MODEL-CONTINGUT.md` i `docs/ARQUITECTURA.md` amb els camps nous i el flux d'estat
- [ ] 4.4 Executar `npm run check`, `npm run build` i `npm run test:e2e` i deixar constància dels resultats
