// Each layout places the same N cubes. Cubes a layout never places are hidden.
import D from '../data.json'

// One cube per contribution, until a year is too big to draw that way.
export const perCube = Math.max(1, Math.max(D.total, D.lastYear) / 6000)
const cubes = n => n ? Math.max(1, Math.round(n / perCube)) : 0
const perDay = D.days.map(d => cubes(d[1])), drawn = perDay.reduce((a, b) => a + b, 0)
// The floor leaves quiet years enough cubes to spell the title and draw the creature.
export const N = Math.max(2500, drawn, cubes(D.lastYear), D.prs.length, D.push.repos.length * 13 + 125)
export const everyCubeIsOne = perCube === 1 && N === D.total
// How many cubes wide to make a column, so it is neither a slab nor a needle.
const side = max => Math.max(1, Math.round(Math.cbrt(max) * .6))
const hash = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }
const rgb = h => [1, 3, 5].map(k => { const c = parseInt(h.slice(k, k + 2), 16) / 255
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 })
const memo = {}
const color = h => memo[h] ??= rgb(h)

export class Layout {
  constructor() {
    this.p = new Float32Array(N * 3); this.s = new Float32Array(N * 3); this.c = new Float32Array(N * 3)
    this.r = new Float32Array(N); this.delay = new Float32Array(N); this.n = 0; this.labels = []; this.tips = []
  }
  add(x, y, z, hex, size = .92, o = {}) {
    if (this.n >= N) return -1
    const i = this.n++, s = Array.isArray(size) ? size : [size, size, size]
    this.p.set([x, y, z], i * 3); this.s.set(s, i * 3); this.c.set(color(hex), i * 3)
    this.r[i] = o.r || 0; this.delay[i] = o.delay || 0
    if (o.tip) this.tips[i] = o.tip
    return i
  }
  label(x, y, z, text, cls = '', align = .5) { this.labels.push({ p: [x, y, z], text, cls, align }); return this.labels.at(-1) }
}

