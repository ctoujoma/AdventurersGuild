/**
 * Las lámparas de las obras maestras (el último nivel de cada sala): una distinta por sala, que se la reconoce de
 * lejos. Son igual de altas que la araña a la que sustituyen (`chandelier`): las que cuelgan
 * delante de una ventana (`low`), de 11 como mucho, para no taparla.
 */
import { P } from '../../../art/palette';
import type { PixelBuffer } from '../../../art/pixel';
import type { RoomType } from '../../../data/rooms';
import * as Prop from '../../props';
import { masterLevel } from './maestras-kit';

/** Una vela con su llama, de `h` de alto, con la base en `y`. */
function wax(p: PixelBuffer, x: number, y: number, h = 2) {
  p.vline(x, y - h, h, P.white);
  p.set(x, y - h - 1, P.lemon);
  p.set(x, y - h - 2, P.gold);
}

/** Cadena de `n` filas. */
function links(p: PixelBuffer, x: number, y: number, n: number, light: string = P.amber) {
  for (let k = 0; k < n; k++) p.set(x, y + k, k % 2 ? light : P.black);
}

/** La luna y las estrellas del dormitorio, colgadas de hilos de oro. */
function moonLamp(): PixelBuffer {
  return Prop.piece(
    27,
    11,
    (p) => {
      for (let y = 1; y < 10; y++)
        for (let x = 8; x < 19; x++) {
          const d = Math.hypot(x + 0.5 - 13, y + 0.5 - 5.5);
          const inner = Math.hypot(x + 0.5 - 15.6, y + 0.5 - 4) < 3.7;
          if (d < 4.9 && !inner) p.set(x, y, d > 4 ? P.amber : x < 11 ? P.lemon : P.gold);
        }
      p.set(13, 0, P.amber);
      // La estrella que arde en el hueco de la luna y otras dos a los lados.
      for (const [x, y, n] of [
        [16, 4, 0],
        [4, 5, 5],
        [23, 6, 6],
        [1, 2, 2],
        [26, 2, 2],
      ] as const) {
        p.vline(x, 0, n, P.amber);
        p.set(x, y, P.white);
        if (n === 2) continue;
        p.hline(x - 1, y, 3, P.lemon);
        p.vline(x, y - 1, 3, P.lemon);
        p.set(x, y, P.white);
      }
    },
    'none',
  );
}

/** La rueda de cobre de la cocina, con sus velas y los cazos y las hierbas que cuelgan. */
function copperWheel(): PixelBuffer {
  return Prop.piece(
    21,
    21,
    (p) => {
      links(p, 10, 0, 8);
      p.line(10, 7, 1, 11, P.amber);
      p.line(10, 7, 19, 11, P.amber);
      p.rect(0, 11, 21, 3, P.amber);
      p.hline(0, 11, 21, P.gold);
      p.hline(0, 13, 21, P.rust);
      for (let x = 2; x < 20; x += 4) p.set(x, 12, P.rust);
      for (const x of [1, 6, 14, 19]) wax(p, x, 11);
      // De la rueda cuelgan un cazo, un manojo de laurel y una ristra.
      p.vline(4, 14, 3, P.rust);
      p.rect(3, 17, 3, 3, P.brick);
      p.set(3, 17, P.gold);
      p.vline(10, 14, 6, P.forest);
      for (let k = 0; k < 5; k++) p.set(10 + (k % 2 ? 1 : -1), 15 + k, k % 2 ? P.lime : P.leaf);
      for (let k = 0; k < 3; k++) p.set(16 + (k % 2), 14 + k * 2, P.white);
      for (let k = 0; k < 3; k++) p.set(16 + ((k + 1) % 2), 15 + k * 2, P.sand);
    },
    'none',
  );
}

