# Design

## Context

Vegeu `proposal.md` per a la motivació i `specs/palmares/spec.md` per als requisits. Estat actual rellevant:

- `/pagina/palmares/` es genera des del document `pagina` amb `slug == "palmares"` de Sanity (PortableText amb només guanyadors per any). Els enllaços de `/resultats/index.astro` i `/resultats/[any].astro` hi apunten.
- El footer (`src/components/Footer.astro`) té el bloc «La cursa» amb els enllaços fixos de resultats, imatges, programa, reglament, etc. El Palmarès no hi és.
- `src/pages/pagina/[slug].astro` exclou `inscripcions` de `getStaticPaths()` perquè té pàgina pròpia i redirect a `public/_redirects`.
- Els PDF de `docs/` són la font definitiva dels continguts de 2008–2026; no hi ha cap fitxer de dades estructurades de podis al repositori.
- El projecte és Astro estàtic amb Tailwind v4, sense dependències de client per a aquest tipus de contingut; els tests són Playwright i les comprovacions de build són scripts de Node.

## Goals / Non-Goals

**Goals:**

- Tenir una única font de dades estructurada per a tots els podis 2008–2026, fidel literalment als PDF.
- Generar `/palmares/` i `/ranking/` en HTML estàtic, accessibles i sense JavaScript.
- Calcular el rànquing a partir de les mateixes dades del palmarès i validar que coincideix amb el top 20 dels PDF.
- Mantenir compatibilitat amb `/pagina/palmares/` i actualitzar la navegació interna.
- Deixar un camí clar per afegir edicions futures sense tocar Sanity.

**Non-Goals:**

- Publicar, enllaçar o generar els PDF des del web.
- Corregir noms, accents o noms de distància respecte dels PDF.
- Canviar el model de Sanity, el Studio o les dades de `pagina/palmares` existents.
- Automatitzar completament l'alta d'una edició futura sense revisió humana.
- Redissenyar el header o la navegació general del lloc.
- Mostrar rànquings per categories d'edat o per distància.

## Decisions

### Dades: fitxer JSON versionat al repositori

Es crea `src/data/palmares.json` com a font única de podis i `src/lib/palmares.ts` amb tipus, validació i càlcul del rànquing. Alternativa descartada: crear un tipus nou a Sanity; implicaria schema, importació massiva, desplegar l'Studio i escriure al dataset de producció, i no aporta res per a unes dades històriques tancades.

Estructura proposada:

```json
{
  "corredors": { "miquel-cruz": "Miquel Cruz" },
  "edicions": [
    {
      "any": 2020,
      "roma": "XIII",
      "proves": [
        {
          "id": "2020-virtual",
          "etiqueta": "Podi publicat",
          "tipus": "virtual",
          "nota": null,
          "comptaRanking": true,
          "podis": {
            "M": [
              { "pos": 1, "corredorId": "xavier-llorente", "nom": "Xavier Llorente", "temps": null }
            ],
            "F": []
          }
        }
      ]
    }
  ]
}
```

- `nom` de cada podi és el text literal del PDF de palmarès (per exemple, `Alba Segura` el 2015 i `Alba Segura Golferichs` el 2013).
- `corredors` és el mapa intern `id → nom visible al rànquing` (el nom del PDF de rànquing). Serveix per agrupar variants sense corregir el text mostrat al palmarès. Els `id` són slugs estables generats en transcriure; no es mostren mai.
- `tipus` pot ser `oficial`, `virtual`, `provisional` o `sense-dades`. Els blocs virtuals i provisionals porten `etiqueta` pròpia (`Podi publicat`, `Volta a l'Arnera`) i `nota` opcional (`Classificació provisional`).
- `comptaRanking` és explícit: `true` per a oficials i virtuals; `false` per a la Volta a l'Arnera provisional i les distàncies sense dades de 2017.
- Un podi pot tenir `temps: null` (es mostra `—`) i pot ser `pendent: true` sense `corredorId`/`nom` (es mostra `Pendent` amb `—`).

