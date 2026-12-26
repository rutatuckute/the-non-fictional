import * as React from "react"

// Shared by the shelf (/antilibrary/) and the column on Writings.

// Where a book stands: the site's Inquiries, in their order. Empty ones are
// skipped on the shelf.
export const THEMES = ["Systems", "Reality", "Agency", "Power", "Connection", "Memory"]

// What a book's colour means.
export const TYPES = {
  note: "Notes",
  article: "Articles",
  book: "Books",
  film: "Films",
  music: "Music",
}

export const typeName = entry => entry.type[0].toUpperCase() + entry.type.slice(1)

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

// "December 2026". Read from the ISO string itself, so the server and the browser
// agree whatever their time zones.
export const monthYear = date => `${MONTHS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`

export const newestFirst = (a, b) => b.date.localeCompare(a.date)

// Entry text carries two marks: _word_ is italic, [[words]] are highlighted.
const MARKS = /_([^_]+)_|\[\[(.+?)\]\]/g

export const Rich = ({ text, accent }) => {
  const parts = []
  let last = 0
  for (const match of text.matchAll(MARKS)) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    parts.push(
      match[1] !== undefined ? (
        <i key={match.index}>{match[1]}</i>
      ) : (
        <span key={match.index} className={accent}>
          {match[2]}
        </span>
      ),
    )
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <>{parts}</>
}

export const plain = text => text.replace(/_([^_]+)_/g, "$1").replace(/\[\[(.+?)\]\]/g, "$1")

// The line icons, one per type plus the few the pages need. Each type has its
// own, so colour is never the only sign of what a book is.
const PATHS = {
  note: (
    <>
      <path d="M4 20l1-4L16 5l3 3L8 19z" />
      <path d="M14 7l3 3" />
    </>
  ),
  article: (
    <>
      <path d="M5 5h11v14H6a1 1 0 0 1-1-1z" />
      <path d="M16 9h3v9a1 1 0 0 1-1 1h-2" />
      <path d="M8 9h5M8 12h5M8 15h3" />
    </>
  ),
  book: (
    <>
      <path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z" />
      <path d="M20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" />
    </>
  ),
  film: (
    <>
      <rect x="4" y="5" width="16" height="14" />
      <path d="M8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  shelf: (
    <>
      <path d="M3 20h18" />
      <path d="M5 20V7h3v13" />
      <path d="M9 20V5h3v15" />
      <path d="M13 20V9h2.5v11" />
      <path d="M16.6 20l1.6-11.5 2.6.4L19.2 20" />
    </>
  ),
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  out: <path d="M9 5h10v10M19 5L6 18" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
}

export const Icon = ({ name, className }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {PATHS[name]}
  </svg>
)
