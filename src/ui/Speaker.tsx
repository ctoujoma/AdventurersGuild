import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { generateLook, type HeroLook, type HeroMarks } from '../art/heroes/look';
import { audio } from '../audio/audio';
import { Portrait } from './Portrait';

/** Las caras de Fausto según lo que dice (I1). */
export type Mood = 'serio' | 'guino' | 'preocupado' | 'orgulloso';

/** Fausto, el tío: viejo tabernero, calvo y con barba blanca. En el cuaderno, a carboncillo. */
const FAUSTO: HeroLook = {
  ...generateLook('fausto-el-tio', 'tabernero', 'm'),
  hairStyle: 'calvo',
  hairColor: 5,
  beard: true,
  headgear: null,
  face: 'redonda',
  scar: false,
  freckles: false,
};

const FACE: Record<Mood, Pick<HeroLook, 'brow' | 'mouth'>> = {
  serio: { brow: 'recta', mouth: 'seria' },
  guino: { brow: 'arqueada', mouth: 'mueca' },
  preocupado: { brow: 'fruncida', mouth: 'neutra' },
  orgulloso: { brow: 'arqueada', mouth: 'sonrisa' },
};

export const faustoLook = (mood: Mood): HeroLook => ({ ...FAUSTO, ...FACE[mood] });

/**
 * La cara que pone Fausto según lo que escribe: preocupado si avisa de algo malo, orgulloso si
 * celebra, con guiño si bromea; si no, serio. Por las palabras de la frase (es y en).
 */
export function moodOf(text: string): Mood {
  if (
    /cuidado|ojo|no llega|se queda la|peligr|herid|muer|falta|careful|watch out|danger|hurt|dead|short/i.test(
      text,
    )
  )
    return 'preocupado';
  if (/gato|broma|truco|\bcat\b|trick|joke/i.test(text)) return 'guino';
  if (/¡|!/.test(text)) return 'orgulloso';
  return 'serio';
}

/** Merlo: el prestamista, de mercader, con barba y sombrero. */
export const MERLO: HeroLook = {
  ...generateLook('merlo-prestamista', 'mercader', 'm'),
  beard: true,
  headgear: 'sombrero',
  brow: 'arqueada',
  mouth: 'sonrisa',
  hairStyle: 'calvo',
};

/** La altura de cada voz (Hz): Fausto grave, Merlo nasal; los demás, según su semilla. */
export const VOICE = { fausto: 150, merlo: 260 } as const;
export function voiceOf(seed: string, sex: 'm' | 'f'): number {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return (sex === 'f' ? 300 : 180) + (Math.abs(h) % 60);
}

/**
 * La cara de quien habla, como en los RPG de siempre: el retrato a un lado y una placa con su
 * nombre. `charcoal`: dibujado a carboncillo y pegado en la página (el cuaderno de Fausto).
 */
export function Speaker({
  look,
  name,
  frame,
  charcoal,
  scale = 1,
  facing,
  marks,
}: {
  look: HeroLook;
  /** Lo que se le ve (la venda del herido, el parche…). */
  marks?: HeroMarks;
  name: string;
  frame?: string;
  charcoal?: boolean;
  scale?: number;
  /**
   * Volteado: el de la izquierda de una conversación, para que mire hacia el otro (los retratos
   * miran de serie a la izquierda).
   */
  facing?: boolean;
}) {
  return (
    <span class={`speaker ${charcoal ? 'is-charcoal' : ''} ${facing ? 'is-facing' : ''}`}>
      <Portrait look={look} marks={marks} scale={scale} frame={frame} label={name} />
      <b class="speaker-name">{name}</b>
    </span>
  );
}

const STILL =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Letras por paso y lo que dura cada paso (ms). */
const STEP = 2;
const EVERY = 28;

/**
 * El texto se escribe solo, con un golpecito de voz cada pocas letras; un toque lo enseña entero.
 * El lector de pantalla lee la frase completa desde el principio, y el hueco es ya el del texto
 * entero (no salta al crecer). `render` da forma al trozo (p. ej. las negritas del tutorial).
 */
export function Typed({
  text,
  voice,
  render = (s) => s,
  class: cls = '',
  still = STILL,
}: {
  text: string;
  voice?: number;
  render?: (s: string) => ComponentChildren;
  class?: string;
  /** Entero de golpe (sin escribirse). */
  still?: boolean;
}) {
  const [n, setN] = useState(still ? text.length : 0);
  const at = useRef(0);
  useEffect(() => {
    if (still) return setN(text.length);
    at.current = 0;
    setN(0);
    const id = window.setInterval(() => {
      at.current = Math.min(text.length, at.current + STEP);
      setN(at.current);
      if (voice && at.current % (STEP * 2) === 0 && /\S/.test(text[at.current - 1] ?? ''))
        audio.speak(voice);
      if (at.current >= text.length) clearInterval(id);
    }, EVERY);
    return () => clearInterval(id);
  }, [text]);
  const done = n >= text.length;
  return (
    <p
      class={`typed ${cls} ${done ? 'is-done' : ''}`}
      onClick={(e) => {
        if (done) return;
        e.stopPropagation();
        at.current = text.length;
        setN(text.length);
      }}
    >
      <span class="sr-only">{render(text)}</span>
      <span class="typed-box" aria-hidden="true">
        <span class="typed-ghost">{render(text)}</span>
        <span class="typed-now">{render(text.slice(0, n))}</span>
      </span>
    </p>
  );
}
