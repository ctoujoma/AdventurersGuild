import { t } from '../textos';
/**
 * Partituras de la taberna. Cada tema es una melodía en compases de 6 corcheas (aire de
 * giga) o de 8 (reel, marcha), un bajo por compás y, si acaso, percusión. Se escriben con
 * nombres de nota para que se puedan leer y retocar: «.» alarga la nota anterior y «-» es
 * silencio. El motor (audio.ts) los baraja y cambia el arreglo cada vez que suena uno.
 */

/** Ambientes: los pide `App.tsx` según lo que pasa (ver el `mood` de allí). */
export type Mood = 'taberna' | 'libre' | 'tension' | 'asalto' | 'fiesta' | 'expedicion' | 'combate';
export type Voice = 'laud' | 'flauta' | 'violin';

export interface Tune {
  name: string;
  /** Segundos por corchea. */
  step: number;
  /** Corcheas por compás (6 si no se dice). */
  bar: number;
  /**
   * Partes en que se divide la melodía (A, B…): cada una suena dos veces seguidas antes de la
   * siguiente (AABB, como en la música de baile de siempre). 1 si no se dice.
   */
  parts: number;
  /** Tema tranquilo: suena más al atardecer. */
  calm?: boolean;
  /** Con bordón (la nota del bajo sostenida, como una zanfona). */
  drone?: boolean;
  melody: (number | null)[];
  /** Silencios explícitos (el «-»), para no confundirlos con «mantener». */
  rests: Set<number>;
  /** Fundamental y quinta de cada compás. */
  bass: [number, number][];
  /** Bajo continuo nota a nota (temas de tensión). */
  ostinato?: number[];
  /** Percusión por compás: X fuerte, x suave. */
  drum?: string;
  /** Sonajero por compás. */
  shaker?: string;
  /** Notas de la escala (0–11) para adornos y armonías. */
  scale: number[];
  voice: Voice;
  /** Quién lleva cada parte (temas largos: se van turnando). Sin esto, uno solo todo el tema. */
  voices?: Voice[];
  /** Corcheas de respiro al terminar. */
  breath: number;
  /** Veces que se repite (con variaciones) antes de pasar al siguiente. */
  repeats: number;
}

