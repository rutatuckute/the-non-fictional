const path = require('node:path')
const { pathToFileURL } = require('node:url')
const sharp = require('sharp')
;(async () => {
  const { strands, PEOPLE } = await import(pathToFileURL(path.join(__dirname, '../../../src/components/stories/chess/thread-field.js')))
  const width = 750, height = 1624
  const curves = strands(width, height).slice(2).map(([a, m, b]) => `<path d="M${a.join(',')} Q${m.join(',')} ${b.join(',')}"/>`).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g fill="none" stroke="#7f9bcc" stroke-opacity=".1" stroke-width="1.4">${curves}</g></svg>`
  await sharp(Buffer.from(svg)).webp({ quality: 65, alphaQuality: 70, effort: 6 }).toFile(path.join(__dirname, '../../../public/images/stories/chess/thread-field.webp'))
  console.log(`${PEOPLE - 2} background threads; the two foreground strands stay live`)
})().catch(error => { console.error(error); process.exitCode = 1 })
