// The drawings for "Unbothered", ported from the approved mockup
// (design/reflections/unbothered-reading.html, Dec 22) with its timeline intact.
//
// Everything is drawn on a 760 × 590 canvas as a function of one number, t,
// from 0 (two riders on crossing escalators) to 48 (the handwritten ending).
// The poem's scenes are ranges of t, so scrolling, the scene buttons and Play
// all just choose a t.
//
// The linework is the owner's pencil and pen drawings, traced into paths. Only
// the earbuds' graphite shading is an image (bud.png, other.png), and of those
// only the alpha is used: it is tinted to the ink colour.
//
// "Mixed" is the treatment the owner chose: pen for the stairs, the bubble,
// the case's lettering, the brain and the lightbulb; pencil for the dots, the
// smile and the closing bubbles; both for the earbuds.

// Each plate's box on the sketch sheet it was traced from: x, y, w, h.
const BOXES = {
  talk: [0, 0, 295, 175],
  passenger: [139, 188, 47, 38],
  her: [43, 546, 47, 40],
  bud: [340, 853, 638, 495],
  other: [340, 853, 638, 495],
  neuron: [432, 74, 164, 128],
  sparks: [384, 28, 258, 188],
  mind: [409, 203, 202, 209],
  mark: [751, 260, 205, 130],
  return: [488, 269, 532, 274],
  idea: [596, 147, 197, 105],
  bulb: [768, 37, 156, 182],
  rays: [733, 16, 240, 158],
  second: [0, 0, 292, 184],
  third: [0, 0, 254, 153],
}
const meta = Object.fromEntries(
  Object.entries(BOXES).map(([key, [x, y, w, h]]) => [key, { x, y, w, h }]),
)

const W = 760,
  H = 590
let paper,
  red,
  ink,
  imgs = {},
  collection = new Map()
