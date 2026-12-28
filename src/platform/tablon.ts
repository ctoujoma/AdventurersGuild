/**
 * El tablón de renombre (`docs/online.md`, fase 3; en el puente, `puente/tablon.ts`): manda lo ganado
 * en el mes y pide cómo van los demás. No se manda nada hasta que se acepta (para los amigos o para la
 * Comarca), y se puede borrar y dejar de mandar.
 */
import {
  DURA_NOTICIA,
  empieza,
  lazo,
  type DeAmigo,
  type Peticion,
  type Respuesta,
  type Tarjeta,
} from '../../puente/tablon';
import { gradoDe } from '../core/balance';
import { customOf } from '../core/custom';
import type { GameState } from '../core/model';
import { mesDe, temporadaDe, type Cual, type Premio } from '../core/temporada';
import { amigos } from './amigos';
import { avisaGaceta, loMio } from './gaceta';
import { PUENTE } from './puente';

const GUARDA = 'jarro:tablon';
/** Cada cuánto se manda, como mucho, mientras se juega (ms). */
const CADA = 10 * 60_000;

export interface Preferencias {
  /** Sale en la Comarca, con este nombre por piezas. */
  comarca: boolean;
  nombre: Tarjeta['nombre'] | null;
  /** Ha aceptado que sus cifras se manden (sin esto, nada sale de aquí). */
  sale: boolean;
  /** Y que sus noticias salgan en la gaceta de sus amigos. */
  cuenta: boolean;
  /** Hay algo suyo en el puente (si ya no hay a quién enseñarlo, se borra). */
  mandado: boolean;
  /** El último mes acabado del que ya se ha mirado el podio. */
  premio: string;
}

export function preferencias(): Preferencias {
  const nada: Preferencias = {
    comarca: false,
    nombre: null,
    sale: false,
    cuenta: false,
    mandado: false,
    premio: '',
  };
  try {
    const p = JSON.parse(localStorage.getItem(GUARDA) ?? 'null') as Partial<Preferencias> | null;
    const n = p?.nombre;
    return {
      comarca: p?.comarca === true,
      nombre: Array.isArray(n) && n.length === 3 && n.every((x) => Number.isInteger(x)) ? n : null,
      sale: p?.sale === true,
      cuenta: p?.sale === true && p.cuenta === true,
      mandado: p?.mandado === true,
      premio: typeof p?.premio === 'string' ? p.premio : '',
    };
  } catch {
    return nada;
  }
}

export function guardaPreferencias(p: Preferencias): void {
  const cambia = p.cuenta !== preferencias().cuenta;
  try {
    localStorage.setItem(GUARDA, JSON.stringify(p));
  } catch {
    // Sin sitio donde guardar: vale hasta cerrar.
  }
  if (cambia) avisaGaceta();
}

async function pide(x: Omit<Peticion, 'llave' | 'mes'>, deSalida = false): Promise<Respuesta> {
  const yo = await amigos.prueba();
  if (!yo || !PUENTE) throw new Error('sin puente');
  const r = await fetch(`${PUENTE.replace(/^ws/, 'http')}/tablon`, {
    method: 'POST',
    keepalive: deSalida,
    // (Como texto: así el navegador no pregunta antes, que contaría doble.)
    body: JSON.stringify({ llave: yo.llave, mes: mesDe(Date.now()), ...x } satisfies Peticion),
  });
  if (!r.ok) throw new Error(`puente ${r.status}`);
  return (await r.json()) as Respuesta;
}

/** Lo que se manda de esta partida, o null si no hay que mandar nada. */
async function tarjeta(s: GameState | null): Promise<Peticion['apunta'] | null> {
  const p = preferencias();
  const yo = await amigos.prueba();
  if (!s || !yo || !p.sale || (!p.comarca && !amigos.lista.length)) return null;
  const c = customOf(s);
  const { trucos, fama, jefes, asaltos, encargos } = temporadaDe(s, mesDe(Date.now()));
  return {
    nombre: p.nombre ?? [0, 0, 0],
    escudo: [c.color, c.symbol],
    grado: gradoDe(s.rep),
    cifras: { fama, jefes, asaltos, encargos },
    comarca: p.comarca && !!p.nombre && !trucos,
    lazos: await Promise.all(amigos.lista.map((a) => lazo(yo.id, a.id))),
    ...(p.cuenta ? await loMio(s, yo.id) : {}),
  };
}

