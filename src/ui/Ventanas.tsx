/**
 * Ventanas flotantes (PC): dos columnas a los lados de la escena, con lo que se mira en medio, a la vista.
 * Cada una es un panel suelto, tan alto como lo suyo (si no cabe, se desplaza dentro). Hoy las usa El
 * Palomar (`PalomarPanel.tsx`), con las pestañas colgadas de la torre (`Carteles`).
 */
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { t } from '../textos';
import type { Enlace } from '../data/guides';
import { GuiaLink } from './GuiaLink';
import { Icon } from './icons';
import type { GameScene } from './SceneView';

export function Ventanas({
  label,
  menu,
  izq,
  der,
}: {
  label: string;
  menu: ComponentChildren;
  izq?: ComponentChildren;
  der?: ComponentChildren;
}) {
  return (
    <section class="ventanas" aria-label={label}>
      {menu}
      <div class="ventanas-lado">{izq}</div>
      <div class="ventanas-lado is-der">{der}</div>
    </section>
  );
}

export function Ventana({
  title,
  back,
  onClose,
  guia,
  sola,
  abajo,
  children,
}: {
  title: string;
  back?: { label: string; onBack: () => void };
  /** La que lleva la «×»: cierra todas. */
  onClose?: () => void;
  /** A qué punto de la guía lleva su «?». */
  guia?: Enlace;
  /** Con un solo bloque: sin su marco ni su nombre, que ya los pone la ventana. */
  sola?: boolean;
  /** Pegada abajo. */
  abajo?: boolean;
  children: ComponentChildren;
}) {
  return (
    <section
      class={`panel panel-cork ventana ${sola ? 'is-sola' : ''} ${abajo ? 'is-abajo' : ''}`}
      aria-label={title}
    >
      <header class="panel-head">
        {back && (
          <button
            class="btn-icon panel-back"
            aria-label={t('barra.panel.volver', { a: back.label })}
            title={t('barra.panel.volver', { a: back.label })}
            onClick={back.onBack}
          >
            <span aria-hidden="true">←</span>
          </button>
        )}
        <h2>{title}</h2>
        {guia && <GuiaLink a={guia} />}
        {onClose && (
          <button
            class="btn-icon"
            data-tut="cerrar"
            aria-label={t('barra.panel.cerrar')}
            onClick={onClose}
          >
            <Icon name="close" size={14} />
          </button>
        )}
      </header>
      <div class="panel-body">
        <div class="palomar">{children}</div>
      </div>
    </section>
  );
}

export interface Cartel<T extends string> {
  id: T;
  label: string;
  alert?: number;
  /** De qué parte de la torre cuelga (`RoomScene.torreEnPantalla`). */
  en: string;
}

/** Lo que se deja entre un cartel y las ventanas o el borde (px). */
const AIRE = 10;

/**
 * Las pestañas, colgadas del pie de cada planta: se mueven con la cámara y, si su planta queda fuera o
 * detrás de una ventana, se quedan en el borde de lo que se ve.
 */
export function Carteles<T extends string>({
  scene,
  carteles,
  value,
  onChange,
  label,
}: {
  scene: { current: GameScene | null };
  carteles: Cartel<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const claves = carteles.map((c) => `${c.id}:${c.en}`).join();
  useEffect(() => {
    let raf = 0;
    const sigue = () => {
      raf = requestAnimationFrame(sigue);
      const nav = ref.current;
      const partes = scene.current?.torreEnPantalla();
      if (!nav || !partes?.length) return;
      const lados = nav.parentElement!.querySelectorAll<HTMLElement>('.ventanas-lado');
      const x0 = lados[0]!.offsetLeft + lados[0]!.offsetWidth + AIRE;
      const x1 = lados[1]!.offsetLeft - AIRE;
      const H = nav.parentElement!.clientHeight;
      nav.querySelectorAll<HTMLElement>('button').forEach((b) => {
        const p = partes.find((q) => q.id === b.dataset.en);
        if (!p) return;
        const [w, h] = [b.offsetWidth, b.offsetHeight];
        const x = Math.max(x0, Math.min(x1 - w, p.x + p.w / 2 - w / 2));
        const y = Math.max(AIRE + 10, Math.min(H - h - AIRE, p.y + p.h - h / 2 + 4));
        b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      });
      nav.classList.add('is-puesto');
    };
    sigue();
    return () => cancelAnimationFrame(raf);
  }, [claves]);
  return (
    <nav ref={ref} class="carteles" aria-label={label}>
      {carteles.map((c) => (
        <button
          key={c.id}
          data-en={c.en}
          data-tut={`seg-${c.id}`}
          class={value === c.id ? 'is-on' : ''}
          {...(value === c.id ? { 'aria-current': 'page' as const } : {})}
          onClick={() => onChange(c.id)}
        >
          {c.label}
          {!!c.alert && <b aria-label={t('barra.tabs.pendientes', { n: c.alert })}>{c.alert}</b>}
        </button>
      ))}
    </nav>
  );
}
