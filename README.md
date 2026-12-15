# Cursa del Fau — web v2

Web de la Cursa del Fau (Maçanet de Cabrenys).

**Stack:** Astro (SSG estàtic) + Sanity (CMS) + Cloudflare Pages (hosting/CDN) + GitHub (codi + CI/CD).

## Desenvolupament

Requereix Node `>=22.12.0`.

```powershell
# Web (http://localhost:4321)
npm install
npx astro dev --background

# Studio Sanity (http://localhost:3333) — segon terminal
cd studio
npm install
npm run dev
```

Variables d'entorn: copia `.env.example` → `.env` amb `PUBLIC_SANITY_PROJECT_ID`.
Studio: copia `studio/.env.example` → `studio/.env`.

Gestiona el dev server en segon pla amb `npx astro dev status`, `npx astro dev logs` i `npx astro dev stop`.

| Comanda | Acció |
| :-- | :-- |
| `npm run dev` | Dev server web al `localhost:4321` |
| `npm run check` | Comprovació de tipus (`astro check`) |
| `npm run build` | Build estàtic a `./dist/` |
| `npm run preview` | Previsualitza el build |
| `npm run test:e2e` | Tests Playwright (cal preview o `PLAYWRIGHT_BASE_URL`) |
| `npm run snapshot:resultats` | Actualitza snapshots de Sportmaniacs a Sanity (escriu al dataset) |

## Deploy (Cloudflare Pages)

Projecte Pages connectat al repo `SisuVP/webfau_v2`:

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Root directory:** `/` (arrel)
- **Env vars (Production + Preview):**
  - `PUBLIC_SANITY_PROJECT_ID=e497m7tn`
  - `PUBLIC_SANITY_DATASET=production`
  - `PUBLIC_CF_BEACON_TOKEN` (opcional, analytics de Cloudflare)

El domini canònic es defineix a `astro.config.mjs` (`site`). Producció: `https://cursadelfau.org`. Entorn de test: `https://test.cursadelfau.org`.

## Studio Sanity

L'Studio viu a `studio/` i es pot publicar a `https://cursadelfau.sanity.studio`:

```powershell
cd studio
npm run dev      # local
npm run deploy   # publica l'Studio
```

Els schemas actius són `studio/schemas/`. La carpeta `sanity/` conté una còpia antiga i no s'utilitza.

## Rebuild automàtic en publicar (Sanity webhook)

1. A Cloudflare Pages → Settings → Builds → **Build hooks** → crea'n un (`main`) i copia la URL.
2. A Sanity Manage (projecte `e497m7tn`) → API → **Webhooks** → crea:
   - URL: la del build hook
   - Dataset: `production`
   - Trigger on: Create, Update, Delete
3. A partir d'aquí, cada Publish a l'Studio regenera la web sola (~1 min).

## Documentació

- `AGENTS.md` — guia per a agents i convencions del projecte.
- `docs/ARQUITECTURA.md` — com funciona la web i el flux de dades.
- `docs/MODEL-CONTINGUT.md` — documents i camps de Sanity.
- `docs/OPERACIONS.md` — desplegament, backups, snapshots, edicions i redirects.
- `docs/TREBALL-AMB-IA.md` — recomanacions per treballar amb IA.
- `docs/REVISIO-2026-12.md` — revisió i llista prioritzada de millores.
- `openspec/` — canvis planificats i specs amb OpenSpec (`openspec list`, `openspec validate --all --strict`).
