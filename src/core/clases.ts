/**
 * Cada clase en tres capas (T3.2; `docs/propuesta-combate.md` §3.2, CB4, CB7 y CB9; nombres de U5):
 *
 * - **Pasiva** (siempre puesta, da carácter): el guerrero aguanta, el pícaro esquiva, el mago pega
 *   en área, el clérigo cura con más peso y el explorador pelea de lejos. Va en su ficha
 *   (`core/ficha.ts`, `combatStats`).
 * - **Ataque** (el de siempre: `AbilityId`): se lanza a mano; si no tocas a ese héroe, lo lanza la IA.
 * - **Respuesta** o reacción (la que hay que jugar): desde 4c (R3), cada una tiene un color y para
 *   la intención de un enemigo de ese color (`MoveFamily` en `core/movimientos.ts`). Parar a tiempo
 *   rompe la intención (vuelve a su recarga y se tambalea un momento) y da el extra de cada una
 *   (`RESPUESTAS`; lo que hace, en `core/fight.ts`).
 *
 * **Abanico (CB9, T4.5):** cada clase tiene 3 ataques y 3 respuestas que se abren con el nivel
 * (`ABRE`), y cada héroe lleva uno de cada (el que elija en la pestaña «Tácticas» de su ficha,
 * `Hero.kit`; sin elegir, el primero). Para añadir otro basta una entrada aquí (y su regla en
 * `core/fight.ts`).
 *
 * **Tácticas (CB9, T4.5):** lo que hace la IA con cada botón cuando no lo tocas, en reglas de una
 * lista (condición y acción, hasta `MAX_REGLAS`), con unas de serie por clase (`TACTICAS`,
 * `reglasDeSerie`). El motor las lee de la unidad (`FightUnit.tactics`, de `heroUnit`) en todas las
 * peleas, también en las que se resuelven solas.
 *
 * Solo en el motor nuevo (v2, con Beta): la v1 no las conoce.
 */
import {
  ARBOLES,
  ELIGE_RAMA,
  SEGUNDO_ESPECIAL,
  mejorasDe,
  nodo,
  puede,
  raizDe,
  ramaDe,
  ramasDe,
  type ArbolState,
  type RamaId,
} from './arboles';
import type { ColorR3, MoveId } from './movimientos';
import type { ClassId } from './party';

/**
 * Los ataques: los de siempre (uno por clase, el de salida) y, desde T4.5, dos más por clase que se
 * abren con el nivel (`CLASES`; qué hace cada uno, en `useSkill` de `core/fight.ts`).
 */
export type AtaqueId =
  | 'provocar'
  | 'punalada'
  | 'bola'
  | 'curar'
  | 'andanada'
  // T4.5 (con mecánicas que el motor ya tiene: aturdir, veneno, marcar, barrera, área, curar).
  | 'escudazo'
  | 'tajo'
  | 'hoja_veneno'
  | 'golpe_bajo'
  | 'rayo'
  | 'barrera'
  | 'bendicion'
  | 'castigo'
  | 'lluvia'
  | 'trampa'
  // R3, parte 4b: los del pool que faltaban (de momento, solo en el Campo de pruebas: `NUEVOS`).
  | 'golpe_brutal'
  | 'desgarro'
  | 'cuchillo'
  | 'plaga'
  | 'escarcha'
  | 'lanza_luz'
  | 'luz_sagrada'
  | 'atadura'
  | 'disparo_apuntado'
  | 'flecha_fuego'
  | 'grito'
  // R3, parte 4d: los que faltaban en los árboles (los dos huecos y Levantar).
  | 'danza'
  | 'levantar';

/**
 * Las respuestas (nombres de U5: la del guerrero es Interponerse). Las de T4.5 hacen lo mismo que
 * una de las de salida (`como` en `RESPUESTAS`), con su recarga: así cada clase puede elegir qué
 * familia de intenciones para.
 */