export const short = r => r.split('/')[1]
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const longDate = s => new Date(s + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
export const fmt = n => Math.round(n).toLocaleString('en-US')
export const many = (n, word, plural = word + 's') => `${fmt(n)} ${Math.round(n) === 1 ? word : plural}`
export const span = m => m < 1 ? 'a minute' : m < 60 ? many(m, 'minute') : m < 1440 ? many(m / 60, 'hour') : many(m / 1440, 'day')

function bitmap(text) {
  const c = document.createElement('canvas'); c.width = 400; c.height = 120
  const g = c.getContext('2d', { willReadFrequently: true })
  g.font = '900 60px Archivo'; g.textBaseline = 'middle'; g.fillText(text, 6, 60)
  const d = g.getImageData(0, 0, 400, 120).data, out = []
  for (let y = 0; y < 120; y += 2) for (let x = 0; x < 400; x += 2) if (d[(y * 400 + x) * 4 + 3] > 120) out.push([x / 2, -y / 2])
  const w = Math.max(...out.map(q => q[0])) / 2
  return out.map(([x, y]) => [x - w, y])
}

export function intro() {
  const L = new Layout(), cells = bitmap(String(D.year)), greens = ['#0e6b34', '#1fa04b', '#39d353', '#8ff0a0']
  for (let k = 0; L.n < N; k++) {
    const [x, y] = cells[k % cells.length], z = Math.floor(k / cells.length)
    L.add(x, y, -z, greens[Math.min(3, Math.floor(hash(k) * 4))], .9, { delay: hash(k) * .9 })
  }
  return L
}

export function total() {
  const L = new Layout(), up = D.total >= D.lastYear
  const inner = cubes(up ? D.lastYear : D.total), all = cubes(up ? D.total : D.lastYear), [small, large] = up ? [D.year - 1, D.year] : [D.year, D.year - 1]
  for (let i = 0; i < all; i++) {
    const a = i * 2.399963, r = Math.sqrt(i) * .68
    L.add(Math.cos(a) * r, Math.sin(a) * r, 0, i < inner ? '#0a7a35' : '#06260f', [.82, .82, i < inner ? 3 : 1], { r: a, delay: i / all * 1.1 })
  }
  if (inner) L.label(0, 0, 2, `${small}<br>${fmt(Math.min(D.total, D.lastYear))}`, 'big onDark')
  L.label(0, -Math.sqrt(all) * .76 - 1.5, 0, `${large}: ${fmt(Math.max(D.total, D.lastYear))}`, 'big')
  return L
}

export function skyline(flat) {
  const L = new Layout(), first = new Date(D.days[0][0] + 'T12:00').getDay(), top = Math.max(...D.days.map(d => d[1]))
  const ramp = flat ? ['#14602f', '#1fa04b', '#39d353', '#a5f5b2'] : ['#ff8a5c', '#ffab52', '#ffcd4a', '#fff2a8']
  const high = Math.max(...perDay), h = Math.min(1, 34 / high); let month = -1
  D.days.forEach(([date, n], k) => {
    const week = Math.floor((k + first) / 7), day = (k + first) % 7, x = week - 26, z = day - 3
    const tip = `<b>${longDate(date)}</b>${many(n, 'contribution')}`
    for (let j = 0; j < perDay[k]; j++)
      L.add(x, j * h, z, ramp[Math.min(3, Math.floor(j / high * 7.6))], [.86, h * .86, .86], { delay: k / 365 * 1.3 + j * .003, tip })
    const m = +date.slice(5, 7) - 1
    if (m !== month && m % 2 === 0) L.label(x, -.5, 5.6, MONTHS[m])
    month = m
    if (n === top && !L.top) L.top = L.label(x, perDay[k] * h + 2, z, flat ? '' : fmt(n), 'big')
  })
  return L
}

export function push() {
  const L = new Layout(), R = D.push.repos, n = R.length
  for (let i = 0; i < 125; i++) L.add(i % 5 - 2, Math.floor(i / 5) % 5 - 2, Math.floor(i / 25) - 2, '#ffffff', 1)
  R.forEach((repo, k) => {
    const y = 1 - 2 * (k + .5) / n, q = Math.sqrt(1 - y * y), a = k * 2.399963, v = [Math.cos(a) * q, y, Math.sin(a) * q]
    const far = 19 + hash(k) * 6
    for (let j = 0; j < 12; j++) { const t = 4.5 + (far - 6) * j / 12; L.add(v[0] * t, v[1] * t, v[2] * t, '#ffd0e4', .26, { delay: .4 + j * .05 + k * .004 }) }
    L.add(v[0] * far, v[1] * far, v[2] * far, k % 3 ? '#3a0620' : '#ffe14d', 2.1, { delay: 1 + k * .006, tip: `<b>${short(repo)}</b>${D.push.title}` })
  })
  return L
}

export function clock() {
  const L = new Layout(), bins = 72, depth = 3, fill = new Array(bins).fill(0)
  D.prs.forEach((p, k) => {
    const h = +p.d.slice(11, 13), m = +p.d.slice(14, 16), b = Math.floor((h * 60 + m) / 1440 * bins), j = fill[b]++
    const a = Math.PI / 2 - (b + .5) / bins * Math.PI * 2, r = 14 + Math.floor(j / depth) * 1.08
    L.add(Math.cos(a) * r, Math.sin(a) * r, (j % depth - 1) * 1.05, h === D.peak[0] ? '#d4152b' : h < 5 ? '#234ad1' : '#33200a', .95,
      { r: a, delay: b / bins * 1.2 + j * .006, tip: `<b>${p.t}</b>${short(p.r)}, ${new Date(p.d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` })
  })
  // Keeps the whole dial in view when few PRs sit on it.
  L.extra = [[14, 0, 0], [-14, 0, 0], [0, 14, 0], [0, -14, 0]]
  const tall = fill.indexOf(Math.max(...fill)), dates = {}
  D.prs.forEach(p => { if (Math.floor((+p.d.slice(11, 13) * 60 + +p.d.slice(14, 16)) / 1440 * bins) === tall) dates[p.d.slice(0, 10)] = (dates[p.d.slice(0, 10)] || 0) + 1 })
  const [date, n] = Object.entries(dates).sort((a, b) => b[1] - a[1])[0]
  if (n > 12 && n > fill[tall] / 2) {
    const a = Math.PI / 2 - (tall + .5) / bins * Math.PI * 2, r = 14 + fill[tall] / depth * 1.08
    L.label(Math.cos(a) * r - 5, Math.sin(a) * r + 2, 0, longDate(date), '', 1)
  }
  for (const [t, a] of [['midnight', 90], ['6 AM', 0], ['noon', -90], ['6 PM', 180]]) {
    const v = a * Math.PI / 180; L.label(Math.cos(v) * 9.6, Math.sin(v) * 10.5, 0, t)
  }
  return L
}

export function race() {
  const L = new Layout(), tally = {}
  D.prs.forEach(p => tally[p.r] = (tally[p.r] || 0) + 1)
  const names = Object.keys(tally).sort((a, b) => tally[b] - tally[a]).slice(0, 8)
  const start = Date.parse(D.year + '-01-01T00:00'), end = Date.parse(D.through + 'T23:59'), GAP = 7.2, deep = tally[names[0]] > 60 ? 3 : 1, per = deep * 3
  const fills = ['#ffe14d', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff']
  const rows = names.map((name, k) => ({ name, n: 0, y: -k * GAP, cubes: [], label: L.label(-.5, 0, 1, '', '', 0) }))
  D.prs.forEach(p => {
    const row = rows[names.indexOf(p.r)]; if (!row) return
    const j = row.cubes.length
    const i = L.add(Math.floor(j / per), 0, -(j % deep), fills[names.indexOf(p.r)], .92, { tip: `<b>${p.t}</b>${short(p.r)}` })
    row.cubes.push({ i, at: (Date.parse(p.d) - start) / (end - start), dy: Math.floor(j / deep) % 3 })
  })
  const foot = rows.at(-1).y, wide = Math.max(16, tally[names[0]] / per + 1)
  L.bounds = [[-.5, 4, 0], [wide, 4, 0], [-.5, foot, 0]]
  L.month = L.label(wide, foot + (rows.length > 5 ? GAP * .4 : -GAP * .6), 0, '', 'month big', 1)
  L.update = (t, dt) => {
    const u = Math.min(1, Math.max(0, (t - .8) / 9))
    rows.forEach(r => r.n = r.cubes.filter(c => c.at <= u).length)
    ;[...rows].sort((a, b) => b.n - a.n || names.indexOf(a.name) - names.indexOf(b.name)).forEach((r, k) => {
      r.y += (-k * GAP - r.y) * Math.min(1, dt * 7)
      r.label.p[1] = r.y + 4.4; r.label.text = r.n ? `${short(r.name)} ${r.n}` : ''
    })
    for (const r of rows) for (const c of r.cubes) {
      const a = Math.min(1, Math.max(0, (u - c.at) * 25 + (u >= 1 ? 1 : 0)))
      L.p[c.i * 3 + 1] = r.y + c.dy + (1 - a) * 5
      L.s.fill(.92 * a, c.i * 3, c.i * 3 + 3)
    }
    L.month.text = MONTHS[new Date(start + u * (end - start)).getMonth()]
  }
  L.winner = short(names[0]); L.wins = tally[names[0]]
  return L
}

export const LANG = ['#b8480f', '#3b5bdb', '#e0a100', '#2f9e44', '#c2255c', '#6b7280']
export function langs() {
  const L = new Layout(), tally = {}
  D.prs.forEach(p => { if (p.l) tally[p.l] = (tally[p.l] || 0) + 1 })
  const names = Object.keys(tally).sort((a, b) => tally[b] - tally[a]), top = names.slice(0, 5)
  const months = MONTHS.map(() => [])
  D.prs.forEach(p => { const k = top.indexOf(p.l); months[+p.d.slice(5, 7) - 1].push([k < 0 ? 5 : k, p]) })
  const most = Math.max(...months.map(l => l.length)), w = side(most), each = Math.min(.0025, 1 / most)
  months.forEach((list, m) => {
    list.sort((a, b) => a[0] - b[0]).forEach(([k, p], j) =>
      L.add(m * (w + 1) + j % w, Math.floor(j / w / w), -(Math.floor(j / w) % w), LANG[k], .92, { delay: m * .09 + j * each, tip: `<b>${p.l || 'No language'}</b>${short(p.r)}: ${p.t}` }))
    if (list.length) L.label(m * (w + 1) + (w - 1) / 2, -w / 2 - .5, 1, MONTHS[m][0])
  })
  L.names = names; L.tally = tally; L.key = top.map((t, k) => [LANG[k], t])
  if (D.prs.some(p => !top.includes(p.l))) L.key.push([LANG[5], 'Everything else'])
  return L
}

export function merges() {
  const L = new Layout(), edges = [1, 5, 15, 60, 240, 1440, 10080, Infinity]
  const names = ['&lt;1m', '&lt;5m', '&lt;15m', '&lt;1h', '&lt;4h', '&lt;1d', '&lt;1w', '1w+'], fill = edges.map(() => 0)
  const made = D.prs.filter(p => p.m !== null), most = Math.max(...edges.map((e, b) => made.filter(p => edges.findIndex(x => p.m < x) === b).length)), w = side(most), each = Math.min(.004, 1.2 / most)
  L.extra = [[0, 0, 0], [(edges.length - 1) * (w + 1.4) + w, 0, 0]]
  D.prs.filter(p => p.m !== null).forEach((p, k) => {
    const b = edges.findIndex(e => p.m < e), j = fill[b]++
    L.add(b * (w + 1.4) + j % w, Math.floor(j / w / w), -(Math.floor(j / w) % w), b < 2 ? '#ffe14d' : '#fff3e6', .92,
      { delay: hash(k) * .5 + j * each, tip: `<b>${p.t}</b>${short(p.r)}, merged in ${p.m < 1 ? 'under ' : ''}${span(p.m)}` })
  })
  names.forEach((t, b) => { const x = b * (w + 1.4) + (w - 1) / 2; L.label(x, -w / 2 - .5, 1, t); L.label(x, Math.ceil(fill[b] / w / w) + w * .3, 0, fmt(fill[b])) })
  return L
}

export function lines() {
  const L = new Layout(), unit = Math.ceil((D.added + D.deleted) / (N - 20)), w = 12
  const add = Math.round(D.added / unit), del = Math.round(D.deleted / unit), big = Math.round(D.biggest.added / unit)
  for (let j = 0; j < add; j++) L.add(j % w, Math.floor(j / (w * w)), -(Math.floor(j / w) % w), j >= add - big ? '#ffe14d' : '#4be07a', .92, { delay: j / add * 1.3 })
  for (let j = 0; j < del; j++) L.add(j % w + w + 5, Math.floor(j / (w * w)), -(Math.floor(j / w) % w), '#ff6b57', .92, { delay: .6 + j / del * .6 })
  L.label(w / 2 - .5, add / w / w + 2.6, -6, '+' + fmt(D.added), 'big')
  L.label(w * 1.5 + 4.5, del / w / w + 2.6, -6, '−' + fmt(D.deleted), 'big')
  L.unit = unit
  return L
}

export function people() {
  const spots = []
  for (let x = -20; x < 21; x++) for (let y = -20; y < 21; y++) spots.push([x, y])
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
  const L = new Layout(), placed = [], hues = ['#2a1065', '#d6336c', '#0b7285', '#e8590c', '#1c7ed6', '#2b8a3e']
  // One review should not fill the screen.
  L.extra = [[-11, -11, 0], [11, 11, 0]]
  D.people.forEach(([who, n], k) => {
    const r = Math.sqrt(n) * .95 + 1.5; let x = 0, y = 0
    for (let t = 0; placed.some(q => Math.hypot(q.x - x, q.y - y) < q.r + r); t += .12) { x = Math.cos(t) * t * .42; y = Math.sin(t) * t * .5 }
    placed.push({ x, y, r })
    for (let j = 0; j < n; j++) {
      L.add(x + spots[j % spots.length][0] * 1.6, y + spots[j % spots.length][1] * 1.6, 0, hues[k % 6], [1.5, 1.5, 1.5 + 5 / (1 + j * .25)], { delay: k * .06 + j * .012, tip: `<b>${who}</b>${many(n, 'PR')} reviewed` })
    }
    if (k < 6) L.label(x, y, 5, `${who}<br>${n}`, k < 3 ? 'pill' : 'pill extra')
  })
  return L
}

const ART = {
  octopus: ['......#######......', '....###########....', '...#############...', '..###############..', '..###############..', '..###oo#####oo###..',
    '..###oo#####oo###..', '..###############..', '...#############...', '....###########....', '..###############..', '.#################.',
    '###.###.###.###.###', '##..##..###..##..##', '##..##..###..##..##', '.##..##.#.#.##..##.', '..#..##.#.#.##..#..', '.##.##..#.#..##.##.'],
  owl: ['##...........##', '####.......####', '###############', '###############', '##oooo###oooo##', '##oppo###oppo##', '##oppo#y#oppo##', '##oooo#y#oooo##',
    '###############', '####bbbbbbb####', '###bb#bbb#bb###', '###bbbb#bbbb###', '###bb#bbb#bb###', '####bbbbbbb####', '.#############.', '...##.....##...', '...yyy...yyy...'],
  rocket: ['......#......', '.....###.....', '....#####....', '....#####....', '...##ooo##...', '...#ooooo#...', '...##ooo##...', '...#######...',
    '..#########..', '.###########.', '#############', '##..#####..##', '.....yyy.....', '....yyyyy....', '.....yyy.....', '......y......'],
  flower: ['....ooo...ooo....', '...ooooo.ooooo...', '...ooooo.ooooo...', '.ooooooyyyoooooo.', 'ooooooyyyyyoooooo', 'ooooooyyyyyoooooo', 'ooooooyyyyyoooooo',
    '.ooooooyyyoooooo.', '...ooooo.ooooo...', '...ooooo#ooooo...', '....ooo.#.ooo....', '........#........', '.##.....#........', '.####...#...###..', '..#####.#.#####..',
    '....#########....', '........#........', '........#........'],
}
// The first rule that matches names the year.
export const TYPE = D.repos >= 50 ? { art: 'octopus', name: 'the Octopus', why: `You opened PRs in ${fmt(D.repos)} repos. Most people run out of arms.` }
  : D.prs.length >= 10 && D.late / D.prs.length > .3 ? { art: 'owl', name: 'the Night Owl', why: `${fmt(D.late)} of your PRs were opened after midnight.` }
    : D.merged >= 10 && D.median < 60 ? { art: 'rocket', name: 'the Rocket', why: `Half your PRs merged within ${span(D.median)}.` }
      : { art: 'flower', name: 'the Gardener', why: `You showed up on ${many(D.active, 'day')} and things grew.` }

export function type() {
  const L = new Layout(), art = ART[TYPE.art], w = art[0].length, pal = { '#': { flower: '#1f8a3b', owl: '#7a431a' }[TYPE.art] || '#e8342a', b: '#e9bf85', p: '#180b09', o: '#ffffff', y: TYPE.art === 'owl' ? '#ff7a1a' : '#ff9f1c' }
  for (let z = 0; z < 4; z++) art.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!pal[ch]) return
    for (let q = 0; q < 2; q++) L.add(x * 2 - w + (q ? 1 : 0), -y * 2, -z, pal[ch], .94, { delay: (x + y) * .025 + z * .1 })
    for (let q = 0; q < 2; q++) L.add(x * 2 - w + (q ? 1 : 0), -y * 2 - 1, -z, pal[ch], .94, { delay: (x + y) * .025 + z * .1 })
  }))
  // Pupils sit in front of the eyes.
  if (TYPE.art === 'octopus') for (const ex of [5, 12]) for (let q = 0; q < 4; q++) L.add(ex * 2 - w + 1 + q % 2, -11 - Math.floor(q / 2), 1, '#180b09', .94, { delay: 1.2 })
  return L
}
