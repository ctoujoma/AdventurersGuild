/**
 * Cómo saldría cada encargo con el mejor grupo de casa (`outlook`), una sola cuenta para todos: las
 * notas del tablón, «Sugerir» y el consejo «¿Qué hago ahora?». Con muchos héroes son cientos de miles
 * de grupos: se cuenta a ratos, soltando la pantalla entre medias (docs/carga-progresiva.md, fase 3),
 * y se recuerda mientras no cambie nada de lo que cuenta.
 */
import { useEffect, useState } from 'preact/hooks';
import type { GameState, Hero, Quest } from '../core/model';
import { hpOf } from '../core/health';
import { engineNuevo } from '../core/motor/beta';
import { MORALE_LOW, moraleBand } from '../core/party';
import { nadieLibre, outlookRun, type Outlook } from '../core/suggest';
import { currentLang } from '../textos';
import { trasPintar } from './Luego';

/**
 * Lo de un héroe que cambia la cuenta. Si `core/suggest.ts` o la ficha miran algo más, va también
 * aquí (lo vigila `outlooks.test.ts`). La vida, de 10 en 10 %: sube sola a todas horas.
 */
const loSuyo = (h: Hero) => [
  h.id,
  h.cls,
  h.lvl,
  h.attrs,
  h.traits,
  moraleBand(h.morale),
  h.morale < MORALE_LOW,
  h.worn,
  h.sinArma,
  h.kit,
  Math.round(hpOf(h) * 10),
];

let casa: { of: readonly unknown[]; key: string } | null = null;
/** Lo que cuenta de la casa: quién puede ir y cómo está. */
function casaKey(s: GameState): string {
  const of = [s.heroes, s.fac, s.arbol?.investigado, engineNuevo(), currentLang(), s.seed];
  if (casa && of.every((x, i) => x === casa!.of[i])) return casa.key;
  const libres = s.heroes.filter((h) => h.status === 'ok' && !h.guard);
  const key = JSON.stringify([...of.slice(1), libres.map(loSuyo)]);
  casa = { of, key };
  return key;
}
const loDelEncargo = (q: Quest) => [
  q.id,
  q.type,
  q.challenges,
  q.slots,
  q.danger,
  q.twist,
  q.chain,
  q.guarida,
  q.revancha,
  q.grande,
];
const claveDe = (s: GameState, q: Quest) => `${casaKey(s)}|${JSON.stringify(loDelEncargo(q))}`;

/** Ese grupo y ese encargo, tal como están; null si alguno ya no puede ir. */
function grupoKey(s: GameState, q: Quest, ids: readonly string[]): string | null {
  const van = ids.map((id) => s.heroes.find((h) => h.id === id && h.status === 'ok' && !h.guard));
  if (van.includes(undefined)) return null;
  return JSON.stringify([
    s.seed,
    engineNuevo(),
    s.fac,
    s.arbol?.investigado,
    loDelEncargo(q),
    van.map((h) => loSuyo(h!)),
  ]);
}

/** Lo contado de cada encargo (`grupo`: cómo estaba el suyo), y lo que está a medias. */
const sabido = new Map<string, { key: string; grupo: string | null; o: Outlook }>();
const aMedias = new Map<string, { key: string; sigue: () => Outlook | null }>();

const alDia = (s: GameState, q: Quest) =>
  !!nadieLibre(s) || sabido.get(q.id)?.key === claveDe(s, q);

/** Un trozo más de la cuenta de un encargo. Dice si ya está. */
export function cuentaOutlook(s: GameState, q: Quest): boolean {
  if (alDia(s, q)) return true;
  const key = claveDe(s, q);
  let c = aMedias.get(q.id);
  if (c?.key !== key) aMedias.set(q.id, (c = { key, sigue: outlookRun(s, q.id) }));
  const o = c.sigue();
  if (!o) return false;
  aMedias.delete(q.id);
  // Los encargos que ya no están se olvidan.
  for (const id of sabido.keys()) if (!s.quests.some((x) => x.id === id)) sabido.delete(id);
  sabido.set(q.id, { key, grupo: 'ids' in o ? grupoKey(s, q, o.ids) : null, o });
  return true;
}

/** Cómo saldría, al día: si falta, se acaba de contar ahora. */
export function outlookYa(s: GameState, q: Quest): Outlook {
  const why = nadieLibre(s);
  if (why) return { why };
  while (!cuentaOutlook(s, q));
  return sabido.get(q.id)!.o;
}

/**
 * Lo que se sabe, sin contar nada. Si algo ha cambiado, lo de antes vale mientras su grupo siga libre e
 * igual (la cifra es cierta, aunque quizá ya haya uno mejor: llega enseguida). undefined: aún no se sabe.
 */
export function outlookSabido(s: GameState, q: Quest): Outlook | undefined {
  const why = nadieLibre(s);
  if (why) return { why };
  const x = sabido.get(q.id);
  if (!x) return undefined;
  if (x.key === claveDe(s, q)) return x.o;
  return 'ids' in x.o && x.grupo !== null && x.grupo === grupoKey(s, q, x.o.ids) ? x.o : undefined;
}

/**
 * Va contando lo que falte de `quests`, `rato` ms por fotograma, y vuelve a pintar a quien lo usa: a
 * cada una que acaba o, con `alFinal`, cuando están todas. `primero`: por cuál empezar (la que se ve).
 * Devuelve un número que cambia con lo que se sabe.
 */
export function useOutlooks(
  game: GameState,
  quests: readonly Quest[],
  {
    rato,
    alFinal,
    primero,
  }: { rato: number; alFinal?: boolean; primero?: () => Quest | undefined },
): number {
  const [vuelta, setVuelta] = useState(0);
  const key = quests.map((q) => claveDe(game, q)).join();
  useEffect(() => {
    const faltan = () => quests.filter((q) => !alDia(game, q));
    if (!faltan().length) return;
    let para: () => void;
    const paso = () => {
      const fin = performance.now() + rato;
      let nuevas = false;
      let quedan = faltan();
      while (quedan.length && performance.now() < fin) {
        const visto = primero?.();
        const q = quedan.find((x) => x.id === visto?.id) ?? quedan[0]!;
        while (!cuentaOutlook(game, q) && performance.now() < fin);
        const antes = quedan.length;
        quedan = faltan();
        nuevas ||= quedan.length < antes;
      }
      if (quedan.length) para = trasPintar(paso);
      if (alFinal ? !quedan.length : nuevas || !quedan.length) setVuelta((v) => v + 1);
    };
    para = trasPintar(paso);
    return () => para();
  }, [key]);
  return vuelta;
}
