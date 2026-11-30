"use client"

import * as React from "react"

import { CLUB_REST, ClubBoard } from "./club"
import { Dive } from "./dive"
import { c, Pinned, Show, Text, useNarrow } from "./parts"
import { RatingStory } from "./ratings"
import { useReader, useTell } from "./reader"
import { YouHop, YouOnChessCom } from "./you"
import { GROUPS, crowdStage } from "./crowd"
import { NameQuiz } from "./say"

// The pinned scenes of the chess story: the club in London (Part II), and the
// three questions put to the data. Where a graphic is not made yet, a box says
// what will stand there; each is replaced as its part is built.

// What the scene shows at each step: the club's board, as the London System
// is set up and the professor leans in; his question, alone; "How did he
// know?", alone; the board again; the central question, alone; the board
// among the thousand games.
// (30 Nov, owner: the club first, then the London System learned before it;
// after "How did he know?", what others had said, at the board again)
const VIEWS = ["club", "club", "club", "quiet", "quiet", "club", "club", "club", "quiet", "club", "club", "many", "many", "many"]

// How a game ended, for the tiny board under the reader's pointer.
const LONG = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
const noteOf = ([day, result, how, colour, kind, rating]) =>
  `${LONG.format(new Date(day))} · ${result === "drew" ? `drawn (${how})` : `${result} ${how === "on time" ? how : `by ${how}`}`} · ${colour === "w" ? "White" : "Black"} · ${kind} · opponent ${rating}`

// The thousand boards (boards.webp: 37 by 27, the middle place left for the
// club's board). Pointing at one, or tapping it, says what game it was.
const COLS = 37
const ROWS = 27
const MIDDLE = ((ROWS - 1) / 2) * COLS + (COLS - 1) / 2
// Where the reader's own place goes, once they have given their username: one
// board beside the club's, drawn over one of hers.
const YOUR_COL = (COLS - 1) / 2 + 1
const YOUR_ROW = (ROWS - 1) / 2
const YOURS = YOUR_ROW * COLS + YOUR_COL
const Boards = () => {
  const [note, setNote] = React.useState(null)
  const found = useReader().chesscom
  const notes = React.useRef(null)
  const look = event => {
    const box = event.currentTarget.getBoundingClientRect()
    const col = Math.floor(((event.clientX - box.left) / box.width) * COLS)
    const row = Math.floor(((event.clientY - box.top) / box.height) * ROWS)
    const place = row * COLS + col
    if (col < 0 || row < 0 || col >= COLS || row >= ROWS || place === MIDDLE) return setNote(null)
    if (found && place === YOURS) {
      const games = found.rapid.games + found.bullet.games
      return setNote({ text: `You, on Chess.com · ${games} rapid and bullet games`, x: event.clientX - box.left, y: event.clientY - box.top, w: box.width })
    }
    const index = place > MIDDLE ? place - 1 : place
    const show = list => setNote({ text: noteOf(list[index]), x: event.clientX - box.left, y: event.clientY - box.top, w: box.width })
    if (notes.current) show(notes.current)
    else
      fetch("/images/stories/chess/board-notes.json")
        .then(response => response.json())
        .then(data => show((notes.current = data.notes)))
        .catch(() => {})
  }
  return (
    // A mouse shows the note as it moves; a finger only on a tap (a click), so a
    // finger scrolling over the boards neither pops notes up nor costs a frame.
    <div
      className={c("ch-minisBox")}
      onPointerMove={event => event.pointerType === "mouse" && look(event)}
      onClick={look}
      onPointerLeave={event => event.pointerType === "mouse" && setNote(null)}
    >
      <img
        src="/images/stories/chess/boards.webp"
        alt="Hundreds of tiny chessboards in a grid: how the author’s last thousand games ended, her pieces in clay, her opponents’ in slate blue. Point at one to see the game."
        width={1776}
        height={1296}
        decoding="async"
      />
      {found ? (
        <span
          className={c("ch-yourBoard")}
          aria-hidden="true"
          style={{ left: `${(YOUR_COL / COLS) * 100}%`, top: `${(YOUR_ROW / ROWS) * 100}%`, width: `${100 / COLS}%`, height: `${100 / ROWS}%` }}
        >
          <i data-you-board="" />
        </span>
      ) : null}
      {note ? (
        <span className={c("ch-boardNote")} style={{ left: Math.min(note.x, note.w - 230), top: note.y }} role="status">
          {note.text}
        </span>
      ) : null}
    </div>
  )
}

