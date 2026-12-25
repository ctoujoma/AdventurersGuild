/**
 * Lo de cada nodo del árbol, para la ficha del héroe («Habilidades») y la ventana de El Roble: su
 * color (`tonoDe`, `hex`), icono, nombre, texto, recarga, cómo está para un héroe (`estadoDe`) y
 * la ficha que lo dibuja (`Ficha`: la forma dice el tipo, la barra el color y el marco el estado).
 */
import { RITMO } from '../core/combat';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { ATK_ICON, FAMILY_HEX, RESP_ICON, type IconId } from '../art/intenciones';
import { falta, puede, llegado, visible, type ArbolState, type Nodo } from '../core/arboles';
import {
  ATAQUES,
  RESPUESTAS,
  type AtaqueId,
  type KitPelea,
  type PasivaId,
  type RespuestaId,
} from '../core/clases';
import type { Hero } from '../core/model';
import { armaDe, type ArmaId } from '../core/armas';
import { hilosDe, type ArmaReal } from '../data/hilos';
import { rackIcon } from '../art/items';
import { Icon } from './icons';
import type { ColorR3 } from '../core/movimientos';
import { bufferCanvas } from '../art/canvas';
import type { PixelBuffer } from '../art/pixel';
import { t } from '../textos';
import { GESTOS } from '../world/visor/gestos';
import { pintaFicha, type Forma, type Piel, type Tinte } from './arbolArte';
import { PixIcon } from './PixIcon';

/** El color de un nodo: el del gesto de un especial o el de lo que para una reacción. */
export type Tono = Exclude<ColorR3, 'negro'> | 'gris';
export const TONOS: Tono[] = ['rojo', 'naranja', 'azul', 'verde', 'morado', 'amarillo'];

const tonoAtk = (a: AtaqueId): Tono => {
  const c = GESTOS[a]?.color;
  return c && c !== 'negro' ? c : 'gris';
};
export function tonoDe(n: Nodo): Tono {
  if (n.k === 'especial') return tonoAtk(n.ataque);
  if (n.k === 'reaccion') return RESPUESTAS[n.respuesta].color;
  return 'gris';
}
export const hex = (c: Tono) => FAMILY_HEX[c === 'gris' ? 'golpe' : c];

const PASIVA_ICON: Record<PasivaId, IconId> = {
  aguanta: 'aguanta',
  esquiva: 'esquivar',
  area: 'furia',
  cura: 'cura',
  lejos: 'certero',
};
const esResp = (id: string): id is RespuestaId => id in RESPUESTAS;
const iconDe = (id: AtaqueId | RespuestaId): IconId =>
  esResp(id) ? RESP_ICON[id] : ATK_ICON[id as AtaqueId];

const nombreArma = (a: ArmaId) => t(`peleas.armas.nombre.${a}`);
/** El dibujo de una maestría: su arma, como en el tablero de la armería. */
export const arteArma = (a: ArmaReal) => rackIcon('espada', 0, 0, hilosDe(a)[0]!);

export function iconoNodo(n: Nodo): IconId | null {
  switch (n.k) {
    case 'especial':
      return ATK_ICON[n.ataque];
    case 'reaccion':
      return RESP_ICON[n.respuesta];
    case 'mejora':
      return iconDe(n.de);
    case 'pasiva':
      return PASIVA_ICON[n.pasiva];
    // (La maestría lleva el dibujo de su arma: `arteDe`.)
    case 'maestria':
    case 'pronto':
      return null;
  }
}

const nombreDe = (id: AtaqueId | RespuestaId) =>
  t(esResp(id) ? `peleas.respuestas.${id}.nombre` : `peleas.habilidades.${id}.nombre`);

