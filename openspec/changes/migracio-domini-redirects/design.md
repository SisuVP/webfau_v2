# Design

## Context

Vegeu `proposal.md` per a la motivació. Estat real comprovat el 16/12/2026:

- `cursadelfau.cat` i `www.cursadelfau.cat` (DNS a CDMON) responen `301` cap a `https://cursadelfau.org/`; la web antiga és un WordPress servit per Apache a `https://www.cursadelfau.org/`.
- `cursadelfau.org` té registres TXT (inclòs SPF `include:_spf.srv.cat`) que cal preservar si es mou el DNS.
- `test.cursadelfau.org` és un CNAME cap a `webfau-v2.pages.dev` (Cloudflare Pages) i serveix la web nova; no té `noindex`.
- El codi té `site: 'https://cursadelfau.org'` a `astro.config.mjs`, `SITE_URL` a Cloudflare/README, `robots.txt` hardcoded a `.org`, i valors de reserva `.org` a `index.astro` i `recorregut/[slug].astro`.
- `docs/redirects-migracio.txt` és un esborrany amb rutes antigues de WordPress (`/index.php/...`) i un bloc `PENDENT`.

## Timing

Aquest change està **ajornat fins que la web estigui polida i validada a `test.cursadelfau.org`**. No s'ha de tocar DNS, canonical `.cat`, custom domains ni redirects de `.org` ara.