const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** «F#4» → 66. */
export function noteOf(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Nota no válida: ${name}`);
  const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return 12 * (Number(m[3]) + 1) + NAMES[m[1]!]! + acc;
}

function parse(score: string): { melody: (number | null)[]; rests: Set<number> } {
  const melody: (number | null)[] = [];
  const rests = new Set<number>();
  for (const tok of score.replace(/\|/g, ' ').split(/\s+/).filter(Boolean)) {
    if (tok === '.') melody.push(null);
    else if (tok === '-') {
      rests.add(melody.length);
      melody.push(null);
    } else melody.push(noteOf(tok));
  }
  return { melody, rests };
}

const bassOf = (s: string): [number, number][] =>
  s
    .split('|')
    .map((b) => b.trim().split(/\s+/))
    .map(([a, b]) => [noteOf(a!), noteOf(b ?? a!)]);

const DORIAN_D = [2, 4, 5, 7, 9, 11, 0];
const MIXO_G = [7, 9, 11, 0, 2, 4, 5];
const AEOLIAN_A = [9, 11, 0, 2, 4, 5, 7];
const MIXO_D = [2, 4, 6, 7, 9, 11, 0];
const PHRYGIAN_D = [2, 3, 5, 7, 9, 10, 0];
const MAJOR_G = [7, 9, 11, 0, 2, 4, 6];

const DORIAN_A = [9, 11, 0, 2, 4, 6, 7];
const MAJOR_D = [2, 4, 6, 7, 9, 11, 1];
const AEOLIAN_E = [4, 6, 7, 9, 11, 0, 2];
const MAJOR_F = [5, 7, 9, 10, 0, 2, 4];
const MIXO_A = [9, 11, 1, 2, 4, 6, 7];
const MAJOR_C = [0, 2, 4, 5, 7, 9, 11];
const PHRYGIAN_E = [4, 5, 7, 9, 11, 0, 2];
const DORIAN_E = [4, 6, 7, 9, 11, 1, 2];
/** Re menor armónica: la sensible (do#) da el aire de amenaza de los jefes. */
const HARMONIC_D = [2, 4, 5, 7, 9, 10, 1];

function tune(
  name: string,
  o: Omit<Tune, 'name' | 'melody' | 'rests' | 'bass' | 'ostinato' | 'bar' | 'parts'> & {
    score: string;
    bass: string;
    ostinato?: string;
    bar?: number;
    parts?: number;
  },
): Tune {
  const { score, bass, ostinato, bar, parts, ...rest } = o;
  return {
    name,
    bar: bar ?? 6,
    parts: parts ?? 1,
    ...parse(score),
    bass: bassOf(bass),
    ostinato: ostinato?.split(/\s+/).map(noteOf),
    ...rest,
  };
}

export const TUNES = {
  jarra: tune(t('escena.music.la_jarra_rota'), {
    step: 0.29,
    voice: 'laud',
    scale: DORIAN_D,
    breath: 24,
    repeats: 2,
    parts: 2,
    score: `A4 . . F4 G4 A4 | C5 . A4 G4 . F4 | G4 . . E4 F4 G4 | A4 . . . . . |
            D5 . C5 A4 . G4 | F4 . G4 A4 . C5 | B4 . A4 G4 . E4 | D4 . . . . . |
            D5 . . E5 F5 . | E5 . D5 C5 . A4 | C5 . . D5 E5 . | D5 . C5 A4 . . |
            F5 . E5 D5 . C5 | A4 . C5 D5 . E5 | F5 . E5 D5 . C5 | D5 . . . . -`,
    bass: `D3 A3 | F3 C3 | C3 G3 | A2 E3 | D3 A3 | F3 C3 | G2 D3 | D3 A2 |
           D3 A3 | C3 G3 | A2 E3 | D3 A3 | F3 C3 | A2 E3 | C3 G3 | D3 D3`,
  }),
  camino: tune(t('escena.music.el_camino_real'), {
    step: 0.25,
    voice: 'laud',
    scale: MIXO_G,
    breath: 18,
    repeats: 2,
    parts: 2,
    score: `G4 . B4 D5 . B4 | C5 . E5 D5 B4 G4 | A4 . B4 C5 . A4 | B4 G4 . D4 . . |
            G4 . B4 D5 . G5 | F5 . D5 C5 . A4 | B4 . G4 A4 . F4 | G4 . . - . . |
            D5 . . E5 . F5 | G5 . F5 E5 . D5 | C5 . . A4 . C5 | B4 . A4 G4 . . |
            D5 . E5 F5 . D5 | E5 . C5 A4 . C5 | B4 . G4 A4 . F4 | G4 . . . . -`,
    bass: `G2 D3 | C3 G2 | D3 A2 | G2 D3 | G2 D3 | F2 C3 | D3 A2 | G2 D3 |
           D3 A2 | G2 D3 | F2 C3 | G2 D3 | D3 A2 | C3 G2 | D3 A2 | G2 G2`,
  }),
  velas: tune(t('escena.music.velas_en_la_bodega'), {
    step: 0.36,
    voice: 'flauta',
    scale: AEOLIAN_A,
    breath: 18,
    repeats: 1,
    parts: 2,
    calm: true,
    score: `E5 . . D5 C5 . | B4 . . A4 . . | C5 . D5 E5 . . | A4 . . . . . |
            G4 . A4 B4 . . | C5 . B4 A4 . G4 | E4 . . G4 . A4 | A4 . . . . - |
            A5 . . G5 E5 . | F5 . . E5 . . | D5 . E5 F5 . D5 | E5 . . . . . |
            C5 . D5 E5 . G5 | F5 . E5 D5 . C5 | B4 . . G4 . B4 | A4 . . . . -`,
    bass: `A2 E3 | E2 B2 | A2 E3 | A2 E3 | G2 D3 | F2 C3 | E2 B2 | A2 A2 |
           F2 C3 | D3 A2 | D3 A2 | E2 B2 | A2 E3 | D3 A2 | E2 B2 | A2 A2`,
  }),
  leyenda: tune(t('escena.music.gremio_de_leyenda'), {
    step: 0.27,
    voice: 'laud',
    scale: MIXO_D,
    breath: 18,
    repeats: 2,
    parts: 2,
    score: `D5 . . A4 . D5 | F#5 . E5 D5 . A4 | B4 . D5 A4 . F#4 | E4 . F#4 A4 . . |
            D5 . . A4 . D5 | F#5 . A5 G5 . F#5 | E5 . C5 D5 . E5 | D5 . . . . - |
            A5 . . G5 . F#5 | G5 . . E5 . C5 | D5 . E5 F#5 . G5 | A5 . . . . . |
            A5 . G5 F#5 . E5 | D5 . C5 B4 . A4 | B4 . C5 D5 . E5 | D5 . . . . -`,
    bass: `D3 A3 | D3 A2 | G2 D3 | A2 E3 | D3 A3 | D3 A2 | C3 G3 | D3 D3 |
           D3 A3 | C3 G3 | D3 A2 | D3 A3 | D3 A2 | G2 D3 | C3 G3 | D3 D3`,
  }),
  antorchas: tune(t('escena.music.antorchas_en_el_camino'), {
    step: 0.3,
    voice: 'flauta',
    scale: PHRYGIAN_D,
    breath: 6,
    repeats: 3,
    drum: 'X..x..',
    ostinato: 'D3 A3 Bb3 A3 D3 A3',
    score: `D5 . . . . . | Eb5 . D5 C5 . . | D5 . . - . . | A4 . Bb4 A4 G4 . |
            F4 . . G4 . A4 | Bb4 . A4 G4 . F4 | Eb4 . F4 Eb4 . D4 | D4 . . - . .`,
    bass: 'D2 A2 | Eb2 Bb2 | D2 A2 | D2 A2 | F2 C3 | G2 D3 | Eb2 Bb2 | D2 D2',
  }),
  armas: tune(t('escena.music.a_las_armas'), {
    step: 0.19,
    voice: 'laud',
    scale: PHRYGIAN_D,
    breath: 0,
    repeats: 4,
    drum: 'X.xX.x',
    shaker: '.x.x.x',
    ostinato: 'D2 D3 A2 D3 Bb2 D3',
    score: `D5 . A4 D5 . F5 | Eb5 . D5 C5 . A4 | Bb4 . A4 G4 . A4 | D4 . . D4 Eb4 F4 |
            G4 . A4 Bb4 . C5 | D5 . C5 Bb4 . A4 | G4 . F4 Eb4 . Eb4 | D4 . . - . -`,
    bass: 'D2 A2 | Eb2 Bb2 | G2 D3 | D2 A2 | G2 D3 | Bb2 F3 | Eb2 Bb2 | D2 D2',
  }),
  brindis: tune(t('escena.music.brindis'), {
    step: 0.17,
    voice: 'laud',
    scale: MAJOR_G,
    breath: 4,
    repeats: 1,
    drum: 'X..x..',
    shaker: '.x.x.x',
    score: `D5 B4 G4 D5 B4 G4 | E5 C5 A4 E5 C5 A4 | D5 B4 G4 B4 D5 G5 | F#5 . D5 E5 . F#5 |
            G5 . D5 B4 . G4 | C5 . E5 D5 . B4 | A4 B4 C5 D5 E5 F#5 | G5 . . G4 . -`,
    bass: 'G2 D3 | C3 G3 | G2 D3 | D3 A2 | G2 D3 | C3 G2 | D3 A2 | G2 G2',
  }),
  molino: tune(t('escena.music.el_molino_de_la'), {
    step: 0.2,
    bar: 8,
    voice: 'laud',
    scale: DORIAN_A,
    breath: 8,
    repeats: 2,
    parts: 2,
    drum: 'X...x...',
    score: `A4 . E4 A4 B4 . C5 D5 | E5 . A5 . G5 E5 D5 B4 | C5 . B4 A4 G4 . E4 G4 | A4 B4 C5 A4 B4 . G4 . |
            A4 . E4 A4 B4 . C5 D5 | E5 . F#5 G5 A5 . G5 E5 | D5 B4 G4 B4 A4 G4 E4 G4 | A4 . . . - . . . |
            A5 . G5 E5 G5 . E5 D5 | E5 . D5 B4 A4 . G4 B4 | C5 . D5 E5 A5 . E5 D5 | E5 . A5 . E5 . D5 . |
            A5 . G5 E5 G5 . E5 D5 | C5 D5 E5 C5 D5 . B4 G4 | A4 B4 C5 D5 E5 D5 C5 B4 | A4 . . . - . . .`,
    bass: `A2 E3 | A2 E3 | G2 D3 | E2 B2 | A2 E3 | C3 G3 | G2 D3 | A2 A2 |
           A2 E3 | G2 D3 | C3 G3 | A2 E3 | A2 E3 | C3 G3 | G2 D3 | A2 A2`,
  }),
  nana: tune(t('escena.music.nana_junto_al_fuego'), {
    step: 0.42,
    voice: 'flauta',
    scale: MAJOR_G,
    breath: 12,
    repeats: 1,
    parts: 2,
    calm: true,
    drone: true,
    score: `D5 . . B4 . G4 | A4 . B4 C5 . A4 | B4 . . G4 . E4 | D4 . . . . - |
            G4 . A4 B4 . D5 | E5 . D5 C5 . A4 | B4 . G4 A4 . F#4 | G4 . . . . - |
            B4 . . D5 . E5 | D5 . B4 A4 . . | G4 . A4 B4 . A4 | G4 . E4 D4 . . |
            E4 . G4 A4 . B4 | C5 . B4 A4 . G4 | A4 . . D4 . F#4 | G4 . . . . -`,
    bass: `G2 D3 | D3 A2 | E2 B2 | D3 A2 | G2 D3 | C3 G2 | D3 A2 | G2 G2 |
           G2 D3 | G2 D3 | E2 B2 | C3 G2 | C3 G2 | A2 E3 | D3 A2 | G2 G2`,
  }),
  herrero: tune(t('escena.music.el_martillo_del_herrero'), {
    step: 0.21,
    bar: 8,
    voice: 'laud',
    scale: MAJOR_D,
    breath: 8,
    repeats: 2,
    parts: 2,
    drum: 'X..xX..x',
    score: `D4 F#4 A4 D5 . A4 F#4 A4 | B4 . G4 B4 D5 . B4 G4 | A4 . F#4 A4 D5 . E5 F#5 | E5 . C#5 A4 E4 . . - |
            D4 F#4 A4 D5 . A4 F#4 A4 | G4 . B4 D5 G5 . F#5 E5 | F#5 D5 E5 C#5 D5 B4 A4 F#4 | D5 . A4 . D4 . - . |
            F#5 . E5 D5 A4 . D5 F#5 | G5 . F#5 E5 B4 . E5 G5 | F#5 . E5 D5 C#5 . B4 A4 | B4 C#5 D5 E5 F#5 . E5 . |
            F#5 . E5 D5 A4 . D5 F#5 | G5 . B5 A5 G5 . F#5 E5 | D5 F#5 E5 C#5 D5 A4 F#4 A4 | D5 . . . D4 . - .`,
    bass: `D3 A2 | G2 D3 | D3 A2 | A2 E3 | D3 A2 | G2 D3 | A2 E3 | D3 D3 |
           D3 A2 | E3 B2 | D3 A2 | A2 E3 | D3 A2 | G2 D3 | A2 E3 | D3 D3`,
  }),
  lluvia: tune(t('escena.music.lluvia_en_el_tejado'), {
    step: 0.38,
    voice: 'laud',
    scale: AEOLIAN_E,
    breath: 14,
    repeats: 1,
    parts: 2,
    calm: true,
    score: `E5 . . B4 . G4 | A4 . B4 G4 . E4 | F#4 . G4 A4 . B4 | B4 . . . . - |
            E5 . F#5 G5 . E5 | D5 . B4 C5 . A4 | B4 . G4 F#4 . D4 | E4 . . . . - |
            G5 . . F#5 . E5 | D5 . . B4 . . | C5 . D5 E5 . G5 | F#5 . . . . - |
            E5 . D5 B4 . G4 | A4 . B4 C5 . A4 | B4 . A4 G4 . F#4 | E4 . . . . -`,
    bass: `E2 B2 | A2 E3 | D3 A2 | B2 F#3 | E2 B2 | G2 D3 | D3 A2 | E2 E2 |
           C3 G2 | G2 D3 | A2 E3 | B2 F#3 | C3 G2 | A2 E3 | B2 F#3 | E2 E2`,
  }),
  zancos: tune(t('escena.music.los_zancos_de_la'), {
    step: 0.22,
    voice: 'flauta',
    scale: MAJOR_G,
    breath: 6,
    repeats: 2,
    parts: 2,
    drum: 'X..x..',
    shaker: '.x..x.',
    score: `G4 . B4 D5 . B4 | C5 . E5 D5 . B4 | A4 . B4 C5 B4 A4 | B4 . G4 D4 . . |
            G4 . B4 D5 . G5 | E5 . C5 D5 . B4 | A4 . F#4 A4 . C5 | B4 . G4 G4 . - |
            D5 . G5 G5 . F#5 | E5 . D5 C5 . B4 | C5 . E5 D5 . B4 | A4 . B4 G4 . E4 |
            D5 . G5 G5 . A5 | B5 . A5 G5 . E5 | D5 . B4 A4 . F#4 | G4 . . G4 . -`,
    bass: `G2 D3 | C3 G2 | D3 A2 | G2 D3 | G2 D3 | C3 G2 | D3 A2 | G2 G2 |
           G2 D3 | C3 G2 | C3 G2 | D3 A2 | G2 D3 | G2 D3 | D3 A2 | G2 G2`,
  }),
  romance: tune(t('escena.music.romance_del_caballero'), {
    step: 0.33,
    voice: 'violin',
    scale: DORIAN_D,
    breath: 12,
    repeats: 1,
    parts: 2,
    calm: true,
    drone: true,
    score: `D5 . . C5 . A4 | F4 . G4 A4 . . | C5 . A4 G4 . F4 | E4 . . D4 . - |
            A4 . . C5 . D5 | E5 . F5 D5 . C5 | A4 . G4 F4 . E4 | D4 . . . . - |
            F5 . . E5 . D5 | C5 . A4 C5 . . | D5 . C5 A4 . G4 | A4 . . . . - |
            F4 . G4 A4 . C5 | D5 . E5 F5 . E5 | D5 . C5 A4 . G4 | D4 . . . . -`,
    bass: `D3 A2 | F2 C3 | C3 G2 | A2 E3 | D3 A2 | C3 G2 | A2 E3 | D3 D3 |
           D3 A2 | F2 C3 | D3 A2 | A2 E3 | F2 C3 | D3 A2 | C3 G2 | D3 D3`,
  }),
  patio: tune(t('escena.music.manana_en_el_patio'), {
    step: 0.24,
    bar: 8,
    voice: 'laud',
    scale: MAJOR_F,
    breath: 8,
    repeats: 1,
    parts: 2,
    drum: 'X...x.x.',
    score: `F4 . A4 C5 . A4 F4 A4 | Bb4 . D5 . C5 . A4 . | G4 . Bb4 D5 . C5 Bb4 G4 | A4 . F4 . C4 . - . |
            F4 . A4 C5 . F5 E5 D5 | C5 . A4 . Bb4 . G4 . | A4 C5 G4 Bb4 F4 A4 E4 G4 | F4 . . . F4 . - . |
            C5 . D5 C5 A4 . F4 A4 | Bb4 . C5 D5 . C5 Bb4 . | A4 . Bb4 C5 . F5 . . | E5 . D5 C5 . . - . |
            C5 . D5 C5 A4 . F4 A4 | Bb4 . D5 F5 E5 . D5 C5 | Bb4 A4 G4 A4 Bb4 . G4 E4 | F4 . . . - . . .`,
    bass: `F2 C3 | Bb2 F3 | G2 D3 | C3 G2 | F2 C3 | F2 C3 | C3 G2 | F2 F2 |
           F2 C3 | Bb2 F3 | F2 C3 | C3 G2 | F2 C3 | Bb2 F3 | C3 G2 | F2 F2`,
  }),
  carreta: tune(t('escena.music.la_carreta_del_molinero'), {
    step: 0.23,
    voice: 'laud',
    scale: MIXO_A,
    breath: 8,
    repeats: 2,
    parts: 2,
    drum: 'X..x..',
    score: `A4 . C#5 E5 . C#5 | D5 . F#5 E5 . C#5 | B4 . C#5 D5 . B4 | A4 . E4 A4 . . |
            A4 . C#5 E5 . A5 | G5 . E5 D5 . B4 | C#5 . A4 B4 . G4 | A4 . . A4 . - |
            E5 . A5 A5 . G5 | F#5 . E5 D5 . F#5 | E5 . C#5 A4 . C#5 | B4 . A4 G4 . B4 |
            E5 . A5 A5 . G5 | F#5 . D5 E5 . C#5 | D5 . B4 G4 . B4 | A4 . . . . -`,
    bass: `A2 E3 | D3 A2 | G2 D3 | A2 E3 | A2 E3 | G2 D3 | E2 B2 | A2 A2 |
           A2 E3 | D3 A2 | A2 E3 | G2 D3 | A2 E3 | D3 A2 | G2 D3 | A2 A2`,
  }),
  luna: tune(t('escena.music.la_luna_sobre_el'), {
    step: 0.4,
    voice: 'flauta',
    scale: MAJOR_C,
    breath: 14,
    repeats: 1,
    parts: 2,
    calm: true,
    drone: true,
    score: `E5 . . D5 . C5 | G4 . . . . - | A4 . C5 D5 . E5 | D5 . . . . - |
            E5 . G5 F5 . E5 | D5 . C5 A4 . G4 | A4 . C5 D5 . B4 | C5 . . . . - |
            G5 . . E5 . C5 | F5 . . D5 . B4 | E5 . D5 C5 . A4 | G4 . . . . - |
            A4 . B4 C5 . E5 | D5 . C5 A4 . G4 | F4 . E4 D4 . G4 | C4 . . . . -`,
    bass: `C3 G2 | G2 D3 | F2 C3 | G2 D3 | C3 G2 | G2 D3 | F2 C3 | C3 C3 |
           C3 G2 | G2 D3 | A2 E3 | G2 D3 | F2 C3 | F2 C3 | G2 D3 | C3 C3`,
  }),
  // Los largos: seis partes (la última recuerda a la primera), unos tres minutos y una sola vuelta.
  ronda: tune(t('escena.music.la_ronda_larga'), {
    step: 0.23,
    bar: 8,
    voice: 'laud',
    voices: ['laud', 'violin', 'flauta', 'violin', 'laud', 'laud'],
    scale: DORIAN_D,
    breath: 8,
    repeats: 1,
    parts: 6,
    drum: 'X...x...',
    score: `D4 . F4 A4 D5 . A4 F4 | E4 . G4 C5 . B4 G4 E4 | F4 . A4 C5 F5 . E5 C5 | D5 . C5 A4 . . G4 . |
            D4 . F4 A4 D5 . A4 F4 | G4 . B4 D5 . C5 B4 G4 | A4 . C5 A4 G4 . E4 C4 | D4 . . . D4 . - . |
            D5 . F5 . E5 D5 C5 A4 | C5 . E5 . D5 C5 B4 G4 | A4 . C5 . F5 . E5 C5 | E5 . . C5 A4 . . . |
            D5 . F5 . A5 G5 F5 D5 | G5 . F5 D5 B4 . D5 . | C5 A4 G4 E4 G4 . A4 C5 | D5 . . . - . . . |
            C5 . . . A4 . F4 . | G4 . A4 . C5 . . . | D5 . . C5 A4 . G4 . | A4 . . . . . - . |
            C5 . . . D5 . F5 . | E5 . D5 . C5 . G4 . | A4 . C5 . B4 . G4 . | A4 . . . . . - . |
            G4 . B4 D5 G5 . D5 B4 | F5 . E5 D5 . C5 A4 . | E5 . C5 G4 E5 . D5 C5 | B4 . D5 . G4 . - . |
            G4 . B4 D5 G5 . A5 G5 | F5 . A5 . G5 F5 E5 D5 | E5 . A4 C5 E5 D5 C5 B4 | A4 . . . A4 . - . |
            D4 . . A4 . . F4 . | G4 . . E4 . . C4 . | F4 . G4 A4 C5 . A4 . | G4 . E4 . C5 . . . |
            D4 . . A4 . . D5 . | C5 . . A4 . . F4 . | G4 A4 B4 C5 D5 . B4 G4 | A4 . . . A4 B4 C5 . |
            D5 . A4 F4 D4 . F4 A4 | C5 . G4 E4 C4 . E4 G4 | F4 A4 C5 F5 . E5 C5 . | D5 . C5 A4 G4 . . . |
            D5 . A4 F4 D4 . F4 A4 | B4 . D5 G5 . F5 D5 B4 | C5 . A4 . G4 E4 C4 E4 | D4 . . . - . . .`,
    bass: `D3 A2 | C3 G2 | F2 C3 | D3 A2 | D3 A2 | G2 D3 | A2 E3 | D3 D3 |
           D3 A2 | C3 G2 | F2 C3 | A2 E3 | D3 A2 | G2 D3 | C3 G2 | D3 D3 |
           F2 C3 | C3 G2 | D3 A2 | A2 E3 | F2 C3 | C3 G2 | A2 E3 | A2 E3 |
           G2 D3 | F2 C3 | C3 G2 | G2 D3 | G2 D3 | F2 C3 | A2 E3 | A2 A2 |
           D3 A2 | C3 G2 | F2 C3 | C3 G2 | D3 A2 | F2 C3 | G2 D3 | A2 E3 |
           D3 A2 | C3 G2 | F2 C3 | D3 A2 | D3 A2 | G2 D3 | A2 E3 | D3 D3`,
  }),
  sobremesa: tune(t('escena.music.historias_de_sobremesa'), {
    step: 0.3,
    voice: 'laud',
    voices: ['laud', 'flauta', 'violin', 'flauta', 'laud', 'violin'],
    scale: MIXO_D,
    breath: 12,
    repeats: 1,
    parts: 6,
    score: `D5 . A4 F#4 . A4 | B4 . D5 G5 . F#5 | E5 . C5 G4 . C5 | D5 . . A4 . . |
            D5 . A4 F#4 . A4 | B4 . G4 B4 . D5 | C5 . B4 A4 . G4 | A4 . . . . - |
            F#5 . . E5 . D5 | E5 . C5 G4 . . | D5 . B4 G4 . B4 | A4 . . . . - |
            F#5 . G5 A5 . F#5 | G5 . E5 C5 . E5 | D5 . B4 C5 . A4 | D5 . . . . - |
            E5 . . G5 . E5 | C5 . D5 E5 . . | D5 . B4 G4 . A4 | B4 . . . . - |
            E5 . . G5 . A5 | G5 . E5 C5 . D5 | E5 . D5 C5 . B4 | A4 . . . . - |
            A5 . F#5 D5 . F#5 | G5 . E5 C5 . E5 | F#5 . D5 A4 . D5 | E5 . . C5 . . |
            B4 . D5 G5 . B5 | A5 . F#5 D5 . F#5 | E5 . C5 A4 . C5 | D5 . . . . - |
            F#4 . G4 A4 . D4 | G4 . A4 B4 . G4 | C5 . B4 A4 . E4 | F#4 . . D4 . . |
            F#4 . G4 A4 . D5 | C5 . G4 E4 . G4 | B4 . A4 G4 . E4 | D4 . . . . - |
            D5 . A4 F#4 . A4 | B4 . D5 G5 . A5 | G5 . E5 C5 . E5 | F#5 . . D5 . . |
            A5 . F#5 G5 . E5 | D5 . B4 G4 . B4 | C5 . E5 G4 . C5 | D5 . . . . -`,
    bass: `D3 A2 | G2 D3 | C3 G2 | D3 A2 | D3 A2 | G2 D3 | A2 E3 | D3 A2 |
           D3 A2 | C3 G2 | G2 D3 | D3 A2 | D3 A2 | C3 G2 | G2 D3 | D3 D3 |
           E2 B2 | A2 E3 | G2 D3 | E2 B2 | E2 B2 | C3 G2 | A2 E3 | A2 A2 |
           D3 A2 | C3 G2 | D3 A2 | C3 G2 | G2 D3 | D3 A2 | A2 E3 | D3 D3 |
           D3 A2 | G2 D3 | A2 E3 | D3 A2 | D3 A2 | C3 G2 | G2 D3 | D3 D3 |
           D3 A2 | G2 D3 | C3 G2 | D3 A2 | D3 A2 | G2 D3 | C3 G2 | D3 D3`,
  }),
  brasas: tune(t('escena.music.las_ultimas_brasas'), {
    step: 0.37,
    voice: 'flauta',
    voices: ['flauta', 'laud', 'violin', 'flauta', 'laud', 'flauta'],
    scale: MAJOR_F,
    breath: 14,
    repeats: 1,
    parts: 6,
    calm: true,
    score: `C5 . . A4 . F4 | Bb4 . . D5 . C5 | A4 . F4 G4 . A4 | G4 . . . . - |
            C5 . . F5 . E5 | D5 . C5 Bb4 . . | G4 . A4 Bb4 . G4 | F4 . . . . - |
            F5 . . E5 . D5 | C5 . A4 F4 . . | D5 . C5 Bb4 . A4 | G4 . . . . - |
            D5 . . F5 . D5 | C5 . F5 A4 . . | Bb4 . A4 G4 . E4 | F4 . . . . - |
            D4 . F4 A4 . . | G4 . Bb4 D5 . . | C5 . Bb4 A4 . G4 | A4 . . . . - |
            D5 . . C5 . A4 | Bb4 . A4 G4 . . | E4 . G4 C5 . Bb4 | A4 . . . . - |
            A5 . . G5 . F5 | E5 . G5 C5 . . | D5 . F5 Bb4 . D5 | C5 . . . . - |
            A5 . . G5 . F5 | G5 . E5 C5 . . | D5 . C5 Bb4 . G4 | A4 . . . . - |
            Bb4 . D5 F5 . . | A4 . C5 F5 . . | G4 . Bb4 E5 . D5 | C5 . . . . - |
            Bb4 . D5 F5 . G5 | A5 . F5 C5 . A4 | G4 . C5 E4 . G4 | F4 . . . . - |
            C5 . . A4 . F4 | D5 . . Bb4 . F4 | A4 . C5 F5 . E5 | D5 . . . . - |
            C5 . F5 A4 . C5 | Bb4 . G4 D4 . G4 | G4 . A4 E4 . G4 | F4 . . . . -`,
    bass: `F2 C3 | Bb2 F3 | D3 A2 | C3 G2 | F2 C3 | Bb2 F3 | C3 G2 | F2 F2 |
           D3 A2 | F2 C3 | Bb2 F3 | G2 D3 | Bb2 F3 | F2 C3 | G2 D3 | F2 F2 |
           D3 A2 | G2 D3 | F2 C3 | A2 E3 | D3 A2 | G2 D3 | C3 G2 | F2 C3 |
           F2 C3 | C3 G2 | Bb2 F3 | F2 C3 | F2 C3 | C3 G2 | Bb2 F3 | F2 C3 |
           Bb2 F3 | F2 C3 | G2 D3 | C3 G2 | Bb2 F3 | F2 C3 | C3 G2 | F2 F2 |
           F2 C3 | Bb2 F3 | F2 C3 | D3 A2 | F2 C3 | G2 D3 | C3 G2 | F2 F2`,
  }),
  // ---------- Expedición: de camino, lejos del gremio ----------
  botas: tune(t('escena.music.botas_en_el_barro'), {
    step: 0.22,
    bar: 8,
    voice: 'laud',
    scale: MAJOR_D,
    breath: 8,
    repeats: 2,
    parts: 2,
    drum: 'X...x.x.',
    score: `D4 . F#4 A4 D5 . A4 F#4 | G4 . B4 D5 E5 . D5 B4 | A4 . F#4 A4 B4 A4 G4 E4 | D4 . . . D4 . - . |
            A4 . D5 . F#5 . E5 D5 | C#5 . E5 . A5 . G5 E5 | F#5 E5 D5 C#5 B4 . A4 G4 | F#4 E4 D4 E4 D4 . - .`,
    bass: 'D3 A2 | G2 D3 | A2 E3 | D3 D3 | D3 A2 | A2 E3 | G2 D3 | D3 D3',
  }),
  vado: tune(t('escena.music.mas_alla_del_vado'), {
    step: 0.36,
    voice: 'flauta',
    scale: AEOLIAN_E,
    breath: 12,
    repeats: 2,
    parts: 2,
    calm: true,
    drone: true,
    score: `E5 . . B4 . D5 | E5 . G5 F#5 . D5 | E5 . D5 B4 . A4 | B4 . . . . - |
            G4 . A4 B4 . D5 | C5 . B4 A4 . G4 | F#4 . G4 A4 . F#4 | E4 . . . . -`,
    bass: 'E2 B2 | E2 B2 | G2 D3 | B2 F#3 | G2 D3 | A2 E3 | D3 A2 | E2 E2',
  }),
  sendero: tune(t('escena.music.sendero_de_los_pinos'), {
    step: 0.24,
    voice: 'violin',
    scale: MIXO_A,
    breath: 6,
    repeats: 2,
    parts: 2,
    drum: 'X..x..',
    score: `A4 . C#5 E5 . A5 | G5 . E5 D5 . B4 | C#5 . A4 B4 . G4 | A4 . E4 A4 . - |
            E5 . . F#5 . G5 | A5 . G5 F#5 . E5 | D5 . B4 G4 . B4 | A4 . . A4 . -`,
    bass: 'A2 E3 | G2 D3 | A2 E3 | A2 A2 | A2 E3 | D3 A2 | G2 D3 | A2 A2',
  }),
  ventisca: tune(t('escena.music.ventisca_en_el_paso'), {
    step: 0.3,
    voice: 'violin',
    scale: DORIAN_E,
    breath: 10,
    repeats: 2,
    parts: 2,
    drone: true,
    score: `E5 . . B4 . E5 | F#5 . G5 F#5 . E5 | D5 . B4 A4 . B4 | E4 . . . . - |
            G4 . A4 B4 . D5 | E5 . F#5 D5 . B4 | A4 . F#4 D4 . F#4 | E4 . . . . - |
            B4 . . E5 . F#5 | G5 . . F#5 . E5 | F#5 . E5 D5 . C#5 | B4 . . . . - |
            E5 . G5 B5 . A5 | G5 . F#5 E5 . D5 | B4 . A4 F#4 . D4 | E4 . . . . -`,
    bass: `E2 B2 | D3 A2 | G2 D3 | E2 B2 | G2 D3 | A2 E3 | D3 A2 | E2 E2 |
           E2 B2 | E2 B2 | A2 E3 | B2 F#3 | E2 B2 | A2 E3 | D3 A2 | E2 E2`,
  }),
  hoguera: tune(t('escena.music.hoguera_del_campamento'), {
    step: 0.38,
    voice: 'laud',
    scale: MAJOR_G,
    breath: 14,
    repeats: 1,
    parts: 2,
    calm: true,
    score: `B4 . . A4 . G4 | D4 . . G4 . A4 | B4 . C5 D5 . B4 | A4 . . . . - |
            B4 . . A4 . G4 | E4 . . G4 . A4 | B4 . A4 G4 . F#4 | G4 . . . . - |
            D5 . . E5 . D5 | B4 . . G4 . . | C5 . . B4 . A4 | B4 . G4 E4 . . |
            D5 . . E5 . F#5 | G5 . E5 D5 . B4 | A4 . B4 A4 . F#4 | G4 . . . . -`,
    bass: `G2 D3 | G2 D3 | G2 D3 | D3 A2 | G2 D3 | C3 G2 | D3 A2 | G2 G2 |
           G2 D3 | E2 B2 | C3 G2 | E2 B2 | G2 D3 | C3 G2 | D3 A2 | G2 G2`,
  }),
  mula: tune(t('escena.music.al_paso_de_la_mula'), {
    step: 0.21,
    bar: 8,
    voice: 'flauta',
    scale: MAJOR_C,
    breath: 8,
    repeats: 2,
    parts: 2,
    drum: 'X...x...',
    score: `C5 . G4 . E4 G4 C5 . | D5 . B4 . G4 B4 D5 . | E5 F5 E5 D5 C5 . A4 . | G4 . . . G4 A4 B4 . |
            C5 . G4 . E4 G4 C5 . | D5 . F5 . E5 D5 C5 . | A4 . C5 . B4 . G4 . | C5 . . . C4 . - . |
            E5 . G5 . G5 F5 E5 D5 | C5 . E5 . D5 . B4 . | A4 . C5 E5 A5 . G5 F5 | E5 . D5 . G5 . . . |
            E5 . G5 . G5 F5 E5 D5 | C5 D5 E5 C5 A4 . F4 A4 | G4 . E5 . D5 . B4 . | C5 . . . - . . .`,
    bass: `C3 G2 | G2 D3 | C3 G2 | G2 D3 | C3 G2 | G2 D3 | F2 C3 | C3 C3 |
           C3 G2 | C3 G2 | A2 E3 | G2 D3 | C3 G2 | F2 C3 | G2 D3 | C3 C3`,
  }),
  // ---------- Combate y tensión ----------
  acero: tune(t('escena.music.choque_de_acero'), {
    step: 0.16,
    bar: 8,
    voice: 'laud',
    scale: PHRYGIAN_E,
    breath: 0,
    repeats: 4,
    drum: 'X.x.X.xx',
    shaker: '.x.x.x.x',
    ostinato: 'E2 E3 E2 B2 E2 E3 F2 E3',
    score: `E5 . B4 E5 F5 E5 D5 B4 | C5 . A4 C5 B4 . G4 . | A4 B4 C5 D5 E5 . F5 . | E5 . . . B4 . . - |
            G5 . F5 E5 D5 . E5 F5 | E5 . D5 C5 B4 . A4 . | G4 A4 B4 C5 B4 A4 G4 F4 | E4 . . - E4 . - .`,
    bass: 'E2 B2 | A2 E3 | F2 C3 | E2 B2 | C3 G2 | A2 E3 | D3 A2 | E2 E2',
  }),
  colmillos: tune(t('escena.music.colmillos_en_la_maleza'), {
    step: 0.18,
    voice: 'violin',
    scale: DORIAN_D,
    breath: 0,
    repeats: 4,
    drum: 'X.xX.x',
    shaker: 'x.xx.x',
    ostinato: 'D2 A2 D3 C3 A2 F2',
    score: `D5 . F5 E5 D5 C5 | A4 . C5 D5 . A4 | F5 . E5 D5 C5 A4 | G4 . A4 . . - |
            D5 . A4 D5 F5 G5 | A5 . G5 F5 E5 D5 | C5 A4 G4 E4 F4 G4 | D4 . . - D4 -`,
    bass: 'D2 A2 | F2 C3 | D2 A2 | C3 G2 | D2 A2 | F2 C3 | C3 G2 | D2 D2',
  }),
  niebla: tune(t('escena.music.niebla_en_la_empalizada'), {
    step: 0.34,
    voice: 'flauta',
    scale: AEOLIAN_A,
    breath: 6,
    repeats: 3,
    drum: 'X.....',
    ostinato: 'A2 E3 A2 F3 A2 E3',
    score: `A4 . . . . . | C5 . B4 A4 . . | G4 . . E4 . . | A4 . . - . . |
            F4 . G4 A4 . C5 | B4 . . G4 . . | E4 . F4 E4 . D4 | E4 . . - . .`,
    bass: 'A2 E3 | F2 C3 | G2 D3 | A2 E3 | F2 C3 | G2 D3 | E2 B2 | E2 E2',
  }),
  tambores: tune(t('escena.music.tambores_en_la_colina'), {
    step: 0.17,
    bar: 8,
    voice: 'laud',
    scale: AEOLIAN_A,
    breath: 0,
    repeats: 2,
    parts: 2,
    drum: 'X..xX.x.',
    shaker: '..x...x.',
    ostinato: 'A2 E3 A2 C3 A2 E3 G2 E3',
    score: `A4 . E5 . A4 C5 B4 A4 | G4 . B4 . D5 . B4 G4 | A4 . E5 . F5 E5 D5 C5 | B4 . G4 . E4 . . - |
            A4 . E5 . A4 C5 B4 A4 | G4 A4 B4 C5 D5 . E5 . | F5 E5 D5 C5 B4 . G4 B4 | A4 . . - A4 . - . |
            E5 . . E5 F5 . E5 D5 | C5 . . C5 D5 . C5 B4 | A4 . C5 E5 A5 . G5 F5 | E5 . . . E4 . - . |
            E5 . . E5 F5 . E5 D5 | C5 . D5 E5 F5 . G5 . | A5 G5 F5 E5 D5 C5 B4 G4 | A4 . . - A4 . - .`,
    bass: `A2 E3 | G2 D3 | F2 C3 | E2 B2 | A2 E3 | G2 D3 | F2 C3 | A2 A2 |
           A2 E3 | F2 C3 | A2 E3 | E2 B2 | A2 E3 | F2 C3 | G2 D3 | A2 A2`,
  }),
  furia: tune(t('escena.music.la_furia_del_jefe'), {
    step: 0.16,
    voice: 'violin',
    scale: HARMONIC_D,
    breath: 0,
    repeats: 2,
    parts: 2,
    drum: 'X.xX.x',
    shaker: '.x.x.x',
    ostinato: 'D2 A2 D3 A2 C#3 A2',
    score: `D5 . A4 D5 . F5 | E5 . C#5 A4 . . | Bb4 . A4 G4 . F4 | E4 . F4 G4 . A4 |
            D5 . A4 D5 . F5 | G5 . F5 E5 . D5 | C#5 . E5 A4 . C#5 | D5 . . - . - |
            A5 . . G5 F5 E5 | F5 . . E5 D5 C#5 | D5 . E5 F5 . G5 | A5 . . A4 . - |
            Bb5 . A5 G5 . F5 | E5 . F5 G5 . E5 | C#5 . D5 E5 . C#5 | D5 . . - . -`,
    bass: `D2 A2 | A2 E3 | Bb2 F3 | A2 E3 | D2 A2 | G2 D3 | A2 E3 | D2 D2 |
           D2 A2 | D2 A2 | Bb2 F3 | A2 E3 | G2 D3 | A2 E3 | A2 E3 | D2 D2`,
  }),
  victoria: tune(t('escena.music.victoria'), {
    step: 0.16,
    voice: 'laud',
    scale: MAJOR_D,
    breath: 4,
    repeats: 1,
    drone: true,
    drum: 'X..X..',
    score: `D5 . . A4 . D5 | F#5 . . . . - | E5 . F#5 G5 . E5 | F#5 . . . . - |
            A5 . G5 F#5 . E5 | D5 . E5 F#5 . D5 | E5 . C#5 A4 . C#5 | D5 . . . . -`,
    bass: 'D3 A2 | D3 A2 | A2 E3 | D3 A2 | D3 A2 | G2 D3 | A2 E3 | D3 D3',
  }),
} satisfies Record<string, Tune>;

