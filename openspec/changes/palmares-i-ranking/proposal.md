# Proposal

## Why

La pàgina actual `/pagina/palmares/` és PortableText lliure a Sanity amb només els guanyadors de cada any, amb dades incompletes i divergents respecte dels documents de referència. Els dos PDF de `docs/` (palmarès absolut 2008–2026 i rànquing de podis) contenen una història completa i coherent que ara no és consultable al web: no es pot cercar, no és accessible en mòbil i no es pot enllaçar per any.

## What Changes

- Crear una font de dades estructurada al repositori amb tots els podis absoluts masculins i femenins de cada distància i edició (2008–2026), transcrits literalment dels PDF de `docs/` sense corregir noms, accents ni noms de distància.
- Crear la pàgina estàtica `/palmares/` amb índex d'anys i taules per edició i distància, incloent les excepcions tal com apareixen als PDF (2017 sense podis a 8 i 14 km, 2020 virtual i Volta a l'Arnera provisional, 2021 amb temps pendents).
- Crear la pàgina estàtica `/ranking/` amb el rànquing de podis top 20 masculí i femení, calculat automàticament a partir de les dades del palmarès amb els mateixos criteris i desempats que el PDF i amb el detall `any · distància · posició`.
- Excloure `palmares` de les pàgines lliures de Sanity (`/pagina/[slug]/`), redirigir 301 `/pagina/palmares/` a `/palmares/` i actualitzar els enllaços interns (resultats, footer i enllaços creuats entre les dues pàgines).
- No publicar ni enllaçar els PDF com a descàrrega: queden a `docs/` només com a font de referència.
- Validar al build que les dades són íntegres i que el rànquing calculat coincideix amb el top 20 dels PDF; afegir proves E2E i documentació.
- Afegir un script d'ajuda per preparar l'entrada d'una edició nova a partir dels resultats (snapshots/API), sense escriure a Sanity i amb revisió manual abans de modificar el fitxer de dades.

## Capabilities

### New Capabilities

- `palmares`: consulta del palmarès històric de podis de la Cursa del Fau i del rànquing de podis calculat a partir d'unes dades estructurades, amb pàgines estàtiques, accessibles i enllaçables.

### Modified Capabilities

## Impact

- `src/data/palmares.json` (o fitxer equivalent) i `src/lib/palmares.ts` amb tipus, validació i càlcul del rànquing.
- `src/pages/palmares.astro` (o `src/pages/palmares/index.astro`) i `src/pages/ranking.astro` (o `src/pages/ranking/index.astro`), amb components si cal.
- `src/pages/pagina/[slug].astro`, `src/pages/resultats/index.astro`, `src/pages/resultats/[any].astro` i `src/components/Footer.astro` per enllaços i exclusió de la pàgina antiga.
- `public/_redirects` amb el redirect 301 de `/pagina/palmares/`.
- `scripts/` amb el script d'ajuda per a edicions futures i la validació de dades.
- `e2e/` amb proves de les pàgines noves, accessibilitat bàsica i redirect.
- `docs/ARQUITECTURA.md`, `docs/MODEL-CONTINGUT.md`, `docs/OPERACIONS.md` i `docs/REVISIO-2026-12.md`.
- Sense canvis de schema ni escriptures a Sanity; el document `pagina/palmares` existent deixa de generar ruta.
