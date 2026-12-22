"use client"

import * as React from "react"

import { site } from "../../../lib/site"
import { draw, paintEnding, prepareArt } from "./art"
import styles from "./unbothered.module.css"

// "Unbothered", a reflection: the poem read in scenes, its drawings drawn as
// the reader scrolls, or all at once as the full poem beside its drawings.
//
// The words are the body's, as typed into the panel:
//   intro            "when, place", e.g. "January 2026, London"
//   <!--step:poem-->   the poem, one paragraph per stanza, a line per line;
//                      <mark>…</mark> for the highlighted words
//   <!--step:place-->  the side note: the place, then what it is
// The drawings are code (art.js) and follow this poem's thirteen stanzas.
//
// Nothing moves on its own: scrolling moves the drawings, and Play is the
// reader's choice (it stops at any touch, key or scroll). With reduced motion
// the piece opens on the full poem.

const END = 48
// Where each scene starts on the timeline, and the stanzas it sets.
const STARTS = [0, 6.65, 12.28, 18.55, 23.2, 27.18, 33.78, 40.46]
// Where a scene button takes the reader: each scene's drawing, settled.
const POINTS = [0, 9.95, 16.9, 22.45, 25.9, 31.9, 36.4, END]
const NAMES = [
  "Two riders pass on crossing escalators.",
  "An earbud case opens and closes. The speech bubble travels on.",
  "The unheard words enter the brain. A neuron fires.",
  "A small check-shaped smile emerges.",
  "The smile turns lipstick red.",
  "A red dot traces a looping thought back to the brain.",
  "A lightbulb lights up.",
  "The red rider replies with a smile while the crowd passes by.",
]
// The full poem: stanzas beside the frame that draws them.
const GROUPS = [
  {
    stanzas: [0, 1],
    frame: 1.05,
    label:
      "Two dots pass on crossing escalators. One has an unreadable speech bubble.",
  },
  { stanzas: [2], frame: 9.96, label: "The open Jabra case and two earbuds." },
  { stanzas: [3], frame: 16.9, label: "A spark above the brain." },
  {
    stanzas: [4, 5, 6],
    frame: 25.9,
    label: "A lipstick-red check-shaped smile.",
  },
  {
    stanzas: [7, 8],
    frame: 32.36,
    label: "A thought loops back to the brain.",
  },
  { stanzas: [9, 10], frame: 36.39, label: "The loop leads to a lightbulb." },
]
const COLOURS = { ground: "#11100f", line: "#eee8df", lipstick: "#f15c50" }

const limit = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n))
const lerp = (a, b, u) => a + (b - a) * u
const smooth = (a, b, n) => {
  const p = limit((n - a) / (b - a))
  return p * p * (3 - 2 * p)
}
const sceneOf = t => {
  const i = [...STARTS.slice(1), END + 1].findIndex(x => x > t)
  return i < 0 ? STARTS.length - 1 : i
}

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

const Lines = ({ lines }) => (
  <p>
    {lines.map((line, i) => (
      <span key={i} dangerouslySetInnerHTML={{ __html: line }} />
    ))}
  </p>
)

const ReflectionMark = () => (
  <svg
    className={styles.mark}
    width="19"
    height="16"
    viewBox="0 0 19 16"
    aria-hidden="true"
  >
    <path stroke="currentColor" strokeWidth="1.8" d="M1 5h17M3.5 10h12" />
  </svg>
)

const Intro = ({ when, place, title, count, heading = true, children }) => (
  <div className={styles.intro}>
    <div className={styles.dateline}>
      {when}
      {place ? (
        <>
          {" "}
          <span>in</span> {place}
        </>
      ) : null}
    </div>
    <div className={styles.label}>
      <ReflectionMark /> Reflection
    </div>
    {heading ? (
      <h1 className={styles.title}>{title}</h1>
    ) : (
      <p className={styles.title}>{title}</p>
    )}
    <div className={styles.by}>
      <span>{site.author.name}</span>
      <span>{count} lines</span>
    </div>
    {children}
  </div>
)

