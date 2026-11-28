"use client"

import * as React from "react"

import { useStill } from "./follow"
import { c, Guess, Pinned, Text } from "./parts"
import { useReader, useTell } from "./reader"
import { YourQueens } from "./you"
import { BOARD, Labels, Stage, VIEW } from "./wrong-stage"
import engine from "./wrong-engine.json"
import data from "./wrong.json"
import paths from "./wrong-paths.json"

// Part III, second question: what we do when things go wrong. One stage, as in
// the Part III prototype (wrong-stage.js): the same marks move from step to step.
//   observation  100 opponents who lost their queen against her: who gave up (resigned
//                or left), at once or later; the numbers beside the dots (owner's mock-up)
//   decide       her own game, on the story's ivory and grey board, and the reader's choice
//   outcome      the rest of that game, played out on its own once the step is reached
//   guess        the board shrinks into one of 100 real games of players at her level
//                (rapid, rated 600–799), a queen down: how many of those who played on
//                avoided defeat? The reader's guess lights that many boards; "Let's see."
//                plays the hundred out, then they fold into dots, those not lost first.
//                Scrolling on without asking shows them played out. (28 Nov, the
//                owner's mock-up; "How they came back" removed.)
//   payoff,      the choice: resign (−8, a hundred rings) or play on (~3 more minutes:
//   taleb        won, drew, lost anyway), straight from the hundred (owner, 28 Nov: no
//                price chart between them)
//   clock        four hundreds, one for each of the other player's clocks
//   levels       by rating, every lost queen: gave up at once, played on and lost,
//                played on and did not lose; the minutes playing on costs, per band
//   bridge       "But it can get worse…", over the lone king's board, still
//   king         her lone-king game played out to the three-queens stalemate, and the
//                reader's one tap: more or fewer saves than a queen down?
//   kingCrowd    100 players at her level left with only their king who played on:
//                27 did not lose, all draws (stalemate, another draw)
//                (the lone king as approved in the v2 prototype, 28 Nov; the old
//                "go deeper" hundred and the meet step are gone)
//   mine         "And that's me.": her games a queen down and with a lone king (games,
//                played on, didn't lose, a bar each), as the owner's mock-up; at the
//                right, her saves against what players in her situations saved
//   yours        "And that's you.": the reader's choice at move 9 and, if their games
//                were read, their own queens counted by the same rules (queens.js)
//   you          her own words, the last of the section
// (wrong-paths.json from analysis/export_wrong_paths.py, her own numbers in it
// from export_wrong_her.py; wrong.json from export_wrong.py for her games;
// wrong-engine.json from export_wrong_site.py: the queen's hundred, the clock, the
// ratings and her opponents' giving up, every position checked with Stockfish, as
// in the v2 prototype, analysis/out/wrong-v2.html.)
//
// Colours, as in the prototype: ivory, games not lost (and opponents who
// resigned); grey and dark, the rest; clay, the author; green, only ever the
// reader (their guesses, their choice, their games).

