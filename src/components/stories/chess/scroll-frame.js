// Shared scroll measurements run before their writes. Independent rAF
// callbacks used to alternate reads and writes across every mounted question,
// repeatedly forcing style/layout in a single frame.
const pending = new Set()
let frame = 0

export const scrollFrame = read => {
  pending.add(read)
  if (frame) return
  frame = requestAnimationFrame(time => {
    frame = 0
    const reads = [...pending]
    pending.clear()
    const writes = reads.map(read => read(time))
    writes.forEach(write => write?.())
  })
}

export const cancelScrollFrame = read => {
  pending.delete(read)
  if (!pending.size && frame) {
    cancelAnimationFrame(frame)
    frame = 0
  }
}
