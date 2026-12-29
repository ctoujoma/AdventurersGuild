/**
 * Los efectos de los jefes en la pelea del visor (T3.4): qué pieza del agente de arte
 * (`vfx-jefes.ts`, guía en `docs/jefes-visor.md`; ejemplos en `tools/visor-jefes.ts`) va con cada
 * movimiento, fase, invocación, entrada y final, y en qué momento. Aquí no se pinta nada: se dice qué
 * efectos van en la lista del fotograma (`Gente`), con sus números.
 *
 * Los tiempos van en segundos desde que entra el golpe (`s`; la carga, antes, en negativo).
 */
import { t } from '../../textos';
import type { BossKind } from '../../data/bosses';
import { AREA } from '../../core/movimientos';
import type { Act, Track } from './replay';
import { furOf, type Fx } from './vfx';
import { cabeza, type Spr } from './vfx-jefes';

/** Lo que dura a la vista el efecto de un golpe (s tras entrar). */
export const GOLPE_FX = 4.6;

/** Lo que se sabe de la escena para poner los efectos. */
export interface Escena {
  /** La fila de los pies. */
  floor: number;
  /** 1: los enemigos a la derecha del grupo. */
  dir: number;
  /** Los héroes en pie, como se pegaron (para la escarcha, que sigue su silueta). */
  heroes: readonly (Spr | null)[];
  /** El suelo es agua (lo invocado sale del agua). */
  agua: boolean;
}

/** Lo que va pasando de un efecto (0–1) que empieza `t0` s tras el golpe y dura `d`. */
const at = (s: number, t0: number, d: number) => (s - t0) / d;

/** Un efecto que dura: fuerte el primer segundo y luego leve. */
export const fuerza = (u: number) => (u < 0 ? 0 : u < 1 ? 1 : 0.35);

/** La caja del dibujo en la pantalla (lo que tiene pintado), para lo que sale del cuerpo. */
export function cajaDe(s: Spr): { x: number; y: number; w: number; h: number } {
  const ox = Math.round(s.left ? s.x - (s.img.w - 1 - s.fx) : s.x - s.fx);
  let top = s.img.h;
  for (let y = 0; y < s.img.h && top === s.img.h; y++)
    for (let x = 0; x < s.img.w; x++) if (s.img.data[y * s.img.w + x]! >>> 24) top = y;
  const oy = Math.round(s.feet - s.fy);
  return { x: ox + s.img.w / 2, y: oy + top, w: s.img.w * 0.8, h: s.img.h - top };
}

/** Lo más alto de la mitad de delante del dibujo (la punta del cetro de la Reina). */
export function puntaDe(s: Spr): [number, number] {
  const ox = Math.round(s.left ? s.x - (s.img.w - 1 - s.fx) : s.x - s.fx);
  const oy = Math.round(s.feet - s.fy);
  for (let y = 0; y < s.img.h; y++)
    for (let u = 0; u < s.img.w * 0.5; u++) {
      const x = s.left ? s.img.w - 1 - u : u;
      if (s.img.data[y * s.img.w + x]! >>> 24) return [ox + u, oy + y];
    }
  return [s.x, oy];
}

/** Los que alzan el cetro (la carga) para lanzar sus conjuros, en vez de su golpe pintado. */
export const ALZA: readonly BossKind[] = ['reina'];

/** Si un movimiento es un conjuro (sin golpe de cuerpo): se lanza con la pose de carga. */
export const conjura = (a: Act) =>
  a.move === 'conjuro' ||
  a.move === 'maldicion' ||
  a.move === 'invocar' ||
  a.move === 'hilos' ||
  (a.move === 'barrido' && a.name === 'lamento');

/** Echa aliento (el de la dragona): de la boca, como `breath` de `Gente`. */
export const alienta = (a: Act) => a.name === 'aliento' || a.name === 'aliento_helado';

/** Los movimientos que se lanzan sobre el blanco (y se ven lejos): unos píxeles de carrera. */
export const embiste = (a: Act) => a.move === 'carga';

/**
 * Los efectos de un movimiento que soltó un enemigo (`a`), `s` segundos después de entrar el golpe.
 * `boss`: su dibujo de ahora, tal como se pegó; `seed`, para que cada vez salga distinto.
 */
