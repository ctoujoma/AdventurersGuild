// Las peleas de las historias (`world/battle.ts`) sin navegador: un lienzo de mentira que pinta en
// un PixelBuffer. Sin más, los fotogramas de la sierpe (fuego) y de la dragona de la Corona Blanca
// (hielo) mientras echan el aliento; con jefes y `todo`, toda su pelea (uno de cada `cada`):
// `node tools/textos/esbuild.mjs tools/pelea-aliento.ts pelea-aliento <carpeta> [jefe…] [todo]`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { PixelBuffer } from '../src/art/pixel';
import { generateLook } from '../src/art/heroes/hero';
import { BOSSES, type BossKind } from '../src/data/bosses';
import { Battle } from '../src/world/battle';

type Cv = { width: number; height: number; data?: Uint8ClampedArray };
const g = globalThis as unknown as { document: unknown };
g.document = {
  createElement: (): Cv => {
    const cv: Cv = { width: 0, height: 0 };
    (cv as unknown as { getContext: () => unknown }).getContext = () => ({
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: (img: { data: Uint8ClampedArray }) => (cv.data = img.data),
      drawImage: () => {},
      fillRect: () => {},
    });
    return cv;
  },
};

const W = 224;
const H = 128;
/** Un lienzo 2D de mentira: traslada, voltea, pinta imágenes y rectángulos. */
function fakeCtx(out: PixelBuffer) {
  let m = [1, 0, 0, 1, 0, 0];
  const stack: number[][] = [];
  let fill = '#000000';
  let alpha = 1;
  const plot = (x: number, y: number, r: number, gg: number, b: number, a: number) => {
    const X = Math.round(m[0]! * x + m[2]! * y + m[4]!);
    const Y = Math.round(m[1]! * x + m[3]! * y + m[5]!);
    if (X < 0 || Y < 0 || X >= out.w || Y >= out.h || a < 0.5 * 255 || alpha < 0.3) return;
    out.data[Y * out.w + X] = (255 << 24) | (b << 16) | (gg << 8) | r;
  };
  const target: Record<string, unknown> = {
    save: () => stack.push([...m]),
    restore: () => (m = stack.pop() ?? [1, 0, 0, 1, 0, 0]),
    translate: (x: number, y: number) => {
      m = [
        m[0]!,
        m[1]!,
        m[2]!,
        m[3]!,
        m[4]! + m[0]! * x + m[2]! * y,
        m[5]! + m[1]! * x + m[3]! * y,
      ];
    },
    scale: (sx: number, sy: number) => {
      m = [m[0]! * sx, m[1]! * sx, m[2]! * sy, m[3]! * sy, m[4]!, m[5]!];
    },
    rotate: (a: number) => {
      const c = Math.cos(a);
      const s = Math.sin(a);
      m = [
        m[0]! * c + m[2]! * s,
        m[1]! * c + m[3]! * s,
        m[2]! * c - m[0]! * s,
        m[3]! * c - m[1]! * s,
        m[4]!,
        m[5]!,
      ];
    },
    drawImage: (cv: Cv, x = 0, y = 0) => {
      if (!cv.data) return;
      for (let j = 0; j < cv.height; j++)
        for (let i = 0; i < cv.width; i++) {
          const o = (j * cv.width + i) * 4;
          plot(x + i, y + j, cv.data[o]!, cv.data[o + 1]!, cv.data[o + 2]!, cv.data[o + 3]!);
        }
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      if (!/^#[0-9a-f]{6}$/i.test(fill)) return;
      const v = parseInt(fill.slice(1), 16);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) plot(x + i, y + j, v >> 16, (v >> 8) & 255, v & 255, 255);
    },
  };
  return new Proxy(target, {
    get: (t, k: string) =>
      k in t ? t[k] : k === 'fillStyle' ? fill : k === 'globalAlpha' ? alpha : () => {},
    set: (_, k: string, v) => {
      if (k === 'fillStyle') fill = String(v);
      if (k === 'globalAlpha') alpha = Number(v);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

const [dir, ...rest] = process.argv.slice(2);
const todo = rest.includes('todo');
const jefes = rest.filter((r) => r !== 'todo') as BossKind[];
mkdirSync(dir!, { recursive: true });
const hooks = { feetAt: () => 108, burst: () => {}, coin: () => {}, sound: () => {} };
const defenders = (['guerrero', 'mago', 'explorador'] as const).map((c, i) => ({
  id: `h${i}`,
  look: generateLook(c, c, 'm'),
  marks: {},
  hurt: false,
}));
for (const boss of jefes.length ? jefes : (['sierpe', 'dragona'] as BossKind[])) {
  const b = new Battle(
    { won: true, bandits: 0, defenders, arena: { boss, minions: 0, width: W } },
    hooks,
  );
  let k = 0;
  let last = -99;
  for (let i = 0; !b.done && k < (todo ? 400 : 60); i++) {
    b.update(1 / 30);
    const fx = (b as unknown as { effects: { kind: string }[] }).effects;
    if (fx.some((e) => e.kind === 'breath')) last = i;
    if (todo ? i % 2 : i - last > 8) continue;
    const out = new PixelBuffer(W, H);
    out.data.fill(0xff504838);
    for (let y = 108; y < H; y++) for (let x = 0; x < W; x++) out.data[y * W + x] = 0xff2c4a5a;
    const ctx = fakeCtx(out);
    b.draw(ctx, 0, 0);
    b.drawFx(ctx, 0, 0);
    writeFileSync(`${dir}/${boss}-${String(k++).padStart(3, '0')}.png`, png(out, 3));
  }
  console.log(boss, k, BOSSES[boss].name);
}
