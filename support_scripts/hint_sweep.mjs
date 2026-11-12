// Loads every library score in headless Chrome (hints on) and counts .hint-label.
// Usage: (npm run dev) node support_scripts/hint_sweep.mjs [url] [title-filter]
import { chromium } from 'playwright-core'
import { readFileSync } from 'fs'
import { homedir } from 'os'

const url = process.argv[2] ?? 'http://localhost:5173/'
const filter = process.argv[3]
const exe = `${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
const lib = JSON.parse(readFileSync(new URL('../public/library.json', import.meta.url)))
const titles = lib.flatMap(g => g.entries.map(e => e.title)).filter(t => !filter || t.includes(filter))

const browser = await chromium.launch({ executablePath: exe })
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
await page.addInitScript(() => localStorage.setItem('tp_settings', JSON.stringify({ hintsMode: 1 })))
const rows = []
for (const title of titles) {
  await page.goto(url)
  let n = -1, err = ''
  try {
    await page.getByRole('button', { name: 'Library', exact: true }).click()
    await page.getByText(title, { exact: true }).first().click()
    await page.waitForSelector('svg', { timeout: 20000 })
    const pick = page.getByText('Select Part')
    if (await pick.isVisible({ timeout: 3000 }).catch(() => false)) {
      await page.getByText(/^(Trombone|Tbn basic|Piano|C bass cleff)$/).last().click()
    }
    await page.waitForTimeout(2500)
    n = await page.locator('.hint-label').count()
  } catch (e) { err = e.message.split('\n')[0] }
  rows.push([n, title, err])
  console.log(String(n).padStart(5), title, err)
}
await browser.close()