const D = data.decision
const KG = paths.kingGame
const HER = paths.her
const signed = v => (v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : "0")
const side = colour => (colour === "b" ? "Black" : "White")
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const in100 = v => Math.round(v * 100)
// time, to the whole minute and marked as approximate (owner, 28 Nov): 2.76 → "~3 min"
const mins = minutes => `~${Math.max(1, Math.round(minutes))} min`
const E = engine
const GAME_MIN = mins(E.level.minutes.game)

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
    first: `Move ${D.move} · I play ${side(D.colour)} · Stockfish ${signed(D.eval)}: lost`,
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
    first: `I play ${side(KG.colour)} · only my king is left`,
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
// by rating, as in the v2 prototype: a row a band, one bar of every lost queen at that
// level (gave up at once, played on and lost, played on and did not lose), the price at the right
const LV = { x0: 112, w: 200, y: i => 64 + i * 58, h: 22 }
// her opponents: the hundred dots at the left, the numbers beside them (as Q1's "How their
// lost games end")
const OB = { cell: 34, numX: 384 }
const OG = E.opponentsGave
const obXY = i => [(i % 10 + 0.5) * OB.cell, (Math.floor(i / 10) + 0.5) * OB.cell]
// the choice: resign at the left, play on at the right, a row per outcome
const CH = { resX: 20, playX: 330, rows: { won: 110, drew: 200, lost: 290 }, cell: 25 }
const choiceOf = b => (b.end === "lost" ? "lost" : b.end === "won" ? "won" : "drew")
// the clock: four hundreds, one per clock
// (the second row a little lower, so on a phone, where the labels take more of the
// drawing, its names stay clear of the first row's dots)
const CL = { at: [[40, 92], [330, 92], [40, 420], [330, 420]], cell: 20 }
// the choice: within each row, the order the marks take (by outcome)
const CHOICE_PLACE = (() => {
  const seen = { won: 0, drew: 0, lost: 0 }
  return engineBoards().map(b => {
    const kind = choiceOf(b)
    const j = seen[kind]++
    return { kind, j, x: CH.playX + (j % 10 + 0.5) * CH.cell, y: CH.rows[kind] + Math.floor(j / 10) * CH.cell + (kind === "lost" ? 2 : 0) }
  })
})()
// the queen's hundred, those not lost first
const QUEEN = (() => {
  const boards = engineBoards()
  return { boards, rank: savedRank(boards), lit: 100 - E.level.counts.lost }
})()
// the lone king: 100 players at her level who played on (stalemates, other draws, lost)
const KING = paths.king.counts
const KING_SAVED = KING.stalemate + KING.drew + KING.won

// Tells the scene which step the reader is on (the controls in the texts need it too).
const StepSpy = ({ at, onStep }) => {
  React.useEffect(() => onStep(at), [at, onStep])
  return null
}

