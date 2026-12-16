// Edicions amb galeries de fotos a partir de Sanity. Mateix patró que els
// resultats: `/imatges/` és l'índex d'edicions i `/imatges/[any]/` les
// galeries d'una edició.
import { sanity, queries } from './sanity';
import { urlExternaSegura } from './seguretat';

type Galeria = { titol?: string; url?: string; portadaUrl?: string };
export type GaleriaSegura = Galeria & { url: string };
export type EdicioImatges = {
  any: number;
  estat?: string;
  galeries: GaleriaSegura[];
};

export async function carregaEdicionsImatges(): Promise<EdicioImatges[]> {
  const edicions = await sanity.fetch<{ any: number; estat?: string; galeries?: Galeria[] }[]>(
    queries.edicionsGaleries,
  );
  return edicions
    .map((e) => ({
      any: e.any,
      estat: e.estat,
      galeries: (e.galeries ?? [])
        .map((g) => ({
          ...g,
          url: urlExternaSegura(g.url, `galeria ${e.any} ${g.titol ?? ''}`) ?? '',
        }))
        .filter((g): g is GaleriaSegura => g.url !== ''),
    }))
    .filter((e) => typeof e.any === 'number' && e.galeries.length > 0);
}
