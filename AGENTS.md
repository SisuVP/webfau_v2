# Cursa del Fau — guia per a agents

Web de la Cursa del Fau (Maçanet de Cabrenys).

## Stack

- **Web:** Astro 7 amb `output: 'static'` + Tailwind v4 via `@tailwindcss/vite`.
- **Continguts:** Sanity (projecte `e497m7tn`, dataset `production`, API `2026-01-01`).
- **Hosting:** Cloudflare Pages.
  - Producció: `https://cursadelfau.org`
  - Test: `https://test.cursadelfau.org`
- **Tests:** Playwright (Chromium).
- **Node:** `>=22.12.0`.

## Comandes

Des de l'arrel del repo:

| Comanda | Què fa |
| :-- | :-- |
| `npm install` | Instal·la dependències |
| `npx astro dev --background` | Dev server a `http://localhost:4321` en segon pla |
| `npx astro dev status` / `logs` / `stop` | Gestiona el dev server en segon pla |
| `npm run check` | `astro check` (tipus i diagnòstics) |
| `npm run build` | Build estàtic a `dist/` |
| `npm run preview` | Previsualitza `dist/` (port 4321 per defecte) |
| `npm run test:e2e` | Playwright; cal servidor a `http://localhost:4321` o `PLAYWRIGHT_BASE_URL` |
| `npm run snapshot:resultats` | Actualitza snapshots de classificacions a Sanity (escriu al dataset!) |

Studio de Sanity (segon terminal):

```powershell
cd studio
npm install
npm run dev      # http://localhost:3333
npm run deploy   # publica l'Studio a cursadelfau.sanity.studio
```

Variables d'entorn: copiar `.env.example` → `.env` i `studio/.env.example` → `studio/.env`.

## Mapa del repo

- `src/layouts/Layout.astro` — `<head>`, SEO/OG/canonical, JSON-LD, fonts, beacon de Cloudflare.
- `src/components/`
  - `Header.astro` — navegació amb desplegables (Recorreguts i La Cursa), menú mòbil i filtre de pàgines del menú.
  - `Footer.astro` — enllaços a La cursa, Territori i Contacte (dades de Sanity amb memòria cau).
  - `Imatge.astro` — component d'imatge optimitzada.
  - `PortableText.astro` — render de blocs Portable Text de Sanity.
  - `SponsorLogo.astro` — logo de patrocinador.
  - `Icona.astro` — icones SVG.
  - `MapaRecorregut.astro` — mapa Leaflet amb el GPX (satèl·lit/mapa ICGC).
  - `MapaPunts.astro` — mapa Leaflet de Localitzacions amb els punts del My Maps.
  - `FacanaEmbed.astro` — façana click-to-load per al iframe legacy de resultats.
  - `EmbedDirecte.astro` — iframe de tercers incrustat directament (inscripcions).
- `src/pages/`
  - `index.astro` — home: edició actual, recorreguts, sponsors, JSON-LD.
  - `recorregut/[slug].astro` — fitxa de recorregut, perfil SVG i mapa propi des del GPX.
  - `pagina/[slug].astro` — pàgines lliures de Sanity (portable text + embed opcional).
  - `resultats/index.astro` — índex d'edicions amb enllaços.
  - `resultats/[any].astro` — resultats d'una edició (snapshots JSON → API Sportmaniacs → iframe).
  - `inscripcions.astro` — estat d'inscripcions, dates, enllaç a CronoCheck i formulari directe només si està obert.
  - `imatges/index.astro` — índex d'edicions amb galeries de fotos (sense miniatures).
  - `imatges/[any].astro` — galeries de fotos d'una edició.
  - `programa.astro`, `reglament.astro` — contingut de l'edició actual.
  - `404.astro` — pàgina no trobada (`noindex`).
- `src/lib/`
  - `sanity.ts` — client Sanity, `urlFor` i totes les queries GROQ.
  - `resultats.ts` — descàrrega i normalització de classificacions de Sportmaniacs (en build).
  - `resultats-edicio.ts` — metadades d'edicions, cascada snapshot/API i dades compactes per al client.
  - `resultats-client.ts` — menú de distàncies, tabs, cerca, paginació i URL de la pàgina de resultats.
  - `inscripcions.ts` — estat de les inscripcions (cursa passada/propera/oberta/tancada/desconegut) i format de dates.
  - `perfil.ts` — parser del GPX, perfil SVG i traça simplificada per al mapa (en build).
  - `mapa.ts` — inicialització compartida de Leaflet + ICGC i selector de capa.
  - `localitzacions.ts` — punts del Google My Maps de Localitzacions via KML (en build).
  - `imatges.ts` — edicions amb galeries de fotos i validació d'URLs (en build).
  - `enllacos.ts` — enllaços a la darrera edició amb resultats i amb fotos (memòria cau per build).
  - `navegacio.ts` — pàgines del menú i recorreguts del desplegable (memòria cau per build).
  - `icones.ts` — traços SVG compartits per `Icona.astro` i els marcadors del mapa.
