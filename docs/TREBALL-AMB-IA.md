# Recomanacions per treballar amb IA en aquest projecte

Document de treball per a `webfau_v2` (Astro 7 SSG + Sanity + Cloudflare Pages + Playwright).
Complementa `docs/REVISIO-2026-12.md` i `AGENTS.md`.

---

## 1. Principi general

L'agent d'IA ha de treballar amb **context dins del repo**, **tasques petites i verificables** i **canvis traçables**. Com més depèn el comportament d'informació que viu fora del repo (memòria externa, xat, coneixement del mantenedor), més fràgil és el resultat.

Per a aquest projecte, l'ordre de prioritat és:

1. **Context sòlid al repo**: `AGENTS.md` útil + documentació d'arquitectura i model de contingut.
2. **OpenSpec** per als canvis grans (URLs, resultats, inscripcions, seguretat).
3. **Gentle-AI** més endavant, només si apareix necessitat real de compartir memòria/skills entre repos o agents.

---

## 2. Context al repo (fer primer)

### 2.1 `AGENTS.md` i `CLAUDE.md`

Actualment són la plantilla genèrica d'Astro i no diuen res del projecte real. Cal substituir-los per un document específic. `CLAUDE.md` pot ser una còpia sincronitzada o un punter a `AGENTS.md` (a Windows evitar symlinks si no és còmode; n'hi ha prou que el contingut no divergeixi).

Contingut mínim recomanat per a `AGENTS.md`:

```md
# Cursa del Fau — guia per a agents

## Stack
- Astro 7 (output: static) + Tailwind v4 via @tailwindcss/vite
- Sanity (projecte e497m7tn, dataset production) com a única font de continguts
- Cloudflare Pages (producció: cursadelfau.org; test: test.cursadelfau.org)
- Playwright per a E2E; Node >= 22.12

## Comandes
- `npx astro dev --background` / `npx astro dev status|logs|stop`
- `npm run check` — astro check (tipus)
- `npm run build` — build estàtic a dist/
- `npm run preview` — previsualitzar dist
- `npm run test:e2e` — Playwright (cal servidor a localhost:4321 o PLAYWRIGHT_BASE_URL)
- `npm run snapshot:resultats` — actualitza snapshots de Sportmaniacs a Sanity

## Mapa del repo
- `src/layouts/Layout.astro` — SEO, OG, canonical, JSON-LD, fonts
- `src/components/` — Header, Footer, Imatge, PortableText, SponsorLogo, Icona
- `src/pages/` — index, recorregut/[slug], pagina/[slug], resultats/index, resultats/[any], imatges, programa, reglament, 404
- `src/lib/sanity.ts` — client i queries GROQ
- `src/lib/resultats.ts` — API Sportmaniacs (ús en build)
- `src/lib/resultats-edicio.ts` — edicions, cascada snapshot/API i dades per al client
- `src/lib/resultats-client.ts` — comportament de la pàgina de resultats al navegador
- `src/lib/perfil.ts` — parser GPX i generació del perfil SVG
- `studio/schemas/` — schemas de Sanity (font de veritat; `sanity/schemas/` és antic)
- `scripts/snapshot-resultats.mjs` — pujada de snapshots a Sanity
- `public/_headers`, `public/robots.txt` — capçaleres i robots
- `docs/` — revisions i documentació

## Convencions
- Idioma de la web i dels textos: català.
- Imatges: passar sempre per `Imatge.astro` o generar srcset de Sanity; mai `<img>` amb URL de Sanity a pèl.
- Contingut: no hardcodejar dades d'edició/recorreguts si existeixen a Sanity.
- Queries GROQ: centralitzades a `src/lib/sanity.ts`.
- URL canònica: Astro.site; no duplicar `SITE_URL` amb valors diferents.
- Estils: Tailwind; evitar CSS inline nou.
- No afegir dependències sense justificar-ho.

## Regles de seguretat
- No executar res contra Sanity de producció que escrigui o esborri sense confirmació explícita i exportació prèvia del dataset.
- No desplegar ni canviar configuració de Cloudflare/DNS sense confirmació.
- Secrets i tokens fora del repo (`.env` ignorat).
- Abans de tocar schemas de Sanity: exportar dataset i revisar `studio/`.

## Definició de fet (DoD)
- `npm run check` i `npm run build` passen.
- `npm run test:e2e` passa (o s'explica per què no es pot executar).
- Comprovació manual a preview/test de la pàgina afectada.
- Actualitzar docs i OpenSpec si aplica.
- Cap missatge de debug visible a la web pública.
```

