/**
 * Los sucesos con decisión de las expediciones (bloque 2; decidido con el usuario, EX9, EX11 y
 * EX17): cada uno con sus opciones. Una opción puede pedir una clase (si no va nadie de esa
 * clase, sale tachada) y depender de un atributo (la pista de riesgo lo dice). La prudente es la
 * que eligen ellos si nadie dice nada. Los textos, en `expediciones.sucesos.<suceso>`; lo que pasa
 * al elegir, en `core/expedition.ts`.
 */
import type { AttrId, ClassId } from '../core/party';
import type { Heading } from '../core/model';

export type ExpEvent =
  | 'cofre'
  | 'santuario'
  | 'mercader'
  | 'viajero'
  | 'campamento'
  | 'oso'
  | 'cueva'
  | 'nido'
  | 'torre'
  | 'ruinas'
  | 'guardian'
  | 'jefe'
  | 'emboscada'
  | 'pelea';

export interface ExpOption {
  id: string;
  /** Hace falta alguien de esta clase (en pie). */
  cls?: ClassId;
  /** De qué atributo depende que salga bien (el mejor del grupo). */
  attr?: AttrId;
  /** Lo que eligen ellos con prudencia si no se dice nada. */
  safe?: boolean;
  /** Lo difícil que es de por sí (se suma a la lejanía). */
  hard?: number;
  /** Si al elegirla hay pelea segura, lo fuerte que es (la pelea y el riesgo que se avisa). */
  pelea?: number;
}

export interface ExpEventDef {
  /** Un sitio donde se puede entrar: espera hasta un día (los demás, hasta la noche). */
  site?: boolean;
  /** Desde qué lejanía (días) puede salir y cuánto pesa al sortear. */
  from: number;
  weight: number;
  /** Rumbos donde sale (sin nada, en todos). */
  headings?: readonly Heading[];
  options: readonly ExpOption[];
}

export const EXP_EVENTS: Record<ExpEvent, ExpEventDef> = {
  cofre: {
    from: 0,
    weight: 3,
    options: [
      { id: 'forzar', cls: 'guerrero', attr: 'F' },
      { id: 'ganzua', cls: 'picaro', attr: 'D', hard: -2 },
      { id: 'dejar', safe: true },
    ],
  },
  santuario: {
    from: 1,
    weight: 2,
    options: [{ id: 'rezar', cls: 'clerigo' }, { id: 'ofrenda' }, { id: 'seguir', safe: true }],
  },
  mercader: {
    from: 1,
    weight: 2,
    options: [{ id: 'comprar' }, { id: 'vender' }, { id: 'seguir', safe: true }],
  },
  viajero: {
    from: 0.5,
    weight: 2,
    options: [
      { id: 'unirse', attr: 'M' },
      { id: 'calar', cls: 'clerigo' },
      { id: 'seguir', safe: true },
    ],
  },
  campamento: {
    from: 0,
    weight: 3,
    options: [
      { id: 'registrar', attr: 'D' },
      { id: 'rastrear', cls: 'explorador' },
      { id: 'seguir', safe: true },
    ],
  },
  oso: {
    from: 1,
    weight: 2,
    headings: ['bosque', 'sierra'],
    options: [
      { id: 'plantar', cls: 'guerrero', pelea: 1.2 },
      { id: 'rodear', cls: 'explorador', attr: 'D', hard: -3 },
      { id: 'retroceder', safe: true },
    ],
  },
  // Las dos cuevas (usuario, 31 de diciembre), entre las dos una cada 7 días de marcha: esta, con
  // tirada y pelea solo si sale mal…
  cueva: {
    site: true,
    from: 1,
    weight: 3,
    options: [
      { id: 'entrar', attr: 'F', hard: 1 },
      { id: 'cuidado', cls: 'explorador', attr: 'D', hard: -1 },
      { id: 'seguir', safe: true },
    ],
  },
  // … y esta, llena de murciélagos: pelea segura y mejor botín.
  nido: {
    site: true,
    from: 1,
    weight: 2,
    options: [
      { id: 'entrar', pelea: 1.1 },
      { id: 'seguir', safe: true },
    ],
  },
  torre: {
    site: true,
    from: 2,
    weight: 1.5,
    options: [
      { id: 'subir', attr: 'D' },
      { id: 'cerradura', cls: 'picaro', attr: 'D', hard: -2 },
      { id: 'seguir', safe: true },
    ],
  },
  ruinas: {
    site: true,
    from: 3,
    weight: 1.5,
    options: [
      { id: 'runas', cls: 'mago', attr: 'M', hard: -1 },
      { id: 'forzar', cls: 'guerrero', attr: 'F', hard: 2, pelea: 1.3 },
      { id: 'seguir', safe: true },
    ],
  },
  // El guardián: raro y lejos; avisa y espera hasta el día siguiente: pelear en directo, que
  // peleen solos (lo que hacen si nadie dice nada) o intentar escabullirse y volver.
  guardian: {
    from: 4,
    weight: 0,
    options: [{ id: 'pelear' }, { id: 'solos', safe: true }, { id: 'escapar', attr: 'D', hard: 2 }],
  },
  // Un jefe a la vista (B11): el enemigo grande del rumbo, visto de lejos; esperan igual que con
  // el guardián. Escapar: rodearlo sin pelear (si sale mal, alguien se lleva un buen golpe).
  jefe: {
    from: 1,
    weight: 0,
    options: [{ id: 'pelear' }, { id: 'solos', safe: true }, { id: 'escapar', attr: 'D' }],
  },
  // Con Beta (T4.3, maquetas de F4, lámina d1): una emboscada importante (muchos enemigos, los que
  // dicen los datos con `Rival.emboscada`, o un grande que les sale al paso sin verlo antes). No
  // hay por dónde salir: jugarla en directo o que se las apañen (lo que hacen si nadie dice nada).
  emboscada: {
    from: 0,
    weight: 0,
    options: [{ id: 'pelear' }, { id: 'solos', safe: true }],
  },
  // Con Beta y el ajuste «Avisar de todas las peleas de las expediciones»: cualquier otra pelea.
  pelea: {
    from: 0,
    weight: 0,
    options: [{ id: 'pelear' }, { id: 'solos', safe: true }],
  },
};

/** Los sucesos que son una pelea (avisan con «Jugar» o «Auto-resolver», con Beta). */
export const FIGHT_EVENTS: readonly ExpEvent[] = ['guardian', 'jefe', 'emboscada', 'pelea'];
/** Las peleas importantes (T4.3): las que avisan aunque no se pida avisar de todas. */
export const BIG_FIGHTS: readonly ExpEvent[] = ['guardian', 'jefe', 'emboscada'];

export const EXP_EVENT_LIST = Object.keys(EXP_EVENTS) as ExpEvent[];
