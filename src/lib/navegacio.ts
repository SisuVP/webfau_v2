// Dades de navegació compartides per Header i Footer (memòria cau per build).
import { sanity, queries } from './sanity';

export type EnllacMenu = { titol: string; slug: string };
export type RecorregutMenu = { nom: string; slug: string; distanciaKm?: number };

let paginesCache: Promise<EnllacMenu[]> | null = null;
let recorregutsCache: Promise<RecorregutMenu[]> | null = null;

export function carregaPaginesMenu(): Promise<EnllacMenu[]> {
  if (!paginesCache) {
    paginesCache = sanity
      .fetch<EnllacMenu[]>(queries.paginesMenu)
      .then((p) => (p ?? []).filter((x) => x && x.slug && x.titol))
      .catch(() => []);
  }
  return paginesCache;
}

export function carregaRecorregutsMenu(): Promise<RecorregutMenu[]> {
  if (!recorregutsCache) {
    recorregutsCache = sanity
      .fetch<RecorregutMenu[]>(queries.recorreguts)
      .then((r) =>
        (r ?? [])
          .filter((x) => x && x.slug && x.nom)
          .sort((a, b) => (b.distanciaKm ?? 0) - (a.distanciaKm ?? 0)),
      )
      .catch(() => []);
  }
  return recorregutsCache;
}