export type TuneId = keyof typeof TUNES;

/** Qué puede sonar en cada ambiente (el motor lo baraja; ver `nextTune` en audio.ts). */
export const PLAYLISTS: Record<Mood, TuneId[]> = {
  taberna: [
    'jarra',
    'camino',
    'velas',
    'molino',
    'nana',
    'herrero',
    'lluvia',
    'zancos',
    'romance',
    'carreta',
    'luna',
    'ronda',
    'sobremesa',
    'brasas',
  ],
  libre: [
    'leyenda',
    'patio',
    'camino',
    'jarra',
    'velas',
    'molino',
    'nana',
    'herrero',
    'lluvia',
    'zancos',
    'romance',
    'carreta',
    'luna',
    'ronda',
    'sobremesa',
    'brasas',
  ],
  tension: ['antorchas', 'niebla'],
  asalto: ['armas', 'acero', 'tambores'],
  fiesta: ['brindis', 'victoria'],
  expedicion: ['botas', 'vado', 'sendero', 'ventisca', 'hoguera', 'mula'],
  combate: ['acero', 'colmillos', 'armas', 'tambores', 'furia'],
};

/** Nota de la escala a `steps` grados de distancia (para adornos y terceras). */
export function scaleStep(note: number, scale: number[], steps: number): number {
  let n = note;
  let left = Math.abs(steps);
  const dir = Math.sign(steps);
  while (left > 0) {
    n += dir;
    if (scale.includes(((n % 12) + 12) % 12)) left--;
  }
  return n;
}

