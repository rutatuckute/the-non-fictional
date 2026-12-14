"use client"

import * as React from "react"

import { useStill } from "./follow"
import { c, Guess, Pinned, Show, Text, useNarrow, Words } from "./parts"
import { highlight } from "./highlights"
import prose from "../../../styles/blog-post.module.css"
import { useReader, useTell } from "./reader"
import { bandOf } from "./queens"
import { YourQueens } from "./you"
import { BOARD, Labels, ScaleKey, Stage, VIEW } from "./wrong-stage"
import engine from "./wrong-engine.json"
import data from "./wrong.json"
import paths from "./wrong-paths.json"

// Part III, second question: what we do when things go wrong. One stage, as in
// the Part III prototype (wrong-stage.js): the same marks move from step to step.
// The owner's six beats (review of 29 Nov, data-stories analysis/out/story-review.html):
//   observation  her opponents a queen down: who gave up (resigned or left), at once or later
//   decide,      her own game, the reader's choice; then the rest of it, played out
//   outcome
//   guess        100 players at her level (rapid, 600–799), a queen down, who played on: the
//                reader guesses how many were saved (won or drew); "Let's see." plays them out
//   clock        the same players, by the other player's clock: under a minute, or more
//   choice       the same 100: resign (−8, a hundred rings) or play on (~3 more minutes)
//   bridge,      her lone king, played out to the stalemate; one tap: more or fewer saved?
//   king
//   kingCrowd    100 players at her level with only the king, who played on; the queen's 13
//                drawn dashed over them
//   mine         every 100 times, her and players at her level, a queen down and a king alone
//   yours        the reader: their choice at move 9 and their own games, if read
//   you          her own words, over her strips
// Every heading says who, what happened and which games, the "who" in its colour. One
// vocabulary: gave up (resigned or left) · played on · saved (won or drew).
// (wrong-paths.json from analysis/export_wrong_paths.py; wrong.json from export_wrong.py;
// wrong-engine.json from export_wrong_site.py: the queen's hundred, the clock at 600–799
// (export_clock_level.py), the ledger per 100, every position checked with Stockfish.)
//
// Colours: slate, the others (lit = saved or gave up at once); clay, the author; green,
// only ever the reader.

const D = data.decision
const KG = paths.kingGame
const signed = v => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : "0")
const side = colour => (colour === "b" ? "Black" : "White")
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
// time, to the whole minute and marked as approximate (owner, 28 Nov): 2.76 → "~3 min"
const mins = minutes => `~${Math.max(1, Math.round(minutes))} min`
const E = engine

// The reader's own lost queens (you.js), while they belong to the name found
// at the start of Part III.
const useYours = () => {
  const said = useReader()
  const q = said.queens
  return q && said.chesscom && q.username === said.chesscom.username ? { ...q, rating: said.chesscom.rapid.rating } : null
}

// The author's two games, from the moment it went wrong to the end.
const GAMES = {
  queen: {
    fens: D.fens,
    date: D.date,
    flip: D.colour === "b",
    first: `Move ${D.move} · playing ${side(D.colour)} · Stockfish ${signed(D.eval)}: lost`,
    label: at => {
      const ply = at - 1
      return at ? `${D.move + Math.floor(ply / 2)}${ply % 2 ? "…" : "."} ${D.sans[ply]}` : `Move ${D.move}`
    },
    end: "my opponent resigned",
  },
  king: {
    fens: KG.fens,
    date: KG.date,
    flip: KG.colour === "b",
    first: `I play ${side(KG.colour)} · a lone king`,
    label: at => KG.labels[at],
    end: "stalemate",
  },
}

// A game plays out on its own once its step is reached, as in the prototype: a
// move every PLY milliseconds, after the board has arrived; back to its first
// position when the step is left.
const PLY = 110
const START = 600
// Automatic playback yields while a touch scroll is in progress. The ref is
// updated without rendering; a paused timer resumes rather than restarting.
const SCROLL_PAUSE = 160
const scrolling = lastScroll => performance.now() - lastScroll.current < SCROLL_PAUSE
const usePlay = (on, last, still, lastScroll) => {
  const [at, setAt] = React.useState(0)
  React.useEffect(() => {
    if (!on) {
      setAt(0)
      return
    }
    if (still) {
      setAt(last)
      return
    }
    let k = 0
    setAt(0)
    let timer = window.setTimeout(function next() {
      if (scrolling(lastScroll)) { timer = window.setTimeout(next, SCROLL_PAUSE); return }
      k += 1
      setAt(k)
      if (k < last) timer = window.setTimeout(next, PLY)
    }, START)
    return () => window.clearTimeout(timer)
  }, [on, last, still, lastScroll])
  return Math.min(at, last)
}

// ── Where the marks go. The drawing is VIEW × VIEW (600).
const CELL = VIEW / 10
const G = i => [(i % 10 + 0.5) * CELL, (Math.floor(i / 10) + 0.5) * CELL]
const fromMiddle = (x, y) => Math.hypot(x - VIEW / 2, y - VIEW / 2)
const MIDDLE = 44 // the cell the big board shrinks into
const ORDER = Array.from({ length: 100 }, (_, i) => (i * 37 + 11) % 100) // the order in which they play out
const AFTER = new Map(ORDER.map((board, k) => [board, k]))
// the queen's hundred, engine-checked: how each ended, from the side of the one who played on
const END_OF = how => (how === "lost" ? "lost" : how === "stalemate" ? "stalemate" : how === "draw" ? "drew" : "won")
const engineBoards = () =>
  E.boards.map(([fen, final, how, rating, move, after, white, back]) => ({ fen, final, how, end: END_OF(how), rating, move, after, flip: !white, saved: how !== "lost", back }))
