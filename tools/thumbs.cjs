// Screenshots of every slide's diagram, for kayak/stability/script/README.md.
//   python3 -m http.server 8770 &   then   node tools/thumbs.cjs http://localhost:8770/ <outdir>
// Needs Playwright; writes <outdir>/<scene id>.png (convert to .jpg afterwards). Slides with no diagram are skipped.
const { chromium } = require('playwright');
(async () => {
  const [base, out] = process.argv.slice(2), b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 900, height: 620 } })).newPage();
  await p.goto(base + 'kayak/stability/', { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '.step, header.top { visibility: hidden !important; }' });
  const scenes = await p.evaluate(() => [...document.querySelectorAll('.step')].map(s => s.dataset.scene)), slow = new Set(['rolls', 'unstable', 'over', 'sym', 'compare', 'chart']);
  for (const sc of scenes) {
    await p.waitForTimeout(slow.has(sc) ? 5200 : 2600);
    const view = await p.evaluate(() => document.querySelector('.stage').dataset.view);
    if (view !== 'none') await p.screenshot({ path: `${out}/${sc}.png` });
    await p.evaluate(() => scrollBy(0, innerHeight)); await p.waitForTimeout(500);
  }
  await b.close();
})();
