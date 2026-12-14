import posthog from "posthog-js"

// PostHog, cookie-free. Nothing is written to the reader's browser: no cookie,
// no local storage. PostHog counts unique visitors from a daily-rotating hash
// on its own side instead, so there is no consent banner to show, and no
// session replay or identified people either.
//
// Events go to /ingest on this site and are forwarded to PostHog's EU region
// (the rewrites in next.config.mjs), so blockers that stop requests to
// posthog.com do not drop them. The CMS at /admin is left out.
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim()

if (token && !window.location.pathname.startsWith("/admin")) {
  posthog.init(token, {
    api_host: "/ingest",
    ui_host: "https://eu.posthog.com",
    // Counts page changes made inside the site too, not only full loads.
    defaults: "2025-05-24",
    cookieless_mode: "always",
    capture_exceptions: true,
  })
} else if (!token && process.env.NODE_ENV === "development") {
  console.warn("NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is not set, so PostHog is off.")
}
