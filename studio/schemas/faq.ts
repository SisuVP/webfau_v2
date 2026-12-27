import {defineField, defineType} from 'sanity'

export const faq = defineType({
  name: 'faq',
  title: 'Pregunta freqüent',
  type: 'document',
  fields: [
    defineField({
      name: 'pregunta',
      title: 'Pregunta',
      type: 'string',
      validation: (R) => R.required(),
    }),
    defineField({
      name: 'resposta',
      title: 'Resposta',
      type: 'array',
      of: [{type: 'block'}],
      validation: (R) => R.required(),
    }),
    defineField({
      name: 'ordre',
      title: 'Ordre',
      type: 'number',
      description: 'Les preguntes es mostren de menor a major ordre.',
    }),
  ],
  orderings: [
    {
      title: 'Ordre',
      name: 'ordreAsc',
      by: [{field: 'ordre', direction: 'asc'}],
    },
  ],
  preview: {
    select: {title: 'pregunta', subtitle: 'ordre'},
  },
})
