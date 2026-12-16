# Tasks

## 1. Rutes i dades per edició

- [x] 1.1 Extreure la càrrega i normalització de dades de resultats a funcions reutilitzables (a `src/lib/`) i verificar amb `npm run check` que els tipus són correctes
- [x] 1.2 Crear `src/pages/resultats/index.astro` amb l'índex d'edicions enllaçant a cada pàgina i verificar que el build genera `dist/resultats/index.html`
- [x] 1.3 Crear `src/pages/resultats/[any].astro` amb `getStaticPaths` des de `edicionsResultats` i verificar que el build genera una pàgina per edició amb resultats
- [x] 1.4 Eliminar l'antiga `src/pages/resultats.astro` quan les rutes noves funcionin i verificar que no queden rutes duplicades

## 2. Render sota demanda i pes

- [x] 2.1 Serialitzar les classificacions de l'edició en un format compacte (JSON) i renderitzar al DOM inicial només la vista activa o mínima necessària
- [x] 2.2 Implementar el canvi de categoria en client a partir de les dades incrustades mantenint columnes de posició general/gènere, cerca i paginació de 25 files
- [x] 2.3 Afegir comprovació de mides al build o test que falli si `/resultats/` supera 150 KB o una pàgina d'edició supera 600 KB d'HTML, i verificar-la amb el build real
- [x] 2.4 Verificar que una edició amb només enllaços o iframe es renderitza sense errors ni taules buides

## 3. Accessibilitat i URL compartible

- [x] 3.1 Implementar el patró accessible de tabs (`aria-controls`, `id`, `aria-selected`, `tabindex` rotatiu, fletxes/Inici/Fi) i verificar-ho amb teclat
- [x] 3.2 Afegir `aria-live="polite"` a l'estat de paginació i revisar etiquetes de cerca i botons amb un test accessible
- [x] 3.3 Llegir i actualitzar edició/distància/pestanya a l'URL i verificar que obrir un enllaç directe selecciona l'estat correcte
- [x] 3.4 Mantenir compatibilitat amb `#edicio-YYYY` i actualitzar els redirects antics cap a `/resultats/[any]/` a `public/_redirects` i `docs/redirects-migracio.txt`
  - `docs/redirects-migracio.txt` actualitzat (destins per any i barres finals). `public/_redirects` no es crea aquí: l'activa el change `migracio-domini-redirects` perquè inclou la resta de redirects de la web antiga.

## 4. Tests i documentació

- [x] 4.1 Actualitzar `e2e/resultats.spec.ts` per a les noves rutes i afegir casos de teclat, enllaç directe i fallback; verificar que `npm run test:e2e` passa
- [x] 4.2 Executar `npm run check` i `npm run build` i comprovar les mides reals del HTML resultant
- [x] 4.3 Actualitzar `docs/ARQUITECTURA.md`, `docs/MODEL-CONTINGUT.md` i `docs/OPERACIONS.md` amb les noves rutes i el funcionament de resultats
