# palmares Specification

## Purpose

Permet consultar el palmarès històric de podis de la Cursa del Fau i el rànquing de podis transcrit directament dels PDF de referència, amb pàgines estàtiques, accessibles i enllaçables.

## Requirements

### Requirement: Pàgina de palmarès

Hi SHALL haver una pàgina estàtica `/palmares/` amb barra final que mostri totes les edicions (2008–2026 i les futures) amb el número d'edició, les distàncies i les tres primeres posicions absolutes masculines i femenines, amb els temps quan n'hi hagi. La pàgina SHALL incloure un índex d'anys amb enllaços a cada edició.

#### Scenario: Consulta d'una edició

- **WHEN** l'usuari visita `/palmares/`
- **THEN** veu l'índex d'anys i les taules de podis de cada edició, i pot saltar a una edició concreta des de l'índex

#### Scenario: Edició amb dades especials

- **WHEN** l'usuari consulta les edicions 2017, 2020 o 2021
- **THEN** es mostren les excepcions tal com figuren als PDF: 2017 amb 8 i 14 km sense podis, 2020 amb el podi virtual i la classificació provisional de la Volta a l'Arnera, i 2021 amb els temps pendents sense inventar cap dada

### Requirement: Fidelitat a la font

Els noms dels corredors, accents, noms de distància, temps i notes SHALL mostrar-se literalment tal com figuren als PDF de `docs/`, sense correccions ni unificacions visibles. Els temps absents SHALL mostrar-se amb un guió i les posicions pendents de la classificació provisional amb «Pendent».

#### Scenario: Noms i distàncies literals

- **WHEN** una entrada del PDF fa servir un nom curt o una forma concreta de distància
- **THEN** la pàgina mostra exactament aquest text, sense substituir-lo per una altra variant ni corregir-ne l'ortografia

#### Scenario: Temps absent

- **WHEN** una posició del palmarès no té temps publicat
- **THEN** la pàgina mostra un guió a la casella del temps i no inventa cap valor

### Requirement: Pàgina de rànquing de podis

Hi SHALL haver una pàgina estàtica `/ranking/` amb barra final que mostri el top 20 masculí i el top 20 femení per nombre de podis. Cada fila SHALL incloure la posició del rànquing, el corredor, el total de podis i el detall `any · distància · posició` de cada podi. Els podis de l'edició virtual de 2020 SHALL marcar-se amb `*` i sense distància assignada.

#### Scenario: Consulta del rànquing

- **WHEN** l'usuari visita `/ranking/`
- **THEN** veu les taules masculina i femenina amb 20 files cadascuna, el recompte de podis i el detall de cada podi, en el mateix ordre que els PDF

#### Scenario: Podi de l'edició virtual

- **WHEN** el detall d'un corredor inclou un podi de 2020
- **THEN** el detall mostra `2020*` sense distància i la pàgina inclou la nota que explica l'asterisc

### Requirement: Rànquing literal del PDF

El rànquing SHALL mostrar-se directament a partir de les dades transcrites del PDF de rànquing (`src/data/ranking.json`), sense recalcular-lo al build a partir del palmarès. El recompte, l'ordre, el desempat, el marcatge `2020*` i les exclusions del PDF SHALL ser els que figuren al fitxer transcrit.

#### Scenario: Coincidència amb el PDF

- **WHEN** es comparen les files de `/ranking/` amb el PDF de rànquing
- **THEN** coincideixen en posicions, noms, totals i detall de cada podi, incloses les notes d'exclusió i el marcatge `2020*`

#### Scenario: Sense càlcul automàtic

- **WHEN** s'afegeix una edició nova només a `palmares.json`
- **THEN** el rànquing no es recalcula sol; continua mostrant exactament el contingut de `ranking.json` fins que s'actualitzi aquest fitxer

### Requirement: Validació de dades i build

El build SHALL fallar amb un missatge clar si les dades estructurades de palmarès o rànquing són incoherents o incompletes. Les pàgines `/palmares/` i `/ranking/` SHALL generar-se estàticament sense dependre de cap servei extern en temps de visita.

#### Scenario: Dades incoherents

- **WHEN** el build detecta una edició, posició, corredor, detall o fitxer de rànquing invàlid
- **THEN** el build falla indicant l'error i no publica una pàgina amb dades trencades

#### Scenario: Build correcte

- **WHEN** les dades són vàlides
- **THEN** el build genera `/palmares/index.html` i `/ranking/index.html` amb tot el contingut renderitzat en HTML

### Requirement: Accessibilitat i funcionament sense JavaScript

Les taules de palmarès i rànquing SHALL ser taules HTML semàntiques amb títol o caption, capçaleres de columna i fila amb `scope`, i SHALL ser consultables amb teclat i lector de pantalla. El contingut SHALL estar disponible sense JavaScript i no SHALL provocar desbordament horitzontal de la pàgina en pantalles estretes.

#### Scenario: Navegació amb lector de pantalla

- **WHEN** un lector de pantalla recorre una taula de podis o del rànquing
- **THEN** anuncia el títol de la taula, les capçaleres de columna i fila i el contingut de cada cel·la de manera comprensible

#### Scenario: Sense JavaScript

- **WHEN** l'usuari obre `/palmares/` o `/ranking/` amb JavaScript desactivat
- **THEN** veu tot el contingut i pot navegar entre edicions, pàgines i enllaços

### Requirement: Enllaços, navegació i compatibilitat d'URL

`/pagina/palmares/` SHALL redirigir amb un 301 a `/palmares/` i no SHALL generar-se com a pàgina lliure de Sanity. Els enllaços existents de resultats, el footer i les dues pàgines noves SHALL apuntar a `/palmares/` i `/ranking/`, i les dues pàgines SHALL enllaçar-se entre si.

#### Scenario: URL antiga

- **WHEN** un usuari o cercador obre `/pagina/palmares/`
- **THEN** acaba a `/palmares/` amb una redirecció permanent

#### Scenario: Accés des de resultats i footer

- **WHEN** l'usuari és a `/resultats/`, `/resultats/[any]/` o al footer
- **THEN** troba enllaços a `/palmares/` i `/ranking/` i no cap referència trencada a `/pagina/palmares/`

### Requirement: Alta d'edicions futures

Afegir una edició nova a `src/data/palmares.json` amb el mateix format SHALL ser suficient perquè aparegui a `/palmares/`. Per actualitzar `/ranking/`, caldrà transcriure el top 20 nou a `src/data/ranking.json`. El script d'ajuda per preparar una edició a partir dels resultats SHALL ser només de consulta i no SHALL escriure a Sanity ni modificar fitxers de dades.

#### Scenario: Nova edició al palmarès

- **WHEN** s'afegeix una edició nova vàlida a `src/data/palmares.json` i es fa el build
- **THEN** la pàgina de palmarès inclou la nova edició, mentre que `/ranking/` continua mostrant el contingut de `ranking.json`

#### Scenario: Actualització manual del rànquing

- **WHEN** s'actualitza el top 20 de `src/data/ranking.json` amb dades literals del PDF nou
- **THEN** `/ranking/` mostra les noves files en el següent build sense cap càlcul addicional

#### Scenario: Script d'ajuda

- **WHEN** s'executa el script per a una edició amb resultats publicats
- **THEN** proposa l'entrada estructurada amb els primers llocs de cada distància sense escriure a Sanity ni sobreescriure cap fitxer
