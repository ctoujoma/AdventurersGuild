// Lo que enseña la página de decisiones de los enemigos nuevos: una tira de fotogramas por enemigo
// y color, un héroe y algunos enemigos de ahora para comparar el tamaño (`datos.json`), y una pelea
// de cada uno en el visor, de día y de noche, en tiras de 60 fotogramas (6 de ancho):
// `node tools/textos/esbuild.mjs tools/nuevos-pagina.ts nuevosp <carpeta> [cuáles,…]`. Con `cuáles`
// solo hace las peleas de esos; con `-`, solo las tiras y `datos.json`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { png } from './visor-png';
import { alpha, PixelBuffer } from '../src/art/pixel';
import type { FoeArt, FoeSeq } from '../src/art/foes';
import { BICHOS_NUEVOS } from '../src/art/bichosNuevos';
import { TODOS_NUEVOS } from '../src/art/nuevos';
import { GUARDIANES_NUEVOS } from '../src/art/guardianesNuevos';
import { GUARDIANES_JUEGO } from '../src/art/ataquesGuardianes';
import { alientoMotas } from '../src/art/aliento';
import { fightSprites, FEET_Y } from '../src/art/heroes/hero';
import { banditLook } from '../src/world/battle';
import { encuadre } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import type { MarchNow } from '../src/world/visor/marcha';

const [dir = '.', cuales = ''] = process.argv.slice(2);
mkdirSync(`${dir}/visor`, { recursive: true });
const ORDEN: FoeSeq[] = ['idle', 'windup', 'strike', 'hurt', 'down'];
const tiras: Record<string, unknown> = {};
/** Lo que ocupan unos fotogramas: la esquina de arriba y la de abajo (sin incluir). */
function caja(l: readonly PixelBuffer[]): [number, number, number, number] {
  let [x0, y0, x1, y1] = [999, 999, 0, 0];
  for (const b of l)
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++)
        if (alpha(b.get(x, y)))
          [x0, y0, x1, y1] = [
            Math.min(x0, x),
            Math.min(y0, y),
            Math.max(x1, x + 1),
            Math.max(y1, y + 1),
          ];
  return [x0, y0, x1, y1];
}
const alto = (b: PixelBuffer) => caja([b])[3] - caja([b])[1];
/** Cómo se llama cada ataque en la página (en el dibujo va su clave, `Ataque.que`). */
const NOMBRES: Record<string, string> = {
  abordaje: 'Abordaje',
  abrazo: 'Abrazo',
  'ancla-lanzada': 'Ancla lanzada',
  animas: 'Ánimas',
  aplaston: 'Aplastón',
  astillas: 'Astillas',
  aullido: 'Aullido',
  'bajo-tierra': 'Bajo tierra',
  barrido: 'Barrido',
  barro: 'Barro',
  bilis: 'Bilis',
  bramido: 'Bramido',
  cadenazo: 'Cadenazo',
  calabaza: 'Calabaza',
  calavera: 'Calavera',
  coletazo: 'Coletazo',
  colmillada: 'Colmillada',
  embestida: 'Embestida',
  enjambre: 'Enjambre',
  erupcion: 'Erupción',
  escupitajo: 'Escupitajo',
  espinos: 'Espinos',
  'fuegos-fatuos': 'Fuegos fatuos',
  galope: 'Galope',
  garfios: 'Garfios',
  'garrote-al-vuelo': 'Garrote al vuelo',
  'jaula-de-huesos': 'Jaula de huesos',
  'lluvia-de-brasas': 'Lluvia de brasas',
  'lluvia-de-cristales': 'Lluvia de cristales',
  'lluvia-de-plumas': 'Lluvia de plumas',
  maldicion: 'Maldición',
  marea: 'Marea',
  melena: 'Melena',
  mirada: 'Mirada',
  molinete: 'Molinete',
  ola: 'Ola',
  osario: 'Osario',
  panzada: 'Panzada',
  penasco: 'Peñasco',
  picado: 'Picado',
  pisoton: 'Pisotón',
  pompas: 'Pompas',
  prole: 'Prole',
  puas: 'Púas',
  'puas-de-hielo': 'Púas de hielo',
  raices: 'Raíces',
  'rayo-del-cristal': 'Rayo del cristal',
  red: 'Red',
  runas: 'Runas',
  salto: 'Salto',
  sello: 'Sello',
  tinta: 'Tinta',
  'tres-bocas': 'Tres bocas',
  'tres-llamas': 'Tres llamas',
  ulular: 'Ulular',
  vendaval: 'Vendaval',
  ventisca: 'Ventisca',
  vomito: 'Vómito',
  zarpazo: 'Zarpazo',
};
const nombre = (q: string) => {
  const n = NOMBRES[q];
  if (!n) throw new Error(`Al ataque «${q}» le falta el nombre`);
  return n;
};
/** Lo más ancha que sale una hoja (hay móviles que no pueden con más). */
const ANCHO = 2040;
function tira(n: string, a: FoeArt) {
  const { w, h } = a.poses.idle;
  const pasos = ORDEN.map((s) => a.seq?.[s] ?? [a.poses[s]]);
  const extra = a.ataques ?? [];
  const todos = [...pasos.flat(), ...extra.flatMap((q) => [...q.windup, ...q.strike])];
  const cols = Math.max(1, Math.floor(ANCHO / w));
  const out = new PixelBuffer(w * Math.min(cols, todos.length), h * Math.ceil(todos.length / cols));
  todos.forEach((b, i) => out.blit(b, (i % cols) * w, Math.floor(i / cols) * h + h - b.h));
  writeFileSync(`${dir}/${n}.png`, png(out, 1, true));
  tiras[n] = {
    w,
    h,
    cols,
    foot: a.foot,
    fps: a.vuela ?? 5,
    n: pasos.map((p) => p.length),
    extra: extra.map((q) => [nombre(q.que), q.windup.length, q.strike.length]),
    caja: caja(pasos[0]!),
    alto: alto(pasos[0]![0]!),
  };
}
for (const [n, f] of Object.entries(GUARDIANES_NUEVOS)) tira(`${n}-0`, f());
/** El aliento de los dragones del juego lo echa el visor: aquí, en su golpe de ahora. */
function conAliento(a: FoeArt): FoeArt {
  if (!a.breath) return a;
  const l = a.seq?.strike ?? [a.poses.strike];
  const { kind, mouths } = a.breath;
  const strike = Array.from({ length: 7 }, (_, i) => {
    const k = Math.min(l.length - 1, i ? 1 : 0);
    const b = l[k]!.clone();
    const { x, y } = mouths[k] ?? mouths[0]!;
    for (const q of alientoMotas({
      kind,
      x,
      y,
      tx: x + 62,
      ty: b.h - 6,
      floor: b.h - 2,
      a: 0.12 + i * 0.12,
      seed: 3,
      n: 150,
    }))
      b.set(q.x, q.y, q.c);
    return b;
  });
  return { ...a, seq: { ...a.seq, strike } };
}
for (const [n, f] of Object.entries(GUARDIANES_JUEGO)) tira(`${n}-0`, conAliento(f()));
const OTROS = { ...BICHOS_NUEVOS, ...TODOS_NUEVOS };
for (const [n, [f, k]] of Object.entries(OTROS))
  for (let i = 0; i < k; i++) tira(`${n}-${i}`, f(i));
