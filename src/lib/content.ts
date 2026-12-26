import { cache } from 'react'
import configPromise from '@payload-config'
import { getPayload } from 'payload'

import { MEDIA_BASE } from '../collections/Media'
import { getDrafts } from './drafts'
import { readingMinutes } from './reading-time'

// The page components and the two data builders they lean on (archiveFieldData
// and photoData) were written against the shape Gatsby handed them: a node with
// `fields` and a snake_cased `frontmatter`. Payload stores the same content
// under camelCase names, so it is mapped back into that shape here rather than
// rewriting eight hundred lines of layout logic that has nothing to do with
// where the content is kept.
export type ContentNode = {
  id: string
  excerpt: string
  timeToRead: number
  // A reflection is measured in lines, not minutes.
  lines?: number
  html?: string
  body?: string
  fields: {
    slug: string
    readingTime: { text: string; minutes: number }
  }
  frontmatter: {
    layout: 'blog' | 'photography'
    title: string | null
    excerpt: string | null
    date: string | null
    cover_image: string | null
    category: string | null
    category_id: string | null
    inquiry: string | null
    link: string | null
    selected: boolean | null
    selectedOrder: number | null
    // Optional overrides. Empty is the normal case: the composition is worked
    // out from the frames themselves.
    selectedLayout: string | null
    selectedGroup: string | null
    seriesLayout: string | null
    photo: string | null
    // The frame's own proportions, so a layout can hold them rather than crop
    // to a shape of its own choosing.
    photoWidth: number | null
    photoHeight: number | null
    location: string | null
    series: string | null
    seriesTitle: string | null
    seriesOrder: number | null
    year: string | null
    roll: number | null
    tags: string[]
    type: string | null
    topic: string | null
    // A writing's Library and side note. Empty for a photograph.
    sources: Source[]
    side_note: SideNote | null
  }
}

export type Source = {
  kind: string
  title: string
  url: string | null
  author: string | null
  year: string | null
  publisher: string | null
}

export type SideNote = { label: string; paragraphs: string[] }

const getClient = cache(async () => getPayload({ config: configPromise }))

// Slugs are stored bare. Every URL on the site carries a leading and trailing
// slash, and the builders compare against that form.
const asPath = (slug: string) => `/${slug.replace(/^\/|\/$/g, '')}/`

const tagList = (tags: unknown): string[] =>
  Array.isArray(tags)
    ? tags
        .map((entry) =>
          typeof entry === 'string' ? entry : ((entry as { tag?: string })?.tag ?? ''),
        )
        .filter(Boolean)
    : []

// "10 September 2020" — the form the article rail has always printed.
const longDate = (value: string | null | undefined): string | null => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

// Gatsby derived an excerpt from the body when frontmatter carried none. The
// bodies here are largely raw HTML, so tags are stripped before pruning,
// otherwise the excerpt would open with a <p>.
// A frame's photo is an upload now, so the query populates it and this reads
// the served URL off the document. The string branch is what the column held
// before the files moved into R2 — a path under /images/uploads — and is kept
// so the mapper works either side of that migration rather than only after it.
const mediaUrl = (value: unknown): string | null => {
  if (typeof value === 'string') return value || null

  if (value && typeof value === 'object') {
    const doc = value as { filename?: unknown; url?: unknown }

    // Built from the filename rather than read from the document. Payload
    // records an upload's URL as its own /api/media/file/ route, which serves
    // the file by fetching it from the bucket — so every frame on the page
    // would be proxied through the deployment instead of coming from the
    // bucket's own domain, which is the egress this arrangement exists to
    // avoid. The adapter takes a generateFileURL option to change what gets
    // recorded, and it cannot be used: it is a function, Payload serialises
    // the plugin's collection options into the config it sends the browser,
    // and the panel then fails to hydrate and renders blank.
    if (typeof doc.filename === 'string' && doc.filename) {
      return `${MEDIA_BASE}/${encodeURIComponent(doc.filename)}`
    }

    return typeof doc.url === 'string' && doc.url ? doc.url : null
  }

  return null
}

// The stored dimensions of an upload. A frame is laid out at its own ratio, so
// the page has to know it before the image loads or every row would reflow.
const mediaDims = (value: unknown): { width: number | null; height: number | null } => {
  if (value && typeof value === 'object') {
    const doc = value as { width?: unknown; height?: unknown }
    return {
      width: typeof doc.width === 'number' ? doc.width : null,
      height: typeof doc.height === 'number' ? doc.height : null,
    }
  }

  return { width: null, height: null }
}

const deriveExcerpt = (body: string, length = 200): string => {
  const text = body
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#*_>`~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (text.length <= length) return text

  return `${text.slice(0, text.lastIndexOf(' ', length))}…`
}

