# Arquitectura

Visió general de com funciona `webfau_v2`.

## Peces

| Peça | On | Paper |
| :-- | :-- | :-- |
| Web estàtica | `src/` | Genera HTML a `dist/` en el build |
| CMS | Sanity (`e497m7tn/production`) | Font de continguts dels editors |
| Studio | `studio/` | Interfície d'edició; es desplega a `cursadelfau.sanity.studio` |
| Hosting/CDN | Cloudflare Pages | Serveix `dist/`; test a `test.cursadelfau.org` |
| CI | `.github/workflows/ci.yml` | `check` + `build` + E2E a push/PR |
| Webhook | Sanity → Build hook Cloudflare | Rebuild automàtic en publicar |

## Flux de dades

Tot el contingut es resol **en temps de build**:

```text
Editors → Sanity (producció)
              │  publish
              ▼
      Sanity webhook → Cloudflare Build Hook
              │
              ▼
      npm run build (Astro)
        ├─ queries GROQ (src/lib/sanity.ts, useCdn: false)
        ├─ Sportmaniacs API / snapshots JSON → resultats.astro
        ├─ GPX de Sanity → perfil SVG (src/lib/perfil.ts)
        └─ imatges de Sanity optimitzades en build (sharp)
              │
              ▼
        dist/ → Cloudflare Pages
```

Conseqüències pràctiques:

- Publicar a Sanity dispara un rebuild (~1 min). El HTML final queda cachejat a Cloudflare.
- Els canvis de codi o de dades de Sanity no són visibles fins que hi ha un build nou.
- Si el build falla, la web queda amb l'última versió desplegada.
- Tot el que depèn de la data actual (`Date.now()`) es calcula en build; cal rebuild per actualitzar-ho.

## Rutes

| Ruta | Fitxer | Contingut |
| :-- | :-- | :-- |
| `/` | `src/pages/index.astro` | Home: edició actual, recorreguts, patrocinadors, JSON-LD |
| `/recorregut/[slug]/` | `src/pages/recorregut/[slug].astro` | Fitxa tècnica, perfil SVG des del GPX, avituallaments, talls, mapa Wikiloc |
| `/pagina/[slug]/` | `src/pages/pagina/[slug].astro` | Pàgines lliures de Sanity (portable text + embed opcional) |
| `/resultats/` | `src/pages/resultats.astro` | Classificacions per edició, distància i categoria |
| `/imatges/` | `src/pages/imatges.astro` | Galeries externes per edició |
| `/programa/` | `src/pages/programa.astro` | Programa de l'edició actual (Portable Text) |
| `/reglament/` | `src/pages/reglament.astro` | Reglament de l'edició actual (Portable Text) |
| `/404` | `src/pages/404.astro` | Pàgina no trobada (`noindex`) |

Totes les rutes són estàtiques; `recorregut/[slug]` i `pagina/[slug]` generen les pàgines amb `getStaticPaths()` a partir de Sanity.

## Biblioteques interns

- **`src/lib/sanity.ts`**: client Sanity, `urlFor()` i objecte `queries` amb totes les consultes GROQ. Qualsevol query nova va aquí.
- **`src/lib/resultats.ts`**: descarrega pàgines de `https://sportmaniacs.com/ca/api/rankings`, normalitza files i retorna `Classificacio` (general, masculina, femenina). Retorna `null` si l'API falla per deixar pas al fallback.
- **`src/lib/perfil.ts`**: descarrega el GPX del recorregut, calcula distància acumulada i elevació, suavitza i genera un SVG inline. Si falla, es fa servir la imatge `perfil` de Sanity.

## Resultats: ordre de preferència

A `resultats.astro`, per a cada edició i distància:

1. **Snapshot JSON** pujat com a `file` a `resultatsSnapshots` (immutable, no depèn de l'API).
2. **API Sportmaniacs** en directe en build (`resultatsEvents`), si no hi ha snapshot i el mode ho permet.
3. **Iframe legacy** (`resultatsEmbed`), o enllaços externs (`resultatsLinks`).

El mode es pot forçar amb `resultatsMode` (`auto` | `json` | `api` | `iframe`).

## Imatges i estils

- Imatges remotes de `cdn.sanity.io` permeses a `astro.config.mjs` (`image.domains`).
- Component `Imatge.astro` per imatges optimitzades; `SponsorLogo.astro` i `PortableText.astro` encara tenen punts de millora (vegeu `docs/REVISIO-2026-12.md`).
- Tailwind v4 via `@tailwindcss/vite`; tokens i estils globals a `src/styles/global.css`.
- Fonts `@fontsource/inter` i `@fontsource/oswald` autoallotjades.

## SEO i capçaleres

- `Layout.astro` concentra `<title>`, `description`, canonical, Open Graph, Twitter, JSON-LD i beacon de Cloudflare (`PUBLIC_CF_BEACON_TOKEN`, opcional). Si una pàgina no indica `image`, fa servir `/og-default.jpg`.
- `astro.config.mjs` defineix `site: 'https://cursadelfau.org'`, `trailingSlash: 'always'` (totes les rutes públiques amb barra final) i la integració `@astrojs/sitemap`.
- `src/lib/site.ts` és la font única per construir URLs absolutes a partir d'`Astro.site`.
- `src/lib/seguretat.ts` valida URLs de Sanity (enllaços `http(s)` i iframes `https` amb allowlist de dominis) i escapa atributs com l'`alt` de Portable Text.
- `public/robots.txt` apunta al sitemap de producció.
- `public/_headers` defineix capçaleres de seguretat bàsiques i cache immutable per a `/_astro/*`. La CSP s'exclou deliberadament fins a provar-la a test.
- `docs/redirects-migracio.txt` és l'esborrany de redirects de la web antiga; **no està actiu** fins que es copiï a `public/_redirects`.

## Entorns

- **Producció:** `https://cursadelfau.org` (Cloudflare Pages, branca `master`).
- **Test/preview:** `https://test.cursadelfau.org` (mateix build, sense `noindex` actualment; pendent de `docs/REVISIO-2026-12.md`).
- **Local:** `npm run dev` (port 4321) o `npm run preview` sobre `dist/`.

Variables d'entorn:

- `PUBLIC_SANITY_PROJECT_ID`
- `PUBLIC_SANITY_DATASET`
- `PUBLIC_CF_BEACON_TOKEN` (opcional, analytics de Cloudflare)
- `SANITY_WRITE_TOKEN` (només per a `scripts/snapshot-resultats.mjs`)

## CI

`.github/workflows/ci.yml` s'executa a push a `master` i a pull requests:

1. `npm ci`
2. `npm run check`
3. `npm run build`
4. Instal·la Chromium de Playwright, aixeca `npm run preview` i executa `npm run test:e2e` amb `PLAYWRIGHT_BASE_URL=http://localhost:4321`.

Els tests E2E depenen de les dades reals de Sanity i de l'API de Sportmaniacs (vegeu riscos a `docs/TREBALL-AMB-IA.md`).
