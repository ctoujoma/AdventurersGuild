/**
 * La ficha de combate de un héroe (CB2, opción a): de sus atributos, su nivel, su clase y su equipo
 * salen sus cifras de pelea. Una sola cuenta para todos los modos que pelean con el motor (jefe,
 * expedición, la pelea de los encargos, asalto y ladrón).
 *
 * - **Fuerza:** vida y golpe cuerpo a cuerpo (pícaro y explorador, a medias con la Destreza).
 * - **Destreza:** ritmo (segundos entre golpes), esquiva, crítico e iniciativa.
 * - **Mente:** habilidades y curas (y el golpe del mago, que es un conjuro).
 * - **Clase:** su base de vida, golpe y defensa; el guerrero arriba, pero no al doble.
 * - **Arma** (`core/armas.ts`): alcance, ritmo, golpe normal, atributo con que se pega y línea.
 * - **Lo demás, por una tabla fija** (`FICHA.tabla`; U3 de `docs/propuesta-unificar.md`): lo que
 *   rasgos, moral, armería y bonos de los complementos suman a una habilidad pasa a la pelea así:
 *   Combate, golpe; Supervivencia, vida; Arcano, Mente; Trampas, crítico.
 * - **Equipo por ranura** (U6): arma, golpe y lo de su hilo (vida, crítico o Mente), entero a
 *   cualquier clase que la lleve; cuerpo, defensa y vida (coraza y escudo estorban al pícaro, a la maga y al
 *   explorador: pegan algo más despacio); complemento, su efecto y sus bonos por la tabla.
 * - **Efectos del equipo, uno en todas partes** (U4; ids de siempre, que están en las partidas):
 *   Bloqueo (`guard`, −15 % del daño), Suerte (`luck`, como el afortunado: el golpe que le
 *   tumbaría le deja en pie una vez por pelea), Amparo (`ward`, menos golpe fuerte y anula al gafe
 *   del grupo) y Alerta (`ambush`, pega primero y en el asalto despierta al momento).
 * - **Rasgos con efecto propio** (U3): el afortunado, como la Suerte (se suman); el gafe, su grupo
 *   falla más (`FICHA.gafe`), salvo que alguien lleve Amparo.
 *
 * Solo para el motor v2 (Beta encendida). Con la v1 (Beta apagada) se monta con la cuenta de
 * siempre, `heroUnitV1`, que no se toca: así las peleas nuevas sin Beta salen como antes.
 *
 * Perillas para recalibrar (T2.2): `FICHA` (aquí); la defensa y los fallos, `DEF_SCALE` y `MISS`
 * (`core/fight.ts`); los enemigos, `FOE_TUNE_V2` (`core/combat.ts`) y `BANDIT_V2`
 * (`core/balance.ts`).
 */
import { DESPIERTA, despiertas, type DespiertaId } from './despertar';
import { MANEJO, maestriaDe, type EfectoId } from './maestrias';
import { gearList, gearPower, slotOf, type Gear } from './gear';
import type { Facilities, Item } from './model';
import { engineNuevo } from './motor/beta';
import { puntosArma } from '../data/hilos';
import { puntosPieza, type PiezaDa } from '../data/piezas';
import { ARMAS, armaDe, vaCon, type ArmaId, type ConArma, type TipoArma } from './armas';
import { GOLPE_LENTO, lineaHeroe, type Fila } from './filas';
import { ARMORY, PAGA_ALTA } from './balance';
import { attr, skill, skillMods, SKILLS, type ClassId, type Member, type SkillId } from './party';
import { ABILITIES, type AbilityId, type Unit } from './fight';
import {
  ATAQUES,
  PASIVA,
  kitDe,
  tacticasDe,
  type Kit,
  type PasivaId,
  type RespuestaId,
} from './clases';
import type { ArbolState } from './arboles';
import { MOMENTO, enPelea, rasgoMult, rasgoSuma } from './rasgos';

/** Uno del grupo, para lo que vale para todos (el gafe y el Amparo). */
type Companion = Pick<Member, 'traits' | 'perks'> & { worn?: Gear };

