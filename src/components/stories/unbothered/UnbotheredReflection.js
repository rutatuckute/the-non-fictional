"use client"

import * as React from "react"

import { Glyph } from "../../redesign/FieldKey"
import postStyles from "../../../styles/blog-post.module.css"
import actionStyles from "../../../styles/site-action.module.css"
import { mountUnbothered } from "./mount"
import styles from "./unbothered.module.css"

// "Unbothered", a reflection. It opens inside the drawing: one canvas behind
// the poem, two escalators that never stop, a speech bubble the reader follows
// from a stranger to an earbud case, into a brain, out as a smile, and at the
// end the escalators bending into that smile. Scroll decides where you are;
// the clock decides how things move (mount.js).
//
// Two views: Unfold (the story) and Whole poem (the text in one column, small
// live drawings beside it). Both are in the server's HTML; the one not shown
// is hidden, so the poem is read once. Without JavaScript, with reduced
// motion, or at /unbothered/#poem, the page opens on the whole poem.
//
// The words are the body's, as typed into the panel:
//   intro                 when, e.g. "January 2026"
//   <!--step:poem-->      the poem, one paragraph per stanza, a line per line;
//                         <mark>…</mark> for the highlighted words
//   <!--step:place-->     "Charing Cross, London"
//   <!--step:notebook-->  the date on the notebook page
// The drawings follow this poem's stanzas, grouped as below.

const ASSETS = Object.fromEntries(
  ["brain", "brainink", "dot", "dotme", "bud", "other"].map(name => [
    name,
    `/images/stories/unbothered/${name}.webp`,
  ]),
)

// Stanzas read together, in order; each group is one step of the story. The
// last stanza is the ending, always in her drawn handwriting.
const GROUPS = [[0, 1], [2], [3], [4, 5], [6], [7, 8], [9, 10]]
const ENDING = 11
// "Damn right." is set large in Unfold.
const BIG = 5
// Where the small drawings sit between stanzas on a phone: before group n
// (and the crowd before the ending).
const INLINE = { 0: "cross", 2: "case", 5: "map" }

const text = html =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim()
const stanzasOf = html =>
  [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(match =>
    match[1]
      .split(/\n|<br\s*\/?>/)
      .map(line => line.trim())
      .filter(Boolean),
  )

const Stanza = ({ lines, big }) =>
  big ? (
    <p className={styles.big} dangerouslySetInnerHTML={{ __html: lines.join(" ") }} />
  ) : (
    <p>
      {lines.map((line, i) => (
        <span key={i} dangerouslySetInnerHTML={{ __html: line }} />
      ))}
    </p>
  )

const Group = ({ stanzas, group }) =>
  group.map(n => <Stanza key={n} lines={stanzas[n] || []} big={n === BIG} />)

// The ending, as words: read by screen readers, shown when there is no
// drawing to read it from.
const Ending = ({ lines }) => (
  <span className={styles.sr}>
    {lines.map((line, i) => (
      <React.Fragment key={i}>
        {i ? <br /> : null}
        <span dangerouslySetInnerHTML={{ __html: line }} />
      </React.Fragment>
    ))}
  </span>
)

const UnbotheredReflection = ({ intro = "", steps = [], names = [], title, form = "Reflection" }) => {
  const step = name => steps[names.indexOf(name)] ?? ""
  const stanzas = stanzasOf(step("poem") || steps[0] || "")
  const count = stanzas.reduce((sum, lines) => sum + lines.length, 0)
  const ending = stanzas[ENDING] || []
  const root = React.useRef(null)

  React.useEffect(() => mountUnbothered(root.current, ASSETS), [])

  return (
    <div ref={root} className={styles.root} data-view="story" suppressHydrationWarning>
      <div className={styles.lane}>
        <canvas className={styles.canvas} data-u="canvas" aria-hidden="true" />
      </div>

      <div className={styles.view}>
        <div role="group" aria-label="How to read it">
          <button type="button" data-to="story" aria-pressed="true">
            <span>Unfold</span>
          </button>
          <button type="button" data-to="poem" aria-pressed="false">
            <span>Whole poem</span>
          </button>
        </div>
      </div>

      <div className={styles.t}>
        <p className={styles.k}>{text(intro)}</p>
        <h1 className={styles.title} itemProp="headline">
          {title}
        </h1>
        <dl className={styles.facts}>
          <div>
            <dt className={styles.k}>Form</dt>
            <dd className={styles.f}>
              <svg className={postStyles.mark} viewBox="-10 -10 20 20" width="14" height="14" aria-hidden="true">
                <Glyph format="reflection" />
              </svg>
              {form}
            </dd>
          </div>
          <div>
            <dt className={styles.k}>Length</dt>
            <dd>{count} lines</dd>
          </div>
          <div>
            <dt className={styles.k}>Place</dt>
            <dd>{text(step("place"))}</dd>
          </div>
          <div>
            <dt className={styles.k}>Notebook</dt>
            <dd>
              <button className={styles.nbo} type="button" data-u="notebook-open" aria-haspopup="dialog">
                {text(step("notebook"))}
              </button>
            </dd>
          </div>
        </dl>
      </div>

      <button
        className={styles.case}
        type="button"
        data-u="case"
        aria-label="Open or close the earbud case"
        aria-pressed="true"
      />

      {/* Unfold: one step per screen, the drawing behind. */}
      <div className={styles.unfold} data-u="unfold">
        <i className={styles.cross} data-u="cross" />
        {GROUPS.map((group, i) => (
          <div key={i} className={`${styles.v} ${i ? styles.p : styles.one} ${i === 1 ? styles.near : ""}`} data-u="stanza">
            <Group stanzas={stanzas} group={group} />
          </div>
        ))}
        <div className={styles.tail}>
          <p className={styles.sr}>{ending.map(text).join(" ")}</p>
        </div>
      </div>

      {/* Whole poem: the text in one column, the drawings beside it (between
          the stanzas on a phone). */}
      <div className={styles.poem} id="poem" data-u="poem" hidden suppressHydrationWarning>
        <div>
          {GROUPS.map((group, i) => (
            <React.Fragment key={i}>
              {INLINE[i] ? <i className={styles.in} data-d={INLINE[i]} /> : null}
              <div className={styles.q} data-u="verse">
                <Group stanzas={stanzas} group={group} />
              </div>
            </React.Fragment>
          ))}
          <i className={styles.in} data-d="crowd" />
          <div className={styles.q} data-u="verse">
            <p className={styles.hand} data-d="hand">
              <Ending lines={ending} />
            </p>
          </div>
        </div>
        <div className={styles.art} aria-hidden="true">
          <i data-d="cross" />
          <i data-d="case" />
          <i data-d="map" />
          <i data-d="crowd" />
        </div>
      </div>

      <div className={styles.foot}>
        <button className={`${actionStyles.action} ${styles.other}`} type="button" data-u="other">
          Read the whole poem
        </button>
      </div>

      <dialog className={styles.dialog} data-u="notebook" aria-label="Notebook page">
        <button type="button">Close</button>
        <img
          src="/images/stories/unbothered/notebook.webp"
          width="1350"
          height="1672"
          loading="lazy"
          decoding="async"
          alt={`The handwritten notebook page of ${text(step("notebook"))}, with the first draft of the poem and its drawings, held in one hand`}
        />
      </dialog>
    </div>
  )
}

export default UnbotheredReflection
