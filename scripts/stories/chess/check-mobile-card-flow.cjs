const assert = require("node:assert/strict"),
  fs = require("node:fs")
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core")
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
  })
  const result = []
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
    })
    const errors = []
    p.on("pageerror", e => errors.push(e.message))
    await p.goto(process.argv[2], { waitUntil: "networkidle" })
    await p.evaluate(() => document.fonts.ready)
    let n = 0
    for (const label of [
      "The professor at the London chess club",
      "What we say about ourselves",
      "What we do when things go wrong",
      "What our choices reveal",
    ]) {
      const pin = p.locator(`section[aria-label="${label}"]`)
      const cards = pin.locator(
        ':scope > [class*="__ch-steps"] > [data-step]:not([data-bare="true"]) > [class*="__ch-card"]',
      )
      const count = await cards.count()
      for (let k = 0; k < count; k++) {
        const card = cards.nth(k)
        const origin = await card.evaluate(
          el => el.getBoundingClientRect().top + scrollY,
        )
        let previous
        for (const line of [0.87, 0.5, 0.18]) {
          await p.evaluate(y => scrollTo(0, y), origin - height * line)
          await p.waitForTimeout(70)
          const r = await card.evaluate(el => ({
            top: el.getBoundingClientRect().top,
            y: scrollY,
            position: getComputedStyle(el).position,
          }))
          assert.equal(
            r.position,
            "relative",
            `${width}/${label}/${k}: pinned card`,
          )
          if (previous)
            assert(
              Math.abs(r.top - previous.top + r.y - previous.y) < 1,
              `${width}/${label}/${k}: card does not follow native scroll`,
            )
          assert(
            Math.abs(r.top - height * line) < 1,
            `${width}/${label}/${k}: expected ${height * line}, got ${r.top}`,
          )
          previous = r
          if (
            k === 0 &&
            [
              "The professor at the London chess club",
              "What we say about ourselves",
            ].includes(label)
          )
            await p.screenshot({
              path: `${process.argv[3]}/${width}-${label.startsWith("The professor") ? "club" : "data"}-${line}.png`,
            })
        }
        n++
      }
    }
    assert.equal(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth + 1,
      ),
      false,
    )
    assert.deepEqual(errors, [])
    result.push({ width, height, cards: n, positionsPerCard: 3, errors })
    console.log(result.at(-1))
    await p.close()
  }
  fs.writeFileSync(
    process.argv[3] + "/flow.json",
    JSON.stringify(result, null, 2),
  )
  await b.close()
})().catch(e => {
  console.error(e)
  process.exit(1)
})
