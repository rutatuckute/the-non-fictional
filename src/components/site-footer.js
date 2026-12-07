import SubscriptionOptions from "./subscription-options"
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
      <SubscriptionOptions className={styles.subscription} />
    </footer>
  )
}