// The steps, in reading order: the queen, the lone king, then the people (her, the
// reader) and her last words. (The queen's guess and its hundred played out are one step.)
const namesOf = yours => [
  "observation", "decide", "outcome", "guess", "payoff", "taleb", "clock", "levels",
  "bridge", "king", "kingCrowd",
  "mine", ...(yours ? ["yours"] : []), "you",
]
const KING_STEPS = ["bridge", "king", "kingCrowd"]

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
const LevelLabelsDrawn = ({ you }) => {
  const R = E.levels
  const few = R.filter(r => r.n < 2000)
  const youRow = you && you.cases ? { gave: (you.resigned + you.left) / you.cases, onLost: (you.on - you.saved) / you.cases, onSaved: you.saved / you.cases, of: you.on ? you.saved / you.on : null } : null
  const Bar = ({ r, y, kind }) => {
    const a = r.gave * LV.w
    const b = r.onLost * LV.w
    const c_ = r.onSaved * LV.w
    return (
      <g data-kind={kind}>
        <rect x={LV.x0} y={y} width={Math.max(0, a - 2)} height={LV.h} rx={3} className={c("ch-stageBarGave")} vectorEffect="non-scaling-stroke" />
        <rect x={LV.x0 + a} y={y} width={Math.max(0, b - 2)} height={LV.h} rx={3} className={c("ch-stageBarLost")} />
        <rect x={LV.x0 + a + b} y={y} width={Math.max(1, c_)} height={LV.h} rx={3} className={c("ch-stageBarSaved")} />
      </g>
    )
  }
  const foot = LV.y(R.length + (youRow ? 1 : 0)) + 4
  return (
    <>
      {/* one above the other, stepped in the labels' own size (they keep their size
          on screen, so on a phone they take more of the drawing): side by side
          they ran into each other there */}
      <T x={LV.x0} y={LV.y(0) - 8} dy="-2.9em" kind="note">every 100 lost queens at that level</T>
      <T x={590} y={LV.y(0) - 8} dy="-1.65em" anchor="end" kind="note">playing on costs</T>
      <T x={590} y={LV.y(0) - 8} dy="-0.45em" anchor="end">for a chance of not losing</T>
      {R.map((r, i) => {
        const mine = r.band === E.level.band
        return (
          <g key={r.band}>
            <T x={LV.x0 - 12} y={LV.y(i) + 16} anchor="end" kind={mine ? "me" : "note"}>{r.band}</T>
            <Bar r={r} y={LV.y(i)} />
            <T x={590} y={LV.y(i) + 16} anchor="end" kind={mine ? "me" : "note"}>
              {mins(r.gameSec / 60)} for {in100(r.savedOfOn)} in 100{r.n < 2000 ? " *" : ""}
            </T>
          </g>
        )
      })}
      {youRow ? (
        <g className={c("ch-stageYou")}>
          <T x={LV.x0 - 12} y={LV.y(R.length) + 16} anchor="end" kind="you">You</T>
          <Bar r={youRow} y={LV.y(R.length)} kind="you" />
          {youRow.of != null ? <T x={590} y={LV.y(R.length) + 16} anchor="end" kind="you">{in100(youRow.of)} in 100</T> : null}
        </g>
      ) : null}
      {few.length ? <T x={LV.x0} y={foot}>* few games ({few.map(r => `${r.n.toLocaleString("en")} lost queens at ${r.band}`).join(", ")})</T> : null}
    </>
  )
}
// the choice: resigning is a hundred rings at −8; playing on, the hundred by outcome
const ChoiceLabelsDrawn = () => (
  <>
    <T x={CH.resX} y={40} kind="name">Resign</T>
    <T x={CH.resX} y={62}>now</T>
    <T x={CH.playX} y={40} kind="name">Play on</T>
    <T x={CH.playX} y={62}>{GAME_MIN.replace(" min", "")} more minutes</T>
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
    {Array.from({ length: 100 }, (_, i) => (
      <rect key={i} x={CH.resX + (i % 10) * 22 + 3} y={CH.rows.lost - 9 + Math.floor(i / 10) * 22 + 3} width={16} height={16} rx={8} className={c("ch-stageDot")} data-kind="ring" vectorEffect="non-scaling-stroke" />
    ))}
  </>
)
// the clock: a hundred for each of the other player's clocks, the saved lit
const ClockLabelsDrawn = () =>
  E.clock.map((g, k) => {
    const [x0, y0] = CL.at[k]
    const n = in100(g.notLost)
    return (
      <g key={g.label}>
        <T x={x0} y={y0 - 14} dy="-2.8em" kind="note">{g.label}</T>
        <T x={x0} y={y0 - 14} kind="num">{n}<tspan className={c("ch-stageUnit")}> in 100</tspan></T>
        {Array.from({ length: 100 }, (_, i) => (
          <rect key={i} x={x0 + (i % 10) * CL.cell + 2} y={y0 + Math.floor(i / 10) * CL.cell + 2} width={CL.cell - 4} height={CL.cell - 4} rx={(CL.cell - 4) / 2} className={c("ch-stageDot")} data-on={i < n ? "true" : "false"} />
        ))}
      </g>
    )
  })
// read as Q1's squares: whose (here, which game), then how many in 100, then the dots
// The labels do not change while a game plays out or the hundred are revealed
// (the stage is drawn again every 50–110 ms then): kept, not drawn again.
const Ring = React.memo(RingDrawn)
const LevelLabels = React.memo(LevelLabelsDrawn)
const ChoiceLabels = React.memo(ChoiceLabelsDrawn)
const ClockLabels = React.memo(ClockLabelsDrawn)

// a key under a chart, as in the owner's mock-up, in the story's own rectangular labels
const Key = ({ items }) => (
  <p className={c("ch-ratingChips", "ch-stageKey")}>
    {items.map(([tone, text]) => (
      <span key={tone + text} className={c("ch-ratingChip")} data-tone={tone}>
        {text}
      </span>
    ))}
  </p>
)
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
        <b>{r.n}</b>
        <span>{r.name}</span>
      </div>
    ))}
  </div>
)

