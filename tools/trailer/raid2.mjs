import { open, fullscreenScene } from './lib.mjs';
import fs from 'node:fs';
const N = +(process.argv[2] || 450);
const { browser, page } = await open({ w: 960, h: 540, save: 'save478.json' });
await page.waitForTimeout(1500);
await page.evaluate(() => {
  const g = window.__game;
  const s = g.get();
  g.set({
    ...s,
    tips: ['*'],
    raid: { day: s.day, band: 'Los Cuervos', strength: 30, warned: true },
    truce: 0,
  });
});
await page.waitForTimeout(1500);
console.log(await page.locator('button.endday').allInnerTexts());
console.log('dawn', await page.locator('.dawn button').allInnerTexts());
for (let i = 0; i < 8 && (await page.locator('.dawn').count()); i++) {
  const b = page.locator('.dawn button');
  const n = await b.count();
  if (n)
    await b
      .nth(n - 1)
      .click({ force: true })
      .catch(() => {});
  else await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
}
console.log('dawn left', await page.locator('.dawn').count());
await page.locator('button.endday').first().click({ force: true });
await page.waitForTimeout(1500);
await page.screenshot({ path: 'cap/r-1.png', timeout: 300000 });
console.log(
  await page.locator('button').evaluateAll((b) => b.map((x) => x.innerText.trim()).filter(Boolean)),
);
for (const name of ['Cerrar', 'Anochecer', 'Pasar la noche', 'Seguir']) {
  const b = page.locator(`button:has-text("${name}")`);
  if (await b.count()) {
    await b
      .first()
      .click()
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
const dir = 'rec/raid';
fs.mkdirSync(dir, { recursive: true });
for (let i = 0; i < N; i++) {
  await page.clock.runFor(1000 / 30);
  await page.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png`, timeout: 300000 });
  if (i % 30 == 0)
    console.log(
      i,
      await page.evaluate(() =>
        JSON.stringify({ raid: !!window.__scene.raid, t: window.__scene.raid?.t }),
      ),
    );
}
await browser.close();