/**
 * Lo que pone el sitio donde se pelea: la armería de la casa y con quién pelea (`party`, todo el
 * grupo, él incluido: el gafe de uno hace fallar a todos y el Amparo de uno lo anula).
 */
export interface FichaCtx {
  fac?: Pick<Facilities, 'arm'>;
  party?: readonly Companion[];
  /** Lo investigado del árbol (4d): sin ello, cada héroe lleva solo su nodo inicial. */
  arbol?: ArbolState;
  /** Lo que paga el encargo (el codicioso se esmera desde `PAGA_ALTA`). */
  paga?: number;
}

/** Las cifras de pelea de un héroe (lo que entra en su `Unit`). */
export interface Ficha {
  /** Las legendarias despiertas que lleva (`core/despertar.ts`). */
  despierta: readonly DespiertaId[];
  max: number;
  atk: number;
  def: number;
  /** Segundos entre golpes. */
  every: number;
  /** Con qué pega y su tipo (`core/armas.ts`). */
  arma: ArmaId;
  tipo?: TipoArma;
  /** Lo que multiplica su golpe normal: el arma y la clase (los especiales, no). */
  golpe: number;
  /** Lo de más entre golpes si va y vuelve (el clérigo con maza). */
  lento: number;
  /** Las habilidades que lleva y van con su arma. */
  conArma: (AbilityId | RespuestaId)[];
  /** Lo que tarda en dar el primer golpe (iniciativa). */
  cool: number;
  /** Probabilidad de esquivar un golpe (aparte de los fallos de todos, `MISS`). */
  dodge: number;
  /**
   * Crítico (Destreza y Trampas). Hasta T3.1, la ocasión de crítico tras un golpe; desde T3.2
   * (CB7), lo que pega de más su contraataque (`RESPUESTA.counter` + esto).
   */
  crit: number;
  /** Probabilidad de crítico de sus golpes normales, por su arma (ya cuenta también en `crit`). */
  azar: number;
  /** El efecto de la maestría de su arma, si lo tiene. */
  efecto?: EfectoId;
  /** Parte del daño que se quita (Bloqueo, `guard`). */
  guard: number;
  /** Parte del daño del golpe fuerte que se quita (Amparo, `ward`). */
  brace: number;
  /** Lo que multiplica sus habilidades y sus curas (Mente). */
  mind: number;
  /** Pega el primero (Alerta, `ambush`). */
  first: boolean;
  /**
   * El abanico de «Auto» (4d): la parte de los avisos que su reacción para cuando no la tocas
   * (`FICHA.reflejo`: base, Destreza y Alerta, con tope). Con más, también reacciona antes.
   */
  reflejo: number;
  /** Veces que se libra de caer en una pelea (afortunado y Suerte, `luck`; se suman). */
  luck: number;
  /** Fallos de más en sus golpes (un gafe en el grupo, sin Amparo). */
  miss: number;
  ranged: boolean;
  ability: AbilityId;
  /** Desde 4d: su segundo especial (desde el nivel 15), lo que lleva mejorado y si lleva escudo. */
  ability2?: AbilityId;
  mejoras: (AbilityId | RespuestaId)[];
  escudo: boolean;
  /** Desde T3.2 (`core/clases.ts`): su pasiva, su respuesta y lo que da la pasiva. */
  pasiva: PasivaId;
  response: RespuestaId;
  /** Aguanta (guerrero): la parte de cada golpe que se quita (además del Bloqueo, `guard`). */
  aguanta: number;
  /** Área (mago): lo que salpica su golpe a los demás. */
  splash: number;
  /** Cura (clérigo): lo que multiplica sus curas. */
  care: number;
  /** De lejos (explorador): su golpe no falla. */
  sure: boolean;
}

const ABILITY_OF: Record<ClassId, AbilityId> = {
  guerrero: 'provocar',
  picaro: 'punalada',
  mago: 'bola',
  clerigo: 'curar',
  explorador: 'andanada',
};

/**
 * Las perillas de la ficha (v2). Cifras de partida, elegidas para que las clases se acerquen sin
 * mover mucho la fuerza media de un grupo; la recalibración fina es T2.2.
 */
