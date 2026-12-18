import { BoxGeometry, BufferAttribute, Color, Euler, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'
import D from '../data.json'
import * as Y from './layouts.js'

const { N, fmt, longDate, many, short } = Y
const $ = id => document.getElementById(id)
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const hour = h => h === 0 ? 'Midnight' : h === 12 ? 'Noon' : `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
const ICON = { pause: '<svg viewBox="0 0 20 20"><path d="M4 2h4v16H4zM12 2h4v16h-4z"/></svg>', play: '<svg viewBox="0 0 20 20"><path d="M4 2l14 8-14 8z"/></svg>' }

await Promise.all([document.fonts.load('900 60px Archivo', '2026'), document.fonts.load('900 60px Archivo', 'ı')])

// Keep each word whole, so a trailing mark never wraps alone.
const whole = D.name.split(' ').map(w => `<span class="w">${esc(w)}</span>`).join(' ')
const longest = Math.max(...D.name.split(' ').map(w => w.length)) + 1
const title = end => `<h1 class="name" style="--long:${longest}">${whole}, ${end}</h1>`
const growth = D.lastYear ? Math.round((D.total / D.lastYear - 1) * 100) : null
const change = growth === null ? '' : growth === 0 ? ` That is level with ${D.year - 1}.` : ` That is ${fmt(Math.abs(growth))}% ${growth > 0 ? 'more' : 'fewer'} than ${D.year - 1}.`
const live = D.streak[2] === D.through
const tallest = D.days.reduce((a, b) => b[1] > a[1] ? b : a)
const h1 = (t, cls = '') => `<h1 class="${cls}">${t}</h1>`
const num = n => `<h1 class="num" style="--len:${fmt(n).length}"><span data-n="${n}">${fmt(n)}</span></h1>`
const key = list => `<div class="key">${list.map(([c, t]) => `<span><i style="background:${c}"></i>${esc(t)}</span>`).join('')}</div>`
const streak = D.streak[0] < 2 ? '' : ` Your longest streak is ${D.streak[0]} days${live ? `. It started ${longDate(D.streak[1])} and it's still going.` : `, ${longDate(D.streak[1])} to ${longDate(D.streak[2])}.`}`
const named = r => r.startsWith('private repo ') ? 'a private repo' : r
const big = D.biggest, top = D.people[0]

// A slide with too little behind it returns false and is left out.
const SLIDES = [
  () => ({ id: 'intro', bg: '#0c1a12', ink: '#eafff0', rot: [.12, -.42], sec: 7, L: Y.intro(),
    html: title('wrapped') + `<p>You made ${many(D.total, 'contribution')} on GitHub in ${D.year}.${Y.everyCubeIsOne ? ' Every cube is one of them.' : ''}</p>` }),
  () => ({ id: 'total', bg: '#39d353', ink: '#06260f', rot: [-.5, .25], sec: 8, L: Y.total(),
    html: num(D.total) + `<p>${D.total === 1 ? 'contribution' : 'contributions'} from January 1 to ${longDate(D.through)}.${change}</p>` }),
  () => ({ id: 'skyline', bg: '#1d2fc4', ink: '#ffffff', rot: [.42, -.62], sec: 11, L: Y.skyline(), drop: 22,
    html: h1('Your year had a skyline') + `<p>${longDate(tallest[0])} was the tallest day, with ${many(tallest[1], 'contribution')}.${streak}</p>` }),
  () => D.push.repos.length >= 5 && { id: 'push', bg: '#ff5fa2', ink: '#2b0317', rot: [.25, .3], spin: .16, sec: 9, L: Y.push(),
    html: h1(`One change, ${D.push.repos.length} repos`) + `<p>On ${longDate(D.push.day)} you opened “${esc(D.push.title)}” in all of them.</p>` },
  () => D.prs.length >= 10 && D.peak[1] > 1 && { id: 'clock', bg: '#ffb31a', ink: '#33200a', rot: [-.32, .28], sec: 10, L: Y.clock(),
    html: h1(`${hour(D.peak[0])} is your hour`) + `<p>You opened a PR in that hour on ${D.peak[1]} different days.${D.late ? ` ${many(D.late, 'PR')} went up between midnight and 5 AM.` : ''}</p>`
      + key([['#d4152b', hour(D.peak[0])], ...(D.late ? [['#234ad1', 'Midnight to 5 AM']] : [])]) },
  () => {
    if (D.prs.length < 10 || D.repos < 2) return false
    const L = Y.race()
    return { id: 'race', bg: '#7a1fd1', ink: '#ffffff', rot: [.16, .3], sec: 15, L, html: h1('The race for your top repo'),
      late: [10.2, h1(`<span class="${L.winner.length < 12 ? 'w' : ''}">${esc(named(L.winner).replace(/^a /, 'A '))}</span> takes it`) + `<p>${many(L.wins, 'PR')}, out of ${fmt(D.prs.length)} across ${fmt(D.repos)} repos.</p>`] }
  },
  () => {
    const L = Y.langs(), n = L.names.length
    return D.prs.length >= 5 && n > 0 && { id: 'langs', bg: '#f3efe6', ink: '#1d1a16', rot: [.3, -.4], sec: 10, L,
      html: h1(n > 1 ? `Your PRs spanned ${n} languages` : `${esc(L.names[0])}, all year`)
        + `<p>${n > 1 ? `${esc(L.names[0])} led, with` : 'You opened'} ${many(L.tally[L.names[0]], 'PR')}, going by each repo's main language.</p>` + key(L.key) }
  },
  () => D.merged >= 5 && { id: 'merges', bg: '#f03a1f', ink: '#ffffff', rot: [.26, .4], sec: 10, L: Y.merges(), drop: 34,
    html: h1(D.median < 60 ? 'Blink and it merged' : D.median < 1440 ? 'Merged the same day' : 'Good PRs take time')
      + `<p>You merged ${fmt(D.merged)} PRs. Half of them took ${Y.span(D.median)} or less${D.fast ? `, and ${fmt(D.fast)} took less than five minutes` : ''}.</p>` },
  () => D.added > 0 && { id: 'lines', bg: '#073b3a', ink: '#eafff6', rot: [.4, -.6], sec: 10, L: Y.lines(), drop: 26,
    html: num(D.added) + `<p>${D.added === 1 ? 'line' : 'lines'} added in merged PRs.${D.merged > 1 ? ` One PR in ${esc(named(short(big.r)))} was ${Math.max(1, Math.round(big.added / D.added * 100))}% of that.` : ''}</p>`
      + key([['#4be07a', 'Added'], ['#ffe14d', big.n ? `${short(big.r)} #${big.n}` : 'That PR'], ['#ff6b57', 'Deleted']]) },
  () => D.people.length > 0 && { id: 'people', bg: '#c5b5ff', ink: '#1f0b4d', rot: [-.35, .2], sec: 10, L: Y.people(),
    html: h1(`You reviewed ${many(D.people.length, 'person', 'people')}`)
      + (D.people.length > 1 ? `<p>${many(D.reviews, 'PR')} of theirs passed your desk.${top[1] > D.people[1][1] ? ` ${esc(top[0])} sent the most, with ${top[1]}.` : ''}</p>` : `<p>${many(top[1], 'PR')} from ${esc(top[0])} passed your desk.</p>`) },
  () => ({ id: 'type', bg: '#ffe14d', ink: '#2a1a00', rot: [.1, -.45], sec: 9, L: Y.type(),
    html: h1(`You are ${Y.TYPE.name}`) + `<p>${Y.TYPE.why}</p>` }),
  () => ({ id: 'summary', bg: '#0c1a12', ink: '#eafff0', rot: [.42, -.62], sec: 0, L: Y.skyline(true),
    html: title(D.year) + `<dl>${stats().map(([v, k]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><div class="acts"><button id="save">Save image</button><button id="again">Replay</button></div>` }),
].map(make => make()).filter(Boolean)
document.body.dataset.slides = SLIDES.map(s => s.id).join()

