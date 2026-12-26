// UNBOTHERED: the drawing (canvas 2D, no libraries), ported from the approved
// reference (unbothered-reference.html). The paths, numbers and easing are the
// reference's, tuned with the author; only the wiring around them is new.
//
// One drawing, as tall as the poem. Nothing here is a clip: every part runs on
// the clock. The reader's scroll decides WHERE we are (u). The clock decides
// HOW things move.
// u: -1 = top of page, 0..6 = stanza i is on the reading line,
//    6.5..7.5 = the ending (f = u - 6.5).
//
// It reads the DOM and builds Path2D and DOMMatrix objects, so it runs only in
// the browser: mountUnbothered(root, assets) starts it and returns the cleanup.
// The elements it needs carry data-u attributes (see UnbotheredReflection.js).

const SL = 0.584, TAU = Math.PI * 2 // SL: slope of every escalator
const paper = "#11100f", ink = "#eee8df", red = "#f15c50" // page, line, lipstick
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)), lerp = (a, b, u) => a + (b - a) * u
const sm = (a, b, n) => { const p = clamp((n - a) / (b - a)); return p * p * (3 - 2 * p) }
const mix = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p)]
const noise = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
const pairs = l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push([l[i], l[i + 1]]); return o }
const bez = (a, b, c, d, p) => { const q = 1 - p; return q * q * q * a + 3 * q * q * p * b + 3 * q * p * p * c + p * p * p * d }
// The smile as two arms that meet at the bottom, in the units of the drawing
const armL = p => [bez(14, 47, 67, 76, p), bez(20, 18, 43, 108, p)], armR = p => [bez(76, 87, 113, 193, p), bez(108, 56, 24, 25, p)]
const snap0 = (x, cx, st) => cx + Math.round((x - cx) / st) * st

const loadImg = async src => {
  const i = new Image()
  i.src = src
  try { await i.decode() } catch {
    // Safari can refuse decode() for an image it then draws happily.
    if (!i.complete) await new Promise((ok, no) => { i.onload = ok; i.onerror = no })
  }
  return i
}

// Pen lines traced from the notebook, stroke by stroke. A line is dense points with running length.
function pen_(pts, f = p => p) {
  const p = pts.map(f), o = []; const q = i => p[Math.max(0, Math.min(p.length - 1, i))]
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 3))
    for (let k = 0; k < n; k++) { const t = k / n, v = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([v(0), v(1)]) }
  }
  o.push(p[p.length - 1]); let L = 0; o.forEach((e, i) => { if (i) L += Math.hypot(e[0] - o[i - 1][0], e[1] - o[i - 1][1]); e[2] = L }); o.L = L; return o
}
function along(l, t) { const d = clamp(t) * l.L; let i = l.findIndex(e => e[2] >= d); if (i < 1) return l[0]; const a = l[i - 1], b = l[i], k = (d - a[2]) / ((b[2] - a[2]) || 1); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] }

