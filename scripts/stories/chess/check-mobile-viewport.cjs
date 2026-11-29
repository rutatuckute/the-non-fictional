// Browser-toolbar changes: CSS layout stays fixed while JS innerHeight changes.
const assert = require("node:assert/strict"),
  fs = require("node:fs")
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright-core")
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE,
  })
  const report = []
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [412, 915],
  ]) {
    const p = await b.newPage({
      viewport: { width, height },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 3,
    })
    const errors = []
    p.on("pageerror", e => errors.push(e.message))
    await p.addInitScript(h => {
      window.__phoneHeight = h
      Object.defineProperty(window, "innerHeight", {
        get: () => window.__phoneHeight,
        configurable: true,
      })
    }, height)
    await p.goto(process.argv[2], { waitUntil: "networkidle" })
    await p.waitForTimeout(300)
    const setHeight = async value => {
      await p.evaluate(v => {
        window.__phoneHeight = v
        dispatchEvent(new Event("resize"))
      }, value)
      await p.waitForTimeout(160)
    }
    const signature = () =>
      p.evaluate(() => ({
        y: scrollY,
        weave: document.querySelector('[class*="__ch-manyBitmap"]').dataset
          .weave,
        statistics: document.querySelector('[class*="__ch-manyCopy"]').style
          .opacity,
        dive: document
          .querySelector('[class*="__ch-club"] > [class*="__ch-stage"]')
          .style.getPropertyValue("--dive"),
        boards: document
          .querySelector('[class*="__ch-club"] > [class*="__ch-stage"]')
          .style.getPropertyValue("--boards"),
        steps: [...document.querySelectorAll("section[aria-label]")]
          .filter(s => s.querySelector(':scope > [class*="__ch-steps"]'))
          .map(s => [
            s.getAttribute("aria-label"),
            s.querySelector(':scope > [class*="__ch-steps"] > [data-on="true"]')
              ?.dataset.step,
          ]),
        chart: document.querySelector("[data-rating-step]").dataset.progress,
      }))
    const targets = await p.evaluate(() => {
      const stage = document.querySelector("[data-story-viewport]"),
        h = stage.clientHeight,
        pin = stage.parentElement
      const ys = [
        pin.getBoundingClientRect().top +
          scrollY +
          (+pin.style.getPropertyValue("--screens") - 0.15) * h,
      ]
      for (const [label, steps] of [
        ["The professor at the London chess club", [0, 6, 8]],
        ["What we say about ourselves", [1, 4, 6, 8, 10, 15]],
        ["What we do when things go wrong", [1, 3, 6, 9]],
        ["What our choices reveal", [2, 6, 9, 16]],
      ]) {
        const s = document.querySelector(`section[aria-label="${label}"]`)
        for (const k of steps) {
          const card = s.querySelector(
            `[data-step="${k}"] > [class*="__ch-card"]`,
          )
          ys.push(card.getBoundingClientRect().top + scrollY - h * 0.8 + 20)
        }
      }
      return ys
    })
    for (const y of targets) {
      await setHeight(height)
      await p.evaluate(y => scrollTo(0, y), y)
      await p.waitForTimeout(300)
      const before = await signature()
      for (const shifted of [height + 100, height + 140, height - 90, height]) {
        await setHeight(shifted)
        const after = await signature()
        assert.deepEqual(
          after,
          before,
          `${width} / ${Math.round(y)} / toolbar height ${shifted}`,
        )
      }
    }
    assert.deepEqual(errors, [])
    report.push({
      width,
      height,
      states: targets.length,
      heightChanges: targets.length * 4,
      errors,
    })
    console.log(report.at(-1))
    await p.close()
  }
  fs.writeFileSync(process.argv[3], JSON.stringify(report, null, 2))
  await b.close()
})().catch(e => {
  console.error(e)
  process.exit(1)
})
