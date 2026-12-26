import SubscriptionOptions from "./subscription-options"
import styles from "./site-footer.module.css"

// The design credit is the homepage's alone; every other page carries only
// the copyright line.
export default function SiteFooter({ credit = false }) {
  const currentYear = new Date().getFullYear()

  return (
    <footer className={styles.footer}>
      <div>
        <span>© {currentYear} Rūta Tučkutė</span>
        {credit ? (
          <>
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
          </>
        ) : null}
      </div>
      <SubscriptionOptions className={styles.subscription} />
    </footer>
  )
}
