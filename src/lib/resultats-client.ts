// Comportament client de la pàgina de resultats: menú de distàncies,
// pestanyes accessibles, cerca, paginació i estat a l'URL.
// La classificació general ja ve renderitzada en HTML; aquí només es
// construeixen sota demanda les categories masculina i femenina.

export type FilaCompacta = [number, string, string, string, string];
type Dades = Record<string, { m?: FilaCompacta[]; f?: FilaCompacta[] }>;
type Categoria = 'general' | 'masculina' | 'femenina';

const PER_PAGINA = 25;
const CATEGORIES: Categoria[] = ['general', 'masculina', 'femenina'];
const MISSATGE_BUIT = 'Cap corredor coincideix amb la cerca.';

/** Cerca insensible a accents: "marti" troba "Martí". */
const normalitza = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function creaTaula(files: FilaCompacta[]): HTMLTableElement {
  const table = document.createElement('table');
  table.className = 'mt-2 w-full text-sm';

  const thead = document.createElement('thead');
  const trCap = document.createElement('tr');
  trCap.className =
    'border-b border-stone-200 text-left text-xs uppercase tracking-wider text-stone-500';
  const caps: [string, string][] = [
    ['Pos.', 'px-4 py-2 font-semibold'],
    ['Dorsal', 'hidden px-2 py-2 font-semibold sm:table-cell'],
    ['Nom', 'px-2 py-2 font-semibold'],
    ['Club', 'hidden px-2 py-2 font-semibold md:table-cell'],
    ['Temps', 'px-4 py-2 text-right font-semibold'],
  ];
  for (const [text, cls] of caps) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.className = cls;
    th.textContent = text;
    trCap.appendChild(th);
  }
  thead.appendChild(trCap);

  const tbody = document.createElement('tbody');
  for (const [pos, dorsal, nom, club, temps] of files) {
    const tr = document.createElement('tr');
    tr.dataset.nom = nom;
    tr.dataset.dorsal = dorsal;
    tr.className = `border-b border-stone-100 ${pos <= 3 ? 'bg-orange-50' : ''}`;

    const tdPos = document.createElement('td');
    tdPos.className = 'px-4 py-2';
    const medalla = document.createElement('span');
    medalla.className = `inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
      pos <= 3 ? 'bg-fau-500 text-night-950' : 'bg-stone-100 text-stone-700'
    }`;
    medalla.textContent = String(pos);
    tdPos.appendChild(medalla);

    const tdDorsal = document.createElement('td');
    tdDorsal.className = 'hidden px-2 py-2 tabular-nums text-stone-500 sm:table-cell';
    tdDorsal.textContent = dorsal;

    const tdNom = document.createElement('td');
    tdNom.className = 'px-2 py-2 font-semibold';
    tdNom.textContent = nom;

    const tdClub = document.createElement('td');
    tdClub.className = 'hidden px-2 py-2 text-stone-600 md:table-cell';
    tdClub.textContent = club || '—';

    const tdTemps = document.createElement('td');
    tdTemps.className = 'px-4 py-2 text-right tabular-nums font-semibold';
    tdTemps.textContent = temps;

    tr.append(tdPos, tdDorsal, tdNom, tdClub, tdTemps);
    tbody.appendChild(tr);
  }

  const trBuida = document.createElement('tr');
  trBuida.dataset.buida = '';
  trBuida.hidden = true;
  const tdBuida = document.createElement('td');
  tdBuida.colSpan = 5;
  tdBuida.className = 'px-4 py-6 text-center text-stone-500';
  tdBuida.textContent = MISSATGE_BUIT;
  trBuida.appendChild(tdBuida);
  tbody.appendChild(trBuida);

  table.append(thead, tbody);
  return table;
}

function actualitzaUrl(dist: string | null, cat: Categoria): void {
  const url = new URL(location.href);
  if (dist) url.searchParams.set('dist', dist);
  else url.searchParams.delete('dist');
  if (cat !== 'general') url.searchParams.set('cat', cat);
  else url.searchParams.delete('cat');
  history.replaceState(null, '', url);
}