function stats() {
  const one = (n, word, plural = word + 's') => [fmt(n), n === 1 ? word : plural]
  return [one(D.total, 'contribution'), one(D.merged, 'PR merged', 'PRs merged'), one(D.commits, 'commit'), one(D.repos, 'repo'),
    one(D.reviews, 'review'), [many(D.streak[0], 'day'), 'longest streak']].filter(([v]) => v !== '0')
}

const canvas = $('c')
const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setClearColor(0, 0)
const scene = new Scene(), FOV = 16, camera = new PerspectiveCamera(FOV, 1, 1, 4000)
const geo = new BoxGeometry(1, 1, 1)
// Shade per face, so the palette stays exact under any rotation.
const shade = [.55, .55, 1, .3, .78, .3]
geo.setAttribute('color', new BufferAttribute(new Float32Array(shade.flatMap(v => Array(12).fill(v))), 3))
const mesh = new InstancedMesh(geo, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }), N)
mesh.frustumCulled = false
mesh.setColorAt(0, new Color(1, 1, 1))
scene.add(mesh)

const cur = { p: new Float32Array(N * 3), s: new Float32Array(N * 3), c: new Float32Array(N * 3).fill(1), r: new Float32Array(N) }
const from = { p: new Float32Array(N * 3), s: new Float32Array(N * 3), c: new Float32Array(N * 3).fill(1), r: new Float32Array(N) }
const rnd = Float32Array.from({ length: N * 3 }, () => Math.random() * 2 - 1)
for (let i = 0; i < N * 3; i++) cur.p[i] = rnd[i] * 60

