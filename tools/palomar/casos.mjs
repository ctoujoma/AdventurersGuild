/**
 * Casos difíciles para la torre: tabernas inventadas (alturas por hueco). Con
 * `PARTIDA=<json> NOMBRE=<n> ESC=<escalera> [NIVEL=<n>] [CORTE=1] [DX=<n>] [DY=<n>] [REDONDO=1]`, una guardada (no se suben).
 * `DX` y `DY` corren la vista; `REDONDO` deja asomar el borde redondo de los pisos.
 * `node tools/palomar/casos.mjs <carpeta> [casos]`, con `npx vite --port 4174` en marcha.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const [out, solo] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const PARTIDA = process.env.PARTIDA ? readFileSync(process.env.PARTIDA, 'utf8') : '';

/** `altos`: plantas de cada hueco. `esc`: escaleras. `sigue`: la que lleva a la torre. */
const CASOS = {
  pozo: { altos: [6, 6, 2, 2, 6, 6, 6], nivel: 1, esc: [1, 5], sigue: 5 },
  medias: { altos: [2, 2, 2, 5, 5, 5, 5], nivel: 3, esc: [2, 5], sigue: 5 },
  aguja: { altos: [1, 1, 7, 7, 2, 2, 2], nivel: 2, esc: [3], sigue: 3 },
  vigia: { altos: [3, 3, 3, 3, 3, 3, 3], nivel: 3, esc: [4], vigia: 2, sigue: 4 },
  antes: { altos: [3, 3, 3, 3, 3, 3, 3], nivel: 3, esc: [2], sigue: 2 },
  despues: { altos: [3, 3, 5, 5, 5, 3, 3], nivel: 3, esc: [2], sigue: 2 },
  gente: { altos: [3, 3, 3, 3, 3, 3, 3], nivel: 3, esc: [3], sigue: 3, corte: true },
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
  PARTIDA
    ? {
        [process.env.NOMBRE ?? 'partida']: {
          nivel: +(process.env.NIVEL ?? 3),
          sigue: +process.env.ESC,
          corte: !!process.env.CORTE,
          dx: +(process.env.DX ?? 0),
          dy: +(process.env.DY ?? 0),
        },
      }
    : CASOS,
).filter(([n]) => !solo || solo.split(',').includes(n));
for (const [n, c] of lista) {
  c.recto ??= !process.env.REDONDO;
  const r = await p.evaluate(
    async ([c, raw]) => {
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
            pon(!f && !i ? 'recibidor' : f || i !== 2 ? TIPOS[(f * 4 + i) % 9] : 'salon', i, f, w);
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
      const S = L.stairs.find((o) => o.at === c.sigue);
      const x = S.x + 20;
      const cumbre = (u) => u.base - u.h;
      const suyo = Math.min(...F.filter((u) => u.x1 > x - 84 && u.x0 < x + 84).map(cumbre));
      // Media sala por encima del tejado de su escalera, y nunca muy por debajo del más alto.
      const y = Math.min(suyo, Math.min(...F.map(cumbre)) + 80) - window.__levanta;
      const q = {
        sitio: 'asoma',
        nivel: c.nivel,
        col: 0,
        x,
        y,
        lejos: !c.corte,
        // Hasta el suelo: en una escalera del borde se le ve un lado entero.
        fuste: 300 - y,
        recto: c.recto,
      };
      if (c.corte) {
        const tramos = s.building.stairs.filter((o) => o.at === c.sigue).map((o) => o.floor);
        q.gente = { at: c.sigue, floor: Math.max(...tramos) + 1 };
      }
      window.__palomar = q;
      sc.key = '';
      g.set(structuredClone(s));
      await espera(900);
      const mitad = (L.b.cols * 126 + 40 * L.stairs.filter((o) => o.at <= 7).length + 16) / 2;
      const alto = 8 + 108 + 16 + (Math.max(1, c.nivel) - 1) * 106 + 160;
      const techo = Math.min(y - alto, -400);
      // (Dos veces: la partida recién abierta recoloca la vista por su cuenta.)
      for (const ms of [raw ? 3500 : 900, 900]) {
        Object.assign(sc.camera.world, { y0: -1600, x0: -900, x1: 9000 });
        sc.minZoom = () => 1;
        sc.resize(sc.cssW, sc.cssH, 1);
        sc.camera.centerOn(
          (c.corte ? x : mitad) + (c.dx ?? 0),
          (techo + 330) / 2 + (c.dy ?? 0),
          false,
        );
        sc.weatherMode = 'clear';
        sc.outside = !c.corte;
        await espera(ms);
      }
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
        mitad: c.corte ? x : mitad,
        px: sc.camera.px,
        py: sc.camera.py,
        salas: sc.layout.b.rooms.length,
      };
    },
    [c, PARTIDA],
  );
  const { url, ...d } = r;
  writeFileSync(`${out}/${n}.png`, Buffer.from(url.split(',')[1], 'base64'));
  writeFileSync(`${out}/${n}.json`, JSON.stringify(d));
  console.log(n, JSON.stringify(d));
}
await b.close();
