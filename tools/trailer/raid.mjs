import { open, fullscreenScene, cheat } from './lib.mjs';
import fs from 'node:fs';
const N = +(process.argv[2] || 600);
const { browser, page } = await open({ w: 960, h: 540 });
await page
  .getByText('Ya sé jugar')
  .first()
  .click()
  .catch(() => {});
await page.waitForTimeout(600);
await cheat(page, ['+500 monedas', '+500 monedas', '+50 reputación', 'Mejoras al máximo']);
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const g = window.__game;
  g.dispatch({ type: 'tutorial', op: 'saltar' });
});
await page.waitForTimeout(400);
await page.evaluate(() => {
  const g = window.__game;
  const s = g.get();
  const CLS = ['guerrero', 'picaro', 'mago', 'clerigo', 'explorador', 'guerrero', 'mago', 'picaro'];
  const base = s.heroes[0];
  const heroes = CLS.map((cls, i) => ({
    ...base,
    ...(s.heroes[i] ?? {}),
    id: `prueba${i}`,
    seed: `prueba-${i}`,
    name: `H${i}`,
    cls,
    lvl: 3,
    status: 'ok',
    days: 0,
    job: undefined,
    guard: false,
  }));
  g.set({
    ...s,
    heroes,
    tips: ['*'],
    raid: { day: s.day, band: 'Los Cuervos', strength: 14, warned: true },
    truce: 0,
  });
});
await page.waitForTimeout(800);
for (let i = 0; i < 6 && (await page.locator('.dawn').count()); i++) {
  const b = page.locator('.dawn button');
  const n = await b.count();
  if (n)
    await b
      .nth(n - 1)
      .click({ force: true })
      .catch(() => {});
  await page.waitForTimeout(600);
}
console.log(await page.locator('button.endday').allInnerTexts());

for (const name of ['Anochecer', 'Cerrar']) {
  const b = page.locator(`button.endday:has-text("${name}")`);
  if (await b.count()) {
    await b
      .first()
      .click({ force: true })
      .catch(() => {});
    console.log('click', name);
    await page.waitForTimeout(800);
  }
}
await fullscreenScene(page);
await page.evaluate(() => {
  for (const el of document.querySelectorAll('body *'))
    if (el.children.length === 0 && /Arrastra para mirar/.test(el.textContent ?? ''))
      (el.closest('[class]') ?? el).style.visibility = 'hidden';
});
const t = await page.evaluate(() => Date.now());
await page.clock.pauseAt(t + 300);
await page.evaluate(() => {
  const s = window.__scene;
  const L = s.layout;
  s.resize(s.cssW, s.cssH, s.minZoom(s.cssW, s.cssH));
  s.camera.centerOn((L.left + L.right) / 2, 200, false);
});
const dir = 'rec/raid2';
fs.mkdirSync(dir, { recursive: true });
for (let i = 0; i < N; i++) {
  await page.clock.runFor(1000 / 30);
  await page.screenshot({ timeout: 300000, path: `${dir}/${String(i).padStart(4, '0')}.png` });
  if (i % 60 == 0)
    console.log(
      i,
      await page.evaluate(() =>
        JSON.stringify({ raid: !!window.__scene.raid, t: window.__scene.raid?.t }),
      ),
    );
}
await browser.close();