let at = -1, t = 0, clockT = 0, paused = false, held = false, swapped = false
let yaw = 0, pitch = 0, dragX = 0, dragY = 0
const view = { x: 0, y: 0, z: 0, dist: 300, cx: 0, cy: 0, set: false }
const V = new Vector3(), Q = new Quaternion(), E = new Euler(), M = new Matrix4()
const ease = x => 1 - (1 - x) ** 4

for (const s of SLIDES) {
  const b = document.createElement('button')
  b.setAttribute('aria-label', `Slide ${SLIDES.indexOf(s) + 1}`)
  b.innerHTML = '<i><b></b></i>'
  b.onclick = e => { e.stopPropagation(); go(SLIDES.indexOf(s)) }
  $('bars').append(b)
}
const fills = [...document.querySelectorAll('#bars b')]

function go(i) {
  i = Math.max(0, Math.min(SLIDES.length - 1, i))
  if (i === at) { t = 0; return }
  at = i; t = 0; swapped = false; dragX = dragY = 0
  const s = SLIDES[i]
  for (const k of ['p', 's', 'c', 'r']) from[k].set(cur[k])
  for (let j = 0; j < s.L.n; j++) if (from.s[j * 3] < .01) {
    // New cubes fall in from above their own spot.
    from.p[j * 3] = s.L.p[j * 3]; from.p[j * 3 + 1] = s.L.p[j * 3 + 1] + (s.drop || 14); from.p[j * 3 + 2] = s.L.p[j * 3 + 2]
  }
  document.documentElement.style.setProperty('--bg', s.bg)
  document.documentElement.style.setProperty('--ink', s.ink)
  say(s.html)
  $('labels').innerHTML = ''
  $('labels').style.opacity = 0
  for (const l of s.L.labels) { l.el = document.createElement('span'); l.el.className = l.cls; l.el.innerHTML = l.text; l.was = l.text; $('labels').append(l.el) }
  $('tip').style.opacity = 0
  history.replaceState(null, '', '#' + s.id)
}

function say(html) {
  $('text').innerHTML = html
  if ($('save')) $('save').onclick = saveImage
  if ($('again')) $('again').onclick = () => go(0)
}

// Frame the slide's cubes inside a rectangle of the screen, whatever the window is.
function frame(s, yawNow, pitchNow, box) {
  E.set(pitchNow, yawNow, 0, 'XYZ'); Q.setFromEuler(E)
  const L = s.L, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  const eat = (x, y, z) => { V.set(x, y, z).applyQuaternion(Q); [V.x, V.y, V.z].forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v) }) }
  if (L.bounds) L.bounds.forEach(b => eat(...b)); else for (let i = 0; i < L.n; i++) eat(L.p[i * 3], L.p[i * 3 + 1], L.p[i * 3 + 2])
  L.extra?.forEach(b => eat(...b))
  const tan = Math.tan(FOV * Math.PI / 360), w = hi[0] - lo[0] + 2, h = hi[1] - lo[1] + 2
  const H = box.H, dist = Math.max(h / (box.h / H), w / (box.w / H)) / (2 * tan) + (hi[2] - lo[2]) / 2
  return { x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: (lo[2] + hi[2]) / 2, dist, cx: box.x + box.w / 2, cy: box.y + box.h / 2 }
}

function region() {
  const W = innerWidth, H = innerHeight
  if (W > H) return { W, H, x: W * .47, y: H * .13, w: W * .48, h: H * .76 }
  const top = Math.min(H * .62, $('text').offsetTop + $('text').offsetHeight + 40)
  return { W, H, x: W * .07, y: top, w: W * .86, h: H - top - 44 }
}