export type RespuestaId =
  | 'interponerse'
  | 'esquivar'
  | 'escudo_arcano'
  | 'purificar'
  | 'tiro_certero'
  | 'muro'
  | 'arremeter'
  | 'zancadilla'
  | 'antidoto'
  | 'parpadeo'
  | 'contrahechizo'
  | 'egida'
  | 'escudo_fe'
  | 'rodar'
  | 'hierbas'
  // R3, parte 4c: las del pool que faltaban (de momento, solo en el Campo de pruebas: `NUEVAS`).
  | 'paso_atras'
  | 'desviar'
  | 'al_vuelo'
  | 'cuerpo_tierra'
  | 'sudor_frio'
  | 'romper'
  | 'escapista'
  | 'liberar'
  | 'disipar'
  | 'silencio'
  // R3, parte 4d: el hueco de Elementos.
  | 'muro_llamas';

/** Las pasivas. */
export type PasivaId = 'aguanta' | 'esquiva' | 'area' | 'cura' | 'lejos';

/** La pasiva de cada clase (desde 4d, lo demás sale de su árbol: `core/arboles.ts`). */
export const CLASES: Readonly<Record<ClassId, { pasiva: PasivaId }>> = {
  guerrero: { pasiva: 'aguanta' },
  picaro: { pasiva: 'esquiva' },
  mago: { pasiva: 'area' },
  clerigo: { pasiva: 'cura' },
  explorador: { pasiva: 'lejos' },
};

/**
 * Las cifras de las pasivas (perillas):
 *
 * - Aguanta: el guerrero se quita esta parte de cada golpe (se suma al Bloqueo).
 * - Esquiva: el pícaro esquiva esta parte de más.
 * - Área: el golpe del mago salpica a los demás enemigos que tiene delante con esta parte.
 * - Cura: lo que multiplica las curas del clérigo (Curar y las demás).
 * - De lejos: el explorador pega desde atrás (le pegan menos: `ranged`) y su golpe no falla.
 */
export const PASIVA = {
  aguanta: 0.06,
  esquiva: 0.06,
  area: 0.07,
  cura: 1.05,
};

/**
 * Quién puede parar con una reacción (4c, pregunta 3): `el`, solo lo que va contra él (las de
 * apartarse); `grupo`, lo que va contra cualquiera de los suyos (las de cubrir); `contra`, al enemigo
 * que se prepara (las amarillas, que van contra lo que hace por los suyos).
 */
export type Quien = 'el' | 'grupo' | 'contra';

/**
 * Las reacciones (4c, cifras aprobadas el 21 de diciembre; se calibran en R3b): su recarga (s), su
 * color (para lo de ese color) y quién puede. Lo que hace cada una al parar, su extra, en
 * `core/fight.ts` (`extra`) con las cifras de `RESPUESTA`. Sin aviso de su color, se gasta (en
 * falso) salvo las verdes, que quitan lo verde que ya tenga el grupo.
 */
export const RESPUESTAS: Readonly<
  Record<RespuestaId, { every: number; color: Exclude<ColorR3, 'negro'>; quien: Quien }>