// "And that's me." / "And that's you." (owner's mock-up, 28 Nov): per case, games, played
// on and didn't lose, and a bar of the same (didn't lose, then played on, then gave up)
const share = (n, of) => `${of ? (100 * n) / of : 0}%`
const Ledger = ({ who, rows }) => (
  <div className={c("ch-ledger")} data-who={who}>
    {rows.map(r => (
      <section key={r.name}>
        <h3>{r.name}</h3>
        <div className={c("ch-ledgerNums")}>
          <span>
            <b>{r.cases}</b>Games
          </span>
          <span data-tone="on">
            <b>{r.on}</b>Played on
          </span>
          <span>
            <b>{r.saved}</b>Didn’t lose
          </span>
        </div>
        <div className={c("ch-ledgerBar")} aria-hidden="true">
          <i data-tone="saved" style={{ width: share(r.saved, r.cases) }} />
          <i data-tone="on" style={{ width: share(r.on - r.saved, r.cases) }} />
        </div>
        {r.note ? <p className={c("ch-ledgerNote")}>{r.note}</p> : null}
      </section>
    ))}
    <Key items={[[`${who}On`, "Continued"], [who, "Continued and avoided defeat"]]} />
  </div>
)
const HER_ROWS = [
  { name: "A queen down", cases: HER.queen.cases, on: HER.queen.on, saved: HER.queen.saved },
  { name: "A king alone", cases: HER.king.lone, on: HER.king.lone - HER.king.gaveup, saved: HER.king.saved, note: `${HER.king.stalemate} of the ${HER.king.saved} non-losses were stalemates.` },
]
// the reader: what they chose at move 9, and what they do in their own games
const mostlyOn = q => q.on * 2 >= q.cases
const yourLine = (choice, q) => {
  if (!q) return null
  if (!choice) return mostlyOn(q) ? "In your own games, you mostly play on." : "In your own games, you mostly resign."
  const said = choice === "Play on"
  return said === mostlyOn(q) ? "And in your own games, you do." : said ? "Yet in your own games, you mostly resign." : "Yet in your own games, you mostly play on."
}