const limit = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n))
const lerp = (a, b, u) => a + (b - a) * u
function smooth(a, b, n) {
  const p = limit((n - a) / (b - a))
  return p * p * (3 - 2 * p)
}
function pathXY(list) {
  let len = 0
  let points = []
  for (let i = 0; i < list.length; i += 2) {
    if (i) len += Math.hypot(list[i] - list[i - 2], list[i + 1] - list[i - 1])
    points.push([list[i], list[i + 1], len])
  }
  return value => {
    let d = limit(value) * len,
      out = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const [x, y, t] = points[i],
        [u, v, s] = points[i - 1]
      if (d < t) {
        out.push([lerp(u, x, (d - s) / (t - s)), lerp(v, y, (d - s) / (t - s))])
        break
      }
      out.push(points[i])
    }
    return out
  }
}
const loop = pathXY([
  933, 296, 947, 298, 964, 299, 987, 302, 998, 308, 1006, 330, 1006, 355, 985,
  352, 983, 386, 969, 399, 953, 394, 945, 385, 960, 381, 976, 389, 981, 407,
  975, 421, 960, 434, 934, 424, 914, 418, 896, 421, 883, 459, 869, 483, 858,
  492, 831, 494, 813, 484, 790, 463, 762, 452, 738, 472, 730, 490, 742, 508,
  755, 507, 771, 489, 774, 470, 764, 450, 746, 444, 703, 453, 690, 460, 664,
  500, 642, 521, 615, 531, 586, 522, 572, 505, 584, 489, 575, 470, 551, 474,
  530, 471, 513, 464, 504, 448, 508, 415, 506, 384,
])
const ideaWire = pathXY([
  598, 237, 621, 229, 653, 228, 671, 223, 686, 201, 687, 190, 676, 198, 681,
  208, 691, 216, 708, 212, 724, 195, 741, 170, 759, 163, 783, 164,
])
const checkPath = pathXY([
  779, 266, 769, 271, 766, 283, 768, 294, 768, 279, 785, 280, 800, 291, 812,
  307, 820, 331, 827, 366, 836, 337, 846, 317, 861, 301, 880, 291, 906, 285,
  945, 285, 934, 270, 945, 285, 940, 299,
])
const rise = [
  [17, 15, 84, 59],
  [14, 22, 79, 44],
  [14, 21, 76, 43],
]
const drop = [
  [103, 15, 98, 51],
  [87, 18, 84, 54],
  [91, 17, 88, 54],
]
function draw(ctx, imgs, t) {
  const scale = ctx.canvas.width / W
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.globalAlpha = 1
  ctx.clearRect(0, 0, W, H + 1)
  ctx.imageSmoothingEnabled = true
  const beat = (a, b) => smooth(a, b, t)
  const pulse = (a, b, c) => beat(a, b) * (1 - beat(b, c))
  function spot(x, y, r, colour = red, a = 1) {
    if (a <= 0 || r <= 0) return
    ctx.save()
    ctx.globalAlpha *= a
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = colour
    ctx.fill()
    ctx.restore()
  }
  function stamp(
    id,
    x,
    y,
    w,
    a = 1,
    angle = 0,
    col = "",
    clip = 1,
    sy = 1,
    mirror = 1,
  ) {
    if (a <= 0.001 || clip <= 0.001 || w < 0.01) return
    let im = imgs[id + col],
      h = (w * im.height) / im.width
    ctx.save()
    ctx.globalAlpha *= limit(a)
    ctx.translate(x, y)
    if (angle) ctx.rotate(angle)
    ctx.scale(mirror, sy)
    if (clip < 1) {
      ctx.beginPath()
      ctx.rect(-w / 2, -h / 2, w * clip, h)
      ctx.clip()
    }
    ctx.drawImage(im, -w / 2, -h / 2, w, h)
    ctx.restore()
  }
  function piece(id, a = 1, col = "", frac = 1, zoom = 1) {
    let m = meta[id]
    stamp(id, m.x + m.w / 2, m.y + m.h / 2, m.w * zoom, a, 0, col, frac)
  }
  function trace(id, path, frac, a = 1, col = "", radius = 18, head = false) {
    if (a < 0.002 || frac <= 0) return
    if (frac >= 1) {
      piece(id, a, col)
      return
    }
    let pts = path(frac)
    ctx.save()
    let region = new Path2D()
    for (let i = 1; i < pts.length; i++) {
      let [x, y] = pts[i - 1],
        [u, v] = pts[i],
        n = Math.ceil(Math.hypot(x - u, y - v) / 6) || 1
      for (let k = 0; k <= n; k++) {
        let q = lerp(x, u, k / n),
          z = lerp(y, v, k / n)
        region.moveTo(q + radius, z)
        region.arc(q, z, radius, 0, 2 * Math.PI)
      }
    }
    ctx.clip(region)
    piece(id, a, col)
    ctx.restore()
    if (head) {
      let [x, y] = pts[pts.length - 1]
      spot(x, y, 9, red, id === "mark" ? a * (1 - beat(19.2, 19.97)) : a)
    }
  }
  // A rider and a speech bubble use the coordinates of the very same step.
  function stairs(up, start, mid, stride, run, alpha) {
    if (alpha < 0.001) return
    let tiles = up ? rise : drop
    for (
      let j = Math.floor(-start / stride) - 1;
      j <= Math.ceil((760 - start) / stride);
      j++
    ) {
      let x = start + stride * j,
        y = mid + ((x - 380) * (up ? -run : run)) / stride
      let visibility = alpha * smooth(0, 77, x) * (1 - smooth(683, 760, x))
      if (visibility <= 0) continue
      if (pen) {
        ctx.save()
        ctx.globalAlpha *= visibility
        ctx.translate(x, y)
        ctx.scale(up ? 1 : -1, 1)
        const dx = stride * 0.5,
          bend = 9 + Math.sin(j * 17.65) * 1.3
        ctx.lineJoin = ctx.lineCap = "round"
        ctx.lineWidth = stride * 0.079
        ctx.lineJoin = ctx.lineCap = "round"
        ctx.strokeStyle = ink
        ctx.beginPath()
        ctx.moveTo(-dx, run + 1)
        ctx.bezierCurveTo(
          -dx + 0.95,
          run * 0.72,
          -dx - 2,
          run * 0.4,
          -dx + 0.1,
          bend,
        )
        ctx.quadraticCurveTo(-dx + 1.6, 0.6, -dx + bend, 0.35)
        ctx.bezierCurveTo(-dx * 0.32, -0.6, dx * 0.23, 0.8, dx + 0.5, 0)
        ctx.stroke()
        ctx.restore()
        continue
      }
      let n = ((j % 3) + 3) % 3,
        [ax, ay, w, h] = tiles[n],
        im = imgs[(up ? "rise" : "drop") + n]
      let fx = stride / w,
        fy = run / h
      ctx.save()
      ctx.globalAlpha *= visibility
      ctx.drawImage(
        im,
        x + (up ? -stride / 2 : stride / 2) - ax * fx,
        y - ay * fy,
        im.width * fx,
        im.height * fy,
      )
      ctx.restore()
    }
  }
  function dot(x, y, up, a, w = 37) {
    spot(x, y, 0.467 * w, paper, a)
    stamp(up ? "her" : "passenger", x, y, w, a, 0, up ? "R" : "")
  }
  const ride = Math.min(t, 6.12),
    sx = 165 + 64 * ride,
    sy = 329 + (sx - 380) * 0.584 - 19
  if (t < 7.25) {
    let vanish = 1 - beat(6.11, 7.23)
    let u = sx + 116
    stairs(false, sx, 329, 72, 42.048, 0.9 * vanish)
    stairs(true, u, 329, 72, 42.048, vanish)
    dot(sx, sy, false, vanish, 38)
    dot(u, 329 - (u - 380) * 0.584 - 19, true, vanish, 39)
  }
  if (t > 6.36 && t < 12.83) {
    let vis = beat(6.36, 7.7) * (1 - beat(11.62, 12.83))
    let lift = beat(7.43, 8.7) * (1 - beat(10.61, 11.76))
    const size = 0.79 * lerp(0.88, 1, vis)
    ctx.save()
    ctx.globalAlpha = vis
    ctx.translate(344, 388 + (1 - vis) * 42 - 7 * lift)
    ctx.scale(size, size)
    ctx.rotate(-0.021)
    ctx.translate(-259, -275)
    ctx.lineCap = ctx.lineJoin = "round"
    const graphite = (d, w = 5, fill = paper) => {
      const p = new Path2D(d)
      if (fill) {
        ctx.fillStyle = fill
        ctx.fill(p)
      }
      ctx.strokeStyle = ink
      ctx.lineWidth = w * (pen ? 0.86 : 1.04)
      ctx.stroke(p)
      if (!pen) {
        ctx.save()
        ctx.globalAlpha *= 0.35
        ctx.lineWidth = w * 0.81
        ctx.translate(1.42, -1.93)
        ctx.setLineDash([1.5, 2.1, 4, 1.5])
        ctx.stroke(p)
        ctx.restore()
      }
    }
    graphite(
      "M46 286 Q44 276 64 274 L451 263 Q473 263 475 281 C480 319 476 352 477 391 Q476 443 409 446 C289 449 229 446 120 452 Q54 458 52 407 Q45 343 46 286Z",
      7,
    )
    ctx.save()
    ctx.beginPath()
    ctx.rect(115, 308, 265, 80)
    ctx.clip()
    if (pen) {
      ctx.translate(256, 351)
      ctx.rotate(-0.015)
      ctx.translate(-256, -351)
      ctx.translate(155, 319)
      ctx.scale(1.59, 1.59)
      graphite(
        "M24 3 Q27 17 26 26 C26 31 21 32 14 32 L5 33 Q1 33 2 24 M36 17 Q43 11 47 19 Q50 23 50 32 Q32 35 33 29 Q32 25 49 25 M61 8 L62 31 Q77 36 76 28 Q75 22 63 24 M85 31 L85 21 Q91 19 98 26 M110 15 Q120 10 123 22 L124 32 C101 36 101 21 121 21",
        4.1,
        null,
      )
    } else stamp("body", 260, 365, 442, 0.95)
    ctx.restore()
    ctx.save()
    ctx.translate(0, 286)
    ctx.scale(1, Math.max(0.005, lift))
    ctx.translate(0, -286)
    ctx.globalAlpha *= lift
    graphite(
      "M46 283 Q30 260 65 212 Q78 191 119 189 C199 189 311 180 395 181 Q431 180 449 204 Q486 250 473 271 Q463 289 421 291 C330 289 198 302 107 300 Q62 300 46 283Z",
      7,
    )
    for (const x of [0, 187]) {
      ctx.save()
      ctx.translate(x, -x * 0.025)
      ctx.rotate(x ? 0.016 : -0.008)
      graphite(
        "M100 249 Q95 214 139 211 Q153 210 163 217 Q180 202 211 209 Q245 214 241 241 Q240 263 206 262 L133 265 Q103 265 100 249Z",
        5,
      )
      graphite(
        "M108 246 Q108 219 141 219 Q156 220 166 232 Q190 210 218 218",
        3,
        null,
      )
      ctx.restore()
    }
    ctx.restore()
    ctx.save()
    ctx.translate(260, lerp(280, 186, lift))
    ctx.scale(1, 0.32 + lift * 0.68)
    ctx.translate(-260, -186)
    graphite(
      "M53 156 Q47 105 74 61 Q91 30 147 29 C247 25 295 30 380 23 Q431 20 452 58 Q471 98 465 145 Q460 184 413 187 C340 187 191 202 107 197 Q59 196 53 156Z",
      7,
    )
    ctx.save()
    ctx.globalAlpha *= lift
    graphite(
      "M79 139 Q76 92 103 64 Q116 49 155 48 L371 40 Q416 39 430 77 Q449 147 409 151 C333 152 188 166 116 162 Q84 162 79 139Z",
      5,
    )
    graphite("M197 47 Q201 70 231 70 L286 69 Q314 68 319 43", 4, ink)
    ctx.restore()
    ctx.restore()

    for (let j = 0; j < 2; j++) {
      let sign = j ? 1 : -1,
        z = t - j * 0.16
      let up = smooth(8.43, 9.81, z),
        fly = smooth(10.36, 11.62, z)
      let a = smooth(8.45, 8.86, z) * (1 - smooth(10.76, 11.56, z))
      let x = 260 + sign * (96 + 65 * up + 165 * fly),
        y = 242 - 325 * up - 104 * fly - 51 * Math.sin(Math.PI * up)
      stamp(
        j ? "other" : "bud",
        x,
        y,
        101 + 120 * up,
        a,
        sign * (0.39 * up + 0.65 * fly) + 0.05 * Math.cos(8 * z),
        "",
        1,
        1,
        -sign,
      )
    }
    ctx.restore()
  }
  if (t < 15.44) {
    let leave = beat(6.12, 7.92),
      lift = beat(7.95, 9.81),
      cross = beat(10.97, 13.2),
      enter = beat(13.12, 15.39)
    let x = lerp(sx - 48, 632, leave) + 29 * lift
    let y =
      lerp(sy - 79, 242, leave) - 23 * lift - 22 * Math.sin(Math.PI * leave)
    x = lerp(x, 153, cross)
    y = lerp(y, 324, cross) - 78 * Math.sin(cross * Math.PI)
    x = lerp(x, 401, enter)
    y = lerp(y, 343, enter) - 29 * Math.sin(Math.PI * enter)
    let width =
      lerp(lerp(191, 161, leave) - 27 * lift, 237, cross) * (1 - 0.9 * enter)
    stamp(
      "talk",
      x,
      y,
      width,
      (1 - 0.24 * lift + 0.24 * cross) * (1 - beat(14.98, 15.39)),
      0.09 * Math.sin(Math.PI * cross),
      "",
      1,
      1,
      -1,
    )
  }
  if (t >= 11.98 && t < 39.65) {
    let begin = beat(11.98, 13.4),
      absorb = beat(13.52, 15.43),
      depart = beat(18.14, 20.18)
    let close = beat(20.82, 22.64) * (1 - beat(26.56, 29.03)),
      back = beat(27.27, 29.1) * (1 - beat(36.8, 38.35))
    let focus = beat(36.96, 39.65),
      ahead = 1 - beat(20.84, 22.05),
      second = beat(26.65, 28.92)
    let a = begin * ahead + back
    let bx = lerp(497, 380, absorb) - 190 * depart,
      by = lerp(329, 353, absorb) + 39 * (1 - begin)
    let z = lerp(1.27, 1.08, depart)
    bx = lerp(bx, 175, second) - 132 * close - 90 * focus
    by = lerp(by, 325, second)
    let firstFire = pulse(14.94, 15.46, 15.89),
      lastFire = pulse(32.24, 32.85, 33.42)
    let fire = firstFire + lastFire
    ctx.save()
    ctx.translate(bx, by)
    ctx.scale(z, z)
    ctx.translate(-510, -305)
    piece("mind", a, "", 1, 1 + 0.059 * fire)
    piece("mind", a * fire * 0.53, "R", 1, 1 + 0.059 * fire)
    let spark =
      beat(15.14, 15.86) * (1 - beat(18.54, 19.53)) +
      beat(32.42, 32.99) * (1 - beat(33.47, 34.33))
    let fired =
      pulse(15.51, 16, 16.51) +
      pulse(16.6, 17.1, 17.62) +
      pulse(17.82, 18.23, 18.74) +
      pulse(32.61, 33, 33.61)
    piece("neuron", spark, "", 1, 0.91 + 0.11 * fired)
    piece("sparks", spark * (0.15 + 0.85 * fired), "", 1, 0.92 + 0.16 * fired)
    if (fired > 0) spot(516, 145, 12 * fired, red)
    trace("return", loop, beat(28.68, 32.89), back * 0.92, "", 16, true)
    if (back > 0) {
      ctx.save()
      ctx.globalAlpha *= back * beat(33.29, 33.52)
      ctx.lineCap = "round"
      ctx.lineWidth = pen ? 5 : 7
      ctx.strokeStyle = ink
      ctx.beginPath()
      ctx.moveTo(579, 249)
      ctx.quadraticCurveTo(589, 246, 601, pen ? 242 : 239)
      ctx.stroke()
      ctx.restore()
    }
    trace("idea", ideaWire, beat(33.36, 34.91), back, "", 16, true)
    let lamp = beat(34.56, 35.42),
      glow = pulse(35, 35.68, 36.57)
    piece("bulb", back * lamp, "", 1, 0.9 + 0.1 * lamp + 0.045 * glow)
    piece("rays", back * beat(35.14, 35.84), "", 1, 0.94 + 0.15 * glow)
    ctx.restore()
    if (t >= 14.9 && t < 18.25) {
      let transit = beat(15.1, 16.98)
      spot(
        bx + lerp(17, 12, transit) + 29 * Math.sin(transit * Math.PI),
        by + lerp(-8, 8, transit) - 31 * Math.sin(transit * Math.PI),
        8,
        red,
        beat(14.9, 15.36) * (1 - beat(16.85, 17.28)),
      )
    }
    if (t >= 16.65) {
      // The first hook blooms inside the brain and carries the rest of the line out.
      let bloom = beat(16.82, 20.8),
        lip = beat(23.51, 25.54)
      let sc = lerp(0.31, 1.38, Math.sqrt(bloom))
      let x = bx + lerp(6, 232, bloom),
        y = by + lerp(12, -62, bloom)
      x = lerp(x, 175 + (765 - 510) * 1.08, second)
      y = lerp(y, 325 + (282 - 305) * 1.08, second)
      sc = lerp(sc, 1.08, second)
      const bigger = 1.69
      x = lerp(x, 380 - (847 - 765) * bigger, close)
      y = lerp(y, 294 - (321 - 282) * bigger, close)
      sc = lerp(sc, bigger, close)
      x = lerp(x, 380 - (827 - 765) * 1.24, focus)
      y = lerp(y, 342 - (377 - 282) * 1.24, focus)
      sc = lerp(sc, 1.24, focus)
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(sc, sc)
      ctx.translate(-765, -282)
      trace("mark", checkPath, beat(16.65, 20.3), 1, "", 18, t < 19.97)
      trace("mark", checkPath, lip, 1, "R", 18)
      ctx.restore()
    }
  }
  if (t >= 39.65) {
    const u = beat(39.65, 42.22),
      m = t - 39.65,
      box = beat(41.38, 42.64)
    const v = lerp(342, 169, u),
      s = lerp(1.24, 0.283, u)
    ctx.save()
    ctx.globalAlpha = u
    // The commuters ride with the ink treads. Only the red rider holds her place.
    const tracks = [
      [false, 201, 49, 19, 18.3, 0.5, 86],
      [true, 201, 49, 19, 18.1, 0.56, 54],
      [false, 114, 52, 21, 24, 0.2, 45],
      [true, 121, 54, 22, 22, 0.2, 53],
    ]
    for (const [up, mid, dx, dy, speed, opacity, base] of tracks)
      stairs(up, base + speed * m, mid, dx, dy, opacity)
    ctx.globalCompositeOperation = "destination-out"
    ctx.globalAlpha = 1
    let space = ctx.createRadialGradient(380, 181, 63, 380, 181, 132)
    space.addColorStop(0, "black")
    space.addColorStop(1, "transparent")
    ctx.fillStyle = space
    ctx.fillRect(216, 15, 328, 339)
    ctx.globalCompositeOperation = "source-over"
    ctx.globalAlpha = u
    for (const [j, [up, mid, dx, dy, speed, opacity, base]] of tracks
      .slice(0, 2)
      .entries()) {
      for (let k = -2; k < 6; k++) {
        const x = base + speed * m + k * dx * 3
        const y = mid + ((x - 380) * (up ? -dy : dy)) / dx - 12
        const edge = Math.min(x, 760 - x)
        const a = smooth(5, 70, edge) * (1 - smooth(242, 306, edge))
        if (a < 0.003) continue
        const high = y < 180
        const weight = a * (high ? 0.72 : 0.9)
        const dir = x < 380 ? 1 : -1
        const w = [96, 99, 104, 89][(k + j + 4) % 4]
        dot(x, y, false, weight, high ? 23 : 27)
        const talk = weight * smooth(72, 113, y)
        if (talk > 0.005) {
          const name = ["talk", "second", "third"][(k + 3 + j) % 3]
          stamp(
            mixed ? "crowd" + name : name,
            x + dir * w * 0.185,
            y - w * 0.425 - 7,
            w,
            talk,
            0,
            "",
            1,
            1,
            dir,
          )
        }
      }
    }
    ctx.globalCompositeOperation = "destination-in"
    ctx.globalAlpha = 1
    let fade = ctx.createLinearGradient(0, 0, 0, 375)
    fade.addColorStop(0, "transparent")
    fade.addColorStop(0.075, "black")
    fade.addColorStop(0.86, "black")
    fade.addColorStop(1, "transparent")
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 760, 590)
    ctx.restore()
    // Her reply uses the same bubble as the stranger's, with the smile in place of noise.
    const center = lerp(380, 379, u)
    ctx.save()
    ctx.globalAlpha = box
    ctx.strokeStyle = ink
    ctx.lineWidth = 3.4
    ctx.lineCap = ctx.lineJoin = "round"
    ctx.beginPath()
    ctx.moveTo(314, 256)
    ctx.lineTo(333, 256)
    ctx.quadraticCurveTo(340, 256, 340, 248)
    ctx.lineTo(340, 237)
    ctx.quadraticCurveTo(340, 231, 347, 231)
    ctx.lineTo(383, 231)
    ctx.quadraticCurveTo(390, 231, 390, 224)
    ctx.lineTo(390, 218)
    ctx.quadraticCurveTo(390, 213, 396, 213)
    ctx.lineTo(423, 213)
    ctx.globalAlpha = box * 0.62
    ctx.stroke()
    ctx.restore()
    stamp("reply", 386, 160, 119, box)
    stamp("her", 362, 216, 31 * box, box, 0, "R")
    ctx.save()
    ctx.translate(center, v)
    ctx.scale(s, s)
    ctx.translate(-827, -377)
    piece("mark", 1, "R")
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = u
    inscription(ctx, t)
  }
}