### 2.2 Documentació de suport

Afegir a `docs/` (curts, no tractats):

- `docs/ARQUITECTURA.md`: flux Sanity → build Astro → Cloudflare Pages, webhook de rebuild, entorns prod/test, on viu cada dada.
- `docs/MODEL-CONTINGUT.md`: documents de Sanity (`edicio`, `recorregut`, `pagina`, `sponsor`), camps, relacions i què genera cada un a la web. Actualment l'únic "contracte" és `sanity/schemas/index.ts`, que és antic i enganya.
- `docs/OPERACIONS.md`: desplegament, backups de Sanity, rotació de tokens, build hooks, com afegir/arxivar una edició, pla de redirects.
- Actualitzar `README.md`: ara diu que l'Studio no es desplega, però `studio/sanity.cli.ts` té `studioHost: 'cursadelfau'` i script `deploy`. Decidir-ho i documentar-ho.

---

## 3. OpenSpec: sí, amb abast limitat

### 3.1 Quan fer servir OpenSpec

**Sí** per a canvis que:

- toquen URLs, redirects o migració de domini;
- canvien el model de dades de Sanity;
- afecten rendiment/SEO de forma estructural (`/resultats/`);
- afegeixen integracions o estat (inscripcions, resultats en directe);
- han de quedar documentats com a criteri d'acceptació per a una altra persona o agent.

**No** per a:

- canvis de text, correccions ortogràfiques, retocs de CSS;
- bugs puntuals amb causa evident;
- actualitzacions de dependències trivials.

Si s'omple d'especificacions per a cada retoc, el manteniment es menja el benefici.

### 3.2 Estructura recomanada dels canvis

Primers canvis a crear (un cop instal·lat OpenSpec):

1. `migracio-domini-redirects`
   - Activar `docs/redirects-migracio.txt` a `public/_redirects`, decidir `trailingSlash`, redirects de `www`/`http`, pàgines antigues (`Inscrits`, `Samarreta`, `Documents`).
   - Criteris: cap enllaç intern amb 308 innecessari; sitemap/canonical coherents; test amb `noindex`.
2. `resultats-per-edicio`
   - Reduir `/resultats/` de ~2,4 MB a pàgines per edició o càrrega sota demanda; preservar URLs/anchors antics.
   - Criteris: mida objectiu del HTML, temps de càrrega, funcionalitat de cerca/paginació intacta, accessibilitat de tabs.
3. `inscripcions-estat`
   - Camps nous a `edicio` (`inscripcionsUrl`, inici/fi), estat obert/tancat, CTA segons data, pàgina d'inscrits.
   - Criteris: la web reflecteix l'estat sense tocar codi; procés de tancament d'edició documentat.
4. `seguretat-cms-capcaleres` (opcional)
   - Escapat de PortableText, validació d'URLs/iframes, Permissions-Policy, CSP Report-Only, pàgines legals.

Cada change ha de tenir: context, objectiu, fora d'abast, criteris d'acceptació, pla de proves, riscos/rollback i fitxers afectats.

### 3.3 Flux amb OpenSpec

