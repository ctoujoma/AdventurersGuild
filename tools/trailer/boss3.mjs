import { open, freeze } from './lib.mjs';
import fs from 'node:fs';
const kinds = process.argv[2].split(',');
const N = +(process.argv[3] || 450);
const haste = !!process.env.PRISA;
const { browser, page } = await open({ w: 1920, h: 1080 });
await page
  .getByText('Ya sé jugar')
  .first()
  .click()
  .catch(() => {});
await page.waitForTimeout(600);
const NAMES = {
  bestia: 'La bestia de Hondogrís',
  ahogado: 'El Rey Ahogado',
  sierpe: 'La sierpe de Sierra Parda',
  jabali: 'El jabalí de ceniza',
  reina: 'La Reina de la Cripta',
  dragona: 'La dragona de la Corona Blanca',
};
for (const k of kinds) {
  await page.getByRole('button', { name: 'Partidas, ajustes y menú principal' }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: NAMES[k] }).first().click();
  await page.waitForTimeout(200);
  await freeze(page);
  const dir = 'rec/boss-' + k + (haste ? '-h' : '');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < N; i++) {
    if (haste)
      await page.evaluate(() => {
        const b = window.__battle;
        const boss = b?.fighters.find((f) => f.art);
        if (boss && !boss.move && boss.cool > 0.6) boss.cool = 0.6;
      });
    await page.clock.runFor(1000 / 30);
    const d = await page.evaluate(() =>
      document.querySelector('canvas.bossfight-stage')?.toDataURL('image/png'),
    );
    if (!d) {
      console.log(k, 'ended at', i);
      break;
    }
    fs.writeFileSync(
      `${dir}/${String(i).padStart(4, '0')}.png`,
      Buffer.from(d.split(',')[1], 'base64'),
    );
  }
  console.log(
    k,
    'done',
    await page.evaluate(() =>
      JSON.stringify({ o: window.__battle?.outcomeAt, d: window.__battle?.duration }),
    ),
  );
  await page.clock.resume?.();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  const sk = page.getByRole('button', { name: 'Saltar' });
  if (await sk.count())
    await sk
      .first()
      .click()
      .catch(() => {});
  await page.waitForTimeout(1500);
  for (let i = 0; i < 3; i++) {
    const c = page.locator(
      'button:has-text("Seguir"), button:has-text("Cerrar"), button:has-text("Vale")',
    );
    if (await c.count())
      await c
        .first()
        .click()
        .catch(() => {});
    await page.waitForTimeout(400);
  }
}
await browser.close();
