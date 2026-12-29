/**
 * Las reacciones de los héroes en la pelea (4c, con Beta): cómo se mueven quien para, el enemigo
 * parado y, si hace falta, el grupo; el dibujo de cada una, en `vfx-reacciones.ts`. Como los
 * gestos de los especiales (`gestos.ts`), con el enemigo a la derecha; `espejo` les da la vuelta.
 *
 * El motor corta el movimiento del enemigo en el momento de parar; el visor va unas décimas detrás,
 * así que el gesto empieza `pega` segundos antes: se ve venir el golpe y cómo se para.
 */
import type { RespuestaId } from '../../core/clases';
import { RESPUESTAS } from '../../core/clases';
import type { Actor, Actores, Puesto } from './galeria';
import { CONTACTO, entre, suave, tramo, vaYVuelve, type Gesto, type Sitio } from './gestos';
import type { Fx } from './vfx';
import type { FxReaccion } from './vfx-reacciones';
import type { WeaponId } from '../weapons';

/** Lo que tarda en llegar lo que venía (s). */
const PEGA = 0.25;
/** Cuándo salta de vuelta el de la Zancadilla. */
const SALTA = 0.66;

/** El enemigo se lanza hasta quien lo para (a `hasta` px del héroe) y sale rebotado. */
const embiste = (u: number, d: Sitio, hasta = 0, rebota = 1): Actor => {
  const corre = Math.min(90, Math.max(0, d.dist - hasta - CONTACTO));
  if (u < PEGA)
    return { foe: 'strike', u: 0.2, dx: -Math.round(corre * tramo(u, 0.02, PEGA) ** 1.6) };
  const v = tramo(u, PEGA, PEGA + 0.4);
  return entre(u, PEGA, 1)
    ? { foe: 'hurt', dx: Math.round(-corre * (1 - suave(v)) + 9 * rebota * Math.sin(v * Math.PI)) }
    : {};
};
/** El enemigo suelta lo suyo (un tiro, una oleada) desde donde está. */
const suelta = (u: number, duele = false): Actor =>
  u < PEGA ? { foe: 'strike', u: 0.4 } : duele && entre(u, PEGA, 0.9) ? { foe: 'hurt' } : {};
/** Se queda cortado: da un paso atrás. */
const cortado = (u: number, t0 = PEGA, d = 7, dura = 0.6): Actor =>
  entre(u, t0, t0 + dura)
    ? { foe: 'hurt', dx: Math.round(d * (1 - tramo(u, t0, t0 + dura)) ** 0.5) }
    : {};
const llega = (d: Sitio) => Math.max(0, d.dist - CONTACTO);

/** Lo que cambia de una a otra: el arma con que se enseña, lo que dura y cómo se mueven. */
type Movimiento = {
  arma: WeaponId;
  dura?: number;
  accion: (u: number, d: Sitio) => Actores;
};

