/**
 * Guías de Ajustes › «Repetir tutoriales»: tarjetas con una captura fija del juego, el marco de
 * lo que hay que tocar y su texto (`src/textos/<idioma>/guias.yaml`). Las capturas y los marcos
 * los saca `tools/shots/guia.mjs` jugando el tutorial; si cambia la escena, se vuelven a sacar.
 * Para una guía nueva (expediciones), sus capturas, sus marcos y una entrada en `GUIDES`.
 */
import marcos from '../assets/guia/marcos.json';
import o1 from '../assets/guia/obras-1.jpg';
import o2 from '../assets/guia/obras-2.jpg';
import o3 from '../assets/guia/obras-3.jpg';
import o4 from '../assets/guia/obras-4.jpg';
import o5 from '../assets/guia/obras-5.jpg';
import o6 from '../assets/guia/obras-6.jpg';
import o7 from '../assets/guia/obras-7.jpg';
import o8 from '../assets/guia/obras-8.jpg';
import o9 from '../assets/guia/obras-9.jpg';
import o10 from '../assets/guia/obras-10.jpg';
import o11 from '../assets/guia/obras-11.jpg';
import o12 from '../assets/guia/obras-12.jpg';
import o13 from '../assets/guia/obras-13.jpg';
import o14 from '../assets/guia/obras-14.jpg';
import e1 from '../assets/guia/exp-1.jpg';
import e2 from '../assets/guia/exp-2.jpg';
import e3 from '../assets/guia/exp-3.jpg';
import e4 from '../assets/guia/exp-4.jpg';
import e5 from '../assets/guia/exp-5.jpg';
import e6 from '../assets/guia/exp-6.jpg';
import e7 from '../assets/guia/exp-7.jpg';
import e8 from '../assets/guia/exp-8.jpg';
import e9 from '../assets/guia/exp-9.jpg';
import e10 from '../assets/guia/exp-10.jpg';

export interface GuideCard {
  /** La captura (recorte de 420 × 360 del móvil). */
  img: string;
  /** Lo que hay que tocar, en % de la captura: x, y, ancho y alto. */
  box: readonly [number, number, number, number];
  /** Clave del paso en `guias.<guía>` (con `titulo` y `texto`). */
  key: string;
}

const BOXES = marcos as unknown as Record<string, [number, number, number, number]>;
const card = (img: string, shot: string, key: string): GuideCard => ({
  img,
  box: BOXES[shot] ?? [0, 0, 0, 0],
  key,
});

export const GUIDES = {
  obras: [
    card(o1, 'obras-1', 'abrir'),
    card(o2, 'obras-2', 'solar'),
    card(o3, 'obras-3', 'ampliar'),
    card(o14, 'obras-14', 'sala'),
    card(o4, 'obras-4', 'cajon'),
    card(o5, 'obras-5', 'mover'),
    card(o6, 'obras-6', 'encoger'),
    card(o7, 'obras-7', 'rojo'),
    card(o8, 'obras-8', 'excavar'),
    card(o9, 'obras-9', 'construir'),
    card(o10, 'obras-10', 'pagar'),
    card(o11, 'obras-11', 'falta'),
    card(o12, 'obras-12', 'guardar'),
    card(o13, 'obras-13', 'seguir'),
  ],
  expediciones: [
    card(e1, 'exp-1', 'abrir'),
    card(e2, 'exp-2', 'rumbo'),
    card(e3, 'exp-3', 'quien'),
    card(e4, 'exp-4', 'raciones'),
    card(e5, 'exp-5', 'salir'),
    card(e6, 'exp-6', 'visor'),
    card(e7, 'exp-7', 'suceso'),
    card(e8, 'exp-8', 'vida'),
    card(e9, 'exp-9', 'volver'),
    card(e10, 'exp-10', 'mochila'),
  ],
} satisfies Record<string, readonly GuideCard[]>;

export type GuideId = keyof typeof GUIDES;
export const GUIDE_IDS = Object.keys(GUIDES) as GuideId[];