/**
 * Remates: frases de 2 a 4 s que suenan por encima del tema (que baja un poco mientras tanto)
 * cuando pasa algo: así la fiesta (`brindis`, `victoria`) queda para lo gordo.
 */
export type Sting = 'derrota' | 'caido' | 'encargo' | 'nivel' | 'vuelta';

export interface StingScore {
  voice: Voice;
  step: number;
  melody: (number | null)[];
  rests: Set<number>;
  /** Acorde arpegiado sobre la última nota. */
  chord: number[];
  /** Bordón grave todo el rato. */
  drone?: number;
  /** Un golpe de pandero al empezar. */
  drum?: boolean;
}

function sting(
  o: Omit<StingScore, 'melody' | 'rests' | 'chord'> & { score: string; chord: string },
) {
  const { score, chord, ...rest } = o;
  return { ...parse(score), chord: chord.split(/\s+/).map(noteOf), ...rest };
}

/** Si suenan varios a la vez, el primero de esta lista (ver `audio.sting`). */
export const STING_ORDER: Sting[] = ['derrota', 'caido', 'encargo', 'nivel', 'vuelta'];

export const STINGS: Record<Sting, StingScore> = {
  // Se pierde una pelea o el asalto: baja en re frigio y queda en el aire.
  derrota: sting({
    voice: 'laud',
    step: 0.2,
    drum: true,
    drone: noteOf('D2'),
    score: 'D5 . C5 . Bb4 . A4 . . . . -',
    chord: 'D3 A3 D4 F4',
  }),
  // Cae un héroe: un lamento de flauta sobre bordón.
  caido: sting({
    voice: 'flauta',
    step: 0.26,
    drone: noteOf('D3'),
    score: 'A4 . . G4 . F4 E4 . . D4 . . . . -',
    chord: 'D3 A3 F4',
  }),
  // Encargo cumplido: cadencia que se cierra en casa.
  encargo: sting({
    voice: 'laud',
    step: 0.13,
    score: 'D5 . B4 . A4 B4 G5 . . . -',
    chord: 'G3 D4 G4 B4',
  }),
  // Sube de nivel: un arpegio que sube.
  nivel: sting({
    voice: 'laud',
    step: 0.1,
    score: 'D5 F#5 A5 D6 . . . -',
    chord: 'D4 F#4 A4 D5',
  }),
  // Vuelve una expedición: la llamada de quien llega de lejos.
  vuelta: sting({
    voice: 'flauta',
    step: 0.17,
    drone: noteOf('D3'),
    score: 'A4 . . D5 . . E5 F#5 . . . -',
    chord: 'D3 A3 D4 F#4',
  }),
};