const MOVIMIENTOS: Readonly<Record<RespuestaId, Movimiento>> = {
  // ---------------- Rojo ----------------
  interponerse: {
    arma: 'espada',
    accion: (u, d) => {
      // Delante del suyo (si iba a por él, un paso al frente).
      const al = d.al ? d.al + 15 : 8;
      return {
        heroe: {
          dx: Math.round(vaYVuelve(u, 0, 0.17, 0.75, 1, al)) - (entre(u, PEGA, 0.4) ? 3 : 0),
          pose: u < 0.15 ? 'thrust' : u < 0.7 ? 'up' : 'ready',
        },
        enemigo: embiste(u, d, al, 1.5),
        tiembla: entre(u, PEGA, 0.42) ? 3 : 0,
      };
    },
  },
  esquivar: {
    arma: 'daga',
    dura: 1.25,
    accion: (u, d) => ({
      heroe:
        u < 0.5
          ? {
              dx: -Math.round(17 * suave(tramo(u, 0.08, 0.26))),
              dy: -Math.round(9 * Math.sin(tramo(u, 0.08, 0.3) * Math.PI)),
              pose: 'windup',
            }
          : u < 0.95
            ? {
                dx: Math.round(
                  -17 + (17 + Math.max(0, llega(d) - 10)) * suave(tramo(u, 0.48, 0.6)),
                ),
                pose: 'thrust',
              }
            : { dx: Math.round(Math.max(0, llega(d) - 10) * (1 - suave(tramo(u, 0.95, 1.2)))) },
      enemigo:
        u < 0.6
          ? {
              foe: 'strike',
              u: 0.4,
              dx: -Math.round(
                Math.min(90, llega(d)) * (tramo(u, 0.02, PEGA) ** 1.6 - suave(tramo(u, 0.4, 0.6))),
              ),
            }
          : cortado(u, 0.6, 11, 0.6),
      tiembla: entre(u, 0.6, 0.76) ? 3 : 0,
    }),
  },
  escudo_fe: {
    arma: 'baston',
    accion: (u, d) => ({
      heroe: { pose: u < 0.75 ? 'up' : 'ready', dy: u < 0.2 ? -1 : 0 },
      enemigo: embiste(u, d, (d.al ?? 0) + 15, 1.2),
      tiembla: entre(u, PEGA, 0.38) ? 2 : 0,
    }),
  },
  paso_atras: {
    arma: 'arco',
    accion: (u, d) => ({
      heroe: {
        dx: -Math.round(vaYVuelve(u, 0.06, 0.26, 1, 1.18, 18)),
        dy: -Math.round(8 * Math.sin(tramo(u, 0.06, 0.28) * Math.PI)),
        pose: u < 0.4 ? 'ready' : 'thrust',
        tensa: tramo(u, 0.42, 0.85),
      },
      enemigo:
        u < 0.7
          ? {
              foe: 'strike',
              u: 0.4,
              dx: -Math.round(
                Math.min(90, llega(d)) * (tramo(u, 0.02, PEGA) ** 1.6 - suave(tramo(u, 0.45, 0.7))),
              ),
            }
          : {},
    }),
  },
  muro_llamas: {
    arma: 'baston',
    accion: (u, d) => ({
      heroe: { pose: u < 0.1 ? 'windup' : u < 0.8 ? 'strike' : 'ready' },
      enemigo: embiste(u, d, ((d.al ?? 0) + d.dist) / 2 + 4 - CONTACTO / 2, 1),
      tiembla: entre(u, PEGA, 0.36) ? 2 : 0,
    }),
  },
  // ---------------- Naranja ----------------
  desviar: {
    arma: 'espada',
    accion: (u) => ({
      heroe: { dx: entre(u, 0.16, 0.4) ? 2 : 0, pose: entre(u, 0.12, 0.7) ? 'up' : 'ready' },
      enemigo: suelta(u),
      tiembla: entre(u, PEGA, 0.33) ? 1 : 0,
    }),
  },
  rodar: {
    arma: 'arco',
    accion: (u) => ({
      heroe: {
        dx: Math.round(vaYVuelve(u, 0.04, 0.42, 0.95, 1.18, 22)),
        // Una vuelta entera, a saltos de 45º (se ve rodar, no patinar).
        ...(entre(u, 0.06, 0.42) ? { vuelta: 45 * Math.ceil(tramo(u, 0.06, 0.42) * 7) } : {}),
        pose: u < 0.5 ? 'windup' : 'ready',
      },
      enemigo: suelta(u),
    }),
  },
  parpadeo: {
    arma: 'baston',
    accion: (u) => ({
      heroe: {
        dx: entre(u, 0.2, 1.05) ? -15 : 0,
        oculto: entre(u, 0.2, 0.45),
        pose: u < 0.2 ? 'up' : 'ready',
      },
      enemigo: suelta(u),
    }),
  },
  al_vuelo: {
    arma: 'daga',
    accion: (u) => ({
      heroe: {
        dx: entre(u, 0.58, 0.8) ? 3 : 0,
        pose: u < 0.55 ? 'up' : u < 0.85 ? 'thrust' : 'ready',
      },
      enemigo: u < 0.75 ? suelta(u) : cortado(u, 0.75, 8, 0.4),
      tiembla: entre(u, 0.75, 0.88) ? 2 : 0,
    }),
  },
  // ---------------- Azul ----------------
  muro: {
    arma: 'espada',
    accion: (u) => ({
      heroe: {
        dx: Math.round(vaYVuelve(u, 0, 0.14, 0.95, 1.18, 6)) - (entre(u, PEGA, 0.38) ? 2 : 0),
        pose: u < 0.1 ? 'up' : u < 0.9 ? 'thrust' : 'ready',
      },
      enemigo: suelta(u),
      tiembla: entre(u, PEGA, 0.45) ? 3 : 0,
    }),
  },
  escudo_arcano: {
    arma: 'baston',
    accion: (u) => ({
      heroe: { pose: u < 1 ? 'up' : 'ready' },
      enemigo: suelta(u),
      tiembla: entre(u, PEGA, 0.4) ? 2 : 0,
    }),
  },
  egida: {
    arma: 'baston',
    accion: (u) => ({
      heroe: {
        pose: u < 0.95 ? 'up' : 'ready',
        dy: -Math.round(3 * Math.sin(tramo(u, 0, 0.95) * Math.PI)),
      },
      enemigo: suelta(u),
      tiembla: entre(u, PEGA, 0.4) ? 2 : 0,
    }),
  },
  cuerpo_tierra: {
    arma: 'arco',
    accion: (u) => {
      const abajo = (a: number, b: number): Actor =>
        entre(u, a, b)
          ? { vuelta: 90 }
          : entre(u, a - 0.07, a) || entre(u, b, b + 0.12)
            ? { pose: 'windup', dy: 2 }
            : {};
      return {
        heroe: u < 0.1 ? { pose: 'up' } : abajo(0.1, 0.85),
        grupo: abajo(0.14, 0.9),
        enemigo: suelta(u),
      };
    },
  },
  // ---------------- Verde ----------------
  purificar: {
    arma: 'baston',
    accion: (u) => ({ heroe: { pose: u < 0.9 ? 'up' : 'ready' }, enemigo: cortado(u, PEGA, 4) }),
  },
  antidoto: {
    arma: 'daga',
    dura: 1.35,
    accion: (u, d) => ({
      heroe: d.al
        ? { pose: u < 0.08 ? 'windup' : u < 0.35 ? 'thrust' : 'ready' }
        : { pose: u < 0.4 ? 'up' : 'ready' },
      enemigo: cortado(u, PEGA, 4),
    }),
  },
  hierbas: {
    arma: 'arco',
    dura: 1.25,
    accion: (u) => ({ heroe: { pose: u < 0.5 ? 'up' : 'ready' }, enemigo: cortado(u, PEGA, 4) }),
  },
  sudor_frio: {
    arma: 'hacha',
    accion: (u) => ({
      heroe: {
        dx: u < 0.45 ? (Math.floor(u * 26) % 2 ? 2 : -2) : 0,
        dy: entre(u, 0.47, 0.58) ? -2 : 0,
        pose: u < 0.45 ? 'windup' : u < 1.05 ? 'up' : 'ready',
      },
      enemigo: cortado(u, PEGA, 4),
      tiembla: entre(u, 0.47, 0.6) ? 2 : 0,
    }),
  },
  // ---------------- Morado ----------------
  romper: {
    arma: 'hacha',
    accion: (u) => ({
      heroe: {
        dx: u < PEGA ? (Math.floor(u * 30) % 2 ? 1 : -1) : 0,
        pose: u < PEGA ? 'windup' : u < 0.75 ? 'up' : 'ready',
      },
      enemigo: cortado(u, 0.5, 11, 0.7),
      tiembla: entre(u, PEGA, 0.45) ? 3 : 0,
    }),
  },
  contrahechizo: {
    arma: 'baston',
    dura: 1.3,
    accion: (u) => ({
      heroe: { pose: u < 0.38 ? 'up' : u < 0.7 ? 'strike' : 'ready' },
      enemigo:
        u < PEGA
          ? suelta(u)
          : entre(u, 0.59, 1.3)
            ? { foe: 'hurt', dx: Math.floor(u * 24) % 2 }
            : {},
      tiembla: entre(u, 0.59, 0.7) ? 2 : 0,
    }),
  },
  escapista: {
    arma: 'daga',
    accion: (u) => ({
      heroe: {
        dx:
          u < 0.22
            ? Math.floor(u * 30) % 2
              ? 1
              : -1
            : -Math.round(20 * (1 - suave(tramo(u, 1, 1.18)))),
        oculto: entre(u, 0.24, 0.55),
        pose: u < 0.24 ? 'up' : 'windup',
      },
      enemigo: cortado(u, PEGA, 3),
    }),
  },
  liberar: {
    arma: 'maza',
    dura: 1.35,
    accion: (u) => ({
      heroe: { pose: u < 0.17 ? 'up' : u < 0.55 ? 'strike' : 'ready' },
      enemigo: cortado(u, PEGA, 5),
    }),
  },
  // ---------------- Amarillo ----------------
  arremeter: {
    arma: 'escudo',
    accion: (u, d) => ({
      heroe: {
        dx: Math.round(vaYVuelve(u, 0.03, PEGA, 0.75, 1.05, llega(d) + 13)),
        pose: u < 0.6 ? 'thrust' : 'ready',
      },
      enemigo: cortado(u, PEGA, 13, 0.8),
      tiembla: entre(u, PEGA, 0.45) ? 3 : 0,
    }),
  },
  tiro_certero: {
    arma: 'arco',
    dura: 1.3,
    accion: (u) => ({
      heroe: {
        pose: u < 0.7 ? 'thrust' : 'ready',
        tensa: u < 0.15 ? 1 : 0,
        dx: entre(u, 0.15, 0.3) ? -1 : 0,
      },
      enemigo: cortado(u, PEGA, 9),
      tiembla: entre(u, PEGA, 0.36) ? 2 : 0,
    }),
  },
  disipar: {
    arma: 'baston',
    accion: (u) => ({
      heroe: { pose: u < 0.75 ? 'thrust' : 'ready' },
      enemigo: cortado(u, PEGA, 5),
    }),
  },
  silencio: {
    arma: 'baston',
    dura: 1.35,
    accion: (u) => ({
      heroe: { pose: u < 0.08 ? 'up' : u < 0.6 ? 'thrust' : 'ready' },
      enemigo: u < PEGA ? { foe: 'windup', u: 0.99 } : cortado(u, PEGA, 4),
      tiembla: entre(u, PEGA, 0.33) ? 1 : 0,
    }),
  },
  // Salta hasta él aunque esté detrás de los suyos, barre a ras de suelo y vuelve de otro salto.
  zancadilla: {
    arma: 'daga',
    dura: 1.2,
    accion: (u, d) => {
      const ida = tramo(u, 0, PEGA - 0.03);
      const vuelta = tramo(u, SALTA, SALTA + 0.34);
      const lejos = llega(d) + 12;
      const alto = 24 + Math.min(14, d.dist * 0.08);
      return {
        heroe: {
          dx: Math.round(lejos * (u < SALTA ? suave(ida) : 1 - suave(vuelta))),
          dy:
            ida < 1
              ? -Math.round(alto * Math.sin(ida * Math.PI))
              : u < SALTA
                ? 3
                : -Math.round(alto * 0.8 * Math.sin(vuelta * Math.PI)),
          pose: ida < 1 ? 'up' : u < SALTA ? 'thrust' : vuelta < 1 ? 'up' : 'ready',
        },
        enemigo: entre(u, PEGA, 0.9)
          ? { foe: 'hurt', dx: 4, dy: -Math.round(8 * Math.sin(tramo(u, PEGA, 0.55) * Math.PI)) }
          : {},
        tiembla: entre(u, PEGA, 0.36) || entre(u, 0.55, 0.66) ? 2 : 0,
      };
    },
  },
};