export const FICHA = {
  /** Vida: base por clase, más por punto de Fuerza y por nivel. */
  hp: { guerrero: 52, clerigo: 50, picaro: 46, explorador: 46, mago: 48 } as Record<
    ClassId,
    number
  >,
  hpF: 2,
  hpLvl: 4,
  /** Golpe: base por clase, más por punto de su atributo de golpe y por nivel. */
  atk: { guerrero: 3, clerigo: 5, picaro: 2, explorador: 4, mago: 4 } as Record<ClassId, number>,
  atkAttr: 0.8,
  atkLvl: 0.8,
  /**
   * La tabla fija (U3): lo que da en la pelea cada punto de habilidad que suman rasgos, moral,
   * armería y bonos de los complementos. Combate, golpe; Supervivencia, vida; Arcano, Mente
   * (parte); Trampas, ocasión de crítico (hasta F3, CB7).
   */
  tabla: { Combate: 0.8, Supervivencia: 3, Arcano: 0.05, Trampas: 0.03 } as Record<SkillId, number>,
  /** Defensa de la clase (sin equipo). */
  def: { guerrero: 3, clerigo: 2, picaro: 1, explorador: 1, mago: 1 } as Record<ClassId, number>,
  /**
   * Lo que multiplica la clase su golpe normal: con el arma de la tabla (`ARMAS`), cada una pega por
   * segundo casi lo de antes de las armas.
   */
  golpe: { guerrero: 0.95, picaro: 1.3, mago: 0.94, clerigo: 0.86, explorador: 1.26 } as Record<
    ClassId,
    number
  >,
  /** Lo que cambia el ritmo del arma cada punto de Destreza sobre 5. */
  everyD: 0.02,
  /** Lo más rápido y lo más lento que deja la Destreza (partes del ritmo de la clase). */
  everyMin: 0.75,
  everyMax: 1.1,
  /** Esquiva por punto de Destreza, y su tope. */
  dodgeD: 0.006,
  dodgeMax: 0.12,
  /** Ocasión de crítico: base y por punto de Destreza. */
  crit: 0.12,
  critD: 0.012,
  /** Mente: lo que multiplica habilidades y curas por punto sobre 5, y sus topes. */
  mindM: 0.04,
  mindMin: 0.85,
  mindMax: 1.5,
  /** Iniciativa: el primer golpe sale a esta parte de su ritmo, menos por punto de Destreza. */
  first: 0.75,
  firstD: 0.03,
  firstMin: 0.2,
  /** Arma: golpe fijo por llevarla y por cada punto de golpe (`puntosArma`), a todos por igual. */
  arma: 1,
  armaPow: 1,
  /** Por cada punto de lo suyo de un hilo (`data/hilos.ts`). */
  hilo: { vida: 6, critico: 0.1, mente: 0.05 },
  /** Cuerpo: defensa según la pieza y por punto; vida por punto y fija. */
  cuerpoDef: { coraza: 1.5, escudo: 1.5, capa: 0.5 } as Record<string, number>,
  cuerpoDefPow: 0.5,
  cuerpoHp: 2,
  cuerpoHpPow: 2,
  /**
   * Lo que da cada punto de una pieza con modelo (`puntosPieza`): en la ranura del cuerpo y, la
   * mitad más o menos, en la de complemento.
   */
  pieza: {
    /** De más en coraza y escudo: la común ya no trae Bloqueo. */
    pesada: 0.75,
    cuerpo: { defensa: 0.9, vida: 5.5, golpe: 0.75, esquiva: 0.02, ritmo: 0, critico: 0, mente: 0 },
    complemento: {
      defensa: 0,
      vida: 3,
      golpe: 0.4,
      esquiva: 0.012,
      ritmo: 0.02,
      critico: 0.035,
      mente: 0.035,
    },
  },
  /**
   * La armadura pesada (coraza y escudo; la capa no) estorba a quien no es guerrero ni clérigo:
   * multiplica el tiempo entre sus golpes. Se puede llevar igual: es un intercambio, no un veto.
   */
  pesada: 1.1,
  pesadaCls: ['picaro', 'mago', 'explorador'] as readonly ClassId[],
  /**
   * El abanico de «Auto» (4d, aprobado): llega a tiempo la mitad de las veces; la Destreza suma por
   * punto sobre 5 (hasta +20 %) y la Alerta (`ambush`), +15 %; como mucho, el 85 %.
   */
  reflejo: { base: 0.5, porD: 0.02, maxD: 0.2, alerta: 0.15, tope: 0.85 },
  /** Efectos del equipo (U4): Bloqueo y Amparo (partes que quitan). */
  guard: 0.15,
  ward: 0.4,
  /** El gafe (U3): fallos de más de todo su grupo, si nadie lleva Amparo. */
  gafe: 0.03,
} as const;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** El abanico de «Auto» con esa Destreza y con Alerta o sin ella (`FICHA.reflejo`). */
export function reflejoDe(de: number, alerta: boolean): number {
  const R = FICHA.reflejo;
  const p = R.base + clamp(R.porD * (de - 5), 0, R.maxD) + (alerta ? R.alerta : 0);
  return Math.round(Math.min(R.tope, p) * 1000) / 1000;
}

