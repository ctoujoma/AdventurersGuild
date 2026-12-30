/**
 * Los grupos de varios jugadores, de pie en su sitio (con Beta): el paisaje del visor y, delante, los héroes que ha
 * puesto cada uno junto al letrero de su taberna, que sube cuando está listo. Quien entra da un salto. De lo que
 * no se sabe aún, la silueta. Debajo, una columna por grupo. La usan la expedición con amigos y la sala del duelo.
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { FEET_Y, SPRITE_H, generateLook, heroSprites } from '../art/heroes/hero';
import type { HeroLook, HeroMarks } from '../art/heroes/hero';
import { PixelBuffer } from '../art/pixel';
import type { Heading } from '../core/model';
import { CREST_COLORS, type CrestColor } from '../data/custom';
import { crestBoard } from '../world/props';
import { encuadre } from '../world/visor/encuadre';
import { Visor } from '../world/visor/escena';
import { escenaDe } from '../world/visor/galeria';
import { shadow } from '../world/visor/gente';
import { pack, unpack } from '../world/visor/luz';
import { luzKey, put, tinted } from '../world/visor/pintar';

export interface GrupoEscena {
  id: string;
  gente: readonly { id: string; look: HeroLook; marks?: HeroMarks }[];
  /** Cuántas siluetas, si no hay nadie que enseñar. */
  sombras?: number;
  /** El escudo de su taberna (sin él, sin letrero). */
  escudo?: readonly [color: string, simbolo: string] | undefined;
  /** Ya está: el letrero, en alto. */
  listo?: boolean;
  /** Lo celebran. */
  festeja?: boolean;
  pie: ComponentChildren;
}

/** Alto del cuadro (px de dibujo). */
const ALTO = 84;
/** Lo que dura el salto al entrar, y cada cuánto se pinta quieto y saltando (ms). */
const SALTO = 420;
const QUIETO = 250;
const VIVO = 60;
/** El ancho (px de pantalla) desde el que se dibuja más grande. */
const ANCHA = 600;

const letreros = new Map<string, PixelBuffer>();
function letrero([color, simbolo]: readonly [string, string]): PixelBuffer {
  const k = `${color}:${simbolo}`;
  let b = letreros.get(k);
  if (!b) {
    const c = CREST_COLORS[color as CrestColor] ?? CREST_COLORS.vino;
    letreros.set(k, (b = crestBoard(c.field, c.dark, simbolo || 'jarra')));
  }
  return b;
}

const sombras = (['guerrero', 'mago', 'explorador', 'clerigo'] as const).map(
  (cls) => heroSprites(generateLook(`galeria-${cls}`, cls, 'f')).idle[0],
);
const lleno = (sombra: PixelBuffer, x: number, y: number, left: boolean) =>
  x >= 0 &&
  y >= 0 &&
  x < sombra.w &&
  y < sombra.h &&
  !!(sombra.data[y * sombra.w + (left ? sombra.w - 1 - x : x)]! >>> 24);
/** La silueta de alguien: se trasluce un poco lo que tapa. */
function silueta(b: PixelBuffer, x: number, feet: number, left: boolean, n: number): void {
  const sombra = sombras[n % sombras.length]!;
  for (let yy = 0; yy < SPRITE_H; yy++)
    for (let xx = 0; xx < sombra.w; xx++) {
      if (!lleno(sombra, xx, yy, left)) continue;
      const [X, Y] = [Math.round(x) - 9 + xx, feet - FEET_Y + yy];
      if (!b.inside(X, Y)) continue;
      const [r, g, bl] = unpack(b.data[Y * b.w + X]!);
      // (El borde, más claro: que se vea sobre lo oscuro.)
      const borde = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => !lleno(sombra, xx + dx!, yy + dy!, left));
      b.data[Y * b.w + X] = borde
        ? pack([r * 0.2 + 92, g * 0.2 + 104, bl * 0.2 + 138])
        : pack([r * 0.2 + 28, g * 0.2 + 30, bl * 0.2 + 52]);
    }
}

