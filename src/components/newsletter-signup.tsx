"use client"

import { Mail } from "lucide-react"
import posthog from "posthog-js"
import { useId, useRef, useState, type FormEvent } from "react"

import { site } from "../lib/site"
import actionStyles from "../styles/site-action.module.css"
import styles from "./newsletter-signup.module.css"

type Feedback = { kind: "success" | "error"; message: string }

export default function NewsletterSignup() {
  const titleId = useId()
  const emailId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  function open() {
    dialog.current?.showModal()
    emailInput.current?.focus()
    posthog.capture("newsletter_opened")
  }

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return

    const form = event.currentTarget
    const email = emailInput.current?.value.trim()
    if (!email) return

    submitting.current = true
    setPending(true)
    setFeedback(null)

    try {
      const response = await fetch(site.newsletterFormEndpoint, {
        method: "POST",
        body: new URLSearchParams({ email, source: "The Non Fictional website" }),
        signal: AbortSignal.timeout(12_000),
      })

      if (response.status === 429) {
        posthog.capture("newsletter_subscribed", { outcome: "busy" })
        setFeedback({ kind: "error", message: "Too many signups. Please try again in a minute." })
        return
      }

      if (!response.ok || (await response.json()).success !== true) {
        throw new Error("Signup was not accepted")
      }

      form.reset()
      // whether it went through, never the address
      posthog.capture("newsletter_subscribed", { outcome: "success" })
      setFeedback({ kind: "success", message: "Thanks for signing up!" })
    } catch {
      posthog.capture("newsletter_subscribed", { outcome: "error" })
      setFeedback({ kind: "error", message: "We couldn’t submit your signup. Please try again." })
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <>
      <button type="button" className={actionStyles.action} onClick={open} aria-haspopup="dialog">
        <Mail aria-hidden="true" focusable="false" strokeWidth={1.4} />
        Subscribe
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}>
        <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="Close">
          ×
        </button>
        <h2 id={titleId}>The Non Fictional newsletter</h2>
        <p className={styles.description}>New essays, reflections and data stories in your inbox.</p>
        <form onSubmit={subscribe} aria-busy={pending}>
          <label htmlFor={emailId} className={styles.label}>Email address</label>
          <input
            ref={emailInput}
            id={emailId}
            name="email"
            className={styles.input}
            type="email"
            autoComplete="email"
            maxLength={254}
            readOnly={pending}
            required
          />
          <button type="submit" className={styles.submit} disabled={pending}>
            {pending ? "Subscribing…" : "Subscribe"}
          </button>
        </form>
        <p role="status" className={styles.feedback} data-kind={feedback?.kind}>
          {feedback?.message}
        </p>
      </dialog>
    </>
  )
}
