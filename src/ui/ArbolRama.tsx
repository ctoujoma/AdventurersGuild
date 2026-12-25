/**
 * El árbol de una rama, que crece hacia arriba: abajo, el nodo inicial; a la izquierda los
 * especiales, a la derecha las reacciones y en el tronco las mejoras. El roble (su madera, sus hojas y
 * por dónde va cada rama) sale de `arbolArte.ts`; los nodos cuelgan encima. Lo usan la ficha del héroe
 * y la ventana de El Roble: cada una pinta sus nodos (`pinta`) y dice cómo están (`vida`).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Nodo } from '../core/arboles';
import type { ClassId } from '../core/party';
import { t } from '../textos';
import { ORB_SETS } from '../world/rooms/roble/orbes';
import { ESCALA, eje, pintaArbol, plano, rama, type Vida } from './arbolArte';
import { PixIcon } from './PixIcon';
import { enLienzo, pielDe } from './nodos';

/** El color de cada clase: el de sus orbes en la escena. */
export const luzDe = (cls: ClassId): string => ORB_SETS.frutos[cls];

/** Lo que tarda la savia en subir hasta un nodo recién investigado (ms), y lo que tarda en abrirse. */
const SUBE = 1100;
const ABRE = 900;
/** Del borde de arriba de un sitio al centro de su ficha (px; ver `.hab-sitio` en styles.css). */
const CENTRO = 26;
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function ArbolRama({
  raiz,
  nodos,
  lvl,
  vida,
  aqui,
  sel,
  abajo,
  planta,
  pinta,
}: {
  /** Los del nodo inicial. */
  raiz: readonly Nodo[];
  /** Los de la rama. */
  nodos: readonly Nodo[];
  /** Hasta qué nivel está vivo el árbol. */
  lvl: number;
  /** Cómo está la rama de cada nodo: con hojas, con un brote o pelada. */
  vida: (n: Nodo) => Vida;
  /** El letrero de «hasta aquí», en su altura. */
  aqui: preact.ComponentChildren;
  /** El nodo elegido: se deja a la vista. */
  sel?: string | null;
  /** Se abre abajo del todo (el nivel más bajo), y no a la altura del letrero. */
  abajo?: boolean;
  /** El nivel de El Roble: con él se ven las vigas de sus plantas. */
  planta?: number;
  pinta: (n: Nodo) => preact.JSX.Element;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const gotas = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(180);
  useLayoutEffect(() => {
    const el = ref.current!;
    const mide = () =>
      setW(Math.max(140, Math.min(250, Math.floor(el.clientWidth / ESCALA / 2) * 2)));
    mide();
    const ro = new ResizeObserver(mide);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const todos = [...raiz, ...nodos];
  const ids = todos.map((n) => n.id).join();
  const p = useMemo(() => plano(todos, w, lvl), [ids, w, lvl]);
  const vidas = todos.map(vida).join();
  const piel = pielDe();
  const conPlantas = planta !== undefined;
  useLayoutEffect(() => {
    enLienzo(lienzo.current!, pintaArbol(p, piel, vida, lvl, conPlantas));
  }, [p, vidas, piel, conPlantas]);

  // Recién investigado con el árbol delante: la savia sube por su rama y el nodo se enciende.
  const antes = useRef(vidas);
  const [nace, setNace] = useState<{ id: string; abre: boolean } | null>(null);
  useEffect(() => {
    const a = antes.current.split(',');
    antes.current = vidas;
    const s = p.sitios.find(
      (x) => vida(x.n) === 'hecho' && a[todos.findIndex((n) => n.id === x.n.id)] !== 'hecho',
    );
    if (!s || quieto()) return;
    const camino = [
      [0, 16],
      [eje(s.up / 2), s.up / 2],
      ...(s.lado ? rama(s, p.alto).slice(0, 4) : []),
      [s.x, s.up],
    ].map(([x, up]) => ({
      left: `${(w / 2 + x!) * ESCALA}px`,
      bottom: `${up! * ESCALA}px`,
    }));
    for (let i = 0; i < 6; i++) {
      const g = document.createElement('i');
      gotas.current!.append(g);
      g.animate(camino, { duration: SUBE - 300, delay: i * 60, fill: 'both', easing: 'steps(20)' });
    }
    setNace({ id: s.n.id, abre: false });
  }, [vidas]);
  useEffect(() => {
    if (!nace) return;
    const r = window.setTimeout(
      () => {
        gotas.current?.replaceChildren();
        setNace(nace.abre ? null : { ...nace, abre: true });
      },
      nace.abre ? ABRE : SUBE,
    );
    return () => clearTimeout(r);
  }, [nace]);

  // Al abrir, abajo del todo o a la altura del letrero; al elegir un nodo, que no lo tape el detalle.
  useEffect(() => {
    const el = ref.current;
    const a = el?.querySelector<HTMLElement>('.hab-aqui');
    if (el && abajo) el.scrollTop = el.scrollHeight;
    else if (el && a) el.scrollTop = Math.max(0, a.offsetTop - el.clientHeight * 0.34);
  }, []);
  useEffect(() => {
    const el = ref.current;
    const n = sel ? el?.querySelector<HTMLElement>('.hab-n.is-sel') : null;
    if (!el || !n) return;
    const z = el.getBoundingClientRect();
    const r = n.getBoundingClientRect();
    if (r.bottom > z.bottom - 6) el.scrollTop += r.bottom - z.bottom + 14;
    else if (r.top < z.top + 12) el.scrollTop -= z.top - r.top + 36;
  }, [sel]);

  // Elegida una mejora, se marca la habilidad que mejora, con un hilo de una a otra.
  const elegido = sel ? todos.find((n) => n.id === sel) : undefined;
  const mejora = elegido?.k === 'mejora' ? elegido : undefined;
  const de = mejora && p.sitios.find((x) => x.n.id === mejora.de);
  const desde = mejora && p.sitios.find((x) => x.n.id === mejora.id);
  const punto = (x: { x: number; up: number }) => ({
    x: (w / 2 + x.x) * ESCALA,
    y: (p.alto - x.up) * ESCALA + CENTRO,
  });

  const izq = (x: number) => `${(w / 2 + x) * ESCALA}px`;
  const sube = (up: number, mas = 0) => `${up * ESCALA + mas}px`;
  return (
    <div class="hab-arb" ref={ref}>
      <div
        class="hab-lienzo"
        style={{
          width: `${w * ESCALA}px`,
          height: `${p.alto * ESCALA}px`,
          '--luz': luzDe(raiz[0]!.cls),
        }}
      >
        <canvas ref={lienzo} aria-hidden="true" />
        <i class="hab-luc" />
        <i class="hab-luc" />
        <i class="hab-luc" />
        {p.niveles
          .filter((x) => x.nv > 1)
          .map((x) => (
            <span
              key={x.nv}
              class={`hab-placa ${lvl >= x.nv ? 'is-viva' : ''}`}
              style={{ left: izq(eje(x.up)), bottom: sube(x.up, x.centro ? 34 : -10) }}
            >
              {t('ficha.habilidades.nv', { n: x.nv })}
            </span>
          ))}
        {conPlantas &&
          p.vigas.map((v) => (
            <span
              key={v.planta}
              class={`hab-viga ${planta >= v.planta ? 'is-viva' : ''}`}
              style={{ bottom: sube(v.up, -18) }}
            >
              {planta < v.planta && <PixIcon id="candado" color="currentColor" size={11} />}
              {t('roble.ventana.planta', { n: v.planta, tope: v.tope })}
            </span>
          ))}
        <div class="hab-aqui" style={{ bottom: sube(p.aqui) }}>
          <span>{aqui}</span>
        </div>
        {de && desde && (
          <svg class="hab-hilo" aria-hidden="true">
            <line x1={punto(desde).x} y1={punto(desde).y} x2={punto(de).x} y2={punto(de).y} />
          </svg>
        )}
        {p.sitios.map((s) => {
          const nuevo = nace?.id === s.n.id ? (nace.abre ? 'is-nace' : 'is-sube') : '';
          return (
            <div
              key={s.n.id}
              class={`hab-sitio ${s.lado ? '' : 'is-ce'} ${nuevo} ${de === s ? 'is-mejorada' : ''}`}
              style={{ left: izq(s.x), top: `${(p.alto - s.up) * ESCALA}px` }}
            >
              {vida(s.n) === 'hecho' && <i class="hab-halo" />}
              {de === s && <span class="hab-mejorada">{t('ficha.habilidades.la_mejora')}</span>}
              {pinta(s.n)}
            </div>
          );
        })}
        <div class="hab-gotas" ref={gotas} aria-hidden="true" />
      </div>
    </div>
  );
}