/** Lo que da una pieza (bonos y mejoras, sin contar su efecto). */
const powerOf = (it: Item) => gearPower(it) - (it.perk ? 1 : 0);

/**
 * La ficha de combate de un héroe (v2). `worn`: lo que lleva puesto (por defecto, lo suyo);
 * `ctx`: la armería de la casa.
 */
export function combatStats(
  h: Member & { worn?: Gear } & ConArma,
  puesto: Gear | undefined = h.worn,
  ctx: FichaCtx = {},
): Ficha {
  const F = FICHA;
  const c = h.cls;
  // Con qué pega. Lo que no le toca a su clase no cuenta, ni el escudo sin mano libre.
  const { arma: con, puesta } = armaDe(h, puesto?.arma);
  const A = ARMAS[con];
  const worn: Gear = { ...puesto };
  if (!puesta) delete worn.arma;
  if (A.dos && worn.cuerpo?.icon === 'escudo') delete worn.cuerpo;
  const fu = attr(h, 'F', true);
  const de = attr(h, 'D', true);
  const me = attr(h, 'M', true);
  const lvl = Math.max(0, h.lvl - 1);
  let max = F.hp[c] + F.hpF * fu + F.hpLvl * lvl;
  let atk =
    F.atk[c] +
    F.atkAttr * Math.max(...A.attr.map(([f, d, m]) => f * fu + d * de + m * me)) +
    F.atkLvl * lvl;
  let def = F.def[c];
  let rate = clamp(1 - F.everyD * (de - 5), F.everyMin, F.everyMax);
  let dodge = Math.min(F.dodgeMax, F.dodgeD * de);
  let crit = F.crit + F.critD * de;
  let azar = 0;
  let mind = clamp(1 + F.mindM * (me - 5), F.mindMin, F.mindMax);
  let guard = 0;
  let brace = 0;
  let first = false;

  // La tabla (U3): rasgos y moral, la armería y los bonos de los complementos.
  const pts: Record<SkillId, number> = { Combate: 0, Trampas: 0, Arcano: 0, Supervivencia: 0 };
  const armory = ARMORY[ctx.fac?.arm ?? 0] ?? {};
  for (const sk of SKILLS) pts[sk] += skillMods(h, sk, true) + (armory[sk] ?? 0);

  /** Suma los puntos de una pieza, con lo que da cada uno en su ranura. */
  const dePuntos = (p: Partial<Record<PiezaDa, number>>, da: Record<PiezaDa, number>) => {
    const n = (k: PiezaDa) => (p[k] ?? 0) * da[k];
    def += n('defensa');
    max += n('vida');
    atk += n('golpe');
    dodge += n('esquiva');
    rate *= 1 - n('ritmo');
    azar += n('critico');
    crit += n('critico');
    mind += n('mente');
  };

  const arma = worn?.arma;
  if (arma) {
    // Un arma de su clase le suma entera (usuario, 24 dic); la mejora, siempre a golpe.
    const p = puntosArma(arma);
    atk += F.arma + F.armaPow * p.golpe;
    max += F.hilo.vida * p.vida;
    azar += F.hilo.critico * p.critico;
    crit += F.hilo.critico * p.critico;
    mind += F.hilo.mente * p.mente;
  }
  const cuerpo = worn?.cuerpo;
  if (cuerpo) {
    const kind = cuerpo.icon ?? 'coraza';
    def += F.cuerpoDef[kind] ?? 1;
    max += F.cuerpoHp;
    if (cuerpo.pieza) {
      dePuntos(puntosPieza(cuerpo), F.pieza.cuerpo);
      if (kind !== 'capa') def += F.pieza.pesada;
    } else {
      const p = powerOf(cuerpo);
      def += F.cuerpoDefPow * p;
      max += F.cuerpoHpPow * p;
    }
    if (kind !== 'capa' && F.pesadaCls.includes(c)) rate *= F.pesada;
  }
  const comp = worn?.complemento;
  if (comp?.pieza) dePuntos(puntosPieza(comp), F.pieza.complemento);
  else if (comp) {
    // Sus bonos por la tabla, lleve efecto o no (la mejora va con la principal).
    const entries = Object.entries(comp.bonus ?? {}) as [SkillId, number][];
    entries.forEach(([sk, n], i) => (pts[sk] += n + (i === 0 ? (comp.plus ?? 0) : 0)));
  }
  atk += F.tabla.Combate * pts.Combate;
  max += F.tabla.Supervivencia * pts.Supervivencia;
  mind += F.tabla.Arcano * pts.Arcano;
  crit += F.tabla.Trampas * pts.Trampas;

  // Los efectos, vayan en la ranura que vayan (uno de cada basta).
  const perks = new Set(
    (['arma', 'cuerpo', 'complemento'] as const).flatMap((s) => {
      const it = worn?.[s];
      return it?.perk && slotOf(it) ? [it.perk] : [];
    }),
  );
  if (perks.has('guard')) guard = F.guard;
  if (perks.has('ward')) brace = F.ward;
  if (perks.has('ambush')) first = true;
  // Afortunado y Suerte: cada uno, una vez (se suman).
  const luck = (perks.has('luck') ? 1 : 0) + (h.traits.some((t) => t.id === 'afortunado') ? 1 : 0);
  // El gafe del grupo (él incluido) le hace fallar más, salvo que alguien lleve Amparo.
  const party = ctx.party ?? [h];
  const jinxed =
    party.some((m) => m.traits.some((t) => t.id === 'gafe')) &&
    !party.some((m) => m.perks?.includes('ward') || gearList(m).some((i) => i.perk === 'ward')) &&
    !perks.has('ward');
  // La pasiva de su clase (T3.2): Aguanta, Esquiva, Área, Cura o De lejos.
  const kit = kitDe(c, h.lvl, elegido(h), ctx.arbol);
  if (kit.pasiva === 'esquiva') dodge += PASIVA.esquiva;
  // Las legendarias despiertas que lleva (lo demás que hacen, en la propia pelea).
  const despierta = despiertas(worn);
  if (despierta.includes('capa_elfica')) dodge += DESPIERTA.capa_elfica.n;
  // Los rasgos que cambian la ficha (`core/rasgos.ts`; los demás, en la propia pelea).
  const ids = h.traits.map((t) => t.id);
  dodge = Math.max(0, dodge + rasgoSuma(ids, 'esquiva'));
  max += rasgoSuma(ids, 'vida');
  def += rasgoSuma(ids, 'defensa');
  atk *=
    rasgoMult(ids, 'golpe') *
    (con === 'maza' && ids.includes('herrero') ? MOMENTO.herrero.golpe : 1);
  // El manejo de su arma, si es de su rama (y su efecto, en la propia pelea).
  const mae = maestriaDe({ ...h, serie: con }, worn.arma, ctx.arbol);
  const manejo = !!mae.manejo?.tiene;
  if (manejo) rate *= MANEJO.ritmo;
  const every = Math.round(A.every * rate * 100) / 100;
  const escudo = worn.cuerpo?.icon === 'escudo';
  const linea = lineaHeroe(h, con);
  const startAt = first ? 0 : Math.max(F.firstMin, F.first - F.firstD * (de - 5));
  return {
    despierta,
    max: Math.round(max),
    atk: Math.round(atk * 10) / 10,
    def: Math.max(0, def),
    every,
    arma: con,
    ...(A.tipo ? { tipo: A.tipo } : {}),
    golpe:
      Math.round(
        A.golpe * F.golpe[c] * (linea.lento ? GOLPE_LENTO : 1) * (manejo ? MANEJO.golpe : 1) * 1000,
      ) / 1000,
    ...(mae.efecto?.tiene ? { efecto: mae.efecto.n.efecto! } : {}),
    lento: linea.lento ?? 1,
    conArma: [kit.ataque, kit.ataque2, kit.respuesta].filter(
      (x): x is AbilityId | RespuestaId => !!x && vaCon(x, con, escudo),
    ),
    cool: Math.round(every * startAt * 100) / 100,
    dodge: Math.round(dodge * 1000) / 1000,
    crit: Math.round(crit * 1000) / 1000,
    azar: Math.round(azar * 1000) / 1000,
    guard,
    brace,
    mind: Math.round(Math.max(F.mindMin, mind) * 100) / 100,
    first,
    reflejo: reflejoDe(de, first),
    luck,
    miss: jinxed ? F.gafe : 0,
    ranged: !!A.lejos,
    ability: kit.ataque,
    ...(kit.ataque2 ? { ability2: kit.ataque2 } : {}),
    mejoras: kit.mejoras,
    escudo,
    pasiva: kit.pasiva,
    response: kit.respuesta,
    aguanta: kit.pasiva === 'aguanta' ? PASIVA.aguanta : 0,
    splash: kit.pasiva === 'area' && A.tipo === 'magica' ? PASIVA.area : 0,
    care: kit.pasiva === 'cura' ? PASIVA.cura : 1,
    sure: kit.pasiva === 'lejos' && !!A.lejos,
  };
}