### Transcripció literal dels PDF

Es transcriuran totes les edicions 2008–2026 directament dels PDF de `docs/`, respectant noms, accents, majúscules, noms de distància i formats de temps. No es farà cap correcció ortogràfica ni unificació de variants visibles. Les excepcions es modelen tal com apareixen:

- 2017: proves `14 km` i `8 km` de tipus `sense-dades`, sense podis.
- 2020: prova virtual amb només noms i sense temps (tipus `virtual`, `comptaRanking: true`) i prova `Volta a l'Arnera` provisional amb només el 1r lloc i la resta `pendent` (tipus `provisional`, `comptaRanking: false`).
- 2021: posicions amb `temps: null`.
- Tota la resta de temporades i distàncies tal com figuren als PDF.

### Rànquing calculat, no transcrit

`src/lib/palmares.ts` calcula el rànquing per gènere:

1. Agrupa tots els podis amb `comptaRanking: true` per `corredorId`.
2. Exclou les proves `comptaRanking: false` (Volta a l'Arnera provisional i 2017 sense dades).
3. Ordena per total de podis descendent, primers llocs descendents, segons llocs descendents i `nom` del corredor segons col·lació catalana.
4. Retalla a 20 files per gènere.
5. Genera el detall en ordre cronològic ascendent: `any · distància · posició` (masculí `1r/2n/3r`, femení `1a/2a/3a`); si la prova és virtual, `any*` sense distància (`2020* · 2n`).

Això evita mantenir dos fitxers que es puguin desincronitzar i permet respondre amb seguretat al recompte de podis. Alternativa descartada: transcriure també el rànquing com a dades independents; duplicaria la font de veritat i podria divergir del palmarès.

### Validació al build

- `validaPalmares()` comprova: anys únics i coherents, edicions ordenables, `corredorId` existent a `corredors`, posicions 1–3 sense duplicats per prova i gènere, `temps` amb format `HH:MM:SS` o `null`, `comptaRanking` coherent amb el tipus i absència de podis en proves `sense-dades`.
- Es desa una referència `src/data/ranking-referencia.json` transcrita del PDF de rànquing amb el top 20 M/F (nom, total i detall) i el camp `finsA: 2026`. `validaPalmares()` calcula el rànquing amb les edicions fins a `finsA` i falla el build amb un missatge concret si no coincideix amb la referència. Així les edicions futures es poden afegir sense invalidar la comprovació històrica; si es vol validar un rànquing nou, s'actualitza la referència i `finsA`.
- La validació s'executa en carregar les dades a `/palmares/` i `/ranking/`; com que són pàgines estàtiques, un error atura `npm run build`. No s'afegeix cap dependència.

### Pàgines i rutes

- `/palmares/` → `src/pages/palmares.astro`. Contingut: títol, text introductori breu, índex d'anys amb enllaços `#any-AAAA`, i seccions per edició de més recent a més antiga amb `h2` (`2026 · XIX edició`). Cada prova és una taula semàntica amb `caption` (etiqueta de distància o bloc especial), capçaleres `1r lloc`, `2n lloc`, `3r lloc` i files `Masculí`/`Femení` amb nom i temps (o `—`). Les proves virtuals i provisionals mantenen el seu aspecte especial amb `nota` visible. Els blocs `sense-dades` mostren l'etiqueta i `—`.
- `/ranking/` → `src/pages/ranking.astro`. Contingut: títol, dues seccions (`Podis masculins`, `Podis femenins`) amb taules de columnes `Lloc`, `Corredor`, `Podis`, `Any · distància · posició`, i les notes del PDF (asterisc 2020 i criteri de desempat/exclusions). El detall de cada podi es mostra visible, no desplegable, com al PDF.
- Estil coherent amb la resta de pàgines: `Layout`, `Header`, `Footer`, `<main id="contingut" tabindex="-1">`, fons `bg-stone-100`, targetes blanques, tipografia `font-display` per a títols i taules amb vores/ratlles suaus. Les taules amples (rànquing) aniran dins d'un contenidor `overflow-x-auto` perquè la pàgina no desbordi en mòbil; les taules de palmarès han de poder fer wrap de noms i temps sense scroll horitzontal sempre que sigui possible.
- Les dues pàgines s'enllacen entre si i enllacen a `/resultats/` i a l'inici. `/resultats/` i les fitxes d'edició actualitzen l'enllaç a `/palmares/` i afegeixen `/ranking/`. El footer afegeix `Palmarès` i `Rànquing` al bloc «La cursa».

### Compatibilitat i Sanity

- `src/pages/pagina/[slug].astro` filtra `palmares` a `getStaticPaths()` igual que `inscripcions` i elimina l'entrada `palmares` del mapa de descripcions.
- `public/_redirects` afegeix `/pagina/palmares/ /palmares/ 301` i `/pagina/palmares /palmares/ 301`.
- No es modifica ni s'esborra el document `pagina/palmares` de Sanity; simplement deixa de generar ruta. Els enllaços externs antics arriben al nou URL via 301.
- No es copien els PDF a `public/` ni s'ofereix descàrrega.

### Script d'ajuda per a edicions futures

`scripts/palmares-edicio.mjs` (nom orientatiu) demana un any i llegeix les classificacions de Sanity/snapshots/API amb la mateixa cascada que els resultats, n'extreu els primers 3 absoluts M/F per distància i imprimeix un esborrany d'entrada JSON per enganxar a `src/data/palmares.json`. Per defecte només escriu per stdout; no escriu a Sanity ni modifica el fitxer de dades. Els noms i distàncies sortiran tal com els retorni la font i caldrà revisar-los i assignar `corredorId`/alias manualment abans de validar. Alternativa descartada: generar automàticament l'entrada definitiva; les variants de nom i les excepcions requereixen criteri humà i el PDF continua sent la referència.

## Risks / Trade-offs

- [Errors de transcripció manual dels PDF] → validació d'integritat + referència del top 20 rànquing + proves E2E amb edicions i excepcions representatives; revisar el diff del JSON abans de tancar.
- [Variants de nom fan fallar el recompte] → mapa explícit `corredors`/`corredorId` i validació contra la referència del PDF; els noms mostrats al palmarès no es toquen.
- [Noms diferents entre palmarès i rànquing poden semblar una errada] → és el comportament acordat («no corregir»); documentar-ho a `docs/MODEL-CONTINGUT.md` i mantenir el text literal.
- [Enllaços antics a `/pagina/palmares/`] → redirect 301 a `public/_redirects` i comprovació que la ruta antiga no es genera.
- [Taules amples poc llegibles a mòbil] → contenidor amb scroll horitzontal propi, proves a 320/390 px i taules de palmarès amb wrap.
- [El document de Sanity queda orfe] → no s'esborra; es documenta que la pàgina és llegat i que la font és el JSON del repo.
- [L'alta d'edició futura depèn de revisió manual] → el script només proposa; `validaPalmares()` impedeix publicar dades incoherents.

## Migration Plan

1. Afegir `src/data/palmares.json`, `src/data/ranking-referencia.json` i `src/lib/palmares.ts` amb validació i càlcul; comprovar que la referència coincideix.
2. Crear `/palmares/` i `/ranking/` i verificar el build i el contingut.
3. Actualitzar enllaços de resultats i footer, excloure `palmares` de `pagina/[slug]` i afegir el redirect 301.
4. Afegir script d'ajuda, proves E2E i documentació; executar `npm run check`, `npm run build` i `npm run test:e2e`.
5. Verificar manualment `/palmares/`, `/ranking/`, `/resultats/` i el redirect a preview/test abans de proposar el desplegament.

Rollback: revertir el commit; el document de Sanity no s'ha tocat i, en treure el filtre de `pagina/[slug]` i el redirect, `/pagina/palmares/` torna a generar-se.

## Open Questions

Cap. Les decisions de rutes, abast del rànquing, fidelitat literal i absència de descàrrega dels PDF estan tancades amb l'usuari.