/** El nombre corto (en las listas y el árbol). */
export function nombreNodo(n: Nodo): string {
  switch (n.k) {
    case 'pasiva':
      return t(`peleas.pasivas.${n.pasiva}.nombre`);
    case 'especial':
      return t(`peleas.habilidades.${n.ataque}.nombre`);
    case 'reaccion':
      return t(`peleas.respuestas.${n.respuesta}.nombre`);
    case 'mejora':
      return t('ficha.habilidades.mejora', { nombre: nombreDe(n.de) });
    case 'maestria':
      return n.efecto
        ? t(`peleas.maestrias.${n.efecto}.nombre`)
        : t('peleas.maestrias.manejo.nombre', { arma: nombreArma(n.arma) });
    case 'pronto':
      return t('ficha.habilidades.tipo.pronto');
  }
}

export function textoNodo(n: Nodo): string {
  switch (n.k) {
    case 'pasiva':
      return t(`peleas.pasivas.${n.pasiva}.texto`);
    case 'especial':
      return t(`peleas.ataques.${n.ataque}`);
    case 'reaccion':
      return t(`peleas.respuestas.${n.respuesta}.texto`);
    case 'mejora':
      return t('ficha.habilidades.mejora_texto', { nombre: nombreDe(n.de) });
    case 'maestria':
      return n.efecto
        ? t(`peleas.maestrias.${n.efecto}.texto`, { arma: nombreArma(n.arma) })
        : t('peleas.maestrias.manejo.texto', { arma: nombreArma(n.arma) });
    case 'pronto':
      return t('ficha.habilidades.pronto_texto');
  }
}

/**
 * Cómo está un nodo para este héroe. `oculto`: nadie de la clase ha llegado a su nivel (el gremio
 * no lo ve); `nivel`: el gremio lo ve, pero este héroe aún no tiene el nivel.
 */
export type Estado =
  'lleva' | 'abierto' | 'rama' | 'inv' | 'nivel' | 'oculto' | 'secreto' | 'pronto';

/** Si sale «?» (sin nombre): secreto sin pergamino o sin descubrir. */
export const tapado = (e: Estado | 'hueco') => e === 'secreto' || e === 'oculto';

/** El nombre y el texto, con el «?» si está tapado. */
export function nomTapado(n: Nodo, e: Estado): string {
  if (e === 'secreto') return t('ficha.habilidades.secreto');
  if (e === 'oculto') return t('ficha.habilidades.oculto');
  return nombreNodo(n);
}
export function txTapado(n: Nodo, e: Estado): string {
  if (e === 'secreto') return t('ficha.habilidades.secreto_texto');
  if (e === 'oculto') return t('ficha.habilidades.oculto_texto', { n: n.nivel });
  return textoNodo(n);
}

export function estadoDe(n: Nodo, h: Hero, k: KitPelea, st?: ArbolState): Estado {
  if (n.k === 'pronto') return 'pronto';
  if (n.k === 'pasiva') return 'lleva';
  if (!llegado(n, st) && h.lvl < n.nivel) return 'oculto';
  if (!visible(n, st)) return 'secreto';
  if (n.k === 'especial' && (n.ataque === k.ataque || n.ataque === k.ataque2)) return 'lleva';
  if (n.k === 'reaccion' && n.respuesta === k.respuesta) return 'lleva';
  if (n.rama && k.rama && n.rama !== k.rama) return 'rama';
  const q = { cls: h.cls, lvl: h.lvl, rama: k.rama };
  if (puede(n, q, st)) {
    // La maestría se pone sola: la del arma que lleva.
    const suya = n.k === 'maestria' && n.arma === armaDe(h, h.worn?.arma).arma;
    return n.k === 'mejora' || suya ? 'lleva' : 'abierto';
  }
  const f = falta(n, q, st);
  if (f.some((r) => r.k === 'investigado' || r.k === 'pergamino')) return 'inv';
  if (f.some((r) => r.k === 'nivel')) return 'nivel';
  return 'rama';
}