let pen = true

// Trace the two December 22 studies at their natural proportions.
// Each plate keeps its anchor points so either medium follows the same motion.
function makePlate(key, paint, shade = ink) {
  const m = meta[key],
    c = document.createElement("canvas"),
    f = m.w > 500 ? 1.5 : 2
  c.width = m.w * f
  c.height = m.h * f
  const g = c.getContext("2d")
  g.scale(f, f)
  g.lineCap = "round"
  g.lineJoin = "round"
  function stroke(path, w = 5, fill = null, color = shade) {
    const p = new Path2D(path)
    if (fill) {
      g.fillStyle = fill
      g.fill(p)
    }
    g.strokeStyle = color
    g.lineWidth = pen ? w : w * 1.12
    g.stroke(p)
    if (!pen) {
      g.save()
      g.globalAlpha = 0.46
      g.translate(1, -1.35)
      g.lineWidth = w * 0.94
      g.setLineDash([1.2, 1.8, 3.8, 0.85])
      g.stroke(p)
      g.restore()
    }
  }
  paint(stroke, g, m)
  if (!pen) {
    const pixels = g.getImageData(0, 0, c.width, c.height),
      p = pixels.data
    let seed = 217
    for (let i = 3; i < p.length; i += 4) {
      if (!p[i] || p[i - 3] < 32) continue
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const a = seed / 4294967296
      p[i] *= a < 0.082 ? 0.06 : 0.49 + 0.51 * a
    }
    g.putImageData(pixels, 0, 0)
  }
  return c
}
function linework() {
  const scribbles = [
    "M29 79 Q61 48 44 51 Q36 55 55 80 L77 59 Q94 53 89 77 C85 91 57 77 77 68 Q113 26 134 34 M85 47 C96 78 151 42 122 90 C109 103 83 65 124 59 C182 38 183 94 145 95 C120 92 163 39 186 57 L218 64 Q226 35 218 46 L236 83 Q211 68 200 82 C203 90 253 82 245 97",
    "M27 85 Q65 46 49 48 Q34 51 59 85 L85 51 C104 29 99 104 73 78 Q69 66 116 59 C149 60 128 100 113 83 C97 66 155 23 169 44 Q178 53 148 79 C138 106 209 100 188 52 Q180 41 211 64 L231 45 L240 84",
    "M31 70 C56 92 66 28 46 53 Q40 64 79 82 Q104 90 97 55 C89 14 46 87 101 68 Q159 37 130 82 C119 105 93 47 157 55 L202 78 Q227 84 225 55 Q224 36 201 46 Q182 55 243 86",
  ]
  ;["talk", "second", "third"].forEach((key, i) => {
    imgs[key] = makePlate(key, (s, g, m) => {
      g.scale(m.w / 286, m.h / 179)
      s(
        "M12 38 Q12 11 39 10 L243 9 Q273 9 274 34 L275 101 Q275 126 249 126 L143 125 C114 125 96 139 87 169 C85 141 80 125 61 125 L34 125 Q10 125 11 102 Z",
        6,
        paper,
      )
      s(scribbles[i], 5.4)
    })
  })
  const smile = s => {
    s(
      "M29 8 C19 7 11 15 13 32 M14 20 C47 18 67 43 76 108 C87 56 113 24 193 25 M182 10 Q199 23 187 38",
      5.35,
    )
  }
  imgs.mark = makePlate("mark", smile)
  imgs.markR = makePlate("mark", smile, red)
  if (!pen) {
    if (!imgs.return) return
    const c = imgs.return,
      g = c.getContext("2d")
    g.save()
    g.globalCompositeOperation = "source-over"
    g.clearRect(411, 0, 66, 53)
    g.strokeStyle = ink
    g.lineWidth = 7
    g.lineCap = "round"
    g.beginPath()
    g.moveTo(455, 16)
    g.bezierCurveTo(461, 22, 472, 28, 481, 28)
    g.stroke()
    g.restore()
    return
  }
  // The ink bulb follows the flattened shoulders and looped filament of the pen study.
  imgs.bulb = makePlate("bulb", (s, g) => {
    g.scale(156 / 248, 182 / 306)
    s(
      "M78 219 Q79 193 67 181 C53 166 32 162 16 170 C8 153 9 128 12 104 C14 64 43 31 92 15 Q153 -5 200 31 C237 65 246 105 232 165 C205 160 167 177 164 214 Q127 211 78 219 Z",
      7,
    )
    s(
      "M100 210 C101 173 101 126 85 130 C69 134 80 155 107 155 C149 155 150 113 133 127 Q120 131 128 211",
      7,
    )
    s(
      "M77 225 L165 222 M76 233 Q128 229 166 230 M75 247 L161 244 M78 259 L162 256 M86 270 L143 268 M99 281 L132 281 M107 296 L127 291",
      8.4,
    )
  })
  imgs.rays = makePlate("rays", s => {
    s(
      "M22 124 L6 128 M31 72 L14 64 M58 31 L48 15 M113 15 L115 1 M165 25 L175 9 M201 61 L218 50 M218 106 L235 103",
      5.7,
    )
  })
  // The ink outline follows the shaded earbud in the reference, with a different
  // orientation for each earpiece and the lettering kept upright on both.
  for (const key of ["bud", "other"]) {
    imgs[key] = makePlate(key, (s, g, m) => {
      g.scale(m.w / 382, m.h / 281)
      s(
        "M274 69 C291 42 326 46 348 73 C371 103 374 154 365 208 C361 249 333 270 285 266 C236 263 206 244 216 218 C226 195 248 185 260 155 Z",
        7,
        paper,
      )
      s(
        "M283 93 C302 61 335 85 338 130 C341 165 338 202 328 215 Q308 242 267 234 Q229 228 253 203 Q279 184 282 150 Z",
        5.7,
        paper,
      )
      s(
        "M244 105 L273 103 Q303 102 303 136 Q305 165 295 177 Q284 189 246 175 Z",
        6,
        paper,
      )
      s(
        "M18 97 C19 36 50 14 95 13 C148 9 180 25 193 68 Q197 89 224 102 L254 112 Q266 127 262 162 Q261 177 245 184 C192 187 154 202 121 235 C91 262 58 276 35 255 C19 242 19 214 17 194 Z",
        7,
        paper,
      )
      s(
        "M29 79 C34 45 64 28 101 29 Q150 32 148 71 Q148 126 80 114 Q31 112 29 79Z",
        6,
        paper,
      )
      s(
        "M23 90 Q23 116 60 136 C91 162 89 187 130 183 Q169 180 172 142 Q164 119 177 95 Q186 71 168 42 M135 221 Q153 190 185 183 M224 111 Q244 126 237 155 Q232 175 205 180",
        4.4,
      )
      for (const [x, y] of [
        [105, 137],
        [127, 133],
        [148, 130],
        [114, 154],
        [134, 151],
        [153, 146],
        [130, 167],
      ]) {
        g.fillStyle = ink
        g.beginPath()
        g.arc(x, y, 4.7, 0, Math.PI * 2)
        g.fill()
      }
      g.save()
      if (key === "other") {
        g.translate(180, 0)
        g.scale(-1, 1)
      }
      s(
        "M58 62 Q64 81 53 81 Q48 80 47 76 M75 72 Q64 67 65 77 Q70 84 77 74 L79 80 M84 57 L88 80 Q100 80 98 72 Q95 66 87 73 M104 68 L106 79 Q105 68 111 68 M126 71 Q115 65 115 76 Q120 83 126 73 L129 79",
        3.6,
      )
      g.restore()
    })
  }

  const brain = (s, g) => {
    s(
      "M101 26 C92 3 55 6 50 31 C26 28 20 47 29 62 C6 63 2 89 18 100 C2 111 5 135 20 143 C2 164 22 189 42 184 C54 211 90 205 101 181 C112 204 148 207 159 181 C183 192 205 158 187 144 C201 135 201 110 185 102 C204 83 188 62 175 62 C185 42 166 24 150 29 C137 1 109 7 101 26 Z",
      5.5,
    )
    s(
      "M101 26 C106 58 99 84 101 112 S98 164 101 182 M50 31 Q55 46 70 45 M29 62 Q38 74 52 65 M18 100 Q33 109 42 93 M19 143 Q34 156 49 134 M42 184 Q39 164 58 161 M150 29 Q140 42 144 54 M175 62 Q165 72 153 63 M185 102 Q175 107 165 96 M187 144 Q176 149 161 135 M159 181 Q160 161 148 164",
      5.2,
    )
    s(
      "M73 40 C54 65 91 78 101 55 M98 81 C86 77 65 83 68 104 Q63 120 44 116 M101 110 C77 102 73 138 88 143 M80 172 Q86 146 57 150 M103 66 Q125 63 123 34 M100 94 Q122 108 142 84 M136 81 Q151 95 158 83 M102 119 Q119 103 131 121 Q143 137 151 117 M104 143 Q124 159 125 138 M132 171 Q111 167 124 190",
      5,
    )
  }
  imgs.mind = makePlate("mind", brain)
  imgs.mindR = makePlate("mind", brain, red)
  imgs.neuron = makePlate("neuron", s =>
    s(
      "M4 71 Q43 50 80 69 L121 55 Q130 41 146 41 M121 55 Q143 68 158 55 M79 71 C77 40 95 35 97 12 M86 43 Q74 38 64 13 M80 69 Q50 69 37 34 M82 70 Q112 73 124 105 L148 110 M81 71 Q73 99 50 103 L36 122 M50 103 L26 98 M76 89 L85 117",
      6,
    ),
  )
  imgs.sparks = makePlate("sparks", s =>
    s(
      "M7 103 Q8 87 26 79 M44 58 L31 37 M98 30 Q89 17 95 8 M157 25 L164 8 M199 51 Q218 42 220 30 M228 88 L250 79 M227 122 L248 124 M189 149 Q202 165 214 159 M143 161 L147 181 M78 151 Q65 159 67 175 M40 130 Q24 137 25 153",
      5,
    ),
  )
  imgs.idea = makePlate("idea", s =>
    s(
      "M3 96 C36 79 69 95 87 62 C99 37 72 43 85 63 C101 87 130 52 142 29 C151 14 167 19 192 22",
      5,
    ),
  )
  imgs.return = makePlate("return", s =>
    s(
      "M444 17 C479 17 522 15 520 45 L520 84 L495 83 Q501 116 475 126 C447 138 436 105 472 115 C511 126 477 176 435 155 Q401 142 394 179 C382 227 357 237 317 209 Q266 165 244 206 C222 249 270 255 283 211 C297 165 230 158 194 199 C162 245 148 272 88 250 C57 238 120 190 67 204 C12 218 14 168 19 117",
      5.4,
    ),
  )
  for (const key of ["her", "passenger"]) {
    const dot = (s, g) => {
      g.fillStyle = key === "her" ? red : ink
      g.beginPath()
      g.ellipse(23.5, 19, 17.3, 16.2, -0.18, 0, Math.PI * 2)
      g.fill()
    }
    imgs[key] = makePlate(key, dot)
    if (key === "her") imgs.herR = imgs.her
  }
}

