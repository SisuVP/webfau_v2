# legal-privacitat Specification

## Purpose

Facilita el compliment normatiu bàsic de protecció de dades i cookies posant a disposició dels usuaris les pàgines legals, la informació dels serveis de tercers i un consentiment explícit abans de carregar embeds que puguin instal·lar cookies.

## Requirements

### Requirement: Pàgines legals accessibles

La web SHALL publicar les pàgines d'Avís legal, Política de privacitat i Política de cookies amb URL pròpia i enllaçades de forma visible des del footer de totes les pàgines.

#### Scenario: Accés des del footer

- **WHEN** un usuari cerca informació legal des de qualsevol pàgina
- **THEN** el footer enllaça a les tres pàgines legals i cada enllaç obre una pàgina existent

### Requirement: Informació de tercers i cookies

La política de privacitat i la de cookies SHALL identificar els serveis de tercers utilitzats (Wikiloc, Google Maps, Sportmaniacs, CronoCheck, Cloudflare i xarxes socials enllaçades), la finalitat, la base jurídica i com exercir els drets. La web SHALL evitar carregar recursos de tercers no essencials abans del consentiment o de l'acció de l'usuari.

#### Scenario: Càrrega de contingut de tercers

- **WHEN** un usuari visita una pàgina amb un mapa o resultats incrustats sense haver interactuat amb l'embed
- **THEN** no es carrega cap recurs de tercers fins que prem el botó de la façana o obre l'enllaç extern

#### Scenario: Consulta de cookies

- **WHEN** un usuari obre la política de cookies
- **THEN** hi troba els serveis de tercers, si instal·len cookies o emmagatzematge local, i com gestionar-les al navegador

### Requirement: Analítica respectuosa i consentiment

Qualsevol analítica o mesura que no sigui estrictament necessària SHALL ser respectuosa amb la privacitat (sense cookies o amb consentiment previ). Els formularis o comunicacions que recullin dades personals SHALL informar de la finalitat i de la política de privacitat.

#### Scenario: Beacon de Cloudflare desactivat o actiu

- **WHEN** la web inclou o omet el beacon de Cloudflare Analytics
- **THEN** la política de privacitat reflecteix la situació real i no es carrega cap script no essencial sense consentiment quan correspongui
