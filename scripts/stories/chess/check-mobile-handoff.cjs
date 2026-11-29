const assert = require("node:assert/strict"),
  fs = require("node:fs")
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core")
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
  })
  fs.mkdirSync(process.argv[3], { recursive: true })
  for (const [width, height] of [
    [320, 640],
    [375, 812],
    [390, 844],
    [768, 1024],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    })
    const errors = []
    p.on("pageerror", e => errors.push(e.message))
    await p.goto(process.argv[2], { waitUntil: "networkidle" })
    const y = await p
      .locator('section[aria-label="The professor at the London chess club"]')
      .evaluate(el => el.getBoundingClientRect().top + scrollY)
    await p.evaluate(y => scrollTo(0, y), y)
    await p.waitForTimeout(800)
    const r = await p.evaluate(() => {
      const club = document.querySelector(
        'section[aria-label="The professor at the London chess club"]',
      )
      const target = club
          .querySelector('[class*="__ch-clubTable"]')
          .getBoundingClientRect(),
        source = document
          .querySelector(
            '[class*="__ch-threadWeave"] [class*="__ch-clubTable"]',
          )
          .getBoundingClientRect()
      return {
        target: target.toJSON(),
        source: source.toJSON(),
        gap: Math.max(
          ...["left", "top", "width", "height"].map(k =>
            Math.abs(source[k] - target[k]),
          ),
        ),
        w: document.documentElement.clientWidth,
      }
    })
    assert(r.gap < 1, `${width}: handoff gap ${r.gap}`)
    assert(
      r.target.left >= 0 && r.target.right <= r.w,
      `${width}: club board clipped`,
    )
    await p.screenshot({ path: process.argv[3] + "/" + width + "-handoff.png" })
    assert.deepEqual(errors, [])
    console.log(width, "matching handoff, full board in viewport", r.gap)
    await p.close()
  }
  await b.close()
})().catch(e => {
  console.error(e)
  process.exit(1)
})
