/**
 * Las cifras de las maquetas de la ficha de combate (T2.3), sacadas de `combatStats` (T2.1).
 * No es del juego: solo para las maquetas. Desde la raíz:
 *
 *   node tools/textos/esbuild.mjs docs/maquetas/combate-ficha/cifras.ts cifras > docs/maquetas/combate-ficha/cifras.json
 *
 * Cada cifra sale también desglosada («de dónde sale») rehaciendo la cuenta con `FICHA`; el
 * script comprueba que el desglose suma lo mismo que `combatStats`.
 */
import { combatStats, FICHA, type Ficha } from '../../../src/core/ficha';
import { ABILITIES, AI_CRIT, CRIT_MULT, DEF_SCALE, MISS } from '../../../src/core/fight';
import { ARMORY } from '../../../src/core/balance';
import { GEAR } from '../../../src/data/items';
import { gearAdvice, gearPower, slotOf, type Gear, type Slot } from '../../../src/core/gear';
import { attr, skillMods, type ClassId, type Member } from '../../../src/core/party';
import type { Item } from '../../../src/core/model';
import { tx } from '../../../src/textos';

const item = (name: string, plus = 0): Item => {
  const g = GEAR.find((x) => tx(x.name) === name);
  if (!g) throw new Error(`no está: ${name}`);
  return { ...g, id: `x-${name}`, ...(plus ? { plus } : {}) };
};

type H = Member & { id: string; name: string; worn?: Gear };
const heroes: H[] = [
  {
    id: 'telmo',
    name: 'Telmo',
    cls: 'guerrero',
    lvl: 5,
    attrs: { F: 10, D: 4, M: 2 },
    traits: [{ id: 'valiente' }],
    morale: 70,
    worn: {
      arma: item('Espada de soldado'),
      cuerpo: item('Cota de anillas'),
      complemento: item('Botas remendadas'),
    },
  },
  {
    id: 'quiteria',
    name: 'Quiteria',
    cls: 'mago',
    lvl: 5,
    attrs: { F: 2, D: 4, M: 10 },
    traits: [{ id: 'supersticioso' }],
    morale: 80,
    worn: { arma: item('Vara de avellano'), complemento: item('Talismán de ajo') },
  },
  {
    id: 'casilda',
    name: 'Casilda',
    cls: 'clerigo',
    lvl: 5,
    attrs: { F: 6, D: 3, M: 9 },
    traits: [{ id: 'leal' }],
    morale: 70,
    worn: {
      arma: item('Espada oxidada'),
      cuerpo: item('Coraza abollada'),
      complemento: item('Colgante de cuarzo'),
    },
  },
  {
    id: 'bruno',
    name: 'Bruno',
    cls: 'picaro',
    lvl: 5,
    attrs: { F: 4, D: 10, M: 3 },
    traits: [{ id: 'afortunado' }],
    morale: 70,
    worn: { arma: item('Espada oxidada'), complemento: item('Ganzúas de latón') },
  },
];

/** Lo que hay en el arcón (para comparar y para el consejo). */
const stock = [
  item('Escudo de la torre'),
  item('Hacha de guerra rúnica'),
  item('Amuleto de hueso'),
  item('Varita de serbal'),
  item('Capa de explorador'),
  item('Ganzúas de sombra'),
  item('Mandoble de Hierronegro'),
  item('Coraza abollada', 1),
];

const r1 = (v: number) => Math.round(v * 10) / 10;