function place(v, W, H) {
  camera.aspect = W / H
  camera.position.set(0, 0, v.dist)
  camera.setViewOffset(W, H, W / 2 - v.cx, H / 2 - v.cy, W, H)
  camera.updateMatrixWorld()
  mesh.position.set(-v.x, -v.y, -v.z)
  mesh.updateMatrixWorld()
}

function writeCubes(L, time) {
  const span = calm ? .001 : 1.25, m = mesh.instanceMatrix.array, col = mesh.instanceColor.array
  for (let i = 0; i < N; i++) {
    const on = i < L.n, a = i * 3, d = calm ? 0 : on ? L.delay[i] : (i % 50) * .008
    const k = ease(Math.min(1, Math.max(0, (time - d) / span))), arc = Math.sin(Math.PI * k) * 5
    for (let q = 0; q < 3; q++) {
      const to = on ? L.p[a + q] : from.p[a + q] + rnd[a + q] * 45
      cur.p[a + q] = from.p[a + q] + (to - from.p[a + q]) * k + rnd[a + q] * arc
      cur.s[a + q] = from.s[a + q] + ((on ? L.s[a + q] : 0) - from.s[a + q]) * k
      cur.c[a + q] = from.c[a + q] + ((on ? L.c[a + q] : from.c[a + q]) - from.c[a + q]) * k
    }
    cur.r[i] = from.r[i] + ((on ? L.r[i] : 0) - from.r[i]) * k
    const spin = cur.r[i] + arc * rnd[a] * .35, cs = Math.cos(spin), sn = Math.sin(spin), o = i * 16
    m[o] = cs * cur.s[a]; m[o + 1] = sn * cur.s[a]; m[o + 2] = m[o + 3] = 0
    m[o + 4] = -sn * cur.s[a + 1]; m[o + 5] = cs * cur.s[a + 1]; m[o + 6] = m[o + 7] = 0
    m[o + 8] = m[o + 9] = 0; m[o + 10] = cur.s[a + 2]; m[o + 11] = 0
    m[o + 12] = cur.p[a]; m[o + 13] = cur.p[a + 1]; m[o + 14] = cur.p[a + 2]; m[o + 15] = 1
    col[a] = cur.c[a]; col[a + 1] = cur.c[a + 1]; col[a + 2] = cur.c[a + 2]
  }
  mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
  mesh.boundingSphere = null
}

let last = performance.now(), size = ''
function tick(now) {
  requestAnimationFrame(tick)
  step(Math.min(.05, (now - last) / 1000)); last = now
}

function step(dt) {
  const s = SLIDES[at], W = innerWidth, H = innerHeight, stop = paused || held
  if (size !== W + 'x' + H) { size = W + 'x' + H; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W, H, false); view.set = false }
  clockT += dt
  if (!stop) t += dt
  if (s.sec && t > s.sec) return go(at + 1)
  fills.forEach((b, i) => b.style.transform = `scaleX(${i < at ? 1 : i > at ? 0 : s.sec ? t / s.sec : 1})`)
  if (s.late && !swapped && t > s.late[0]) { swapped = true; say(s.late[1]) }
  s.L.update?.(calm ? 99 : t, dt)
  const n = $('text').querySelector('[data-n]')
  if (n) n.textContent = fmt(n.dataset.n * (calm ? 1 : ease(Math.min(1, t / 1.8))))

  const sway = calm ? 0 : s.spin ? clockT * s.spin : Math.sin(clockT * .35) * .07
  const goal = frame(s, s.rot[1], s.rot[0], region()), k = view.set ? 1 - Math.exp(-dt * 4) : 1
  for (const q in goal) view[q] += (goal[q] - view[q]) * k
  view.set = true
  const ty = s.rot[1] + sway + dragX, tp = s.rot[0] + dragY
  yaw += (ty - yaw) * (calm ? 1 : 1 - Math.exp(-dt * 5)); pitch += (tp - pitch) * (calm ? 1 : 1 - Math.exp(-dt * 5))
  mesh.rotation.set(pitch, yaw, 0)
  writeCubes(s.L, t)
  place(view, W, H)
  // Turn about the middle of the cubes, so a drag never swings them off screen.
  E.set(s.rot[0], s.rot[1], 0); Q.setFromEuler(E).invert()
  V.set(view.x, view.y, view.z).applyQuaternion(Q).applyEuler(mesh.rotation)
  mesh.position.copy(V).negate(); mesh.updateMatrixWorld()
  $('labels').style.opacity = t > (s.L.update ? .9 : 1.5) || calm ? 1 : 0
  for (const l of s.L.labels) {
    if (l.was !== l.text) l.el.innerHTML = l.was = l.text
    V.set(...l.p).applyMatrix4(mesh.matrixWorld).project(camera)
    l.el.style.transform = `translate(${((V.x + 1) / 2 * W).toFixed(1)}px,${((1 - V.y) / 2 * H).toFixed(1)}px) translate(${-l.align * 100}%,-50%)`
  }
  renderer.render(scene, camera)
}