function preparaBloc(
  bloc: HTMLElement,
  dades: Dades,
  clauDist: string,
  catInicial: Categoria,
  enTriarDistancia: (clau: string) => void,
): void {
  const tabs = [...bloc.querySelectorAll<HTMLElement>('[role="tab"]')];
  const panels = [...bloc.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
  const cerca = bloc.querySelector<HTMLInputElement>('[data-cerca]');
  const pag = bloc.querySelector<HTMLElement>('[data-pag]');
  const totalPags = bloc.querySelector<HTMLElement>('[data-totalpags]');
  const btnAnt = bloc.querySelector<HTMLButtonElement>('[data-anterior]');
  const btnSeg = bloc.querySelector<HTMLButtonElement>('[data-seguent]');
  const paginador = bloc.querySelector<HTMLElement>('[data-paginador]');

  let tab: Categoria = 'general';
  let q = '';
  let pagina = 1;

  const panelDe = (cat: Categoria) => panels.find((p) => p.dataset.panel === cat);

  /** Construeix la taula d'una categoria la primera vegada que cal. */
  function asseguraTaula(cat: Categoria): void {
    const panel = panelDe(cat);
    if (!panel || panel.dataset.llest === '1') return;
    // La general ja ve renderitzada a l'HTML (SEO i funcionament sense JS).
    if (cat === 'general') {
      panel.dataset.llest = '1';
      return;
    }
    const files = cat === 'masculina' ? dades[clauDist]?.m : dades[clauDist]?.f;
    if (!files || files.length === 0) return;
    panel.appendChild(creaTaula(files));
    panel.dataset.llest = '1';
  }

  function render(): void {
    for (const p of panels) p.hidden = p.dataset.panel !== tab;
    const actiu = panelDe(tab);
    if (!actiu) return;

    const files = [...actiu.querySelectorAll<HTMLElement>('tbody tr[data-nom]')];
    const coincidents = q
      ? files.filter((tr) => normalitza(`${tr.dataset.nom ?? ''} ${tr.dataset.dorsal ?? ''}`).includes(q))
      : files;
    const total = Math.max(1, Math.ceil(coincidents.length / PER_PAGINA));
    pagina = Math.min(Math.max(1, pagina), total);

    for (const tr of files) tr.hidden = true;
    for (const tr of coincidents.slice((pagina - 1) * PER_PAGINA, pagina * PER_PAGINA)) tr.hidden = false;

    const buida = actiu.querySelector<HTMLElement>('[data-buida]');
    if (buida) buida.hidden = coincidents.length > 0;
    if (pag) pag.textContent = String(pagina);
    if (totalPags) totalPags.textContent = String(total);
    if (btnAnt) btnAnt.disabled = pagina <= 1;
    if (btnSeg) btnSeg.disabled = pagina >= total;
    if (paginador) paginador.hidden = files.length === 0;
  }

  function activa(cat: Categoria, enfoca: boolean, escriuUrl = true): void {
    tab = cat;
    pagina = 1;
    asseguraTaula(cat);
    for (const t of tabs) {
      const triada = t.dataset.tab === cat;
      t.setAttribute('aria-selected', triada ? 'true' : 'false');
      t.tabIndex = triada ? 0 : -1;
      if (triada && enfoca) t.focus();
    }
    render();
    if (escriuUrl) actualitzaUrl(clauDist, cat);
  }

  for (const t of tabs) {
    t.addEventListener('click', () => activa((t.dataset.tab ?? 'general') as Categoria, false));
  }

  // Navegació amb fletxes, Inici i Fi dins del tablist.
  const tablist = bloc.querySelector<HTMLElement>('[role="tablist"]');
  tablist?.addEventListener('keydown', (event) => {
    const i = tabs.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    let destí = -1;
    if (event.key === 'ArrowRight') destí = (i + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') destí = (i - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') destí = 0;
    else if (event.key === 'End') destí = tabs.length - 1;
    if (destí < 0) return;
    event.preventDefault();
    const cat = (tabs[destí].dataset.tab ?? 'general') as Categoria;
    activa(cat, true);
  });

  cerca?.addEventListener('input', () => {
    q = normalitza(cerca.value.trim());
    pagina = 1;
    render();
  });

  btnAnt?.addEventListener('click', () => {
    pagina--;
    render();
  });

  btnSeg?.addEventListener('click', () => {
    pagina++;
    render();
  });

  bloc.querySelectorAll<HTMLElement>('[data-torna]').forEach((b) => {
    b.addEventListener('click', () => enTriarDistancia(''));
  });

  activa(CATEGORIES.includes(catInicial) ? catInicial : 'general', false, false);
}

export function initResultats(): void {
  const arrel = document.querySelector<HTMLElement>('[data-resultats]');
  if (!arrel || arrel.dataset.actiu === '1') return;
  arrel.dataset.actiu = '1';

  const dadesEl = document.getElementById('dades-resultats');
  let dades: Dades = {};
  if (dadesEl?.textContent) {
    try {
      dades = JSON.parse(dadesEl.textContent) as Dades;
    } catch {
      dades = {};
    }
  }

  const menu = arrel.querySelector<HTMLElement>('[data-menu]');
  const blocs = [...arrel.querySelectorAll<HTMLElement>('[data-event]')];
  const multi = blocs.length > 1;

  function mostraBloc(clau: string | null): void {
    for (const b of blocs) b.hidden = b.dataset.clau !== clau;
    if (menu) menu.hidden = clau !== null;
  }

  const params = new URLSearchParams(location.search);
  const distUrl = params.get('dist');
  const catUrl = params.get('cat') as Categoria | null;
  const catInicial: Categoria = catUrl && CATEGORIES.includes(catUrl) ? catUrl : 'general';

  for (const bloc of blocs) {
    preparaBloc(bloc, dades, bloc.dataset.clau ?? '', catInicial, (clau) => {
      if (!clau) {
        mostraBloc(null);
        actualitzaUrl(null, 'general');
        menu?.querySelector<HTMLElement>('[data-tria]')?.focus();
        return;
      }
      mostraBloc(clau);
      actualitzaUrl(clau, 'general');
    });
  }

  for (const btn of menu?.querySelectorAll<HTMLElement>('[data-tria]') ?? []) {
    btn.addEventListener('click', () => {
      const clau = btn.dataset.clau ?? '';
      if (!clau) return;
      mostraBloc(clau);
      actualitzaUrl(clau, 'general');
      blocs
        .find((b) => b.dataset.clau === clau)
        ?.querySelector<HTMLElement>('[role="tab"]')
        ?.focus();
    });
  }

  if (!multi) {
    // Una sola distància: el bloc ja és visible i no hi ha menú.
    const clau = blocs[0]?.dataset.clau ?? null;
    if (clau) actualitzaUrl(clau, catInicial);
    return;
  }

  if (distUrl && blocs.some((b) => b.dataset.clau === distUrl)) mostraBloc(distUrl);
}