let mixed = true
function replyBubble() {
  return makePlate("talk", (stroke, g, m) => {
    g.scale(m.w / 286, m.h / 179)
    stroke(
      "M12 38 Q12 11 39 10 L243 9 Q273 9 274 34 L275 101 Q275 126 249 126 L143 125 C114 125 96 139 87 169 C85 141 80 125 61 125 L34 125 Q10 125 11 102 Z",
      6,
      paper,
    )
  })
}
// The graphite lives inside the outline, leaving the vents, tip and lettering legible.
function shadedBud(key, outline, graphite) {
  const c = document.createElement("canvas")
  c.width = outline.width
  c.height = outline.height
  const g = c.getContext("2d")
  g.drawImage(outline, 0, 0)
  g.save()
  g.scale(c.width / 382, c.height / 281)
  const mask = new Path2D(
    "M22 99 C21 43 51 18 98 18 C145 15 176 28 189 69 Q193 95 224 105 L249 115 Q262 133 254 163 C243 187 191 167 119 231 C89 257 59 272 38 251 Q16 233 22 99 Z M26 78 C33 38 62 25 99 26 Q156 28 151 72 Q149 126 79 118 Q27 116 26 78 Z M79 122 L158 105 Q156 184 125 177 Q97 173 79 122 Z M279 71 C296 48 330 54 345 74 C370 111 370 176 358 210 Q341 283 248 252 Q213 241 227 215 L247 195 Q238 241 295 243 Q359 248 340 117 Q330 53 280 90 Z",
  )
  g.clip(mask, "evenodd")
  g.globalAlpha = 0.54
  g.drawImage(graphite, 3, 7, 376, 269)
  g.restore()
  return c
}
function blendMaterials() {
  const inkSet = collection.get(true),
    pencilSet = collection.get(false)
  const c = { ...inkSet }
  for (const key of ["her", "herR", "passenger", "mark", "markR", "reply"])
    c[key] = pencilSet[key]
  for (const key of ["talk", "second", "third"])
    c["crowd" + key] = pencilSet[key]
  for (const key of ["bud", "other"])
    c[key] = shadedBud(key, inkSet[key], pencilSet[key])
  pen = false
  c.her = c.herR = pencilLoop("her", red)
  c.passenger = pencilLoop("passenger", ink)
  pen = true
  return c
}
function pencilLoop(key, col) {
  return makePlate(
    key,
    (s, g, m) => {
      g.scale(m.w / 47, m.h / 40)
      s(
        "M32 30 C25 35 9 34 7 26 C4 15 17 6 25 7 C35 7 43 14 39 24 C35 33 18 33 15 25 Q12 16 23 13 C31 11 37 18 34 23 C31 28 24 28 21 23",
        4.4,
        paper,
        col,
      )
      s(
        "M11 28 C6 17 17 9 26 10 Q37 11 38 21 M16 29 Q9 23 17 16",
        2.4,
        null,
        col,
      )
    },
    col,
  )
}