// Part II after the strangers (who are on the phone in wooden.js): the club in
// London, where the London System is set up and the professor leans in; his
// question, the story's turn, alone and quiet; what it might have meant; the
// question the rest of the story asks; and the thousand games the data holds.
export const People = () => {
  // (on a phone the last step stands taller, so it needs less rest after the zoom)
  const narrow = useNarrow()
  return (
  <Pinned
    open
    reading
    className={c("ch-club")}
    overlay={<Dive during={13} />}
    label="The professor at the London chess club"
    steps={[
      { text: <Text name="club" look="lead" /> },
      // the London System is set up on the board while this step's stretch passes
      { text: <Text name="club-prep" look="lead" />, rest: CLUB_REST },
      { text: <Text name="professor" look="lead" /> },
      // his question, then "How did he know?", then the central question: each alone, in the scene
      {},
      {},
      // what others said, quieter, between his rightness and that day (30 Nov, owner)
      { text: <><Text name="professor-right" look="lead" /><Text name="professor-right-quotes" look="aside" className={c("ch-rightQuotes")} /><Text name="professor-right-end" look="lead" className={c("ch-rightEnd")} /></> },
      { text: <Text name="professor-maybe" look="lead" /> },
      { text: <Text name="stayed" look="lead" /> },
      {},
      // "I work with data", at the club's board alone (30 Nov, owner); then every game
      { text: <Text name="by-then" look="lead" /> },
      { text: <Text name="data-work" look="lead" /> },
      // the numbers under the rabbit hole, in the same look again (30 Nov, owner)
      { text: <><Text name="boards" look="lead" /><Text name="boards-note" look="lead" className={c("ch-boardsNote")} /></> },
      // the hinge: Chess.com keeps every game, so the reader's are in there too
      { text: <YouOnChessCom where="hinge" />, rest: 0.4, mark: "your-username", place: "username" },
      { mark: "the-investigation", rest: narrow ? 1.7 : 2.6 },
    ]}
  >
    {step => (
      <>
        <div className={c("ch-games")}>
          {/* How the author's last 998 games ended, each a tiny board
              (scripts/stories/chess/make-boards.cjs); the middle place is the
              club's. */}
          <Show on={step >= 11} className={c("ch-minis")}>
            <Boards />
          </Show>
          <div className={c("ch-boardwrap")} data-view={VIEWS[step]}>
            {/* The club: its own board, pink and white. The two players are
                hands (club.js); the professor, who leans in once the opening is
                played, is the scene's one figure. */}
            <Show on={step >= 2 && step <= 8} className={c("ch-professor")}>
              <img
                src="/images/stories/chess/professor.webp"
                srcSet="/images/stories/chess/professor-300.webp 300w, /images/stories/chess/professor.webp 520w"
                sizes="(max-width: 60rem) 45vw, 380px"
                alt="An older man in a dark jacket, seen from behind, bows over the board, his hands clasped behind his back."
                width={520}
                height={778}
                decoding="async"
              />
            </Show>
            <Show on className={c("ch-clubBoard")}>
              <ClubBoard during={1} />
            </Show>
            <Show on={step === 0} className={c("ch-place")}>
              <svg viewBox="0 0 10 14" aria-hidden="true">
                <path d="M5 0.6a4.2 4.2 0 0 0-4.2 4.2C0.8 8 5 13.4 5 13.4S9.2 8 9.2 4.8A4.2 4.2 0 0 0 5 0.6Zm0 5.9a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4Z" />
              </svg>
              London
              <span>early 2026</span>
            </Show>
          </div>
        </div>
        {/* the reader's dot, from the username box into their board */}
        <YouHop during={13} />
        {/* The turn of the story, each alone and quiet: everything else dims. */}
        <Show on={step === 3} className={c("ch-big")}>
          <Text name="professor-quote" look="statement" />
        </Show>
        <Show on={step === 4} className={c("ch-big")}>
          <Text name="professor-how" look="large" />
        </Show>
        <Show on={step === 8} className={c("ch-big")}>
          <Text name="central" look="statement" />
        </Show>
      </>
    )}
  </Pinned>
  )
}