/** El aro de barrica de la bodega, con botellas encendidas de colores. */
function bottleRing(): PixelBuffer {
  return Prop.piece(
    21,
    21,
    (p) => {
      links(p, 10, 0, 7, P.steel);
      p.line(10, 6, 2, 10, P.steel);
      p.line(10, 6, 18, 10, P.steel);
      p.rect(0, 10, 21, 3, P.oak);
      p.hline(0, 10, 21, P.gold);
      p.hline(0, 12, 21, P.rust);
      (
        [
          [1, 13, P.leaf, P.lime],
          [6, 15, P.amber, P.lemon],
          [12, 16, P.red, P.coral],
          [17, 13, P.leaf, P.lime],
        ] as const
      ).forEach(([x, y, c, l]) => {
        p.vline(x + 1, 12, y - 12, P.slate);
        p.set(x + 1, y, P.tan);
        p.rect(x, y + 1, 3, 4, c);
        p.vline(x, y + 1, 4, l);
        p.set(x + 1, y + 3, P.white);
      });
    },
    'none',
  );
}

/** La araña de gemas del tesoro: dos pisos de oro y lágrimas de cristal. */
function gemLamp(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 5, P.gold);
      p.hline(6, 6, 9, P.gold);
      p.hline(7, 7, 7, P.amber);
      for (const x of [6, 14]) wax(p, x, 6);
      p.vline(10, 5, 9, P.gold);
      p.hline(0, 12, 21, P.gold);
      p.hline(1, 13, 19, P.amber);
      p.set(0, 11, P.gold);
      p.set(20, 11, P.gold);
      for (const x of [1, 5, 15, 19]) wax(p, x, 12);
      const drop = [P.cyan, P.coral, P.lime, P.cyan, P.coral, P.lime, P.cyan];
      drop.forEach((c, k) => {
        const x = 1 + k * 3;
        const n = 2 + (3 - Math.abs(k - 3));
        p.vline(x, 14, n - 1, P.white);
        p.set(x, 13 + n, c);
      });
    },
    'none',
  );
}

/** La corona de espadas de la sala de armas. */
function swordCrown(): PixelBuffer {
  return Prop.piece(
    21,
    21,
    (p) => {
      links(p, 10, 0, 7, P.steel);
      p.line(10, 6, 1, 10, P.steel);
      p.line(10, 6, 19, 10, P.steel);
      p.rect(0, 10, 21, 3, P.slate);
      p.hline(0, 10, 21, P.fog);
      p.hline(0, 12, 21, P.navy);
      for (let x = 2; x < 20; x += 4) p.set(x, 11, P.gold);
      for (const x of [1, 7, 13, 19]) wax(p, x, 10);
      // Espadas colgadas con la punta hacia abajo.
      for (const [x, n] of [
        [4, 5],
        [10, 7],
        [16, 5],
      ] as const) {
        p.hline(x - 1, 13, 3, P.gold);
        p.vline(x, 14, n, P.mist);
        p.set(x, 14 + n - 1, P.white);
      }
    },
    'none',
  );
}

/** La cornamenta de la galería de tiro: dos astas de ciervo con una vela en cada punta. */
function antlerLamp(): PixelBuffer {
  return Prop.piece(
    21,
    18,
    (p) => {
      links(p, 10, 0, 12, P.leaf);
      for (const d of [-1, 1]) {
        const x = (n: number) => 10 + d * n;
        p.line(x(1), 14, x(6), 13, P.tan);
        p.line(x(6), 13, x(9), 8, P.tan);
        p.line(x(4), 13, x(5), 8, P.sand);
        p.line(x(1), 15, x(6), 14, P.clay);
        p.set(x(10), 7, P.sand);
        for (const [n, y] of [
          [9, 7],
          [5, 7],
        ] as const)
          wax(p, x(n), y);
      }
      // El nudo de cuero y una piña.
      p.rect(9, 13, 3, 3, P.umber);
      p.hline(9, 13, 3, P.oak);
      p.rect(9, 16, 3, 1, P.leaf);
      p.set(10, 17, P.lime);
    },
    'none',
  );
}

/** La esfera armilar de la biblioteca, con un sol encendido dentro. */
function armillary(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 4, P.gold);
      const ring = (rx: number, ry: number, tilt: number, c: string) => {
        for (let a = 0; a < 72; a++) {
          const t = (a / 72) * Math.PI * 2;
          const [u, v] = [Math.cos(t) * rx, Math.sin(t) * ry];
          p.set(
            Math.round(10 + u * Math.cos(tilt) - v * Math.sin(tilt)),
            Math.round(11.5 + u * Math.sin(tilt) + v * Math.cos(tilt)),
            c,
          );
        }
      };
      ring(7.6, 7.6, 0, P.amber);
      ring(9.6, 2.6, -0.35, P.gold);
      ring(7.4, 2, 0.75, P.rust);
      p.ellipse(10.5, 12, 3, 3, P.gold);
      p.ellipse(10.5, 12, 2, 2, P.lemon);
      p.rect(10, 11, 1, 1, P.white);
      p.set(2, 14, P.cyan);
      p.set(18, 8, P.coral);
    },
    'none',
  );
}

