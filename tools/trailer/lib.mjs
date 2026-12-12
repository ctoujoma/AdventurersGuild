import { chromium } from 'playwright';
export async function open({ w = 1280, h = 720, video = null, dpr = 1, save = null } = {}) {
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    args: [
      '--headless=new',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
    headless: false,
  });
  const ctx = await browser.newContext({
    locale: 'es-ES',
    viewport: { width: w, height: h },
    deviceScaleFactor: dpr,
    ...(video ? { recordVideo: { dir: video, size: { width: w, height: h } } } : {}),
  });
  const page = await ctx.newPage();
  await page.clock.install();
  page.on('pageerror', (e) => console.log('ERR', e.message));
  await page.addInitScript(
    (c) =>
      localStorage.setItem(
        'jarro:ajustes',
        JSON.stringify({
          music: 0,
          sfx: 0,
          ambient: 0,
          speed: 1,
          pace: 1,
          tester: true,
          moodLight: true,
          ...(c ? { classicTime: true } : {}),
        }),
      ),
    !!process.env.CLASSIC,
  );
  if (save) {
    const fs = await import('node:fs');
    const data = fs.readFileSync(save, 'utf8');
    await page.addInitScript((d) => {
      if (!sessionStorage.getItem('cargada')) {
        localStorage.setItem('jarro:partida', d);
        sessionStorage.setItem('cargada', '1');
      }
    }, data);
  }
  await page.goto('http://localhost:4173/#debug');
  await page.waitForTimeout(4500);
  await page.mouse.click(w / 2, h / 2);
  await page.waitForTimeout(600);
  for (let i = 0; i < 4; i++) {
    const c = page.locator(
      'button:has-text("Continuar"), button:has-text("Entrar en la taberna"), button:has-text("Seguir"), button:has-text("Entendido"), button:has-text("Vale"), button:has-text("Saltar lecciones")',
    );
    if (await c.count())
      await c
        .first()
        .click()
        .catch(() => {});
    await page.waitForTimeout(500);
  }
  return { browser, ctx, page };
}

export async function freeze(page) {
  const t = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(t + 200);
}
export async function rec(page, dir, n, { clip = null, fps = 30, pre = null } = {}) {
  const fs = await import('node:fs');
  fs.mkdirSync(dir, { recursive: true });
  for (let i = 0; i < n; i++) {
    if (pre) await pre(i);
    await page.clock.runFor(1000 / fps);
    await page.screenshot({
      path: `${dir}/${String(i).padStart(4, '0')}.png`,
      clip: clip ?? undefined,
    });
  }
}
export async function fullscreenScene(page) {
  await page.addStyleTag({
    content: `.scene-canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:99999!important}`,
  });
  await page.evaluate(() => {
    const c = document.querySelector('.scene-canvas');
    let p = c.parentElement;
    p.style.cssText +=
      ';position:fixed!important;inset:0!important;z-index:99999!important;width:100vw!important;height:100vh!important';
    window.__scene.resize(innerWidth, innerHeight);
  });
}
export async function cheat(page, label) {
  await page.getByRole('button', { name: 'Partidas, ajustes y menú principal' }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click();
  await page.waitForTimeout(400);
  for (const l of [].concat(label)) {
    await page.getByRole('button', { name: l }).first().click();
    await page.waitForTimeout(400);
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}