const { look, marks } = banditLook('navajero', 3);
const heroe = fightSprites(look, marks).ready;
const pie = heroe.crop(0, 0, heroe.w, FEET_Y + 1);
writeFileSync(`${dir}/heroe.png`, png(pie, 1, true));
tiras.heroe = { w: pie.w, h: pie.h, cols: 1, foot: 9, n: [1], caja: caja([pie]), alto: alto(pie) };

const RUMBO: Record<string, MarchNow['terrain']> = {
  astado: 'bosque',
  lechuza: 'monte',
  sapo: 'pantano',
  campana: 'ruina',
  bruja: 'pantano',
  mimico: 'ruina',
  fatuo: 'pantano',
  seta: 'bosque',
  canto: 'monte',
  armadura: 'ruina',
  tocon: 'bosque',
  gusano: 'monte',
  barquero: 'pantano',
  cangrejo: 'pantano',
  lampara: 'ruina',
  espejo: 'ruina',
  kobold: 'monte',
  cerrojo: 'ruina',
  babosa: 'pantano',
  erizo: 'bosque',
  espantapajaros: 'bosque',
  planta: 'pantano',
  libro: 'ruina',
  gargola: 'ruina',
  carnero: 'monte',
  carambano: 'monte',
  titere: 'ruina',
  totem: 'bosque',
  pescador: 'pantano',
  urraca: 'bosque',
  minotauro: 'ruina',
  hidra: 'pantano',
  tejedora: 'bosque',
  mamut: 'monte',
  liche: 'ruina',
  arpia: 'monte',
  yeti: 'monte',
  momia: 'ruina',
  cubo: 'ruina',
  guiverno: 'monte',
  sabueso: 'pantano',
  diablillo: 'ruina',
  salamandra: 'monte',
  jinete: 'bosque',
  mandragora: 'bosque',
  escarabajo: 'bosque',
  ciempies: 'bosque',
  coloso: 'monte',
  manticora: 'monte',
  descabezado: 'bosque',
  polilla: 'bosque',
  kraken: 'pantano',
  ojo: 'ruina',
  cerbero: 'ruina',
  fenix: 'monte',
  gorgona: 'pantano',
  licantropo: 'bosque',
  cocatriz: 'monte',
  lagarto: 'pantano',
  escorpion: 'ruina',
  elemental: 'monte',
  necrofago: 'pantano',
  alquimista: 'ruina',
  hada: 'bosque',
  topo: 'monte',
  medusa: 'pantano',
  quelpi: 'pantano',
  arquero: 'ruina',
  cultista: 'ruina',
};
const crew: MarchNow['crew'] = [
  { id: 'a', name: 'V', seed: 'violante-7', cls: 'guerrero', sex: 'f', fate: 'ok' },
  { id: 'b', name: 'T', seed: 'toda-3', cls: 'explorador', sex: 'f', fate: 'ok' },
];
const e = encuadre(200, 96, 0.4, 0.6, 0.86);
for (const [n, terrain] of Object.entries(RUMBO)) {
  if (cuales && !cuales.split(',').includes(n)) continue;
  const b = OTROS[n];
  const foes = !b ? [GUARDIANES_NUEVOS[n]!()] : b[1] > 1 ? [b[0](0), b[0](1)] : [b[0](0)];
  for (const hour of [12, 23]) {
    const v = new Visor(e);
    const m: MarchNow = {
      seed: 'nuevos',
      terrain,
      crew,
      mode: 'fight',
      night: hour > 20,
      home: false,
      foe: foes[0]!.kind,
      foes,
      wild: 0.6,
      hour,
      weather: 'claro',
      day: 2,
    };
    const out = new PixelBuffer(e.w * 6, e.h * 10);
    for (let k = 0; k < 60; k++)
      out.blit(v.frame(m, k / 10), (k % 6) * e.w, Math.floor(k / 6) * e.h);
    writeFileSync(`${dir}/visor/${n}-${hour > 20 ? 'noche' : 'dia'}.png`, png(out, 1));
  }
}
writeFileSync(`${dir}/datos.json`, JSON.stringify({ tiras, visor: { w: e.w, h: e.h } }));