export const Wrong = () => {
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
  // (found, but too few lost queens to count: said so in their step)
  const found = Boolean(useReader().chesscom)
  // the reader's own step, once they have chosen at move 9 or their games were read
  const yours = Boolean(decision.queen || you?.cases)
  const NAMES = React.useMemo(() => namesOf(yours), [yours])
  const still = useStill()
  const name = NAMES[step] || "observation"

  // her two games play out on their own when their step is reached
  const queenAt = usePlay(name === "outcome", GAMES.queen.fens.length - 1, still, lastScroll)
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

  const choose = (key, options, label) => (
    <Guess label={label} options={options} value={decision[key]} onChange={v => setDecision(all => ({ ...all, [key]: v }))} />
  )
  const texts = {
    // (its first line opens the question under its name, opening.js; the rest is here)
    // (YourQueens draws nothing: it counts the reader's lost queens once their games are read)
    observation: (
      <>
        <Text name="wrong-observation" look="lead" className={c("ch-afterFirst")} />
        <YourQueens />
      </>
    ),
    // "Now it's you.", the position small and quiet, then the question (owner, 28 Nov)
    decide: (
      <>
        <Text name="wrong-decide" look="lead" />
        <Text name="wrong-decide-facts" className={c("ch-decideFacts")} />
        <Text name="wrong-decide-ask" look="lead" />
        {choose("queen", ["Resign", "Play on"], "Your decision")}
      </>
    ),
    outcome: <Text name="wrong-outcome" look="lead" />,
    // as the owner's mock-up (28 Nov): the question, the guess large, "Let's see."; then
    // the guess beside the real number, what it means, "Try again"
    guess: (
      <>
        <Text name="wrong-guess" look="lead" />
        {!asked ? (
          <div className={c("ch-guessAsk")}>
            <Text name="wrong-guess-ask" look="lead" />
            <label className={c("ch-guessBig")}>
              <span>
                <b>{guess}</b> in 100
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
                aria-label="Your guess: how many of the 100 avoided defeat"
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
                Let’s see.
              </button>
            </div>
          </div>
        ) : (
          <div className={c("ch-guessDone")}>
            <div className={c("ch-guessVs")} aria-live="polite">
              {guessed ? (
                <span data-tone="you">
                  <small>Your guess</small>
                  <b>{guess}</b>
                </span>
              ) : null}
              <span data-tone="them" data-on={played ? "true" : "false"}>
                <small>Actual</small>
                <b>{played ? QUEEN.lit : "\u00a0"}</b>
              </span>
            </div>
            <div className={c("ch-afterPlay")} data-on={played ? "true" : "false"} aria-hidden={played ? undefined : "true"}>
              <Text name="wrong-play" look="lead" />
              <Text name="wrong-play-note" className={c("ch-guessNote")} />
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
    payoff: <Text name="wrong-payoff" look="lead" />,
    taleb: <Text name="wrong-taleb" look="lead" />,
    clock: <Text name="wrong-clock" look="lead" />,
    levels: <Text name="wrong-levels" look="lead" />,
    // her saves against what players in her situations saved (owner's mock-up)
    mine: (
      <>
        <Text name="wrong-mine" look="lead" />
        <div className={c("ch-guessVs")}>
          <span data-tone="me">
            <small>I saved</small>
            <b>{HER.queen.saved}</b>
          </span>
          <span data-tone="ink">
            <small>Expected</small>
            <b>{Math.round(HER.queen.expected)}</b>
          </span>
        </div>
        <Text name="wrong-mine-note" className={c("ch-guessNote", "ch-mineNote")} />
        <Text name="wrong-mine-end" look="lead" />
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
            <p className={c("ch-text", "ch-lead")}>{yourLine(decision.queen, you)}</p>
            <div className={c("ch-guessVs")}>
              <span data-tone="you">
                <small>You saved</small>
                <b>{you.saved}</b>
              </span>
              <span data-tone="ink">
                <small>Expected</small>
                <b>{Math.round(you.expected)}</b>
              </span>
            </div>
            <p className={c("ch-text", "ch-guessNote")}>Your queen-down games in rapid, the last 12 months, counted the same way as mine.</p>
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
    bridge: <Text name="wrong-bridge" look="lead" />,
    // her game, then one tap: more or fewer saves than a queen down? (v2 prototype)
    king: (
      <div className={c("ch-kingBeat")}>
        <Text name="wrong-king" look="lead" />
        <Text name="wrong-outcome-king" look="lead" />
        <Text name="wrong-king-ask" look="lead" />
        {choose("king", ["Fewer", "About the same", "More"], "Your answer")}
      </div>
    ),
    kingCrowd: <Text name="wrong-king-crowd" look="lead" />,
    you: <Text name="wrong-you" look="lead" />,
  }

  // ── What the stage shows at each step.
  const scene = React.useMemo(() => {
    const kind = name
    const { boards, rank, lit } = QUEEN
    const chose = decision.queen ? [["you", decision.queen === "Resign" ? "You: resign" : "You: play on"]] : []
    const hidden = () => ({ x: VIEW / 2, y: 240, s: 4, o: 0 })
    const gameScene = (game, at, playing) => ({
      // named by the case it is, the same names as in the words: a queen down, a lone king
      head: { title: game === GAMES.queen ? "Queen down" : "Lone king", chips: game === GAMES.queen ? chose : [] },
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
          // giving up = resigning or leaving the game (owner, 28 Nov), at once or later
          // (as the owner's mock-up, 28 Nov: the dots at the left, the numbers beside them,
          // the key under them)
          const o = OG
          const grid = OB.cell * 10
          return {
            head: { title: "My opponents, a queen down", sub: `Out of ${o.cases} opponents who lost their queen` },
            box: [0, 0, VIEW, grid + 60],
            most: 0.95,
            atoms: i => {
              if (i >= o.cases) return null
              const [x, y] = obXY(i)
              return { x, y, s: 24, role: i < o.atOnce ? "crowd" : i < o.atOnce + o.later ? "later" : "dim", delay: i * 5 }
            },
            notes: [
              { key: "obs-nums", at: [OB.numX, 0], w: VIEW - OB.numX, h: grid, children: <ObservationNumbers /> },
              { key: "obs-key", at: [0, grid + 6], children: <Key items={[["crowd", "At once"], ["later", "Later"], ["dim", "To the end"]]} /> },
            ],
          }
        }
        case "decide":
          return gameScene(GAMES.queen, 0, false)
        case "outcome":
          return gameScene(GAMES.queen, queenAt, true)
        case "king":
          return { ...gameScene(GAMES.king, kingAt, true), head: { title: "Lone king", chips: [] } }
        case "bridge":
          return { ...gameScene(GAMES.king, 0, false), head: { title: "Lone king", chips: [] } }
        // 100 players at her level, only the king left, who played on (v2 prototype)
        case "kingCrowd":
          return {
            head: {
              title: "100 players at my level, only the king left",
              chips: [["ivory", "Stalemate"], ["faint", "Another draw"], ["lost", "Lost"], ...(decision.king ? [["you", `You: ${decision.king.toLowerCase()}`]] : [])],
            },
            num: { n: KING_SAVED, unit: "in 100 did not lose, all of them draws" },
            atoms: i => {
              if (i >= 100) return null
              const [x, y] = G(i)
              return { x, y, s: 32, role: i < KING.stalemate ? "crowd" : i < KING_SAVED ? "faint" : "lost", delay: i * 4 }
            },
          }
        case "guess": {
          const head = { title: "100 real games", sub: "A queen down · comparable players who continued" }
          const fine = <p className={c("ch-stageFine")}>Each board is a real game, just after the queen was lost.</p>
          if (!asked) {
            // the reader's guess lights that many boards (in reading order)
            const n = guess
            return {
              head,
              // (room under the boards for the key and the note: on a phone they keep their size)
              box: [0, 0, VIEW, VIEW + 130],
              board: { fen: GAMES.queen.fens[0], flip: false, at: "cell" },
              atoms: i => {
                if (i >= 100) return null
                const [x, y] = G(i)
                const lit = i < n
                return { x, y, s: lit ? 54 : 0, r: 0.06, role: "youBoard", b: lit ? 1 : 0.32, bs: 50, fen: boards[i].fen, flip: boards[i].flip, delay: guessed ? 0 : fromMiddle(x, y) * 1.2 }
              },
              notes: [{ key: "guess-key", at: [0, VIEW + 6], children: <><Key items={[["youBoard", "Your prediction"], ["boardDim", "Remaining games"]]} />{fine}</> }],
            }
          }
          const fold = settled
          return {
            head,
            box: [0, 0, VIEW, VIEW + 130],
            atoms: i => {
              if (i >= 100) return null
              const b = boards[i]
              if (fold) {
                const [x, y] = G(rank[i])
                return { x, y, s: 38, role: b.saved ? "crowd" : "lost", b: 0, bs: 38, fen: b.final, flip: b.flip, delay: rank[i] * 6 }
              }
              const [x, y] = G(i)
              const over = AFTER.get(i) < revealed
              return { x, y, s: 0, b: over ? (b.saved ? 1 : 0.18) : 1, bs: 50, fen: over ? b.final : b.fen, flip: b.flip, delay: 0, title: `A player rated ${b.rating}${over ? `: ${b.saved ? "avoided defeat" : "lost"}, ${b.after} more moves` : ""}` }
            },
            notes: [
              fold
                ? { key: "guess-done", at: [0, VIEW + 6], children: <Key items={[["crowd", "Avoided defeat"], ["lost", "Lost"], ...(guessed ? [["youHollow", "Your guess"]] : [])]} /> }
                : { key: "guess-play", at: [0, VIEW + 6], children: <><Key items={[["board", "Avoided defeat"], ["boardDim", "Lost"]]} />{fine}</> },
            ],
          }
      }
        case "taleb":
        case "payoff":
          // the choice, as in the v2 prototype
          return {
            head: { title: "The choice", chips: [["dim", "Resign"], ["ivory", "Did not lose"], ["lost", "Lost anyway"], ...chose] },
            num: { n: GAME_MIN, unit: `for ${lit} in 100 not losing` },
            box: [10, 14, VIEW, 522],
            most: 0.95,
            atoms: i => {
              if (i >= 100) return null
              const p = CHOICE_PLACE[i]
              return { x: p.x, y: p.y, s: 17, role: p.kind === "lost" ? "lost" : "crowd", delay: p.j * 6 }
            },
          }
        case "clock":
          return {
            head: { title: "Every 100 games, by the other player’s clock", chips: [["ivory", "Did not lose"], ["lost", "Lost"]] },
            num: { n: in100(E.clock[0].notLost), unit: "in 100, other player under a minute" },
            box: [30, -6, 540, 628],
            most: 0.95,
            atoms: () => null,
          }
        case "levels": {
          const R = E.levels
          const mine = R.find(r => r.band === E.level.band)
          const rows = R.length + (you && you.cases ? 1 : 0)
          return {
            box: [0, -44, VIEW, LV.y(rows) + 14],
            most: 0.95,
            head: { title: "By rating, every lost queen", chips: [["dim", "Gave up at once"], ["lost", "Played on, lost"], ["ivory", "Played on, did not lose"], ...(you ? [["you", "You"]] : [])] },
            num: { n: mins(mine.gameSec / 60), unit: `for ${in100(mine.savedOfOn)} in 100 at my level` },
            atoms: () => null,
          }
        }
        // "And that's me." (and her last words over it); "And that's you."
        case "mine":
        case "you":
        case "yours": {
          const me = kind !== "yours"
          return {
            head: { title: me ? "And that’s me." : "And that’s you.", sub: "" },
            box: [0, 0, VIEW, 470],
            align: "start",
            most: 0.95,
            atoms: () => null,
            notes: [
              {
                key: me ? "ledger-me" : "ledger-you",
                at: [0, 0],
                w: VIEW,
                children: me ? (
                  <Ledger who="me" rows={HER_ROWS} />
                ) : you?.cases ? (
                  <Ledger who="you" rows={[{ name: "A queen down", cases: you.cases, on: you.on, saved: you.saved }]} />
                ) : (
                  <div className={c("ch-ledger")} data-who="you">
                    <section>
                      <h3>A queen down, at move 9</h3>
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
        <Labels on={on("payoff") || on("taleb")}>
          <ChoiceLabels />
        </Labels>
        <Labels on={on("clock")}>
          <ClockLabels />
        </Labels>
        <Labels on={on("guess") && asked && settled && guessed}>
          <Ring guess={guess} at={G} r={24} />
        </Labels>
        <Labels on={on("levels")}>
          <LevelLabels you={you} />
        </Labels>
      </>
    )
    return out
  }, [name, decision, queenAt, kingAt, guess, guessed, asked, revealed, settled, you])

  return (
    <Pinned
      reading
      mark="when-things-go-wrong"
      className={c("ch-wrong")}
      label="What we do when things go wrong"
      steps={NAMES.map(n => ({ text: texts[n] }))}
    >
      {at => (
        <div className={c("ch-wrongScene")} data-path={KING_STEPS.includes(NAMES[at]) ? "king" : "queen"}>
          <StepSpy at={at} onStep={setStep} />
          <Stage scene={scene} cell={G(MIDDLE)} />
        </div>
      )}
    </Pinned>
  )
}