type PostDoc = {
  id: string | number
  title: string
  slug: string
  publishedAt: string
  categoryId: string
  category?: string | null
  inquiry?: string | null
  topic?: string | null
  excerpt: string
  // Populated at depth 1. coverImage is the repository path it replaced, read
  // only for a post not yet linked to an upload.
  cover?: number | { filename?: string | null; url?: string | null } | null
  coverImage?: string | null
  link?: string | null
  selected?: boolean | null
  tags?: unknown
  body: string
  readingMinutes?: number | null
  sources?: Partial<Source>[] | null
  sideNote?: { label?: string | null; text?: string | null } | null
}

const sourcesOf = (doc: PostDoc): Source[] =>
  (doc.sources || [])
    .filter((source) => source?.title)
    .map((source) => ({
      kind: source.kind || 'books',
      title: String(source.title),
      url: source.url || null,
      author: source.author || null,
      year: source.year || null,
      publisher: source.publisher || null,
    }))

// Paragraphs are split on blank lines, as they are typed in the panel.
const sideNoteOf = (doc: PostDoc): SideNote | null => {
  const paragraphs = (doc.sideNote?.text || '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)

  return paragraphs.length ? { label: doc.sideNote?.label?.trim() || 'Note', paragraphs } : null
}

type PhotographDoc = {
  id: string | number
  title: string
  slug: string
  // Populated at depth 1; a bare id or a legacy path is still accepted.
  photo: string | number | { url?: string | null } | null
  location?: string | null
  year?: string | null
  roll?: number | null
  type?: string | null
  series?: string | null
  selected?: boolean | null
  selectedOrder?: number | null
  seriesRef?: number | { slug?: string | null; title?: string | null } | null
  seriesOrder?: number | null
  selectedLayout?: string | null
  selectedGroup?: string | null
  seriesLayout?: string | null
  date: string
  tags?: unknown
}

// Membership is the relationship; the slug it resolves to is what the rest of
// the photography code has always keyed a series by, so that is what is handed
// on. The legacy text column is the fallback for anything not yet linked.
const seriesSlug = (doc: PhotographDoc): string | null => {
  const ref = doc.seriesRef
  if (ref && typeof ref === 'object' && typeof ref.slug === 'string' && ref.slug) return ref.slug
  return doc.series || null
}

const seriesTitle = (doc: PhotographDoc): string | null => {
  const ref = doc.seriesRef
  if (ref && typeof ref === 'object' && typeof ref.title === 'string' && ref.title) return ref.title
  return null
}

// The lines of a poem: its "poem" step where the body is a story
// (<!--step:poem-->), otherwise the whole body.
const poemLines = (body: string): number => {
  const start = body.indexOf('<!--step:poem-->')
  const poem = start < 0 ? body : body.slice(start + '<!--step:poem-->'.length).split('<!--')[0]
  return poem.split('\n').filter((line) => line.trim() && !line.trim().startsWith('<!--')).length
}

const postToNode = (doc: PostDoc): ContentNode => {
  const minutes = doc.readingMinutes ?? readingMinutes(doc.body || '')

  return {
    id: String(doc.id),
    excerpt: deriveExcerpt(doc.body || ''),
    timeToRead: minutes,
    ...(doc.categoryId === 'reflections' ? { lines: poemLines(doc.body || '') } : {}),
    body: doc.body,
    fields: {
      slug: asPath(doc.slug),
      readingTime: { text: `${minutes} min read`, minutes },
    },
    frontmatter: {
      layout: 'blog',
      title: doc.title ?? null,
      excerpt: doc.excerpt ?? null,
      date: doc.publishedAt ?? null,
      cover_image: mediaUrl(doc.cover) ?? (doc.coverImage || null),
      category: doc.category ?? null,
      category_id: doc.categoryId ?? null,
      inquiry: doc.inquiry ?? null,
      link: doc.link ?? null,
      selected: doc.selected ?? null,
    selectedOrder: null,
    selectedLayout: null,
    selectedGroup: null,
    seriesLayout: null,
      photo: null,
    photoWidth: null,
    photoHeight: null,
      location: null,
      series: null,
    seriesTitle: null,
    seriesOrder: null,
      year: doc.publishedAt ? String(new Date(doc.publishedAt).getUTCFullYear()) : null,
      roll: null,
      tags: tagList(doc.tags),
      type: null,
      topic: doc.topic ?? null,
      sources: sourcesOf(doc),
      side_note: sideNoteOf(doc),
    },
  }
}

const photographToNode = (doc: PhotographDoc): ContentNode => ({
  id: String(doc.id),
  excerpt: '',
  timeToRead: 0,
  fields: {
    slug: asPath(doc.slug),
    readingTime: { text: '', minutes: 0 },
  },
  frontmatter: {
    layout: 'photography',
    title: doc.title ?? null,
    excerpt: null,
    date: doc.date ?? null,
    cover_image: null,
    category: null,
    category_id: null,
    inquiry: null,
    link: null,
    selected: doc.selected ?? null,
    selectedOrder: typeof doc.selectedOrder === 'number' ? doc.selectedOrder : null,
    selectedLayout: doc.selectedLayout || null,
    selectedGroup: doc.selectedGroup || null,
    seriesLayout: doc.seriesLayout || null,
    photo: mediaUrl(doc.photo),
    photoWidth: mediaDims(doc.photo).width,
    photoHeight: mediaDims(doc.photo).height,
    location: doc.location ?? null,
    series: seriesSlug(doc),
    seriesTitle: seriesTitle(doc),
    seriesOrder: typeof doc.seriesOrder === 'number' ? doc.seriesOrder : null,
    year: doc.year ?? null,
    roll: Number.isFinite(doc.roll) ? (doc.roll as number) : null,
    tags: tagList(doc.tags),
    type: doc.type ?? null,
    topic: null,
    sources: [],
    side_note: null,
  },
})

export const getPosts = cache(async (): Promise<ContentNode[]> => {
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'posts',
    limit: 1000,
    sort: '-publishedAt',
    // The cover is an upload; at depth 0 it comes back as an id with no URL.
    depth: 1,
    pagination: false,
  })

  const posts = (docs as unknown as PostDoc[]).map(postToNode)

  // Pieces still being written join the published ones wherever drafts are
  // shown (see drafts.ts), each in its place by date. A document in the panel
  // at the same address wins: once a piece is published, its file is spent.
  const drafts = (await getDrafts())
    .map(postToNode)
    .filter((draft) => !posts.some((post) => post.fields.slug === draft.fields.slug))
  if (!drafts.length) return posts

  return [...posts, ...drafts].sort((a, b) =>
    String(b.frontmatter.date).localeCompare(String(a.frontmatter.date)),
  )
})

