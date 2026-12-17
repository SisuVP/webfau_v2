# Design

## Context

Vegeu `proposal.md` i `specs/inscripcions/spec.md`. Estat actual rellevant:

- `studio/schemas/edicio.ts` no té camps d'inscripcions; la pàgina `pagina/inscripcions` es gestiona com una pàgina lliure amb `embedUrl` (CronoCheck) i el formulari es carrega sempre.
- `recorregut/[slug].astro` mostra un CTA «Inscriu-t'hi» fix i no coneix la data de l'edició.
- L'edició 2026 és `actual` (cursa ja celebrada) i la 2027 ja existeix com a `propera`.
- La web és estàtica: els càlculs de data es fan en build.

## Goals / Non-Goals

**Goals:**

- Estat d'inscripcions fiable i configurable des de Sanity, amb estat `desconegut` quan no hi ha configuració.
- CTA correcte en cada moment del cicle de la cursa.
- Enllaç directe al proveïdor sempre que estigui configurat i la cursa no hagi passat; formulari incrustat directament només quan les inscripcions estan obertes.

**Non-Goals:**

- Muntar un sistema d'inscripcions propi: CronoCheck continua sent el proveïdor extern.
- Gestionar pagaments, dorsals o canvis d'inscripció.
- Sincronitzar automàticament preus o inscrits amb CronoCheck.

## Decisions

### Camps a `edicio`

- `inscripcionsUrl` (url) — enllaç directe al proveïdor.
- `inscripcionsInici` (datetime) i `inscripcionsFi` (datetime) — període d'inscripcions amb zona horària.
- `inscripcionsEmbedUrl` (url, opcional) — si l'iframe no coincideix amb la URL directa.
- Els camps són opcionals per compatibilitat amb edicions històriques. Només s'admeten URL `https` per a l'enllaç i l'iframe (iframe a més ha de ser d'un domini de l'allowlist, p. ex. CronoCheck).

### Càlcul de l'estat en build

- `src/lib/inscripcions.ts`: funció `estatInscripcions(edicio, ara)` que retorna `{ estat, url, embedUrl, inici, fi, dataCursa }`.
- Prioritat:
  1. Si la data de la cursa ja ha passat (mateix criteri que la home: dia de la cursa a les 12:00) → `cursa-passada`.
  2. Si no hi ha URL ni formulari → `desconegut` (no s'inventa cap estat).
  3. Si `inscripcionsInici` és futur → `propera`.
  4. Si `inscripcionsFi` ja ha passat → `tancada`.
  5. Si hi ha data d'inici i som dins del període → `oberta`.
  6. Altrament → `desconegut`.
- Com que és SSG, els canvis de data no són instantanis: cal rebuild programat (cron de Cloudflare o build hook) als límits d'inici/fi o publicació a Sanity. Documentat a `docs/OPERACIONS.md`.
- Alternativa considerada: calcular l'estat al client. Es descarta (requereix hidratació i duplica regles); el script de llindar de la home es manté només per al pas de pre a post el mateix dia de la cursa.

### Pàgina d'inscripcions dedicada

- Nova ruta `/inscripcions/` amb estat, dates, preus de referència, enllaç directe sempre visible (quan està configurat i la cursa no ha passat) i formulari de CronoCheck carregat directament només en estat `oberta`.
- En estat `propera`, `tancada`, `desconegut` o `cursa-passada` no es renderitza cap iframe (no es carregen recursos de CronoCheck).
- El text introductori existent del document `pagina` amb slug `inscripcions` s'aprofita a la pàgina nova quan les inscripcions estan obertes; la resta d'estats mostren el missatge d'estat. El document de Sanity no es perd.
- Redirect `301` de `/pagina/inscripcions/` a `/inscripcions/` a `public/_redirects`; s'exclou `inscripcions` de `getStaticPaths()` de `pagina/[slug].astro` i s'actualitzen tots els enllaços interns i `docs/redirects-migracio.txt`.

### CTA de recorregut i home

- `recorregut/[slug].astro` consulta l'edició actual amb els camps d'inscripcions, mostra la data de la cursa i el preu com a «Preu de referència», i adapta el CTA:
  - `oberta` → «Inscriu-t'hi» cap a `/inscripcions/`.
  - `propera`/`tancada`/`desconegut` → «Informació d'inscripcions» cap a `/inscripcions/`.
  - `cursa-passada` → «Resultats» i «Imatges» (darrera edició), sense cap invitació a inscriure's.
- La home deriva l'etiqueta del CTA del mateix estat (`Inscriu-t'hi` si està oberta; `Informació d'inscripcions` en la resta) i manté el canvi automàtic a resultats/imatges el dia de la cursa.

### Preus

- Els preus es mostren clarament com a **«Preu de referència»** a la home, la fitxa del recorregut i la pàgina d'inscripcions, amb la nota que el preu vigent és el que confirmi CronoCheck en formalitzar la inscripció. No es scrapeja CronoCheck en build.

## Risks / Trade-offs

- [Estat desactualitzat entre rebuilds] → rebuild programat o publicació; documentar i verificar que el webhook funciona.
- [Canvi d'URL de `/pagina/inscripcions/` trenca enllaços] → redirect 301 i actualització de tots els enllaços interns/redirects antics; provar a test.
- [Esquema de Sanity mal desplegat] → exportar dataset abans, provar a local i desplegar Studio amb confirmació.
- [Contingut existent de la pàgina d'inscripcions es perd] → el text es continua aprofitant a la pàgina nova quan està oberta.
- [Dates no configurades] → estat `desconegut`, missatge informatiu i cap formulari; no s'inventa obertura.

## Migration Plan

1. Exportar el dataset de Sanity.
2. Afegir camps a `studio/schemas/edicio.ts`, provar en local i desplegar l'Studio (amb confirmació).
3. Quan es vulgui obrir una edició, omplir URL i dates de l'edició `actual` i publicar per disparar rebuild.
4. Implementar helper, pàgina i CTAs; provar a preview/test.
5. Activar redirect i actualitzar enllaços; verificar resultats E2E.

Rollback: els camps nous són opcionals i compatibles; revertir el codi i, si cal, els valors editats a Sanity (tenint l'export).

## Open Questions

- Qui configura el rebuild programat de Cloudflare per als límits de dates? (Pendent de configuració a Cloudflare; mentrestant publicar a Sanity o rebuild manual.)