// those not lost first, then the lost, each in their own order
const savedRank = boards => {
  const rank = []
  ;[...boards.keys()].sort((a, b) => Number(boards[b].saved) - Number(boards[a].saved) || a - b).forEach((i, k) => (rank[i] = k))
  return rank
}
// her opponents: the hundred dots at the left, the numbers beside them (as Q1's "How their
// lost games end")
// one size for every hundred dots, as Q1's first squares (crowd.js): a cell of 26 px,
// the dot 0.72 of it. Each scene of a hundred dots asks for that scale (`most`).
const Q1_CELL = 26, Q1_DOT = 0.72
const OB = { cell: 34, numX: 384 }
const OG = E.opponentsGave
const obXY = i => [(i % 10 + 0.5) * OB.cell, (Math.floor(i / 10) + 0.5) * OB.cell]
// the choice: resign at the left, play on at the right, a row per outcome
const CH = { resX: 20, playX: 330, rows: { won: 110, drew: 200, lost: 290 }, cell: 22, dot: 17 }
const choicePosition = (left, kind, i) => ({
  x: left + (i % 10 + 0.5) * CH.cell,
  y: CH.rows[kind] + Math.floor(i / 10) * CH.cell + (kind === "lost" ? 2 : 0),
})
const choiceOf = b => (b.end === "lost" ? "lost" : b.end === "won" ? "won" : "drew")
// the clock: two hundreds side by side, their clock under a minute or more time left
const CL = { at: [[40, 92], [330, 92]], cell: 24, names: ["Their clock: under 1 minute", "Their clock: more time left"] }
// the choice: within each row, the order the marks take (by outcome)
const CHOICE_PLACE = (() => {
  const seen = { won: 0, drew: 0, lost: 0 }
  return engineBoards().map(b => {
    const kind = choiceOf(b)
    const j = seen[kind]++
    return { kind, j, ...choicePosition(CH.playX, kind, j) }
  })
})()
// The reader's level (owner, 29 Nov: "My level / Your level"): every band's numbers,
// engine-checked like hers (wrong-engine.json byBand). Hers stay exactly as drawn above.
const MY_BAND = E.byBand.findIndex(r => r.band === E.level.band)
const levelOf = b => {
  const r = E.byBand[b]
  const lit = Math.round(r.savedOfOn * 100)
  const won = Math.min(lit, Math.round(r.wonOfOn * 100))
  const kingSaved = Math.round(r.king.savedOfOn * 100)
  const stalemate = Math.min(kingSaved, Math.round(r.king.stalemateOfOn * 100))
  return {
    band: r.band, lit, won, drew: lit - won, minutes: r.gameMin,
    clock: r.clock.map(g => (g.saved == null ? null : Math.round(g.saved * 100))),
    few: r.clock[0].n < 200, // (their clock under a minute: few games at the top)
    king: { stalemate, drew: kingSaved - stalemate, saved: kingSaved },
  }
}
const placesFor = (won, drew) =>
  Array.from({ length: 100 }, (_, i) => {
    const kind = i < won ? "won" : i < won + drew ? "drew" : "lost"
    const j = kind === "won" ? i : kind === "drew" ? i - won : i - won - drew
    return { kind, j, ...choicePosition(CH.playX, kind, j) }
  })
// the queen's hundred, those not lost first
const QUEEN = (() => {
  const boards = engineBoards()
  return { boards, rank: savedRank(boards), lit: 100 - E.level.counts.lost }
})()
// the lone king: 100 players at her level who played on (stalemates, other draws, lost)
const KING = paths.king.counts
const KING_SAVED = KING.stalemate + KING.drew + KING.won
// ... and their hundred real boards, when only the king was left, to the last position
// (wrong-paths.json king.boards: fen, final, end, result, rating, move, moves after, white)
const KING_HUNDRED = (() => {
  const boards = paths.king.boards.map(([fen, final, end, , rating, , after, white]) => ({ fen, final, end, rating, after, flip: !white, saved: end !== "lost" }))
  return { boards, rank: savedRank(boards) }
})()

// Tells the scene which step the reader is on (the controls in the texts need it too).
const StepSpy = ({ at, onStep }) => {
  React.useEffect(() => onStep(at), [at, onStep])
  return null
}

// The steps, in reading order: the queen, the lone king, then the people (her, the
// reader) and her last words. (The queen's guess and its hundred played out are one step.)
const namesOf = yours => [
  // (30 Nov, owner: my game told as mine; the engine's assumption between "I didn't." and the game played out)
  // (owner, 30 Nov: one chart, one scroll: what shares a chart is said together, a line apart)
  "observation", "opponents", "decide", "outcome", "engine", "played", "guess", "clock", "choice", "taleb", "price",
  // (30 Nov, owner: the lone king told in beats: the pawns, the queens, the stalemate, then the question)
  // (30 Nov, owner: after the question, the hundred lone kings play out on their own: no guess)
  "bridge", "king", "kingEnd", "kingAsk", "kingPlay", "kingCrowd",
  "mine", ...(yours ? ["yours"] : []), "you",
]
const KING_STEPS = ["bridge", "king", "kingEnd", "kingAsk", "kingPlay", "kingCrowd"]

