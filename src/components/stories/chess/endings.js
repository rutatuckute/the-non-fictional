"use client"

import * as React from "react"

import { c } from "./parts"

// How a game of chess can end: six endings, each with its own mark, drawn in
// one line style so colour stays free for whose game it is (me, you, them).
// Shown once, between the names and the lost games (owner, 28 Nov), and meant
// to be reused wherever the story speaks of how games end.
// Marks: "#" and "½" are chess's own notation (checkmate, a draw); resigning is
// the tipped king, the gesture over the board (owner's choice); the clock and the
// empty chair stand in where chess has no sign.
// Names and lines are my wording, to be changed freely by the owner.
export const ENDINGS = [
  { key: "checkmate", group: "lose", name: "Checkmate", line: "The king is trapped and can’t escape." },
  { key: "resigned", group: "lose", name: "Resigned", line: "The player gives up and tips their king." },
  { key: "timeout", group: "lose", name: "Out of time", line: "Their clock runs out." },
  { key: "abandoned", group: "lose", name: "Abandoned", line: "They leave and never come back." },
  { key: "stalemate", group: "draw", name: "Stalemate", line: "No legal move, but not in check." },
  { key: "draw", group: "draw", name: "Other draws", line: "Agreed, repeated, or too few pieces to win." },
]
export const ENDING_GROUPS = [
  { key: "lose", name: "One player loses" },
  { key: "draw", name: "Nobody wins" },
]

// a solid king in a 32 × 32 box, standing on y = 28.5
const King = props => (
  <g className={c("ch-endingKing")} {...props}>
    <rect x={15} y={2} width={2} height={7} rx={0.5} />
    <rect x={12.5} y={4.2} width={7} height={2} rx={0.5} />
    <path d="M10 14.5C10 9.5 22 9.5 22 14.5L20.5 16H11.5Z" />
    <path d="M11.5 17H20.5L22 25H10Z" />
    <rect x={8} y={25.5} width={16} height={3} rx={1} />
  </g>
)

// One ending's mark, size × size, at (x, y) top left. Strokes take currentColor.
export const EndingMark = ({ kind, x = 0, y = 0, size = 32 }) => {
  const s = size / 32
  return (
    <g className={c("ch-endingMark")} transform={`translate(${x} ${y}) scale(${s})`} data-ending={kind} aria-hidden="true">
      {kind === "checkmate" ? <text x={16} y={25} textAnchor="middle" className={c("ch-endingGlyph")}>#</text>
        : kind === "resigned" ? (<><King transform="rotate(90 16 16) translate(4 0)" /><path d="M2 28.5h28" /></>)
          : kind === "timeout" ? (<><circle cx={16} cy={18} r={10} /><path d="M16 18v-6M16 18l4 2.5M14 4.5h4M16 4.5v3.5" /></>)
            : kind === "abandoned" ? <path d="M9.5 3.5h13v11h-13zM6.5 17.5h19M9 17.5v10M23 17.5v10" />
              : kind === "stalemate" ? (<><rect x={3.5} y={2.5} width={25} height={27} rx={1.5} strokeDasharray="2.4 2.4" /><King transform="translate(4 2) scale(0.75)" /></>)
                : <text x={16} y={24} textAnchor="middle" className={c("ch-endingGlyph", "ch-endingHalf")}>½</text>}
    </g>
  )
}

// The three results a game can have. A win and a loss are one game seen from
// both sides: a bracket joins them, and the ways of losing hang from it.
export const RESULTS = [
  { key: "win", name: "Win" },
  { key: "loss", name: "Loss" },
  { key: "draw", name: "Draw" },
]