/** Lo que da cada parte (para «de dónde sale»), rehecho con `FICHA`. */
function desglose(h: H, worn: Gear | undefined) {
  const F = FICHA;
  const c = h.cls;
  const fu = attr(h, 'F', true);
  const de = attr(h, 'D', true);
  const me = attr(h, 'M', true);
  const lvl = Math.max(0, h.lvl - 1);
  const W: Record<ClassId, [number, number, number]> = {
    guerrero: [1, 0, 0],
    clerigo: [0.5, 0, 0.5],
    picaro: [0.5, 0.3, 0],
    explorador: [0.5, 0.3, 0],
    mago: [0, 0, 1],
  };
  const pow = (it: Item) => gearPower(it) - (it.perk ? 1 : 0);
  const vida: [string, number][] = [
    ['clase', F.hp[c]],
    ['Fuerza', F.hpF * fu],
    ['nivel', F.hpLvl * lvl],
  ];
  const golpe: [string, number][] = [
    ['clase', F.atk[c]],
    ['Fuerza', F.atkAttr * W[c][0] * fu],
    ['Destreza', F.atkAttr * W[c][1] * de],
    ['Mente', F.atkAttr * W[c][2] * me],
    ['nivel', F.atkLvl * lvl],
    ['rasgos y moral', F.atkSkill * skillMods(h, 'Combate', true)],
    ['armería', F.atkSkill * (ARMORY[0]?.Combate ?? 0)],
  ];
  const defensa: [string, number][] = [['clase', F.def[c]]];
  const critico: [string, number][] = [
    ['base', F.crit],
    ['Destreza', F.critD * de],
  ];
  const arma = worn?.arma;
  if (arma) golpe.push(['arma', F.arma + F.armaPow * pow(arma)]);
  const cuerpo = worn?.cuerpo;
  if (cuerpo) {
    defensa.push(['cuerpo', (F.cuerpoDef[cuerpo.icon ?? 'coraza'] ?? 1) + F.cuerpoDefPow * pow(cuerpo)]);
    vida.push(['cuerpo', F.cuerpoHp + F.cuerpoHpPow * pow(cuerpo)]);
  }
  const comp = worn?.complemento;
  if (comp && !comp.perk)
    Object.entries(comp.bonus ?? {}).forEach(([sk, n], i) => {
      const v = n + (i === 0 ? (comp.plus ?? 0) : 0);
      if (sk === 'Trampas') critico.push(['complemento', F.compCrit * v]);
      else if (sk === 'Supervivencia') vida.push(['complemento', F.compHp * v]);
      else if (sk === 'Arcano') return;
      else golpe.push(['complemento', F.compAtk * v]);
    });
  const perks = (['arma', 'cuerpo', 'complemento'] as Slot[]).flatMap((s) => {
    const it = worn?.[s];
    return it?.perk ? [{ perk: it.perk, slot: s, item: tx(it.name) }] : [];
  });
  if (perks.some((p) => p.perk === 'luck')) critico.push(['suerte', F.luck]);
  const clean = (xs: [string, number][]) =>
    xs.filter(([, v]) => Math.abs(v) > 1e-9).map(([k, v]) => [k, r1(v * 1000) / 1000] as const);
  return {
    vida: clean(vida),
    golpe: clean(golpe),
    defensa: clean(defensa),
    critico: clean(critico),
    atributos: { F: fu, D: de, M: me },
    ventajas: perks,
  };
}

/** Cifras «de jugador» a partir de la ficha. */
function cifras(h: H, worn: Gear | undefined) {
  const f: Ficha = combatStats(h, worn);
  const quita = 1 - DEF_SCALE / (DEF_SCALE + f.def);
  const ab = ABILITIES[f.ability];
  // Daño por segundo esperado (con fallos y la ocasión de crítico que la IA toma la mitad de veces).
  const dps = ((f.atk * (1 - MISS)) / f.every) * (1 + f.crit * AI_CRIT * (CRIT_MULT - 1));
  // Aguante: la vida entre lo que le entra de cada golpe (defensa, guardia, fallos y esquiva).
  const aguante = f.max / ((1 - quita) * (1 - f.guard) * (1 - MISS - f.dodge));
  const d = desglose(h, worn);
  const sum = (xs: readonly (readonly [string, number])[]) => xs.reduce((a, [, v]) => a + v, 0);
  const chk = (n: string, a: number, b: number, eps = 0.051) => {
    if (Math.abs(a - b) > eps) throw new Error(`${h.name} ${n}: desglose ${a} ≠ ficha ${b}`);
  };
  chk('vida', Math.round(sum(d.vida)), f.max, 0.5);
  chk('golpe', r1(sum(d.golpe)), f.atk);
  chk('defensa', sum(d.defensa), f.def);
  chk('critico', Math.round(sum(d.critico) * 1000) / 1000, f.crit, 0.0011);
  return {
    ficha: f,
    quita: Math.round(quita * 100),
    golpesPorSeg: Math.round((1 / f.every) * 100) / 100,
    habilidad: {
      id: f.ability,
      nombre: ab.name,
      recarga: r1(ab.every / f.mind),
      recargaBase: ab.every,
    },
    dps: r1(dps),
    aguante: Math.round(aguante),
    desglose: d,
  };
}

