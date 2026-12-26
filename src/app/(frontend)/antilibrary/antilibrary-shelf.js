"use client"

import * as React from "react"
import Link from "next/link"

import { Icon, monthYear, newestFirst, plain, Rich, THEMES, TYPES, typeName } from "../../../components/antilibrary/text"
import Masthead from "../../../components/masthead"
import SiteFooter from "../../../components/site-footer"
import styles from "../../../styles/antilibrary.module.css"

// Every (Anti)library entry as a book on one shelf. A book opens in place,
// one at a time; the newest is open on arrival unless the address names
// another (/antilibrary/#reason).

// From this many books, the groups move closer while one is open.
const CROWDED_FROM = 10
const PAGE_MAX = 960
const SPINE_MIN = 30
const GAP = 6
const GROUP_GAP = 14
const EASE = { duration: 600, easing: "cubic-bezier(.3,.7,.2,1)" }

const ownText = entry => Boolean(entry.body || entry.thoughts.length)

// How big a spine is. Entries with the author's own words stand taller; the
// rest vary a little, always the same way for the same title.
const spineSize = entry => {
  if (entry.type === "note") return { w: 84, h: 480, t: 31 }
  if (ownText(entry)) return { w: 72, h: 430, t: 27 }
  const n = [...entry.title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
  const [w, dw] = { article: [56, 8], book: [84, 24], film: [58, 20], music: [54, 6] }[entry.type]
  return {
    w: w + (n % dw),
    h: Math.max(300 + (n % 90), Math.round(entry.title.length * 8.6) + 84),
    t: 20,
  }
}

// Theme is where a book stands. Within a group, newest first.
const GROUPINGS = {
  Theme: { of: entry => entry.theme, order: THEMES },
  Type: { of: entry => TYPES[entry.type], order: Object.values(TYPES) },
  // Newest year first.
  Date: { of: entry => entry.date.slice(0, 4), order: null },
}

const arranged = (entries, by) => {
  const { of, order } = GROUPINGS[by]
  const rank = entry => {
    const at = order ? order.indexOf(of(entry)) : 0
    return at < 0 ? order.length : at
  }
  const sorted = [...entries].sort((a, b) => rank(a) - rank(b) || newestFirst(a, b))
  return sorted.map((entry, i) => ({
    entry,
    group: of(entry),
    first: !i || of(sorted[i - 1]) !== of(entry),
  }))
}

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const isPile = () => window.matchMedia("(max-width: 1159px)").matches

const Paragraphs = ({ list }) =>
  list.map((paragraph, i) => (
    <p key={i}>
      <Rich text={paragraph} accent={styles.accent} />
    </p>
  ))

const Shut = ({ onClose }) => (
  <button type="button" className={styles.shut} aria-label="Put it back on the shelf" onClick={onClose}>
    <Icon name="close" className={styles.icon} />
  </button>
)

const Kind = ({ entry }) => (
  <p className={`${styles.label} ${styles.kind}`}>
    <b>{typeName(entry)}</b>
    {entry.source ? ` · ${entry.source}` : ""} · {monthYear(entry.date)}
  </p>
)

const ReadIt = ({ entry }) => (
  <a className={`${styles.link} ${styles.source}`} href={entry.url}>
    Read it on {entry.source} <Icon name="out" className={styles.icon} />
  </a>
)

// The page that slides out beside the spine.
const Leaf = ({ entry, open, onClose }) => {
  const shared = { id: `page-${entry.id}`, inert: !open }

  if (entry.body) {
    return (
      <article className={`${styles.leaf} ${styles.spread}`} {...shared}>
        <header>
          <Kind entry={entry} />
          <h2 className={styles.heading}>
            <Rich text={entry.title} accent={styles.accent} />
          </h2>
        </header>
        {entry.drawing ? (
          // eslint-disable-next-line @next/next/no-img-element -- a transparent drawing kept as drawn
          <img className={styles.drawing} src={entry.drawing.src} alt={entry.drawing.alt} />
        ) : null}
        <div className={styles.noteText}>
          <div>
            <Paragraphs list={entry.body.before} />
          </div>
          <div className={styles.after}>
            <Paragraphs list={entry.body.after} />
          </div>
        </div>
        <Shut onClose={onClose} />
      </article>
    )
  }

  if (entry.thoughts.length) {
    return (
      <article className={`${styles.leaf} ${styles.spread}`} {...shared}>
        <header>
          <Kind entry={entry} />
          <h2 className={styles.heading}>
            <Rich text={entry.title} accent={styles.accent} />
          </h2>
        </header>
        <div className={styles.about}>
          {entry.standfirst ? <p className={styles.standfirst}>{entry.standfirst}</p> : null}
          {entry.author ? <p className={styles.label}>{entry.author}</p> : null}
        </div>
        <figure className={styles.thoughts}>
          <figcaption className={`${styles.label} ${styles.thoughtsHead}`}>
            <Icon name="note" className={styles.icon} />
            Thoughts
          </figcaption>
          <blockquote className={styles.thoughtsText}>
            <Paragraphs list={entry.thoughts} />
          </blockquote>
        </figure>
        <ReadIt entry={entry} />
        <Shut onClose={onClose} />
      </article>
    )
  }

  return (
    <article className={`${styles.leaf} ${styles.plain}`} {...shared}>
      <Kind entry={entry} />
      <h2 className={styles.heading}>
        <Rich text={entry.title} accent={styles.accent} />
      </h2>
      {entry.author ? <p className={styles.by}>{entry.author}</p> : null}
      <ReadIt entry={entry} />
      <Shut onClose={onClose} />
    </article>
  )
}

const Book = ({ entry, group, first, open, onToggle, onClose }) => {
  const size = spineSize(entry)
  return (
    <li
      className={styles.item}
      data-id={entry.id}
      data-type={entry.type}
      data-first={first ? "" : undefined}
      data-open={open ? "" : undefined}
      data-plain={ownText(entry) ? undefined : ""}
      style={{ "--w": `${size.w}px`, "--h": `${size.h}px`, "--t": `${size.t}px` }}
    >
      <div className={styles.vol}>
        <button
          type="button"
          className={styles.spine}
          aria-expanded={open}
          aria-controls={`page-${entry.id}`}
          aria-label={`${typeName(entry)}: ${plain(entry.title).replace(/\.$/, "")}. ${entry.theme}.`}
          onClick={() => onToggle(entry.id)}
        >
          <span className={styles.spineTitle}>
            <Rich text={entry.title} />
          </span>
          <Icon name={entry.type} className={`${styles.icon} ${styles.spineIcon}`} />
        </button>
        <Leaf entry={entry} open={open} onClose={() => onClose(entry.id)} />
      </div>
      {first ? (
        <p className={styles.group} aria-hidden="true">
          {group}
        </p>
      ) : null}
    </li>
  )
}

// The address follows the open book, without adding a step to the history.
const address = id => {
  const url = `${window.location.pathname}${window.location.search}${id ? `#${id}` : ""}`
  window.history.replaceState(window.history.state, "", url)
}

const AntilibraryShelf = ({ entries }) => {
  const [by, setBy] = React.useState("Theme")
  const [open, setOpen] = React.useState(entries[0]?.id ?? null)
  const shelf = React.useRef(null)
  // What a change has to animate from, measured before React moves anything.
  const pending = React.useRef(null)
  const settleTimer = React.useRef(null)

  const books = React.useMemo(() => arranged(entries, by), [entries, by])
  const known = React.useCallback(id => entries.some(entry => entry.id === id), [entries])

  // The open page takes what is left once the other books are pressed
  // together, up to PAGE_MAX.
  const fit = React.useCallback(() => {
    const node = shelf.current
    if (!node) return
    const groups = node.querySelectorAll("[data-first]").length
    const room =
      node.clientWidth - (entries.length - 1) * (SPINE_MIN + GAP) - Math.max(groups - 1, 0) * GROUP_GAP
    node.style.setProperty("--page-room", `${Math.min(PAGE_MAX, room)}px`)
  }, [entries.length])

  // Nothing slides on first load or while the window is resized.
  const settle = React.useCallback(() => {
    const node = shelf.current
    if (!node) return
    node.setAttribute("data-settling", "")
    fit()
    window.clearTimeout(settleTimer.current)
    settleTimer.current = window.setTimeout(() => node.removeAttribute("data-settling"), 150)
  }, [fit])

  const openEntry = React.useCallback(
    (id, { animate = true } = {}) => {
      const node = shelf.current
      pending.current =
        animate && node && !still()
          ? {
              kind: "open",
              before: new Map(
                [...node.children].map(el => [el.dataset.id, el.firstElementChild.offsetHeight]),
              ),
            }
          : null
      setOpen(id)
      address(id)
    },
    [],
  )

  const choose = React.useCallback(
    next => {
      if (next === by) return
      const node = shelf.current
      pending.current =
        node && !still()
          ? {
              kind: "arrange",
              before: new Map([...node.children].map(el => [el.dataset.id, el.getBoundingClientRect()])),
            }
          : null
      setBy(next)
    },
    [by],
  )

  // On arrival: open what the address names, without sliding.
  React.useLayoutEffect(() => {
    settle()
    const fromHash = decodeURIComponent(window.location.hash.slice(1))
    if (known(fromHash)) {
      setOpen(fromHash)
      window.requestAnimationFrame(() => {
        shelf.current?.querySelector(`[data-id="${CSS.escape(fromHash)}"]`)?.scrollIntoView({ block: "nearest" })
      })
    }
    const onResize = () => settle()
    const onHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (known(id)) openEntry(id)
    }
    window.addEventListener("resize", onResize)
    window.addEventListener("hashchange", onHash)
    return () => {
      window.removeEventListener("resize", onResize)
      window.removeEventListener("hashchange", onHash)
      window.clearTimeout(settleTimer.current)
    }
  }, [known, openEntry, settle])

  // After React has moved things: size the open page, then animate from
  // what was measured. Width is a CSS transition; height is animated here,
  // because height: auto cannot be transitioned in every browser.
  React.useLayoutEffect(() => {
    fit()
    const node = shelf.current
    const job = pending.current
    pending.current = null
    if (!node || !job) return

    const items = [...node.children]
    if (job.kind === "open") {
      items.forEach(el => {
        const vol = el.firstElementChild
        const from = job.before.get(el.dataset.id)
        const to =
          isPile() && el.dataset.id === open
            ? vol.querySelector("article").offsetHeight + 8
            : vol.offsetHeight
        if (from !== undefined && from !== to) {
          vol.animate([{ height: `${from}px`, minHeight: 0 }, { height: `${to}px`, minHeight: 0 }], EASE)
        }
      })
    } else {
      items.forEach(el => {
        const was = job.before.get(el.dataset.id)
        if (!was) return
        const now = el.getBoundingClientRect()
        const x = was.left - now.left
        const y = was.bottom - now.bottom
        if (x || y) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], EASE)
      })
    }
  }, [open, by, fit])

  const toggle = id => openEntry(open === id ? null : id)

  // × returns focus to the spine, so a keyboard reader stays in place.
  const close = id => {
    openEntry(null)
    shelf.current?.querySelector(`[aria-controls="page-${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
  }

  const onKeyDown = event => {
    if (event.key !== "Escape") return
    const item = event.target.closest("[data-open]")
    if (item) close(item.dataset.id)
  }

  return (
    <div className={styles.root}>
      <Masthead activeSection="writings" />

      <main className={styles.main}>
        <Link className={styles.link} href="/blog/">
          <Icon name="back" className={styles.icon} /> Writings
        </Link>

        <header className={styles.nameplate}>
          <h1 className={styles.name}>
            (<span className={styles.initial}>A</span>nti)library
          </h1>
        </header>

        <div className={styles.arrange} role="group" aria-label="Arrange by">
          <span className={`${styles.label} ${styles.arrangeLabel}`} aria-hidden="true">
            Arrange by
          </span>
          {Object.keys(GROUPINGS).map(key => (
            <button type="button" key={key} aria-pressed={key === by} onClick={() => choose(key)}>
              {key}
            </button>
          ))}
        </div>

        {/* Esc, from anywhere inside the open book, puts it back. */}
        <ul
          className={styles.shelf}
          ref={shelf}
          data-crowded={open && entries.length >= CROWDED_FROM ? "" : undefined}
          onKeyDown={onKeyDown}
        >
          {books.map(({ entry, group, first }) => (
            <Book
              key={entry.id}
              entry={entry}
              group={group}
              first={first}
              open={open === entry.id}
              onToggle={toggle}
              onClose={close}
            />
          ))}
        </ul>
      </main>

      <SiteFooter />
    </div>
  )
}

export default AntilibraryShelf
