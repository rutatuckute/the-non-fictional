// Highlighted words: the legend inside the sentence. A phrase in a step's words
// is marked in the colour of the marks it names on the stage, so the reader
// never looks for a key. The words themselves stay in the body untouched; this
// only lists, by step name, which phrase to mark and as what. A phrase the body
// no longer has is simply not marked.
//
// At most one mark a step, two where the sentence sets two things against each
// other; only where the phrase names something on the screen (a mark, a line,
// a bubble, the thread). One style in every part.
//
// Roles, as the stage draws them now:
//   me      clay: my marks              you     green: your guess, your games
//   crowd   slate: their lit marks      faint   mid slate: the rest of them
//   hollow  a slate outline: hidden     meFaint pale clay: me in London
//   other   slate: the typical player   grey    neutral: the estimate, his bubble
//   band    the shaded middle half (an ivory wash)
import { ENDINGS } from "./endings"

const HIGHLIGHTS = {
  // Part I: the thread takes the story's clay here (Chess.com and social media unmarked since 28 Nov, owner)
  mine: [["This is mine", "me"]],
  // (30 Nov, owner: more of the story's turns marked; me clay, the others slate)
  "chess-com-why": [["I knew the rules, sure.", "me"]],
  "same-game": [["Different people", "crowd"]],
  "few-years": [["I set myself a rating goal", "me"]],
  obsession: [["faster dopamine hit", "me"]],
  "obsession-questions": [["I started noticing", "me"]],
  "people-bridge": [["about the players", "crowd"]],
  "own-moment": [["My opponents", "crowd"]],
  "outside-app": [["One encounter", "crowd"]],
  club: [["I was nervous", "me"]],
  professor: [["I was even more nervous", "me"]],
  "professor-right-quotes": [["You attack too much", "me"], ["so aggressive", "me"]],
  stayed: [["kept me thinking", "me"]],
  "data-work": [["I work with data", "me"]],
  boards: [["So I went down the rabbit hole", "me"]],
  "not-a-player": [["who I am", "me"]],
  // Part II: the London System's squares turn clay on the club board
  "people-intro": [["randomly matched stranger", "crowd"]],
  "club-prep": [["the London System", "me"]],
  "professor-quote": [["your nature", "me"]],
  "professor-maybe": [["the London System", "me"], ["he saw something", "crowd"]],
  central: [["another person", "crowd"]],

  "say-claim": [["Soooo bad at blitz", "me"]],
  "say-isolation": [["my past self", "me"]],
  "say-prediction": [["soooo bad", "me"]],
  "say-gap": [["for me", "me"], ["for everyone else", "crowd"]],
  "say-crowd": [["the fast chess rating is lower", "crowd"]],
  "say-perspective": [["that’s me", "me"]],
  "say-pace": [["play like I'm in a rush", "me"]],
  "say-hurry": [["93% of players", "crowd"], ["So what was I so afraid of?", "me"]],
  "say-others": [["my claim", "me"], ["Other people", "crowd"]],
  "say-guess": [["better or worse", "you"]],
  "say-endings": [["You can give up", "crowd"], ["you can play to the end", "hollow"]], // as the chart's two labels
  "say-behave": [["are rated higher", "crowd"], ["Both are rated below a typical opponent", "crowd"]],
  "say-giveup": [["a little more likely to give up", "crowd"]],
  "say-giveup-us": [["there's me", "me"]],
  "say-giveup-us-you": [["there's me", "me"]],

  "wrong-observation": [["they resign, instantly", "crowd"]],
  "wrong-thinking": [["I kept thinking", "me"]],
  "wrong-game": [["I make mistakes too", "me"]],
  "wrong-played": [["my opponent who resigned", "crowd"]],
  "wrong-decide-ask": [["Would you resign?", "you"]],
  "wrong-outcome": [["I didn’t", "me"]],
  "wrong-guess-ask": [["you think", "you"]],
  "wrong-play-note": [["perfect opponent", "faint"], ["humans aren’t", "crowd"]],
  "wrong-price": [["about 3 minutes", "faint"], ["13%", "crowd"]],
  "wrong-clock": [["the other player's clock", "crowd"]],
  // the two options in the colours of their sides of the chart (30 Nov, owner)
  "wrong-payoff": [["Resign now", "faint"], ["Or play on", "crowd"], ["More upside", "crowd"]],
  "wrong-mine-end": [["I just almost always stay", "me"]],
  "wrong-king-ask": [["More or less", "you"]],
  "wrong-king-crowd": [["Over a quarter", "crowd"]],
  "wrong-you": [["I almost never resign", "me"]],

  // (30 Nov, owner) the question, the dimensions' names, the turns of Q3, the ending
  "choose-question": [["Do we play in recognisable patterns", "other"]],
  "choose-contact": [["Action", "other"]],
  "choose-pace": [["Speed", "other"]],
  "choose-persistence": [["Grit", "other"]],
  "choose-habit": [["Habit", "other"]],
  "choose-all": [["Further than 96% of players at my level", "me"]],
  "choose-club": [["I stopped playing the London System", "me"], ["why play against it?", "me"]],
  "choose-end": [["tame my impulsiveness", "me"]],
  "wrong-taleb": [["optionality", "crowd"], ["why not take your chance at the upside", "crowd"]],
  "choose-split": [["These make up the player’s card", "crowd"], ["The other 30 games we keep hidden", "hollow"]],
  "choose-round-1": [["Your turn", "you"]],
  "choose-curve": [["more than half the time", "other"]],
  "choose-me": [["And me?", "me"], ["89% of the time", "me"]],
  "choose-findme": [["find me", "me"]],
  "choose-findyou": [["now you", "you"]],

  // the recaps: her answer, as she says it
  "hub-what-we-say": [["Soooo bad? No: ordinary.", "me"]],
  "hub-when-things-go-wrong": [["I play on.", "me"]],
  "hub-what-we-choose": [["Recognisable, even in disguise.", "me"]],

  // Part IV: her message, and the reader's own thread
  // (30 Nov, owner) in the same blue as "optionality" at Taleb
  encounter: [["my message", "me"], ["randomness and optionalities", "crowd"]],
  "last-chess": [["your chess", "you"]],
  yours: [["Is it still there?", "you"]],
}