const Note = ({ note }) =>
  note.subject ? (
    <aside className={styles.note}>
      <div className={styles.label}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 10a7 7 0 1 1 14 0c0 5-7 11-7 11s-7-6-7-11Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
        Place
      </div>
      <div className={styles.subject}>{note.subject}</div>
      {note.sub ? <div className={styles.sub}>{note.sub}</div> : null}
    </aside>
  ) : null

// The words on the stage for each scene: which stanzas, split where.
const Panel = ({ scene, stanzas, intro, note }) => {
  const lines = (n, from = 0, to) => (
    <Lines lines={(stanzas[n] || []).slice(from, to)} />
  )
  const sides = [
    [
      <>
        {intro}
        {lines(0)}
        {lines(1)}
      </>,
      <Note note={note} />,
    ],
    [lines(2, 0, 1), lines(2, 1)],
    [lines(3, 0, 3), lines(3, 3)],
    [lines(4), lines(5)],
    [lines(6, 0, 1), lines(6, 1)],
    [
      <>
        {lines(7)}
        {lines(8)}
      </>,
      null,
    ],
    [lines(9), lines(10)],
    [null, null],
  ][scene]
  return (
    <>
      <div className={styles.first}>{sides[0]}</div>
      <div className={styles.second}>{sides[1]}</div>
    </>
  )
}

const PlayIcon = () => (
  <>
    <svg className={styles.run} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5 3l11 7-11 7Z" />
    </svg>
    <svg className={styles.pause} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M5 3h3v14H5zM12 3h3v14h-3z" />
    </svg>
  </>
)

