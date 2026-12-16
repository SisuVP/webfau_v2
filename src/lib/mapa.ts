// Inicialització compartida dels mapes propis amb Leaflet + teseles de l'ICGC
// (recorreguts i localitzacions). El selector de capa segmentat és HTML del
// component; aquí només s'hi enganxa el comportament.
import * as L from 'leaflet';

export const TARONJA = '#dd9933';
export const NEGRE = '#0b100e';

// Capes base de l'ICGC (Catalunya, CC-BY).
const TESELES = {
  satelit: 'https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/orto/MON3857NW/{z}/{x}/{y}.png',
  toponimia: 'https://tilemaps.icgc.cat/mapfactory/wmts/toponimia/CAT3857/{z}/{x}/{y}.png',
  topografic: 'https://geoserveis.icgc.cat/icc_mapesmultibase/noutm/wmts/topo/GRID3857/{z}/{x}/{y}.jpeg',
  estandard: 'https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/estandard/MON3857NW/{z}/{x}/{y}.png',
  simplificat: 'https://geoserveis.icgc.cat/servei/catalunya/mapa-base/wmts/simplificat/MON3857NW/{z}/{x}/{y}.png',
};

type NomCapa = 'satelit' | 'topo' | 'estandard' | 'simplificat';

export function creaMapa(el: HTMLElement): L.Map {
  const mapa = L.map(el, {
    scrollWheelZoom: true,
    attributionControl: false,
    minZoom: 10,
    maxZoom: 18,
  });

  const tesela = (url: string) => L.tileLayer(url, { minZoom: 10, maxZoom: 18 });
  // Satèl·lit = ortofoto ICGC + toponímia (noms de llocs) a sobre.
  const capes: Record<NomCapa, L.Layer> = {
    satelit: L.layerGroup([tesela(TESELES.satelit), tesela(TESELES.toponimia)]),
    topo: tesela(TESELES.topografic),
    estandard: tesela(TESELES.estandard),
    simplificat: tesela(TESELES.simplificat),
  };

  const selector = el.closest('[data-mapa-contenidor]')?.querySelector<HTMLElement>('[role="group"]');
  const botons = [...(selector?.querySelectorAll<HTMLButtonElement>('button[data-capa]') ?? [])];

  let activa: NomCapa = 'satelit';
  const tria = (nom: NomCapa) => {
    if (nom === activa && mapa.hasLayer(capes[nom])) return;
    mapa.removeLayer(capes[activa]);
    activa = nom;
    capes[nom].addTo(mapa);
    for (const b of botons) b.setAttribute('aria-pressed', String(b.dataset.capa === nom));
  };
  capes[activa].addTo(mapa);
  for (const b of botons) b.addEventListener('click', () => tria(b.dataset.capa as NomCapa));

  L.control.scale({ imperial: false, position: 'bottomleft', maxWidth: 120 }).addTo(mapa);
  return mapa;
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapaHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
