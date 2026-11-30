// Rasterize the mini-board positions once, instead of decoding a hundred SVG
// documents when a phone first scrolls into the queen-loss grid.
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const source = path.join(__dirname, '../../../src/components/stories/chess')
const positions = new Set()
const walk = value => {
  if (typeof value === 'string' && /^(?:[prnbqkPRNBQK1-8]+\/){7}[prnbqkPRNBQK1-8]+(?: |$)/.test(value)) positions.add(value.split(' ')[0])
  else if (Array.isArray(value)) value.forEach(walk)
  else if (value && typeof value === 'object') Object.values(value).forEach(walk)
}
for (const name of ['wrong', 'wrong-paths', 'wrong-engine']) walk(JSON.parse(fs.readFileSync(path.join(source, `${name}.json`))))
const cell = 52, cols = 20, rows = Math.ceil(positions.size / cols)
const index = {}
const tiles = [...positions].sort().map((fen, i) => {
  const x = i % cols * cell, y = Math.floor(i / cols) * cell
  index[fen] = [x, y]
  const pieces = []
  fen.split('/').forEach((row, r) => {
    let file = 0
    for (const letter of row) {
      if (/\d/.test(letter)) file += Number(letter)
      else {
        const kind = letter.toLowerCase(), q = cell / 8
        const radius = q * (kind === 'k' ? .42 : kind === 'p' ? .26 : .34)
        const colour = letter === letter.toUpperCase() ? 'fill="#efe8dc"' : 'fill="#151413" stroke="#8d867b" stroke-width=".6"'
        pieces.push(`<circle cx="${(file + .5) * q}" cy="${(r + .5) * q}" r="${radius}" ${colour}/>`)
        file++
      }
    }
  })
  return `<g transform="translate(${x} ${y})"><rect width="52" height="52" fill="url(#board)"/>${pieces.join('')}</g>`
})
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}"><defs><pattern id="board" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#2b2927"/><path d="M0 0h6.5v6.5H0zM6.5 6.5H13V13H6.5z" fill="#3a3734"/></pattern></defs>${tiles.join('')}</svg>`
;(async () => {
  await sharp(Buffer.from(svg)).webp({ lossless: true }).toFile(path.join(__dirname, '../../../public/images/stories/chess/mini-boards.webp'))
  fs.writeFileSync(path.join(source, 'mini-boards.json'), JSON.stringify({ cell, width: cols * cell, height: rows * cell, positions: index }) + '\n')
  console.log(`${positions.size} positions in one ${cols * cell}×${rows * cell} image`)
})().catch(error => { console.error(error); process.exitCode = 1 })
