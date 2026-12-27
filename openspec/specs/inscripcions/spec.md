# inscripcions Specification

## Purpose

Gestiona la informació i l'estat de les inscripcions de cada edició, gestionades externament (CronoCheck), perquè la web mostri sempre l'acció adequada (inscriure's, consultar estat o veure resultats) i enllaci correctament amb el proveïdor sense carregar el formulari quan no està obert.

## Requirements

### Requirement: Configuració d'inscripcions a l'edició

El document `edicio` de Sanity SHALL permetre configurar la URL d'inscripcions, la data i hora d'inici i la data i hora de fi (i opcionalment una URL d'iframe), i la query de l'edició actual SHALL exposar aquests camps a la web.

#### Scenario: Edició amb inscripcions configurades

- **WHEN** un editor omple la URL i les dates d'inscripcions d'una edició i publica
- **THEN** la web disposa d'aquestes dades després del rebuild sense cap canvi de codi

#### Scenario: Edició sense configuració

- **WHEN** una edició no té dates ni URL d'inscripcions
- **THEN** la web mostra l'estat `desconegut` amb un text informatiu i un enllaç de contacte, no inventa un estat obert o tancat i no carrega cap formulari

#### Scenario: Data d'inici futura encara sense URL

- **WHEN** una edició té una data d'inici d'inscripcions futura però encara no té URL del proveïdor
- **THEN** la web mostra l'estat `propera` amb la data d'obertura, sense enllaç d'inscripció ni formulari

#### Scenario: Data d'inici passada sense URL

- **WHEN** la data d'inici ja ha passat i l'edició no té URL ni formulari
- **THEN** la web mostra l'estat `desconegut`, no dona les inscripcions per obertes i no carrega cap formulari

### Requirement: Estat de les inscripcions derivat de les dates

La web SHALL calcular l'estat de les inscripcions a partir de les dates configurades i de la data de la cursa amb els estats `cursa-passada`, `propera`, `oberta`, `tancada` o `desconegut`, i SHALL mostrar-lo amb el text i les dates corresponents. L'estat SHALL actualitzar-se sense canvis de codi mitjançant publicació o rebuild programat.

#### Scenario: Inscripcions obertes

- **WHEN** la data actual és dins del període d'inscripcions
- **THEN** la pàgina mostra «Inscripcions obertes», el període, un enllaç directe per inscriure's i el formulari del proveïdor carregat directament

#### Scenario: Inscripcions tancades

- **WHEN** la data actual és posterior a la data de fi i anterior a la cursa
- **THEN** la pàgina mostra «Inscripcions tancades», no ofereix cap botó d'inscripció actiu i no carrega cap iframe

#### Scenario: Cursa passada

- **WHEN** la data de la cursa ja ha passat
- **THEN** la pàgina mostra «Cursa celebrada» amb enllaços a resultats i imatges, i no carrega cap iframe d'inscripcions

#### Scenario: Canvi de franja horària

- **WHEN** arriba la data d'inici o de fi configurada
- **THEN** un rebuild (programat o per publicació) actualitza l'estat mostrat a la web; les proves del càlcul tenen en compte la zona horària d'Europa/Madrid

### Requirement: CTA de recorregut i home segons el cicle de la cursa

La fitxa de cada recorregut SHALL mostrar la data de l'edició i un CTA coherent: enllaç a inscripcions si estan obertes, informació d'inscripcions si estan tancades, properes o desconegudes, i enllaç a resultats/imatges quan la cursa ja ha passat. El CTA principal de la home SHALL seguir el mateix criteri. El CTA no SHALL convidar a inscriure's després de la cursa.

#### Scenario: Cursa passada

- **WHEN** un usuari visita la fitxa d'un recorregut o la home després de la data de la cursa
- **THEN** veu la data de l'edició i accions cap a resultats i imatges, no «Inscriu-t'hi»

#### Scenario: Inscripcions obertes

- **WHEN** les inscripcions estan obertes
- **THEN** el CTA principal enllaça a `/inscripcions/`

#### Scenario: Inscripcions no obertes

- **WHEN** les inscripcions són properes, tancades o desconegudes
- **THEN** el CTA mostra «Informació d'inscripcions» i enllaça a `/inscripcions/`, sense convidar a inscriure's

### Requirement: Pàgina d'inscripcions amb enllaç directe

La pàgina `/inscripcions/` SHALL mostrar l'estat, les dates i els preus de referència, i un enllaç directe al proveïdor (CronoCheck) obert en una pestanya nova sempre que hi hagi URL configurada i la cursa no hagi passat. Quan l'estat és `oberta`, l'iframe del proveïdor SHALL carregar-se directament; en qualsevol altre estat no SHALL existir cap iframe al DOM.

#### Scenario: Inscripcions obertes amb formulari

- **WHEN** un usuari entra a `/inscripcions/` amb les inscripcions obertes
- **THEN** veu l'estat, el període, l'enllaç directe i el formulari de CronoCheck incrustat directament, sense cap botó previ de càrrega

#### Scenario: Inscripcions tancades o encara no obertes

- **WHEN** un usuari entra a `/inscripcions/` amb les inscripcions tancades, encara no obertes o desconegudes
- **THEN** veu l'estat i el missatge corresponents, i el DOM no conté cap iframe de CronoCheck

#### Scenario: URL antiga d'inscripcions

- **WHEN** un usuari obre `/pagina/inscripcions/` o un enllaç antic equivalent
- **THEN** un redirect 301 el porta a `/inscripcions/` sense error

### Requirement: Coherència de preus

Els preus de cada distància mostrats a la web SHALL coincidir amb els vigents al proveïdor d'inscripcions en el moment de publicar, o SHALL indicar clarament que són un preu de referència. Les discrepàncies s'han de resoldre editant Sanity abans de publicar.

#### Scenario: Preu mostrat i preu del proveïdor

- **WHEN** un editor revisa el preu d'una distància a la web i al proveïdor
- **THEN** tots dos coincideixen o la web indica explícitament la naturalesa de referència del preu
