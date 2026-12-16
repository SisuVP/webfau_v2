// Traços SVG de les icones del lloc (24×24, stroke). Compartides entre el
// component `Icona.astro` i els marcadors del mapa de localitzacions.
export const ICONES = {
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  crono: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M9 2h6"/>',
  descarrega:
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  extern: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
  bandera:
    '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  aparcament: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
  // Dutxa diagonal original, reescalada i desplaçada una mica cap avall-dreta
  // perquè el capçal i les gotes quedin centrats òpticament dins del cercle.
  dutxa:
    '<g transform="translate(1.3 1.3) scale(0.88)"><path d="m4 4 2.5 2.5"/><path d="M13.5 6.5a4.95 4.95 0 0 0-7 7"/><path d="M15 5 5 15"/><path d="M14 17v.01"/><path d="M10 16v.01"/><path d="M13 13v.01"/><path d="M16 10v.01"/><path d="M11 20v.01"/><path d="M17 14v.01"/><path d="M20 11v.01"/></g>',
  dorsal:
    '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/><path d="M9 12h6"/><path d="M9 16h4"/>',
  // Símbol del CEM (Club Excursionista Maçanetenc) adaptat a icona: el
  // pictograma de les versions minimalistes de `docs/logos`, sense el text
  // circular, «CEM» ni «1988». Anella més gran, barra central més alta i tres
  // muntanyes: la central més alta i les laterals enganxades al seu mig amb
  // un petit buit perquè es distingeixin.
  seu: '<circle cx="12" cy="4.4" r="2.35" stroke-width="1.8"/><path d="M12 7.3V14.1" stroke-width="1.8" stroke-linecap="butt"/><path d="M7 21.5 12 14.1 17 21.5" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M4 21.5 7.4 15.8 8.96 18.6" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M20 21.5 16.6 15.8 15.04 18.6" stroke-width="1.8" stroke-linecap="butt" stroke-linejoin="miter"/>',
} as const;

export type NomIcona = keyof typeof ICONES;