> = {
  interponerse: { every: 8, color: 'rojo', quien: 'grupo' },
  esquivar: { every: 8, color: 'rojo', quien: 'el' },
  escudo_fe: { every: 8, color: 'rojo', quien: 'grupo' },
  paso_atras: { every: 8, color: 'rojo', quien: 'el' },
  desviar: { every: 9, color: 'naranja', quien: 'grupo' },
  rodar: { every: 8, color: 'naranja', quien: 'el' },
  parpadeo: { every: 8, color: 'naranja', quien: 'el' },
  al_vuelo: { every: 9, color: 'naranja', quien: 'el' },
  muro: { every: 10, color: 'azul', quien: 'grupo' },
  escudo_arcano: { every: 10, color: 'azul', quien: 'grupo' },
  egida: { every: 10, color: 'azul', quien: 'grupo' },
  cuerpo_tierra: { every: 10, color: 'azul', quien: 'grupo' },
  purificar: { every: 12, color: 'verde', quien: 'grupo' },
  antidoto: { every: 12, color: 'verde', quien: 'grupo' },
  hierbas: { every: 12, color: 'verde', quien: 'grupo' },
  sudor_frio: { every: 12, color: 'verde', quien: 'el' },
  romper: { every: 10, color: 'morado', quien: 'el' },
  contrahechizo: { every: 10, color: 'morado', quien: 'grupo' },
  escapista: { every: 10, color: 'morado', quien: 'el' },
  liberar: { every: 12, color: 'morado', quien: 'grupo' },
  arremeter: { every: 9, color: 'amarillo', quien: 'contra' },
  tiro_certero: { every: 9, color: 'amarillo', quien: 'contra' },
  disipar: { every: 10, color: 'amarillo', quien: 'contra' },
  silencio: { every: 12, color: 'amarillo', quien: 'contra' },
  zancadilla: { every: 9, color: 'amarillo', quien: 'contra' },
  // 4d: el hueco de Elementos (rojo, por el grupo: el que cargaba se quema).
  muro_llamas: { every: 9, color: 'rojo', quien: 'grupo' },
};

/** El color de cada especial (R3: el de la reacción que lo para); el de su gesto en la escena. */
export const COLOR_ESPECIAL: Readonly<Partial<Record<AtaqueId, Exclude<ColorR3, 'negro'>>>> = {
  escudazo: 'rojo',
  golpe_brutal: 'rojo',
  tajo: 'azul',
  desgarro: 'verde',
  provocar: 'amarillo',
  punalada: 'rojo',
  danza: 'azul',
  cuchillo: 'naranja',
  hoja_veneno: 'verde',
  golpe_bajo: 'morado',
  rayo: 'naranja',
  bola: 'azul',
  plaga: 'verde',
  escarcha: 'morado',
  barrera: 'amarillo',
  castigo: 'rojo',
  lanza_luz: 'naranja',
  luz_sagrada: 'azul',
  atadura: 'morado',
  curar: 'amarillo',
  levantar: 'amarillo',
  bendicion: 'amarillo',
  disparo_apuntado: 'naranja',
  lluvia: 'azul',
  flecha_fuego: 'verde',
  trampa: 'morado',
  grito: 'amarillo',
};

/**
 * Los ataques (los especiales de los héroes): desde 4d, el **catálogo común**. Cada uno se describe
 * por piezas (`AtaqueDef`) y el motor las junta (`efectoDe` en `core/fight.ts`): así, uno nuevo es
 * casi siempre solo datos, textos y arte. Los golpes son veces su golpe (por la Mente).
 *
 * Las cifras de 4b (aprobadas el 21 de diciembre) y las de antes se calibran en R3b.
 */
