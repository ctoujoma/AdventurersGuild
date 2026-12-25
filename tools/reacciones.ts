/**
 * Las reacciones de los héroes (`src/world/visor/reacciones.ts`), en el visor de verdad: el enemigo
 * avisa, el héroe para. Saca los fotogramas en PNG por reacción.
 *
 *   node tools/textos/esbuild.mjs tools/reacciones.ts reacciones <carpeta> [ids,…|todas]
 *   … hoja      una tira de momentos por reacción (para mirarlas de una vez)
 *   … espejo    con los enemigos a la izquierda (los duelos)
 * `ANTES=1`: como estaban (solo el «¡Parado!»). `FOE=jabali`: contra un jefe grande.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dragonaArt, saqueadorArt, sierpeArt, viejoJabaliArt } from '../src/art/expFoes';
import { PixelBuffer } from '../src/art/pixel';
import { RESPUESTAS, type RespuestaId } from '../src/core/clases';
import type { ClassId } from '../src/core/party';
import { setBeta } from '../src/core/motor/beta';
import { HILOS, type HiloId } from '../src/data/hilos';
import { MOVIL } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';
import type { Script, Track } from '../src/world/visor/replay';
import { png } from './visor-png';

setBeta(true);
const [dir = 'reacciones', cual = 'todas', modo = ''] = process.argv.slice(2);
const FPS = Number(process.env.FPS ?? 15);
const ANTES = !!process.env.ANTES;
/** Quién la lleva (la primera clase que la tiene) y con qué arma. */
const QUIEN: Record<RespuestaId, [ClassId, HiloId]> = {
  interponerse: ['guerrero', 'espada_guardia'],
  esquivar: ['picaro', 'punal_estilete'],
  escudo_fe: ['clerigo', 'baculo_fresno'],
  paso_atras: ['explorador', 'arco_caza'],
  muro_llamas: ['mago', 'baculo_fresno'],
  desviar: ['guerrero', 'espada_guardia'],
  rodar: ['explorador', 'arco_caza'],
  parpadeo: ['mago', 'baculo_fresno'],
  al_vuelo: ['picaro', 'punal_estilete'],
  muro: ['guerrero', 'espada_guardia'],
  escudo_arcano: ['mago', 'baculo_fresno'],
  egida: ['clerigo', 'baculo_fresno'],
  cuerpo_tierra: ['explorador', 'arco_caza'],
  purificar: ['clerigo', 'baculo_fresno'],
  antidoto: ['picaro', 'punal_estilete'],
  hierbas: ['explorador', 'arco_caza'],
  sudor_frio: ['guerrero', 'hacha_guerra'],
  romper: ['guerrero', 'hacha_guerra'],
  contrahechizo: ['mago', 'baculo_fresno'],
  escapista: ['picaro', 'punal_estilete'],
  liberar: ['clerigo', 'maza_guerra'],
  arremeter: ['guerrero', 'espada_guardia'],
  tiro_certero: ['explorador', 'arco_caza'],
  disipar: ['mago', 'baculo_fresno'],
  silencio: ['clerigo', 'baculo_fresno'],
  zancadilla: ['picaro', 'punal_estilete'],
};
const JEFES = { jabali: viejoJabaliArt, sierpe: sierpeArt, dragona: dragonaArt };
const FOE = process.env.FOE as keyof typeof JEFES | undefined;
const T = 3.2;
const AT = 0.9;
const nadie = (): Track => ({ acts: [], taken: [], downAt: Infinity });

/** Quién va delante: el guerrero y los que se defienden a sí mismos; los que cuidan, detrás. */
const delante = (id: RespuestaId): boolean =>
  id !== 'interponerse' && (QUIEN[id][0] === 'guerrero' || RESPUESTAS[id].quien !== 'grupo');
/** Uno reacciona; el protegido es el de delante (él mismo, si va delante). */
function guion(id: RespuestaId): Script {
  const [otro, yo] = [nadie(), nadie()];
  yo.acts.push({ at: AT, kind: 'habilidad', blows: [] });
  yo.parados = [{ at: AT, color: RESPUESTAS[id].color, foe: 0 }];
  if (!ANTES) yo.reacciones = [{ at: AT, id, foe: 0, al: 0 }];
  return { T, won: true, heroes: delante(id) ? [yo, otro] : [otro, yo], foes: [nadie(), nadie()] };
}

function fotogramas(id: RespuestaId): PixelBuffer[] {
  const [cls, hilo] = QUIEN[id];
  const m: MarchNow = {
    seed: 'maestrias',
    terrain: 'bosque',
    heading: 'bosque',
    crew: [
      {
        id: 'z',
        name: 'Z',
        seed: 'telmo-2',
        cls: cls === 'guerrero' ? 'mago' : 'guerrero',
        sex: 'm',
        fate: 'ok',
      },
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
      },
    ].sort((a, z) => (delante(id) ? a.id.localeCompare(z.id) : 0)) as MarchNow['crew'],
    mode: 'fight',
    night: false,
    home: modo === 'espejo',
    foe: 'grande',
    wild: 0.5,
    hour: Number(process.env.HORA ?? 11),
    weather: 'claro',
    day: 2,
    pace: 1,
    foes: FOE ? [JEFES[FOE]()] : [saqueadorArt(), saqueadorArt()],
  };
  const v = new Visor(MOVIL);
  (v as unknown as { gente: { scriptOf(): Script } }).gente.scriptOf = () => guion(id);
  v.frame(m, 0);
  return Array.from({ length: Math.round((T - 0.6) * FPS) }, (_, k) => {
    const b = v.frame(m, k / FPS);
    const o = new PixelBuffer(130, 84);
    for (let y = 0; y < o.h; y++)
      for (let x = 0; x < o.w; x++) o.set(x, y, b.get(Math.round((b.w - o.w) / 2) + x, 36 + y));
    return o;
  });
}

const ids = (Object.keys(QUIEN) as RespuestaId[]).filter(
  (e) => cual === 'todas' || cual.split(',').includes(e),
);
mkdirSync(dir, { recursive: true });
if (modo === 'hoja' || modo === 'espejo') {
  const ks = (process.env.KS ?? '11,12,13,14,15,17,19,22,25').split(',').map(Number);
  const hoja = new PixelBuffer(ks.length * 132, ids.length * 86);
  ids.forEach((e, j) => {
    const fs = fotogramas(e);
    ks.forEach((k, i) => hoja.blit(fs[k]!, i * 132, j * 86));
  });
  writeFileSync(`${dir}/hoja.png`, png(hoja, Number(process.env.X ?? 1.5) >= 2 ? 2 : 1));
} else
  for (const e of ids) {
    mkdirSync(`${dir}/${e}`, { recursive: true });
    fotogramas(e).forEach((f, k) =>
      writeFileSync(`${dir}/${e}/${String(k).padStart(3, '0')}.png`, png(f, 3)),
    );
  }
