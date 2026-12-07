import * as React from "react"

import { rssPath } from "../lib/site"
import styles from "./site-footer.module.css"
import NewsletterSignup from "./newsletter-signup"

export default function SiteFooter() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div className={styles.newsletter}>
        <NewsletterSignup />
      </div>
      <span>© {currentYear} Rūta Tučkutė</span>
      <span className={styles.sep} aria-hidden="true">
        ·
      </span>
      <span>
        Design inspired by{" "}
        <a
          className={styles.link}
          href="https://hamedmp.com/p/portfolio-of-projects"
          target="_blank"
          rel="noopener"
        >
          hamedmp
        </a>
      </span>
      <span className={styles.subscription}>
        <span className={styles.sep} aria-hidden="true">
          ·
        </span>
        <a className={styles.link} href={rssPath}>
          RSS
        </a>
      </span>
    </footer>
  )
}