let ultima = { que: '', t: 0 };

/** Quita del puente lo suyo si se mandó y ya no hay a quién enseñarlo (sin amigos ni Comarca). */
async function limpia(s: GameState | null): Promise<void> {
  if (!s || !preferencias().mandado) return;
  await pide({ borra: true });
  ultima = { que: '', t: 0 };
  guardaPreferencias({ ...preferencias(), mandado: false });
}

function anota(que: string): void {
  ultima = { que, t: Date.now() };
  if (!preferencias().mandado) guardaPreferencias({ ...preferencias(), mandado: true });
}

/** Manda lo de ahora, si ha cambiado y hace rato de la última vez. `ya`: sin esperar. */
export async function mandaTablon(s: GameState, ya = false): Promise<void> {
  if (!ya && Date.now() - ultima.t < CADA) return;
  try {
    const x = await tarjeta(s);
    if (!x) return await limpia(s);
    const que = JSON.stringify(x);
    if (que === ultima.que) return;
    anota(que);
    await pide({ apunta: x }, ya);
  } catch {
    // Sin red: la próxima vez.
    ultima = { que: '', t: Date.now() };
  }
}

/**
 * Lo de los amigos para la gaceta. En los primeros días del mes, también lo que dejaron en el que acaba
 * (quien no ha vuelto a jugar aún no está en el nuevo).
 */
export async function miraGaceta(s: GameState): Promise<DeAmigo[]> {
  const suyos = (await miraTablon(s, 'fama')).amigos;
  if (Date.now() - empieza(mesDe(Date.now())) > DURA_NOTICIA) return suyos;
  const mira = { cual: 'fama' as const, amigos: amigos.lista.map((a) => a.id) };
  return [...suyos, ...(await pide({ pasado: true, mira })).amigos];
}

/** Manda lo de ahora y trae el tablón. */
export async function miraTablon(s: GameState | null, cual: Cual): Promise<Respuesta> {
  const apunta = await tarjeta(s);
  if (apunta) anota(JSON.stringify(apunta));
  else await limpia(s);
  const r = await pide({
    ...(apunta ? { apunta } : {}),
    mira: { cual, amigos: amigos.lista.map((a) => a.id) },
  });
  // De paso, su escudo: aunque no se coincida nunca con él.
  for (const f of r.amigos) amigos.ponEscudo(f.id, f.escudo);
  return r;
}

/** Cómo quedó el mes pasado. */
export const miraPasado = (cual: Cual): Promise<Respuesta> =>
  pide({ pasado: true, mira: { cual, amigos: [] } });

let probado = 0;
/** Al empezar un mes, si se ha quedado en el podio de fama del que acaba (se mira una vez). */
export async function miraPremio(): Promise<Premio | null> {
  const p = preferencias();
  const mes = mesDe(empieza(mesDe(Date.now())) - 1);
  if (!p.comarca || p.premio === mes || Date.now() - probado < CADA) return null;
  probado = Date.now();
  try {
    const r = await miraPasado('fama');
    guardaPreferencias({ ...preferencias(), premio: r.mes });
    return r.yo && r.yo.valor > 0 && r.yo.puesto <= 3 ? { mes: r.mes, puesto: r.yo.puesto } : null;
  } catch {
    // Sin red: más tarde.
    return null;
  }
}

/** Quita del puente (de este mes y del pasado) lo que se cuenta en la gaceta, y deja de contarlo. */
export async function callaGaceta(): Promise<void> {
  await pide({ calla: true });
  ultima = { que: '', t: 0 };
  guardaPreferencias({ ...preferencias(), cuenta: false });
}

/** Borra del puente lo de este juego y deja de mandarlo. */
export async function borraTablon(): Promise<void> {
  await pide({ borra: true });
  ultima = { que: '', t: 0 };
  guardaPreferencias({
    ...preferencias(),
    comarca: false,
    sale: false,
    cuenta: false,
    mandado: false,
  });
}
