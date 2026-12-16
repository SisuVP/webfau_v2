# Proposal

## Why

La pàgina `/resultats/` genera al build totes les taules de totes les edicions, distàncies i categories alhora (~2,4 MB de HTML) i les amaga amb `hidden`. Això penalitza el pes, la memòria del navegador, l'accessibilitat i el SEO. A més, les pestanyes no compleixen el patró accessible de tabs.

## What Changes

- Separar els resultats en una pàgina per edició amb URL pròpia (`/resultats/[any]/`) i deixar `/resultats/` com a índex d'edicions.
- Renderitzar només el contingut de l'edició i carregar les categories/distàncies sota demanda, amb un HTML inicial acotat.
- Preservar el menú de distàncies, la cerca insensible a accents, la paginació i els fallbacks (snapshot JSON → API Sportmaniacs → iframe/enllaços).
- Fer accessibles les pestanyes i la paginació (rols ARIA, `aria-controls`, fletxes, `aria-live`).
- Mantenir compatibilitat amb enllaços antics (`#edicio-YYYY`) i actualitzar els redirects.
- Permetre obrir directament edició, distància i pestanya des de l'URL.

## Capabilities

### New Capabilities

- `resultats`: consulta de classificacions per edició, distància i categoria amb rendiment acotat, accessibilitat i URLs compartibles.

### Modified Capabilities

## Impact

- `src/pages/resultats.astro` → rutes `src/pages/resultats/index.astro` i `src/pages/resultats/[any].astro` (o equivalent).
- Extracció de lògica de presentació a `src/lib/` si cal.
- Scripts client de la pàgina de resultats.
- `public/_redirects` / `docs/redirects-migracio.txt` i `docs/OPERACIONS.md`.
- `e2e/resultats.spec.ts` i nous tests de mida/accessibilitat.