/** Lo que ha elegido llevar un héroe de su abanico (CB9, T4.5; sin elegir, lo primero de su clase). */
const elegido = (h: Member): Kit => h.kit ?? {};

/**
 * El gafe oculto se descubre tras su primera pelea con el motor nuevo (T2.4, solo desde la v2: con
 * Beta): en ella hace fallar a todo su grupo, y un malus que no se ve frustra. Los encargos ya
 * descubren cualquier rasgo oculto al volver (`core/resolve.ts`). Muta los rasgos; devuelve a
 * quienes se les ha descubierto.
 */
export function descubreGafe<T extends Pick<Member, 'traits'>>(
  heroes: readonly T[],
  engine: number,
): T[] {
  if (engine < 2) return [];
  return heroes.filter((h) => {
    const g = h.traits.find((t) => t.id === 'gafe' && t.hidden);
    if (g) g.hidden = false;
    return !!g;
  });
}

/**
 * Lo que pesa un héroe en la pelea, con la cuenta del motor con que se va a jugar (`engine`, por
 * defecto el de las peleas nuevas: `engineNuevo()`): la v1 (Beta apagada), la de siempre; desde la
 * v2, su ficha (`combatStats`).
 */
export function heroUnit(
  h: Member & { id: string; name: string; worn?: Gear; fila?: Fila } & ConArma,
  ctx: FichaCtx = {},
  engine = engineNuevo(),
): Unit {
  if (engine < 2) return heroUnitV1(h);
  const f = combatStats(h, h.worn, ctx);
  // Sus rasgos de pelea, también el oculto (el del herrero, solo si lleva la maza).
  const rasgos = h.traits
    .map((t) => t.id)
    .filter((id) => enPelea(id) && (id !== 'herrero' || f.arma === 'maza'));
  const esmero =
    rasgos.includes('codicioso') && (ctx.paga ?? 0) >= PAGA_ALTA ? MOMENTO.codicioso.paga : 0;
  const hermano = h.traits.find((t) => t.id === 'hermano')?.de?.id;
  return {
    id: h.id,
    side: 'h',
    name: h.name,
    kind: h.cls,
    max: f.max,
    hp: 0,
    atk: f.atk + esmero,
    def: f.def,
    every: f.every,
    cool: f.cool,
    ability: f.ability,
    charge: rasgos.includes('paciente') ? 0 : primera(f.ability),
    // 4d: el segundo especial, lo mejorado del árbol y el escudo (la Embestida).
    ...(f.ability2 ? { ability2: f.ability2, charge2: primera(f.ability2) } : {}),
    ...(f.mejoras.length ? { mejoras: f.mejoras } : {}),
    ...(f.escudo ? { escudo: true } : {}),
    ranged: f.ranged,
    dodge: f.dodge,
    ...(f.despierta.length ? { despierta: f.despierta } : {}),
    crit: f.crit,
    ...(f.azar ? { azar: f.azar } : {}),
    mind: f.mind,
    reflejo: f.reflejo,
    // El Bloqueo y, el guerrero, Aguanta (su pasiva): cada uno quita su parte.
    ...(f.guard || f.aguanta ? { shield: 1 - (1 - f.guard) * (1 - f.aguanta) } : {}),
    ...(f.brace ? { brace: f.brace } : {}),
    ...(f.luck ? { luck: f.luck } : {}),
    ...(f.miss ? { miss: f.miss } : {}),
    // Desde T3.2: su respuesta (lista desde el principio) y sus pasivas.
    response: f.response,
    rcharge: 0,
    // Desde T4.5: sus tácticas (las suyas o las de serie, con lo que lleva).
    tactics: tacticasDe(h.cls, h.lvl, h.kit, ctx.arbol),
    ...(f.splash ? { splash: f.splash } : {}),
    ...(f.care !== 1 ? { care: f.care } : {}),
    ...(f.sure ? { sure: true } : {}),
    // Su arma: el golpe normal, el triángulo y lo que va con ella.
    golpe: f.golpe,
    ...(f.tipo ? { tipo: f.tipo } : {}),
    ...(f.efecto ? { efecto: f.efecto } : {}),
    ...(f.conArma.length ? { conArma: f.conArma } : {}),
    // Su línea (la de su arma).
    ...lineaHeroe(h, f.arma),
    ...(rasgos.length ? { rasgos } : {}),
    ...(hermano ? { hermano } : {}),
  };
}