/** El dibujo de la reacción, con todo lo que necesita. */
const dibujo = (que: RespuestaId, p: Puesto, u: number): FxReaccion => ({
  k: 'reaccion',
  que,
  color: RESPUESTAS[que].color,
  x: p.enemigo.x,
  dir: 1,
  floor: p.floor,
  yo: p.heroe,
  malo: p.enemigo,
  al: p.segundo ?? p.heroe,
  grupo: p.grupo ?? [p.heroe],
  ...(p.otro ? { otro: p.otro } : {}),
  ...(p.magia ? { magia: true } : {}),
  u,
  t: u - PEGA,
  seed: 3,
});

/** Cada reacción, como un gesto más (sin aviso: sale en el momento). */
export const REACCIONES = Object.fromEntries(
  (Object.keys(MOVIMIENTOS) as RespuestaId[]).map((id): [RespuestaId, Gesto] => {
    const m = MOVIMIENTOS[id];
    /** Lo que se ve con lo que ya hay: el aturdido y, en las verdes, lo que quita. */
    const estado = (p: Puesto, u: number): Fx[] =>
      (id === 'romper' || id === 'arremeter') && u > 0.55
        ? [{ k: 'estado', estado: 'aturdido', spr: p.enemigo, t: u, seed: 1 }]
        : RESPUESTAS[id].color === 'verde' && u < PEGA + 0.12
          ? [{ k: 'estado', estado: 'veneno', spr: p.segundo ?? p.heroe, t: u, seed: 3 }]
          : id === 'zancadilla'
            ? [
                // El polvo de los saltos: donde sale, donde cae y al volver.
                { k: 'dust', x: p.heroe.x, y: p.floor, a: u / 0.35, w: 7 },
                { k: 'dust', x: p.enemigo.x - 14, y: p.floor, a: (u - PEGA) / 0.4, w: 9 },
                { k: 'dust', x: p.heroe.x, y: p.floor, a: (u - SALTA - 0.34) / 0.35, w: 6 },
              ]
            : [];
    return [
      id,
      {
        color: RESPUESTAS[id].color,
        aviso: 'rapido',
        arma: m.arma,
        pega: PEGA,
        ...(m.dura ? { dura: m.dura } : {}),
        accion: m.accion,
        fx: (p, u) => [dibujo(id, p, u), ...estado(p, u)],
      },
    ];
  }),
) as Record<RespuestaId, Gesto>;
