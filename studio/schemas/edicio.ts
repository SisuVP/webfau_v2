import {defineField, defineType} from 'sanity'

export const edicio = defineType({
  name: 'edicio',
  title: 'Edició',
  type: 'document',
  fields: [
    defineField({name: 'any', title: 'Any', type: 'number', validation: (R) => R.required().min(2007)}),
    defineField({name: 'data', title: 'Data cursa', type: 'date', validation: (R) => R.required()}),
    defineField({
      name: 'estat',
      title: 'Estat',
      type: 'string',
      options: {list: ['propera', 'actual', 'historica']},
    }),
    defineField({
      name: 'previsualitzar',
      title: 'Mostrar com a edició actual (vista prèvia)',
      description:
        'Només per a una edició “propera”: si està activat, la web la mostrarà com a edició actual (home, programa, reglament, recorreguts i inscripcions) sense canviar l’estat de l’edició en curs. Desactiva’l per tornar a la edició actual.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({name: 'cartell', title: 'Cartell', type: 'image', options: {hotspot: true}}),
    defineField({
      name: 'heroFons',
      title: 'Imatge de fons de la portada',
      description: 'Panoràmica ampla (mín. 2000px). Si és buida, s’usa la portada d’un recorregut.',
      type: 'image',
      options: {hotspot: true},
    }),
    defineField({
      name: 'recorreguts',
      title: 'Recorreguts',
      type: 'array',
      of: [{type: 'reference', to: [{type: 'recorregut'}]}],
    }),
    defineField({name: 'programa', title: 'Programa', type: 'array', of: [{type: 'block'}]}),
    defineField({name: 'reglament', title: 'Reglament', type: 'array', of: [{type: 'block'}]}),
    defineField({
      name: 'inscripcionsUrl',
      title: 'Inscripcions (URL del proveïdor)',
      description: 'Enllaç directe a CronoCheck o al proveïdor extern, p. ex. https://cronocheck.com/fau2027/form',
      type: 'url',
    }),
    defineField({
      name: 'inscripcionsInici',
      title: 'Inscripcions (inici)',
      description: 'Data i hora d’obertura de les inscripcions (amb zona horària).',
      type: 'datetime',
    }),
    defineField({
      name: 'inscripcionsFi',
      title: 'Inscripcions (fi)',
      description: 'Data i hora de tancament de les inscripcions (amb zona horària).',
      type: 'datetime',
    }),
    defineField({
      name: 'inscripcionsEmbedUrl',
      title: 'Inscripcions (URL incrustada)',
      description: 'Opcional: només si el formulari incrustat té una URL diferent de l’enllaç directe.',
      type: 'url',
    }),
    defineField({
      name: 'resultatsEmbed',
      title: 'Resultats (URL incrustada)',
      description: 'URL embed del cronometratge, ex. https://sportmaniacs.com/...',
      type: 'url',
    }),
    defineField({
      name: 'resultatsLinks',
      title: 'Resultats (enllaços a documents)',
      description: 'Per PDFs o webs externes, ex. classificacions per distància.',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'titol', title: 'Títol', type: 'string'}),
            defineField({name: 'url', title: 'URL', type: 'url'}),
          ],
        },
      ],
    }),
    defineField({
      name: 'resultatsEvents',
      title: 'Resultats (events Sportmaniacs)',
      description:
        'Un per distància. L’eventId és l’UUID del botó "Veure classificacions" (URL .../races/<cursa>/<eventId>/results). Buit = sense taula API.',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'nom', title: 'Nom (ex. 24 km)', type: 'string'}),
            defineField({name: 'eventId', title: 'Event ID (UUID)', type: 'string'}),
          ],
        },
      ],
    }),
    defineField({
      name: 'resultatsSnapshots',
      title: 'Resultats (snapshots JSON)',
      description:
        'Independent dels events: un per distància, aparellat per nom ("24 km"). Es genera amb `npm run snapshot:resultats` o pujant un JSON a mà.',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'nom', title: 'Nom (ha de coincidir amb la distància)', type: 'string'}),
            defineField({name: 'dades', title: 'Dades (JSON)', type: 'file', options: {accept: '.json,application/json'}}),
            defineField({name: 'actualitzat', title: 'Actualitzat', type: 'datetime'}),
          ],
        },
      ],
    }),
    defineField({
      name: 'resultatsFontNom',
      title: 'Resultats (nom del proveïdor)',
      description: 'Ex. Sportmaniacs, CronoCheck. Buit = Sportmaniacs.',
      type: 'string',
    }),
    defineField({
      name: 'resultatsMode',
      title: 'Resultats (font)',
      description: 'JSON = snapshot immutable · API = directe de Sportmaniacs · iframe = incrustació antiga.',
      type: 'string',
      options: {
        list: [
          {title: 'Automàtic (JSON → API → iframe)', value: 'auto'},
          {title: 'JSON (snapshot)', value: 'json'},
          {title: 'API (directe)', value: 'api'},
          {title: 'iframe (legacy)', value: 'iframe'},
        ],
      },
      initialValue: 'auto',
    }),
    defineField({
      name: 'galeries',
      title: 'Galeries d’imatges',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({name: 'titol', title: 'Títol', type: 'string'}),
            defineField({name: 'url', title: 'URL àlbum extern', type: 'url'}),
            defineField({name: 'portada', title: 'Foto portada', type: 'image', options: {hotspot: true}}),
          ],
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'any', subtitle: 'data'},
    prepare({title, subtitle}) {
      return {title: `Edició ${title ?? ''}`, subtitle}
    },
  },
})
