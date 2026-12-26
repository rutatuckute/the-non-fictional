import type { Metadata } from 'next'

import { getLibraryEntries, getPosts } from '../../../lib/content'
import { rssAlternates } from '../../../lib/site'
import WritingsIndex from './writings-index'

const description =
  'Essays and data pieces on The Non Fictional — questioning, starting with myself.'

export const metadata: Metadata = {
  title: 'Writings',
  description,
  alternates: { canonical: '/blog/', types: rssAlternates },
  openGraph: {
    title: 'Writings',
    description,
    url: '/blog/',
    type: 'website',
  },
}

export default async function WritingsPage() {
  const [posts, library] = await Promise.all([getPosts(), getLibraryEntries()])

  // The column shows the newest entry, and a small shelf of the eight newest.
  return <WritingsIndex posts={posts} library={library.slice(0, 8)} />
}
