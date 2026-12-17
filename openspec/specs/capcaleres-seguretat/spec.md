# capcaleres-seguretat Specification

## Purpose

Defineix les capçaleres HTTP de seguretat de la web i el desplegament gradual d'una Content Security Policy que redueixi el risc d'execució de codi no autoritzat sense trencar funcionalitats.

## Requirements

### Requirement: Capçaleres de seguretat bàsiques

La web SHALL mantenir HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` i la cache immutable de `/_astro/*`, i SHALL afegir `Permissions-Policy` restringint càmera, micròfon i geolocalització.

#### Scenario: Resposta HTTP de qualsevol pàgina

- **WHEN** es sol·licita una pàgina de producció
- **THEN** la resposta inclou `Permissions-Policy` amb `camera=()`, `microphone=()` i `geolocation=()` a més de les capçaleres existents

#### Scenario: Asset amb hash

- **WHEN** es sol·licita un fitxer de `/_astro/`
- **THEN** la resposta conserva `Cache-Control: public, max-age=31536000, immutable`

### Requirement: CSP en mode Report-Only

Abans d'activar-la, la web SHALL servir una `Content-Security-Policy-Report-Only` amb una política restrictiva que permeti només els orígens necessaris (self, `cdn.sanity.io`, `static.cloudflareinsights.com` i els dominis permesos d'iframes) i SHALL registrar les violacions per revisar-les a l'entorn de test.

#### Scenario: Desplegament inicial de la CSP

- **WHEN** la capçalera Report-Only s'activa a test
- **THEN** la navegació per home, resultats, recorreguts, pàgines i imatges no genera violacions inesperades o cada violació queda documentada i justificada

### Requirement: CSP en mode enforcing

Un cop la política Report-Only estigui neta, la web SHALL servir-la en mode enforcing. Els scripts inline necessaris (JSON-LD, menú, resultats) SHALL permetre's amb hashes o nonces o s'hauran mogut a fitxers externs, mai amb `unsafe-inline` per a `script-src`.

#### Scenario: Activació de la CSP enforcing

- **WHEN** s'activa la CSP en mode enforcing a producció
- **THEN** totes les funcionalitats (menú mòbil, cerca i paginació de resultats, façanes d'iframes, beacon) funcionen sense errors de consola per CSP

#### Scenario: Intent d'script no permès

- **WHEN** s'injecta un script inline no autoritzat
- **THEN** el navegador el bloqueja d'acord amb la política