/** Lo que tarda en estar listo un especial al empezar (los de preparar la pelea, ya cargados; 4d). */
const primera = (a: AbilityId) => (ATAQUES[a].cargado ? 0 : ABILITIES[a].every * 0.6);

/**
 * La cuenta de la v1 (la de antes de CB2; congelada: no tocar). La Fuerza da vida y golpe, el
 * guerrero +16 de vida y la mejor defensa, y el equipo solo suma por sus bonos de habilidad.
 */
export function heroUnitV1(h: Member & { id: string; name: string }): Unit {
  const ranged = h.cls === 'mago' || h.cls === 'explorador';
  const power =
    h.cls === 'mago' || h.cls === 'clerigo'
      ? Math.max(skill(h, 'Arcano', true), skill(h, 'Combate', true))
      : skill(h, 'Combate', true);
  const extraHp = h.cls === 'guerrero' ? 16 : h.cls === 'clerigo' ? 6 : 0;
  const every = { guerrero: 1.3, picaro: 1.0, mago: 1.6, clerigo: 1.5, explorador: 1.1 }[h.cls];
  const ability = ABILITY_OF[h.cls];
  return {
    id: h.id,
    side: 'h',
    name: h.name,
    kind: h.cls,
    max: 30 + 5 * attr(h, 'F', true) + 4 * (h.lvl - 1) + extraHp,
    hp: 0,
    atk: 2 + power * 0.8,
    def: h.cls === 'guerrero' ? 3 : h.cls === 'clerigo' ? 2 : 1,
    every,
    cool: every * 0.5,
    ability,
    charge: ABILITIES[ability].every * 0.6,
    ranged,
  };
}
