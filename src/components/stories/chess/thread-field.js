// 2,087 games, 2,017 different people (all her games to 28 Nov 2026): one
// faint thread for each, each from one edge to another, the same every time (seeded).
export const PEOPLE = 2017
export const strands = (width, height) => {
  let h = 2166136261
  const random = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
  const edge = () => {
    const side = Math.floor(random() * 4)
    const t = random()
    return side === 0 ? [t * width, -4] : side === 1 ? [width + 4, t * height] : side === 2 ? [t * width, height + 4] : [-4, t * height]
  }
  return Array.from({ length: PEOPLE }, () => {
    const a = edge()
    let b = edge()
    while (Math.hypot(b[0] - a[0], b[1] - a[1]) < Math.min(width, height) * 0.5) b = edge()
    const m = [(a[0] + b[0]) / 2 + (random() - 0.5) * width * 0.5, (a[1] + b[1]) / 2 + (random() - 0.5) * height * 0.5]
    return [a, m, b]
  })
}