// Centrelines following the three handwritten lines from the December 21 sketch.
// Separate words let the spacing breathe without substituting a handwriting font.
const scriptWords = [
  [
    0,
    0,
    254,
    "M5 10 C3 24 -1 42 13 39 Q24 36 25 15 C22 31 25 43 36 40 Q49 38 44 7 M58 5 L58 37 C58 19 75 20 75 32 L76 40 M103 25 C92 18 82 32 90 38 C96 43 105 36 103 23 Q104 43 122 35 L130 32 M130 5 Q127 29 130 36 Q133 41 145 36 M124 22 L142 21 M155 30 C170 30 170 20 159 22 C144 27 153 48 177 33 M179 24 Q181 38 184 38 Q187 23 193 24 L204 25 M204 29 Q223 27 214 22 C200 19 195 44 225 37 L235 34 M235 36 Q236 17 251 23",
  ],
  [
    0,
    294,
    110,
    "M12 38 Q5 46 3 35 L7 3 Q25 2 18 16 Q15 23 6 22 M32 21 Q28 41 41 37 M34 6 L36 8 M59 49 C58 16 63 0 72 3 M49 24 L73 23 M82 31 C102 30 103 19 90 22 C74 27 79 46 106 36",
  ],
  [
    0,
    438,
    197,
    "M12 5 Q8 38 15 39 Q24 40 29 37 M3 22 L27 21 M38 6 L37 37 Q38 22 49 24 Q57 25 56 34 Q55 45 76 33 M79 24 L81 38 Q79 19 100 28 M111 30 C102 40 122 44 128 35 C133 24 122 17 111 30 M138 23 Q135 42 147 37 Q154 35 154 25 Q154 41 163 39 Q173 38 167 24 M193 24 C182 17 171 29 185 32 C203 35 188 47 176 38",
  ],
  [
    0,
    669,
    65,
    "M25 25 C7 14 -2 39 12 40 Q25 40 25 25 Q25 48 47 35 M49 6 Q47 36 52 38 Q57 41 65 38 M41 23 L62 22",
  ],
  [
    0,
    766,
    120,
    "M4 23 Q1 43 16 39 Q27 38 26 24 C27 50 31 61 11 55 M42 29 C36 45 61 41 60 32 Q57 18 42 29 M70 24 C65 42 83 46 87 28 Q85 40 98 39 M115 40 l1 .3",
  ],
  [1, 0, 55, "M7 4 Q7 27 4 39 M22 38 L23 24 Q34 15 36 32 Q37 42 52 38"],
  [
    1,
    90,
    235,
    "M4 39 Q3 9 18 32 Q28 13 33 37 M48 32 C41 44 66 40 64 29 Q61 18 48 32 M84 5 Q82 36 84 38 Q91 40 99 37 M77 22 L97 22 M110 21 Q106 47 125 35 M112 11 l1 .5 M138 30 C127 46 158 42 155 32 Q150 15 138 30 M169 37 C168 19 184 15 186 32 Q186 43 204 36 M228 34 L226 47",
  ],
  [
    2,
    0,
    98,
    "M5 20 Q0 37 18 32 Q21 28 20 22 Q26 61 4 54 M40 31 Q57 28 49 24 C32 20 32 48 68 35 L75 32 M76 6 Q71 37 77 39 Q84 41 96 37 M68 21 L92 20",
  ],
  [
    2,
    134,
    337,
    "M3 22 Q0 43 15 37 Q22 34 21 24 Q19 42 41 35 M43 37 Q42 18 53 24 Q59 27 61 34 Q64 40 73 37 M85 6 L84 37 C104 45 99 20 85 29 M110 27 C100 39 123 46 125 34 Q125 21 110 27 M143 8 Q139 38 145 40 Q155 41 160 37 M133 23 L155 22 M170 7 L170 38 Q171 17 185 28 Q189 31 188 39 M201 31 C220 31 217 23 209 23 C194 23 194 45 217 38 M225 25 L226 39 Q227 23 240 25 M248 32 Q269 30 261 24 C245 17 238 45 269 38 M298 30 C289 18 273 35 282 40 Q294 43 301 29 L303 6 Q297 43 318 37 M336 39 l1 .3",
  ],
].map(([row, x, w, d]) => ({ row, x, w, d }))
function inscription(ctx, t) {
  const time = [
    [42.45, 45.07],
    [45.18, 46.24],
    [46.37, 47.78],
  ]
  const widths = [886, 235 + 90, 471],
    offsets = widths.map(w => (886 - w) / 2)
  ctx.save()
  ctx.translate(380, 391)
  ctx.scale(0.71, 0.71)
  ctx.translate(-443, 0)
  ctx.lineWidth = 5.1
  ctx.lineJoin = ctx.lineCap = "round"
  for (const word of scriptWords) {
    // Built on first use: Path2D exists only in the browser.
    word.path ??= new Path2D(word.d)
    const { row, x, w, path } = word
    const [a, b] = time[row],
      edge = widths[row] * limit((t - a) / (b - a)) - x
    if (edge <= 0) continue
    ctx.save()
    ctx.translate(offsets[row] + x, [0, 84, 151][row])
    ctx.rotate(((x % 7) - 3) * 0.003)
    if (edge < w) {
      ctx.beginPath()
      ctx.rect(-6, -7, edge + 6, 72)
      ctx.clip()
    }
    ctx.strokeStyle = ink
    ctx.stroke(path)
    ctx.restore()
  }
  ctx.restore()
}