// ── The labels drawn on the stage, each shown in its own scenes.
const T = ({ x, y, dy, anchor = "start", kind = "", children }) => (
  <text x={x} y={y} dy={dy} textAnchor={anchor} className={c("ch-stageText")} data-kind={kind || undefined}>
    {children}
  </text>
)
const RingDrawn = ({ guess, at, r = 21 }) => {
  const [x, y] = at(clamp(guess, 1, 100) - 1)
  return (
    <>
      <circle cx={x} cy={y} r={r} className={c("ch-stageRing")} />
      <T x={x} y={y + r + 17} anchor="middle" kind="you">your guess</T>
    </>
  )
}
// the choice: resigning is a hundred rings at −8; playing on, the hundred by outcome
const ChoiceLabelsDrawn = ({ minutes }) => (
  <>
    <T x={CH.resX} y={40} kind="name">Resign</T>
    <T x={CH.resX} y={62}>now</T>
    <T x={CH.playX} y={40} kind="name">Play on</T>
    <T x={CH.playX} y={62}>{mins(minutes).replace(" min", "")} more {Math.round(minutes) <= 1 ? "minute" : "minutes"}</T>
    <line x1={300} x2={300} y1={24} y2={520} className={c("ch-stageGrid")} />
    <T x={290} y={CH.rows.won + 5} anchor="end" kind="note">+8</T>
    <T x={290} y={CH.rows.drew + 5} anchor="end" kind="note">0</T>
    <T x={290} y={CH.rows.lost + 5} anchor="end" kind="note">−8</T>
    <T x={CH.playX} y={CH.rows.won - 22}>won</T>
    <T x={CH.playX} y={CH.rows.drew - 22}>drew</T>
    <T x={CH.playX} y={CH.rows.lost - 22}>lost anyway</T>
    <T x={CH.resX} y={CH.rows.lost - 22}>every game: −8</T>
    {/* (the line her words point to: everything above it is a chance) */}
    <line x1={CH.resX} x2={590} y1={CH.rows.lost - 42} y2={CH.rows.lost - 42} className={c("ch-stageLine")} />
    {Array.from({ length: 100 }, (_, i) => {
      const { x, y } = choicePosition(CH.resX, "lost", i)
      // The 1-unit stroke brings the ring to the same diameter as the filled dot.
      return <circle key={i} cx={x} cy={y} r={(CH.dot - 1) / 2} className={c("ch-stageDot")} data-kind="ring" />
    })}
  </>
)
// the clock: a hundred for each of the other player's clocks, the saved lit
const ClockLabelsDrawn = ({ values, narrow }) =>
  values.map((n, k) => {
    const [x0, y0] = CL.at[k]
    return (
      <g key={CL.names[k]}>
        {/* read as Q1's pair of squares: whose above, the number under (crowd.js) */}
        {narrow ? (
          <>
            <T x={x0} y={y0 - 16} dy="-1.15em" kind="name">{CL.names[k].split(": ")[0]}:</T>
            <T x={x0} y={y0 - 16} kind="name">{CL.names[k].split(": ")[1]}</T>
          </>
        ) : (
          <T x={x0} y={y0 - 16} kind="name">{CL.names[k]}</T>
        )}
        <T x={x0} y={y0 + 10 * CL.cell + 44} kind="big">{n}<tspan className={c("ch-stagePct")}>%</tspan><tspan className={c("ch-stageBigUnit")} dx="0.4em">saved</tspan></T>
        {Array.from({ length: 100 }, (_, i) => (
          <rect key={i} x={x0 + (i % 10 + 0.14) * CL.cell} y={y0 + (Math.floor(i / 10) + 0.14) * CL.cell} width={CL.cell * Q1_DOT} height={CL.cell * Q1_DOT} rx={(CL.cell * Q1_DOT) / 2} className={c("ch-stageDot")} data-on={i < n ? "true" : "false"} />
        ))}
      </g>
    )
  })
// read as Q1's squares: whose (here, which game), then how many in 100, then the dots
// The labels do not change while a game plays out or the hundred are revealed
// (the stage is drawn again every 50–110 ms then): kept, not drawn again.
const Ring = React.memo(RingDrawn)
const Ghost = React.memo(function Ghost({ n }) {
  return Array.from({ length: n }, (_, i) => {
    const [x, y] = G(i)
    return <circle key={i} cx={x} cy={y} r={24} className={c("ch-stageGhost")} />
  })
})
const ChoiceLabels = React.memo(ChoiceLabelsDrawn)
const ClockLabels = React.memo(ClockLabelsDrawn)

// her opponents: how many gave up at once, later, or played to the end (owner's mock-up)
const OB_ROWS = [
  { tone: "crowd", n: OG.atOnce, name: "Gave up at once" },
  { tone: "later", n: OG.later, name: "Gave up later" },
  { tone: "dim", n: OG.end, name: "Played to the end" },
]
const ObservationNumbers = () => (
  <div className={c("ch-obsNums")}>
    {OB_ROWS.map(r => (
      <div key={r.name} data-tone={r.tone}>
        <b>{r.n}<small>%</small></b>
        <span>{r.name}</span>
      </div>
    ))}
  </div>
)

// "Every 100 times": a square of 100 for each (saved, played on and lost, gave up), hers
// beside players at her level, a queen down and a lone king (review and owner, 29 Nov)
const L = E.ledger
const per100 = parts => {
  const total = Object.values(parts).reduce((a, b) => a + b, 0) || 1
  const raw = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, (100 * v) / total]))
  const out = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Math.floor(v)]))
  const left = 100 - Object.values(out).reduce((a, b) => a + b, 0)
  Object.keys(raw).sort((a, b) => raw[b] - out[b] - (raw[a] - out[a])).slice(0, left).forEach(k => (out[k] += 1))
  return out
}
// Two columns, a queen down and a lone king; in each, a square of 100 for each player,
// read as Q1's squares (owner, 29 Nov): saved filled in whose colour, played on and lost
// a dim dot, gave up a ring (as the choice); under each, how many were saved and gave up.
const LedgerSquare = ({ v }) => (
  <svg viewBox="0 0 100 100" className={c("ch-ledgerSquare")} aria-hidden="true">
    {Array.from({ length: 100 }, (_, i) => {
      const kind = i < v.saved ? "saved" : i < v.saved + v.lost ? "lost" : "gave"
      return <circle key={i} cx={(i % 10) * 10 + 5} cy={Math.floor(i / 10) * 10 + 5} r={10 * Q1_DOT / 2} data-kind={kind} vectorEffect="non-scaling-stroke" />
    })}
  </svg>
)
const Ledger = ({ sections, quiet }) => (
  <div className={c("ch-ledger")} style={{ "--cols": sections.length }}>
    {sections.map(s => (
      <section key={s.name}>
        <h3>{s.name}</h3>
        {s.rows.map(r => (
          <div key={r.label} className={c("ch-ledgerCell")} data-who={r.who} data-quiet={quiet && r.who !== "me" ? "true" : "false"} aria-label={`${s.name}, ${r.label}: saved ${r.v.saved}%, played on and lost ${r.v.lost}%, gave up ${r.v.gave}%`}>
            <span className={c("ch-ledgerWho")}>{r.label}</span>
            <LedgerSquare v={r.v} />
            <span className={c("ch-ledgerCount")}>
              {/* read as Q1's: the big number, its % smaller, its name in its colour; the other count smaller, grey */}
              <span data-tone="saved"><b>{r.v.saved}<small>%</small></b> saved</span>
              <span><i>{r.v.gave}%</i> gave up</span>
            </span>
          </div>
        ))}
      </section>
    ))}
    {/* the scale, under the squares (owner, 29 Nov) */}
    <ScaleKey text="1%" />
  </div>
)
// players at a level (a band of wrong-engine.json), every 100 times: a queen down and a lone king
const ledgerAt = b => {
  const q = E.levels[b], k = E.byBand[b].king
  return {
    queen: per100({ gave: q.gave, lost: q.onLost, saved: q.onSaved }),
    king: per100({ gave: k.gave, lost: (1 - k.gave) * (1 - k.savedOfOn), saved: (1 - k.gave) * k.savedOfOn }),
  }
}
const LEDGER_ME = [
  { name: "A queen down", rows: [{ who: "me", label: "Me", v: L.me.queen }, { who: "them", label: "Players at my level", v: L.level.queen }] },
  { name: "A lone king", rows: [{ who: "me", label: "Me", v: L.me.king }, { who: "them", label: "Players at my level", v: L.level.king }] },
]
// (the same marks as the choice: saved lit, played on and lost a dim dot, gave up a ring;
// the keys neutral, the rows' names in whose colour)
const LEDGER_KEY = [["filled", "Saved"], ["dimFill", "Played on, lost"], ["ring", "Gave up"]]
// (fewer lone kings than this in the reader's games: said in words, not drawn)
const MIN_KINGS = 10
// The price of staying, said large over the choice (owner, 29 Nov): what playing on
// costs, and the chance it buys. Her words (wrong-price); at the reader's level, the
// same words with their level's numbers.
const Price = ({ minutes, lit }) => {
  const words = React.useContext(Words)
  const m = Math.max(1, Math.round(minutes))
  const html = highlight("wrong-price", words["wrong-price"], role => c("ch-hl", `ch-hl-${role}`))
  if (!html) return null
  const said = html
    .replace(/about 3 minutes/, `about ${m} ${m === 1 ? "minute" : "minutes"}`)
    .replace(/\b13%/, `${lit}%`)
  return <div className={`${c("ch-text", "ch-statement")} ${prose.prose}`} data-text="wrong-price" dangerouslySetInnerHTML={{ __html: said }} />
}
// the "who" of a heading, in its colour (owner, 29 Nov: "My opponents", "Me" highlighted)
const Who = ({ tone, children }) => <mark className={c("ch-hl", `ch-hl-${tone}`)}>{children}</mark>
// the reader: what they chose at move 9, and what they do in their own games
const mostlyOn = q => q.on * 2 >= q.cases
const yourLine = (choice, q) => {
  if (!q) return null
  if (!choice) return mostlyOn(q) ? "In your own games, you mostly play on." : "In your own games, you mostly resign."
  const said = choice === "Play on"
  return said === mostlyOn(q) ? "And in your own games, you do." : said ? "Yet in your own games, you mostly resign." : "Yet in your own games, you mostly play on."
}

