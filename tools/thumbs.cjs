// Screenshots of every slide's diagram, for kayak/stability/script/README.md.
//   python3 -m http.server 8770 &   then   node tools/thumbs.cjs http://localhost:8770/ <outdir>
// Needs Playwright; writes <outdir>/<scene id>.png (convert to .jpg afterwards). Slides with no diagram are skipped.
// Four pages work through a quarter of the slides each.
const { chromium } = require('playwright');
(async () => {
  const [base, out] = process.argv.slice(2), b = await chromium.launch(), N = 4;
  const slow = new Set(['rolls', 'unstable', 'over', 'sym', 'longer', 'negative', 'compare', 'chart']);
  await Promise.all(Array.from({ length: N }, async (_, k) => {
    const p = await (await b.newContext({ viewport: { width: 900, height: 620 } })).newPage();
    await p.goto(base + 'kayak/stability/', { waitUntil: 'networkidle' });
    await p.addStyleTag({ content: '.step, header.top, .drawer { visibility: hidden !important; }' });
    const scenes = await p.evaluate(() => [...document.querySelectorAll('.step')].map(s => s.dataset.scene));
    for (let i = Math.floor((k * scenes.length) / N); i < Math.floor(((k + 1) * scenes.length) / N); i++) {
      const sc = scenes[i];
      // Jump the way the slide navigator does, which may skip an animation that has not finished (scrolling may not).
      await p.evaluate(i => { const l = document.querySelector('.drawer-list'); l.inert = false; l.querySelector(`[data-go="${i}"]`).click(); }, i);
      await p.waitForTimeout(sc === 'rightingarm' ? 9000 : slow.has(sc) ? 5700 : 3100);
      const at = await p.evaluate(() => [document.querySelector('.step.on').dataset.scene, document.querySelector('.stage').dataset.view]);
      if (at[0] !== sc) throw new Error(`expected ${sc}, page shows ${at[0]}`);
      if (at[1] !== 'none') await p.screenshot({ path: `${out}/${sc}.png` });
    }
  }));
  await b.close();
})();
