/**
 * El jugador que «sabe» con el motor nuevo (desde T3.2), para las herramientas de medir
 * (`tools/combate.ts` y `tools/calib.ts --beta`). No se usa en el juego.
 */
import type { CombatRun } from '../src/core/motor';
import { MOVES } from '../src/core/movimientos';

/**
 * «Sabe» desde T3.2 (motor nuevo): responde a tiempo a cada intención que para (en cuanto la ve),
 * corta conjuros con la Puñalada y rompe barreras con la Bola; quita el veneno y levanta al caído;
 * y el resto de ataques, como antes (cura a tiempo, provoca si alguien flojo sufre, bola con varios,
 * puñalada y andanada en cuanto puede).
 */
export function sabeV2(c: CombatRun): boolean {
  while (!c.result) {
    jugarBien(c);
    c.tick();
  }
  return c.result!.won;
}

/** Lo que hace «sabe» en un paso (motor nuevo). */
export function jugarBien(c: CombatRun): void {
  const hs = c.heroes().filter((h) => h.hp > 0);
  const fs = c.foes().filter((f) => f.hp > 0);
  for (const u of hs) {
    const ch = c.choices!(u.id);
    const r = ch.respuesta;
    if (r?.ready && (r.para.length || (r.id === 'purificar' && r.to.length)))
      c.order({ who: u.id, kind: 'respond' });
    const a = ch.ataque;
    if (!a?.ready) continue;
    // Un ataque que también responde: la Puñalada al que lanza algo que se corta; la Bola, a la
    // barrera.
    const corte = fs.find((f) => f.intent && MOVES[f.intent.move].corta.includes('punalada'));
    const barrera = fs.some(
      (f) => f.barrier || (f.intent && MOVES[f.intent.move].rompe.includes('bola')),
    );
    const low = hs.some((h) => h.hp < h.max * 0.5);
    if (u.ability === 'punalada' && corte) c.order({ who: u.id, kind: 'skill', to: corte.id });
    else if (u.ability === 'bola' && barrera) c.order({ who: u.id, kind: 'skill' });
    else if (u.ability === 'curar' && low) c.order({ who: u.id, kind: 'skill' });
    else if (u.ability === 'provocar' && hs.some((h) => h !== u && h.hp < h.max * 0.6))
      c.order({ who: u.id, kind: 'skill' });
    else if (u.ability === 'bola' && fs.length >= 2) c.order({ who: u.id, kind: 'skill' });
    else if (u.ability === 'bola' && fs.length === 1 && (u.readyFor ?? 0) > 0)
      c.order({ who: u.id, kind: 'skill' });
    // (Y lo que lleve un rato listo, como hacía la IA con los botones tocados hasta T3.2.)
    else if (u.ability === 'punalada' || u.ability === 'andanada' || (u.readyFor ?? 0) >= 5)
      c.order({ who: u.id, kind: 'skill' });
  }
}
