"use client"

import { Rss } from "lucide-react"
import posthog from "posthog-js"

import { rssPath } from "../lib/site"
import styles from "../styles/site-action.module.css"
import NewsletterSignup from "./newsletter-signup"

export default function SubscriptionOptions({ className = "" }: { className?: string }) {
  return (
    <div className={`${styles.subscriptionOptions} ${className}`} role="group" aria-label="Subscription options">
      <NewsletterSignup />
      <a
        className={styles.action}
        href={rssPath}
        type="application/rss+xml"
        onClick={() => posthog.capture("rss_clicked")}
      >
        <Rss aria-hidden="true" focusable="false" strokeWidth={1.4} />
        RSS
      </a>
    </div>
  )
}
