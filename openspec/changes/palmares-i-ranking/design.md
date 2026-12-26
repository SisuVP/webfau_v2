# Design

## Context

Vegeu `proposal.md` per a la motivació i `specs/palmares/spec.md` per als requisits. Estat de partida rellevant:

- `/pagina/palmares/` es genera des del document `pagina` amb `slug == "palmares"` de Sanity (PortableText amb només guanyadors per any). Els enllaços de `/resultats/index.astro` i `/resultats/[any].astro` hi apunten.
- El footer (`src/components/Footer.astro`) té el bloc «La cursa» amb els enllaços fixos de resultats, imatges, programa, reglament, etc. El Palmarès no hi és.
- `src/pages/pagina/[slug].astro` exclou `inscripcions` de `getStaticPaths()` perquè té pàgina pròpia i redirect a `public/_redirects`.
- Els PDF de `docs/` són la font definitiva dels continguts de 2008–2026; no hi havia cap fitxer de dades estructurades de podis al repositori.
- El projecte és Astro estàtic amb Tailwind v4, sense dependències de client per a aquest tipus de contingut; els tests són Playwright i les comprovacions de build són scripts de Node.

## Goals / Non-Goals

**Goals:**

- Tenir dues fonts de dades estructurades literals dels PDF: `palmares.json` (podis per edició i distància) i `ranking.json` (top 20 de podis).
- Generar `/palmares/` i `/ranking/` en HTML estàtic, accessibles i sense JavaScript, mostrant directament les dades transcrites.
- Validar l'estructura de les dades al build sense recalcular el rànquing.
- Mantenir compatibilitat amb `/pagina/palmares/` i actualitzar la navegació interna.
- Deixar un camí clar per afegir edicions futures sense tocar Sanity.

**Non-Goals:**

- Publicar, enllaçar o generar els PDF des del web.
- Corregir noms, accents o noms de distància respecte dels PDF.
- Calcular el rànquing al build a partir del palmarès.
- Canviar el model de Sanity, el Studio o les dades de `pagina/palmares` existents.
- Automatitzar completament l'alta d'una edició futura sense revisió humana.
- Redissenyar el header o la navegació general del lloc.
- Mostrar rànquings per categories d'edat o per distància.

## Decisions

### Dades: dos JSON versionats transcrits literalment dels PDF