const tint = (pic, colour) => {
  const c = document.createElement("canvas")
  c.width = pic.width
  c.height = pic.height
  const g = c.getContext("2d")
  g.drawImage(pic, 0, 0)
  g.globalCompositeOperation = "source-in"
  g.fillStyle = colour
  g.fillRect(0, 0, c.width, c.height)
  return c
}

// Builds every plate once. `shading` holds the two decoded earbud images.
export function prepareArt({ ground, line, lipstick }, shading) {
  ;[paper, ink, red] = [ground, line, lipstick]
  collection = new Map()
  pen = false
  imgs = {}
  for (const [key, pic] of Object.entries(shading)) imgs[key] = tint(pic, ink)
  linework()
  imgs.reply = replyBubble()
  collection.set(false, imgs)
  pen = true
  imgs = {}
  linework()
  imgs.reply = replyBubble()
  collection.set(true, imgs)
  const art = blendMaterials()
  pen = true
  mixed = true
  return art
}

// The last frame, recomposed for the full poem: the crowd above, the three
// handwritten lines below, closer together than on the stage.
export function paintEnding(canvas, art) {
  const src = document.createElement("canvas")
  src.width = 1520
  src.height = 1180
  draw(src.getContext("2d"), art, 48)
  canvas.width = 1300
  canvas.height = 1120
  const g = canvas.getContext("2d")
  g.drawImage(src, 0, 0, 1520, 755, 55, 0, 1190, 591)
  g.drawImage(src, 105, 777, 1310, 353, 0, 674, 1300, 351)
}

export { draw }
