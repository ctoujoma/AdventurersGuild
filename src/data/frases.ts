/**
 * Las frases para firmar en el libro de visitas de un amigo (`docs/palomar.md`). Por el puente solo va su
 * clave; el texto, en `visitas.frase.*`. Algunas, solo si en su taberna hay de qué hablar.
 */
import type { SceneModel } from '../world/scene';
import type { RoomType } from './rooms';

const sala = (type: RoomType) => (m: SceneModel) =>
  m.building.rooms.some((r) => r.type === type && r.level > 0);
const siempre = () => true;

/** Cada una, con cuándo se ofrece. Las de lo que se ha visto, primero. */
export const FRASES = {
  cocina: sala('cocina'),
  bodega: sala('bodega'),
  forja: sala('forja'),
  biblioteca: sala('biblioteca'),
  capilla: sala('capilla'),
  camas: sala('dormitorio'),
  jardin: (m) => !!m.building.wing && !!m.garden,
  perro: (m) => m.dog,
  cuervo: (m) => !!m.raven,
  trofeos: (m) => m.trophies.length > 0,
  roble: (m) => (m.roble?.nivel ?? 0) > 0,
  torre: (m) => (m.palomar?.nivel ?? 0) > 2,
  acogedora: siempre,
  vuelvo: siempre,
  salud: siempre,
  envidia: siempre,
  limpia: siempre,
  jaleo: siempre,
  rincon: siempre,
  ideas: siempre,
  suerte: siempre,
  duelo: siempre,
} satisfies Record<string, (m: SceneModel) => boolean>;
export type FraseId = keyof typeof FRASES;
export const esFrase = (x: string): x is FraseId => Object.hasOwn(FRASES, x);
export const frasesPara = (m: SceneModel): FraseId[] =>
  (Object.keys(FRASES) as FraseId[]).filter((k) => FRASES[k](m));
