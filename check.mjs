// Drives the controls with real input and checks what visibly changes.
import { chromium } from 'playwright-core'
import { statSync } from 'node:fs'
const root = new URL('.', import.meta.url).pathname, url = `file://${process.env.PAGE || root + 'dist/index.html'}`
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
let bad = 0
const probe = await b.newPage(); await probe.goto(url)
const slides = (await probe.evaluate(() => document.body.dataset.slides)).split(',')
const ok = (name, v, saw = '') => { console.log(v ? 'ok  ' : 'FAIL', name, saw); if (!v) bad++ }
const open = async (hash, o = {}) => { const p = await b.newPage({ viewport: { width: 1440, height: 900 }, ...o }); p.on('pageerror', e => ok('no page error', false, e.message)); await p.goto(url + '#' + hash); await p.waitForTimeout(400); return p }
const id = p => p.evaluate(() => location.hash.slice(1))
const bar = p => p.evaluate(() => [...document.querySelectorAll('#bars b')].map(e => +e.style.transform.slice(7, -1)).reduce((a, v) => a + v, 0))
await Promise.all([
  (async () => {
    const p = await open('total')
    await p.mouse.click(1000, 450); ok('click right goes forward', await id(p) === 'skyline', await id(p))
    await p.mouse.click(100, 800); ok('click left goes back', await id(p) === 'total', await id(p))
    await p.keyboard.press('ArrowRight'); ok('right arrow', await id(p) === 'skyline')
    await p.keyboard.press('ArrowLeft'); ok('left arrow', await id(p) === 'total')
    await p.mouse.move(900, 450); await p.mouse.down(); await p.mouse.move(1100, 480, { steps: 5 }); await p.mouse.up()
    ok('drag turns without changing slide', await id(p) === 'total', await id(p))
    await p.click('#pause'); const a = await bar(p); await p.waitForTimeout(600); ok('pause stops the bar', a === await bar(p))
    await p.click('#pause'); await p.waitForTimeout(600); ok('play resumes it', await bar(p) > a)
    await p.click('#bars button:nth-child(5)'); ok('bar jumps to a slide', await id(p) === slides[4], await id(p))
  })(),
  (async () => { const p = await open('intro'); await p.waitForTimeout(8500); ok('advances on its own', await id(p) === 'total', await id(p)) })(),
  (async () => {
    if (!slides.includes('merges')) return; const p = await open('merges'); await p.waitForTimeout(3500); let text = ''
    for (let x = 720; x < 1380 && !text; x += 20) { await p.mouse.move(x, 520); text = await p.evaluate(() => document.getElementById('tip').style.opacity === '1' ? document.getElementById('tip').textContent : '') }
    ok('hover names a PR', /merged in/.test(text), text)
  })(),
  (async () => {
    const p = await open('summary'); await p.waitForTimeout(3000)
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#save')]); await d.saveAs((process.env.SHOTS || root + 'shots') + '/card.png')
    ok('save image downloads a card', statSync((process.env.SHOTS || root + 'shots') + '/card.png').size > 50000)
    await p.waitForTimeout(400); await p.screenshot({ path: (process.env.SHOTS || root + 'shots') + '/after-save.png' })
    await p.click('#again'); ok('replay restarts', await id(p) === 'intro', await id(p))
  })(),
  (async () => { if (!slides.includes('race')) return; const p = await open('race', { reducedMotion: 'reduce' }); ok('reduced motion shows final race', /\w \d+/.test(await p.textContent('#labels')), (await p.textContent('#labels')).slice(0, 40)) })(),
])
const p = await open('skyline')
const fps = await p.evaluate(() => new Promise(r => { let n = 0, t = performance.now(); const f = () => { n++; performance.now() - t > 2000 ? r(n / 2) : requestAnimationFrame(f) }; f() }))
console.log('frames per second', fps)
await b.close(); process.exit(bad ? 1 : 0)
