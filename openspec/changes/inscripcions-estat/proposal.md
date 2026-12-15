# Proposal

## Why

La pàgina d'inscripcions és un iframe de CronoCheck de 480 px sense estat ni enllaç directe, i el botó "Inscriu-t'hi" de les fitxes de recorregut es mostra sempre, també quan la cursa ja ha passat o les inscripcions estan tancades. A Sanity ja existeix l'edició 2027 com a `propera` mentre la 2026 continua `actual`, i els preus mostrats poden divergir dels del proveïdor.

## What Changes

- Afegir a `edicio` de Sanity la configuració d'inscripcions: URL de CronoCheck, data d'inici i data de fi (i URL d'iframe si cal).
- Derivar l'estat de les inscripcions (propera, oberta, tancada) a partir de les dates configurades i mostrar-lo a la web.
- Adaptar el CTA de les fitxes de recorregut i de la home segons l'estat i la data de la cursa: inscripcions obertes, tancades o cursa passada (resultats/imatges).
- Crear una pàgina d'inscripcions dedicada amb enllaç directe sempre visible i iframe carregat només sota acció de l'usuari.
- Mostrar la data de l'edició a la fitxa del recorregut i revisar la coherència dels preus amb el proveïdor.
- Documentar el protocol de tancament i obertura d'edicions.

## Capabilities

### New Capabilities

- `inscripcions`: configuració, estat i accés a les inscripcions de l'edició, i comportament dels CTA al llarg del cicle de vida de la cursa.

### Modified Capabilities

## Impact

- `studio/schemas/edicio.ts` i query `edicioActual` / `edicioByAny` a `src/lib/sanity.ts`.
- Nova lògica d'estat a `src/lib/` i ús a `src/pages/index.astro`, `src/pages/recorregut/[slug].astro` i la pàgina d'inscripcions.
- Nova pàgina `src/pages/inscripcions.astro` (o equivalent) i redirect des de `/pagina/inscripcions/`.
- `public/_redirects`, `docs/OPERACIONS.md`, `docs/MODEL-CONTINGUT.md`.
- Tests E2E i possibles proves de dates/estats.
- Requereix exportar Sanity abans de tocar el schema i desplegar l'Studio amb confirmació.