export const ATAQUES: Readonly<Record<AtaqueId, AtaqueDef>> = {
  provocar: { every: 12, aviso: 'rapido', a: 'yo', provoca: 6 },
  punalada: {
    every: 10,
    aviso: 'rapido',
    a: 'uno',
    golpe: 3,
    remata: true,
    corta: true,
    certera: true,
  },
  bola: {
    every: 14,
    aviso: 'lento',
    a: 'todos',
    golpe: 1.2,
    corta: true,
    deja: 'burn',
    dot: 0.4,
    lasts: 4,
  },
  curar: { every: 12, aviso: 'medio', a: 'suyo_bajo', cura: 0.3 },
  // La Andanada no está en el pool: sin aviso, como siempre (deja sitio al Disparo apuntado).
  andanada: { every: 10, a: 'uno', golpe: 1.1, veces: 2 },
  // La Embestida (4d: el nombre; sin escudo aturde menos, «el arma mejora, no se exige»).
  escudazo: { every: 12, aviso: 'rapido', a: 'uno', golpe: 1.5, stun: 1, stunEscudo: 1.5 },
  tajo: { every: 14, aviso: 'medio', a: 'alcance', golpe: 0.9 },
  hoja_veneno: {
    every: 12,
    aviso: 'rapido',
    a: 'uno',
    golpe: 1,
    deja: 'poison',
    dot: 1.5,
    lasts: 6,
  },
  golpe_bajo: { every: 12, aviso: 'rapido', a: 'uno', golpe: 2, marca: true },
  rayo: { every: 12, aviso: 'rapido', a: 'uno', golpe: 2.6, salta: 0.5 },
  barrera: { every: 16, aviso: 'medio', a: 'suyo_bajo', barrera: 0.25, lasts: 6, cargado: true },
  bendicion: { every: 16, aviso: 'lento', a: 'suyos', cura: 0.12, bendice: 3, lasts: 6 },
  castigo: { every: 12, aviso: 'medio', a: 'uno', golpe: 2, stun: 1.5, muertos: 1.5 },
  lluvia: { every: 14, aviso: 'lento', a: 'todos', golpe: 0.8 },
  trampa: {
    every: 12,
    aviso: 'medio',
    a: 'uno',
    golpe: 0.8,
    stun: 2.5,
    cargado: true,
    espera: true,
  },
  // R3, parte 4b.
  golpe_brutal: { every: 14, aviso: 'lento', a: 'uno', golpe: 3.2 },
  desgarro: { every: 12, aviso: 'medio', a: 'uno', golpe: 1, deja: 'bleed', dot: 2, lasts: 6 },
  cuchillo: { every: 10, aviso: 'rapido', a: 'atras', golpe: 1.6 },
  plaga: { every: 16, aviso: 'lento', a: 'todos', deja: 'poison', dot: 1, lasts: 6 },
  escarcha: { every: 14, aviso: 'medio', a: 'uno', golpe: 0.6, stun: 3, congela: true },
  lanza_luz: { every: 12, aviso: 'medio', a: 'uno', golpe: 2, ciega: 1.5 },
  luz_sagrada: { every: 14, aviso: 'medio', a: 'todos', golpe: 0.5, deslumbra: true, lasts: 5 },
  atadura: { every: 18, aviso: 'lento', a: 'uno', stun: 5 },
  disparo_apuntado: { every: 12, aviso: 'medio', a: 'uno', golpe: 2.4 },
  flecha_fuego: { every: 12, aviso: 'medio', a: 'uno', golpe: 1, deja: 'burn', dot: 1.5, lasts: 5 },
  grito: { every: 14, aviso: 'rapido', a: 'uno', marca: true },
  // R3, parte 4d (aprobados el 21 de diciembre).
  danza: { every: 14, aviso: 'medio', a: 'segunda', golpe: 0.8 },
  levantar: { every: 20, aviso: 'lento', a: 'caido', levanta: 0.25 },
};

/**
 * Lo que dura el aviso de un especial (s de verdad; regla 6 de R3: entre 1,5 y 3). Desde 4b, los
 * héroes avisan como los enemigos: el especial se carga ese rato (quieto, sin golpes normales) y
 * luego sale.
 */
export const AVISO = { rapido: 1.5, medio: 2.2, lento: 3 } as const;

/** Lo que fallan de más los deslumbrados (la Luz sagrada, 4b). */
export const DESLUMBRA = 0.25;
export type Aviso = keyof typeof AVISO;

/**
 * A quién va un especial: `uno`, su blanco; `todos`, los que tiene delante; `alcance`, los que
 * alcanza su cuerpo a cuerpo (la primera línea); `atras`, el de más atrás; `suyo_bajo`, el más
 * tocado de los suyos; `suyos`, todos los suyos; `yo`, él mismo; `segunda`, los de la segunda
 * línea (sin ella, todos; la Danza de hojas); `caido`, uno de los suyos caído (Levantar).
 */
export type Apunta =
  'uno' | 'todos' | 'alcance' | 'atras' | 'suyo_bajo' | 'suyos' | 'yo' | 'segunda' | 'caido';

