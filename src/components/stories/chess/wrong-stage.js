"use client"

import * as React from "react"
import miniBoards from "./mini-boards.json"

import { c, useNarrow } from "./parts"

// "When things go wrong" on one stage, as in the Part III prototype
// (data-stories chess-story/analysis/out/part3-prototype.html): the same marks are
// opponents, games and her own games in turn, and each step moves them instead of
// drawing a new chart. A big board in the story's own ivory and grey shrinks into
// one of a hundred small boards; the hundred play out and fold into dots; the dots
// regroup into the price, the clock, the ratings, her own games.
//
// The stage is a 600 × 600 drawing. Each mark ("atom") is a group translated to its
// place, holding a small board (its opacity `b`, its size `bs`) and a dot (its size
// `s`, round `r`, its role's colour). CSS carries every change, with a delay per mark.

export const VIEW = 600
export const ATOMS = 200
const MINI = 52

// roles, as the words' highlights name them (highlights.js)
//   crowd  ivory: did not lose, resigned      faint  grey: the rest that counts
//   dim    dark: the rest                     me     clay: hers
//   meHollow  clay ring: hers, played on and lost     you  green: the reader's
export const placement = fen => String(fen || "8/8/8/8/8/8/8/8").split(" ")[0]
export const parse = fen => {
  const out = []
  placement(fen).split("/").forEach((row, r) => {
    let f = 0
    for (const ch of row) {
      if (/\d/.test(ch)) f += Number(ch)
      else out.push([r, f++, ch])
    }
  })
  return out
}

