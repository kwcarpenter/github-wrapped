// Screenshots every slide at desktop and phone sizes into shots/, and fails on any page error.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const root = new URL('.', import.meta.url).pathname, only = process.argv.slice(2)
const page = process.env.PAGE || root + 'dist/index.html', out = process.env.SHOTS || root + 'shots'
const exe = process.env.CHROME
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: exe, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const errors = [], probe = await b.newPage()
await probe.goto(`file://${page}`)
const ids = (await probe.evaluate(() => document.body.dataset.slides)).split(',').filter(i => !only.length || only.includes(i))
console.log(ids.join(' '))
const jobs = [['desk', 1440, 900], ['phone', 390, 844]].flatMap(([n, w, h]) => ids.map(id => [n, w, h, id]))
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let j; (j = jobs.shift());) {
    const [n, width, height, id] = j, p = await b.newPage({ viewport: { width, height } })
    p.on('pageerror', e => errors.push(`${n} ${id}: ${e.message}`)); p.on('console', m => m.type() === 'error' && errors.push(`${n} ${id}: ${m.text()}`))
    await p.goto(`file://${page}#${id}`)
    await p.waitForTimeout(id === 'race' ? 12500 : 5000)
    await p.screenshot({ path: `${out}/${n}-${id}.png` })
    await p.close()
  }
}))
await b.close()
console.log(errors.length ? errors.join('\n') : 'no page errors'); process.exit(errors.length ? 1 : 0)