Durant el politge sí que es poden fer els prerequisits independents del domini (barra final coherent i `X-Robots-Tag: noindex` a l'entorn de test), perquè són necessaris abans del cutover i eviten refer feina.

## Goals / Non-Goals

**Goals:**

- Web nova publicada a `https://cursadelfau.cat` amb `.cat` com a únic domini canònic.
- WordPress antic eliminat com a lloc, però `.org` conservat com a redirecció permanent cap a `.cat`.
- Una sola política de barra final i redirects antics en un sol salt.
- Entorn de test fora de l'índex.

**Non-Goals:**

- Perdre o no renovar `cursadelfau.org` durant almenys 12 mesos.
- Canviar el CMS, l'stack o el contingut.
- Crear pàgines noves (Inscrits, Samarreta, Documents): es resolen amb `302` fins que hi hagi decisió de producte.

## Decisions

### Domini canònic: `https://cursadelfau.cat`

- `astro.config.mjs` passarà a `site: 'https://cursadelfau.cat'` i `trailingSlash: 'always'`.
- `SITE_URL=https://cursadelfau.cat` a Cloudflare Pages (Production i Preview) i `.env.example`.
- Unificar la font del domini: `index.astro` i `recorregut/[slug].astro` deixaran d'usar valors de reserva hardcoded i faran servir `Astro.site` / una única constant, per evitar divergències amb canonical/sitemap/JSON-LD.
- `public/robots.txt` apuntarà a `https://cursadelfau.cat/sitemap-index.xml`.
- A Cloudflare Pages s'afegiran els custom domains `cursadelfau.cat` i `www.cursadelfau.cat`; una Redirect Rule farà `www.cursadelfau.cat` → `cursadelfau.cat` amb `301`.

### DNS a Cloudflare

- Es traslladaran els nameservers de **tots dos dominis** (`cursadelfau.cat` i `cursadelfau.org`) de CDMON a Cloudflare per servir `.cat` amb Cloudflare Pages i gestionar Redirect Rules/Workers per a `.org` des del mateix lloc.
- Abans de moure DNS: inventariar i copiar tots els registres (A/AAAA/CNAME/MX/TXT/CAA, especialment SPF `include:_spf.srv.cat` i verificacions existents a `.org`).
- La redirecció actual de `.cat` → `.org` (CDMON/openresty) s'ha d'eliminar en el moment del canvi; si no, hi hauria bucle o s'apuntaria a l'antic.

### `.org` es queda com a domini de redirecció

- **Decisió:** no eliminar el domini `cursadelfau.org`; eliminar només el WordPress. Mantenir `cursadelfau.org` i `www.cursadelfau.org` redirigint amb `301` cap a `.cat` un mínim de 12 mesos (idealment indefinidament).
- **Per què:** preservar enllaços externs, SEO i accessos antics; permetre Search Console "Change of Address".
- Implementació recomanada: Worker o Bulk Redirects a Cloudflare per a `.org` amb un mapa de rutes antigues → URL final `.cat` (un sol salt). Si s'usa un redirect genèric path-preserving cap a `.cat`, cal assegurar que `_redirects` de `.cat` resolgui els `/index.php/...` sense crear cadenes.
- `public/_redirects` cobrirà les rutes antigues que arribin directament a `.cat` i servirà de font per generar el mapa del Worker/Bulk Redirect de `.org`.

### Redirects: 301 vs 302

- Destí definitiu existent → `301`.
- Pàgines pendents de decisió de producte → `302` fins que hi hagi pàgina pròpia o decisió de redirect permanent.
- Cada destinació es valida contra `dist/` en build/test.

### Pàgines antigues `Inscrits`, `Samarreta` i `Documents`

Decisió de producte presa:

- **`/index.php/inscrits/`** → pàgina pròpia `/inscrits/` (llistat o consulta enllaçada al proveïdor d'inscripcions) dins la fase de contingut. Mentre no existeixi, `302` cap a `/inscripcions/`; quan existeixi, `301` des de la URL antiga.
- **`/index.php/samarreta-2026/`** (i equivalents d'altres anys) → pàgina pròpia `/samarreta/` amb informació per edició (talles, preu, recollida). Mentre no existeixi, `302` cap a `/inscripcions/`; quan existeixi, `301`.
- **`/index.php/declaracio-responsable/`** i documents descarregables → pàgina pròpia `/documents/` que agrupi reglament, declaració responsable, autoritzacions i altres PDFs. Mentre no existeixi, `302` cap a `/reglament/`; quan existeixi, `301` cap a `/documents/`.

Aquestes pàgines es crearan abans del cutover definitiu; si alguna no està llesta, es manté el `302` provisional documentat i no s'apunta mai a un 404.

### Entorn de test

- Durant el politge es manté `test.cursadelfau.org` (CNAME actual a `webfau-v2.pages.dev`) amb `X-Robots-Tag: noindex, nofollow`.
- Un cop desplegada la v2 a `.cat`, la recomanació és crear `test.cursadelfau.cat` apuntant al mateix projecte Pages amb `noindex`, perquè `.org` quedi només com a domini de redirecció. `test.cursadelfau.org` es pot mantenir temporalment amb `noindex` fins que `test.cursadelfau.cat` estigui verificat.

## Risks / Trade-offs

- [Errors 301 cachejats] → validar totes les destinacions i provar a test abans del cutover; no publicar redirects fins que les pàgines destí existeixin.
- [Pèrdua de SEO en eliminar WordPress] → mantenir `.org` amb 301, enviar sitemap `.cat` i fer Change of Address a Search Console; conservar el domini ≥12 mesos.
- [Bucle `.cat` → `.org`] → retirar la regla antiga de CDMON al mateix moment d'apuntar `.cat` a Pages.
- [Pèrdua de correu o verificacions en moure DNS] → exportar tots els registres de CDMON i replicar-los a Cloudflare abans de canviar nameservers; verificar SPF/MX/TXT.
- [Enllaços interns oblidats] → cerca exhaustiva d'`href`, rutes i JSON-LD; test E2E/rastreig que detecti redireccions.
- [Finestra de servei durant propagació DNS] → fer el canvi en hores de baix tràfic, amb TTL baix previ i pla de rollback a CDMON.

## Migration Plan

0. **Politge previ (ara, sense tocar DNS):** polir contingut, rendiment, accessibilitat i SEO a `test.cursadelfau.org`; aplicar-hi `noindex` i deixar la barra final coherent. No canviar canonical ni `SITE_URL` a `.cat` fins que comenci la preparació del cutover.
1. **Preparació (quan la web estigui polida, sense tocar DNS):**
   - Assegurar que `noindex` a test segueix actiu.
   - Implementar `trailingSlash` i enllaços amb barra final si no s'ha fet.
   - Crear les pàgines `/inscrits/`, `/samarreta/` i `/documents/` o confirmar els `302` provisionals.
   - Actualitzar codi, `SITE_URL`, `robots.txt` i docs a `.cat` i validar-ho a test (amb `noindex`).
   - Preparar mapa complet de redirects `.org` → `.cat` i validar destinacions.
2. **Pre-cutover:**
   - Exportar registres DNS de `.org` i `.cat` (SPF/TXT/MX inclosos).
   - Baixar TTL dels registres que es mouran.
   - Donar d'alta `.cat` i `www.cat` al projecte Cloudflare Pages i verificar certificat TLS.
3. **Cutover:**
   - Traslladar DNS de `.cat` i `.org` a Cloudflare, retirar el redirect `.cat` → `.org` i apuntar `.cat` a Pages.
   - Configurar `www.cat` → `cursadelfau.cat` (301) i `.org`/`www.org` → `.cat` (301, un salt).
   - Verificar home, rutes principals, redirects antics, sitemap, canonical, robots i TLS.
   - Crear `test.cursadelfau.cat` amb `noindex` i mantenir `test.cursadelfau.org` amb `noindex` fins que el nou test estigui verificat.
4. **Post-cutover:**
   - Search Console: propietat `.cat`, enviar `sitemap-index.xml`, sol·licitar Change of Address des de `.org`.
   - Rastrejar enllaços trencats i 404; corregir redirects que faltin.
   - Apagar/eliminar el WordPress antic quan `.org` ja només redirigeixi.
5. **Manteniment:** renovar `.org` i mantenir els redirects com a mínim 12 mesos; revisar trànsit residual abans de plantejar retirar-los.

6. **Rollback:** si abans del cutover alguna cosa falla, no es toca DNS. Després del cutover, restaurar els registres DNS/CDMON exportats i desactivar les regles noves; els 301 ja cachejats no es desfan fàcilment, per això la validació prèvia és obligatòria.

## Open Questions

Cap. Les tres decisions obertes anteriors estan resoltes a les seccions de Decisions i al pla de migració.