/** Las piezas de un especial (catálogo común, 4d). */
export interface AtaqueDef {
  every: number;
  /** Su aviso (sin él, sale al momento). */
  aviso?: Aviso;
  a: Apunta;
  /** Veces su golpe (por la Mente) a cada uno, y cuántas veces seguidas (si sigue en pie). */
  golpe?: number;
  veces?: number;
  /** Aturde estos s; con `congela`, congelado (un crítico o un especial lo rompen antes). */
  stun?: number;
  congela?: true;
  /** Lo que deja: veneno, sangre o fuego, `dot` veces su golpe en `lasts` s, sin defensa. */
  deja?: 'poison' | 'bleed' | 'burn';
  dot?: number;
  /** Lo que dura lo que deja (y la barrera y el deslumbrado). */
  lasts?: number;
  /** Lo marca: recibe más (como el Tiro certero). */
  marca?: true;
  /** Segundos que deja ciegos (sin pegar) a los no muertos (la Lanza de luz). */
  ciega?: number;
  /** Deslumbra (fallan más, `DESLUMBRA`) `lasts` s. */
  deslumbra?: true;
  /** Cura esta parte de su vida (por la Mente y la pasiva Cura). */
  cura?: number;
  /** Una barrera de esta parte de su vida (por la Mente) durante `lasts` s. */
  barrera?: number;
  /** Atrae los golpes estos s (y se defiende más). */
  provoca?: number;
  /** Remata (×`REMATA` al que está bajo `REMATA_BAJO`) y corta lo que se corta (T3.2). */
  remata?: true;
  corta?: true;
  /** Con escudo puesto, aturde esto en lugar de `stun` (la Embestida). */
  stunEscudo?: number;
  /** Levanta a un caído con esta parte de su vida. */
  levanta?: number;
  /** Empieza la pelea ya cargado (los de preparar la pelea: Trampa y Barrera). */
  cargado?: true;
  /**
   * Se queda entre las dos líneas hasta que uno salte o cargue y caiga en ella: entonces hace lo
   * suyo y empieza la recarga (la Trampa). Sin las dos líneas (el asalto), al momento.
   */
  espera?: true;
  // Los añadidos del pool (R3b).
  /** Si tumba a su blanco, salta a otro con esta parte del golpe (el Rayo). */
  salta?: number;
  /** A los no muertos, el golpe por esto (el Castigo). */
  muertos?: number;
  /** Les da esta defensa durante `lasts` s (la Bendición). */
  bendice?: number;
  /** Crítico seguro si el blanco está pegando a otro (la Puñalada). */
  certera?: true;
}

/**
 * Lo que hacen al parar (perillas, en `core/fight.ts`; 4c):
 *
 * - `tambalea`: lo de siempre al parar: el enemigo se tambalea (aturdido) estos s.
 * - `aturde`: Arremeter y Romper ataduras lo dejan aturdido estos s.
 * - `devuelve`: Interponerse devuelve esta parte del golpe al que pegó.
 * - `critico`: el crítico de Esquivar y del disparo de Paso atrás (veces su golpe); `pasoAtras`, s
 *   que espera ese disparo.
 * - `cura`, `curaTodos`: Escudo de fe (al protegido) y Égida (a todos), parte de su vida.
 * - `desvia`: Desviar también para el siguiente tiro de ese enemigo si llega en estos s.
 * - `rodar`: Rodar quita esta parte de la recarga de su especial; `arcano`, s que quita el Escudo
 *   arcano por cada héroe al que iba a dar.
 * - `provoca`: s que los golpes de ese enemigo van al del Muro.
 * - `agacha` y `agachaS`: lo que esquiva de más el grupo con ¡Cuerpo a tierra! y cuánto.
 * - `inmune`: s de Antídoto (a lo verde) y Liberar (a lo morado).
 * - `hierbas` y `hierbasS`: lo que regeneran las Hierbas por s (parte de su vida) y cuánto.
 * - `furor` y `furorS`: lo que pega de más con Aguantar y cuánto.
 * - `devuelveMax`: lo más que inmoviliza el Contrahechizo al que lo lanzó (s).
 * - `oculto`: s que nadie apunta al del Escapista.
 * - `silencio`: s sin poder usar nada amarillo.
 * - `mark` y `markFor`: lo que recibe de más el marcado y cuánto le dura; `shot`, lo que pega el
 *   Tiro certero (veces su golpe); `roba`, lo que roba la Zancadilla (veces su golpe).
 * - `llamas` y `llamasS`: lo que quema el Muro de llamas al que cargaba (veces su golpe) y en
 *   cuántos s (4d).
 */
