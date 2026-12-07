import { Rss } from "lucide-react"

import { rssPath } from "../lib/site"
import actionStyles from "../styles/site-action.module.css"
import NewsletterSignup from "./newsletter-signup"
import styles from "./site-footer.module.css"

export default function SiteFooter() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div>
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
      </div>
      <div className={styles.subscription} role="group" aria-label="Subscription options">
        <NewsletterSignup />
        <a className={actionStyles.action} href={rssPath} type="application/rss+xml">
          <Rss aria-hidden="true" focusable="false" strokeWidth={1.4} />
          RSS
        </a>
      </div>
    </footer>
  )
}
