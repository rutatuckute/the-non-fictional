"use client"

import * as React from "react"
import posthog from "posthog-js"

import { between, useDepth } from "./track"

// Every story and figure the body places (StoryBlock.js) is wrapped in this,
// so a new one is counted without any code of its own: "story_viewed" when it
// first comes on screen, then, for a story, "story_progress" at each quarter
// of its length. Two hidden markers stand either side of it, so it keeps its
// place in the page's layout.
//
// A story with chapters can also say when each is reached ("story_chapter_reached",
// see chess/chapters.js).
const StoryTracking = ({ name, kind, children }) => {
  const start = React.useRef(null)
  const end = React.useRef(null)
  useDepth(
    () => between(start.current, end.current),
    mark => {
      if (mark === "seen") posthog.capture("story_viewed", { story: name, kind })
      else if (kind === "story") posthog.capture("story_progress", { story: name, percent: mark })
    },
  )
  return (
    <>
      <span ref={start} hidden />
      {children}
      <span ref={end} hidden />
    </>
  )
}

export default StoryTracking
