// Tráiler v2: un duelo de verdad en el visor. Mismos modos que `pelea.ts`:
// `node tools/textos/esbuild.mjs tools/trailer/v2/duelo.ts <nombre> <spec.json> lista`
// `… <spec.json> toma <carpeta> <desde> <hasta> [velocidad]` o `tiempos <carpeta> <tiempos.json>`
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Duelo, type Elegido } from '../../../src/core/duelo';
import { STEP } from '../../../src/core/fight';
import { setBeta } from '../../../src/core/motor/beta';
import { DueloEnVisor } from '../../../src/duelo/enVisor';
import { Conductor, tacticasDuelo } from '../../../src/duelo/tacticas';
import { setLang } from '../../../src/textos';
import { encuadre } from '../../../src/world/visor/encuadre';
import { png } from '../../visor-png';

setBeta(true);
setLang('en');
const [spec, modo, dir, a, b, vel] = process.argv.slice(2);
const S = JSON.parse(readFileSync(spec!, 'utf8')) as {
  semilla: string;
  a: Elegido[];
  b: Elegido[];
  w?: number;
  h?: number;
  hour?: number;
  heading?: string;
  weather?: string;
};
const d = new Duelo(S.semilla, { semilla: 'ana', heroes: S.a }, { semilla: 'leo', heroes: S.b });
// Los dos bandos, con las tácticas de serie del juego.
const manos = (['a', 'b'] as const).map((x) => ({
  x,
  c: new Conductor(
    x,
    x,
    S[x].map((e) => tacticasDuelo(e, undefined)),
  ),
}));
const paso = () => {
  for (const { x, c } of manos) for (const o of c.piensa(d)) d.ordena(x, o);
  d.tick();
};
if (modo === 'lista') {
  while (!d.fin && d.t < 90) paso();
  for (const e of d.events) {
    if (!['answer', 'skill', 'down', 'carga'].includes(e.kind)) continue;
    const { kind, step, ...r } = e as unknown as Record<string, unknown>;
    console.log((Number(step) * STEP).toFixed(2), kind, JSON.stringify(r).replace(/["{}]/g, ''));
  }
  console.log('fin', d.t.toFixed(1), JSON.stringify(d.fin));
} else {
  const v = new DueloEnVisor(
    encuadre(S.w ?? 320, S.h ?? 180, 0.5, 0.66, 0.78),
    d,
    'a',
    true,
    () => {},
  );
  // La luz de la toma: el duelo del juego es siempre a mediodía en el bosque.
  const escena = (v as unknown as { escena: (...x: unknown[]) => object }).escena.bind(v);
  (v as unknown as { escena: unknown }).escena = (...x: unknown[]) => ({
    ...escena(...x),
    ...(S.hour !== undefined ? { hour: S.hour, night: S.hour >= 20 } : {}),
    ...(S.weather ? { weather: S.weather } : {}),
  });
  mkdirSync(dir!, { recursive: true });
  const FPS = Number(process.env.FPS ?? 60);
  const k = Number(vel ?? 1);
  const ts: number[] =
    modo === 'tiempos'
      ? (JSON.parse(readFileSync(a!, 'utf8')) as number[])
      : Array.from(
          { length: Math.round(((Number(b) - Number(a)) / k) * FPS) },
          (_, i) => Number(a) + (i / FPS) * k,
        );
  let hechos = 0;
  // La escena se queda quieta un instante en cada golpe: se avanza siempre a paso fijo y corto.
  for (let i = 0; hechos < ts.length; i++) {
    const cerca = i / 240 > ts[0]! - 0.3;
    if (!cerca && i % 4) continue;
    const t = i / 240;
    while (d.step * STEP < t + 0.5 && !d.fin) paso();
    const f = v.pinta(t, t);
    while (hechos < ts.length && t >= ts[hechos]! - 1e-6)
      writeFileSync(`${dir}/${String(hechos++).padStart(4, '0')}.png`, png(f, 1));
  }
  console.log(dir, hechos);
}
