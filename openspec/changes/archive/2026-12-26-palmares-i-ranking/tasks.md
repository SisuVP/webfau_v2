# Tasks

## 1. Dades literals i validació estructural

- [x] 1.1 Crear `src/data/palmares.json` transcrivint literalment dels PDF de `docs/` totes les edicions 2008–2026, amb les proves, els podis M/F, els temps i les excepcions (2017 sense dades, 2020 virtual i Volta a l'Arnera provisional, 2021 temps pendents); verificar que el JSON és vàlid, que hi ha les 19 edicions i que les excepcions hi són
- [x] 1.2 Crear `src/data/ranking.json` amb el top 20 masculí i femení transcrit literalment del PDF de rànquing (posició, nom, total i detall); verificar que hi ha 20 files per gènere i que noms, recomptes, ordre i detall coincideixen amb el PDF
- [x] 1.3 Implementar `src/lib/palmares.ts` amb tipus, `validaPalmares()`, `validaRanking()`, `carregaPalmares()` i `carregaRanking()`, sense cap càlcul de rànquing; verificar amb `npm run check` i `npm run build` que tipus i validacions passen
- [x] 1.4 Documentar a `docs/MODEL-CONTINGUT.md` que `/palmares/` i `/ranking/` surten dels dos JSON transcrits literalment dels PDF, que no hi ha càlcul i que la pàgina de Sanity queda com a llegat; verificar que el document descriu el model i les excepcions

## 2. Pàgines `/palmares/` i `/ranking/`

- [x] 2.1 Crear `src/pages/palmares.astro` amb índex d'anys, seccions per edició de més recent a més antiga i taules per distància o bloc especial amb noms, temps i guions; verificar amb `npm run build` que es genera `dist/palmares/index.html` i que inclou 2008, 2026, les excepcions de 2017/2020/2021 i cap temps inventat
- [x] 2.2 Crear `src/pages/ranking.astro` llegint directament `ranking.json` amb les taules masculina i femenina de 20 files, detall de cada podi i notes del PDF; verificar amb `npm run build` que es genera `dist/ranking/index.html` i que hi apareixen Miquel Cruz (8), Alba Segura Golferichs (4), el detall `2020*` i les notes d'exclusió
- [x] 2.3 Revisar l'accessibilitat i el responsive de les dues pàgines: taules semàntiques amb `caption` i `scope`, contenidor amb scroll propi a les taules amples i comprovació de 320/390 px sense desbordament de pàgina; verificar-ho amb inspecció de l'HTML i una prova Playwright a amplades mòbils
- [x] 2.4 Afegir `e2e/palmares.spec.ts` amb casos de `/palmares/` (edicions, excepcions, guions), `/ranking/` (recomptes, ordre, detall `2020*`), enllaços entre pàgines i funcionament sense JavaScript; verificar que el test nou passa amb `npm run test:e2e`
- [x] 2.5 Actualitzar `docs/ARQUITECTURA.md` amb les rutes `/palmares/` i `/ranking/`, les fonts de dades literals i el flux de build sense càlcul; verificar que la taula de rutes i la secció de dades reflecteixen el disseny

## 3. Navegació, redirecció i pàgina antiga

- [x] 3.1 Actualitzar els enllaços de `src/pages/resultats/index.astro` i `src/pages/resultats/[any].astro` perquè apuntin a `/palmares/` i afegeixin `/ranking/`; verificar que no queda cap referència a `/pagina/palmares/` al codi de `src/pages` i que l'HTML generat conté els enllaços nous
- [x] 3.2 Afegir `Palmarès` i `Rànquing` al bloc «La cursa» de `src/components/Footer.astro`; verificar amb el build i una asserció E2E que els dos enllaços surten al footer
- [x] 3.3 Excloure `palmares` de `getStaticPaths()` a `src/pages/pagina/[slug].astro`, treure'l del mapa de descripcions i afegir els redirects 301 `/pagina/palmares/` i `/pagina/palmares` cap a `/palmares/` a `public/_redirects`; verificar amb el build que no existeix `dist/pagina/palmares/index.html`, que `public/_redirects` conté els dos redirects i que el test E2E ho comprova
- [x] 3.4 Documentar a `docs/OPERACIONS.md` el redirect de l'URL antiga i que el document `pagina/palmares` de Sanity queda com a llegat sense ruta generada; verificar que el procediment és clar i no demana esborrar dades de Sanity

## 4. Script d'edicions futures i manteniment

- [x] 4.1 Crear `scripts/palmares-edicio.mjs` (i l'entrada `palmares:edicio` de `package.json`) que, per a un any donat, llegeixi les classificacions amb la cascada snapshot/API i imprimeixi un esborrany JSON amb els primers 3 absoluts M/F de cada distància, sense escriure a Sanity ni al fitxer de dades; verificar executant-lo per a 2026 que retorna un esborrany vàlid amb les tres distàncies
- [x] 4.2 Documentar a `docs/OPERACIONS.md` el procediment anual (afegir l'edició a `palmares.json`, transcriure manualment el top 20 a `ranking.json` si el PDF de rànquing canvia) i actualitzar `docs/REVISIO-2026-12.md`; verificar que el procediment es pot seguir pas a pas i que no pressuposa cap càlcul automàtic

## 5. Comprovacions d'integració

- [x] 5.1 Executar `npm run check` i `npm run build` i verificar que acaben en verd, que es generen `/palmares/index.html` i `/ranking/index.html` i que les validacions estructurals passen
- [x] 5.2 Executar `npm run test:e2e` amb el servidor de preview i verificar que tota la bateria passa, inclòs `e2e/palmares.spec.ts`
- [x] 5.3 Fer una comprovació manual al preview: `/palmares/`, `/ranking/`, `/resultats/`, enllaços creuats i footer, a 320/390/1024 px, i revisar que el redirect consta a `public/_redirects`

## 6. Rànquing literal dels PDF

- [x] 6.1 Substituir la referència de validació i el càlcul per `src/data/ranking.json` com a font de contingut de `/ranking/`, eliminant `calculaRanking()` i la comparació automàtica de `src/lib/palmares.ts`; verificar que `/ranking/` continua mostrant exactament les mateixes 40 files
- [x] 6.2 Netejar `palmares.json` dels camps interns de càlcul (`corredors`, `corredorId`) i actualitzar el script d'ajuda perquè no els generi; verificar que el JSON continua tenint les 19 edicions i tots els podis
- [x] 6.3 Comparar literalment tot el contingut dels dos PDFs amb els JSON i amb les pàgines desplegades al preview (totes les cel·les de `/palmares/` i totes les files de `/ranking/`); verificar coincidència exacta i proves E2E en verd

## Workflow follow-up

- Quan el canvi estigui publicat i verificat, arxivar-lo amb `openspec archive palmares-i-ranking --yes` i netejar les branques mergejades.
