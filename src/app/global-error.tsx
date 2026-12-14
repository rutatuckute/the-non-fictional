'use client'

import NextError from 'next/error'
import posthog from 'posthog-js'
import { useEffect } from 'react'

// A crash in the root layout itself. PostHog's own capture sees uncaught
// errors, but React catches this one first, so it is sent by hand.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    if (posthog.__loaded) posthog.captureException(error)
  }, [error])

  return (
    <html>
      <body>
        <NextError statusCode={0} />
      </body>
    </html>
  )
}
