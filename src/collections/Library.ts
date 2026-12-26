import type { CollectionConfig } from 'payload'

import { revalidateLibrary } from '../lib/revalidate'
import { slugify } from '../lib/slug'
import { INQUIRIES } from './Posts'

// The (Anti)library: the author's own short notes, and what they read, watch
// or listen to elsewhere with their thoughts on it. Entries are kept rather
// than replaced, so this becomes a record over time: every one stands on the
// shelf at /antilibrary/, and Writings shows the newest beside the latest piece.
//
// Entries are short, so none has a page of its own. Each opens in place on the
// shelf, at /antilibrary/#<slug>.

// What an entry is. The type sets a book's colour on the shelf; the theme sets
// where it stands.
export const LIBRARY_TYPES = [
  { value: 'note', label: 'Note' },
  { value: 'article', label: 'Article' },
  { value: 'book', label: 'Book' },
  { value: 'film', label: 'Film' },
  { value: 'music', label: 'Music' },
] as const

const isNote = (data: Record<string, unknown> | undefined) => data?.kind === 'note'

// Required for anything read, watched or heard elsewhere; a note has neither.
const unlessNote =
  (message: string) =>
  (value: unknown, { data }: { data: Partial<Record<string, unknown>> }) =>
    isNote(data) || (typeof value === 'string' && value.trim()) ? true : message

// What the title is set in on the page, without the marks: an address is ASCII.
const unmarked = (text: string) => text.replace(/_([^_]+)_/g, '$1').replace(/\[\[(.+?)\]\]/g, '$1')

export const Library: CollectionConfig = {
  slug: 'library',
  labels: { singular: '(Anti)library entry', plural: '(Anti)library' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'kind', 'theme', 'addedAt'],
    group: 'Content',
    description:
      'Every entry stands on the shelf at /antilibrary/. The newest is also shown beside the latest piece on Writings.',
  },
  defaultSort: '-addedAt',
  access: {
    read: () => true,
    create: ({ req }) => Boolean(req.user),
    update: ({ req }) => Boolean(req.user),
    delete: ({ req }) => Boolean(req.user),
  },
  hooks: {
    // The slug is the entry's address on the shelf, so it is never left empty.
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && typeof data.title === 'string') {
          data.slug = slugify(unmarked(data.title))
        }
        return data
      },
    ],
    // Both pages are prerendered, so a save is invisible until they are regenerated.
    afterChange: [
      () => {
        void revalidateLibrary()
      },
    ],
    afterDelete: [
      () => {
        void revalidateLibrary()
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'kind',
          label: 'Type',
          type: 'select',
          required: true,
          defaultValue: 'article',
          options: LIBRARY_TYPES.map(({ value, label }) => ({ value, label })),
          admin: { description: 'Sets the colour of its book on the shelf.' },
        },
        {
          name: 'theme',
          type: 'select',
          required: true,
          defaultValue: 'reality',
          options: INQUIRIES.map((value) => ({
            value,
            label: value[0].toUpperCase() + value.slice(1),
          })),
          admin: { description: 'One of the Inquiries. Sets where it stands on the shelf.' },
        },
      ],
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      admin: {
        description: 'Put _a word_ between underscores for italic, and [[words]] in double brackets to highlight them in orange.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'source',
          type: 'text',
          validate: unlessNote('Where it was published is needed for anything but a note.'),
          admin: {
            description: 'Where it was published, e.g. Aeon.',
            condition: (data) => !isNote(data),
          },
        },
        {
          name: 'format',
          type: 'text',
          admin: {
            description: 'What it is, e.g. Essay. Optional.',
            condition: (data) => !isNote(data),
          },
        },
      ],
    },
    {
      name: 'url',
      type: 'text',
      validate: unlessNote('The address of the piece is needed for anything but a note.'),
      admin: {
        description: 'The piece itself. Its page on the shelf links here.',
        condition: (data) => !isNote(data),
      },
    },
    {
      name: 'standfirst',
      type: 'textarea',
      admin: {
        description: 'The piece’s own description, as its publisher gives it.',
        condition: (data) => !isNote(data),
      },
    },
    {
      name: 'author',
      type: 'text',
      admin: { condition: (data) => !isNote(data) },
    },
    {
      name: 'notes',
      label: 'Your words',
      type: 'textarea',
      admin: {
        description:
          'For a note, the note itself; for anything else, your thoughts on it. Leave a blank line between paragraphs. _a word_ is italic, [[words]] are highlighted in orange. In a note, a paragraph that is only [drawing] marks where the drawing falls.',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'drawing',
          type: 'text',
          admin: {
            description:
              'A note’s picture: a path in the site’s public folder, e.g. /images/antilibrary/resolution-drawing.webp. It is kept in the repository rather than in Media, because uploads there are converted to JPEG and a drawing would lose its transparent ground.',
            condition: (data) => isNote(data),
          },
        },
        {
          name: 'drawingAlt',
          label: 'Drawing, described',
          type: 'textarea',
          admin: {
            description: 'What the drawing shows, for anyone who can’t see it.',
            condition: (data) => isNote(data) && Boolean(data?.drawing),
          },
        },
      ],
    },
    {
      name: 'addedAt',
      label: 'Date',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      admin: {
        position: 'sidebar',
        description: 'Orders the shelf, newest first. Shown as month and year.',
      },
    },
    {
      name: 'slug',
      label: 'Address',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Opens it on the shelf: /antilibrary/#address. Made from the title when left empty.',
      },
    },
  ],
}