// Terms explained where they first come up, long before "How a game can end"
// explains them all (owner, 28 Nov): a dotted underline, and on hover, focus or
// tap the same definition the endings use. By step name: [phrase, ending key].
// (none at present: the owner removed "resigned" at "Then came Chess.com", 28 Nov)
const TERMS = {}
const tipOf = key => {
  const e = ENDINGS.find(x => x.key === key)
  return e ? `${e.name}: ${e.line}` : ""
}
const escape = text => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")

// The body's typography turns ' into ’; a phrase is looked for either way, and
// only in the text between tags, never inside one.
const variants = phrase => [...new Set([phrase, phrase.replace(/'/g, "’"), phrase.replace(/’/g, "'")])]

export const highlight = (name, html, className) => {
  const marks = HIGHLIGHTS[name]
  if (!html) return html
  let out = html
  for (const [phrase, key] of TERMS[name] || []) {
    const re = new RegExp(`(^|>)([^<]*?)\\b(${phrase})\\b`)
    out = out.replace(re, (_, open, before, found) =>
      `${open}${before}<span class="${className("term")}" tabindex="0" data-tip="${escape(tipOf(key))}">${found}</span>`)
  }
  if (!marks) return out
  for (const [phrase, role] of marks) {
    for (const text of variants(phrase)) {
      // the first occurrence outside a tag
      const re = new RegExp(`(^|>)([^<]*?)(${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`)
      if (!re.test(out)) continue
      out = out.replace(re, (_, open, before, found) => `${open}${before}<mark class="${className(role)}">${found}</mark>`)
      break
    }
  }
  return out
}