export const RESPUESTA = {
  tambalea: 0.5,
  aturde: 2,
  devuelve: 0.5,
  critico: 2,
  pasoAtras: 5,
  cura: 0.1,
  curaTodos: 0.08,
  desvia: 8,
  rodar: 0.5,
  arcano: 1,
  provoca: 4,
  agacha: 0.2,
  agachaS: 4,
  inmune: 8,
  hierbas: 0.03,
  hierbasS: 5,
  furor: 0.3,
  furorS: 6,
  devuelveMax: 3,
  oculto: 3,
  silencio: 8,
  mark: 0.25,
  markFor: 6,
  shot: 1.2,
  roba: 1,
  llamas: 1,
  llamasS: 4,
};

/** Todo lo del árbol de una clase (el Campo de pruebas, que lo tiene todo). */
export function delArbol(cls: ClassId): { ataques: AtaqueId[]; respuestas: RespuestaId[] } {
  const ns = ARBOLES[cls];
  return {
    ataques: ns.flatMap((n) => (n.k === 'especial' ? [n.ataque] : [])),
    respuestas: ns.flatMap((n) => (n.k === 'reaccion' ? [n.respuesta] : [])),
  };
}

/** Lo que lleva un héroe en la pelea (`kitDe`). */
export interface KitPelea {
  pasiva: PasivaId;
  ataque: AtaqueId;
  respuesta: RespuestaId;
  /** El segundo especial (desde el nivel 15). */
  ataque2?: AtaqueId;
  rama?: RamaId;
  /** Lo que lleva con su mejora. */
  mejoras: (AtaqueId | RespuestaId)[];
}

/**
 * Lo que lleva un héroe (4d): su pasiva y, de lo que ha elegido, lo que puede llevar de su árbol
 * (`puede` en `core/arboles.ts`: su rama o el nodo inicial, su nivel y lo investigado en `st`);
 * si no, lo del nodo inicial. Sin `st`, nada investigado: solo el nodo inicial.
 */
export function kitDe(cls: ClassId, lvl: number, elegido: Kit = {}, st?: ArbolState): KitPelea {
  const raiz = raizDe(cls);
  const rama =
    elegido.rama && lvl >= ELIGE_RAMA && ramasDe(cls).includes(elegido.rama)
      ? elegido.rama
      : undefined;
  const quien = { cls, lvl, rama };
  const vale = (id: string | undefined, k: 'especial' | 'reaccion') => {
    const n = id ? nodo(id) : undefined;
    return !!n && n.k === k && puede(n, quien, st);
  };
  const ataque = vale(elegido.ataque, 'especial') ? elegido.ataque! : raiz.ataque;
  const ataque2 =
    lvl >= SEGUNDO_ESPECIAL && elegido.ataque2 !== ataque && vale(elegido.ataque2, 'especial')
      ? elegido.ataque2
      : undefined;
  const respuesta = vale(elegido.respuesta, 'reaccion') ? elegido.respuesta! : raiz.respuesta;
  const lleva: string[] = [ataque, respuesta, ...(ataque2 ? [ataque2] : [])];
  return {
    pasiva: raiz.pasiva,
    ataque,
    respuesta,
    ...(ataque2 ? { ataque2 } : {}),
    ...(rama ? { rama } : {}),
    mejoras: mejorasDe(quien, st).filter((m) => lleva.includes(m)),
  };
}