export const getPhotographs = cache(async (): Promise<ContentNode[]> => {
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'photographs',
    limit: 2000,
    sort: '-date',
    // The photo is an upload; at depth 0 it comes back as an id and the frame
    // has no URL to render.
    depth: 1,
    pagination: false,
  })

  return (docs as unknown as PhotographDoc[]).map(photographToNode)
})

// The homepage field draws on everything at once.
export const getAllNodes = cache(async (): Promise<ContentNode[]> => {
  const [posts, photographs] = await Promise.all([getPosts(), getPhotographs()])
  return [...posts, ...photographs]
})

// Enough of a neighbour to set it as a card: its cover, form and length.
export type Neighbour = {
  slug: string
  title: string
  cover: string | null
  form: string | null
  minutes: number
}

export type Article = {
  node: ContentNode
  dateLabel: string | null
  previous: Neighbour | null
  next: Neighbour | null
}

// Adjacency is oldest-first, which is the order the old build walked the posts
// in, so "Previous" on a piece still points at the piece written before it.
export const getArticle = cache(async (slug: string): Promise<Article | null> => {
  const posts = await getPosts()
  const oldestFirst = [...posts].reverse()
  const index = oldestFirst.findIndex((post) => post.fields.slug === asPath(slug))

  if (index === -1) return null

  const node = oldestFirst[index]
  const previous = index > 0 ? oldestFirst[index - 1] : null
  const next = index < oldestFirst.length - 1 ? oldestFirst[index + 1] : null
  const label = (entry: ContentNode | null): Neighbour | null =>
    entry
      ? {
          slug: entry.fields.slug,
          title: entry.frontmatter.title || entry.fields.slug,
          cover: entry.frontmatter.cover_image,
          form: entry.frontmatter.category_id,
          minutes: entry.timeToRead,
        }
      : null

  return {
    node,
    dateLabel: longDate(node.frontmatter.date),
    previous: label(previous),
    next: label(next),
  }
})

export const getPhotographSlugs = cache(async (): Promise<string[]> => {
  const photographs = await getPhotographs()
  return photographs.map((frame) => frame.fields.slug.replace(/^\/|\/$/g, ''))
})

export type SeriesEntry = {
  id: string | number
  title: string
  slug: string
  order: number | null
  // The frame chosen to stand for the series, by slug. Unset, the series page
  // and index fall back to the first frame by seriesOrder.
  coverSlug: string | null
}

type SeriesDoc = {
  id: string | number
  title?: string | null
  slug?: string | null
  order?: number | null
  cover?: number | { slug?: string | null } | null
}

