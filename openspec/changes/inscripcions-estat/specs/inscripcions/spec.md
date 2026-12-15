# Spec Delta

## Purpose

Gestiona la informació i l'estat de les inscripcions de cada edició perquè la web mostri sempre l'acció adequada (inscriure's, consultar estat o veure resultats) i enllaci correctament amb el proveïdor.

## ADDED Requirements

### Requirement: Configuració d'inscripcions a l'edició

El document `edicio` de Sanity SHALL permetre configurar la URL d'inscripcions, la data i hora d'inici i la data i hora de fi, i la query de l'edició actual SHALL exposar aquests camps a la web.

#### Scenario: Edició amb inscripcions configurades

- **WHEN** un editor omple la URL i les dates d'inscripcions d'una edició i publica
- **THEN** la web disposa d'aquestes dades després del rebuild sense cap canvi de codi

#### Scenario: Edició sense configuració

- **WHEN** una edició no té dates ni URL d'inscripcions
- **THEN** la web no mostra un estat obert o tancat inventat i fa servir el text o enllaç de reserva

### Requirement: Estat de les inscripcions derivat de les dates

La web SHALL calcular l'estat de les inscripcions a partir de les dates configurades (propera, oberta o tancada) i SHALL mostrar-lo amb el text i les dates corresponents. L'estat SHALL actualitzar-se sense canvis de codi mitjançant publicació o rebuild programat.

#### Scenario: Inscripcions obertes

- **WHEN** la data actual és dins del període d'inscripcions
- **THEN** la pàgina mostra "Inscripcions obertes", el període i un enllaç directe per inscriure's

#### Scenario: Inscripcions tancades

- **WHEN** la data actual és posterior a la data de fi i anterior a la cursa
- **THEN** la pàgina mostra "Inscripcions tancades" i no ofereix un botó d'inscripció actiu

#### Scenario: Canvi de franja horària

- **WHEN** arriba la data d'inici o de fi configurada
- **THEN** un rebuild (programat o per publicació) actualitza l'estat mostrat a la web

### Requirement: CTA de recorregut segons el cicle de la cursa

La fitxa de cada recorregut SHALL mostrar la data de l'edició i un CTA coherent: enllaç a inscripcions si estan obertes, informació d'inscripcions si estan tancades o properes, i enllaç a resultats/imatges quan la cursa ja ha passat. El CTA no SHALL convidar a inscriure's després de la cursa.

#### Scenario: Cursa passada

- **WHEN** un usuari visita la fitxa d'un recorregut després de la data de la cursa
- **THEN** veu la data de l'edició i accions cap a resultats i imatges, no "Inscriu-t'hi"

#### Scenario: Inscripcions obertes

- **WHEN** les inscripcions estan obertes
- **THEN** el CTA principal enllaça a la pàgina o URL d'inscripcions

### Requirement: Pàgina d'inscripcions amb enllaç directe

La pàgina d'inscripcions SHALL mostrar sempre un enllaç directe al proveïdor (CronoCheck) obert en una pestanya nova, a més de l'estat i les dates. L'iframe del proveïdor SHALL carregar-se només després d'una acció explícita de l'usuari.

#### Scenario: Iframe no carregat inicialment

- **WHEN** un usuari entra a la pàgina d'inscripcions
- **THEN** veu l'estat, la informació i l'enllaç directe, i l'iframe no es carrega fins que prem el botó per mostrar-lo

#### Scenario: URL antiga d'inscripcions

- **WHEN** un usuari obre `/pagina/inscripcions/` o un enllaç antic equivalent
- **THEN** arriba a la pàgina d'inscripcions nova sense error

### Requirement: Coherència de preus

Els preus de cada distància mostrats a la web SHALL coincidir amb els vigents al proveïdor d'inscripcions en el moment de publicar, o SHALL indicar clarament que són un preu de referència. Les discrepàncies s'han de resoldre editant Sanity abans de publicar.

#### Scenario: Preu mostrat i preu del proveïdor

- **WHEN** un editor revisa el preu d'una distància a la web i al proveïdor
- **THEN** tots dos coincideixen o la web indica explícitament la naturalesa de referència del preu
