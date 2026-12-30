/**
 * Lo de El Palomar en la campana (`alerts.ts`): expediciones que esperan algo suyo, retos y a lo que ha llegado
 * tarde. Con el juego delante, casi todo tiene además su cartel o su aviso: en la campana no suena otra vez.
 */
import { useEffect, useReducer, useRef } from 'preact/hooks';
import type { GameState } from '../core/model';
import { amigos } from '../platform/amigos';
import { compartidas } from '../platform/compartidas';
import { tardes } from '../platform/tardes';
import { t } from '../textos';
import type { Notice } from './alerts';
import { conCasa } from './AmistadPalomar';
import { esperaTuya } from './Juntos';

export function avisosPalomar(game: GameState): Notice[] {
  const out: Notice[] = [];
  const pon = (x: Omit<Notice, 'id'> & { id: string }) => out.push({ ...x, id: `palomar:${x.id}` });
  for (const m of compartidas.de(game)) {
    if (m.rota || !esperaTuya(m)) continue;
    const con = compartidas.con(m);
    const { va, gente } = m.vista;
    const yo = compartidas.yo(m);
    const faltan = compartidas.faltan(m);
    const que = va
      ? 'vota'
      : !faltan.length
        ? 'listos'
        : !compartidas.mia(m) && !yo?.n
          ? 'invita'
          : faltan.length === 1
            ? 'solo_tu'
            : 'prepara';
    // (De quien ha salido, solo si es de esta partida.)
    if (va && !game.compartidas?.some((c) => c.id === m.id)) continue;
    pon({
      id: `juntos:${m.id}:${que}${va ? `:${m.viaje?.e.hours ?? 0}` : ''}`,
      text: t(`palomar.campana.${que}`, {
        con: que === 'invita' ? compartidas.con(m, gente.slice(0, 1)) : con,
      }),
      k: que === 'prepara' ? 'info' : 'warn',
      icon: 'mapa',
      go: { juntos: { que: va ? 've' : 'une', id: m.id } },
      callado: true,
    });
  }
  const deAmigo = (id: string) => amigos.lista.find((a) => a.id === id);
  for (const p of amigos.pendientes) {
    const a = deAmigo(p.id);
    const que = p.si ? (amigos.aqui.has(p.id) ? 'juega' : '') : p.mio ? '' : 'reto';
    if (a && que)
      pon({
        id: `reto:${p.id}:${p.hasta}:${que}`,
        text: t(`palomar.campana.${que}`, { con: a.nombre }),
        k: 'warn',
        icon: 'espadas',
        go: { amigo: p.id },
        callado: true,
      });
  }
  for (const x of tardes.lista) {
    const a = deAmigo(x.k === 'juntos' ? x.de : x.id);
    // (Si ya hay otro reto con él, manda ese.)
    if (!a || (x.k === 'reto' && amigos.pendiente(x.id))) continue;
    pon(
      x.k === 'juntos'
        ? {
            id: `tarde:${x.id}`,
            text: t('palomar.campana.tarde', { con: a.nombre, por: x.por }),
            k: 'info',
            icon: 'mapa',
            go: { juntos: { que: 'tarde', id: x.id } },
          }
        : {
            id: `tarde:${x.id}:${x.t}`,
            text: t('palomar.campana.reto_tarde', { con: a.nombre }),
            k: 'info',
            icon: 'espadas',
            go: { amigo: x.id },
          },
    );
  }
  if (amigos.apodo && !amigos.lleno)
    for (const q of amigos.piden)
      pon({
        id: `amistad:${q.id}`,
        text: t('palomar.amistad.quiere', { quien: conCasa(q.nombre, q.casa) }),
        k: 'info',
        icon: 'pata',
        go: { amigo: '' },
        callado: true,
      });
  return out;
}

/** Los de ahora (los mismos mientras no cambie nada). */
export function useAvisosPalomar(game: GameState, online: boolean): Notice[] {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  const visto = useRef<{ txt: string; xs: Notice[] }>({ txt: '[]', xs: [] });
  const mira = () => {
    const xs = online ? avisosPalomar(game) : [];
    const txt = JSON.stringify(xs);
    if (txt !== visto.current.txt) visto.current = { txt, xs };
    return visto.current;
  };
  const ahora = mira();
  const ultimo = useRef(mira);
  ultimo.current = mira;
  useEffect(() => {
    const oye = () => {
      const antes = visto.current;
      if (ultimo.current() !== antes) pinta(0);
    };
    const quita = [amigos.oye(oye), compartidas.oye(oye), tardes.oye(oye)];
    return () => quita.forEach((f) => f());
  }, []);
  return ahora.xs;
}
