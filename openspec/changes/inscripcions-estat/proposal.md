# Proposal

## Why

Les inscripcions es gestionen externament (CronoCheck), però la web sempre mostra el formulari i els botons «Inscriu-t'hi» sense saber si les inscripcions estan obertes, tancades o si la cursa ja s'ha celebrat. A Sanity ja existeix l'edició 2027 com a `propera` mentre la 2026 continua `actual`, i els preus mostrats poden divergir dels del proveïdor.

## What Changes

- Afegir a `edicio` de Sanity la configuració d'inscripcions: URL de CronoCheck, data d'inici i data de fi (i URL d'iframe opcional).
- Derivar l'estat de les inscripcions (`cursa-passada`, `propera`, `tancada`, `oberta` o `desconegut`) a partir de les dates configurades i de la data de la cursa.
- Adaptar el CTA de les fitxes de recorregut i de la home segons l'estat i la data de la cursa: inscripcions obertes, informació d'inscripcions o resultats/imatges quan la cursa ja ha passat.
- Crear una pàgina d'inscripcions dedicada (`/inscripcions/`) amb estat, dates, preus de referència i enllaç directe al proveïdor; el formulari de CronoCheck es carrega directament **només quan les inscripcions estan obertes** i no es cap iframe quan estan tancades, encara no obertes o la cursa ja ha passat.
- Mostrar la data de l'edició a la fitxa del recorregut i marcar els preus com a «preu de referència».
- Documentar el protocol de tancament i obertura d'edicions.

## Capabilities

### New Capabilities

- `inscripcions`: configuració, estat i accés a les inscripcions de l'edició, i comportament dels CTA al llarg del cicle de vida de la cursa.

### Modified Capabilities

## Impact

- `studio/schemas/edicio.ts` i query `edicioActual` / `edicioInscripcions` a `src/lib/sanity.ts`.
- Nova lògica d'estat a `src/lib/inscripcions.ts` i ús a `src/pages/index.astro`, `src/pages/recorregut/[slug].astro` i la pàgina d'inscripcions.
- Nova pàgina `src/pages/inscripcions.astro` i redirect des de `/pagina/inscripcions/`.
- `public/_redirects`, `docs/OPERACIONS.md`, `docs/MODEL-CONTINGUT.md`.
- Tests E2E i proves de dates/estats.
- Requereix exportar Sanity abans de tocar el schema i desplegar l'Studio amb confirmació.