const UnbotheredReflection = ({
  intro = "",
  steps = [],
  names = [],
  title,
}) => {
  const [whenLine, poemHtml, placeHtml] = [
    text(intro),
    steps[names.indexOf("poem")] ?? steps[0] ?? "",
    steps[names.indexOf("place")] ?? "",
  ]
  const comma = whenLine.lastIndexOf(",")
  const when = comma < 0 ? whenLine : whenLine.slice(0, comma)
  const place = comma < 0 ? "" : whenLine.slice(comma + 1).trim()
  const stanzas = React.useMemo(() => stanzasOf(poemHtml), [poemHtml])
  const count = stanzas.reduce((n, stanza) => n + stanza.length, 0)
  const [subject = "", sub = ""] = stanzasOf(placeHtml).flat().map(text)
  const note = { subject, sub }

  const [mode, setMode] = React.useState("scenes")
  const [art, setArt] = React.useState(null)
  const [scene, setScene] = React.useState(0)
  const [finished, setFinished] = React.useState(false)
  const [playing, setPlaying] = React.useState(false)
  const root = React.useRef(null)
  const track = React.useRef(null)
  const canvas = React.useRef(null)
  const parts = React.useRef(null)
  const seek = React.useRef(null)
  const control = React.useRef(null)

  // Reduced motion, or a link to #poem, opens on the full poem.
  React.useEffect(() => {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      location.hash === "#poem"
    )
      setMode("full")
  }, [])

  // The plates are drawn once, when the fonts and the two shading images are in.
  React.useEffect(() => {
    let live = true
    const load = key =>
      new Promise((resolve, reject) => {
        const image = new Image()
        image.onload = () => resolve([key, image])
        image.onerror = reject
        image.src = `/images/stories/unbothered/${key}.png`
      })
    Promise.all([document.fonts.ready, load("bud"), load("other")])
      .then(
        ([, ...images]) =>
          live && setArt(prepareArt(COLOURS, Object.fromEntries(images))),
      )
      .catch(() => live && setMode("full"))
    return () => {
      live = false
    }
  }, [])

  // Scenes: the scroll through the track is the timeline.
  React.useEffect(() => {
    if (mode !== "scenes" || !art) return
    const box = root.current
    const ctx = canvas.current.getContext("2d")
    const small = matchMedia("(max-width: 800px)")
    let position = 0
    let previous = scrollY
    let geo = { distance: 1, top: 0 }
    let frame = 0
    let pending = 0
    let clock = 0
    let isPlaying = false
    let shown = -1
    let ended = false

    const toY = t => geo.top + (limit(t, 0, END) / END) * geo.distance
    const toT = y => limit((y - geo.top) / geo.distance) * END

    const measure = () => {
      // The stage pins under the masthead, so the drawings hold still as it
      // scrolls away.
      const top = box.getBoundingClientRect().top + scrollY
      box.style.setProperty("--nav", `${Math.round(top)}px`)
      const h = innerHeight
      geo = {
        top: 0,
        distance: Math.max(1, track.current.offsetHeight - (h - top)),
        width: track.current.clientWidth,
        height: h - top - (innerWidth <= 665 ? 81 : 52),
        small: small.matches,
      }
      previous = scrollY
      render(toT(scrollY))
    }

    // Where the drawing sits for this moment, so it fits the gaps in the verse.
    const compose = t => {
      const { width: w, height, small: phone } = geo
      const i = sceneOf(t)
      if (shown !== i) {
        shown = i
        setScene(i)
      }
      const end = t >= 47.76
      if (end !== ended) {
        ended = end
        setFinished(end)
      }
      const a = i === 0 ? 1 : smooth(STARTS[i], STARTS[i] + 0.26, t)
      const b = i === 7 ? 1 : 1 - smooth(STARTS[i + 1] - 0.26, STARTS[i + 1], t)
      const low = isPlaying ? 0.16 : 0.6
      parts.current.style.opacity = String(low + (1 - low) * Math.min(a, b))
      let cx = 0.5
      let cy = 0.5
      let size = 0.45
      const move = (at, x, y, span, window = 0.85) => {
        const u = smooth(at - window, at + window, t)
        cx = lerp(cx, x, u)
        cy = lerp(cy, y, u)
        size = lerp(size, span, u)
      }
      if (phone) {
        size = 0.89
        cy = 0.447
        move(6.65, 0.5, 0.49, 0.97)
        move(12.28, 0.5, 0.5, 0.96)
        move(18.55, 0.5, 0.51, 0.95)
        move(27.18, 0.5, 0.456, 0.94)
        move(33.78, 0.5, 0.441, 0.96)
        move(40.46, 0.5, 0.483, 1)
      } else {
        cx = 0.607
        size = 0.411
        move(6.65, 0.5, 0.49, 0.46)
        move(12.28, 0.5, 0.51, 0.42)
        move(18.55, 0.518, 0.5, 0.416)
        move(23.2, 0.5, 0.49, 0.48)
        move(27.18, 0.674, 0.5, 0.482)
        move(32.83, 0.515, 0.5, 0.424, 1.1)
        move(40.46, 0.5, 0.484, 0.63, 1.25)
      }
      const cap = phone
        ? 0.34 + 0.05 * smooth(5.8, 7.5, t) + 0.52 * smooth(39.4, 41.5, t)
        : 0.779 - 0.189 * smooth(5.7, 7.6, t) * (1 - smooth(11.6, 13.2, t))
      const drawn = Math.min(w * size, (height * cap * 760) / 590)
      const style = canvas.current.style
      style.width = `${drawn}px`
      style.left = `${w * cx - drawn / 2}px`
      style.top = `${height * cy}px`
      style.transform = "translateY(-50%)"
    }

    const render = t => {
      if (!geo.width) return
      position = limit(t, 0, END)
      compose(position)
      draw(ctx, art, position)
      const name = NAMES[sceneOf(position)]
      if (canvas.current.getAttribute("aria-label") !== name) {
        canvas.current.setAttribute("aria-label", name)
        seek.current.setAttribute("aria-valuetext", name)
      }
      seek.current.value = String(position)
      seek.current.style.setProperty("--pct", `${(position / END) * 100}%`)
    }

    const setPlay = value => {
      isPlaying = value
      setPlaying(value)
    }
    const pause = () => {
      if (!isPlaying) return
      setPlay(false)
      clock = 0
      cancelAnimationFrame(frame)
      frame = 0
    }
    const travel = t => {
      scrollTo(0, Math.round(toY(t)))
      previous = scrollY
      render(t)
    }
    const tick = now => {
      if (!isPlaying) return
      const delta = clock ? Math.min(0.08, (now - clock) / 1000) : 0
      clock = now
      travel(Math.min(END, position + delta))
      if (position >= END) pause()
      else frame = requestAnimationFrame(tick)
    }
    const play = () => {
      if (isPlaying) return pause()
      if (position >= END - 0.03) travel(0)
      setPlay(true)
      clock = 0
      frame = requestAnimationFrame(tick)
    }
    control.current = { play, pause, travel, position: () => position }

    const onScroll = () => {
      if (Math.abs(scrollY - previous) < 0.4) return
      previous = scrollY
      if (isPlaying) pause()
      if (!pending)
        pending = requestAnimationFrame(() => {
          pending = 0
          if (!isPlaying) render(toT(scrollY))
        })
    }
    const onTouch = event => {
      if (isPlaying && !event.target.closest("button")) pause()
    }
    const onKey = event => {
      if (
        event.target.closest("button,a,input,select,textarea") ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
      )
        return
      const rect = track.current.getBoundingClientRect()
      if (rect.top > innerHeight || rect.bottom < 0) return
      if (event.code === "Space") {
        event.preventDefault()
        play()
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault()
        pause()
        const next = sceneOf(position) + (event.key === "ArrowRight" ? 1 : -1)
        travel(POINTS[limit(next, 0, POINTS.length - 1)])
      } else if (
        [
          "Escape",
          "ArrowUp",
          "ArrowDown",
          "Home",
          "End",
          "PageDown",
          "PageUp",
        ].includes(event.key)
      )
        pause()
    }
    const onHidden = () => document.hidden && pause()
    const onResize = () => {
      pause()
      measure()
    }

    measure()
    addEventListener("scroll", onScroll, { passive: true })
    for (const type of ["wheel", "touchstart", "pointerdown"])
      addEventListener(type, onTouch, { passive: true })
    addEventListener("keydown", onKey)
    addEventListener("resize", onResize)
    document.addEventListener("visibilitychange", onHidden)
    const fonts = () => measure()
    document.fonts?.addEventListener?.("loadingdone", fonts)
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(pending)
      removeEventListener("scroll", onScroll)
      for (const type of ["wheel", "touchstart", "pointerdown"])
        removeEventListener(type, onTouch)
      removeEventListener("keydown", onKey)
      removeEventListener("resize", onResize)
      document.removeEventListener("visibilitychange", onHidden)
      document.fonts?.removeEventListener?.("loadingdone", fonts)
      control.current = null
      setPlaying(false)
    }
  }, [mode, art])

  // The full poem: each group's drawing as a still, the ending recomposed.
  React.useEffect(() => {
    if (mode !== "full" || !art) return
    for (const still of root.current.querySelectorAll("canvas[data-frame]"))
      draw(still.getContext("2d"), art, Number(still.dataset.frame))
    paintEnding(root.current.querySelector("canvas[data-last]"), art)
  }, [mode, art])

  const choose = next => {
    control.current?.pause()
    setMode(next)
    setScene(0)
    setFinished(false)
    scrollTo(0, 0)
  }

  const reader = (
    <div id={styles.reader} role="group" aria-label="Poem controls">
      <div className={styles.looks}>
        <button
          type="button"
          aria-pressed={mode === "scenes"}
          onClick={() => choose("scenes")}
        >
          Scenes
        </button>
        <button
          type="button"
          aria-pressed={mode === "full"}
          onClick={() => choose("full")}
        >
          Full poem
        </button>
      </div>
      <div className={`${styles.way} ${finished ? styles.finished : ""}`}>
        <div className={styles.dots} role="group" aria-label="Jump to a scene">
          {POINTS.map((t, i) => (
            <button
              key={t}
              type="button"
              aria-label={`${i + 1} · ${NAMES[i]}`}
              title={NAMES[i]}
              aria-current={scene === i ? "step" : "false"}
              onClick={() => {
                control.current?.pause()
                control.current?.travel(t)
              }}
            />
          ))}
        </div>
        <button
          type="button"
          id={styles.readAll}
          onClick={() => choose("full")}
        >
          Read the full poem
        </button>
      </div>
      <div className={styles.buttons}>
        <button
          type="button"
          id={styles.play}
          onClick={() => control.current?.play()}
          disabled={!art}
        >
          <PlayIcon />
          <span>{playing ? "Pause" : finished ? "Replay" : "Play"}</span>
        </button>
      </div>
    </div>
  )

  const modeClass = mode === "full" ? styles.static : styles.scenes

  return (
    <div
      ref={root}
      className={`${styles.root} ${modeClass} ${styles.accents} ${playing ? styles.playing : ""}`}
      data-ready={art ? "true" : "false"}
    >
      <div className={styles.page}>
        <div className={styles.article}>
          {mode === "full" ? (
            <Intro when={when} place={place} title={title} count={count}>
              {reader}
            </Intro>
          ) : (
            <h1 className={styles.hidden}>{title}</h1>
          )}

          {mode === "scenes" ? (
            <div className={styles.track} ref={track}>
              <div className={styles.stage}>
                <input
                  ref={seek}
                  id={styles.seek}
                  type="range"
                  min="0"
                  max={END}
                  step=".05"
                  defaultValue="0"
                  aria-label="Move through the drawings"
                  onInput={event => {
                    control.current?.pause()
                    control.current?.travel(Number(event.currentTarget.value))
                  }}
                />
                <canvas
                  ref={canvas}
                  id={styles.scene}
                  width="1520"
                  height="1180"
                  role="img"
                  aria-label={NAMES[0]}
                />
                <div
                  id={styles.parts}
                  ref={parts}
                  data-scene={scene}
                  aria-hidden="true"
                >
                  <Panel
                    scene={scene}
                    stanzas={stanzas}
                    note={note}
                    intro={
                      <Intro
                        when={when}
                        place={place}
                        title={title}
                        count={count}
                        heading={false}
                      />
                    }
                  />
                </div>
                {reader}
              </div>
              {/* The poem itself, for whoever is not reading the stage. */}
              <div className={styles.hidden}>
                {stanzas.map((lines, i) => (
                  <Lines key={i} lines={lines} />
                ))}
              </div>
              <div className={styles.tail} />
            </div>
          ) : (
            <div className={styles.verse}>
              <div className={`${styles.column} ${styles.one}`}>
                {GROUPS.slice(0, 3).map((group, i) => (
                  <Group
                    key={i}
                    index={i}
                    group={group}
                    stanzas={stanzas}
                    note={i === 0 ? note : null}
                  />
                ))}
              </div>
              <div className={`${styles.column} ${styles.two}`}>
                {GROUPS.slice(3).map((group, i) => (
                  <Group
                    key={i}
                    index={i + 3}
                    group={group}
                    stanzas={stanzas}
                  />
                ))}
                <div className={styles.ending}>
                  {stanzas.slice(11).map((lines, i) => (
                    <Lines key={i} lines={lines} />
                  ))}
                </div>
                <canvas
                  className={`${styles.still} ${styles.last}`}
                  data-last
                  width="1300"
                  height="1120"
                  aria-hidden="true"
                />
              </div>
            </div>
          )}
        </div>
        {mode === "full" ? (
          <div className={styles.after}>
            <div className={styles.endactions}>
              <button type="button" onClick={() => choose("scenes")}>
                Read in scenes
              </button>
              <a href="/blog/">All writings</a>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

const Group = ({ index, group, stanzas, note }) => (
  <section id={styles[`g${index}`]}>
    {note ? <Note note={note} /> : null}
    <div className={styles.lines}>
      {group.stanzas.map(n =>
        stanzas[n] ? <Lines key={n} lines={stanzas[n]} /> : null,
      )}
    </div>
    <canvas
      className={styles.still}
      width="1140"
      height="885"
      data-frame={group.frame}
      role="img"
      aria-label={group.label}
    />
  </section>
)

export default UnbotheredReflection
