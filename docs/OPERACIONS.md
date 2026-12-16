# Operacions

Procediments habituals per mantenir i desplegar la web.

## Desplegament

### Web (Cloudflare Pages)

El projecte de Cloudflare Pages està connectat al repo `SisuVP/webfau_v2`:

- **Branca de producció:** `master`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Root directory:** `/`

Variables d'entorn (Production + Preview):

- `PUBLIC_SANITY_PROJECT_ID=e497m7tn`
- `PUBLIC_SANITY_DATASET=production`
- `PUBLIC_CF_BEACON_TOKEN` (opcional, analytics de Cloudflare)

El domini canònic es defineix a `astro.config.mjs` (`site`), que és la font única per a canonical, sitemap i JSON-LD. Els push a `master` despleguen a producció. Els pull requests generen previews.

### Studio de Sanity

L'Studio viu a `studio/` i es publica a `https://cursadelfau.sanity.studio`:

```powershell
cd studio
npm install
npm run deploy
```

Cal confirmació abans de desplegar canvis de schema, perquè afecten els editors immediatament.

### Rebuild automàtic en publicar a Sanity

1. Cloudflare Pages → Settings → Builds → **Build hooks** → build hook `main` (URL secreta).
2. Sanity Manage (projecte `e497m7tn`) → API → **Webhooks**:
   - URL: la del build hook
   - Dataset: `production`
   - Trigger: Create, Update, Delete
   - Filtre recomanat: ignorar esborranys (`!(_id in path("drafts.**"))`)

Cada publicació a l'Studio regenera la web (~1 min).

## Backups de Sanity

Abans de canvis d'esquema o operacions massives, exportar el dataset:

```powershell
cd studio
npx sanity dataset export production ../backup-sanity-YYYYMMDD.tar.gz
```

Comprovar que el fitxer existeix i tenir-lo fora de Git (`*.tar.gz` no s'ha de cometre). Es recomana programar exports periòdics i conservar-los en un lloc segur.

## Snapshot de resultats

Actualitza els JSON de classificacions a `resultatsSnapshots` de cada edició (escriu al dataset de producció):

```powershell
npm run snapshot:resultats            # totes les edicions amb resultatsEvents
npm run snapshot:resultats -- 2026    # només una edició
```

Requisits:

- `SANITY_WRITE_TOKEN` o sessió de `sanity login` (`~/.config/sanity/config.json`).
- Accés a l'API de Sportmaniacs.
- Confirmació explícita abans d'executar-ho contra producció.
- Cada execució puja un fitxer nou; pendent afegir neteja/retenció d'assets antics.

## Resultats: mides i pressupost

`npm run build` executa `astro build && node scripts/mides-resultats.mjs`. El build **falla** si:

- `/resultats/` (índex) supera **150 KB** d'HTML;
- qualsevol `/resultats/[any]/` supera **600 KB** d'HTML.

Referència del build de desembre de 2026: índex 12 KB; edicions de 319 a 387 KB (35–42 KB amb gzip). Si una edició creix massa, revisar si s'estan duplicant categories al DOM: la general va a l'HTML i masculina/femenina es construeixen al client a partir del JSON incrustat.

## Cicle de vida d'una edició

1. **Durant l'any:** l'edició en curs té `estat: "actual"`; la següent, `estat: "propera"`.
2. **En acabar la cursa:** pujar resultats (snapshots o events) i galeries a l'edició que acaba de passar.
3. **En obrir la següent edició:**
   - passar l'edició anterior a `estat: "historica"`;
   - passar la nova a `estat: "actual"` amb data, recorreguts, programa, reglament i cartell;
   - publicar a Sanity (dispara rebuild).
4. Verificar que només hi ha **una** edició `actual` i que la home, programa, reglament i JSON-LD mostren l'any correcte.

## Redirects i migració de domini

`docs/redirects-migracio.txt` és un esborrany **no actiu**. Per activar-lo:

1. Comprovar que cada destí existeix al build (`dist/`).
2. Revisar el bloc `PENDENT` i decidir 301/302.
3. Copiar-lo a `public/_redirects`, decidir la política de barra final (`trailingSlash`) i desplegar.
4. Rastrejar enllaços trencats després del canvi (Screaming Frog, lychee…).
5. Enviar el sitemap a Search Console.

## Entorn de test

`test.cursadelfau.org` ha de portar `X-Robots-Tag: noindex, nofollow` (regla de capçalera a Cloudflare) per evitar que Google indexi la web de proves. No bloquejar-lo a `robots.txt`, o el `noindex` no es veurà.

## Secrets i accessos

- `.env` i `.env.production` estan ignorats per Git.
- Tokens de Sanity (`SANITY_WRITE_TOKEN`), build hooks de Cloudflare i credencials no s'han de cometre ni exposar en captures o xats.
- Els tokens públics (`PUBLIC_*`) acaben al client; no hi posar secrets.

## Comprovacions abans de tancar una tasca

```powershell
npm run check
npm run build
npm run preview          # en un terminal
npm run test:e2e         # en un altre, amb el preview actiu
```

Comprovar manualment la pàgina afectada al preview o a `test.cursadelfau.org`.