const FORMAS: Record<Nodo['k'], Forma> = {
  especial: 'E',
  reaccion: 'R',
  mejora: 'M',
  pasiva: 'P',
  maestria: 'A',
  pronto: 'E',
};
const MARCA: Partial<Record<EstadoFicha, IconId>> = {
  inv: 'matraz',
  nivel: 'candado',
  oculto: 'candado',
  lleva: 'hecho',
  secreto: 'rollo',
};
/** Los de un nodo, el de una ranura vacía y los de la sala (en marcha y en espera). */
export type EstadoFicha = Estado | 'hueco' | 'curso' | 'cola';
const TINTE: Record<EstadoFicha, Tinte> = {
  lleva: 'hecho',
  curso: 'activo',
  cola: 'activo',
  abierto: 'puede',
  rama: 'no',
  inv: 'no',
  nivel: 'no',
  oculto: 'no',
  secreto: 'no',
  pronto: 'vacio',
  hueco: 'vacio',
};

/** El acabado del árbol y sus fichas, según el estilo de la interfaz. */
export const pielDe = (): Piel =>
  document.documentElement.dataset.estilo === 'cristal' ? 'vivo' : 'codice';

/** Un dibujo en un lienzo, a `k` píxeles de lienzo por cada uno suyo. */
export function enLienzo(cv: HTMLCanvasElement, b: PixelBuffer, k = 1): void {
  const base = bufferCanvas(b);
  cv.width = b.w * k;
  cv.height = b.h * k;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(base, 0, 0, cv.width, cv.height);
}

/** Una ficha, con relieve: la forma dice el tipo, la banda el color y el marco el estado. */
export function Ficha({
  n,
  e,
  sola,
  hueco,
  savia,
}: {
  n?: Nodo;
  e: EstadoFicha;
  /** Sin la marca de estado (en las ranuras y la línea de la ficha). */
  sola?: boolean;
  /** Una ranura vacía: su forma y lo que pinta dentro. */
  hueco?: { forma: 'E' | 'R' | 'A'; icono?: IconId; arma?: ArmaReal };
  /** Lo que lleva investigado (0–1): se llena de savia. */
  savia?: number;
}) {
  const tapa = e === 'oculto' || e === 'secreto';
  const forma = hueco ? hueco.forma : tapa ? 'S' : FORMAS[n!.k];
  // Sin descubrir, ni su color se sabe.
  const color = hex(n && !tapa ? tonoDe(n) : 'gris');
  const icono =
    (hueco ? hueco.icono : tapa ? 'duda' : e === 'pronto' ? null : iconoNodo(n!)) ?? null;
  const banda = (forma === 'E' || forma === 'R') && !hueco && e !== 'pronto';
  const arma = hueco ? hueco.arma : !tapa && n?.k === 'maestria' ? n.arma : undefined;
  const piel = pielDe();
  // De píxel en píxel de la ficha: no se repinta en cada paso del reloj.
  const lleno = savia === undefined ? undefined : Math.round(savia * 18) / 18;
  const marca = MARCA[e];
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const b = pintaFicha(
      {
        forma,
        tinte: TINTE[e],
        color,
        icono,
        ...(arma ? { arte: arteArma(arma) } : {}),
        banda,
        ...(lleno === undefined ? {} : { savia: lleno }),
      },
      piel,
    );
    enLienzo(ref.current!, b, Math.min(3, Math.max(1, Math.round(devicePixelRatio || 1))));
  }, [forma, e, color, icono, arma, banda, lleno, piel]);
  return (
    <span class={`hf hf-${forma} he-${e}`}>
      <canvas ref={ref} aria-hidden="true" />
      {forma === 'M' && (
        <b class="hf-mas">
          <PixIcon id="mas" color="var(--white)" size={11} />
        </b>
      )}
      {n?.k === 'maestria' && n.efecto && !tapa && (
        <b class="hf-mas">
          <Icon name="star" size={12} />
        </b>
      )}
      {marca && !sola && (
        <b class="hf-mk">
          <PixIcon id={marca} color="var(--white)" size={11} />
        </b>
      )}
    </span>
  );
}

/** Lo que tarda en recargar, en segundos de verdad (el reloj de la pelea va más lento, `RITMO`). */
export const recargaDe = (n: Nodo, menos = 0): number | null => {
  const s =
    n.k === 'especial'
      ? ATAQUES[n.ataque].every
      : n.k === 'reaccion'
        ? RESPUESTAS[n.respuesta].every
        : null;
  return s === null ? null : Math.round((s - menos) * RITMO);
};
