/**
 * El árbol de una rama, que crece hacia arriba (la propuesta A de la maqueta elegida): abajo, el
 * nodo inicial; a la izquierda los especiales, a la derecha las reacciones y en el tronco las
 * mejoras. Lo usan la ficha del héroe y la ventana de El Roble: cada una pinta sus nodos (`pinta`).
 */
import { useEffect, useRef } from 'preact/hooks';
import type { Nodo } from '../core/arboles';
import { t } from '../textos';

export function ArbolRama({
  raiz,
  nodos,
  lvl,
  aqui,
  sel,
  abajo,
  pinta,
}: {
  /** Los del nodo inicial. */
  raiz: readonly Nodo[];
  /** Los de la rama. */
  nodos: readonly Nodo[];
  /** Hasta qué nivel está vivo el tronco. */
  lvl: number;
  /** El letrero de «hasta aquí», en su altura. */
  aqui: preact.ComponentChildren;
  /** El nodo elegido: se deja a la vista. */
  sel?: string | null;
  /** Se abre abajo del todo (el nivel más bajo), y no a la altura del letrero. */
  abajo?: boolean;
  pinta: (n: Nodo) => preact.JSX.Element;
}) {
  const niveles = [...new Set(nodos.map((n) => n.nivel))].sort((a, b) => a - b);
  /** La rama horizontal de una fila: del nodo de más a la izquierda al de más a la derecha. */
  const rm = (l: number, r: number) =>
    l || r
      ? { '--l': `${l ? 47.5 - l * 19 : 50}%`, '--r': `${r ? 47.5 - r * 19 : 50}%` }
      : undefined;
  const placa = (lv: number) => (
    <span class="hab-placa">{t('ficha.habilidades.nv', { n: lv })}</span>
  );
  const pisos: preact.JSX.Element[] = [
    <div class="hab-piso is-raiz is-viva" key="raiz">
      <div class="hab-fila" style={rm(1, 1)}>
        <div class="hab-iz">{raiz.filter((n) => n.k === 'especial').map(pinta)}</div>
        <div class="hab-ce">{raiz.filter((n) => n.k === 'pasiva').map(pinta)}</div>
        <div class="hab-de">{raiz.filter((n) => n.k === 'reaccion').map(pinta)}</div>
      </div>
      <div class="hab-cepa" />
    </div>,
  ];
  const letrero = (
    <div class="hab-aqui" key="aqui">
      <span>{aqui}</span>
    </div>
  );
  let puesto = false;
  for (const lv of niveles) {
    if (!puesto && lvl < lv) {
      pisos.push(letrero);
      puesto = true;
    }
    const xs = nodos.filter((n) => n.nivel === lv);
    const es = xs.filter((n) => n.k === 'especial');
    const rs = xs.filter((n) => n.k === 'reaccion');
    const cs = xs.filter((n) => n.k === 'mejora' || n.k === 'pronto');
    const nf = Math.max(Math.ceil(es.length / 2), Math.ceil(rs.length / 2), cs.length, 1);
    const filas: preact.JSX.Element[] = [];
    for (let i = 0; i < nf; i++)
      filas.push(
        <div
          class="hab-fila"
          key={i}
          style={rm(es.slice(i * 2, i * 2 + 2).length, rs.slice(i * 2, i * 2 + 2).length)}
        >
          <div class="hab-iz">
            {es
              .slice(i * 2, i * 2 + 2)
              .reverse()
              .map(pinta)}
          </div>
          <div class="hab-ce">{cs[i] ? pinta(cs[i]!) : i === 0 && placa(lv)}</div>
          <div class="hab-de">{rs.slice(i * 2, i * 2 + 2).map(pinta)}</div>
        </div>,
      );
    pisos.push(
      <div class={`hab-piso ${lvl >= lv ? 'is-viva' : ''}`} key={lv}>
        {cs.length > 0 && placa(lv)}
        {filas.reverse()}
      </div>,
    );
  }
  if (!puesto) pisos.push(letrero);

  // Al abrir, abajo del todo o a la altura del letrero; al elegir un nodo, que no lo tape el detalle.
  const ref = useRef<HTMLDivElement>(null);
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
    else if (r.top < z.top + 26) el.scrollTop -= z.top - r.top + 36;
  }, [sel]);
  return (
    <div class="hab-arb" ref={ref}>
      <div class="hab-ley">
        <span>{t('ficha.habilidades.especiales')}</span>
        <span>{t('ficha.habilidades.reacciones')}</span>
      </div>
      {pisos.reverse()}
    </div>
  );
}
