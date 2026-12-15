# Design

## Context

Vegeu `proposal.md` i `specs/inscripcions/spec.md`. Estat actual rellevant:

- `studio/schemas/edicio.ts` no té camps d'inscripcions; la pàgina `pagina/inscripcions` es gestiona com una pàgina lliure amb `embedUrl` (CronoCheck).
- `recorregut/[slug].astro` mostra un CTA "Inscriu-t'hi" fix i no coneix la data de l'edició.
- L'edició 2026 és `actual` i la 2027 ja existeix com a `propera`.
- La web és estàtica: els càlculs de data es fan en build.

## Goals / Non-Goals

**Goals:**

- Estat d'inscripcions fiable i configurable des de Sanity.
- CTA correcte en cada moment del cicle de la cursa.
- Enllaç directe al proveïdor i iframe carregat sota demanda.

**Non-Goals:**

- Muntar un sistema d'inscripcions propi.
- Gestionar pagaments, dorsals o canvis d'inscripció.
- Sincronitzar automàticament preus o inscrits amb CronoCheck.

## Decisions

### Camps a `edicio`

- `inscripcionsUrl` (url) — enllaç directe al proveïdor.
- `inscripcionsInici` (datetime) i `inscripcionsFi` (datetime) — període d'inscripcions amb zona horària.
- `inscripcionsEmbedUrl` (url, opcional) — si l'iframe no coincideix amb la URL directa.
- Els camps són opcionals per compatibilitat amb edicions històriques.

### Càlcul de l'estat en build

- Nova funció a `src/lib/inscripcions.ts` que rep edició + data actual i retorna `{ estat: 'propera' | 'oberta' | 'tancada' | 'desconegut', ... }`.
- Estat `tancada` o `cursa-passada` segons la data de la cursa: si `data` < avui, la fitxa mostra resultats/imatges.
- Com que és SSG, els canvis de data no són instantanis: cal rebuild programat (cron de Cloudflare o build hook) als límits d'inici/fi o/publicar canvis a Sanity. Documentar-ho a `docs/OPERACIONS.md`.
- Alternativa considerada: calcular l'estat al client. Requereix hidratació i duplica regles; es descarta tret que es vulgui estat en temps real sense rebuild.

### Pàgina d'inscripcions dedicada

- Nova ruta `/inscripcions/` amb estat, dates, preus, enllaç directe i botó per carregar l'iframe.
- Redirect `301` de `/pagina/inscripcions/` a `/inscripcions/`; actualitzar enllaços interns i redirects antics.
- Si el document `pagina` amb slug `inscripcions` conté text informatiu, reaprofitar-lo o migrar-lo a un camp de `edicio`/pàgina dedicada. Decidir abans d'implementar per no perdre contingut.

### CTA de recorregut

- Passar la informació de l'edició actual/data a `recorregut/[slug].astro` (query o càrrega addicional).
- Mostrar data de l'edició a la fitxa i CTA segons estat:
  - `oberta` → "Inscriu-t'hi" cap a `inscripcionsUrl` o `/inscripcions/`.
  - `propera`/`tancada` → "Informació d'inscripcions" o estat.
  - cursa passada → "Resultats" i "Imatges".

### Preus

- Mantenir el preu a Sanity (`recorregut.preu`) com a font per a la web, però afegir una nota/checklist editorial i, si el proveïdor té preus diferents, corregir Sanity o mostrar "preu de referència".
- No scrapejar CronoCheck en build.

## Risks / Trade-offs

- [Estat desactualitzat entre rebuilds] → rebuild programat o publicació; documentar i verificar que el webhook funciona.
- [Canvi d'URL de `/pagina/inscripcions/` trenca enllaços] → redirect 301 i actualització de tots els enllaços interns/redirects antics; provar a test.
- [Esquema de Sanity mal desplegat] → exportar dataset abans, provar a local i desplegar Studio amb confirmació.
- [Contingut existent de la pàgina d'inscripcions es perd] → revisar el document abans i migrar-ne el text.

## Migration Plan

1. Exportar el dataset de Sanity.
2. Afegir camps a `studio/schemas/edicio.ts`, provar en local i desplegar l'Studio (amb confirmació).
3. Omplir les dades de les edicions afectades i publicar per disparar rebuild.
4. Implementar helper, pàgina i CTAs; provar a preview/test.
5. Activar redirect i actualitzar enllaços; verificar resultats E2E.

Rollback: els camps nous són opcionals i compatibles; revertir el codi i, si cal, els valors editats a Sanity (tenint l'export).

## Open Questions

- Es manté el text actual de la pàgina `inscripcions` com a contingut de la nova pàgina o es substitueix per camps estructurats?
- Qui configura el rebuild programat de Cloudflare per als límits de dates?