// Manual order first, unset last, then title so the tail is at least stable.
const bySeriesOrder = (a: SeriesEntry, b: SeriesEntry): number => {
  if (a.order !== b.order) {
    if (a.order === null) return 1
    if (b.order === null) return -1
    return a.order - b.order
  }

  return a.title.localeCompare(b.title)
}

export const getSeries = cache(async (): Promise<SeriesEntry[]> => {
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'series',
    limit: 500,
    // The cover is a relationship to a photograph; depth 1 resolves it far
    // enough to read the slug the frame is keyed by.
    depth: 1,
    pagination: false,
  })

  return (docs as unknown as SeriesDoc[])
    .filter((doc) => doc.slug)
    .map((doc) => ({
      id: doc.id,
      title: doc.title || String(doc.slug),
      slug: String(doc.slug),
      order: typeof doc.order === 'number' ? doc.order : null,
      coverSlug:
        doc.cover && typeof doc.cover === 'object' && typeof doc.cover.slug === 'string'
          ? doc.cover.slug
          : null,
    }))
    .sort(bySeriesOrder)
})

// One entry on the (Anti)library shelf. Titles and text keep their marks
// (_italic_, [[highlighted]]); src/components/antilibrary/text.js sets them.
export type LibraryEntry = {
  // The address on the shelf: /antilibrary/#id
  id: string
  type: 'note' | 'article' | 'book' | 'film' | 'music'
  // An Inquiry, capitalised as the pages name it.
  theme: string
  // ISO date. Orders the shelf; shown as month and year.
  date: string
  title: string
  // A note: its paragraphs, split around the drawing if it has one.
  body: { before: string[]; after: string[] } | null
  drawing: { src: string; alt: string } | null
  // Something read, watched or heard elsewhere.
  source: string | null
  format: string | null
  url: string | null
  standfirst: string | null
  author: string | null
  // The author's thoughts on it.
  thoughts: string[]
}

type LibraryDoc = {
  id?: number | string
  kind?: string | null
  theme?: string | null
  slug?: string | null
  source?: string | null
  format?: string | null
  title?: string | null
  url?: string | null
  standfirst?: string | null
  author?: string | null
  notes?: string | null
  drawing?: string | null
  drawingAlt?: string | null
  addedAt?: string | null
}

const LIBRARY_TYPES = ['note', 'article', 'book', 'film', 'music'] as const

// Paragraphs, split on blank lines as they are typed in the panel.
const paragraphsOf = (text: string | null | undefined) =>
  (text || '')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)

const DRAWING_MARK = /^\[drawing\]$/i

const toLibraryEntry = (doc: LibraryDoc): LibraryEntry | null => {
  const type = LIBRARY_TYPES.find((value) => value === doc.kind) || 'article'
  if (!doc.title || !doc.addedAt) return null
  // Anything but a note links out to the piece; without an address it has nowhere to go.
  if (type !== 'note' && !doc.url) return null

  const paragraphs = paragraphsOf(doc.notes)
  const at = paragraphs.findIndex((paragraph) => DRAWING_MARK.test(paragraph))
  const drawing = type === 'note' && doc.drawing ? { src: doc.drawing, alt: doc.drawingAlt || '' } : null

  return {
    id: doc.slug || String(doc.id),
    type,
    theme: doc.theme ? doc.theme[0].toUpperCase() + doc.theme.slice(1) : 'Reality',
    date: doc.addedAt,
    title: doc.title,
    body:
      type === 'note'
        ? {
            // Without a mark, the drawing follows the text.
            before: at < 0 ? paragraphs : paragraphs.slice(0, at),
            after: at < 0 ? [] : paragraphs.slice(at + 1),
          }
        : null,
    drawing,
    source: type === 'note' ? null : doc.source || null,
    format: type === 'note' ? null : doc.format || null,
    url: type === 'note' ? null : doc.url || null,
    standfirst: type === 'note' ? null : doc.standfirst || null,
    author: type === 'note' ? null : doc.author || null,
    thoughts: type === 'note' ? [] : paragraphs.filter((paragraph) => !DRAWING_MARK.test(paragraph)),
  }
}

// Every entry, newest first. The shelf shows them all; Writings, the newest
// and a small shelf of the eight newest.
export const getLibraryEntries = cache(async (): Promise<LibraryEntry[]> => {
  const payload = await getClient()
  const { docs } = await payload.find({
    collection: 'library',
    pagination: false,
    sort: '-addedAt',
    depth: 0,
  })

  return (docs as unknown as LibraryDoc[])
    .map(toLibraryEntry)
    .filter((entry): entry is LibraryEntry => Boolean(entry))
})