// "How a game can end" as a tree (owner, 28 Nov, "more visual, less text"):
// A game of chess → win · loss · draw → the ways it ends, a mark and a name each.
// Its lines draw themselves in. Then ("focus") only the loss stays lit; then the
// four marks of losing fly to where the squares of lost games use them (crowd.js
// passes `targets`), and hand over to them: the words become the data.
export const EndingsMap = ({ left, right, top, narrow, stage, targets }) => {
  const lost = ["giveup", "us", "mine"].includes(stage)
  const shown = stage === "endings" || stage === "focus" || lost
  const drawn = stage === "endings" || stage === "focus"
  const focus = stage === "focus"
  const width = right - left
  const tight = width < 300
  const dimIf = yes => (focus && yes ? 0.12 : 1)

  // the tree, top down
  const y0 = top + (narrow ? (tight ? -56 : -44) : 0)
  const rootY = y0 + 16, barY = y0 + (narrow ? 34 : 40), wordsY = y0 + (narrow ? 76 : 96)
  const at = { win: left + width * 0.17, loss: left + width * (narrow ? 0.47 : 0.5), draw: left + width * 0.83 }
  const mid = (at.win + at.loss) / 2
  const underY = wordsY + (narrow ? 14 : 20), bracketY = underY + (narrow ? 12 : 16), listTop = bracketY + (narrow ? 22 : 30)
  const icon = narrow ? (tight ? 22 : 24) : 30
  const rowH = narrow ? (tight ? 34 : 38) : 48
  const loseX = narrow ? left : Math.max(left, mid - 110)
  const drawX = narrow ? left + width * 0.6 : at.draw - 92

  // a line that draws itself in (pathLength 1: the dash is the whole line)
  const line = (key, d, opacity = 1, delay = 0) => (
    <path key={key} d={d} pathLength={1} className={c("ch-endingTree")}
      style={{ strokeDashoffset: drawn ? 0 : 1, opacity: lost ? 0 : opacity, transitionDelay: drawn ? `${delay}ms` : "0ms" }} />
  )

  const rows = []
  for (const group of ["lose", "draw"]) {
    const x = group === "lose" ? loseX : drawX
    ENDINGS.filter(e => e.group === group).forEach((e, k) => {
      const y = listTop + k * rowH
      const nameX = x + icon + (narrow ? 10 : 16)
      // where its mark goes in the squares of lost games, if it is a way of losing
      const to = lost && group === "lose" ? targets?.[e.key] : null
      const s = to ? to.size / icon : 1
      // (a mark that flew stays until it has landed, then hands over to the squares' own)
      const move = to ? `translate(${to.x - x * s}px, ${to.y - y * s}px) scale(${s})` : "translate(0px, 0px) scale(1)"
      rows.push(
        <g key={e.key} className={c("ch-endingRow")} data-arrived={to ? "true" : "false"}
          style={{ opacity: lost ? 0 : dimIf(group === "draw"), transitionDelay: to ? "850ms" : drawn ? `${500 + (group === "draw" ? 4 + k : k) * 110}ms` : "0ms" }}>
          <g className={c("ch-endingFly")} style={{ transform: move }}>
            <EndingMark kind={e.key} x={x} y={y} size={icon} />
          </g>
          <text x={nameX} y={y + icon / 2 + (narrow ? 5 : 7)} className={c("ch-crowdRowName", "ch-endingName")} style={{ opacity: lost ? 0 : 1 }}>{e.name}</text>
        </g>
      )
    })
  }

  return (
    <g className={c("ch-endings")} style={{ opacity: shown ? 1 : 0 }} aria-hidden="true" data-stage={stage}>
      <text x={(at.win + at.draw) / 2} y={rootY} textAnchor="middle" className={c("ch-endingRoot")} style={{ opacity: lost ? 0 : 1 }}>A game of chess</text>
      {line("root", `M${(at.win + at.draw) / 2} ${rootY + 8}V${barY}`, 1, 0)}
      {line("bar-win", `M${(at.win + at.draw) / 2} ${barY}H${at.win}V${barY + 16}`, dimIf(true), 120)}
      {line("bar-loss", `M${at.loss} ${barY}V${barY + 16}`, 1, 120)}
      {line("bar-draw", `M${(at.win + at.draw) / 2} ${barY}H${at.draw}V${barY + 16}`, dimIf(true), 120)}
      {RESULTS.map(r => (
        <text key={r.key} x={at[r.key]} y={wordsY} textAnchor="middle" className={c("ch-endingWord")}
          style={{ opacity: lost ? 0 : dimIf(r.key !== "loss") }}>{r.name}</text>
      ))}
      {/* a win and a loss, one game: the bracket under both, and the ways of losing under it */}
      {line("bracket-win", `M${at.win} ${underY}V${bracketY}H${mid}`, dimIf(true), 300)}
      {line("bracket-loss", `M${at.loss} ${underY}V${bracketY}H${mid}V${listTop - 10}`, 1, 300)}
      {line("draw-stem", `M${at.draw} ${underY}V${listTop - 10}`, dimIf(true), 300)}
      {rows}
    </g>
  )
}
