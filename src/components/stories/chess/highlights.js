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
  "not-a-player": [["who I am", "me"]],
  // Part II: the London System's squares turn clay on the club board
  "people-intro": [["randomly matched stranger", "crowd"]],
  "club-prep": [["the London System", "me"]],
  "professor-quote": [["your nature", "me"]],
  "professor-maybe": [["the London System", "me"]],
  central: [["another person", "crowd"]],

  "say-claim": [["Soooo bad", "me"]],
  "say-prediction": [["soooo bad", "me"]],
  "say-isolation": [["my past self", "me"]],
  "say-crowd": [["bullet rating is indeed lower", "crowd"]],
  "say-perspective": [["that’s me", "me"]],
  "say-pace": [["play like I'm in a rush", "me"]],
  "say-hurry": [["9 in 10", "crowd"]],
  "say-others": [["my claim", "me"], ["Other people", "crowd"]],
  "say-guess": [["better or worse", "you"]],
  "say-giveup": [["a little more likely to give up", "crowd"]],

  "wrong-observation": [["they resign, instantly", "crowd"]],
  "wrong-decide": [["it’s you", "you"]],
  "wrong-decide-ask": [["Would you resign?", "you"]],
  "wrong-outcome": [["I didn’t", "me"]],
  "wrong-guess-ask": [["you think", "you"]],
  "wrong-play": [["13 games", "crowd"]],
  "wrong-play-note": [["perfect opponent", "faint"], ["humans aren’t", "crowd"]],
  "wrong-price": [["about 3 minutes", "faint"], ["13 in 100", "crowd"]],
  "wrong-payoff": [["Resigning costs about 8 rating points", "faint"], ["Everything above that line is a chance", "crowd"]],
  "wrong-mine-end": [["I just almost always stay", "me"]],
  "wrong-king-ask": [["more or fewer", "you"]],
  "wrong-king-crowd": [["27 in 100", "crowd"]],
  "wrong-you": [["I almost never resign", "me"]],

  "choose-split": [["30 are what we know about them", "crowd"], ["The other 30 are hidden", "hollow"]],
  "choose-round-1": [["which card is theirs?", "you"]],
  "choose-curve": [["more often than not", "other"]],
  "choose-me": [["almost every time", "me"]],
  "choose-findme": [["Find me", "me"]],
  "choose-findyou": [["Now you", "you"]],
  "choose-disguise": [["my London games", "meFaint"]],

  // the recaps: her answer, as she says it
  "hub-what-we-say": [["Soooo bad? No: ordinary.", "me"]],
  "hub-when-things-go-wrong": [["I play on.", "me"]],
  "hub-what-we-choose": [["Recognisable, even in disguise.", "me"]],

  // Part IV: her message, and the reader's own thread
  encounter: [["my message", "me"]],
  yours: [["yours", "you"]],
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
