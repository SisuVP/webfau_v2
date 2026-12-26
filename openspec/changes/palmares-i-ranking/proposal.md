# Proposal

## Why

La pàgina actual `/pagina/palmares/` és PortableText lliure a Sanity amb només els guanyadors de cada any, amb dades incompletes i divergents respecte dels documents de referència. Els dos PDF de `docs/` (palmarès absolut 2008–2026 i rànquing de podis) contenen una història completa i coherent que ara no és consultable al web: no es pot cercar, no és accessible en mòbil i no es pot enllaçar per any.

## What Changes

- Crear dues fonts de dades estructurades al repositori transcrites literalment dels PDF de `docs/`, sense corregir noms, accents ni noms de distància: `src/data/palmares.json` (tots els podis absoluts M/F de cada distància i edició, 2008–2026) i `src/data/ranking.json` (top 20 M/F del PDF de rànquing).
- Crear la pàgina estàtica `/palmares/` amb índex d'anys i taules per edició i distància, incloent les excepcions tal com apareixen als PDF (2017 sense podis a 8 i 14 km, 2020 virtual i Volta a l'Arnera provisional, 2021 amb temps pendents).
- Crear la pàgina estàtica `/ranking/` que mostra directament el top 20 masculí i femení de `src/data/ranking.json`, amb el detall `any · distància · posició`, el marcatge `2020*` i les notes del PDF. No es calcula el rànquing al build.
- Excloure `palmares` de les pàgines lliures de Sanity (`/pagina/[slug]/`), redirigir 301 `/pagina/palmares/` a `/palmares/` i actualitzar els enllaços interns (resultats, footer i enllaços creuats entre les dues pàgines).
- No publicar ni enllaçar els PDF com a descàrrega: queden a `docs/` només com a font de referència.
- Validar al build només l'estructura de les dades (edicions, posicions, temps, 20 files de rànquing); afegir proves E2E i documentació.
- Afegir un script d'ajuda per preparar l'entrada d'una edició nova de palmarès a partir dels resultats (snapshots/API), sense escriure a Sanity i amb revisió manual abans de modificar el fitxer de dades. El rànquing s'actualitza manualment des del PDF nou.

## Capabilities

### New Capabilities

- `palmares`: consulta del palmarès històric de podis de la Cursa del Fau i del rànquing de podis transcrit directament dels PDF, amb pàgines estàtiques, accessibles i enllaçables.

### Modified Capabilities

## Impact

- `src/data/palmares.json` i `src/data/ranking.json` (dades literals dels PDF) i `src/lib/palmares.ts` amb tipus, càrrega i validació estructural (sense càlcul de rànquing).
- `src/pages/palmares.astro` (o `src/pages/palmares/index.astro`) i `src/pages/ranking.astro` (o `src/pages/ranking/index.astro`), amb components si cal.
- `src/pages/pagina/[slug].astro`, `src/pages/resultats/index.astro`, `src/pages/resultats/[any].astro` i `src/components/Footer.astro` per enllaços i exclusió de la pàgina antiga.
- `public/_redirects` amb el redirect 301 de `/pagina/palmares/`.
- `scripts/` amb el script d'ajuda per a edicions futures del palmarès i la validació estructural de dades.
- `e2e/` amb proves de les pàgines noves, accessibilitat bàsica i redirect.
- `docs/ARQUITECTURA.md`, `docs/MODEL-CONTINGUT.md`, `docs/OPERACIONS.md` i `docs/REVISIO-2026-12.md`.
- Sense canvis de schema ni escriptures a Sanity; el document `pagina/palmares` existent deixa de generar ruta.