export function golpeFx(
  jefe: BossKind | undefined,
  a: Act,
  s: number,
  boss: Spr,
  sc: Escena,
  seed: number,
): Fx[] {
  const out: Fx[] = [];
  const { floor, dir } = sc;
  const heroes = sc.heroes.filter((h): h is Spr => !!h);
  if (!heroes.length) return out;
  const last = heroes.reduce((p, h) => (dir * h.x < dir * p.x ? h : p));
  const first = heroes.reduce((p, h) => (dir * h.x > dir * p.x ? h : p));
  const aimed = (a.aim ?? []).map((i) => sc.heroes[i]).filter((h): h is Spr => !!h);
  const to = aimed[0] ?? first;
  const box = cajaDe(boss);
  const name = a.name ?? '';
  switch (a.move) {
    case 'barrido':
      if (name === 'zarpazo')
        (aimed.length ? aimed : heroes).forEach((h, i) => {
          out.push({
            k: 'claw',
            x: h.x + dir * 2,
            y: floor - 14,
            dir,
            a: at(s, 0.12 + i * 0.06, 0.45),
          });
          out.push({ k: 'dust', x: h.x - dir * 2, y: floor, a: at(s, 0.12 + i * 0.06, 0.5), w: 5 });
        });
      else if (name === 'ola')
        out.push({
          k: 'ola',
          x0: boss.x - dir * 12,
          x1: last.x,
          floor: floor + 1,
          a: at(s, 0.1, 1.6),
          seed,
        });
      else if (name === 'lamento') {
        const [hx, hy] = cabeza(boss, 7);
        out.push({
          k: 'lamento',
          x: hx + 1,
          y: hy + 9,
          x1: last.x,
          floor,
          a: at(s, 0.05, 1.4),
          seed,
        });
        // (Lo que les deja, la escarcha, en `gente.ts`: dura más que el golpe.)
      } else if (name === 'aliento_helado' || name === 'aliento' || name === 'granizo') {
        // El aliento lo echa `Gente` (de la boca) y las piedras caen una a una sobre cada cual.
      } else if (name === 'lluvia_ceniza') {
        const xs = (aimed.length ? aimed : heroes).map((h) => h.x);
        out.push({
          k: 'llueveceniza',
          x0: Math.min(...xs) - 16,
          x1: Math.max(...xs) + 16,
          floor,
          t: s,
          f: Math.min(1, Math.max(0, s / 0.5), Math.max(0, (AREA.lluvia.s + 0.4 - s) / 0.6)),
          seed,
        });
      } else {
        // El barrido sin nombre: coletazo a ras de suelo (la sierpe, el jabalí con brasas).
        out.push({
          k: 'coletazo',
          x0: boss.x - dir * 16,
          x1: last.x,
          floor,
          a: at(s, 0.1, 1.1),
          seed,
        });
        if (jefe === 'jabali')
          out.push({
            k: 'brasas',
            x: boss.x - dir * 30,
            y: floor - 3,
            w: 50,
            h: 3,
            a: at(s, 0.15, 0.9),
            seed: seed + 1,
            n: 18,
          });
      }
      break;
    case 'salto':
      // (La estela y donde cae, en `gente.ts`: van con el viaje.)
      out.push({ k: 'dust', x: boss.x, y: floor, a: at(s, 0, 0.5), w: 10 });
      break;
    case 'carga':
      out.push({
        k: 'rush',
        x: box.x + (dir * box.w) / 2,
        top: box.y + 4,
        bottom: floor - 3,
        back: dir,
        a: at(s, -0.05, 0.42),
        seed,
      });
      out.push({ k: 'dust', x: boss.x + dir * 6, y: floor, a: at(s, 0.05, 0.5), w: jefe ? 12 : 7 });
      if (jefe === 'jabali') {
        out.push({
          k: 'brasas',
          x: box.x - dir * 2,
          y: box.y + 2,
          w: box.w * 0.7,
          h: 4,
          a: at(s, 0, 0.9),
          seed: seed + 1,
          n: 16,
        });
        out.push({
          k: 'brasas',
          x: boss.x,
          y: floor - 2,
          w: 18,
          h: 2,
          a: at(s, 0.15, 0.8),
          seed: seed + 2,
          n: 12,
        });
      }
      if (name === 'dentellada')
        out.push({ k: 'mordisco', x: to.x + dir * 2, y: floor - 13, dir, a: at(s, 0.1, 0.5) });
      if (jefe)
        out.push({ k: 'impact', x: to.x + dir * 3, y: floor - 13, a: at(s, 0.2, 0.2), big: true });
      break;
    case 'agarre':
      out.push({ k: 'agarre', x: to.x, floor, a: at(s, 0.1, 1.9), seed });
      break;
    case 'veneno':
      out.push({ k: 'veneno', x: to.x, top: floor - 22, feet: floor, a: at(s, 0.1, 2.6), seed });
      break;
    case 'pisoton': {
      // El golpe del pie y la onda que corre hasta el último de los que pilla.
      const len = Math.abs(boss.x - aimed.reduce((x, h) => (dir * h.x < dir * x ? h.x : x), to.x));
      const pie = { x: boss.x - dir * 4, y: floor - 3 };
      out.push({ k: 'golpe', ...pie, color: 'morado', a: at(s, 0, 0.4), big: true, seed });
      out.push({ k: 'dust', x: boss.x, y: floor, a: at(s, 0, 0.6), w: 14 });
      out.push({ k: 'onda', x: boss.x, floor, dir: -dir, len: len + 6, a: at(s, 0, 0.6), seed });
      for (const h of aimed)
        out.push({
          k: 'golpe',
          x: h.x,
          y: floor - 2,
          color: 'morado',
          a: at(s, (0.45 * Math.abs(boss.x - h.x)) / (len + 6), 0.35),
          seed: seed + 1,
        });
      break;
    }
    case 'maldicion': {
      // La calavera vuela de su mano (o su cetro) hasta él; la que se le queda, en `areas-vivo.ts`.
      const [px, py] = puntaDe(boss);
      out.push({
        k: 'maldicion',
        x0: px,
        y0: py,
        x1: to.x,
        y1: floor - 30,
        a: at(s, -0.35, 0.4),
        seed,
      });
      out.push({ k: 'circulo', x: to.x, floor, r: 13, color: 'morado', a: at(s, 0, 1.4), t: s });
      out.push({
        k: 'golpe',
        x: to.x,
        y: floor - 22,
        color: 'morado',
        a: at(s, 0.03, 0.4),
        big: true,
        seed,
      });
      break;
    }
    case 'desgarro':
      for (const [i, dy] of [-15, -11].entries())
        out.push({
          k: 'claw',
          x: to.x + dir * (2 - i * 3),
          y: floor + dy,
          dir: i ? -dir : dir,
          a: at(s, 0.05 + i * 0.16, 0.4),
        });
      out.push({
        k: 'golpe',
        x: to.x + dir * 2,
        y: floor - 13,
        color: 'verde',
        a: at(s, 0.2, 0.4),
        seed,
      });
      break;
    case 'conjuro': {
      const [px, py] = puntaDe(boss);
      out.push({
        k: 'rayo',
        x0: px,
        y0: py + 1,
        x1: to.x + dir * 2,
        y1: floor - 14,
        a: at(s, 0.1, 0.9),
        seed,
      });
      break;
    }
    case 'barrera':
      out.push({
        k: 'muda',
        ...box,
        floor,
        a: at(s, 0, 1.6),
        seed,
        cols: furOf(boss.img),
        spr: boss,
      });
      break;
  }
  return out;
}

