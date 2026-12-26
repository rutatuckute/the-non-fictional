import type { Metadata } from 'next'

import { getLibraryEntries } from '../../../lib/content'
import AntilibraryShelf from './antilibrary-shelf'

const description = 'Short notes, and thoughts on things read elsewhere, kept as books on a shelf.'

export const metadata: Metadata = {
  title: '(Anti)library',
  description,
  alternates: { canonical: '/antilibrary/' },
  openGraph: {
    title: '(Anti)library',
    description,
    url: '/antilibrary/',
    type: 'website',
  },
}

export default async function AntilibraryPage() {
  const entries = await getLibraryEntries()

  return <AntilibraryShelf entries={entries} />
}