async function saveImage() {
  const W = 1080, H = 1920, s = SLIDES.at(-1), c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = W; c.height = H
  g.fillStyle = s.bg; g.fillRect(0, 0, W, H)
  renderer.setPixelRatio(1); renderer.setSize(W, H, false)
  mesh.rotation.set(s.rot[0], s.rot[1], 0)
  writeCubes(s.L, 99)
  place(frame(s, s.rot[1], s.rot[0], { W, H, x: 70, y: 330, w: 940, h: 780 }), W, H)
  renderer.render(scene, camera)
  g.drawImage(canvas, 0, 0)
  size = ''
  const font = (w, px) => { g.font = `${w} ${px}px Archivo` }
  g.fillStyle = s.ink; g.textBaseline = 'alphabetic'
  let px = 104; do font(900, px--); while (g.measureText(D.name).width > 940)
  g.fillText(D.name, 70, 180)
  g.fillStyle = '#39d353'; font(900, 104); g.fillText(String(D.year), 70, 290)
  stats().forEach(([v, k], i) => {
    const x = 70 + (i % 2) * 490, y = 1290 + Math.floor(i / 2) * 190
    g.fillStyle = s.ink; font(900, 96); g.fillText(v, x, y)
    font(600, 34); g.fillText(k, x, y + 48)
  })
  g.fillStyle = '#39d353'; font(700, 34); g.fillText(`${D.name.split(' ')[0]} is ${Y.TYPE.name}`, 70, 1850)
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = `github-wrapped-${D.year}.png`; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

function setPaused(v) { paused = v; $('pause').innerHTML = v ? ICON.play : ICON.pause; $('pause').setAttribute('aria-label', v ? 'Play' : 'Pause') }
$('pause').onclick = () => setPaused(!paused)

let down = null
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, dx: dragX, dy: dragY, when: performance.now(), moved: false }; held = true; canvas.setPointerCapture(e.pointerId) })
canvas.addEventListener('pointermove', e => {
  if (down) {
    const x = e.clientX - down.x, y = e.clientY - down.y
    if (Math.hypot(x, y) > 8) { down.moved = true; canvas.classList.add('drag') }
    if (down.moved) { dragX = down.dx + x * .008; dragY = Math.max(-.9, Math.min(.9, down.dy + y * .005)) }
  } else if (e.pointerType === 'mouse') hover(e)
})
function release(e) {
  if (!down) return
  const tap = !down.moved && performance.now() - down.when < 350 && e.type === 'pointerup'
  down = null; held = false; canvas.classList.remove('drag')
  if (tap) go(at + (e.clientX < innerWidth * .3 ? -1 : 1))
}
canvas.addEventListener('pointerup', release)
canvas.addEventListener('pointercancel', release)
canvas.addEventListener('pointerleave', () => $('tip').style.opacity = 0)

const ray = new Raycaster(), mouse = new Vector2()
function hover(e) {
  const tips = SLIDES[at].L.tips, tip = $('tip')
  if (!tips.length) return
  mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2)
  ray.setFromCamera(mouse, camera)
  const hit = ray.intersectObject(mesh).find(h => cur.s[h.instanceId * 3] > .1), text = hit && tips[hit.instanceId]
  tip.style.opacity = text ? 1 : 0
  if (!text) return
  const cut = text.indexOf('</b>')
  tip.innerHTML = `<b>${esc(text.slice(3, cut))}</b>${esc(text.slice(cut + 4))}`
  tip.style.transform = `translate(${Math.min(innerWidth - tip.offsetWidth - 12, e.clientX + 16)}px,${Math.min(innerHeight - tip.offsetHeight - 12, e.clientY + 16)}px)`
}

addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') go(at + 1)
  else if (e.key === 'ArrowLeft') go(at - 1)
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPaused(!paused) }
})

setPaused(false)
go(Math.max(0, SLIDES.findIndex(s => '#' + s.id === location.hash)))
requestAnimationFrame(tick)
