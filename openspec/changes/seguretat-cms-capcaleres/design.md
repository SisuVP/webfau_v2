# Design

## Context

Vegeu `proposal.md` i els specs `seguretat-contingut`, `capcaleres-seguretat` i `legal-privacitat`. Estat actual:

- `PortableText.astro` interpola `alt` directament en un atribut HTML i construeix imatges amb `?w=1200`.
- Diverses pàgines fan servir `embedUrl`, `mapaEmbedUrl`, `resultatsEmbed` i URLs de sponsors directament en `iframe src`/`href`.
- Alguns iframes no tenen `sandbox` ni `referrerpolicy`; els iframes de tercers es carreguen a l'inici.
- `public/_headers` té HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` i cache immutable, però no `Permissions-Policy` ni CSP (documentat explícitament com a exclòs).
- No hi ha pàgines legals ni política de cookies.

## Goals / Non-Goals

**Goals:**

- Eliminar vectors d'injecció HTML/URL des de Sanity.
- Reduir exposició a tercers i cookies abans d'interacció.
- Capçaleres de seguretat modernes amb una migració segura de CSP.
- Pàgines legals bàsiques enllaçades.

**Non-Goals:**

- Substituir el proveïdor d'analítica si no és necessari.
- Gestionar un banner de consentiment complex si finalment només s'usen recursos essencials/sense cookies i embeds click-to-load.
- Fer una auditoria legal completa (el contingut legal l'ha de validar l'organització).

## Decisions

### Escapament i validació centralitzats

- Crear `src/lib/seguretat.ts` amb helpers d'escapament d'atributs/text i validació d'URLs:
  - `urlExternaSegura(url)`: només `https:`.
  - `urlIframePermesa(url)`: `https:` + allowlist de dominis (Wikiloc, Google Maps, Sportmaniacs, CronoCheck, Strava si s'afegeix).
- `PortableText.astro` ha d'escapar tot valor abans d'interpolar-lo o passar-lo per l'escape del renderer; les imatges es generen amb `urlFor` i atributs controlats.
- En URLs invàlides: no renderitzar l'element i fer `console.warn` al build; opcionalment fallar en mode estricte.

### Façana click-to-load

- Nou component `FacanaEmbed.astro` (o similar) amb props `url`, `titol`, `text`, `origen`, `sandbox`.
- Renderitza un contenidor/imatge/booking amb un botó; només en fer clic crea l'iframe amb `sandbox`, `referrerpolicy="strict-origin-when-cross-origin"`, `loading="lazy"` i `title`.
- Aplicar a Wikiloc (recorregut), Google Maps (`pagina`), Sportmaniacs/iframe de resultats i CronoCheck (inscripcions).
- Benefici de rendiment i privacitat; el detall de `resultats` i `inscripcions` es coordina amb els altres changes.

### Capçaleres i CSP

- `public/_headers`: afegir `Permissions-Policy: camera=(), microphone=(), geolocation=()`; mantenir la resta.
- CSP en dues fases:
  1. `Content-Security-Policy-Report-Only` a `public/_headers` (o regla de Cloudflare per a test) amb `default-src 'self'`, `img-src 'self' data: https://cdn.sanity.io`, `script-src 'self' https://static.cloudflareinsights.com` + hashes si cal, `frame-src` amb allowlist, `connect-src 'self' https://*.sanity.io https://cloudflareinsights.com`, `style-src 'self' 'unsafe-inline'` (Tailwind/estils inline poden requerir-ho), `font-src 'self'`.
  2. Recollir violacions a test, ajustar i passar a enforcing.
- Alternativa per evitar hashes: moure els pocs scripts inline (menú, resultats) a mòduls externs i deixar JSON-LD (tipus no executable) fora de `script-src`; si cal, calcular hashes en una integració de build. Decidir segons el resultat de Report-Only.

### Pàgines legals

- Crear pàgines estàtiques o documents `pagina` amb slugs `avis-legal`, `privacitat`, `cookies`. Si es gestionen a Sanity, evitar que apareguin automàticament al menú principal (`mostraAlMenu: false`) i enllaçar-les al footer.
- El text legal és responsabilitat de l'organització; el codi i la docs han de deixar clar que és un esborrany pendent de revisió.
- Enllaçar-les al footer i, si escau, afegir-les al sitemap.

## Risks / Trade-offs

- [CSP trenca funcionalitats] → fase Report-Only i revisió de violacions a test abans d'enforcing; proves E2E de menú, resultats i embeds.
- [Allowlist d'iframes massa restrictiva] → centralitzar dominis en un sol lloc i documentar com afegir-ne.
- [Iframes sandbox massa restrictiu] → provar cada embed amb els permisos mínims necessaris (scripts, same-origin, popups) i documentar.
- [Contingut legal inadequat] → marcar com a esborrany i demanar revisió abans de publicar; no inventar dades de contacte o base jurídica.
- [Canvis de render Portable Text] → tests visuals/E2E de pàgines amb imatges i text.

## Migration Plan

1. Implementar helpers i escapat, validació i façanes; verificar pàgines amb contingut ric i embeds a preview.
2. Afegir `Permissions-Policy` i CSP Report-Only; recollir i resoldre violacions a test.
3. Publicar les pàgines legals (amb text revisat) i enllaços al footer.
4. Activar CSP enforcing després de verificació; monitoritzar errors.
5. Rollback: retirar la capçalera CSP o tornar-la a Report-Only; revertir canvis de components si alguna pàgina queda afectada.

## Open Questions

- Qui redacta i valida el text legal (Avís legal, Privacitat, Cookies)?
- Es pot eliminar o mantenir el beacon de Cloudflare? Determina si cal banner de consentiment.
- Cal afegir Strava a la llista de dominis permesos en el futur?