/**
 * Una regla de las tácticas: qué botón (`usa`) y cuándo (`si`).
 *
 * - `listo`: en cuanto esté listo.
 * - `aliado_bajo`: si alguno de los suyos baja de `bajo` de su vida.
 * - `intencion`: si un enemigo avisa de algo que este botón para (con `mov`, solo de ese
 *   movimiento: «guárdala para las cargas»). La IA lo hace **con el abanico** (4d: `reflejo` del
 *   héroe e `IA_HEROES` en `core/fight.ts`): jugar a tiempo sale mejor. Con el ataque, si es uno que también para algo
 *   (la Puñalada corta, la Bola rompe la barrera).
 *
 * Nuevas de T4.5 (propuestas al usuario; baratas, con lo que el motor ya sabe):
 *
 * - `yo_bajo`: si su vida baja de `bajo`.
 * - `jefe`: si tiene delante a un jefe (y va contra él).
 * - `enemigos`: si tiene delante `n` enemigos o más (para las áreas).
 * - `delante`: si pelea en la primera línea.
 */
export type Condicion =
  | { si: 'listo' }
  | { si: 'aliado_bajo'; bajo: number }
  | { si: 'intencion'; mov?: MoveId }
  | { si: 'yo_bajo'; bajo: number }
  | { si: 'jefe' }
  | { si: 'enemigos'; n: number }
  | { si: 'delante' };

export type CondicionId = Condicion['si'];

export interface Tactica {
  usa: 'ataque' | 'respuesta';
  cuando: Condicion;
}

/** Cuántas reglas puede llevar un héroe (CB9: «tres o cuatro»; L17 a). */
export const MAX_REGLAS = 4;

/** Las condiciones, en el orden del desplegable, y con qué botón tienen sentido. */
export const CONDICIONES: readonly { si: CondicionId; usa: readonly Tactica['usa'][] }[] = [
  { si: 'listo', usa: ['ataque', 'respuesta'] },
  { si: 'aliado_bajo', usa: ['ataque', 'respuesta'] },
  { si: 'intencion', usa: ['ataque', 'respuesta'] },
  { si: 'yo_bajo', usa: ['ataque', 'respuesta'] },
  { si: 'jefe', usa: ['ataque', 'respuesta'] },
  { si: 'enemigos', usa: ['ataque', 'respuesta'] },
  { si: 'delante', usa: ['ataque', 'respuesta'] },
];

/** Una condición con sus cifras de serie (al elegirla en el desplegable). */
export function condicionDeSerie(si: CondicionId): Condicion {
  switch (si) {
    case 'aliado_bajo':
      return { si, bajo: 0.5 };
    case 'yo_bajo':
      return { si, bajo: 0.3 };
    case 'enemigos':
      return { si, n: 3 };
    default:
      return { si } as Condicion;
  }
}