export const Wrong = () => {
  // (on a phone the clock's two names take two lines each: side by side they would meet)
  const narrow = useNarrow()
  const lastScroll = React.useRef(-Infinity)
  React.useEffect(() => {
    const moved = () => {
      if (window.matchMedia("(pointer: coarse)").matches) lastScroll.current = performance.now()
    }
    window.addEventListener("scroll", moved, { passive: true })
    return () => window.removeEventListener("scroll", moved)
  }, [])
  const [guess, setGuess] = React.useState(30)
  const [guessed, setGuessed] = React.useState(false)
  // the hundred are played out when the reader asks ("Let's see.") or scrolls on
  const [asked, setAsked] = React.useState(false)
  const [revealed, setRevealed] = React.useState(0)
  const [played, setPlayed] = React.useState(false)
  // once the hundred have played out, they fold into dots a moment later
  const [settled, setSettled] = React.useState(false)
  // the reader's choice at move 9, and their one tap at the lone king
  const [decision, setDecision] = React.useState({ queen: null, king: null })
  useTell("decisions", decision)
  const [step, setStep] = React.useState(0)
  const you = useYours()
  const reader = useReader()
  // (found, but too few lost queens to count: said so in their step)
  const found = Boolean(reader.chesscom)
  // My level / Your level: with the reader's rapid rating, their band is shown first
  // (owner, 29 Nov); the switch is there even when it is hers (same numbers, exactly
  // hers); without a rating, only hers
  const yourRating = reader.chesscom?.rapid?.rating
  const yourBand = Number.isFinite(yourRating) ? bandOf(yourRating) : null
  const canSwitch = yourBand != null
  const [view, setView] = React.useState("yours")
  React.useEffect(() => setView("yours"), [yourBand])
  const atYours = canSwitch && view === "yours"
  // (the reader's numbers drawn only when their band is not hers: hers are drawn from her games)
  const yoursData = atYours && yourBand !== MY_BAND
  const LVL = React.useMemo(() => levelOf(atYours ? yourBand : MY_BAND), [atYours, yourBand])
  const kingSaved = yoursData ? LVL.king.saved : KING_SAVED
  // the reader's own step, once they have chosen at move 9 or their games were read
  const yours = Boolean(decision.queen || you?.cases)
  const NAMES = React.useMemo(() => namesOf(yours), [yours])
  const still = useStill()
  const name = NAMES[step] || "observation"

  // her two games play out on their own when their step is reached
  const queenAt = usePlay(name === "played", GAMES.queen.fens.length - 1, still, lastScroll)
  const kingAt = usePlay(name === "king", GAMES.king.fens.length - 1, still, lastScroll)

  // scrolling on without asking: the queen's hundred are there, played out
  React.useEffect(() => {
    if (asked || step <= NAMES.indexOf("guess")) return
    setAsked(true)
    setRevealed(100)
  }, [asked, step, NAMES])
  // the hundred play out once the reader asks, three games a beat
  const playing = name === "guess" && asked
  React.useEffect(() => {
    if (!playing || revealed >= 100) return
    if (still) {
      setRevealed(100)
      return
    }
    let timer = window.setTimeout(function next() {
      if (scrolling(lastScroll)) { timer = window.setTimeout(next, SCROLL_PAUSE); return }
      setRevealed(n => Math.min(100, n + 3))
    }, revealed ? 50 : 700)
    return () => window.clearTimeout(timer)
  }, [playing, revealed, still])
  // what they came to is told once they have played out, not before (and stays told)
  React.useEffect(() => {
    if (revealed >= 100 && !played) setPlayed(true)
  }, [revealed, played])
  React.useEffect(() => {
    const done = revealed >= 100
    if (!done && settled) setSettled(false)
    if (!done || settled) return
    const timer = window.setTimeout(() => setSettled(true), still ? 0 : 900)
    return () => window.clearTimeout(timer)
  }, [revealed, settled, still])
  // the lone king's hundred: no guess; they play out when the reader asks ("Let's see"),
  // three games a beat, then fold into the answer's dots (30 Nov, owner: give them time);
  // scrolled on without asking, they play out there, under the answer; back above them,
  // they wait again as the hundred boards (30 Nov, owner: the button looked dead because
  // a scroll past had already played them out)
  const [kingAsked, setKingAsked] = React.useState(false)
  const [kingRevealed, setKingRevealed] = React.useState(0)
  const [kingSettled, setKingSettled] = React.useState(false)
  React.useEffect(() => {
    const at = NAMES.indexOf("kingPlay")
    if (step < at && (kingAsked || kingRevealed || kingSettled)) {
      setKingAsked(false)
      setKingRevealed(0)
      setKingSettled(false)
    } else if (step > at && !kingAsked) setKingAsked(true)
  }, [step, NAMES, kingAsked, kingRevealed, kingSettled])
  React.useEffect(() => {
    if (!kingAsked || kingRevealed < 100 || kingSettled) return
    const timer = window.setTimeout(() => setKingSettled(true), still ? 0 : 900)
    return () => window.clearTimeout(timer)
  }, [kingAsked, kingRevealed, kingSettled, still])
  const kingPlaying = (name === "kingPlay" || name === "kingCrowd") && kingAsked
  React.useEffect(() => {
    if (!kingPlaying || kingRevealed >= 100) return
    if (still) {
      setKingRevealed(100)
      return
    }
    let timer = window.setTimeout(function next() {
      if (scrolling(lastScroll)) { timer = window.setTimeout(next, SCROLL_PAUSE); return }
      setKingRevealed(n => Math.min(100, n + 3))
    }, kingRevealed ? 50 : 700)
    return () => window.clearTimeout(timer)
  }, [kingPlaying, kingRevealed, still])

  // the switch, under the words of the steps whose chart it changes
  const levelSwitch = canSwitch ? (
    <div className={c("ch-rvSeg", "ch-levelSwitch")} role="group" aria-label="Whose level the chart shows">
      <button type="button" aria-pressed={!atYours} onClick={() => setView("mine")}>
        My level
      </button>
      <button type="button" aria-pressed={atYours} onClick={() => setView("yours")}>
        Your level
      </button>
    </div>
  ) : null
  const kingComparison = React.useMemo(() => (
    <div className={c("ch-guessVs")} role="group" aria-label="Games saved by playing on" aria-live="polite">
      <span data-tone="ink">
        <small>Queen down</small>
        <b>{LVL.lit}%</b>
      </span>
      <span data-tone="them">
        <small>Lone king</small>
        <b>{kingSaved}%</b>
      </span>
    </div>
  ), [LVL.lit, kingSaved])
  const texts = {
    // (its first line opens the question under its name, opening.js; the rest is here)
    // (YourQueens draws nothing: it counts the reader's lost queens once their games are read)
    observation: (
      <>
        {/* (the same line as under the section's name: it stays beside the chart, owner 29 Nov) */}
        <Text name="wrong-observation" look="lead" />
        <YourQueens />
      </>
    ),
    // the chart said, once it is lit; why resign; my own game (30 Nov, owner)
    opponents: (
      <>
        <Text name="wrong-observation-more" look="lead" />
        <Text name="wrong-thinking" look="lead" />
      </>
    ),
    // "Now it's you.", the position small and quiet, then the question (owner, 28 Nov)
    decide: (
      <>
        <Text name="wrong-game" look="lead" />
        <Text name="wrong-decide" look="lead" />
        <Text name="wrong-decide-ask" look="lead" />
      </>
    ),
    outcome: <Text name="wrong-outcome" look="lead" />,
    played: <Text name="wrong-played" look="lead" />,
    // as the owner's mock-up (28 Nov): the question, the guess large, "Let's see."; then
    // the guess beside the real number, what it means, "Try again"
    guess: (
      <>
        {/* "1 game, though." only leads into the question, not over the answer (30 Nov, owner) */}
        {!asked ? (
          <div className={c("ch-guessAsk")}>
            <Text name="wrong-guess" look="lead" />
            <Text name="wrong-guess-ask" look="lead" />
            <label className={c("ch-guessBig")}>
              <span>
                <b>{guess}%</b>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={guess}
                onChange={e => {
                  setGuess(Number(e.target.value))
                  setGuessed(true)
                }}
                aria-label="Your guess: what percentage were saved"
              />
            </label>
            <div className={c("ch-guess")}>
              <button
                type="button"
                onClick={() => {
                  setGuessed(true)
                  setRevealed(0)
                  setAsked(true)
                }}
              >
                Let’s see
              </button>
            </div>
          </div>
        ) : (
          <div className={c("ch-guessDone")}>
            <div className={c("ch-guessVs")} aria-live="polite">
              {guessed ? (
                <span data-tone="you">
                  <small>Your guess</small>
                  <b>{guess}%</b>
                </span>
              ) : null}
              <span data-tone="them" data-on={played || yoursData ? "true" : "false"}>
                <small>{atYours ? "At your level" : "Actual"}</small>
                <b>{played || yoursData ? `${LVL.lit}%` : "\u00a0"}</b>
              </span>
            </div>
            <div className={c("ch-afterPlay")} data-on={played || yoursData ? "true" : "false"} aria-hidden={played || yoursData ? undefined : "true"}>
              <Text name="wrong-play" look="lead" />
              {levelSwitch}
              <div className={c("ch-guess")}>
                <button
                  type="button"
                  onClick={() => {
                    setAsked(false)
                    setRevealed(0)
                    setPlayed(false)
                  }}
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    ),
    // the payoff and Taleb in one step, over the choice (review, 29 Nov)
    choice: (
      <>
        <Text name="wrong-payoff" look="lead" />
        {levelSwitch}
      </>
    ),
    // (the engine's line and the price are said large, over the chart: no words beside them)
    engine: null,
    taleb: null,
    price: null,
    clock: (
      <>
        <Text name="wrong-clock" look="lead" />
        {levelSwitch}
      </>
    ),
    mine: (
      <>
        <Text name="wrong-mine" look="lead" />
        <Text name="wrong-mine-end" look="lead" className={c("ch-mineEnd")} />
      </>
    ),
    // the reader: their choice at move 9, and their own games if read (words: proposals)
    yours: (
      <div aria-live="polite">
        {decision.queen ? (
          <p className={c("ch-text", "ch-lead", "ch-yoursSaid")}>
            At move 9, you said: <mark className={c("ch-hl", "ch-hl-you")}>{decision.queen}</mark>.
          </p>
        ) : null}
        {you?.cases ? (
          <>
            {/* what they do in their own games, highlighted in their green (30 Nov, owner) */}
            <p className={c("ch-text", "ch-lead")}><mark className={c("ch-hl", "ch-hl-you")}>{yourLine(decision.queen, you)}</mark></p>
            {/* (the note on how their games were counted removed, 30 Nov, owner; too few lone kings is still said) */}
            {you.king && you.king.cases < MIN_KINGS ? (
              <p className={c("ch-text", "ch-guessNote")}>{`Only ${you.king.cases} lone king${you.king.cases === 1 ? "" : "s"}: too few to show.`}</p>
            ) : null}
          </>
        ) : found ? (
          <p className={c("ch-text", "ch-guessNote")}>Too few of your rapid games of the last 12 months lost a queen like this to count.</p>
        ) : (
          <p className={c("ch-text", "ch-guessNote")}>
            Give your Chess.com username in <a href="#your-username">Your username</a> to see what you do in your own games.
          </p>
        )}
      </div>
    ),
    // the way into the lone king: its board, still (the game plays at the next step)
    bridge: (
      <>
        <Text name="wrong-bridge" look="lead" />
        <Text name="wrong-king" look="lead" />
      </>
    ),
    // her game, then one tap: more or fewer saves than a queen down? (v2 prototype)
    king: <Text name="wrong-outcome-king" look="lead" />,
    kingEnd: <Text name="wrong-king-end" look="lead" />,
    kingAsk: (
      <div className={c("ch-kingBeat")}>
        <Text name="wrong-king-wonder" look="lead" />
        <Text name="wrong-king-ask" look="lead" />
        {/* (no buttons: the answer comes on the next scroll; 30 Nov, owner) */}
      </div>
    ),
    // the hundred lone kings: one button, and they play out (30 Nov, owner)
    kingPlay: kingSettled ? (narrow ? null : kingComparison) : (
      <div className={c("ch-guess")}>
        <button type="button" disabled={kingAsked} onClick={() => setKingAsked(true)}>
          Let’s see
        </button>
      </div>
    ),
    kingCrowd: (
      <div className={c("ch-afterPlay")} data-on={kingSettled ? "true" : "false"} aria-hidden={!kingSettled || undefined}>
        {kingSettled && !narrow && kingComparison}
        <Text name="wrong-king-crowd" look="lead" />
        {levelSwitch}
      </div>
    ),
    you: <Text name="wrong-you" look="lead" />,
  }

  // ── What the stage shows at each step.
  const scene = React.useMemo(() => {
    // (the steps before the game is played show the board as it stood; "played" plays it)
    // (the answer's dots wait until the lone kings have played out: till then, their boards)
    const kind = name === "kingPlay" || name === "kingCrowd"
      ? (kingSettled ? "kingCrowd" : "kingPlay")
      : { opponents: "observation", outcome: "decide", engine: "decide", played: "outcome", taleb: "choice", kingAsk: "kingEnd" }[name] || name
    const { boards, rank, lit } = QUEEN
    const chose = decision.queen ? [["you", decision.queen === "Resign" ? "You: resign" : "You: play on"]] : []
    const hidden = () => ({ x: VIEW / 2, y: 240, s: 4, o: 0 })
    // every heading: who (in its colour) · what happened, and under it which games
    const title = (who, tone, what) => (
      <>
        <Who tone={tone}>{who}</Who> · {what}
      </>
    )
    const lvlWho = atYours ? "your level" : "my level"
    const gameScene = (game, at, playing) => ({
      // (owner, 29 Nov: "Me · queen down", no move or colour in the heading; the caption has them)
      head: { title: title("Me", "me", game === GAMES.queen ? "queen down" : "lone king"), chips: game === GAMES.queen ? chose : [] },
      label: game === GAMES.queen ? "Me, queen down" : "Me, lone king",
      board: {
        fen: game.fens[at],
        flip: game.flip,
        at: "full",
        caption: !playing || at === 0 ? game.first : `${game.label(at)}${at >= game.fens.length - 1 ? ` · ${game.end}` : ""}`,
      },
      atoms: hidden,
      box: [BOARD.x, BOARD.y, BOARD.x + BOARD.size, BOARD.y + BOARD.size + 40],
      most: 0.72, // the board about 345 px
    })
    const out = (() => {
      switch (kind) {
        case "observation": {
          // giving up = resigning or leaving the game, at once or later (owner's mock-up, 28 Nov)
          const o = OG
          const grid = OB.cell * 10
          return {
            // (per 100: her opponents' queens since the refresh are more than 100, owner 29 Nov)
            head: { title: title("My opponents", "crowd", "queen down"), chips: [["crowd", "Gave up at once"], ["later", "Gave up later"], ["dim", "Played to the end"], ["scale", "1% of lost queens"]], noNum: true },
            label: "My opponents, queen down",
            box: [0, 0, VIEW, grid + 60],
            scaleAt: grid,
            most: Q1_CELL / OB.cell,
            atoms: i => {
              if (i >= o.cases) return null
              const [x, y] = obXY(i)
              return { x, y, s: OB.cell * Q1_DOT, role: i < o.atOnce ? "crowd" : i < o.atOnce + o.later ? "later" : "dim", delay: i * 5 }
            },
            notes: [
              { key: "obs-nums", at: [OB.numX, 0], w: VIEW - OB.numX, h: grid, children: <ObservationNumbers /> },
            ],
          }
        }
        case "decide":
          return gameScene(GAMES.queen, 0, false)
        case "outcome":
          return gameScene(GAMES.queen, queenAt, true)
        case "king":
          return { ...gameScene(GAMES.king, kingAt, true), head: { title: title("Me", "me", "lone king"), chips: [] } }
        case "bridge":
          return { ...gameScene(GAMES.king, 0, false), head: { title: title("Me", "me", "lone king"), chips: [] } }
        // the game over: stalemate, and the question asked beside it
        case "kingEnd":
          return { ...gameScene(GAMES.king, GAMES.king.fens.length - 1, true), head: { title: title("Me", "me", "lone king"), chips: [] } }
        // 100 players at her level with a lone king, who played on: saved or lost, however
        // it was saved (owner, 29 Nov); the queen's 13 dashed over them
        // the hundred lone kings at her level, as the queen's: each board when only the king
        // was left, played out to its last position; saved lit, lost dimmed (30 Nov, owner)
        // (once they have played out, they fold into the answer's dots: on to "kingCrowd")
        case "kingPlay": {
          const K = KING_HUNDRED.boards
          return {
            head: { title: title("Players at my level", "crowd", "lone king"), chips: [["board", "Saved"], ["boardDim", "Lost"]], noNum: true },
            label: "Players at my level, lone king, played on",
            box: [0, 0, VIEW, VIEW + 70],
            ...(kingRevealed ? {} : { board: { fen: GAMES.king.fens.at(-1), flip: GAMES.king.flip, at: "cell" } }),
            atoms: i => {
              if (i >= 100) return null
              const b = K[i]
              const [x, y] = G(i)
              const over = AFTER.get(i) < kingRevealed
              return { x, y, s: 0, b: over ? (b.saved ? 1 : 0.18) : 1, bs: 50, fen: over ? b.final : b.fen, flip: b.flip, delay: kingRevealed ? 0 : fromMiddle(x, y) * 1.2, title: `A player rated ${b.rating}${over ? `: ${b.saved ? "saved" : "lost"}, ${b.after} more moves` : ""}` }
            },
            notes: [{ key: "king-play", at: [0, VIEW + 6], children: <p className={c("ch-stageFine")}>Each board is a real game, when only the king was left.</p> }],
          }
        }
        case "kingCrowd":
          return {
            head: {
              title: title(`Players at ${lvlWho}`, "crowd", "lone king"),
              chips: [["crowd", "Saved"], ["lost", "Lost"], ["ghost", "Queen-down saves"], ...(decision.king ? [["you", `You: ${decision.king.toLowerCase()}`]] : []), ["scale", "1%"]],
              noNum: true,
              summary: narrow ? kingComparison : undefined,
            },
            label: `Players at ${lvlWho} who played on: ${kingSaved}% saved with a lone king and ${LVL.lit}% saved a queen down.`,
            box: [0, 0, VIEW, VIEW + 70],
            scaleAt: VIEW,
            most: Q1_CELL / CELL,
            atoms: i => {
              if (i >= 100) return null
              // (at her level, the same marks as the boards just played, folded: saved first)
              if (!yoursData) {
                const b = KING_HUNDRED.boards[i]
                const [x, y] = G(KING_HUNDRED.rank[i])
                return { x, y, s: CELL * Q1_DOT, role: b.saved ? "crowd" : "lost", b: 0, bs: 32, fen: b.final, flip: b.flip, delay: KING_HUNDRED.rank[i] * 4 }
              }
              const [x, y] = G(i)
              return { x, y, s: CELL * Q1_DOT, role: i < kingSaved ? "crowd" : "lost", delay: i * 4 }
            },
          }
        case "guess": {
          // (before the reveal the boards are real games at her level, whatever the switch says)
          const here = atYours && asked ? lvlWho : "my level"
          const head = { title: title(`Players at ${here}`, "crowd", "queen down"), noNum: true }
          const label = `Players at ${here}, queen down, played on`
          const fine = <p className={c("ch-stageFine")}>Each board is a real game, just after the queen was lost.</p>
          if (!asked) {
            // the reader's guess lights that many boards (in reading order)
            const n = guess
            return {
              head: { ...head, chips: [["youBoard", "Your guess"], ["boardDim", "The other games"]] },
              label,
              // (room under the boards for the note: on a phone it keeps its size)
              box: [0, 0, VIEW, VIEW + 70],
              board: { fen: GAMES.queen.fens[0], flip: false, at: "cell" },
              atoms: i => {
                if (i >= 100) return null
                const [x, y] = G(i)
                const lit = i < n
                return { x, y, s: lit ? 54 : 0, r: 0.06, role: "youBoard", b: lit ? 1 : 0.32, bs: 50, fen: boards[i].fen, flip: boards[i].flip, delay: guessed ? 0 : fromMiddle(x, y) * 1.2 }
              },
              notes: [{ key: "guess-key", at: [0, VIEW + 6], children: fine }],
            }
          }
          // (the hundred real games are hers; at the reader's level, their numbers as dots)
          const fold = settled || yoursData
          return {
            head: {
              ...head,
              chips: fold ? [["crowd", "Saved"], ["lost", "Lost"], ...(guessed ? [["youHollow", "Your guess"]] : []), ["scale", "1%"]] : [["board", "Saved"], ["boardDim", "Lost"]],
            },
            label,
            box: [0, 0, VIEW, VIEW + 70],
            scaleAt: VIEW,
            // (the boards as large as they were; folded into dots, Q1's size)
            ...(fold ? { most: Q1_CELL / CELL } : {}),
            atoms: i => {
              if (i >= 100) return null
              const b = boards[i]
              if (yoursData) {
                const [x, y] = G(i)
                return { x, y, s: CELL * Q1_DOT, role: i < LVL.lit ? "crowd" : "lost", b: 0, bs: 38, fen: b.final, flip: b.flip, delay: i * 6 }
              }
              if (fold) {
                const [x, y] = G(rank[i])
                return { x, y, s: CELL * Q1_DOT, role: b.saved ? "crowd" : "lost", b: 0, bs: 38, fen: b.final, flip: b.flip, delay: rank[i] * 6 }
              }
              const [x, y] = G(i)
              const over = AFTER.get(i) < revealed
              return { x, y, s: 0, b: over ? (b.saved ? 1 : 0.18) : 1, bs: 50, fen: over ? b.final : b.fen, flip: b.flip, delay: 0, title: `A player rated ${b.rating}${over ? `: ${b.saved ? "saved" : "lost"}, ${b.after} more moves` : ""}` }
            },
            notes: fold ? [] : [{ key: "guess-play", at: [0, VIEW + 6], children: fine }],
          }
        }
        // the same 100: resign now, or play on (the payoff and Taleb, one step); its title
        // says it all (owner, 29 Nov). The price, next, is said large over it.
        case "choice":
        case "price":
          return {
            head: {
              title: title(`Players at ${lvlWho}`, "crowd", "resign now or play on?"),
              chips: [["ring", "Resigned"], ["ivory", "Saved"], ["lost", "Lost anyway"], ...chose, ["scale", "1%"]],
              noNum: true,
            },
            label: `Players at ${lvlWho}: resign now or play on`,
            box: [10, 14, VIEW, 530],
            scaleAt: 505,
            most: 0.95,
            atoms: i => {
              if (i >= 100) return null
              const p = (yoursData ? placesFor(LVL.won, LVL.drew) : CHOICE_PLACE)[i]
              return { x: p.x, y: p.y, s: CH.dot, role: p.kind === "lost" ? "lost" : "crowd", delay: p.j * 6 }
            },
          }
        // the same players, by the other player's clock (players at her level only, owner 29 Nov)
        case "clock":
          return {
            head: { title: title(`Players at ${lvlWho}`, "crowd", "queen down, by the other player’s clock"), chips: [["ivory", "Saved"], ["lost", "Lost"], ["scale", "1%"]], noNum: true },
            label: `Players at ${lvlWho}, queen down, played on, by the other player's clock`,
            box: [30, narrow ? -10 : 40, 590, 400], // (room for the names' two lines on a phone)
            scaleAt: 92 + 10 * CL.cell + 62,
            most: Q1_CELL / CL.cell,
            atoms: () => null,
          }
        // every 100 times: her and players at her level (and her last words over her strips);
        // the reader's own, beside hers
        case "mine":
        case "you":
        case "yours": {
          const me = kind !== "yours"
          const yourV = you?.cases ? per100({ gave: you.resigned + you.left, lost: you.on - you.saved, saved: you.saved }) : null
          // their lone kings, counted the same way as hers (queens.js; owner, 29 Nov)
          const yk = you?.king
          const yourK = yk && yk.cases >= MIN_KINGS ? per100({ gave: yk.gave, lost: yk.on - yk.saved, saved: yk.saved }) : null
          const yourLevel = ledgerAt(yourBand ?? MY_BAND)
          return {
            head: me
              ? { title: <><Who tone="me">Me</Who> and <Who tone="crowd">players at my level</Who></>, chips: LEDGER_KEY, noNum: true }
              : { title: yourV ? <><Who tone="you">You</Who> and <Who tone="crowd">players at your level</Who></> : <Who tone="you">You</Who>, chips: yourV ? LEDGER_KEY : [], noNum: true },
            label: me ? "Me and players at my level, every 100 times" : "You",
            box: [0, 0, VIEW, 520],
            align: "start",
            most: 0.95,
            atoms: () => null,
            notes: [
              {
                key: me ? "ledger-me" : "ledger-you",
                at: [0, 0],
                w: VIEW,
                children: me ? (
                  <Ledger sections={LEDGER_ME} quiet={kind === "you"} />
                ) : yourV ? (
                  <Ledger
                    sections={[
                      // the reader beside players at their level, not beside me (30 Nov, owner)
                      { name: "A queen down", rows: [{ who: "you", label: "You", v: yourV }, { who: "them", label: "Players at your level", v: yourLevel.queen }] },
                      ...(yourK ? [{ name: "A lone king", rows: [{ who: "you", label: "You", v: yourK }, { who: "them", label: "Players at your level", v: yourLevel.king }] }] : []),
                    ]}
                  />
                ) : (
                  <div className={c("ch-ledger")} style={{ "--cols": 1 }}>
                    <section>
                      <h3>At move 9, you said</h3>
                      <p className={c("ch-ledgerChoice")}>{decision.queen}</p>
                    </section>
                  </div>
                ),
              },
            ],
          }
        }
        default:
          return { atoms: () => null }
      }
    })()
    const on = k => kind === k
    out.labels = (
      <>
        <Labels on={on("choice") || on("price")}>
          <ChoiceLabels minutes={LVL.minutes} />
        </Labels>
        <Labels on={on("clock")}>
          <ClockLabels narrow={narrow} values={yoursData ? LVL.clock : E.clock.slice(0, 2).map(g => Math.round(g.notLost * 100))} />
        </Labels>
        <Labels on={on("guess") && asked && (settled || yoursData) && guessed}>
          <Ring guess={guess} at={G} r={24} />
        </Labels>
        {/* the queen's 13, dashed over the lone kings: "more" is something you see */}
        <Labels on={on("kingCrowd")}>
          <Ghost n={LVL.lit} />
        </Labels>
      </>
    )
    return out
  }, [name, decision, queenAt, kingAt, guess, guessed, asked, revealed, settled, kingRevealed, kingSettled, kingSaved, kingComparison, narrow, you, atYours, yoursData, LVL, yourBand])

  return (
    <Pinned
      reading
      mark="when-things-go-wrong"
      className={c("ch-wrong")}
      label="What we do when things go wrong"
      steps={NAMES.map(n => ({ text: texts[n] }))}
    >
      {at => (
        <>
          <div className={c("ch-wrongScene")} data-path={KING_STEPS.includes(NAMES[at]) ? "king" : "queen"} data-quiet={["price", "engine", "taleb"].includes(NAMES[at]) ? "true" : "false"}>
            <StepSpy at={at} onStep={setStep} />
            <Stage scene={scene} cell={G(MIDDLE)} />
          </div>
          {/* the engine's assumption, then the price of staying: each said large, alone (owner, 29 Nov) */}
          <Show on={NAMES[at] === "engine"} className={c("ch-big", "ch-priceBig")}>
            <Text name="wrong-play-note" look="statement" />
          </Show>
          <Show on={NAMES[at] === "taleb"} className={c("ch-big", "ch-priceBig")}>
            <Text name="wrong-taleb" look="statement" />
          </Show>
          <Show on={NAMES[at] === "price"} className={c("ch-big", "ch-priceBig")}>
            <Price minutes={LVL.minutes} lit={LVL.lit} />
          </Show>
        </>
      )}
    </Pinned>
  )
}