/** Lo que tarda en llegar la onda con que un jefe para un especial (s). */
const ONDA = 0.4;

/**
 * Lo que dura mientras sigue (las fases, la furia y la barrera) y lo que pasa una vez al entrar en
 * la fase, en `ct` (segundos de pelea).
 */
export function durableFx(
  jefe: BossKind | undefined,
  tr: Track,
  ct: number,
  boss: Spr,
  sc: Escena,
  seed: number,
): Fx[] {
  const out: Fx[] = [];
  const { floor, dir } = sc;
  const fase = tr.phases?.[0];
  const box = cajaDe(boss);
  // Para el especial de uno: se prepara, su onda del color sale hacia él y se lo rompe.
  for (const r of tr.replicas ?? []) {
    const u = ct - r.at;
    const h = sc.heroes[r.heroe];
    if (u < 0 || !h) continue;
    const x = boss.x - dir * box.w * 0.4;
    const y = box.y + box.h * 0.45;
    const { color } = r;
    if (r.listo !== undefined) {
      if (u > r.listo) continue;
      const va = (u - (r.listo - ONDA)) / ONDA;
      if (va < 0) out.push({ k: 'escudo', x, y, dir: -dir, color, a: (u * 1.6) % 1 });
      else
        for (const d of [0, 0.12, 0.24]) {
          const k = Math.max(0, va - d);
          const X = x + (h.x - x) * k;
          out.push({
            k: 'escudo',
            x: X,
            y: y + (floor - 14 - y) * k,
            dir: -dir,
            color,
            a: 0.25 + d,
          });
        }
      continue;
    }
    const texto = t('ficha.combate.parado');
    const a = u / 1.4;
    out.push({ k: 'parado', x: h.x, y: floor - 14, floor, color, a, seed: seed + 3, texto });
  }
  if (fase !== undefined && ct >= fase) {
    const u = ct - fase;
    if (jefe === 'ahogado')
      out.push({ k: 'burbujeo', x: boss.x, floor, w: 16, t: ct, f: fuerza(u), seed });
    else if (jefe === 'reina')
      out.push({ k: 'cripta', x: boss.x - dir * 4, floor, w: 34, t: ct, f: fuerza(u), seed });
    else if (jefe === 'jabali') {
      out.push({ k: 'ceniza', x: boss.x, floor, w: 26, a: u / 1.8, seed });
      out.push({
        k: 'ascuas',
        x: box.x,
        y: box.y + 3,
        w: box.w * 0.6,
        t: ct,
        f: fuerza(u),
        seed: seed + 1,
      });
    } else if (jefe === 'dragona') {
      out.push({
        k: 'helada',
        x: boss.x - dir * 6,
        floor,
        w: 110,
        a: Math.min(1, u / 1.6),
        t: ct,
        seed,
      });
      out.push({ k: 'ventisca', t: ct, f: fuerza(u), dir: -dir, seed: seed + 1 });
    }
  }
  // La furia (la bestia, desde que pasa de fase; el resto, desde que se enfurece).
  const furia =
    jefe === 'bestia' && fase !== undefined ? Math.min(fase, tr.furyAt ?? fase) : tr.furyAt;
  if (furia !== undefined && ct >= furia)
    out.push({ k: 'furia', t: ct, f: fuerza(ct - furia), spr: boss, seed: seed + 2 });
  for (const b of tr.barrier ?? [])
    if (ct >= b.from && ct < b.to)
      out.push({ k: 'barrera', t: ct, f: fuerza(ct - b.from), spr: boss });
  for (const r of tr.brokeAt ?? []) {
    const u = ct - r;
    if (u < 0 || u > 1.2) continue;
    out.push({
      k: 'impact',
      x: box.x - dir * 8,
      y: box.y + box.h / 2,
      a: u / 0.25,
      big: true,
      magia: true,
    });
    out.push({ k: 'rota', ...box, floor, a: u, seed: seed + 3 });
  }
  return out;
}