// ---------- Las de las salas que acaban en el 4 ----------

/** Aro visto un poco desde abajo: la elipse de `rx × ry` con el canto claro delante. */
function hoop(
  p: PixelBuffer,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  c: readonly string[],
) {
  for (let a = 0; a < 96; a++) {
    const t = (a / 96) * Math.PI * 2;
    const front = Math.sin(t) > 0;
    p.set(
      Math.round(cx + Math.cos(t) * rx),
      Math.round(cy + Math.sin(t) * ry),
      front ? c[1]! : c[0]!,
    );
  }
}

/** Lámpara baja de brazos: la barra con sus velas y lo que cuelga de ella (`extra`). */
const lowLamp = (
  w: number,
  bar: readonly [string, string],
  candles: number,
  extra: (p: PixelBuffer, mid: number) => void,
) =>
  Prop.piece(
    w,
    11,
    (p) => {
      const mid = Math.floor(w / 2);
      links(p, mid, 0, 6, bar[0]);
      p.hline(1, 6, w - 2, bar[0]);
      p.hline(2, 7, w - 4, bar[1]);
      for (let k = 0; k < candles; k++) {
        const x = Math.round(1 + (k * (w - 3)) / (candles - 1));
        if (x !== mid) wax(p, x, 6);
      }
      extra(p, mid);
    },
    'none',
  );

/** Recibidor: la corona del gremio, con los escudos colgando. */
function guildCrown(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 4);
      p.line(10, 4, 2, 10, P.amber);
      p.line(10, 4, 18, 10, P.amber);
      hoop(p, 10, 11, 9, 2.4, [P.rust, P.gold]);
      hoop(p, 10, 12, 9, 2.4, [P.rust, P.amber]);
      for (const x of [2, 6, 10, 14, 18]) wax(p, x, x === 10 ? 13 : 11, 3);
      for (const [x, c] of [
        [3, P.red],
        [9, P.gold],
        [15, P.sky],
      ] as const) {
        p.rect(x, 15, 3, 3, c);
        p.set(x + 1, 18, c);
        p.set(x + 1, 16, P.white);
      }
    },
    'none',
  );
}

/** Enfermería: tres campanillas de cristal con luz, y hojas. */
const bellFlowers = () =>
  lowLamp(27, [P.leaf, P.forest], 2, (p, mid) => {
    for (const x of [4, mid - 1, 21]) {
      p.rect(x, 7, 3, 3, P.white);
      p.hline(x - 1, 10, 5, P.lemon);
      p.set(x + 1, 9, P.gold);
    }
    for (const x of [2, 8, 10, 16, 18, 24]) p.set(x, 5, P.lime);
  });

/** Capilla: la corona de luz, de oro, con los rayos y la cruz. */
const haloLamp = () =>
  lowLamp(29, [P.lemon, P.amber], 7, (p, mid) => {
    for (let x = 2; x < 27; x += 3) p.set(x, 8, P.gold);
    p.vline(mid, 7, 4, P.gold);
    p.hline(mid - 1, 9, 3, P.white);
    p.set(7, 9, P.red);
    p.set(21, 9, P.sky);
  });

/** Mapas: la rueda del timón. */
const helmLamp = () =>
  lowLamp(27, [P.oak, P.bark], 4, (p, mid) => {
    hoop(p, mid, 6, 5, 4, [P.gold, P.gold]);
    hoop(p, mid, 6, 2, 1.6, [P.lemon, P.lemon]);
    for (const [dx, dy] of [
      [0, 1],
      [1, 0.7],
      [1, 0],
      [-1, 0.7],
      [-1, 0],
    ] as const)
      p.line(mid, 6, Math.round(mid + dx * 6), Math.round(6 + dy * 4), P.clay);
    p.set(mid, 6, P.lemon);
  });