// Built once per mount (Path2D and DOMMatrix exist only in the browser).
function shapes() {
  // The last three lines in her handwriting: [row, x, width, path]
  const scriptWords = [
    [0, 0, 254, 'M5 10 C3 24 -1 42 13 39 Q24 36 25 15 C22 31 25 43 36 40 Q49 38 44 7 M58 5 L58 37 C58 19 75 20 75 32 L76 40 M103 25 C92 18 82 32 90 38 C96 43 105 36 103 23 Q104 43 122 35 L130 32 M130 5 Q127 29 130 36 Q133 41 145 36 M124 22 L142 21 M155 30 C170 30 170 20 159 22 C144 27 153 48 177 33 M179 24 Q181 38 184 38 Q187 23 193 24 L204 25 M204 29 Q223 27 214 22 C200 19 195 44 225 37 L235 34 M235 36 Q236 17 251 23'],
    [0, 294, 110, 'M12 38 Q5 46 3 35 L7 3 Q25 2 18 16 Q15 23 6 22 M32 21 Q28 41 41 37 M34 6 L36 8 M59 49 C58 16 63 0 72 3 M49 24 L73 23 M82 31 C102 30 103 19 90 22 C74 27 79 46 106 36'],
    [0, 438, 197, 'M12 5 Q8 38 15 39 Q24 40 29 37 M3 22 L27 21 M38 6 L37 37 Q38 22 49 24 Q57 25 56 34 Q55 45 76 33 M79 24 L81 38 Q79 19 100 28 M111 30 C102 40 122 44 128 35 C133 24 122 17 111 30 M138 23 Q135 42 147 37 Q154 35 154 25 Q154 41 163 39 Q173 38 167 24 M193 24 C182 17 171 29 185 32 C203 35 188 47 176 38'],
    [0, 669, 65, 'M25 25 C7 14 -2 39 12 40 Q25 40 25 25 Q25 48 47 35 M49 6 Q47 36 52 38 Q57 41 65 38 M41 23 L62 22'],
    [0, 766, 120, 'M4 23 Q1 43 16 39 Q27 38 26 24 C27 50 31 61 11 55 M42 29 C36 45 61 41 60 32 Q57 18 42 29 M70 24 C65 42 83 46 87 28 Q85 40 98 39 M115 40 l1 .3'],
    [1, 0, 55, 'M7 4 Q7 27 4 39 M22 38 L23 24 Q34 15 36 32 Q37 42 52 38'],
    [1, 90, 235, 'M4 39 Q3 9 18 32 Q28 13 33 37 M48 32 C41 44 66 40 64 29 Q61 18 48 32 M84 5 Q82 36 84 38 Q91 40 99 37 M77 22 L97 22 M110 21 Q106 47 125 35 M112 11 l1 .5 M138 30 C127 46 158 42 155 32 Q150 15 138 30 M169 37 C168 19 184 15 186 32 Q186 43 204 36 M228 34 L226 47'],
    [2, 0, 98, 'M5 20 Q0 37 18 32 Q21 28 20 22 Q26 61 4 54 M40 31 Q57 28 49 24 C32 20 32 48 68 35 L75 32 M76 6 Q71 37 77 39 Q84 41 96 37 M68 21 L92 20'],
    [2, 134, 337, 'M3 22 Q0 43 15 37 Q22 34 21 24 Q19 42 41 35 M43 37 Q42 18 53 24 Q59 27 61 34 Q64 40 73 37 M85 6 L84 37 C104 45 99 20 85 29 M110 27 C100 39 123 46 125 34 Q125 21 110 27 M143 8 Q139 38 145 40 Q155 41 160 37 M133 23 L155 22 M170 7 L170 38 Q171 17 185 28 Q189 31 188 39 M201 31 C220 31 217 23 209 23 C194 23 194 45 217 38 M225 25 L226 39 Q227 23 240 25 M248 32 Q269 30 261 24 C245 17 238 45 269 38 M298 30 C289 18 273 35 282 40 Q294 43 301 29 L303 6 Q297 43 318 37 M336 39 l1 .3'],
  ].map(([row, x, w, d]) => ({ row, x, w, path: new Path2D(d) }))

  const LOOP = pen_(pairs([941, 284, 958, 287, 975, 290, 990, 296, 1001, 309, 1007, 330, 1006, 348, 1000, 356, 989, 354, 984, 366, 982, 384, 970, 396, 953, 394, 944, 386, 957, 381, 974, 388, 981, 404, 976, 420, 960, 433, 934, 425, 914, 418, 896, 424, 883, 457, 869, 481, 850, 492, 831, 494, 813, 484, 790, 464, 764, 450, 744, 454, 731, 472, 730, 492, 742, 507, 757, 506, 770, 489, 774, 470, 764, 451, 744, 443, 715, 448, 690, 461, 664, 498, 642, 521, 615, 531, 586, 523, 569, 506, 582, 488, 574, 471, 551, 474, 530, 472, 513, 462, 504, 444, 507, 415]))
  const WIRE = pen_(pairs([600, 238, 622, 230, 652, 228, 671, 221, 685, 203, 687, 190, 677, 195, 679, 207, 691, 215, 708, 212, 724, 196, 741, 173, 758, 163, 782, 161]))
  const nz = p => [p[0] - 81, p[1] - 837], N = l => pen_(pairs(l), nz)
  const BRANCH = [
    [N([597, 983, 599, 960, 600, 942]), N([600, 942, 590, 934, 579, 919]), N([600, 942, 610, 934, 617, 919])],
    [N([601, 982, 614, 975, 624, 958, 631, 945]), N([631, 945, 631, 938, 629, 930]), N([631, 945, 643, 943, 657, 943])],
    [N([598, 985, 615, 984, 638, 980]), N([638, 980, 641, 968, 642, 956]), N([638, 980, 647, 990, 658, 993, 669, 989])],
    [N([599, 986, 609, 1000, 617, 1012]), N([617, 1012, 627, 1012, 637, 1019]), N([617, 1012, 612, 1019, 608, 1027])],
    [N([596, 987, 585, 1001, 570, 1014]), N([570, 1014, 556, 1015, 542, 1024]), N([570, 1014, 567, 1023, 564, 1034])],
    [N([596, 985, 574, 986, 546, 976]), N([546, 976, 533, 980, 518, 980]), N([546, 976, 543, 964, 540, 952])],
    [N([595, 981, 584, 967, 568, 948]), N([568, 948, 558, 947, 547, 940]), N([568, 948, 567, 940, 566, 930])]]
  const FLARE = [[538, 885, 531, 900, 538, 914, 549, 925], [614, 877, 613, 893, 600, 910], [688, 907, 678, 922, 659, 932], [712, 950, 700, 966, 686, 973], [716, 997, 700, 1003, 683, 1002], [653, 1024, 662, 1038, 675, 1042, 689, 1041], [515, 962, 495, 963, 475, 982], [516, 1010, 503, 1018, 497, 1043]].map(N)
  // The bulb, drawn a little smaller than in the notebook: scaled about where the wire meets the glass.
  const bz = p => [809.195 + (p[0] - 238) * .23, 171.895 + (p[1] - 462) * .23], Bk = l => pen_(pairs(l), bz)
  const GLASS = Bk([238, 462, 228, 425, 206, 404, 188, 402, 176, 413, 151, 380, 138, 322, 142, 270, 160, 221, 200, 180, 250, 151, 310, 137, 385, 135, 440, 155, 490, 205, 515, 260, 524, 325, 511, 380, 482, 416, 456, 412, 430, 406, 401, 425, 380, 460]),
    FIL = Bk([284, 462, 292, 400, 297, 332, 296, 297, 284, 284, 265, 297, 265, 317, 290, 327, 320, 328, 350, 326, 374, 306, 371, 287, 353, 285, 333, 309, 328, 370, 325, 460]),
    CAP = Bk([222, 468, 300, 474, 394, 466, 398, 478, 300, 487, 220, 482, 204, 495, 232, 501, 330, 492, 404, 494, 394, 512, 300, 517, 216, 512, 232, 527, 310, 529, 389, 518, 374, 534, 300, 541, 262, 540, 272, 553, 374, 544, 377, 556, 310, 563, 248, 560, 290, 571, 354, 566, 349, 580, 310, 588, 297, 578, 350, 573]),
    BEAM = [[88, 270, 31, 278], [92, 367, 38, 386], [103, 207, 66, 163], [170, 140, 150, 88], [260, 110, 248, 50], [367, 100, 374, 32], [440, 110, 498, 63], [515, 180, 573, 152], [549, 253, 605, 240], [563, 316, 624, 316], [558, 391, 616, 397]].map(Bk)
  const HL = pen_([[29, 8], [20, 9], [13.5, 17], [13, 32]], p => [p[0] + 751, p[1] + 260]), HR = pen_([[182, 10], [191, 18], [193, 26], [187, 38]], p => [p[0] + 751, p[1] + 260])
  const BODY = (() => { const b = []; for (let i = 0; i <= 16; i++) b.push(armL(i / 16)); for (let i = 1; i <= 16; i++) b.push(armR(i / 16)); const o = b.map(e => [e[0] + 751, e[1] + 260]); let L = 0; o.forEach((e, i) => { if (i) L += Math.hypot(e[0] - o[i - 1][0], e[1] - o[i - 1][1]); e[2] = L }); o.L = L; return o })()
  const OUT = new Path2D('M12 38 Q12 11 39 10 L243 9 Q273 9 274 34 L275 101 Q275 126 249 126 L143 125 C114 125 96 139 87 169 C85 141 80 125 61 125 L34 125 Q10 125 11 102 Z')
  const TALK = ['M29 79 Q61 48 44 51 Q36 55 55 80 L77 59 Q94 53 89 77 C85 91 57 77 77 68 Q113 26 134 34 M85 47 C96 78 151 42 122 90 C109 103 83 65 124 59 C182 38 183 94 145 95 C120 92 163 39 186 57 L218 64 Q226 35 218 46 L236 83 Q211 68 200 82 C203 90 253 82 245 97',
    'M27 85 Q65 46 49 48 Q34 51 59 85 L85 51 C104 29 99 104 73 78 Q69 66 116 59 C149 60 128 100 113 83 C97 66 155 23 169 44 Q178 53 148 79 C138 106 209 100 188 52 Q180 41 211 64 L231 45 L240 84',
    'M31 70 C56 92 66 28 46 53 Q40 64 79 82 Q104 90 97 55 C89 14 46 87 101 68 Q159 37 130 82 C119 105 93 47 157 55 L202 78 Q227 84 225 55 Q224 36 201 46 Q182 55 243 86'].map(d => new Path2D(d))
  return { scriptWords, LOOP, WIRE, BRANCH, FLARE, GLASS, FIL, CAP, BEAM, HL, HR, BODY, OUT, TALK }
}

const LID = 'M53 156 Q47 105 74 61 Q91 30 147 29 C247 25 295 30 380 23 Q431 20 452 58 Q471 98 465 145 Q460 184 413 187 C340 187 191 202 107 197 Q59 196 53 156Z'
const RECT = { brain: [399, 191, 226, 234] }
// Camera over the diagram inside the head: [u, focus x, focus y, box w, box h]
const CAM = [[1.4, 513, 222, 400, 520], [2.4, 513, 222, 400, 520], [2.95, 853, 322, 330, 250], [4.15, 853, 322, 330, 250], [4.8, 708, 280, 640, 575], [9, 708, 280, 640, 575]]
const IMAGES = ["brain", "brainink", "dot", "dotme", "bud", "other"]