/** El rugido de la entrada, al llegar el grupo (`u`: s desde que empieza). */
export function rugidoFx(boss: Spr, floor: number, dir: number, u: number, seed: number): Fx[] {
  const [hx, hy] = cabeza(boss);
  return [{ k: 'rugido', x: hx - dir * 2, y: hy + 4, floor, dir: -dir, a: u / 1.4, seed }];
}

/** Lo que sale al invocar: la columna violeta y, si es nuevo, lo que brota del suelo. */
export function invocarFx(
  x: number,
  floor: number,
  u: number,
  nuevo: boolean,
  agua: boolean,
  seed: number,
): Fx[] {
  const out: Fx[] = [{ k: 'invocar', x, top: 6, floor: floor + 2, a: u / 1.8, seed }];
  if (nuevo)
    out.push({
      k: 'brota',
      x,
      floor: floor + 2,
      a: (u - 0.15) / 1.6,
      seed: seed + 1,
      suelo: agua ? 'agua' : 'tierra',
    });
  return out;
}

/** El Rey Ahogado vencido se hunde en la laguna (`u`: s desde que acabó de caer). */
export function hundeFx(x: number, floor: number, u: number, seed: number): Fx[] {
  return [{ k: 'hunde', x, floor, w: 14, a: u / 2.4, seed }];
}

/** Lo asomado de un dibujo que se hunde (1, entero; 0, ya no se ve). */
export const hundido = (u: number) => 1 - Math.max(0, Math.min(1, (u - 0.1) / 1.8));
