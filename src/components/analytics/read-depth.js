"use client"

import * as React from "react"
import posthog from "posthog-js"

import { useDepth } from "./track"

// How far down a piece of writing readers get, in quarters of the whole
// article (its opening, its body and its Library). Placed anywhere inside the
// <article>; renders nothing that takes a place in the layout.
const ReadDepth = ({ form }) => {
  const marker = React.useRef(null)
  useDepth(
    () => {
      const article = marker.current?.closest("article")
      if (!article) return null
      const box = article.getBoundingClientRect()
      return { top: box.top, height: box.height }
    },
    mark => {
      if (mark !== "seen") posthog.capture("article_read_depth", { percent: mark, form })
    },
  )
  return <span ref={marker} hidden />
}

export default ReadDepth