export function mountUnbothered(root, assets) {
  const $ = q => root.querySelector(`[data-u="${q}"]`), $$ = q => [...root.querySelectorAll(`[data-u="${q}"]`)]
  const cv = $("canvas"), g = cv.getContext("2d"), story = root, stanzas = $$("stanza"), anchor = $("cross"), caseBtn = $("case")
  const unfold = $("unfold"), poem = $("poem"), nb = $("notebook"), nbo = $("notebook-open"), toggles = [...root.querySelectorAll("[data-to]")]
  const lines = $$("verse")
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches
  const { scriptWords, LOOP, WIRE, BRANCH, FLARE, GLASS, FIL, CAP, BEAM, HL, HR, BODY, OUT, TALK } = shapes()
  const p2 = new Map(), P = d => p2.get(d) || (p2.set(d, new Path2D(d)), p2.get(d))

  let mode = "story"; let W_ = 0, H_ = 0, dpr = 1, small = false, cues = [], u = -1, time = 0, I = null, dt = 0
  let herT0 = null // when she started riding in the ending (story view)
  let crossT0 = null // when Whole poem's escalators came into view: the riders start there, both in sight
  let alive = true, raf = 0, last = 0, shown = true, awake = !document.hidden, painted = ""

  // ---------- pieces ----------
  function dot(x, y, r, col, a = 1) { if (a <= 0 || r <= 0) return; g.save(); g.globalAlpha *= a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = col; g.fill(); g.restore() }
  function img(im, x, y, w, a = 1, rot = 0, mirror = 1) { if (a <= .002 || w < .5) return; const h = w * im.height / im.width; g.save(); g.globalAlpha *= clamp(a); g.translate(x, y); if (rot) g.rotate(rot); g.scale(mirror, 1); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore() }
  // Pencil, not ink: the paper's grain shows back through a line. The grain is fixed to
  // the screen, one speck a pixel, like paper under a pencil. Call it with the line's path current.
  const grainTile = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), d = x.createImageData(96, 96); let n = 7
    const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < d.data.length; i += 4) { const r = rnd(); d.data[i] = 17; d.data[i + 1] = 16; d.data[i + 2] = 15; d.data[i + 3] = r < .45 ? 0 : Math.round(255 * Math.pow((r - .45) / .55, 1.6)) }
    x.putImageData(d, 0, 0); return c
  })()
  let grainPat = null
  function rub(k, path) {
    if (k <= 0) return; grainPat ??= g.createPattern(grainTile, 'repeat'); grainPat.setTransform(g.getTransform().inverse().scale(dpr))
    g.save(); g.strokeStyle = grainPat; g.globalAlpha *= k; path ? g.stroke(path) : g.stroke(); g.restore()
  }
  function ink_(l, w, t0 = 0, t1 = 1, col = ink, a = 1, grit = 0) {
    if (t1 <= t0 || a <= .004) return; const A = t0 * l.L, B = t1 * l.L; g.save(); g.globalAlpha *= a; g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...along(l, t0))
    for (const e of l) if (e[2] > A && e[2] < B) g.lineTo(e[0], e[1]); g.lineTo(...along(l, t1)); g.stroke(); rub(grit); g.restore()
  }
  function neuron(p, a) { // grows out of its centre, then a red charge runs to the tips with every thought
    if (p <= 0 || a <= .01) return; const q = calm ? .6 : (time / 2.3) % 1, ch = sm(.12, .72, q), tip = sm(.5, .68, q) * (1 - sm(.72, 1, q))
    for (const [m, x, y] of BRANCH) { ink_(m, 5, 0, clamp(p * 2), ink, a); for (const f of [x, y]) ink_(f, 5, 0, clamp(p * 2 - 1), ink, a) }
    if (p >= 1) { const on = a * (1 - sm(.86, 1, q)); for (const [m, x, y] of BRANCH) { ink_(m, 5, clamp(ch * 2 - .55), clamp(ch * 2), red, on); for (const f of [x, y]) ink_(f, 5, clamp(ch * 2 - 1.55), clamp(ch * 2 - 1), red, on) } }
    dot(516, 146, 5 + 3.5 * (1 - sm(0, .3, q)) * sm(.8, 1, p), red, a * sm(.3, .7, p))
    FLARE.forEach(f => { const e = sm(.75, 1, p); ink_(f, 4.4, 0, 1, ink, a * e * (.42 + .58 * tip)) })
  }
  function lampOn(p, lit, a) { // drawn in one go, then switched on
    if (p <= 0 || a <= .01) return; const gl = clamp(p / .55), fi = clamp((p - .4) / .35), ca = clamp((p - .6) / .4), pulse = .5 + .5 * Math.sin(time * 3.4)
    if (lit > 0) { g.save(); g.globalAlpha *= a * lit * (.13 + .06 * pulse); g.fillStyle = ink; g.beginPath(); GLASS.forEach((e, i) => g[i ? 'lineTo' : 'moveTo'](e[0], e[1])); g.closePath(); g.fill(); g.restore() }
    ink_(GLASS, 4.6, 0, gl, ink, a); ink_(FIL, 3.6, 0, fi, ink, a); ink_(FIL, 3.6, 0, 1, red, a * lit * (.7 + .3 * pulse)); ink_(CAP, 3.1, 0, ca, ink, a)
    BEAM.forEach((b, i) => { const e = clamp(lit * 1.6 - i * .05); ink_(b, 4.2, .12 * (1 - pulse), e * (.86 + .14 * pulse), ink, a) })
  }
  const GRIT = .35 // the smile is a little pencil-like, as in the notebook
  function smile(p, col, w, a = 1) { // hook, line, hook
    ink_(HL, w, 0, clamp(p / .12), col, a, GRIT); ink_(BODY, w, 0, clamp((p - .1) / .78), col, a, GRIT); ink_(HR, w, 0, clamp((p - .86) / .14), col, a, GRIT); return along(BODY, clamp((p - .1) / .78))
  }
  function put(id, a = 1, zoom = 1, rot = 0) { const [x, y, w, h] = RECT[id]; img(I[id], x + w / 2, y + h / 2, w * zoom, a, rot) }
  // The thought runs through the folds of the brain itself: a red wave in her own pencil lines
  const fold = document.createElement('canvas'), fg = fold.getContext('2d')
  function brain(a, zoom, rot, force) {
    put('brain', a, zoom, rot); if (force <= .01 || a <= .01) return
    const w = I.brainink.width, h = I.brainink.height; if (fold.width !== w) { fold.width = w; fold.height = h }
    fg.globalCompositeOperation = 'source-over'; fg.clearRect(0, 0, w, h); fg.drawImage(I.brainink, 0, 0); fg.globalCompositeOperation = 'destination-in'
    const q = calm ? .45 : (time / 2.3) % 1, R = w * .8 * q, c = fg.createRadialGradient(w * .49, h * .46, 0, w * .49, h * .46, w * .8), k = v => clamp(v / (w * .8))
    c.addColorStop(0, '#0000'); c.addColorStop(k(R - w * .2), '#0000'); c.addColorStop(k(R), `rgba(0,0,0,${(1 - q * .75).toFixed(3)})`); c.addColorStop(k(R + w * .06), '#0000'); c.addColorStop(1, '#0000')
    fg.fillStyle = c; fg.fillRect(0, 0, w, h)
    const [x, y, rw, rh] = RECT.brain; img(fold, x + rw / 2, y + rh / 2, rw * zoom, a * force, rot)
  }
  // An escalator from edge to edge. The treads never stop.
  function escalator(cx, cy, up, stride, phase, x0, x1, a, lw = stride * .075) {
    if (a <= .004) return; const run = stride * SL, d = stride / 2, s = up ? 1 : -1, b = stride * .125
    g.save(); g.globalAlpha *= a; g.strokeStyle = ink; g.lineWidth = lw; g.lineCap = g.lineJoin = 'round'; g.beginPath()
    const j0 = Math.ceil((x0 - cx - phase) / stride), j1 = Math.floor((x1 - cx - phase) / stride)
    for (let j = j0; j <= j1; j++) {
      const x = cx + phase + j * stride, y = cy + (x - cx) * (up ? -SL : SL)
      if (y < -run * 3 || y > H_ + run * 3) continue
      g.moveTo(x - s * d, y + run); g.lineTo(x - s * d, y + b); g.quadraticCurveTo(x - s * d, y, x - s * (d - b), y); g.lineTo(x + s * d, y)
    }
    g.stroke(); g.restore()
  }
  function rider(x, y, r, mine, a = 1) { img(I[mine ? 'dotme' : 'dot'], x, y - r * .97 - r * .1, r * 2, a) }
  // Anchored at the tip of its tail. loud 1 = shouting, 0 = a flat line: seen, not heard.
  function bubble(x, y, w, loud, a = 1, flip = 1, seed = 0, inner) {
    if (a <= .004 || w < 4) return; const k = w / 286
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = ink
    g.save(); g.scale(flip, 1); g.translate(-87, -169); g.fillStyle = paper; g.fill(OUT); g.lineWidth = Math.max(6, 1.7 / k); g.stroke(OUT); g.restore()
    g.translate(flip * 56 - 143, -169)
    if (inner) inner(); else {
      const beat = Math.floor(time * 6 + seed * 7), amp = lerp(.012, .86 + .26 * noise(beat + seed * 31), loud), q = new Path2D()
      q.addPath(TALK[loud > .12 ? (beat + seed) % 3 : seed % 3], new DOMMatrix([1, 0, 0, amp, 0, 67 * (1 - amp)])); g.lineWidth = Math.max(5.6, 1.5 / k); g.stroke(q)
    }
    g.restore()
  }
  function jabra(x, y, k, o) {
    const lift = sm(0, .42, o), bud = sm(.3, 1, o), st = (d, w = 5, f = paper) => { if (f) { g.fillStyle = f; g.fill(P(d)) } g.strokeStyle = ink; g.lineWidth = w * .86; g.stroke(P(d)) }
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(-.021); g.translate(-259, -300); g.lineCap = g.lineJoin = 'round'
    st('M46 286 Q44 276 64 274 L451 263 Q473 263 475 281 C480 319 476 352 477 391 Q476 443 409 446 C289 449 229 446 120 452 Q54 458 52 407 Q45 343 46 286Z', 7)
    g.save(); g.translate(155, 319); g.scale(1.59, 1.59); st('M24 3 Q27 17 26 26 C26 31 21 32 14 32 L5 33 Q1 33 2 24 M36 17 Q43 11 47 19 Q50 23 50 32 Q32 35 33 29 Q32 25 49 25 M61 8 L62 31 Q77 36 76 28 Q75 22 63 24 M85 31 L85 21 Q91 19 98 26 M110 15 Q120 10 123 22 L124 32 C101 36 101 21 121 21', 4.1, null); g.restore()
    g.save(); g.translate(0, 286); g.scale(1, Math.max(.005, lift)); g.translate(0, -286); g.globalAlpha *= sm(0, .25, lift)
    st('M46 283 Q30 260 65 212 Q78 191 119 189 C199 189 311 180 395 181 Q431 180 449 204 Q486 250 473 271 Q463 289 421 291 C330 289 198 302 107 300 Q62 300 46 283Z', 7)
    for (const q of [0, 187]) { g.save(); g.translate(q, -q * .025); g.rotate(q ? .016 : -.008); st('M100 249 Q95 214 139 211 Q153 210 163 217 Q180 202 211 209 Q245 214 241 241 Q240 263 206 262 L133 265 Q103 265 100 249Z', 5); st('M108 246 Q108 219 141 219 Q156 220 166 232 Q190 210 218 218', 3, null); g.restore() } g.restore()
    g.save(); g.translate(260, lerp(280, 186, lift)); g.scale(1, .32 + lift * .68); g.translate(-260, -186); st(LID, 7); g.save(); g.globalAlpha *= lift
    st('M79 139 Q76 92 103 64 Q116 49 155 48 L371 40 Q416 39 430 77 Q449 147 409 151 C333 152 188 166 116 162 Q84 162 79 139Z', 5); st('M197 47 Q201 70 231 70 L286 69 Q314 68 319 43', 4, ink); g.restore(); g.restore()
    // The two earbuds leave the case and close in on the bubble from both sides
    for (const s of [-1, 1]) {
      const z = clamp(bud * 1.12 - (s > 0 ? .12 : 0)), e = z * z * (3 - 2 * z), bob = Math.sin(time * 2.1 + s) * 5 * e
      img(I[s > 0 ? 'other' : 'bud'], 260 + s * (94 + 146 * e - 26 * sm(.8, 1, z)), 236 - 336 * e - 46 * Math.sin(Math.PI * e) + bob, lerp(96, 212, e), sm(.03, .2, z), s * (.16 * e) + .03 * Math.sin(time * 2.1 + s), -s)
    }
    g.restore()
  }

  // ---------- things that play at their own pace once the reader gets there ----------
  const T = {}
  function tween(id, on, secs) { const v = T[id] ?? 0; const n = calm ? (on ? 1 : 0) : clamp(v + (on ? 1 : -2.2) * dt / secs); T[id] = n; return n }
  // Case: opens and closes by itself; a tap takes over
  const box = { o: 0, want: 1, left: 4.6 }
  const onCase = () => { box.want = 1 - box.want; box.left = box.want ? 7 : 4; caseBtn.setAttribute('aria-pressed', !!box.want); painted = "" }
  function runCase(near) {
    if (calm) { box.o = box.want; return }
    if (!near) { box.o = 0; box.want = 1; box.left = 5; return }
    if ((box.left -= dt) <= 0) { box.want = 1 - box.want; box.left = box.want ? 5.4 : 3.2 }
    box.o = clamp(box.o + (box.want ? 1 : -1) * dt / 1.9)
  }

  // ---------- layout ----------
  const at = v => { const k = cues.findIndex(c => c[0] > v); if (k < 0) return cues[cues.length - 1][1]; if (!k) return cues[0][1]; const a = cues[k - 1], b = cues[k]; return lerp(a[1], b[1], (v - a[0]) / (b[0] - a[0])) }
  let G = {}
  const spots = () => [...poem.querySelectorAll('[data-d]')].filter(e => e.offsetParent)
  const caseScale = () => small ? Math.min(W_ / 700, H_ / 1150) : Math.min(W_ / 1900, H_ / 1080) * .98
  function measure() {
    W_ = cv.clientWidth; H_ = cv.clientHeight; small = innerWidth <= 900; dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.75); cv.width = W_ * dpr; cv.height = H_ * dpr; painted = ""
    G = small ? { x: W_ * .5, y: H_ * .29, w: W_ * .92 * .85, h: H_ * .47 * .85, line: H_ * .75 } : { x: W_ * .62, y: H_ * .5, w: W_ * .56 * .8, h: H_ * .84 * .8, line: H_ * .5 }
    if (mode === 'poem') { const e = spots().find(e => e.dataset.d === 'case'); if (!e) return; const b = e.getBoundingClientRect(), o = story.getBoundingClientRect(), k = b.height / 540; Object.assign(caseBtn.style, { left: b.left - o.left + b.width / 2 - 230 * k + 'px', top: b.top - o.top + b.height * .4 + 'px', width: 460 * k + 'px', height: b.height * .6 + 'px' }); return }
    const top = story.getBoundingClientRect().top + scrollY
    // The handwritten ending is set as a stanza: at the poem's left edge, its lines the poem's height.
    const lp = stanzas[1].firstElementChild, lr = lp.getBoundingClientRect(), lh = parseFloat(getComputedStyle(lp).lineHeight)
    G.left = lr.left - cv.getBoundingClientRect().left; G.lh = lh > 0 ? lh : parseFloat(getComputedStyle(lp).fontSize) * 1.42
    G.mid = stanzas.map(s => { const a = s.firstElementChild.getBoundingClientRect(), b = s.lastElementChild.getBoundingClientRect(); return (a.top + b.bottom) / 2 + scrollY - top })
    const c = anchor.getBoundingClientRect(); G.cx = c.left - cv.getBoundingClientRect().left; G.cy = c.top + scrollY - top
    const m = G.mid.map(y => y - G.line), end = story.offsetHeight - H_
    cues = [[0, -1], ...m.map((y, i) => [y, i]), [m[6] + H_ * .5, 6.5], [end - H_ * .12, 7.5], [end, 7.5]]
    if (cues[0][0] >= cues[1][0]) cues[0][0] = cues[1][0] - 1
    // the case can be tapped
    const k = caseScale(); G.caseDY = G.y - G.line + H_ * (small ? .1 : .17)
    Object.assign(caseBtn.style, { left: G.x - 230 * k + 'px', top: G.mid[1] + G.caseDY - 280 * k + 'px', width: 460 * k + 'px', height: 440 * k + 'px' })
  }

  // Her handwriting, stroke by stroke, left-aligned like the poem: x is the left edge.
  // 75 units is one line of the poem, so s = line height / 75 sets it the poem's size.
  function write(x, y, s, p) {
    const span = [[0, .52], [.54, .74], [.76, 1]], wide = [886, 325, 471]
    g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 5.4; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = ink
    for (const o of scriptWords) {
      const [a, b] = span[o.row], e = wide[o.row] * clamp((p - a) / (b - a)) - o.x; if (e <= 0) continue
      g.save(); g.translate(o.x, [0, 84, 151][o.row]); if (e < o.w) { g.beginPath(); g.rect(-6, -9, e + 6, 76); g.clip() } g.stroke(o.path); g.restore()
    }
    g.restore()
  }
  const handScale = () => Math.min(G.lh / 75, (W_ - 2 * G.left) / 886)

  function camera(v) { let i = CAM.findIndex(c => c[0] > v); if (i < 1) i = i < 0 ? CAM.length - 1 : 1; const a = CAM[i - 1], b = CAM[i], p = sm(a[0], b[0], v), z = c => Math.min(G.w / c[3], G.h / c[4]); return { x: lerp(a[1], b[1], p), y: lerp(a[2], b[2], p), z: Math.exp(lerp(Math.log(z(a)), Math.log(z(b)), p)) } }

  function frame(now) {
    raf = 0; if (!alive) return
    dt = calm ? 0 : Math.min(.05, (now - (last || now)) / 1000); last = now; time += dt
    const r = story.getBoundingClientRect(), scroll = Math.max(0, -r.top)
    // With reduced motion nothing moves, so a frame is drawn only when something changed.
    const key = calm ? `${mode}|${scroll}|${r.left}|${W_}|${H_}|${box.want}` : ""
    if (r.bottom > 0 && I && (!calm || key !== painted)) {
      painted = key
      if (mode === 'poem') sheet()
      else { const ut = at(scroll); u = calm || Math.abs(ut - u) > 3 ? ut : u + (ut - u) * (1 - Math.exp(-dt * 9)); paint(scroll, Math.max(0, r.top)) }
    }
    loop()
  }
  // Drawing stops when the page is hidden or the story is off screen.
  function loop() { if (alive && I && shown && awake && !raf) raf = requestAnimationFrame(frame) }
  function halt() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0 }

  // drop: how far below the top of the screen the canvas still is (the masthead, at the top of the page)
  function paint(scroll, drop) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W_, H_)
    const f = clamp(u - 6.5), view = (y) => y - scroll, line = G.line - drop
    stanzas.forEach((s, i) => { const d = Math.abs(view(G.mid[i]) - line) / H_; s.style.opacity = small ? (i || u > -.2 ? 1 - sm(.17, .3, d) : Math.max(.6, 1 - sm(.17, .3, d))) : Math.max(i || u > 0 ? 0 : .6, 1 - .88 * sm(.3, .52, d)) })

    // 1. The escalators. The title sits in one opening of the X, the first lines in another.
    const cx = G.cx, cy = view(G.cy), st = clamp(W_ * .043, small ? 34 : 46, 76), v = st * .62, ph = (time * v) % st
    const rx = st * .31, loopW = Math.ceil(W_ / st + 5) * st, home = (x, t) => ((x + t + st * 2.5) % loopW + loopW) % loopW - st * 2.5
    const off = time * v, hisX = home(snap0(W_ * (small ? .02 : .37), cx, st), off), herX = home(snap0(W_ * (small ? -.04 : .45), cx, st), off)
    const gap = ((cx - hisX) + (cx - herX)) * SL, seen = gap < st * (small ? 3.4 : 3.7) && hisX > -st && hisX < W_ + st * 2
    const say = u > .05 ? 1 : tween('say', seen, .42), his = [hisX, cy + (hisX - cx) * SL - (seen && !calm ? Math.abs(Math.sin(time * 7)) * rx * .16 * say : 0)]
    if (cy > -W_ * .62 && cy < H_ + W_) {
      // The masthead sits above the story, not inside it: the clip starts at the story's top.
      g.save(); g.beginPath(); g.rect(0, Math.max(0, view(0)), W_, H_); g.clip()
      escalator(cx, cy, false, st, ph, -st, W_ + st, .9); escalator(cx, cy, true, st, ph, -st, W_ + st, 1)
      rider(his[0], his[1], rx, false); rider(herX, cy - (herX - cx) * SL, rx, true); g.restore()
    }

    // 2. The case, always opening and closing
    const ck = caseScale(), cX = G.x, cY = view(G.mid[1] + G.caseDY), near = cY > -H_ * .35 && cY < H_ * 1.3; runCase(near && u > .66)
    // The case sits just under the first lines (on short screens too): it comes in as the bubble sets off.
    const caseIn = small ? sm(.5, .75, u) : sm(.3, .6, u)
    if (near && caseIn > 0) { g.save(); g.globalAlpha = caseIn; jabra(cX, cY, ck, box.o); g.restore() }
    const quiet = near ? sm(.72, 1, box.o) : 0

    // 3. Inside the head: one diagram, one camera
    const cam = camera(u), enter = Math.max(0, view(G.mid[2]) - line), here = sm(1.3, 1.75, u)
    const S = (x, y) => [G.x + (x - cam.x) * cam.z, G.y + enter * .55 + (y - cam.y) * cam.z]
    const gone = 1 - sm(0, .13, f), head = gone * (1 - sm(2.46, 2.66, u) * (1 - sm(4.35, 4.75, u)))
    const fire = tween('fire', u > 1.84, .9), out = tween('out', u > 2.3, 1.9), lips = tween('lips', u > 3.5, 1.9), back = tween('back', u > 4.5, 3.6),
      again = tween('again', back >= 1, .8), wire = tween('wire', u > 5.45 && back >= 1, 1.5), lamp = tween('lamp', wire >= 1, 1.5), shine = tween('shine', lamp >= 1, .7)
    if (here > 0 && f < 1) {
      const [ox, oy] = S(0, 0), still = Math.floor(time * 4), wob = calm ? 0 : (noise(still) - .5) * .022
      g.save(); g.translate(ox, oy); g.scale(cam.z, cam.z)
      const jolt = Math.sin(Math.PI * fire) * .07 + Math.sin(Math.PI * again) * .07, lit = fire
      brain(here * head, 1 + jolt + .008 * Math.sin(time * 1.7), wob, lit * .75); neuron(tween('neur', u > 1.9, 1.1), head)
      // smile -> tangle -> brain, drawn while you read it
      if (back > 0) { ink_(LOOP, 5, 0, back, ink, gone); const e = along(LOOP, back < 1 ? back : (time * .17) % 1), q = back < 1 ? 1 : sm(0, .05, (time * .17) % 1) * (1 - sm(.95, 1, (time * .17) % 1)); dot(e[0], e[1], back < 1 ? 8 : 7, red, gone * q) }
      if (wire > 0) { ink_(WIRE, 5, 0, wire, ink, gone); if (wire < 1) { const e = along(WIRE, wire); dot(e[0], e[1], 7.5, red, gone) } lampOn(lamp, shine, gone) }
      g.restore()
    }

    // 4. The bubble: it leaves him, hangs over the case, then goes into the brain
    if (u < 1.95) {
      const go = sm(.06, .72, u), into = sm(1.32, 1.84, u), w0 = clamp(W_ * .105, 92, 170), w1 = (small ? 205 : 215) * ck
      const a = [clamp(his[0], go > 0 ? W_ * .16 : -999, go > 0 ? W_ * .84 : 9999) + rx * .2, his[1] - rx * 2.3], b = [cX - 56 * w1 / 286, cY - 335 * ck + Math.sin(time * 1.8) * 4], c = S(505, 318)
      let p = mix(a, b, go); p[0] += Math.sin(go * Math.PI) * W_ * .05; p = mix(p, c, into); p[0] += Math.sin(into * Math.PI) * W_ * (small ? .2 : .19)
      const pop = u > .05 ? 1 : say * (1 + .28 * Math.sin(say * Math.PI)), w = lerp(lerp(w0, w1, go), w1 * .16, into * into) * pop, loud = 1 - Math.max(quiet * sm(.8, 1, go), sm(1.25, 1.4, u))
      bubble(p[0], p[1], w, loud, (1 - sm(.93, 1, into)) * Math.min(1, say * 2), 1, 0)
    }

    // 5. The smile comes out of the brain and grows. It never leaves the page again.
    const X = W_ / 2, Y = H_ * (small ? .44 : .5), stL = clamp(W_ * .031, 26, 50), bend = sm(.56, .8, f)
    const markAt = (mx, my, s, a) => { g.save(); g.translate(mx, my); g.scale(s, s); g.translate(-853.5, -325); g.globalAlpha *= a; const e = smile(clamp(out * 1.25 - .12), ink, 5.2); smile(lips, red, 5.2 + 1.6 * lips); if (out > 0 && out < .85 && e) dot(e[0], e[1], 7, red); g.restore() }
    const herW = clamp(W_ * .115, 112, 190)
    // She starts riding when the ending starts, on a real step (see herAt).
    if (f > 0) { if (herT0 === null) herT0 = Math.round(time * .55) / .55 } else herT0 = null
    const her = herAt(X, Y, stL, herT0 ?? time)
    if (f > 0) finale(f, X, Y, stL, bend, herW, her)
    if (out > 0 && bend < 1) {
      // the smile comes out of the head and, as the crowd gathers, goes into her dot
      const e = out * out * (3 - 2 * out), [bx, by] = S(510, 310), [mx, my] = S(853.5, 325), fly = sm(.02, .2, f)
      let p = mix([bx, by], [mx, my], e); p[1] -= Math.sin(e * Math.PI) * 30 * cam.z * .5; p = mix(p, [her[0], her[1] - stL * .4], fly)
      markAt(p[0], p[1], lerp(cam.z * lerp(.25, 1, e), herW / 286 * .2, fly), (1 - sm(.75, 1, fly)) * (1 - sm(0, .35, bend)))
    }
    if (f > 0) end(f, X, Y, stL, bend, tween('tiny', bend >= 1, 1.6))
  }

  // The end: everything at once, and then the escalators themselves bend into the smile
  // Her dot on her own up escalator: she rides with the treads, steady, and loops round
  // off screen like everyone else. t0 is chosen so she stands on a step.
  function herAt(X, Y, st, t0) {
    const v = st * .55, L = Math.ceil((W_ + 4 * st) / st) * st
    let o = ((v * (time - t0)) % L + L) % L; if (o > L / 2) o -= L
    return [X + o, Y - o * SL]
  }
  function finale(f, X, Y, st, bend, herW, her) {
    const grow = sm(.13, .44, f), R = grow * Math.hypot(W_, H_) * .62, gap = st * SL * (small ? 7 : 7.4), v = st * .55
    const hush = lerp(herW * .95, Math.hypot(W_, H_), sm(.5, .78, f)), dim = lerp(1, .34, sm(.55, .82, f))
    if (R > 2) {
      g.save(); g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip()
      const N = Math.ceil((H_ / 2 + W_ * .5 * SL) / gap) + 1, far = []
      for (let n = -N; n <= N; n++) for (const up of [false, true]) {
        if (!n) continue; const dir = (n + (up ? 1 : 0)) % 2 ? 1 : -1, off = ((time * v * dir) % st + st) % st, o = (n % 2 ? .3 : .46) * dim
        escalator(X, Y + n * gap, up, st, off, -st, W_ + st, o, st * .06); far.push([n, up, dir, o])
      }
      const every = small ? 7 : 6
      for (const [n, up, dir, o] of far) {
        const run = time * v * dir, sp = st * every, first = Math.floor((-X - run) / sp) - 1
        for (let k = first; k < first + W_ / sp + 4; k++) {
          const seed = Math.abs(k * 7 + n * 13 + (up ? 5 : 0)), x = X + run + k * sp + ((n * 3 + (up ? 2 : 0)) % every) * st, y = Y + n * gap + (x - X) * (up ? -SL : SL)
          if (x < -120 || x > W_ + 120 || y < -20 || y > H_ + 140) continue
          const d = Math.hypot(x - X, y - Y), near = Math.hypot(x - her[0], y - her[1]), keep = sm(st * .9, st * 1.8, near); if (keep <= 0) continue
          rider(x, y, st * .29, false, Math.min(1, o * 1.9) * keep)
          if (seed % 3) bubble(x + 3, y - st * .62, st * (2 + .35 * noise(seed)), sm(hush * .92, hush * 1.12, d), Math.min(1, o * 2.1) * keep, seed % 2 ? 1 : -1, seed % 3)
        }
      }
      // her own two escalators; the lower half lets go at the end
      const ph = (time * v) % st, low = 1 - sm(0, .45, bend)
      if (bend <= 0) { escalator(X, Y, false, st, ph, -st, W_ + st, .95); escalator(X, Y, true, st, ph, -st, W_ + st, 1) }
      else { escalator(X, Y, false, st, ph, X, W_ + st, .95 * low); escalator(X, Y, true, st, ph, -st, X, low) }
      g.restore()
    }
    if (mode === 'poem') { herself(); return }
    // a clear place for the last words
    const hs = handScale(), tw = 886 * hs, tY = Y + H_ * (small ? .17 : .2) + 95 * hs, rw = tw * .75 + 40, rh = Math.max(H_ * (small ? .12 : .14), 190 * hs), a = sm(.26, .4, f)
    g.save(); g.globalAlpha = a; g.translate(G.left + tw / 2, tY); g.scale(rw, rh); const q = g.createRadialGradient(0, 0, .45, 0, 0, 1); q.addColorStop(0, '#11100f'); q.addColorStop(1, '#11100f00'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore()
    if (bend > 0) { const z0 = lerp(1, .35, T.tiny ?? 0); g.save(); g.globalAlpha = bend; g.translate(X, Y - H_ * .16 * z0); g.scale(Math.min(W_ * .56, H_ * .62) * z0, H_ * .34 * z0); const z = g.createRadialGradient(0, 0, .35, 0, 0, 1); z.addColorStop(0, '#11100fee'); z.addColorStop(1, '#11100f00'); g.fillStyle = z; g.fillRect(-1, -1, 2, 2); g.restore() }
    herself()
    // just her dot, riding: in motion, yet unbothered
    function herself() { const me = sm(.12, .24, f) * (1 - sm(0, .4, bend)); rider(her[0], her[1], st * .38, true, me) }
  }
  // tiny 0..1: once the big smile has shown, it shrinks to a small one at the crossing
  function end(f, X, Y, st, bend, tiny = 0) {
    if (bend > 0) {
      const k = Math.min(H_ * .36 / 108, W_ * (small ? .8 : .5) / 193), sx = X - 27.5 * k, v = st * .55, ph = (time * v) % st, N = 130, A = W_ * .52
      const stair = (x, up) => { const j = Math.round((x - ph) / st); return Y + (j * st + ph) * (up ? -SL : SL) }
      const e = bend * bend * (3 - 2 * bend), hold = Math.sin(time * 1.3) * .6 * e
      g.save(); g.lineCap = g.lineJoin = 'round'
      if (tiny > 0) { const te = tiny * tiny * (3 - 2 * tiny), cy = Y - 44 * k; g.translate(X, lerp(cy, Y - st * .6, te)); g.scale(lerp(1, .22, te), lerp(1, .22, te)); g.translate(-X, -cy) }
      g.lineWidth = lerp(st * .075, k * 5.6, e)
      const col = [238, 232, 223].map((c, i) => Math.round(lerp(c, [241, 92, 80][i], sm(.1, .75, bend)))); g.strokeStyle = `rgb(${col})`
      g.beginPath()
      for (let i = 0; i <= N; i++) { const p = i / N, x = -A * (1 - p), [a, b] = armL(p), t = [sx + (a - 76) * k, Y + (b - 108) * k + hold]; g[i ? 'lineTo' : 'moveTo'](lerp(X + x, t[0], e), lerp(stair(x, false), t[1], e)) }
      for (let i = 1; i <= N; i++) { const p = i / N, x = A * p, [a, b] = armR(p), t = [sx + (a - 76) * k, Y + (b - 108) * k + hold]; g.lineTo(lerp(X + x, t[0], e), lerp(stair(x, true), t[1], e)) }
      g.stroke(); rub(GRIT * sm(.1, .75, bend))
      const tips = sm(.82, 1, bend), hooks = P('M29 8 C19 7 11 15 13 32 M182 10 Q199 23 187 38'); if (tips > 0) { g.globalAlpha = tips; g.translate(sx - 76 * k, Y - 108 * k + hold); g.scale(k, k); g.lineWidth = 5.6; g.stroke(hooks); rub(GRIT, hooks) }
      g.restore()
    }
    if (mode === 'poem') return
    const l1 = tween('w1', f > .34, 1.1), l2 = tween('w2', f > .7 && l1 >= 1, .9)
    write(G.left, Y + H_ * (small ? .17 : .2), handScale(), l1 * .52 + l2 * .48)
  }

  // ---------- the whole poem on one page, every drawing alive beside it ----------
  function sheet() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W_, H_); const o = cv.getBoundingClientRect()
    runCase(true)
    for (const e of spots()) {
      const b = e.getBoundingClientRect(), x = b.left - o.left, y = b.top - o.top, w = b.width, h = b.height, d = e.dataset.d
      if (y > H_ + 40 || y + h < -60) { if (d === 'cross') crossT0 = null; continue }
      if (d === 'cross') {
        crossT0 ??= time; const cx = x + w / 2, cy = y + h * .52, st = w / 12.5, v = st * .62, run = (time - crossT0) * v, ph = run % st, L = st * 13, home = k => (((k * st + run) % L) + L) % L - L / 2, hx = home(3), mx = home(4), rr = st * .31, near = -(hx + mx) * SL < st * 3.4 && hx < w / 2, sa = tween('sayP', near, .42)
        g.save(); g.beginPath(); g.rect(x, y - 10, w, h + 20); g.clip(); escalator(cx, cy, false, st, ph, x - st, x + w + st, .9); escalator(cx, cy, true, st, ph, x - st, x + w + st, 1)
        const hisY = cy + hx * SL; rider(cx + hx, hisY, rr, false); rider(cx + mx, cy - mx * SL, rr, true); bubble(cx + hx + 3, hisY - rr * 2.3, st * 2.6 * sa * (1 + .28 * Math.sin(sa * Math.PI)), 1, Math.min(1, sa * 2))
        for (const s of [0, 1]) { const q = g.createLinearGradient(s ? x + w : x, 0, s ? x + w - st * 2 : x + st * 2, 0); q.addColorStop(0, '#11100f'); q.addColorStop(1, '#11100f00'); g.fillStyle = q; g.fillRect(s ? x + w - st * 2 : x - 1, y - 20, st * 2 + 1, h + 40) } g.restore()
      }
      if (d === 'case') { const k = h / 580, cx = x + w / 2, cy = y + h * .69; jabra(cx, cy, k, box.o); const bw = 205 * k; bubble(cx - 56 * bw / 286, cy - 335 * k + Math.sin(time * 1.8) * 3, bw, 1 - sm(.72, 1, box.o)) }
      if (d === 'map') {
        const z = w / 640, wob = calm ? 0 : (noise(Math.floor(time * 4)) - .5) * .022; g.save(); g.translate(x - 388 * z, y - 12 * z); g.scale(z, z)
        brain(1, 1 + .008 * Math.sin(time * 1.7), wob, .7); neuron(1, 1); ink_(LOOP, 5); ink_(WIRE, 5); smile(1, red, 6.8); lampOn(1, 1, 1)
        const q = (time * .17) % 1, c = along(LOOP, q); dot(c[0], c[1], 7, red, sm(0, .06, q) * (1 - sm(.94, 1, q))); g.restore()
      }
      if (d === 'crowd') {
        const c = calm ? 9 : time % 15, bend = sm(4.5, 6.8, c) * (1 - sm(12.6, 14.4, c)), W0 = W_, H0 = H_; W_ = w; H_ = h
        g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); const st = w / 22, hw = w * .15, X = w / 2, Y = h * .62, f = lerp(.47, .86, bend)
        finale(f, X, Y, st, bend, hw, herAt(X, Y, st, 0))
        end(f, X, Y, st, bend, calm ? 1 : sm(7.2, 8.6, c) * (1 - sm(11.4, 12.6, c))); W_ = W0; H_ = H0
        g.translate(X, h / 2); g.scale(w / 2, h / 2); const q = g.createRadialGradient(0, 0, .55, 0, 0, 1); q.addColorStop(0, '#11100f00'); q.addColorStop(1, '#11100f'); g.fillStyle = q; g.fillRect(-1.1, -1.1, 2.2, 2.2); g.restore()
      }
      if (d === 'hand') write(x, y + 6, w / 886, 1)
    }
  }

  // Switching keeps your place in the poem
  const mid = e => { const b = e.getBoundingClientRect(); return (b.top + b.bottom) / 2 }
  const jump = y => { try { scrollTo({ top: y, behavior: 'instant' }) } catch { scrollTo(0, y) } }
  function setView(to, where) {
    if (to === mode && where === undefined) return
    const k = where ?? (mode === 'story' ? (u < .35 ? -1 : Math.min(7, Math.round(u))) : (scrollY < 120 ? -1 : lines.reduce((m, e, i) => Math.abs(mid(e) - innerHeight / 2) < Math.abs(mid(lines[m]) - innerHeight / 2) ? i : m, 0)))
    mode = to; crossT0 = null; root.dataset.view = to; unfold.hidden = to !== 'story'; poem.hidden = to !== 'poem'
    toggles.forEach(b => b.setAttribute('aria-pressed', b.dataset.to === to)); root.dispatchEvent(new CustomEvent('unbothered:view', { detail: to }))
    measure(); let y = 0
    if (k >= 0) { if (to === 'poem') y = mid(lines[k]) + scrollY - innerHeight / 2; else y = k === 7 ? story.getBoundingClientRect().top + scrollY + story.offsetHeight - H_ : story.getBoundingClientRect().top + scrollY + G.mid[k] - G.line }
    jump(y); if (to === 'story') u = at(Math.max(0, -story.getBoundingClientRect().top)); box.o = box.want
  }
  const go = (to, w) => {
    const f = () => setView(to, w)
    if (document.startViewTransition && !calm) document.startViewTransition(f); else f()
    history.replaceState(history.state, '', (to === 'poem' ? '#poem' : location.pathname + location.search))
  }
  const onToggle = e => go(e.currentTarget.dataset.to)
  const onOther = () => go(mode === 'poem' ? 'story' : 'poem', -1)
  // The notebook page: the button, a click anywhere or Esc closes it; focus goes back to the button.
  const onOpen = () => nb.showModal()
  const onShut = () => nb.close()
  const onClosed = () => nbo.focus()

  const remeasure = () => { if (I) measure() }
  const ro = new ResizeObserver(remeasure)
  const io = new IntersectionObserver(([e]) => { shown = e.isIntersecting; shown ? loop() : halt() })
  const onVisible = () => { awake = !document.hidden; awake ? loop() : halt() }

  caseBtn.addEventListener('click', onCase); toggles.forEach(b => b.addEventListener('click', onToggle)); root.addEventListener('unbothered:other', onOther)
  nbo.addEventListener('click', onOpen); nb.addEventListener('click', onShut); nb.addEventListener('close', onClosed)
  document.addEventListener('visibilitychange', onVisible)
  root.dataset.js = ''

  // Start once the faces and the drawings are in.
  Promise.all([document.fonts?.ready, ...IMAGES.map(k => loadImg(assets[k]))]).then(([, ...ims]) => {
    if (!alive) return
    I = {}; IMAGES.forEach((k, i) => { I[k] = ims[i] })
    measure(); ro.observe(story); addEventListener('resize', remeasure); document.fonts?.addEventListener?.('loadingdone', remeasure); io.observe(story)
    u = at(Math.max(0, -story.getBoundingClientRect().top))
    if (location.hash === '#poem' || calm) setView('poem', -1)
    loop()
  }, () => { /* without its drawings the poem still reads: leave the page as it is */ })

  return () => {
    alive = false; halt(); ro.disconnect(); io.disconnect()
    removeEventListener('resize', remeasure); document.fonts?.removeEventListener?.('loadingdone', remeasure); document.removeEventListener('visibilitychange', onVisible)
    caseBtn.removeEventListener('click', onCase); toggles.forEach(b => b.removeEventListener('click', onToggle)); root.removeEventListener('unbothered:other', onOther)
    nbo.removeEventListener('click', onOpen); nb.removeEventListener('click', onShut); nb.removeEventListener('close', onClosed)
    if (nb.open) nb.close()
    // Back to the page as the server sent it, so a second mount starts clean.
    root.dataset.view = 'story'; unfold.hidden = false; poem.hidden = true; delete root.dataset.js
    toggles.forEach(b => b.setAttribute('aria-pressed', b.dataset.to === 'story')); root.dispatchEvent(new CustomEvent('unbothered:view', { detail: 'story' }))
    stanzas.forEach(s => { s.style.opacity = '' }); caseBtn.removeAttribute('style'); caseBtn.setAttribute('aria-pressed', 'true')
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height)
  }
}