- `src/styles/global.css` — estils globals i tokens Tailwind.
- `studio/` — Studio de Sanity i **schemas actius** (`studio/schemas/`).
- `sanity/schemas/index.ts` — còpia antiga del model; **no és la font de veritat**.
- `scripts/snapshot-resultats.mjs` — actualitza `resultatsSnapshots` a Sanity.
- `scripts/mides-resultats.mjs` — pressupost de mides de les pàgines de resultats (s'executa a `npm run build`).
- `functions/_middleware.js` — `X-Robots-Tag: noindex, nofollow` a test/previews (`functions/_lib/noindex.js`); només `.cat` és indexable.
- `public/` — `_headers`, `_redirects`, `_routes.json`, `robots.txt`, icones i fitxers estàtics.
- `e2e/` — tests de fum Playwright.
- `docs/` — revisions, operacions i documentació de treball.
- `.github/workflows/ci.yml` — CI (check + build + e2e).

Documentació de suport:

- `docs/ARQUITECTURA.md`
- `docs/MODEL-CONTINGUT.md`
- `docs/OPERACIONS.md`
- `docs/TREBALL-AMB-IA.md`
- `docs/REVISIO-2026-12.md` (llista de millores pendents)
- `openspec/` — canvis planificats i specs (vegeu més avall)

## OpenSpec

El projecte usa OpenSpec (schema `spec-driven`, artífexs en català) per als canvis grans. Els canvis actius són a `openspec/changes/`:

- `migracio-domini-redirects` — barra final, redirects de llegat, `noindex` a test i domini.

Specs consolidades a `openspec/specs/`: `resultats`, `inscripcions`, `seguretat-contingut`, `capcaleres-seguretat` i `legal-privacitat`. Els canvis completats són a `openspec/changes/archive/`.

Abans d'implementar un canvi gran:

1. Llegir `proposal.md`, `specs/`, `design.md` i `tasks.md` del change.
2. Implementar en una branca/worktree i marcar les tasques completades a `tasks.md`.
3. Validar amb `openspec validate --all --strict`.
4. Quan el canvi estigui desplegat i verificat, arxivar-lo (`openspec archive <nom> --yes`).

Comandes útils (a Windows, si PowerShell bloqueja `npm.ps1`, fer servir `openspec.cmd`, `npm.cmd` o `npx.cmd`):

- `openspec list` — canvis actius.
- `openspec show <change>` — detall d'un canvi.
- `openspec validate --all --strict` — validació estructural.
- `openspec status --change <change>` — progrés dels artífexs.
- `openspec instructions apply --change <change> --json` — instruccions d'implementació.

No inventar canvis de comportament fora dels specs sense actualitzar el change corresponent.

## Convencions

- Idioma de la web i dels textos: **català**.
- Imatges: passar sempre per `Imatge.astro` o generar `srcset` des de Sanity; no fer servir `<img>` amb URL de Sanity a pèl en codi nou.
- Contingut: no hardcodejar dades d'edició, recorreguts o resultats si existeixen a Sanity.
- **CSP enforcing** activa a `public/_headers`; qualsevol tercer nou (script, imatge, iframe, connexió) s'ha d'afegir a la directiva corresponent de la CSP, als dominis permesos d'iframe de `src/lib/seguretat.ts` si escau i a les pàgines legals. Els scripts inline executables no estan permesos: calen fitxers externs (els blocs JSON-LD/JSON de dades sí que es permeten).
- Queries GROQ: centralitzades a `src/lib/sanity.ts`.
- URL canònica: `Astro.site` (definit a `astro.config.mjs`; helper `src/lib/site.ts`); no duplicar el domini amb valors diferents.
- Estils: Tailwind; evitar CSS inline nou.
- No afegir dependències sense justificar-ho.
- Respectar l'estructura i l'estil dels fitxers del voltant.

## Punts febles coneguts

- **Dades en build:** resultats, estat de l'esdeveniment, visibilitat d'edicions i perfil GPX es resolen en temps de build. Un canvi només de client no és equivalent; cal pensar en rebuilds.
- **Barres finals:** canonical i sitemap usen barra final, però molts enllaços interns no; Cloudflare Pages fa `308`. Qualsevol canvi de rutes ha de revisar les dues bandes i els redirects.
- **Tests dependents de xarxa:** el build i els E2E depenen de Sanity de producció i de l'API de Sportmaniacs. Si falla la xarxa, no confondre-ho amb un bug del canvi; no relaxar tests sense justificar-ho.
- **Contingut de Sanity:** no interpolar text/URLs directament a HTML; validar protocols i escapar.
- **Còpia antiga:** `sanity/schemas/` no s'usa; els schemas actius són `studio/schemas/`.
- **No deixar missatges de debug** ni fallbacks de mostra visibles a l'usuari.

## Regles de seguretat

- **No fer `push` a `master` ni desplegar a test o producció sense permís explícit de l'usuari.** Les branques i els previews són lliures; el pas a `master` (que desplega a `test.cursadelfau.org`) i a producció sempre es pregunta abans, encara que els canvis estiguin llestos i verificats.
- En mergejar a `master`, esborrar immediatament les branques mergejades (local i remot): `git branch -d <branca>` i `git push origin --delete <branca>`.
- Mentre es treballa en una branca no cal executar tota la bateria E2E després de cada canvi: n'hi ha prou amb comprovacions ràpides (`npm run check`, `npm run build` o el test concret). **Abans de proposar de pujar a test o producció sí**: cal `npm run check`, `npm run build` i la bateria E2E completa en verd, amb tests que cobreixin les funcionalitats afectades.
- No executar res contra Sanity de producció que escrigui o esborri (inclòs `snapshot:resultats`) sense confirmació explícita i exportació prèvia del dataset.
- No desplegar ni canviar configuració de Cloudflare/DNS sense confirmació.
- Secrets i tokens fora del repo (`.env` està ignorat).
- Abans de tocar schemas de Sanity: exportar el dataset i revisar `studio/`.
- Els canvis a l'Studio desplegat requereixen `npm run deploy` dins de `studio/` i confirmació.

## Definició de fet (DoD)

- `npm run check` i `npm run build` passen.
- `npm run test:e2e` passa (o s'explica per què no es pot executar).
- Comprovació manual al preview o a `test.cursadelfau.org` de la pàgina afectada.
- Actualitzar docs i el change d'OpenSpec si aplica.
- Cap missatge de debug visible a la web pública.