const out = {
  heroes: heroes.map((h) => ({
    id: h.id,
    name: h.name,
    cls: h.cls,
    lvl: h.lvl,
    attrs: h.attrs,
    traits: h.traits,
    morale: h.morale,
    worn: Object.fromEntries(
      Object.entries(h.worn ?? {}).map(([s, it]) => [s, tx(it.name)]),
    ),
    ahora: cifras(h, h.worn),
    sinEquipo: cifras(h, {}),
    // Cada pieza del arcón que le cabe, puesta en su ranura (comparación).
    cambios: stock.map((it) => {
      const slot = slotOf(it)!;
      const worn = { ...h.worn, [slot]: it };
      return { item: tx(it.name), plus: it.plus ?? 0, slot, quita: tx(h.worn?.[slot]?.name ?? ''), con: cifras(h, worn) };
    }),
  })),
  // Lo que da cada pieza en su ranura, sola (para el arcón).
  piezas: [...stock, ...heroes.flatMap((h) => Object.values(h.worn ?? {}))].map((it) => {
    const F = FICHA;
    const slot = slotOf(it)!;
    const p = gearPower(it) - (it.perk ? 1 : 0);
    const da: Record<string, number> = {};
    if (slot === 'arma') da.golpe = F.arma + F.armaPow * p;
    if (slot === 'cuerpo') {
      da.defensa = (F.cuerpoDef[it.icon ?? 'coraza'] ?? 1) + F.cuerpoDefPow * p;
      da.vida = F.cuerpoHp + F.cuerpoHpPow * p;
    }
    if (slot === 'complemento' && !it.perk)
      Object.entries(it.bonus ?? {}).forEach(([sk, n], i) => {
        const v = n + (i === 0 ? (it.plus ?? 0) : 0);
        if (sk === 'Trampas') da.critico = (da.critico ?? 0) + F.compCrit * v;
        else if (sk === 'Supervivencia') da.vida = (da.vida ?? 0) + F.compHp * v;
        else if (sk === 'Arcano') da.mente = (da.mente ?? 0) + F.compMind * v;
        else da.golpe = (da.golpe ?? 0) + F.compAtk * v;
      });
    return {
      item: tx(it.name),
      icon: it.icon,
      rarity: it.rarity,
      plus: it.plus ?? 0,
      slot,
      bonus: it.bonus ?? {},
      perk: it.perk ?? null,
      da,
    };
  }),
  constantes: { MISS, DEF_SCALE, guard: FICHA.guard, luck: FICHA.luck, ward: FICHA.ward },
};
console.log(JSON.stringify(out, null, 1));

/**
 * El consejo del arcón: el de hoy (`gearAdvice`, por bonos de habilidad) y uno por la ficha (lo
 * que gana en combate: la media de cuánto más pega y cuánto más aguanta). Va a stderr para no
 * mezclarlo con el JSON.
 */
const valor = (h: H, worn: Gear | undefined) => {
  const c = cifras(h, worn);
  return Math.sqrt(c.dps * c.aguante);
};
const hoy = gearAdvice(heroes, stock);
console.error('Consejo de hoy (bonos de habilidad):');
for (const h of heroes)
  console.error(' ', h.name, (hoy.get(h.id) ?? []).map((u) => `${u.slot}: ${tx(u.item.name)}`));
console.error('Consejo por la ficha (ganancia en % de combate):');
const pairs = heroes.flatMap((h) =>
  stock.map((it) => {
    const slot = slotOf(it)!;
    const g = valor(h, { ...h.worn, [slot]: it }) / valor(h, h.worn) - 1;
    return { h: h.name, slot, it: tx(it.name), g: Math.round(g * 1000) / 10 };
  }),
);
pairs.sort((a, b) => b.g - a.g);
const used = new Set<string>();
const filled = new Set<string>();
for (const p of pairs) {
  if (p.g < 3 || used.has(p.it) || filled.has(`${p.h}:${p.slot}`)) continue;
  used.add(p.it);
  filled.add(`${p.h}:${p.slot}`);
  console.error(' ', p.h, p.slot, p.it, `+${p.g} %`);
}
console.error(' todas:', pairs.map((p) => `${p.h}/${p.it} ${p.g}`).join(' · '));

/** Opción B del consejo: según su papel (los de delante cuentan más aguantar). */
const PAPEL: Record<ClassId, number> = {
  guerrero: 0.7,
  clerigo: 0.55,
  picaro: 0.35,
  explorador: 0.35,
  mago: 0.3,
};
const valorB = (h: H, worn: Gear | undefined) => {
  const c = cifras(h, worn);
  return c.dps ** (1 - PAPEL[h.cls]) * c.aguante ** PAPEL[h.cls];
};
console.error('Consejo por la ficha, según su papel (opción B):');
const pairsB = heroes.flatMap((h) =>
  stock.map((it) => {
    const slot = slotOf(it)!;
    const g = valorB(h, { ...h.worn, [slot]: it }) / valorB(h, h.worn) - 1;
    return { h: h.name, slot, it: tx(it.name), g: Math.round(g * 1000) / 10 };
  }),
);
pairsB.sort((a, b) => b.g - a.g);
const usedB = new Set<string>();
const filledB = new Set<string>();
for (const p of pairsB) {
  if (p.g < 3 || usedB.has(p.it) || filledB.has(`${p.h}:${p.slot}`)) continue;
  usedB.add(p.it);
  filledB.add(`${p.h}:${p.slot}`);
  console.error(' ', p.h, p.slot, p.it, `+${p.g} %`);
}