const quieta = () =>
  document.documentElement.classList.contains('calma') ||
  (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

export function EscenaGrupos({
  heading,
  hour = 10,
  grupos,
  cara,
  label,
  children,
}: {
  heading: Heading;
  hour?: number;
  grupos: readonly GrupoEscena[];
  /** Se miran (el duelo): los de la derecha, hacia la izquierda. */
  cara?: boolean;
  /** Lo que se ve, para quien no lo ve. */
  label: string;
  /** Encima del paisaje, arriba. */
  children?: ComponentChildren;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ahora = useRef(grupos);
  ahora.current = grupos;
  const repinta = useRef<() => void>(() => {});
  const cambio = grupos
    .map((g) => [g.id, g.gente.map((h) => h.id), g.listo, g.sombras, g.festeja, g.escudo].join())
    .join('|');
  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    const caja = cv?.parentElement;
    if (!cv || !ctx || !caja) return;
    const calma = quieta();
    const m = escenaDe({ heading, hour });
    let visor: Visor | null = null;
    let fondo: PixelBuffer | null = null;
    let img: ImageData | null = null;
    let pintado = 0;
    let id: ReturnType<typeof setTimeout> | undefined;
    /** Cuándo entró cada uno (los del principio ya estaban), y cuánto ha subido cada letrero. */
    let desde: Map<string, number> | null = null;
    const alto = new Map<string, number>();
    const mide = () => {
      const ancho = caja.clientWidth;
      if (!ancho) return;
      const k = ancho >= ANCHA ? 3 : 2;
      const w = Math.ceil(ancho / k);
      if (visor?.e.w === w) return;
      visor = new Visor(encuadre(w, ALTO, 0.4, 0.55, 0.87));
      fondo = null;
      cv.width = w;
      cv.height = ALTO;
      cv.style.width = `${w * k}px`;
      cv.style.height = `${ALTO * k}px`;
      img = ctx.createImageData(w, ALTO);
      pinta();
    };
    const pinta = () => {
      clearTimeout(id);
      if (!visor || !img) return;
      const t = performance.now();
      const lista = ahora.current;
      if (!fondo || t - pintado >= QUIETO - 20) {
        const b = visor.frame(m, t / 1000);
        fondo ??= new PixelBuffer(b.w, b.h);
        fondo.data.set(b.data);
        pintado = t;
      }
      const b = new PixelBuffer(fondo.w, fondo.h);
      b.data.set(fondo.data);
      const l = visor.luz(m);
      const lk = luzKey(l);
      const suelo = visor.e.feet;
      const antes = desde;
      const van = new Map<string, number>();
      let vivo = false;
      lista.forEach((g, i) => {
        const ancho = b.w / lista.length;
        const cx = ancho * (i + 0.5);
        const left = !!cara && i > 0;
        if (g.escudo) {
          const tabla = tinted(letrero(g.escudo), l, lk);
          const meta = g.listo ? 1 : 0;
          const era = alto.get(g.id) ?? meta;
          const va = calma ? meta : era + Math.max(-0.2, Math.min(0.2, meta - era));
          alto.set(g.id, va);
          vivo ||= va !== meta;
          const y = Math.round(suelo - 42 - va * 11);
          const x = Math.round(cx);
          const palo = tinted(PALO, l, lk);
          for (let yy = y + 4; yy < suelo - 6; yy++) b.blit(palo, x - 1, yy);
          b.blit(tabla, x - (tabla.w >> 1), y);
        }
        const n = g.gente.length || (g.sombras ?? 0);
        const paso = n > 1 ? Math.min(g.gente.length ? 17 : 21, (ancho - 20) / (n - 1)) : 0;
        const sitio = (j: number) => ({
          x: Math.round(cx + (j - (n - 1) / 2) * paso * (left ? -1 : 1)),
          // (Apretados, en dos filas.)
          y: suelo - (paso < 15 && j % 2 ? 4 : 0),
        });
        const orden = Array.from({ length: n }, (_, j) => j).sort((p, q) => (q % 2) - (p % 2));
        for (const j of orden) {
          const { x, y } = sitio(j);
          shadow(b, x, y, 6);
          const h = g.gente[j];
          if (!h) {
            silueta(b, x, y, left, i + j);
            continue;
          }
          const clave = `${g.id}:${h.id}`;
          const entro = antes ? (antes.get(clave) ?? t) : 0;
          van.set(clave, entro);
          const u = calma ? 1 : (t - entro) / SALTO;
          const s = heroSprites(h.look, h.marks);
          const ritmo = Math.floor(t / QUIETO) + j * 3;
          const alza = u < 1 || (g.festeja && !calma && ritmo % 4 < 2);
          vivo ||= u < 1;
          const pose = alza || (g.festeja && calma) ? s.cheer : s.idle[(ritmo >> 1) % 2]!;
          const sube = u < 1 ? Math.round(9 * Math.sin(Math.PI * u)) : alza ? 2 : 0;
          put(b, tinted(pose, l, lk), x, y - sube, 9, FEET_Y, left);
        }
      });
      desde = van;
      new Uint32Array(img.data.buffer).set(b.data);
      ctx.putImageData(img, 0, 0);
      if (!calma) id = setTimeout(sigue, vivo ? VIVO : QUIETO);
    };
    // (Con la app detrás, ni se pinta.)
    const sigue = () => (document.hidden ? (id = setTimeout(sigue, 1000)) : pinta());
    repinta.current = pinta;
    mide();
    const mira = new ResizeObserver(mide);
    mira.observe(caja);
    return () => {
      mira.disconnect();
      clearTimeout(id);
      repinta.current = () => {};
    };
  }, [heading, hour, cara]);
  useEffect(() => repinta.current(), [cambio]);
  return (
    <div class="grupos" style={{ '--n': grupos.length }}>
      <div class="grupos-escena">
        <canvas ref={canvas} class="pixel" role="img" aria-label={label} />
        {children && <div class="grupos-arriba">{children}</div>}
      </div>
      <ul class="grupos-pie">
        {grupos.map((g) => (
          <li key={g.id} class={g.listo ? 'is-listo' : ''}>
            {g.pie}
          </li>
        ))}
      </ul>
    </div>
  );
}

const PALO = new PixelBuffer(2, 1);
PALO.data[0] = pack([133, 88, 60]);
PALO.data[1] = pack([92, 58, 44]);

/** Una vista pequeña de un rumbo, quieta (se dibuja una vez). */
const vistas = new Map<Heading, PixelBuffer>();
export function paisaje(heading: Heading): PixelBuffer {
  let b = vistas.get(heading);
  if (!b) {
    const f = new Visor(encuadre(96, 34, 0.5, 0.72)).frame(escenaDe({ heading, hour: 10 }), 0);
    b = new PixelBuffer(f.w, f.h);
    b.data.set(f.data);
    vistas.set(heading, b);
  }
  return b;
}