- `src/data/palmares.json`: `edicions` amb `any`, `roma` i `proves`. Cada prova té `id`, `etiqueta` (distància o títol especial com `Podi publicat` o `Volta a l’Arnera`), `tipus` (`oficial`, `virtual`, `provisional`, `sense-dades`), `nota`, `comptaRanking` (metadada informativa del PDF) i `podis` M/F amb `pos`, `nom` (literal) i `temps` (`null` si no n'hi ha).
- `src/data/ranking.json`: `masculi` i `femeni`, cadascun amb 20 files `{ posicio, nom, podis, detall }`; `detall` és una llista de cadenes literals `any · distància · posició` (o `any* · posició` per als podis virtuals).
- Els noms, accents, distàncies, temps, marcatges `2020*`, exclusions i notes són els dels PDF sense cap correcció ni unificació visible.
- Excepcions de palmarès transcrites: 2017 amb 8 i 14 km `sense-dades`; 2020 amb el podi virtual (`virtual`) i la Volta a l’Arnera provisional (`provisional`, posicions `pendent: true`); 2021 amb `temps: null`.
- Alternativa descartada: crear un tipus nou a Sanity o calcular el rànquing al build. El rànquing és contingut literal del PDF de rànquing; dues fonts separades eviten qualsevol transformació i fan que el que es veu sigui exactament el PDF.

### Validació estructural al build

`src/lib/palmares.ts` conté els tipus i dues funcions de càrrega/validació:

- `validaPalmares()` i `carregaPalmares()`: anys únics, edicions amb proves, `id` de prova únic, tipus vàlid, `comptaRanking` coherent amb el tipus, posicions 1–3 sense duplicats, `temps` amb format `HH:MM:SS` o `null`, noms presents a les posicions no pendents i absència de podis en proves `sense-dades`.
- `validaRanking()` i `carregaRanking()`: 20 files per gènere, posicions 1–20 consecutives, nom no buit, `podis` enter positiu i `detall` amb exactament tantes entrades com `podis`, totes no buides.

No hi ha cap funció de càlcul de rànquing ni cap comparació amb una referència derivada. Les pàgines criden `carregaPalmares()` i `carregaRanking()`; un error de validació atura `npm run build`. No s'afegeix cap dependència.

### Pàgines i rutes

- `/palmares/` → `src/pages/palmares.astro`. Contingut: títol, text introductori breu, índex d'anys amb enllaços `#any-AAAA`, i seccions per edició de més recent a més antiga amb `h2` (`2026 · XIX edició`). Cada prova és una taula semàntica amb `caption` (etiqueta de distància o bloc especial), capçaleres `1r lloc`, `2n lloc`, `3r lloc` i files `Masculí`/`Femení` amb nom i temps (o `—`). Les proves virtuals i provisionals mantenen el seu aspecte especial amb `nota` visible. Els blocs `sense-dades` mostren l'etiqueta i `—`. Els textos de distància i notes no forcen majúscules (`font-display-case`).
- `/ranking/` → `src/pages/ranking.astro`. Contingut: títol, dues seccions (`Podis masculins`, `Podis femenins`) amb taules de columnes `Lloc`, `Corredor`, `Podis`, `Any · distància · posició`, i les notes del PDF (asterisc 2020 i criteri de desempat/exclusions). El detall de cada podi es mostra visible, no desplegable, com al PDF.
- Estil coherent amb la resta de pàgines: `Layout`, `Header`, `Footer`, `<main id="contingut" tabindex="-1">`, fons `bg-stone-100`, targetes blanques, tipografia `font-display` per a títols i taules amb vores/ratlles suaus. Les taules de palmarès ajusten padding i mida de text en mòbil; la taula de rànquing va dins d'un contenidor `overflow-x-auto` perquè la pàgina no desbordi.
- Les dues pàgines s'enllacen entre si i enllacen a `/resultats/` i a l'inici. `/resultats/` i les fitxes d'edició actualitzen l'enllaç a `/palmares/` i afegeixen `/ranking/`. El footer afegeix `Palmarès` i `Rànquing` al bloc «La cursa».

### Compatibilitat i Sanity

- `src/pages/pagina/[slug].astro` filtra `palmares` a `getStaticPaths()` igual que `inscripcions` i elimina l'entrada `palmares` del mapa de descripcions.
- `public/_redirects` afegeix `/pagina/palmares/ /palmares/ 301` i `/pagina/palmares /palmares/ 301`.
- No es modifica ni s'esborra el document `pagina/palmares` de Sanity; simplement deixa de generar ruta. Els enllaços externs antics arriben al nou URL via 301.
- No es copien els PDF a `public/` ni s'ofereix descàrrega.

### Script d'ajuda per a edicions futures

`scripts/palmares-edicio.mjs` (`npm run palmares:edicio <any>`) demana un any i llegeix les classificacions de Sanity/snapshots/API amb la mateixa cascada que els resultats, n'extreu els primers 3 absoluts M/F per distància i imprimeix un esborrany d'entrada JSON per enganxar a `src/data/palmares.json`. Només escriu per stdout; no escriu a Sanity ni modifica fitxers de dades. Els noms i distàncies surten tal com els retorna la font i cal revisar-los manualment. El rànquing no es calcula a partir d'aquest esborrany: si hi ha un PDF nou de rànquing, el top 20 s'actualitza manualment a `src/data/ranking.json`.

## Risks / Trade-offs

- [Errors de transcripció manual dels PDF] → validació estructural + proves E2E + verificació completa de totes les cel·les i files contra els PDF abans de publicar.
- [Dues fonts poden desincronitzar-se si només se n'actualitza una] → documentar a `docs/OPERACIONS.md` que cada edició nova requereix actualitzar el palmarès i, si canvia, el rànquing; el rànquing no es recalcula sol.
- [Noms diferents entre palmarès i rànquing poden semblar una errada] → és el comportament acordat («no corregir»); documentar-ho a `docs/MODEL-CONTINGUT.md` i mantenir el text literal.
- [Enllaços antics a `/pagina/palmares/`] → redirect 301 a `public/_redirects` i comprovació que la ruta antiga no es genera.
- [Taules amples poc llegibles a mòbil] → contenidor amb scroll horitzontal propi al rànquing, padding/text ajustats al palmarès, proves a 320/390 px.
- [El document de Sanity queda orfe] → no s'esborra; es documenta que la pàgina és llegat i que la font són els JSON del repo.
- [L'alta d'edició futura depèn de revisió manual] → el script només proposa; les validacions impedeixen publicar dades incoherents.

## Migration Plan

1. Afegir `src/data/palmares.json`, `src/data/ranking.json` i `src/lib/palmares.ts` amb tipus, càrrega i validació estructural.
2. Crear `/palmares/` i `/ranking/` i verificar el build i el contingut.
3. Actualitzar enllaços de resultats i footer, excloure `palmares` de `pagina/[slug]` i afegir el redirect 301.
4. Afegir script d'ajuda, proves E2E i documentació; executar `npm run check`, `npm run build` i `npm run test:e2e`.
5. Verificar manualment `/palmares/`, `/ranking/`, `/resultats/` i el redirect a preview/test abans de publicar.

Rollback: revertir el commit; el document de Sanity no s'ha tocat i, en treure el filtre de `pagina/[slug]` i el redirect, `/pagina/palmares/` torna a generar-se.

## Open Questions

Cap. Les decisions de rutes, abast del rànquing, fidelitat literal, rànquing sense càlcul i absència de descàrrega dels PDF estan tancades amb l'usuari.
