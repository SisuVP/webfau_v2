# resultats Specification

## Purpose

Permet consultar les classificacions de la Cursa del Fau per edició, distància i categoria amb pàgines lleugeres, accessibles i amb URLs estables i compartibles.

## Requirements

### Requirement: Pàgina pròpia per edició

Cada edició amb resultats SHALL tenir una URL estable `/resultats/[any]/` amb barra final. `/resultats/` SHALL actuar com a índex d'edicions i no SHALL incloure les taules completes de totes les edicions.

#### Scenario: Consulta d'una edició concreta

- **WHEN** un usuari visita `/resultats/2025/`
- **THEN** veu les distàncies i taules d'aquesta edició i pot navegar a la resta d'edicions des de l'índex o un selector

#### Scenario: Índex de resultats

- **WHEN** un usuari visita `/resultats/`
- **THEN** veu la llista d'edicions amb enllaços a les seves pàgines i no es descarreguen al DOM les taules de totes les edicions

### Requirement: Pes acotat i càrrega sota demanda

El HTML inicial de cada pàgina d'edició SHALL ser inferior a 600 KB i el de l'índex inferior a 150 KB. Les dades de categories o distàncies no seleccionades SHALL carregar-se sota demanda o mantenir-se fora del DOM inicial, sense duplicar taules ocultes.

#### Scenario: Mesura del build

- **WHEN** s'executa `npm run build`
- **THEN** la comprovació de mides confirma els límits per a `/resultats/` i les pàgines d'edició generades

#### Scenario: Canvi de categoria

- **WHEN** l'usuari selecciona la pestanya femenina o masculina
- **THEN** la taula corresponent es mostra amb les mateixes dades que la general, sense recarregar la pàgina

### Requirement: Funcionalitat de consulta preservada

La pàgina SHALL mantenir el menú de distàncies, la cerca insensible a accents, la paginació de 25 files per pàgina, les columnes de posició general i gènere, i el comportament de fallback entre snapshot JSON, API Sportmaniacs, iframe i enllaços externs.

#### Scenario: Cerca i paginació

- **WHEN** l'usuari obre una distància, cerca un cognom sense accents i canvia de pàgina
- **THEN** els resultats filtrats i la paginació es comporten com abans de la separació per edició

#### Scenario: Edició sense dades de taula

- **WHEN** una edició només té enllaços externs o iframe de resultats
- **THEN** la pàgina mostra aquests recursos sense errors ni taules buides

### Requirement: Accessibilitat de pestanyes i paginació

Les pestanyes de categoria SHALL implementar el patró de tabs accessible: `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `id` al panell, `tabindex` rotatiu i navegació amb fletxes, Inici i Fi. L'estat de la paginació SHALL anunciar-se amb `aria-live="polite"`.

#### Scenario: Navegació amb teclat

- **WHEN** l'usuari enfoca una pestanya i prem les fletxes esquerra/dreta
- **THEN** el focus i la pestanya seleccionada es mouen d'acord amb el patró de tabs i el panell corresponent queda visible

#### Scenario: Canvi de pàgina anunciat

- **WHEN** l'usuari canvia de pàgina de resultats
- **THEN** el text "Pàgina X de Y" s'anuncia de forma educada a les tecnologies d'assistència

### Requirement: URLs compartibles i compatibilitat

L'URL SHALL permetre obrir directament una edició, una distància i una pestanya concreta. Els enllaços llegats a `/resultats#edicio-YYYY` SHALL resoldre's cap a la pàgina o l'ancora equivalent de l'edició.

#### Scenario: Enllaç antic amb anchor d'edició

- **WHEN** un usuari obre `/resultats/#edicio-2025` o un redirect antic cap a aquesta forma
- **THEN** acaba a la pàgina de resultats de 2025 o a l'ancora equivalent sense error

#### Scenario: Enllaç directe a una pestanya

- **WHEN** s'obre una URL que inclou l'edició, la distància i la categoria
- **THEN** la pàgina selecciona la distància i la pestanya indicades