// Part III, first question: what we say about ourselves. Her own prediction
// against her games, then what usernames say against the ratings of the
// opponents you meet (say.js, from real games). Its words scroll beside the
// graphic, as everywhere since Part I.
// Reserve the tallest passage above the chart on phones. Measuring all passages
// keeps the graphic in one place as the words change, including at larger text sizes.
const SayGraphics = ({ step, revealed, guesses }) => {
  const box = React.useRef(null)
  const narrow = useNarrow()
  React.useLayoutEffect(() => {
    const pin = box.current.closest("section")
    const copies = pin.querySelectorAll(`.${c("ch-told")} > div`)
    const measure = () => pin.style.setProperty("--say-copy", `${Math.max(0, ...Array.from(copies, el => el.getBoundingClientRect().height))}px`)
    const observer = new ResizeObserver(measure)
    copies.forEach(el => observer.observe(el))
    measure()
    return () => observer.disconnect()
  }, [narrow])
  return (
    <div ref={box} className={c("ch-stack", "ch-sayGraphics")}>
      <RatingStory step={step} revealed={revealed} guesses={guesses} />
    </div>
  )
}

export const Say = () => {
  // What the reader guessed for each kind of username (this reading only).
  const [guesses, setGuesses] = React.useState({})
  const withYou = Boolean(useReader().chesscom)
  useTell("names", guesses)
  const guess = (key, value) => setGuesses(all => ({ ...all, [key]: value }))
  return (
    <section className={c("ch-saySection")} aria-label="Claims and evidence">
      <Pinned
        reading
        className={c("ch-sayPin")}
        label="What we say about ourselves"
        steps={[
          // its line ("Before judging others…") opens the question under its name,
          // at the end of the dive (dive.js), over this scene, dimmed: the question
          // starts two screens early, under the dive, and the message then stands alone
          { rest: 2 },
          // beside the message alone, the words come nearer the middle
          { text: <Text name="say-claim" look="lead" />, rest: 0.25, place: "near" },
          // the ratings over time come in whole, read with "7 weeks later…" (30 Nov, owner)
          { text: <Text name="say-isolation" look="lead" />, rest: 0.2 },
          { text: <Text name="say-prediction" look="lead" /> },
          // the scatter comes in with what it compares (30 Nov, owner)
          { text: <Text name="say-gap" look="lead" />, rest: 0.1 },
          { text: <Text name="say-crowd" look="lead" /> },
          { text: <Text name="say-perspective" look="lead" /> },
          { text: <Text name="say-pace" look="lead" /> },
          { text: <Text name="say-hurry" look="lead" />, rest: 0.25 },
          { text: <Text name="say-others" look="lead" className={c("ch-messageCopy")} />, rest: 0.3, anchor: "what-names-say" },
          // 01 what their names say: one kind at a time, answered here, beside the chart (say.js)
          { text: <><Text name="say-guess" look="lead" /><NameQuiz guesses={guesses} onGuess={guess} /></>, rest: 0.6 },
          // 02 every row open, and the question that turns from ratings to behaviour
          { text: <Text name="say-behave" look="lead" />, rest: 0.4 },
          // 03 how a game can end (endings.js), then the same narrowed to the loss (no words)
          { text: <Text name="say-endings" look="lead" />, rest: 0.4 },
          { rest: 0.4 },
          // 04 how their lost games end
          { text: <Text name="say-giveup" look="lead" />, rest: 0.3 },
          // the hundred lost games become hers, and the reader's when a username is in
          { text: <Text name={withYou ? "say-giveup-us-you" : "say-giveup-us"} look="lead" />, rest: 0.35 },
          // mine alone, and the question that the next one ("When things go wrong") takes up
          // mine alone, without words: "Why?" (in say-giveup-us) leads into "When things go wrong" (30 Nov, owner)
          { text: <Text name="say-why" look="lead" />, rest: 0.5 },
        ]}
      >
        {step => {
          // A row opens when its guess is made, and every row once the result is read.
          const all = ["ratings", "endings", "focus", "giveup", "us", "mine"].includes(crowdStage(step))
          const revealed = Object.fromEntries(GROUPS.map(g => [g.key, all || Boolean(guesses[g.key])]))
          return <SayGraphics step={step} revealed={revealed} guesses={guesses} />
        }}
      </Pinned>
    </section>
  )
}