/** Si dos listas de reglas son la misma (para saber si son las de serie). */
export const mismasReglas = (a: readonly Tactica[], b: readonly Tactica[]): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** Las tácticas de serie de cada clase (lo que hacía la IA antes, más las respuestas). */
export const TACTICAS: Readonly<Record<ClassId, readonly Tactica[]>> = {
  guerrero: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
  picaro: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
  mago: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
  clerigo: [
    { usa: 'ataque', cuando: { si: 'aliado_bajo', bajo: 0.6 } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
  explorador: [
    { usa: 'ataque', cuando: { si: 'listo' } },
    { usa: 'respuesta', cuando: { si: 'intencion' } },
  ],
};

/** La clase de una respuesta (para las tácticas de serie). */
export const claseDe = (r: RespuestaId): ClassId => nodo(r)!.cls;

/** La clase de un ataque (la Andanada, del explorador, ya no está en ningún árbol). */
export const claseDeAtaque = (a: AtaqueId): ClassId =>
  a === 'andanada' ? 'explorador' : nodo(a)!.cls;

/**
 * Lo que un héroe guarda de lo suyo para la pelea (CB9, T4.5): el ataque y la respuesta que lleva
 * (del abanico abierto) y sus tácticas (sin ellas, las de serie de su clase).
 */
export interface Kit {
  ataque?: AtaqueId;
  respuesta?: RespuestaId;
  /** El segundo especial (desde el nivel 15) y la rama (la subclase, desde el 5). */
  ataque2?: AtaqueId;
  rama?: RamaId;
  tacticas?: readonly Tactica[];
}

/** Los ataques que cuidan de los suyos: de serie, solo cuando alguno baja (como Curar). */
const CUIDA: readonly AtaqueId[] = ['curar', 'bendicion', 'barrera'];

/**
 * Las tácticas de serie de un héroe: las de su clase, con la regla del ataque según el que lleve
 * (los que cuidan, cuando alguno de los suyos baja; los demás, en cuanto estén listos). Con el de
 * salida, las de `TACTICAS` tal cual.
 */
export function reglasDeSerie(cls: ClassId, ataque: AtaqueId = raizDe(cls).ataque): Tactica[] {
  const cuando: Condicion = CUIDA.includes(ataque)
    ? { si: 'aliado_bajo', bajo: 0.6 }
    : { si: 'listo' };
  return TACTICAS[cls].map((x) => (x.usa === 'ataque' ? { usa: 'ataque', cuando } : x));
}

/** Las tácticas con que pelea un héroe (con lo que lleva): las suyas o las de serie. */
export function tacticasDe(cls: ClassId, lvl: number, kit?: Kit, st?: ArbolState): Tactica[] {
  return kit?.tacticas
    ? limpiaTacticas(kit.tacticas)
    : reglasDeSerie(cls, kitDe(cls, lvl, kit, st).ataque);
}

/**
 * Las tácticas, limpias: hasta `MAX_REGLAS`, y solo condiciones con sentido para su botón (lo que
 * llega de la interfaz o de una partida vieja).
 */
export function limpiaTacticas(ts: readonly Tactica[]): Tactica[] {
  return ts
    .filter((x) => CONDICIONES.some((c) => c.si === x.cuando.si && c.usa.includes(x.usa)))
    .slice(0, MAX_REGLAS)
    .map((x) => ({ usa: x.usa, cuando: { ...x.cuando } }));
}

/**
 * Lo que guarda un héroe, limpio (la acción `heroKit`): la rama (de su clase, desde el nivel 5),
 * y los especiales y la reacción que puede llevar de su árbol (`kitDe`; lo del nodo inicial no se
 * guarda: es lo de serie); las tácticas, limpias. Sin nada, `undefined` (lo de serie).
 */
export function limpiaKit(
  h: { cls: ClassId; lvl: number },
  kit: Kit,
  st?: ArbolState,
): Kit | undefined {
  const k = kitDe(h.cls, h.lvl, kit, st);
  const raiz = raizDe(h.cls);
  const out: Kit = {
    ...(k.rama ? { rama: k.rama } : {}),
    ...(k.ataque !== raiz.ataque ? { ataque: k.ataque } : {}),
    ...(k.ataque2 ? { ataque2: k.ataque2 } : {}),
    ...(k.respuesta !== raiz.respuesta ? { respuesta: k.respuesta } : {}),
    ...(kit.tacticas ? { tacticas: limpiaTacticas(kit.tacticas) } : {}),
  };
  return Object.keys(out).length ? out : undefined;
}

/**
 * Lo que guardaba un héroe de antes de los árboles (4d): la rama, por lo que llevaba (si era de una
 * rama); lo que ya no puede llevar, fuera (sin sala, se queda con el nodo inicial). Las tácticas,
 * igual. Muta el héroe.
 */
export function migraKit(h: { cls: ClassId; lvl: number; kit?: Kit }, st?: ArbolState): void {
  if (!h.kit) return;
  const rama =
    h.kit.rama ??
    (h.lvl >= ELIGE_RAMA
      ? [h.kit.ataque, h.kit.respuesta].map((id) => (id ? ramaDe(id) : undefined)).find((r) => r)
      : undefined);
  const kit = limpiaKit(h, { ...h.kit, ...(rama ? { rama } : {}) }, st);
  if (kit) h.kit = kit;
  else delete h.kit;
}
