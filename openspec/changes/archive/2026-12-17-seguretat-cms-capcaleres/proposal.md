# Proposal

## Why

Part del contingut de Sanity (text alternatiu d'imatges, URLs d'iframes i d'enllaços) s'insereix directament al HTML sense escapar ni validar, i els iframes de tercers es carreguen sempre. Les capçaleres de seguretat són bàsiques (sense `Permissions-Policy` ni CSP) i la web no disposa de pàgines legals de privacitat i cookies malgrat incrustar serveis de tercers i publicar fotografies de participants.

## What Changes

- Escapar tot el text i atributs provinents de Sanity i validar les URLs externes (només `https://` i dominis permesos per a iframes).
- Afegir `sandbox`, `referrerpolicy`, `loading="lazy"` i `title` als iframes, i `rel="noopener noreferrer"` als enllaços externs de forma consistent.
- Substituir l'iframe de Wikiloc dels recorreguts per un mapa propi generat del GPX (Leaflet + teseles obertes de l'ICGC), sense iframe ni cap petició a Wikiloc.
- Carregar la resta d'iframes de tercers (Google Maps, Sportmaniacs, CronoCheck, Strava si escau) amb una façana click-to-load.
- Afegir `Permissions-Policy` i desplegar una CSP en mode `Report-Only` primer i enforcing després, amb hashes/nonces per als scripts inline necessaris.
- Publicar pàgines d'Avís legal, Privacitat i Cookies, enllaçades des del footer, i documentar els tercers i cookies.

## Capabilities

### New Capabilities

- `seguretat-contingut`: tractament segur del contingut de Sanity i dels embeds de tercers.
- `capcaleres-seguretat`: capçaleres HTTP de seguretat, inclosa CSP en fases.
- `legal-privacitat`: pàgines legals, informació de tercers i consentiment per a embeds.

### Modified Capabilities

## Impact

- `src/components/PortableText.astro`, `src/components/SponsorLogo.astro`, `src/pages/pagina/[slug].astro`, `src/pages/recorregut/[slug].astro`, `src/pages/resultats/*.astro`, `src/pages/index.astro`, nous components de façana i `src/components/MapaRecorregut.astro`.
- Nou `src/lib/seguretat.ts` (escapament i validació d'URLs) i ampliació de `src/lib/perfil.ts` amb el parser de traça (lat/lon) reutilitzat pel mapa.
- `public/_headers`.
- `studio/schemas/*` per a contingut legal si es gestiona a Sanity (o pàgines estàtiques).
- `Footer.astro` per als enllaços legals.
- Tests E2E, comprovació de capçaleres i documentació.
