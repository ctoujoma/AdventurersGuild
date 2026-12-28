/**
 * Lo que entra y sale de oro hoy, para el desplegable del oro de la barra. Se saca comparando la
 * partida de antes y la de después de cada acción, en un solo sitio (`apunta`, en `App.tsx`): así
 * no se escapa ninguna vía de cobro o de gasto. El día empieza al amanecer, con su día de pago.
 */
import type { GameState } from './model';

/** Lo ganado y lo gastado hoy (0 si aún no se ha apuntado nada). */
export function oroDeHoy(s: GameState): { entra: number; sale: number } {
  const c = s.cuentaOro;
  return c?.dia === s.day ? { entra: c.entra, sale: c.sale } : { entra: 0, sale: 0 };
}

/** La partida de después, con lo que ha cambiado el oro sumado a la cuenta de su día. */
export function apuntaOro(antes: GameState, despues: GameState): GameState {
  if (antes === despues || antes.seed !== despues.seed) return despues;
  // Varios días de golpe (con el juego cerrado): no se sabe qué parte es de hoy.
  if (despues.day > antes.day + 1) return despues;
  // El pago va en el mismo paso que lo que entra (la caja, los encargos): se cuentan aparte.
  const p = despues.payday;
  const pago = p && p.day === despues.day && antes.payday?.day !== p.day ? p.debt + p.wages : 0;
  const resto = despues.gold - antes.gold + pago;
  if (!resto && !pago) return despues;
  const hoy = oroDeHoy(despues);
  return {
    ...despues,
    cuentaOro: {
      dia: despues.day,
      entra: hoy.entra + Math.max(0, resto),
      sale: hoy.sale + Math.max(0, -resto) + pago,
    },
  };
}
