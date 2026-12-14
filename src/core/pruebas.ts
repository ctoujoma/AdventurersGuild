/**
 * Las pruebas del camino de un encargo (T4.2: CB1 y U2 de `docs/propuesta-unificar.md`; solo con
 * Beta). Cada desafío de Trampas, Arcano o Supervivencia es una prueba con su habilidad (la tirada
 * de siempre: lo que suma el grupo frente a la dificultad; cuentan el afortunado, la Suerte, el gafe
 * y el Amparo); el de Combate es la pelea. Se tiran al salir, con su propio dado (`pruebas-<id>`),
 * y quedan en el encargo (`Mission.plan`): la tira las enseña por el camino y la pelea sale con lo
 * que dejaron (`PRUEBA` en `core/balance.ts`).
 */
import { FICHA } from './ficha';
import { PRUEBA, SCOUT_AMBUSH, TWIST_DIFF } from './balance';
import { hasPerk } from './gear';
import { hpOf } from './health';
import type { GameState, Hero, Mission, Quest, QuestPlan } from './model';
import { engineNuevo } from './motor/beta';
import { chance, skill } from './party';
import { equip } from './resolve';
import { Rng } from './rng';

/** Lo que resta el gafe del grupo a cada prueba (como en la tirada), salvo Amparo. */
const JINX = 0.05;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const has = (h: Hero, id: string) => h.traits.some((t) => t.id === id);

/** El plan de un encargo si se juega con las reglas nuevas (Beta encendida y tirado al salir). */
export const questPlan = (m: Pick<Mission, 'plan'>): QuestPlan | undefined =>
  engineNuevo() >= 2 ? m.plan : undefined;

/** Los del grupo que siguen (ni muertos ni perdidos). */
export const crewOf = (s: GameState, m: Mission): Hero[] =>
  m.heroIds
    .map((id) => s.heroes.find((h) => h.id === id))
    .filter((h): h is Hero => !!h && h.status !== 'muerto' && h.status !== 'desaparecido');

/** Tira las pruebas del camino de un encargo que sale (con el grupo como está al salir). */
export function rollPlan(s: GameState, m: Mission): QuestPlan {
  const q = m.quest;
  const party = equip(crewOf(s, m), s.fac);
  const rng = new Rng(`pruebas-${m.id}`);
  // El afortunado y la Suerte se suman: cada uno, una tirada repetida.
  const lucky = party.flatMap((h) => [
    ...(has(h, 'afortunado') ? [h] : []),
    ...(hasPerk(h, 'luck') ? [h] : []),
  ]);
  const warded = party.some((h) => hasPerk(h, 'ward'));
  const jinx = party.some((h) => has(h, 'gafe')) && !warded ? JINX : 0;
  let sumP = 0;
  let n = 0;
  const tests = q.challenges.map((c, i) => {
    if (c.skill === 'Combate') return null;
    const diff = c.diff + (q.twist && i === 0 ? TWIST_DIFF : 0);
    const power = party.reduce((a, h) => a + skill(h, c.skill, true), 0);
    const p = clamp(chance(power, diff) - jinx, 0.03, 0.95);
    sumP += p;
    n++;
    if (rng.chance(p)) return { ok: true };
    const lh = lucky.shift();
    return lh && rng.chance(p) ? { ok: true, luck: lh.id } : { ok: false };
  });
  const plan: QuestPlan = { tests };
  if (n && sumP / n > 0.8) plan.easy = true;
  if (rng.chance(PRUEBA.emboscada[q.danger] ?? 0)) {
    // El explorador y la Alerta, cada uno a su vez, la ven venir.
    const scout = party.find((h) => h.cls === 'explorador');
    const alert = party.find((h) => hasPerk(h, 'ambush'));
    const seen = [scout, alert].find((h) => h && rng.chance(1 - SCOUT_AMBUSH));
    plan.ambush = seen ? { seen: seen.id } : {};
  }
  if (q.challenges.some((c, i) => c.skill === 'Trampas' && !tests[i]?.ok))
    plan.trap = rng.chance(0.5) ? 'trampa' : 'alarma';
  return plan;
}

/** Si salió bien (o mal) alguna prueba de esa habilidad. */
const tested = (q: Quest, plan: QuestPlan, skill: string, ok: boolean) =>
  q.challenges.some((c, i) => c.skill === skill && plan.tests[i]?.ok === ok);

/** Si hay pelea: con desafío de Combate, siempre; si no, si algo sale mal («les pillaron»). */
export function planFights(q: Quest, plan: QuestPlan): boolean {
  return (
    q.challenges.some((c) => c.skill === 'Combate') ||
    plan.tests.some((t) => t && !t.ok) ||
    (!!plan.ambush && !plan.ambush.seen)
  );
}

/**
 * Lo que pide la pelea (escala de los desafíos): la del desafío de Combate (con el giro, si es el
 * primero y nadie lo descubre con Arcano); sin él, una parte (`PRUEBA.pillados`) de lo que pedían
 * las pruebas que salieron mal (o todas, si les pillan en una emboscada).
 */
export function fightPide(q: Quest, plan: QuestPlan): number {
  const ci = q.challenges.findIndex((c) => c.skill === 'Combate');
  if (ci >= 0) {
    const giro = q.twist && ci === 0 && !tested(q, plan, 'Arcano', true) ? TWIST_DIFF : 0;
    return q.challenges[ci]!.diff + giro;
  }
  const bad = q.challenges.filter((_, i) => plan.tests[i] && !plan.tests[i]!.ok);
  const xs = bad.length ? bad : q.challenges;
  return (PRUEBA.pillados * xs.reduce((a, c) => a + c.diff, 0)) / Math.max(1, xs.length);
}

/**
 * La vida con la que llega a la pelea: la suya, menos la trampa (el Bloqueo para su parte) y el
 * cansancio si la de Supervivencia salió mal.
 */
export function lifeAtFight(h: Hero, q: Quest, plan: QuestPlan): number {
  let hp = hpOf(h);
  if (plan.trap === 'trampa') hp -= PRUEBA.trampaHp * (hasPerk(h, 'guard') ? 1 - FICHA.guard : 1);
  if (tested(q, plan, 'Supervivencia', false)) hp -= PRUEBA.cansadoHp;
  return Math.max(0.05, hp);
}

/** Lo que hacen las pruebas en la pelea (quién pega primero y si el enemigo va protegido). */
export function fightEdges(
  q: Quest,
  plan: QuestPlan,
  party: readonly Hero[],
): { first: boolean; ambushed: boolean; shielded: boolean } {
  return {
    first: tested(q, plan, 'Trampas', true),
    ambushed: !!plan.ambush && !plan.ambush.seen,
    shielded: tested(q, plan, 'Arcano', false) && !party.some((h) => hasPerk(h, 'ward')),
  };
}

/** Cuántas veces ha gastado ya su suerte en las pruebas (una vez por salida, U3). */
export const luckUsed = (plan: QuestPlan, id: string) =>
  plan.tests.filter((t) => t?.luck === id).length;
