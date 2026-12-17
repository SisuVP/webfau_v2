# seguretat-contingut Specification

## Purpose

Garanteix que tot el contingut provinent del CMS o de tercers es renderitzi de forma segura, escapant text i atributs, validant URLs i aïllant els iframes mitjançant sandbox i càrrega diferida.

## Requirements

### Requirement: Escapament del contingut de Sanity

Tot text o atribut provinent de Sanity (inclòs `alt`, títols, noms i text Portable Text) SHALL escapar-se abans d'inserir-se a l'HTML. Les URLs d'imatge SHALL generar-se amb el builder d'imatges de Sanity, no per concatenació de cadenes.

#### Scenario: Text amb caràcters HTML al camp alt o títol

- **WHEN** un editor desa a Sanity un text que conté `"`, `<`, `>` o `&`
- **THEN** el HTML resultant els escapa i no s'executa cap script ni es trenca l'atribut

### Requirement: Validació d'URLs externes

Les URLs provinents de Sanity que s'usen en enllaços o iframes SHALL validar-se abans de renderitzar-se: els enllaços externs només admetran `https://` o `http://` (rebutjant `javascript:`, `data:` i altres esquemes) i, per als iframes, només `https://` i dominis inclosos en una llista permesa configurable. Una URL invàlida o d'un domini no permès no SHALL arribar a l'HTML i SHALL deixar un avís al build.

#### Scenario: URL d'iframe amb domini no permès

- **WHEN** un document de Sanity conté `embedUrl` o `mapaEmbedUrl` amb un domini fora de la llista permesa o amb esquema `javascript:`
- **THEN** la pàgina no renderitza l'iframe i el build registra un avís

#### Scenario: URL vàlida de CronoCheck o Sportmaniacs

- **WHEN** la URL és `https://` i pertany a la llista permesa
- **THEN** l'embed es renderitza amb la façana corresponent

### Requirement: Iframes i enllaços externs segurs

Els iframes SHALL incloure `sandbox` amb els permisos mínims necessaris, `referrerpolicy`, `loading="lazy"` i `title`. Els enllaços externs que s'obren en pestanya nova SHALL portar `rel="noopener noreferrer"`.

#### Scenario: Iframe renderitzat

- **WHEN** una pàgina inclou un iframe permès
- **THEN** l'element té `sandbox`, `referrerpolicy`, `loading="lazy"` i un `title` descriptiu

#### Scenario: Enllaç extern a pestanya nova

- **WHEN** un enllaç de sponsor o xarxa social s'obre en una pestanya nova
- **THEN** inclou `rel="noopener noreferrer"`

### Requirement: Façana click-to-load per a iframes de tercers

L'iframe legacy de Sportmaniacs (resultats) SHALL carregar-se només després d'una acció explícita de l'usuari, mostrant prèviament una façana amb la informació i el botó per carregar-lo. El formulari d'inscripcions de CronoCheck SHALL incrustar-se directament en carregar la pàgina, sense façana ni clic previ, amb `sandbox`, `referrerpolicy`, `loading="lazy"` i `title`.

#### Scenario: Càrrega inicial d'una pàgina amb embed amb façana

- **WHEN** un usuari obre una pàgina amb un embed de Sportmaniacs
- **THEN** el document no conté l'iframe fins que l'usuari prem el botó per mostrar-lo

#### Scenario: Formulari d'inscripcions directe

- **WHEN** un usuari obre `/pagina/inscripcions/`
- **THEN** l'iframe de CronoCheck ja és al DOM amb `sandbox`, `referrerpolicy` i `title`, sense cap botó per carregar-lo

### Requirement: Mapa del recorregut generat del GPX

El mapa de cada recorregut SHALL renderitzar-se amb una llibreria pròpia (Leaflet) a partir del track GPX del document de Sanity, sense incrustar cap iframe de Wikiloc i sense cap petició als dominis de Wikiloc. Les teseles base SHALL provenir d'un servei de mapes obert amb l'atribució visible.

#### Scenario: Fitxa de recorregut amb GPX

- **WHEN** un usuari obre `/recorregut/cursa-del-fau-24-km/`
- **THEN** el mapa es dibuixa amb el track del GPX i el document no conté cap iframe ni cap petició a `wikiloc.com`

#### Scenario: Recorregut sense GPX

- **WHEN** el recorregut no té track GPX o el fitxer no es pot llegir
- **THEN** la pàgina no incrusta cap iframe i ofereix un enllaç al mapa extern i el perfil d'imatge de Sanity

### Requirement: Mapa de localitzacions propi

El mapa de la pàgina de Localitzacions SHALL renderitzar-se amb Leaflet i teseles obertes de l'ICGC a partir dels punts del Google My Maps llegits en build, sense incrustar cap iframe ni fer peticions al navegador del visitant a `google.com`. Si no es poden obtenir els punts, SHALL mostrar-se la façana de l'iframe de Google Maps.

#### Scenario: Localitzacions amb punts del My Maps

- **WHEN** un usuari obre `/pagina/localitzacions/`
- **THEN** el mapa es veu carregat amb els marcadors numerats i la seva llegenda, i el document no conté cap iframe ni fa peticions a Google
