/** Cómo se cuenta cada noticia de la gaceta: del hecho (una clave, cuál y cuándo) a la frase. */
import { gradoMsg } from '../core/balance';
import type { Hecho } from '../core/gaceta';
import { BOSSES, type BossKind } from '../data/bosses';
import { CHAINS, CRONISTA } from '../data/chains';
import { BANDS, bandParams } from '../data/raids';
import type { Linea } from '../platform/gaceta';
import { t, tl, tx, type Params } from '../textos';

/** Los huecos de la frase, o null si no se sabe contar (viene de una versión más nueva). */
function huecos({ k, q }: Hecho): Params | null {
  if (k === 'jefe') {
    const j = q in BOSSES ? BOSSES[q as BossKind] : null;
    return j && { jefe: j.short };
  }
  if (k === 'asalto') {
    const banda = q ? BANDS[Number(q)] : undefined;
    return banda ? bandParams(banda) : { banda: t('gaceta.una_banda'), varios: false };
  }
  if (k === 'rango') return Number(q) > 0 ? { rango: gradoMsg(Number(q)) } : null;
  if (k === 'caido') return { clase: q };
  if (k === 'legendario') return { pieza: q };
  if (k === 'expedicion' || k === 'duelos') return Number(q) > 0 ? { n: Number(q) } : null;
  if (k === 'historia') {
    const h = [...CHAINS, CRONISTA].find((x) => x.id === q);
    return h ? { historia: h.name } : null;
  }
  const m = /^(oro|plata|bronce)-\d{4}-(0[1-9]|1[0-2])$/.exec(q);
  return m && { copa: m[1], mes: t(`tablon.meses.m${Number(m[2])}`) };
}

export const seCuenta = (x: Hecho): boolean => !!huecos(x);

/** La noticia, siempre contada igual (de las formas que hay, una por noticia). */
export function cuenta(x: Linea): string {
  const formas = tl(`gaceta.hechos.${x.k}`).length;
  const i = [...`${x.de}${x.q}${x.t}`].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return t(`gaceta.hechos.${x.k}.${i % formas}`, { ...huecos(x), casa: x.nombre });
}

/** «lo de la bestia de Hondogrís»: por lo que se brinda. */
export const porLoDe = (x: Hecho): string => tx({ k: `gaceta.por.${x.k}`, p: huecos(x) ?? {} });
