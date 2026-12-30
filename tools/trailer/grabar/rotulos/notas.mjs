// Las notas del cuaderno de Fausto (lineas.mjs), como si las escribiera: un PNG por letra, en OBRA/rotulos/notas/<nota>/. Necesita la copia de rodaje.
//   node tools/trailer/grabar/rotulos/notas.mjs [notas…] [--fin]      (--fin: solo la nota acabada, para verla)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carpeta } from '../../rutas.mjs';
import { empaqueta } from '../empaqueta.mjs';
import { launch, open } from '../navegador.mjs';
import { servidor } from '../taberna.mjs';
import { NOTAS } from './lineas.mjs';
const dir = carpeta('rotulos', 'notas');
const nota = await empaqueta(fileURLToPath(new URL('./nota.tsx', import.meta.url)), { web: true });
const { s, port } = await servidor();
const b = await launch();
const E = 1.9,
  page = await open(b, { w: 1000, h: 900, dpr: E, lang: 'en', hash: '', port });
await page.waitForSelector('.title-menu');
await page.addScriptTag({ path: nota });
await page.evaluate(() => {
  document.documentElement.removeAttribute('data-estilo');
  document.body.removeAttribute('data-estilo');
  for (const x of [...document.body.children])
    if (!/SCRIPT|STYLE/.test(x.tagName)) x.style.display = 'none';
  const d = document.createElement('div');
  d.id = 'aqui';
  document.body.appendChild(d);
});
await page.addStyleTag({
  content: `html,body{background:transparent!important} body::before,body::after{display:none!important} .notebook.nota-t{position:absolute;left:40px;top:40px;bottom:auto;transform:none;animation:none;padding:14px 22px 12px 32px;column-gap:16px;align-items:center;--renglon:30px} .nota-p{font-size:27px!important;line-height:30px!important;margin:0!important;align-self:start;padding-top:var(--baja,24px);letter-spacing:.005em;text-wrap:nowrap} .nota-p i{font-style:inherit} .nota-p i.no{visibility:hidden}`,
});
const FIN = process.argv.includes('--fin'),
  solo = process.argv.slice(2).filter((x) => x !== '--fin');
for (const [id, o] of Object.entries(NOTAS)) {
  if (solo.length && !solo.includes(id)) continue;
  await page.evaluate(
    (o) => {
      const d = document.getElementById('aqui');
      d.innerHTML = '';
      const e = document.createElement('div');
      d.appendChild(e);
      window.__nota(e, o);
    },
    { ancho: 430, cara: 'serio', ...o },
  );
  await page.waitForTimeout(80);
  await page.evaluate(() => {
    const p = document.querySelector('.nota-p'),
      n = Math.round((p.getBoundingClientRect().height - 24) / 30);
    p.style.setProperty('--baja', n < 2 ? '54px' : '24px');
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  const n = [...o.texto].length,
    clip = await page.evaluate(() => {
      const q = document.querySelector('.nota-t').getBoundingClientRect();
      return { x: q.x - 12, y: q.y - 12, width: q.width + 24, height: q.height + 26 };
    });
  rmSync(join(dir, id), { recursive: true, force: true });
  mkdirSync(join(dir, id), { recursive: true });
  for (let k = 0; k <= n; k++) {
    if (FIN && k < n) continue;
    await page.evaluate(
      (k) =>
        document.querySelectorAll('.nota-p i').forEach((x, i) => x.classList.toggle('no', i >= k)),
      k,
    );
    await page.screenshot({
      path: join(dir, id, String(k).padStart(2, '0') + '.png'),
      clip,
      omitBackground: true,
    });
  }
  writeFileSync(
    join(dir, id, 'n.json'),
    JSON.stringify({ n, texto: o.texto, w: clip.width * E, h: clip.height * E }),
  );
  console.log(id, n, Math.round(clip.width * E), Math.round(clip.height * E));
}
await b.close();
s.close();
process.exit(0);