/** Armería: escudos por delante y puntas de lanza hacia abajo. */
const shieldLamp = () =>
  lowLamp(27, [P.fog, P.steel], 5, (p, mid) => {
    p.ellipse(mid + 0.5, 7, 3, 3, P.gold);
    p.ellipse(mid + 0.5, 7, 1.8, 1.8, P.red);
    p.set(mid, 6, P.white);
    for (const x of [3, 8, 18, 23]) {
      p.vline(x, 8, 2, P.mist);
      p.set(x, 10, P.white);
    }
  });

/** Veteranos: dos cuernos de beber de punta a punta. */
const hornLamp = () =>
  lowLamp(29, [P.gold, P.rust], 6, (p, mid) => {
    for (const d of [-1, 1])
      for (let k = 2; k < 13; k++) {
        const y = 9 - Math.round((k / 12) ** 2 * 4);
        p.vline(
          mid + d * k,
          y - (k < 5 ? 1 : 0),
          k < 5 ? 3 : 2,
          k < 4 ? P.gold : k % 2 ? P.sand : P.tan,
        );
      }
    p.rect(mid - 1, 7, 3, 3, P.red);
    p.set(mid, 8, P.lemon);
  });

/** Servicio: los corazones y las flores pintados en la rueda del carro. */
const heartLamp = () =>
  lowLamp(27, [P.white, P.tan], 4, (p, mid) => {
    for (const [x, c] of [
      [4, P.red],
      [mid - 1, P.ocean],
      [20, P.red],
    ] as const) {
      p.set(x, 8, c);
      p.set(x + 2, 8, c);
      p.hline(x, 9, 3, c);
      p.set(x + 1, 10, c);
    }
    for (const x of [9, 17]) p.rect(x, 8, 2, 2, P.leaf);
  });

/** Forja: el crisol colgado de cadenas, lleno de metal fundido que gotea. */
function crucible(): PixelBuffer {
  return Prop.piece(
    19,
    21,
    (p) => {
      p.line(9, 0, 2, 9, P.steel);
      p.line(9, 0, 16, 9, P.steel);
      p.ellipse(9.5, 12, 8, 6.5, P.navy);
      p.ellipse(8, 12, 4, 4, P.slate);
      p.rect(1, 8, 17, 2, P.amber);
      p.hline(1, 8, 17, P.gold);
      p.hline(2, 7, 15, P.orange);
      p.hline(4, 6, 11, P.lemon);
      p.hline(5, 12, 9, P.orange);
      for (const x of [5, 9, 13]) p.vline(x, 11, 3, P.lemon);
      p.vline(9, 18, 3, P.orange);
      p.set(9, 20, P.lemon);
    },
    'none',
  );
}

/** Despensa: la rueda de carro con ristras y calabazas huecas encendidas. */
function harvestWheel(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 5);
      p.line(10, 5, 1, 9, P.oak);
      p.line(10, 5, 19, 9, P.oak);
      hoop(p, 10, 10, 9.5, 2, [P.bark, P.clay]);
      hoop(p, 10, 11, 9.5, 2, [P.bark, P.oak]);
      for (const x of [2, 15]) {
        p.ellipse(x + 2, 15, 2.8, 2.4, P.orange);
        p.set(x + 1, 14, P.lemon);
        p.set(x + 3, 14, P.lemon);
        p.hline(x + 1, 16, 3, P.lemon);
        p.set(x + 2, 12, P.leaf);
      }
      p.vline(10, 13, 6, P.leaf);
      for (const y of [13, 15, 17]) p.rect(9, y, 3, 1, P.red);
      wax(p, 6, 11);
      wax(p, 14, 11);
    },
    'none',
  );
}

/** Sastrería: dos bobinas de oro con el hilo de colores y perlas. */
function spoolLamp(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 4);
      p.rect(6, 4, 9, 2, P.gold);
      p.rect(7, 6, 7, 6, P.rose);
      for (const [y, c] of [
        [7, P.coral],
        [9, P.white],
        [10, P.sky],
      ] as const)
        p.hline(7, y, 7, c);
      p.rect(4, 12, 13, 2, P.gold);
      p.hline(4, 13, 13, P.amber);
      for (const [x, y] of [
        [1, 12],
        [19, 12],
      ] as const) {
        p.line(10, 13, x, y, P.amber);
        wax(p, x, y, 3);
      }
      wax(p, 5, 12, 3);
      wax(p, 15, 12, 3);
      for (let x = 2; x < 19; x += 2)
        p.set(x, 15 + Math.round(Math.sin((x / 20) * Math.PI) * 3), P.white);
      p.vline(10, 14, 3, P.gold);
    },
    'none',
  );
}

