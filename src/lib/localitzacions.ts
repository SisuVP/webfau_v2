// Punts del mapa de Localitzacions a partir del Google My Maps que ja edita
// l'organització. En build es descarrega el KML del mapa (mateix `mid` de la
// URL incrustada) i es dibuixen els marcadors amb el nostre Leaflet + ICGC:
// sense iframe ni peticions a Google al navegador del visitant.
// Si el KML no es pot llegir, la pàgina cau a la façana de l'iframe.

export type TipusPunt = 'bandera' | 'aparcament' | 'dutxa' | 'dorsal' | 'seu' | 'pin';
export type PuntLocalitzacio = {
  /** Nom original del placemark al Google My Maps. */
  nom: string;
  /** Text visible a la llegenda i al popup. */
  etiqueta: string;
  /** Lloc concret (p. ex. Seu del CEM), opcional. */
  detall?: string;
  tipus: TipusPunt;
  lat: number;
  lon: number;
  ordre: number;
};

// Els noms surten del Google My Maps de l'organització. Els traduïm a icones
// i a etiquetes clares: el punt «Cursa del Fau» és on es recullen els dorsals
// el dia de la cursa (Camp de Futbol) i «Recollida de dorsals» és la Seu del
// CEM el dia abans. L'ordre fa que les dues recollides quedin de costat a la
// llegenda de dues columnes.
function classificaPunt(nom: string): {
  etiqueta: string;
  detall?: string;
  tipus: TipusPunt;
  ordre: number;
} {
  const n = nom.trim();
  if (/^sortida/i.test(n)) return { etiqueta: n, tipus: 'bandera', ordre: 1 };
  if (/^aparcament/i.test(n)) return { etiqueta: n, tipus: 'aparcament', ordre: 2 };
  if (/recollida de dorsals/i.test(n))
    return {
      etiqueta: 'Recollida de dorsals · dia abans',
      detall: 'Seu del CEM · Rectoria',
      tipus: 'seu',
      ordre: 3,
    };
  if (/^cursa del fau$/i.test(n))
    return {
      etiqueta: 'Recollida de dorsals · dia de la cursa',
      detall: 'Camp de Futbol',
      tipus: 'dorsal',
      ordre: 4,
    };
  if (/^dutxes/i.test(n)) return { etiqueta: n, tipus: 'dutxa', ordre: 5 };
  return { etiqueta: n, tipus: 'pin', ordre: 99 };
}

/** Extreu el `mid` d'una URL embed de Google My Maps. */
export function midMyMaps(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || !u.hostname.endsWith('google.com')) return null;
    if (!u.pathname.includes('/maps/d/')) return null;
    const mid = u.searchParams.get('mid');
    return mid && /^[A-Za-z0-9_-]+$/.test(mid) ? mid : null;
  } catch {
    return null;
  }
}

function descodificaXml(text: string): string {
  return text
    .replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

/** Descarrega el KML del My Maps i en retorna els punts. Null si falla. */
export async function carregaPuntsMyMaps(embedUrl: string): Promise<PuntLocalitzacio[] | null> {
  const mid = midMyMaps(embedUrl);
  if (!mid) return null;
  try {
    const res = await fetch(
      `https://www.google.com/maps/d/kml?mid=${encodeURIComponent(mid)}&forcekml=1`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (!res.ok) return null;
    const xml = await res.text();
    const punts: PuntLocalitzacio[] = [];
    const re = /<Placemark>([\s\S]*?)<\/Placemark>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(xml)) !== null && punts.length < 100) {
      const bloc = m[1];
      const nomM = bloc.match(/<name>([\s\S]*?)<\/name>/);
      const coordM = bloc.match(/<coordinates>\s*([^<]+?)\s*<\/coordinates>/);
      if (!nomM || !coordM) continue;
      const nom = descodificaXml(nomM[1]);
      if (!nom) continue;
      // Format KML: lon,lat[,alt]
      const [lonRaw, latRaw] = coordM[1].split(',');
      const lon = Number(lonRaw);
      const lat = Number(latRaw);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      if (lat < -90 || lat > 90 || lon < -180 || lon > 180) continue;
      const { etiqueta, detall, tipus, ordre } = classificaPunt(nom);
      punts.push({ nom, etiqueta, ...(detall ? { detall } : {}), tipus, lat, lon, ordre });
    }
    return punts.length ? punts.sort((a, b) => a.ordre - b.ordre) : null;
  } catch {
    return null;
  }
}
