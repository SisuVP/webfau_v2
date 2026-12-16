# Design

## Context

Vegeu `proposal.md` per a la motivació i `specs/resultats/spec.md` per als requisits. Estat actual:

- `src/pages/resultats.astro` fa una única consulta `edicionsResultats` i renderitza totes les edicions, distàncies i les tres categories (general/masculina/femenina) amb `hidden`.
- El client només gestiona menú de distàncies, cerca, paginació i canvi de pestanya; totes les taules ja són al DOM.
- `e2e/resultats.spec.ts` navega directament a `/resultats` i espera `[data-edicio="2025"]` visible, el menú de distàncies i les pestanyes.

## Goals / Non-Goals

**Goals:**

- Reduir dràsticament el HTML inicial per edició.
- URL per edició, index navegable i estat seleccionat a l'URL.
- Accessibilitat de tabs i paginació.

**Non-Goals:**

- Canviar les fonts de dades o l'ordre de preferència snapshot/API/iframe.
- Resultats en directe el dia de la cursa.
- Redisseny visual de les taules.

## Decisions

### Rutes: `resultats/index.astro` + `resultats/[any].astro`

- Es substitueix `src/pages/resultats.astro` per una carpeta `src/pages/resultats/` amb `index.astro` (índex) i `[any].astro` (`getStaticPaths` a partir de `edicionsResultats`).
- `/resultats/` mostra targetes/llista d'edicions amb recompte i enllaç a la pàgina de cada any; opcionalment un resum de la darrera edició.
- `/resultats/[any]/` carrega només les dades d'aquella edició.

### Dades compactes i render sota demanda

- El build genera per a cada edició un JSON compacte amb les classificacions normalitzades (general, masculina, femenina) incrustat a la pàgina o servit com a fitxer estàtic.
- El DOM inicial només conté l'estructura de la pàgina i, com a màxim, la vista activa; les altres categories es renderitzen en canviar de pestanya a partir del JSON.
- Alternativa considerada: pàgines separades per edició i categoria (`/resultats/2025/24km/femenina/`). Multiplyaria URLs i complicaria la navegació; es descarta.
- Els panells es mantenen amb `hidden` només si el render és prou lleuger; el criteri mesurable és la mida del HTML (<600 KB per edició) i no duplicar taules de categories no actives.

### Estat a l'URL

- Paràmetres query o hash per a distància i pestanya (per exemple `?dist=24km&cat=femenina`), llegits a l'inici i actualitzats amb `history.replaceState`.
- Els anchors `#edicio-YYYY` es mantenen a l'índex o es redirigeixen a `/resultats/YYYY/`.

### Accessibilitat

- Patró WAI-ARIA Tabs complet: `tablist`, `tab` amb `aria-controls`/`aria-selected`/`tabindex`, panells amb `role="tabpanel"` i `aria-labelledby`, fletxes i Inici/Fi.
- Paginació amb regió `aria-live="polite"` i botons amb etiquetes clares.
- Cerca amb `focus-visible` visible i `label` associat.

### Compatibilitat amb redirects

- Els redirects antics cap a `/resultats#edicio-YYYY` s'actualitzen a `/resultats/YYYY/` quan les pàgines existeixin (coordinar amb el change `migracio-domini-redirects`).

### Prefetch i pressupost de mides (decisió del 16/12/2026)

Es va valorar mantenir una sola pàgina amb càrrega sota demanda. Mesures reals del build anterior:

| Opció | Pes per visita | DOM | Comentari |
| :-- | --: | --: | :-- |
| Una pàgina, tot al DOM (anterior) | 180 KB gzip | 31.247 nodes | 4 edicions a cada visita |
| Una pàgina + JSON sota demanda | ~25 KB | ~500 nodes | Sense resultats a l'HTML: mal SEO i res sense JS |
| **Una pàgina per any (tria)** | **35–42 KB gzip** | **~4.000–4.600 nodes** | General a l'HTML, masc/fem en JSON |
| Una pàgina per any, tot en JSON | ~30 KB | mínim | Zero contingut indexable |

Decisions:

- Es manté **una pàgina per any**: és l'única opció que conserva els resultats a l'HTML (SEO i funcionament sense JS) amb un pes 4 vegades menor.
- El cost d'un clic extra per triar edició es compensa amb **prefetch** (`data-astro-prefetch`, estratègia `hover`, activat a `astro.config.mjs`). No s'usa `ClientRouter` perquè requeriria migrar tots els scripts del lloc a `astro:page-load`.
- Pressupost de mides verificat al build (`scripts/mides-resultats.mjs`): índex ≤ 150 KB, pàgina d'edició ≤ 600 KB.

## Risks / Trade-offs

- [Dependència de JavaScript per a categories no actives] → mantenir la categoria general renderitzada en HTML o un `noscript` amb enllaços/iframe; els tests E2E cobreixen el camí amb JS.
- [SEO de resultats] → el contingut principal (persones, temps) pot no ser al HTML inicial de totes les categories; incloure la general al HTML o valorar si els resultats no són prioritaris per SEO. Documentar la decisió.
- [Tests E2E existents trencats] → actualitzar `e2e/resultats.spec.ts` per navegar a `/resultats/2025/` i mantenir les mateixes assercions de cerca, paginació i pestanyes.
- [Build més lent per més pàgines] → aprofitar les mateixes dades per edició; mesurar el temps de build.

## Migration Plan

1. Crear les rutes noves mantenint temporalment `/resultats` funcionant.
2. Moure la lògica de dades i el render sota demanda; verificar mides i funcionalitat a preview.
3. Actualitzar enllaços interns, redirects antics, tests i documentació.
4. Eliminar la pàgina antiga quan tot estigui verificat i desplegar.

Rollback: revertir el commit de rutes i restaurar `src/pages/resultats.astro`; els redirects nous no s'activen fins que les rutes noves estiguin desplegades.

## Open Questions

- Cal mantenir les taules completes indexables per SEO o n'hi ha prou amb la vista general inicial?
