// Enllaços a la darrera edició amb resultats i amb fotos. Es calcula una
// sola vegada per build (memòria cau de la promesa) perquè Header, Footer i
// la home el fan servir; si alguna consulta falla, es cau a l'índex.
import { carregaEdicions } from './resultats-edicio';
import { carregaEdicionsImatges } from './imatges';

export type EnllacosEdicio = { resultats: string; imatges: string };

let cache: Promise<EnllacosEdicio> | null = null;

export function enllacosEdicioActual(): Promise<EnllacosEdicio> {
  if (!cache) {
    cache = (async () => {
      let resultats = '/resultats/';
      let imatges = '/imatges/';
      try {
        const edicions = (await carregaEdicions()).filter((e) => e.passada);
        if (edicions[0]) resultats = `/resultats/${edicions[0].any}/`;
      } catch {
        // fallback a l'índex
      }
      try {
        const edicions = await carregaEdicionsImatges();
        if (edicions[0]) imatges = `/imatges/${edicions[0].any}/`;
      } catch {
        // fallback a l'índex
      }
      return { resultats, imatges };
    })();
  }
  return cache;
}
