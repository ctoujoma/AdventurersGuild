/**
 * Los efectos de las maestrías de arma (`src/world/visor/vfx-maestrias.ts`), en el visor de verdad:
 * unos golpes normales y el que hace saltar el efecto. Saca los fotogramas en PNG por maestría.
 *
 *   node tools/textos/esbuild.mjs tools/maestrias.ts maestrias <carpeta> [efecto|todas]
 *   … hoja    una tira de momentos por maestría (para mirarlas de una vez)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { saqueadorArt } from '../src/art/expFoes';
import { PixelBuffer } from '../src/art/pixel';
import type { ClassId } from '../src/core/party';
import { EFECTOS, type EfectoId } from '../src/core/maestrias';
import { setBeta } from '../src/core/motor/beta';
import { HILOS, type HiloId } from '../src/data/hilos';
import { MOVIL } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';
import type { Script, Track } from '../src/world/visor/replay';
import { png } from './visor-png';

setBeta(true);
const [dir = 'maestrias', cual = 'todas', modo = ''] = process.argv.slice(2);
const FPS = Number(process.env.FPS ?? 15);
const QUIEN: Record<EfectoId, [ClassId, HiloId]> = {
  contraataque: ['guerrero', 'espada_guardia'],
  aturde: ['clerigo', 'maza_guerra'],
  rompe: ['guerrero', 'espada_guardia'],
  sangra: ['guerrero', 'hacha_guerra'],
  doble: ['picaro', 'punal_estilete'],
  veneno: ['picaro', 'punal_estilete'],
  brasa: ['mago', 'baculo_fresno'],
  rebote: ['mago', 'varita_cristal'],
  cura: ['clerigo', 'baculo_fresno'],
  deslumbra: ['clerigo', 'baculo_fresno'],
  medido: ['explorador', 'arco_caza'],
  marca: ['explorador', 'arco_caza'],
};
const T = 5.4;
const PEGA = [0.6, 1.7];
const nadie = (): Track => ({ acts: [], taken: [], downAt: Infinity });

/** Un golpe normal y el que lo hace saltar; delante, un guerrero quieto (herido, para la cura). */
function guion(e: EfectoId): Script {
  const yo = nadie();
  const otro = nadie();
  const malos = [nadie(), nadie()];
  const pega = (at: number, to: number, amount: number, crit = false) => {
    let a = yo.acts.at(-1);
    if (a?.at !== at) yo.acts.push((a = { at, kind: 'golpe', blows: [] }));
    a.blows.push({ to, amount, crit });
    malos[to]!.taken.push({ at, from: 1, amount, crit });
  };
  const at = PEGA[1]!;
  pega(PEGA[0]!, 0, 11);
  if (e === 'contraataque') {
    malos[0]!.acts.push({ at, kind: 'golpe', blows: [{ to: 1, amount: 9, crit: false }] });
    yo.taken.push({ at, from: 0, amount: 9, crit: false });
    pega(at, 0, 14);
  } else pega(at, 0, e === 'medido' ? 21 : 12, e === 'medido');
  if (e === 'doble') pega(at, 0, 7);
  if (e === 'rebote') pega(at, 1, 12);
  if (e === 'cura') otro.taken.push({ at, from: 1, amount: 5, crit: false, heal: true });
  const s = EFECTOS[e].s;
  if (e === 'brasa') malos[0]!.arde = [{ from: at, to: at + s! }];
  yo.maestrias = [
    {
      at,
      efecto: e,
      to: e === 'rebote' ? 1 : 0,
      ...(s ? { s } : {}),
      ...(e === 'rebote' ? { antes: 0 } : {}),
    },
  ];
  return { T, won: true, heroes: [otro, yo], foes: malos };
}

function fotogramas(e: EfectoId): PixelBuffer[] {
  const [cls, hilo] = QUIEN[e];
  const m: MarchNow = {
    seed: 'maestrias',
    terrain: 'bosque',
    heading: 'bosque',
    crew: [
      { id: 'z', name: 'Z', seed: 'telmo-2', cls: 'guerrero', sex: 'm', fate: 'ok' },
      {
        id: 'a',
        name: 'A',
        seed: 'violante-7',
        cls,
        sex: 'f',
        fate: 'ok',
        arma: HILOS[hilo].arma,
        hilo,
        rareza: 1,
        ...(e === 'doble' || e === 'veneno' ? { segundo: true } : {}),
      },
    ],
    mode: 'fight',
    night: false,
    home: false,
    foe: 'grande',
    wild: 0.5,
    hour: 11,
    weather: 'claro',
    day: 2,
    pace: 1,
    foes: [saqueadorArt(), saqueadorArt()],
  };
  const v = new Visor(MOVIL);
  (v as unknown as { gente: { scriptOf(): Script } }).gente.scriptOf = () => guion(e);
  v.frame(m, 0);
  return Array.from({ length: Math.round((T - 0.4) * FPS) }, (_, k) => {
    const b = v.frame(m, k / FPS);
    const o = new PixelBuffer(130, 74);
    for (let y = 0; y < o.h; y++)
      for (let x = 0; x < o.w; x++) o.set(x, y, b.get(Math.round((b.w - o.w) / 2) + x, 46 + y));
    return o;
  });
}

const ids = (Object.keys(QUIEN) as EfectoId[]).filter((e) => cual === 'todas' || cual === e);
mkdirSync(dir, { recursive: true });
if (modo === 'hoja') {
  const ks = [14, 23, 26, 28, 30, 32, 36, 44, 56];
  const hoja = new PixelBuffer(ks.length * 132, ids.length * 76);
  ids.forEach((e, j) => {
    const fs = fotogramas(e);
    ks.forEach((k, i) => hoja.blit(fs[k]!, i * 132, j * 76));
  });
  writeFileSync(`${dir}/hoja.png`, png(hoja, 2));
} else
  for (const e of ids) {
    mkdirSync(`${dir}/${e}`, { recursive: true });
    fotogramas(e).forEach((f, k) =>
      writeFileSync(`${dir}/${e}/${String(k).padStart(3, '0')}.png`, png(f, 3)),
    );
  }
