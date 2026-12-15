# Spec Delta

## Purpose

Defineix el domini canònic, la política d'URLs i el pla de redireccions del WordPress antic cap a la web nova, de manera que navegació interna, cercadors i enllaços antics arribin al destí correcte amb el mínim de salts possible.

## ADDED Requirements

### Requirement: Domini canònic .cat

La web SHALL tenir `https://cursadelfau.cat/` com a domini canònic. `https://www.cursadelfau.cat` SHALL redirigir amb `301` cap a `https://cursadelfau.cat/`, conservant camí i query string. Canonical, Open Graph, JSON-LD, sitemap i `robots.txt` SHALL apuntar a `.cat`.

#### Scenario: Accés amb www.cat

- **WHEN** un usuari obre `https://www.cursadelfau.cat/resultats/2025/`
- **THEN** acaba a `https://cursadelfau.cat/resultats/2025/` amb un `301`

#### Scenario: Metadades generades al build

- **WHEN** es genera el build
- **THEN** canonical, `og:url`, sitemap i el sitemap de `robots.txt` usen `https://cursadelfau.cat/`

#### Scenario: Redirecció antiga de .cat eliminada

- **WHEN** un usuari obre `http://cursadelfau.cat/` o `http://www.cursadelfau.cat/`
- **THEN** no existeix cap redirecció cap a `cursadelfau.org` ni cap bucle; s'arriba a la web nova a `.cat`

### Requirement: Política de barra final coherent

Totes les URLs públiques de la web SHALL usar la mateixa política de barra final (barra final a totes les rutes de pàgina), i SHALL ser coherents els enllaços interns, el canonical, l'Open Graph, el JSON-LD, el sitemap i les destinacions dels redirects.

#### Scenario: Navegació interna sense redireccions innecessàries

- **WHEN** un usuari fa clic en qualsevol enllaç intern de navegació, targeta o botó
- **THEN** la URL resultant ja és la canònica i el servidor respon directament amb el contingut, sense un `308` intermedi

### Requirement: Redirects del WordPress antic (.org → .cat)

Les peticions a `cursadelfau.org` i `www.cursadelfau.org` SHALL redirigir amb `301` cap a la URL equivalent de `https://cursadelfau.cat/` en un sol salt, incloent els camins antics de WordPress (`/index.php/...`). Cada destinació SHALL existir a la web nova. El domini `.org` SHALL romandre actiu com a redirecció permanent un mínim de 12 mesos, fins i tot quan el WordPress antic s'hagi eliminat.

#### Scenario: URL antiga de WordPress al .org

- **WHEN** un visitant o cercador obre `https://www.cursadelfau.org/index.php/reglament-2020/`
- **THEN** rep un `301` directe cap a `https://cursadelfau.cat/reglament/` en un sol salt

#### Scenario: Pàgina antiga pendent de decisió de producte

- **WHEN** un visitant obre una URL antiga el destí definitiu de la qual encara no existeix
- **THEN** rep un `302` o `301` segons la decisió documentada cap a la pàgina existent més propera, sense apuntar a un 404

#### Scenario: Destinació inexistent

- **WHEN** s'afegeix o modifica un redirect
- **THEN** una comprovació del build/test falla si la destinació final no correspon a cap pàgina o fitxer generat

### Requirement: Entorn de test no indexable

Durant el politge l'entorn de test és `test.cursadelfau.org`; després del cutover passa a ser `test.cursadelfau.cat` (mantenint el vell amb `noindex` fins que el nou estigui verificat). Les respostes de l'entorn de test SHALL incloure `X-Robots-Tag: noindex, nofollow`, i el seu `robots.txt` SHALL permetre el rastreig perquè els cercadors vegin la directiva.

#### Scenario: Cercador accedeix a la web de test

- **WHEN** un cercador sol·licita qualsevol pàgina de l'entorn de test
- **THEN** la resposta inclou `X-Robots-Tag: noindex, nofollow` i el robot no indexa la pàgina

#### Scenario: Robots.txt de test

- **WHEN** un cercador llegeix el `robots.txt` de test
- **THEN** el fitxer no bloqueja el rastreig de les pàgines de test