// Known miniature positions share one raster atlas. New reader positions use
// a cached SVG fallback, without reconciling individual piece circles.
const miniImages = new Map()
const miniImage = (fen, flip) => {
  const key = `${placement(fen)}:${Boolean(flip)}`
  if (miniImages.has(key)) return miniImages.get(key)
  const q = MINI / 8
  const pieces = parse(fen).map(([r, f, ch]) => {
    const kind = ch.toLowerCase()
    const x = (flip ? 7 - f : f) * q + q / 2
    const y = (flip ? 7 - r : r) * q + q / 2
    const radius = q * (kind === "k" ? 0.42 : kind === "p" ? 0.26 : 0.34)
    const colour = ch === ch.toUpperCase() ? 'fill="#efe8dc"' : 'fill="#151413" stroke="#8d867b" stroke-width="0.6"'
    return `<circle cx="${x}" cy="${y}" r="${radius}" ${colour}/>`
  }).join("")
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${MINI}" height="${MINI}" viewBox="0 0 ${MINI} ${MINI}"><defs><pattern id="board" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#2b2927"/><path d="M0 0h6.5v6.5H0zM6.5 6.5H13V13H6.5z" fill="#3a3734"/></pattern></defs><rect width="${MINI}" height="${MINI}" fill="url(#board)"/>${pieces}</svg>`
  const uri = `data:image/svg+xml,${encodeURIComponent(svg)}`
  if (miniImages.size >= 512) miniImages.delete(miniImages.keys().next().value)
  miniImages.set(key, uri)
  return uri
}
const Mini = React.memo(function Mini({ fen, flip }) {
  const tile = miniBoards.positions[placement(fen)]
  if (tile) return (
    <g transform={flip ? `rotate(180 ${MINI / 2} ${MINI / 2})` : undefined} aria-hidden="true">
      <svg viewBox={`${tile[0]} ${tile[1]} ${miniBoards.cell} ${miniBoards.cell}`} width={MINI} height={MINI}
        style={{ width: MINI, height: MINI, overflow: "hidden", margin: 0, flex: "none" }}>
        <image href="/images/stories/chess/mini-boards.webp" width={miniBoards.width} height={miniBoards.height} />
      </svg>
    </g>
  )
  return <image width={MINI} height={MINI} href={miniImage(fen, flip)} aria-hidden="true" />
})

const Atom = React.memo(function Atom({ x, y, s, r, role, o, b, bs, fen, flip, delay, dot, pattern, title }) {
  const wait = `${delay}ms`
  return (
    <g className={c("ch-atom")} style={{ transform: `translate(${x}px, ${y}px)`, opacity: o, transitionDelay: wait }}>
      {title ? <title>{title}</title> : null}
      {fen ? (
        <g className={c("ch-atomBoard")} style={{ opacity: b, transform: `scale(${bs / MINI}) translate(${-MINI / 2}px, ${-MINI / 2}px)`, transitionDelay: wait }}>
          <Mini fen={fen} flip={flip} pattern={pattern} />
        </g>
      ) : null}
      <g className={c("ch-atomDot")} style={{ transform: `scale(${s})`, transitionDelay: wait }}>
        <rect x={-0.5} y={-0.5} width={1} height={1} rx={r} data-role={role} vectorEffect="non-scaling-stroke" data-dot={dot} />
      </g>
    </g>
  )
})

const HIDDEN = { x: VIEW / 2, y: VIEW / 2, s: 0, r: 0.5, role: "dim", o: 0, b: 0, bs: 50, delay: 0 }

// The big board: the author's game, ivory and grey, Chess.com's pieces.
const PIECE = letter => `/images/stories/chess/cc-${letter === letter.toUpperCase() ? "w" : "b"}${letter.toLowerCase()}.webp`
export const BOARD = { x: 60, y: 0, size: 480 }
const BigBoard = ({ fen, flip, at, cell, caption }) => {
  const q = BOARD.size / 8
  const [cx, cy] = cell
  const transform =
    at === "full"
      ? `translate(${BOARD.x}px, ${BOARD.y}px)`
      : at === "cell"
        ? `translate(${cx - 25}px, ${cy - 25}px) scale(${50 / BOARD.size})`
        : `translate(${BOARD.x + BOARD.size / 2 - 10}px, ${BOARD.y + BOARD.size / 2 - 10}px) scale(${20 / BOARD.size})`
  return (
    <>
      <g className={c("ch-bigBoard")} style={{ transform, opacity: at === "full" ? 1 : 0 }} aria-hidden="true">
        {Array.from({ length: 64 }, (_, i) => {
          const r = Math.floor(i / 8)
          const f = i % 8
          return <rect key={i} x={f * q} y={r * q} width={q} height={q} className={c((r + f) % 2 ? "ch-bigDark" : "ch-bigLight")} />
        })}
        {parse(fen).map(([r, f, ch]) => (
          <image key={`${r}${f}${ch}`} href={PIECE(ch)} x={(flip ? 7 - f : f) * q} y={(flip ? 7 - r : r) * q} width={q} height={q} />
        ))}
      </g>
      {/* (under the board by its own size: the caption keeps its size on the screen, so
          a board drawn small on a phone must not run into it) */}
      <text x={BOARD.x} y={BOARD.y + BOARD.size} dy="1.35em" className={c("ch-stageCaption")} data-on={at === "full" && caption ? "true" : "false"}>
        {caption}
      </text>
    </>
  )
}

// The stage's own words above the drawing, as Q1's charts (owner, 29 Nov: one legend,
// above every chart): a title, its keys as chips, a big number, and (only where a scene gives one, as Q3 does) a caption under the number.
// A scene whose numbers are drawn beside its marks (Q2's) says `noNum`: no room is kept
// for a big number it never shows.
// The scale of a chart of dots ("● = 1 player") is not a key: it stands under the
// chart, at its left (owner, 29 Nov). A head chip of tone "scale" is drawn there.
export const ScaleKey = ({ text, style }) => (
  <p className={c("ch-scaleKey", "ch-scaleFoot")} style={style} aria-hidden="true"><i />= {text}</p>
)
const HeadChip = ([tone, text]) => (
  <span key={tone + text} className={c("ch-ratingChip")} data-tone={tone}>
    {text}
  </span>
)
const Head = ({ head, num, cap }) => (
  <div className={c("ch-stageHead")}>
    <p className={c("ch-ratingTitle", "ch-stageTitle")}>
      {/* (a mark for the travelling dot, travellers.js, beside the title of her own games) */}
      {head?.dot ? <b className={c("ch-dotMark", "ch-dotInline")} data-dot={head.dot} /> : null}
      {head?.title}
      {/* the small line kept under every title, as Q1's, so the chips sit where Q1's do */}
      <span className={c("ch-ratingSub")}>{"\u00a0"}</span>
    </p>
    <div className={c("ch-ratingChips")} aria-hidden="true">
      {(head?.chips || []).filter(([tone]) => tone !== "scale").map(HeadChip)}
    </div>
    {head?.summary}
    {head?.noNum ? null : (
      <p className={c("ch-stageNum")} data-tone={num?.tone} data-on={num ? "true" : "false"} aria-live="polite">
        {num ? (
          <>
            {/* (each % smaller, as Q1's "63%") */}
            {String(num.n).split("%").flatMap((part, i) => (i ? [<span key={i} className={c("ch-stagePct")}>%</span>, part] : [part]))}
            {num.unit ? <small>{num.unit}</small> : null}
          </>
        ) : (
          " "
        )}
      </p>
    )}
    {cap === undefined ? null : (
      <p className={c("ch-stageCap")} data-on={cap ? "true" : "false"} aria-live="polite">
        {cap || " "}
      </p>
    )}
  </div>
)

// The camera: each scene says which part of the drawing it uses (`box`, in the
// drawing's 600 units), and the stage fits that part to the room it has, centred
// under the title, as Q1's charts are. It never draws larger than MOST times the
// drawing, so the marks keep about the size of Q1's (the board about 320 px, a
// hundred dots about 400 px) from one scene to the next. The camera moves with the
// marks, so one chart still turns into the next. Labels keep their size on screen (--u).
const FULL = [0, 0, VIEW, VIEW]
const MOST = 0.66
const useRoom = () => {
  const ref = React.useRef(null)
  const [room, setRoom] = React.useState({ w: VIEW, h: VIEW, top: 0 })
  React.useLayoutEffect(() => {
    const svg = ref.current
    if (!svg) return
    // (top: where the drawing starts in the figure, for the words placed on it, `notes`)
    const set = (w, h) => {
      const top = svg.getBoundingClientRect().top - svg.parentNode.getBoundingClientRect().top
      if (w > 0 && h > 0) setRoom(r => (Math.abs(r.w - w) < 1 && Math.abs(r.h - h) < 1 && Math.abs(r.top - top) < 1 ? r : { w, h, top }))
    }
    const observer = new ResizeObserver(([entry]) => set(entry.contentRect.width, entry.contentRect.height))
    observer.observe(svg)
    set(svg.clientWidth, svg.clientHeight)
    return () => observer.disconnect()
  }, [])
  return [ref, room]
}

// One scene: { head, num, board: { fen, flip, at, caption }, atoms: i => spec | null, labels,
// over (drawn above the marks), notes: [{ key, at: [x, y], w, h, kind, children }] (words
// in the page's own type, placed at the drawing's x, y: keys under a chart, numbers beside
// it), label, most }
export const Stage = ({ scene, cell, label }) => {
  const [room, { w, h, top }] = useRoom()
  const narrow = useNarrow()
  const board = scene.board || { at: "off" }
  const caption = narrow && board.at === "full" ? board.caption : null
  const [x0, y0, x1, y1] = scene.box || FULL
  // (on a wide screen a little air before the words' column)
  const room_ = w - (w > 500 ? 28 : 0)
  // (the charts with axes and words, the price and the ratings, may take more: scene.most)
  const k = Math.min(room_ / (x1 - x0), Math.max(1, h - (caption ? 60 : 0)) / (y1 - y0), scene.most ?? MOST)
  // (centred, unless the scene's words should line up with its title: `align: "start"`)
  const dx = scene.align === "start" ? 0 : Math.max(0, (room_ - (x1 - x0) * k) / 2)
  const camera = { transform: `translate(${(dx - x0 * k).toFixed(1)}px, ${(-y0 * k).toFixed(1)}px) scale(${k.toFixed(4)})` }
  const labelScale = { "--u": (1 / k).toFixed(4) }
  const pattern = `ch-stage-check-${React.useId().replace(/:/g, "")}`
  const specs = React.useMemo(() => Array.from({ length: ATOMS }, (_, i) => scene.atoms?.(i) || null), [scene])
  // a mark that is not in the scene fades where it is (it keeps its last place)
  const last = React.useRef([])
  const atoms = specs.map((spec, i) => {
    const was = last.current[i] || HIDDEN
    const now = spec ? { ...HIDDEN, o: 1, ...spec } : { ...was, o: 0, delay: 0, dot: undefined, title: undefined }
    last.current[i] = now
    return now
  })
  return (
    <figure className={c("ch-stage2")}>
      <Head head={scene.head} num={scene.num} cap={scene.cap} />
      <svg ref={room} viewBox={`0 0 ${w.toFixed(0)} ${h.toFixed(0)}`} preserveAspectRatio="xMinYMin meet" role="img" aria-label={label || scene.label || scene.head?.title}>
        <defs>
          <pattern id={pattern} width={MINI / 4} height={MINI / 4} patternUnits="userSpaceOnUse">
            <rect width={MINI / 4} height={MINI / 4} fill="#2b2927" />
            <rect width={MINI / 8} height={MINI / 8} fill="#3a3734" />
            <rect x={MINI / 8} y={MINI / 8} width={MINI / 8} height={MINI / 8} fill="#3a3734" />
          </pattern>
        </defs>
        <g className={c("ch-stageCamera")} style={camera}>
          <g style={labelScale}>
            {scene.labels}
            <BigBoard fen={board.fen} flip={board.flip} at={board.at} cell={cell} caption={narrow ? null : board.caption} />
          </g>
          <g>
            {atoms.map((a, i) => (
              <Atom key={i} {...a} pattern={pattern} />
            ))}
          </g>
          {scene.over ? <g style={labelScale}>{scene.over}</g> : null}
        </g>
      </svg>
      {/* the scale, under the drawing (at scene.scaleAt in the drawing's units, or its foot) */}
      {(() => {
        const scale = (scene.head?.chips || []).find(([tone]) => tone === "scale")
        if (!scale) return null
        const y = scene.scaleAt ?? y1
        return <ScaleKey key={scale[1]} text={scale[1]} style={{ left: `${dx.toFixed(1)}px`, top: `${(top + (y - y0) * k + 8).toFixed(1)}px` }} />
      })()}
      {caption ? <p className={c("ch-boardCaption")} style={{ top: `${(top + (BOARD.y + BOARD.size - y0) * k + 10).toFixed(1)}px` }}>{caption}</p> : null}
      {(scene.notes || []).map(n => {
        // (placed by the drawing's units, sized by the screen's: words that wrap and keep their size)
        const left = dx + (n.at[0] - x0) * k
        const wide = n.w ? Math.min(n.w * k, w - left) : w - left
        return (
          <div key={n.key} className={c("ch-stageNote")} data-kind={n.kind} style={{ left: `${left.toFixed(1)}px`, top: `${(top + (n.at[1] - y0) * k).toFixed(1)}px`, width: `${Math.max(0, wide).toFixed(1)}px`, ...(n.h ? { height: `${(n.h * k).toFixed(1)}px` } : {}) }}>
            {n.children}
          </div>
        )
      })}
    </figure>
  )
}

// A group of labels shown only in some scenes: it fades in after the marks have moved.
export const Labels = ({ on, children }) => (
  <g className={c("ch-stageLabels")} data-on={on ? "true" : "false"} aria-hidden="true">
    {children}
  </g>
)
