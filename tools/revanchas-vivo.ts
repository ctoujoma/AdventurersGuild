// Los golpes de las revanchas tal como salen en el juego: juega la pelea del Campo de pruebas contra
// cada jefe y saca los fotogramas de alrededor de su golpe (para mirarlos o para un vídeo).
// `node tools/textos/esbuild.mjs tools/revanchas-vivo.ts rv <carpeta> <jefe> [hoja|video] [movil]`.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import { Combat } from '../src/core/combat';
import { grupoPrueba, peleaPrueba } from '../src/core/campo';
import { setBeta } from '../src/core/motor/beta';
import { GOLPE_REVANCHA } from '../src/core/revanchas';
import type { BossKind } from '../src/data/bosses';
import { bossNow, dollOf, atrasDe, mandaDe } from '../src/ui/jefeVisor';
import { ESCRITORIO, MOVIL } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { Guion } from '../src/world/visor/replay';
import { png } from './visor-png';

setBeta(true);
const [out = 'rv', quien = 'bestia', modo = 'hoja', pant] = process.argv.slice(2);
const boss = quien as BossKind;
const id = GOLPE_REVANCHA[boss].id;
/** La primera pelea en que lo suelta (sin que se lo paren) con los cuatro en pie. */
function juega() {
  for (let k = 0; k < 80; k++) {
    const f = peleaPrueba(
      { kind: 'jefe', boss, vez: 1 },
      grupoPrueba(null, 15),
      null,
      `rv-${boss}-${k}`,
    );
    const c = new Combat(f.sim!.setup);
    const ids = f.heroes.map((h) => h.id);
    const arts = c.foes().map((u) => dollOf(boss, u, true));
    const atras = c.foes().map(atrasDe);
    const filas = ids.map((h) => c.unit(h)?.row);
    const g = new Guion(0.1, ids, c.foes(), arts.length, filas);
    let t0: number | undefined;
    let n = 0;
    while (!c.result && (t0 === undefined || c.t < t0 + 9)) {
      c.tick();
      for (; n < c.events.length; n++) {
        const e = c.events[n]!;
        if (e.kind === 'summon' && e.nuevo) {
          arts.push(dollOf(boss, c.unit(e.to)!, true));
          atras.push(false);
        }
        g.feed(e);
        if (e.kind === 'unleash' && e.move === id && t0 === undefined) t0 = c.t;
      }
      g.poll(c.units, c.t);
    }
    const cae = c.events.find((e) => e.kind === 'down' && ids.includes(e.to));
    if (t0 !== undefined && c.t > t0 + 5 && (!cae || cae.step * 0.1 > t0 + 3))
      return { f, g, arts, atras, t0 };
  }
  throw new Error(`no lo suelta: ${boss}`);
}
const { f, g, arts, atras, t0 } = juega();
const E = pant === 'movil' ? MOVIL : ESCRITORIO;
const v = new Visor(E);
const base = bossNow({ heroes: [], day: 3, clock: 0 } as never, { ...f, hora: 15 }, false);
const cuadro = (s: number) => {
  const m = {
    ...base,
    foes: arts,
    vivo: {
      script: g.script,
      at: t0 + s,
      entrada: 1,
      ...mandaDe(f),
      atras,
      filas: { paso: pant === 'movil' ? 11 : 19, movil: pant === 'movil' },
    },
  };
  const b = v.frame(m, t0 + s, { hour: 15 });
  const h = 116;
  const o = new PixelBuffer(b.w, h);
  const y0 = v.e.feet - 98;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < b.w; x++) if (b.inside(x, y0 + y)) o.set(x, y, b.get(x, y0 + y));
  return o;
};
mkdirSync(out, { recursive: true });
if (modo === 'video') {
  const dir = `${out}/${boss}`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (let i = 0; i < 15 * 8; i++)
    writeFileSync(`${dir}/${String(i).padStart(4, '0')}.png`, png(cuadro(i / 15 - 1), 3));
} else {
  const ts = [0.05, 0.2, 0.4, 0.7, 1, 1.3, 1.7, 2.2, 2.7, 3.5, 5, 6.2];
  const fs = ts.map(cuadro);
  const w = fs[0]!.w;
  const cols = 3;
  const hoja = new PixelBuffer(w * cols + 4, 120 * 4);
  fs.forEach((x, i) => {
    for (let y = 0; y < x.h; y++)
      for (let X = 0; X < w; X++)
        hoja.set((i % cols) * (w + 2) + X, Math.floor(i / cols) * 120 + y, x.get(X, y));
  });
  writeFileSync(`${out}/${boss}.png`, png(hoja, 2));
}
console.log(boss, 'golpe en', t0.toFixed(1));
