"use client"

import * as React from "react"
import posthog from "posthog-js"

// What readers do, for PostHog (src/instrumentation-client.ts). Nothing a
// reader types is ever sent: only what happened, and where.

// Once per page: a reader scrolling back and forth is counted once.
export const useOnce = () => {
  const sent = React.useRef(new Set())
  return React.useCallback((key, event, properties) => {
    if (sent.current.has(key)) return
    sent.current.add(key)
    posthog.capture(event, properties)
  }, [])
}

export const DEPTHS = [25, 50, 75, 100]

// How far down a stretch of the page the reader has come: the share of it that
// has risen above the bottom of the window, in quarters. `measure` returns the
// stretch's box ({ top, height }, as on screen) or null while it is not there
// yet; `reach` hears "seen" the first time any of it is on screen, then each
// quarter once.
export const useDepth = (measure, reach) => {
  const latest = React.useRef({ measure, reach })
  latest.current = { measure, reach }

  React.useEffect(() => {
    const sent = new Set()
    let frame = 0
    const check = () => {
      frame = 0
      const box = latest.current.measure()
      if (!box || box.height <= 0) return
      const screen = window.innerHeight
      const tell = mark => {
        if (sent.has(mark)) return
        sent.add(mark)
        latest.current.reach(mark)
      }
      if (box.top < screen && box.top + box.height > 0) tell("seen")
      const share = ((screen - box.top) / box.height) * 100
      for (const depth of DEPTHS) if (share >= depth) tell(depth)
      if (sent.size === DEPTHS.length + 1) stop()
    }
    const wake = () => {
      if (!frame) frame = window.requestAnimationFrame(check)
    }
    const stop = () => {
      window.removeEventListener("scroll", wake)
      window.removeEventListener("resize", wake)
      observer.disconnect()
      if (frame) window.cancelAnimationFrame(frame)
      frame = 0
    }
    // a story loaded after the page changes its height without a scroll
    const observer = new ResizeObserver(wake)
    observer.observe(document.body)
    window.addEventListener("scroll", wake, { passive: true })
    window.addEventListener("resize", wake)
    wake()
    return stop
  }, [])
}

// The box spanning everything between two markers, so a component can be
// measured without a wrapper that would change its place in the layout.
export const between = (start, end) => {
  if (!start || !end) return null
  let top = Infinity
  let bottom = -Infinity
  for (let node = start.nextElementSibling; node && node !== end; node = node.nextElementSibling) {
    const box = node.getBoundingClientRect()
    if (!box.height) continue
    top = Math.min(top, box.top)
    bottom = Math.max(bottom, box.bottom)
  }
  return top < bottom ? { top, height: bottom - top } : null
}
