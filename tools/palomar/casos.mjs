/**
 * Casos difíciles para la torre: tabernas inventadas (alturas por hueco) y las dos maneras de
 * levantarla. Con `PARTIDA=<json> NOMBRE=<n> EN=<hueco>`, una guardada (no se suben).
 * `node tools/palomar/casos.mjs <carpeta> [casos]`, con `npx vite --port 4174` en marcha.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, solo] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const PARTIDA = process.env.PARTIDA ? readFileSync(process.env.PARTIDA, 'utf8') : '';

/** `altos`: plantas de cada hueco. `en`: el hueco a cuya izquierda cae el eje. `esc`: escaleras. */
const CASOS = {
  pozo: { altos: [6, 6, 2, 2, 6, 6, 6], en: 3, nivel: 1, esc: [1, 5] },
  medias: { altos: [2, 2, 2, 5, 5, 5, 5], en: 3, nivel: 3, esc: [2, 5] },
  aguja: { altos: [1, 1, 7, 7, 2, 2, 2], en: 5, nivel: 2, esc: [3] },
  vigia: { altos: [3, 3, 3, 3, 3, 3, 3], en: 2, nivel: 3, esc: [4], vigia: 3 },
  antes: { altos: [3, 3, 3, 3, 3, 3, 3], en: 3, nivel: 3, esc: [2] },
  despues: { altos: [3, 3, 5, 5, 5, 3, 3], en: 3, nivel: 3, esc: [2] },
  subida: { altos: [3, 3, 3, 3, 3, 3, 3], en: 3, nivel: 3, esc: [3], gente: true, cy: 40 },
  gente: { altos: [3, 3, 3, 3, 3, 3, 3], en: 3, nivel: 3, esc: [3], gente: true },
};
const b = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const p = await b.newPage({ locale: 'es-ES', viewport: { width: 1400, height: 1560 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() =>
  localStorage.setItem(
    'jarro:ajustes',
    JSON.stringify({ music: 0, sfx: 0, ambient: 0, speed: 1, pace: 1, tester: true, beta: true }),
  ),
);
await p.goto('http://localhost:4174/tools/palomar/juego.html#debug');
await p.waitForFunction(() => window.__game && window.__scene?.layout, null, { timeout: 60000 });
await p.waitForTimeout(1500);
const lista = Object.entries(
  PARTIDA ? { [process.env.NOMBRE ?? 'partida']: { nivel: 3, en: +(process.env.EN ?? 3) } } : CASOS,
).filter(([n]) => !solo || solo.split(',').includes(n));
for (const [n, c] of lista)
  for (const regla of c.gente ? ['encima'] : ['delante', 'encima']) {
    const r = await p.evaluate(
      async ([c, regla, raw]) => {
        const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
        const g = window.__game;
        const sc = window.__scene;
        const s = raw ? window.__parseSave(raw) : structuredClone(g.get());
        Object.assign(s, { tips: ['*'], event: null, mode: 'libre', gold: 9999, rep: 400 });
        delete s.tutorial;
        if (!raw) {
          const TIPOS = [
            'cocina',
            'dormitorio',
            'biblioteca',
            'enfermeria',
            'mapas',
            'veteranos',
            'alquimia',
            'sastreria',
            'capilla',
          ];
          const rooms = [];
          let k = 0;
          const pon = (type, col, floor, w) =>
            rooms.push({ id: `c${k++}`, type, col, floor, w, h: 1, level: 3, spent: 0 });
          for (let f = 0; f < 7; f++)
            for (let i = 0; i < 7;) {
              if (c.altos[i] <= f) {
                i++;
                continue;
              }
              let w = 1;
              while (w < 2 && c.altos[i + w] > f && !c.esc.includes(i + w)) w++;
              pon(
                !f && !i ? 'recibidor' : f || i !== 2 ? TIPOS[(f * 4 + i) % 9] : 'salon',
                i,
                f,
                w,
              );
              i += w;
            }
          if (c.vigia !== undefined) pon('torre', c.vigia, c.altos[c.vigia], 1);
          const stairs = c.esc.flatMap((at) =>
            Array.from({ length: Math.max(c.altos[at - 1], c.altos[at]) - 1 }, (_, floor) => ({
              at,
              floor,
            })),
          );
          s.building = {
            cols: 7,
            stairs,
            dug: [],
            rooms,
            yard: { establo: 0, patio: 0, empal: 0 },
          };
        }
        window.__palomar = { sitio: '', nivel: 0, col: 0 };
        sc.key = '';
        g.set(structuredClone(s));
        for (let i = 0; i < 14; i++) {
          await espera(120);
          [...document.querySelectorAll('button')]
            .find((x) =>
              /^(Saltar|Abrir la taberna)$/.test(
                x.getAttribute('aria-label') ?? x.textContent.trim(),
              ),
            )
            ?.click();
        }
        const L = sc.layout;
        const F = window.__roofRuns(L).filter((u) => u.x0 < 7 * 126 + 200);
        const esc = L.stairs.map((o) => o.at);
        const x =
          8 + c.en * 126 + 40 * esc.filter((a) => a < c.en).length + (esc.includes(c.en) ? 20 : 0);
        const cumbre = (u) => u.base - u.h;
        const suyos = F.filter((u) => u.x1 > x - 84 && u.x0 < x + 84);
        const y = Math.min(...(regla === 'encima' ? F : suyos).map(cumbre)) - 34;
        const hondo = Math.max(...suyos.map((u) => u.base));
        const q = {
          sitio: 'asoma',
          nivel: c.nivel,
          col: 0,
          x,
          y,
          lejos: !c.gente,
          fuste: Math.max(120, hondo - y + 70),
        };
        if (c.gente) q.gente = { at: c.esc[0], floor: c.altos[c.esc[0]] - 1 };
        window.__palomar = q;
        sc.key = '';
        g.set(structuredClone(s));
        await espera(900);
        Object.assign(sc.camera.world, { y0: -1600, x0: -900, x1: 9000 });
        sc.minZoom = () => 1;
        sc.resize(sc.cssW, sc.cssH, 1);
        const mitad = (L.b.cols * 126 + 40 * L.stairs.filter((o) => o.at <= 7).length + 16) / 2;
        const alto = 8 + 108 + 16 + (Math.max(1, c.nivel) - 1) * 106 + 160;
        const techo = Math.min(y - alto, -400);
        sc.camera.centerOn(
          c.gente ? x : mitad,
          (c.cy ?? c.gente) ? (c.cy ?? y - 40) : (techo + 330) / 2,
          false,
        );
        sc.weatherMode = 'clear';
        sc.outside = !c.gente;
        await espera(1700);
        const url = await new Promise((ok) =>
          requestAnimationFrame(() => {
            sc.render?.();
            ok(document.querySelector('.scene-canvas').toDataURL('image/png'));
          }),
        );
        return {
          url,
          x,
          y,
          techo,
          mitad,
          px: sc.camera.px,
          py: sc.camera.py,
          salas: sc.layout.b.rooms.length,
        };
      },
      [c, regla, PARTIDA],
    );
    const { url, ...d } = r;
    writeFileSync(`${out}/${n}-${regla}.png`, Buffer.from(url.split(',')[1], 'base64'));
    writeFileSync(`${out}/${n}-${regla}.json`, JSON.stringify(d));
    console.log(n, regla, JSON.stringify(d));
  }
await b.close();