- Crear el change abans de tocar codi; revisar-lo (encara que sigui amb l'agent) abans d'implementar.
- Implementar en una branca/worktree pròpia.
- Verificar amb `check` + `build` + `e2e` + comprovació a preview/test.
- Arxivar el change en fer merge/deploy i deixar una nota curta del resultat.

**Important:** OpenSpec documenta intenció i criteris, no substitueix els tests ni la verificació real.

---

## 4. Gentle-AI: no com a prerequisit

- **No instal·lar-lo abans de començar.** Amb un sol repo i un sol flux d'agent afegeix una capa més a mantenir i risc que la memòria persistent es desactualitzi respecte del codi.
- OpenCode ja disposa d'`AGENTS.md`, skills i subagents; amb bona documentació al repo n'hi ha prou per començar.
- **Quan sí valorar-lo:** si hi ha diversos repos que comparteixen convencions, diversos agents/IDE simultanis, o necessitat real de skills/memòria compartides entre projectes.
- Si es prova, fer-ho en una branca/worktree a part, amb un abast concret, i decidir explícitament si el guany compensa el manteniment.

---

## 5. Cicle de treball diari amb l'agent

1. **Context mínim:** donar a l'agent la tasca, el fitxer/s i l'apartat de la revisió o el change d'OpenSpec. Evitar prompts del tipus "millora la web".
2. **Explorar abans d'editar:** l'agent ha de llegir els fitxers implicats i comprovar l'estat real (Sanity, build, web de test) abans de proposar canvis.
3. **Una branca/worktree per tasca** i canvis petits i revisables. No barrejar refactor amb canvi funcional.
4. **Sanity:** cap escriptura/edició d'esquemes contra producció sense confirmació i exportació prèvia. Els canvis de schema es proven a `studio/` en local.
5. **Verificació obligatòria:** `npm run check`, `npm run build`, `npm run test:e2e` i comprovació manual al preview o a `test.cursadelfau.org` quan apliqui.
6. **Tancar amb documentació:** actualitzar el change d'OpenSpec i la documentació afectada. Si la decisió és rellevant, deixar-la escrita al repo, no només al xat.

### Coses on els agents fallen més en aquest projecte

- **Dades en build:** resultats, estat d'esdeveniment i perfil GPX es resolen en temps de build. Un canvi "en client" no és equivalent; cal pensar en rebuilds.
- **Entorn de verificació:** els tests E2E i el build depenen de Sanity de producció i de l'API de Sportmaniacs. Si falla la xarxa, no confondre-ho amb un bug del canvi; i no "arreglar" tests relaxant-los sense justificar-ho.
- **URLs i barres finals:** canonical/sitemap i enllaços interns no coincideixen; qualsevol canvi de rutes ha de revisar les dues bandes i els redirects.
- **Contingut de Sanity:** no interpolar text/URLs directament a HTML; validar protocols i escapar.
- **No tocar `sanity/schemas/`** (còpia antiga) pensant que és la font de veritat; els schemas actius són a `studio/schemas/`.
- **No duplicar la font de `SITE`** ni afegir un tercer lloc on es defineixi el domini.
- **No deixar missatges de debug** ni fallbacks de mostra visibles a l'usuari.
- **No pujar assets nous a Sanity** (snapshots) sense neteja/retenció.

---

## 6. Verificació i qualitat contínua

Afegir progressivament (no bloqueja començar):

- CI: `permissions: contents: read`, `concurrency`, artefactes de Playwright en fallar, link checker i proves de redirects.
- Tests més estables: fixtures o interceptació de l'API de Sportmaniacs; proves amb `axe-core`.
- Lighthouse CI amb pressupostos per a `/`, `/resultats/`, `/recorregut/.../`.
- `.nvmrc` i, si es vol, formatter/linter.
- Revisió periòdica de la documentació perquè no es desactualitzi (mateixa DoD que el codi).

---

## 7. Pla d'adopció suggerit

1. **Fase 0 — Context (feta):** `AGENTS.md`/`CLAUDE.md` reescrits; afegits `docs/ARQUITECTURA.md`, `docs/MODEL-CONTINGUT.md` i `docs/OPERACIONS.md`; `README.md` actualitzat.
2. **Fase 1 — OpenSpec (feta):** CLI instal·lat (`@fission-ai/openspec` 2.4.1), inicialitzat amb skills per a OpenCode i Claude Code, i creats els changes `migracio-domini-redirects`, `resultats-per-edicio`, `inscripcions-estat` i `seguretat-cms-capcaleres` (tots validats amb `--strict`).
3. **Fase 2 — Executar la Setmana 1:** `noindex` a test, barra final + redirects/domini, botó GPX, treure missatges de debug, escapat de contingut Sanity.
4. **Fase 3 — Reavaluar Gentle-AI:** només si el flux anterior funciona i hi ha necessitat real de coordinar diversos repos/agents.

---

## 8. Plantilla de prompt recomanada

```text
Context: Cursa del Fau (Astro + Sanity + Cloudflare Pages). Llegeix AGENTS.md i el change d'OpenSpec [nom] si existeix.

Tasca: [descripció concreta i fitxers/pàgines afectades]

Restriccions:
- No escriguis a Sanity de producció ni despleguis.
- Mantén el català i les convencions del repo.
- No canviïs res fora de l'abast.

Verificació:
- npm run check
- npm run build
- npm run test:e2e
- Comprova [pàgina/comportament] al preview.

Entrega: resum dels canvis, fitxers tocats, resultats de les comprovacions i riscos o feina pendent.
```