/** Alquimia: tres matraces encendidos, cada uno de un color, colgados de un aro de oro. */
function flaskLamp(): PixelBuffer {
  return Prop.piece(
    21,
    21,
    (p) => {
      links(p, 10, 0, 4);
      hoop(p, 10, 5, 7, 1.6, [P.rust, P.gold]);
      for (const [x, y, a, b] of [
        [3, 12, P.lime, P.lemon],
        [10, 16, P.cyan, P.white],
        [17, 12, P.rose, P.coral],
      ] as const) {
        p.vline(x, 6, y - 8, P.amber);
        p.rect(x - 1, y - 4, 2, 2, P.mist);
        p.ellipse(x, y, 3, 3, P.mist);
        p.ellipse(x, y + 0.4, 2.2, 2, a);
        p.rect(x - 1, y - 1, 2, 1, b);
      }
    },
    'none',
  );
}

/** Pintor: la paleta grande, con los pegotes que alumbran y las brochas colgando. */
function paletteLamp(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 4);
      p.ellipse(10.5, 9, 10, 5, P.clay);
      p.ellipse(10.5, 8.5, 9.4, 4.4, P.tan);
      p.ellipse(15, 11, 1.6, 1.2, P.bark);
      for (const [x, y, c] of [
        [3, 7, P.red],
        [7, 5, P.orange],
        [12, 5, P.lemon],
        [16, 7, P.lime],
        [4, 10, P.sky],
        [9, 11, P.rose],
      ] as const) {
        p.rect(x, y, 2, 2, c);
        p.set(x, y, P.white);
      }
      for (const [x, c] of [
        [5, P.red],
        [10, P.sky],
        [15, P.lemon],
      ] as const) {
        p.vline(x, 13, 3, P.oak);
        p.set(x, 16, P.mist);
        p.vline(x, 17, 2, c);
      }
    },
    'none',
  );
}

/** Almacén: el gancho de la grúa con su polea y tres faroles de hierro. */
function craneLamp(): PixelBuffer {
  return Prop.piece(
    21,
    20,
    (p) => {
      links(p, 10, 0, 4, P.steel);
      p.ellipse(10.5, 6, 3.4, 3.4, P.slate);
      p.ellipse(10.5, 6, 2, 2, P.gold);
      p.rect(1, 9, 19, 2, P.steel);
      p.hline(1, 9, 19, P.mist);
      for (const x of [1, 15]) {
        p.rect(x, 12, 5, 6, P.navy);
        p.hline(x, 11, 5, P.gold);
        p.rect(x + 1, 13, 3, 4, P.gold);
        p.vline(x + 2, 13, 3, P.lemon);
        p.hline(x, 17, 5, P.steel);
      }
      p.vline(10, 11, 4, P.fog);
      p.hline(8, 18, 4, P.fog);
      p.vline(12, 15, 3, P.fog);
      p.set(11, 14, P.fog);
      p.set(7, 17, P.white);
    },
    'none',
  );
}

const LAMPS: Partial<Record<RoomType, () => PixelBuffer>> = {
  dormitorio: moonLamp,
  cocina: copperWheel,
  bodega: bottleRing,
  tesoro: gemLamp,
  armas: swordCrown,
  tiro: antlerLamp,
  biblioteca: armillary,
  recibidor: guildCrown,
  enfermeria: bellFlowers,
  capilla: haloLamp,
  mapas: helmLamp,
  armeria: shieldLamp,
  forja: crucible,
  veteranos: hornLamp,
  servicio: heartLamp,
  despensa: harvestWheel,
  sastreria: spoolLamp,
  alquimia: flaskLamp,
  pintor: paletteLamp,
  almacen: craneLamp,
};

/** La lámpara de la obra maestra de esa sala, si la tiene. */
export const grandLamp = (type: RoomType, level: number): PixelBuffer | undefined =>
  level >= masterLevel(type) ? LAMPS[type]?.() : undefined;
