import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { customOf } from '../core/custom';
import { POR_BANDO, type Duelo, type Elegido, type Equipo } from '../core/duelo';
import type { Casa } from '../core/duelo-ficha';
import type { GameState } from '../core/model';
import { deCodigo } from '../platform/online-codigo';
import {
  aLaVista,
  acepta,
  hayOnline,
  invita,
  type DatosConexion,
  type Enlace,
  type InvitacionAbierta,
} from '../platform/online';
import { list, t } from '../textos';
import { VERSION } from '../version';
import { mantenDespierta, vigilaSueno } from '../platform/despierta';
import { PUENTE, PorPuente } from '../platform/puente';
import { leeCodigo, leeFijo } from '../../puente/codigo';
import type { PorNo } from '../../puente/buzon';
import { amigos, type Amigo, type Reto } from '../platform/amigos';
import { ListaAmigos, OfreceAmistad, RetoLlega, useAmigos } from './Amigos';
import { leeInvitacion, suelta, type Invitacion } from '../platform/invitacion';
import { EntraSala, EsperaSala, tardia } from './Puente';
import { practicas } from '../platform/practicas';
import { apuntaCara, gestas } from './caraACara';
import { fichados, guardaGrupo, leeGrupo, quienesSon, type Grupo, type GrupoDuelo } from './grupo';
import { enPie, type Pelea as Guardada } from './pelea-guardada';
import { Tablon } from './Tablon';
import { entrega, recibe } from '../platform/entrega';
import { Codigo, PegaCodigo, admiteEnlace } from './Codigo';
import { EscenaGrupos } from '../ui/EscenaGrupos';
import { EligeEquipo, retrato } from './EligeEquipo';
import { LENTA, Partida, Repeticion, practica, practicaContra } from './partida';
import { finalDe, Pelea, queda } from './Pelea';
import './duelo.css';

/** El código que venga en el enlace (…/duelo/#JARRO1…). */
const delEnlace = () => {
  const c = suelta(location.hash.slice(1));
  return deCodigo(c) || (PUENTE && leeCodigo(c)) ? c : null;
};

type Donde =
  | { en: 'menu' }
  | { en: 'invita'; inv?: InvitacionAbierta }
  | { en: 'entra'; codigo?: string; suyo?: string }
  /** Ha abierto el enlace de vuelta: se le da a la pestaña que espera. */
  | { en: 'entrega'; codigo: string; hecho?: boolean }
  /** Por el puente: escribir el código de la sala, o ya en ella. */
  | { en: 'letras' }
  /** `noes`: los retados que han dicho que no; `si`: uno ha aceptado (su paloma está volviendo). */
  | {
      en: 'sala';
      e: PorPuente;
      yo: 'a' | 'b';
      /** De quién es el enlace con el que ha entrado. */
      de?: Invitacion;
      reta?: Amigo[];
      no?: PorNo;
      noes?: string[];
      si?: boolean;
    }
  /** El primer reto: Migas va (y vuelve, `si`) con el muñeco de paja. */
  | { en: 'migas'; si?: boolean }
  | { en: 'partida' };

/** Lo que se espera conectando antes de decir que quizá no se pueda (ms). */
const PACIENCIA = 30000;
/** Lo que se espera a que se vea volver la paloma con el sí (ms). */
const VUELVE = 2000;
/** Lo que tarda Migas en perderse de vista (ms). */
const MIGAS_VA = 6400;

/** Lo que se le pide al abrir desde El Palomar: va derecho a ello y, al volver, se cierra. */
export type Pide =
  | { que: 'crea' | 'entra' | 'practica' | 'rapido' | 'primero' }
  | { que: 'reta'; amigo: Amigo }
  /** Practicar contra el grupo de un amigo que no está, y ver cómo le fue a él contra el suyo. */
  | { que: 'grupo'; amigo: Amigo; grupo: GrupoDuelo }
  | { que: 'repite'; amigo: Amigo; pelea: Guardada };

/** Los que se esperan viendo la torre. */
const ALLI = { reta: 1, rapido: 1, primero: 1 };
const nombres = (xs: Amigo[]) =>
  list(
    xs.map((a) => a.nombre),
    'o',
  );
const enCalma = () => document.documentElement.classList.contains('calma');

interface Props {
  /** El nombre que se propone (el de la taberna, dentro del juego). */
  nombre?: string;
  /** Su partida: los héroes, la armería y el árbol (solo se lee). */
  casa?: Casa;
  /** La partida entera, para el tablón de renombre. */
  juego?: GameState | null;
  /** Volver al menú del juego; sin él (la página suelta), no hay a dónde. */
  onSalir?: () => void;
  /** El reto que ha aceptado antes de abrir esta pantalla. */
  reto?: Reto | null;
  pide?: Pide | null;
  /**
   * Con El Palomar detrás, un reto se espera viendo la torre: a quién se ha retado y no ha contestado
   * (null: ya no se espera).
   */
  onRecado?: (van: string[] | null) => void;
}

export function DueloApp({
  nombre: propuesto = '',
  casa,
  juego = null,
  onSalir,
  reto,
  pide,
  onRecado,
}: Props) {
  const [g, setG] = useState(() =>
    leeGrupo(propuesto.slice(0, 20), casa?.heroes ?? [], casa?.arbol),
  );
  /** Cambia al volver: lo que se estaba preparando ya no cuenta. */
  const intento = useRef(0);
  const [donde, setDonde] = useState<Donde>({ en: 'menu' });
  const [partida, setPartida] = useState<Partida | null>(null);
  const [error, setError] = useState('');
  const [conectando, setConectando] = useState(false);
  const [tarda, setTarda] = useState(false);
  /** Los dos en la misma red: hay que enseñar la dirección de casa. */
  const [cerca, setCerca] = useState(false);
  /** Con códigos largos, sin el puente (o porque no está). */
  const [largo, setLargo] = useState(!PUENTE);
  /** Ha venido a una sola cosa (El Palomar, un reto): al volver, fuera. */
  const directo = useRef(!!onSalir && !!(pide || reto));
  const [vista, setVista] = useState<'duelo' | 'tablon'>('duelo');
  /** El último duelo cuyo final ya se ha visto. */
  const [visto, setVisto] = useState<Duelo | null>(null);
  const [sinPermiso, setSinPermiso] = useState(false);
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  const enlace = useMemo(delEnlace, []);
  const vuelta = enlace && deCodigo(enlace)?.tipo === 'answer' ? enlace : null;
  const invitado = vuelta ? null : enlace;
  /** Los segundos que el móvil ha tenido dormida la página con un código a medias. */
  const [dormida, setDormida] = useState(0);

  const guarda = (patch: Partial<Grupo>) => {
    const next = { ...g, ...patch };
    setG(next);
    guardaGrupo(next);
  };
  // El apodo, si tiene; si no, el de la taberna o el que haya escrito aquí.
  useAmigos();
  const casaDe = propuesto.slice(0, 20).trim() || g.nombre.trim();
  const nombre =
    amigos.apodo ||
    (directo.current && propuesto.slice(0, 20).trim()) ||
    g.nombre.trim() ||
    t('duelo.sala.tu_equipo');

  useEffect(() => {
    if (!conectando) return setTarda(false);
    const id = setTimeout(() => setTarda(true), PACIENCIA);
    return () => clearTimeout(id);
  }, [conectando]);

  // Al irse o cerrar la página, se le dice al otro (si no, tarda medio minuto en notarlo).
  useEffect(() => {
    if (!partida) return;
    const adios = () => partida.sal();
    addEventListener('pagehide', adios);
    return () => {
      removeEventListener('pagehide', adios);
      partida.onCambio = () => {};
      adios();
    };
  }, [partida]);
  useEffect(() => () => void intento.current++, []);

  const engancha = (p: Partida) => {
    p.onCambio = () => {
      // (Si se rompe antes de empezar por el puente, lo cuenta la pantalla de la sala.)
      if (p.fase !== 'saluda' && !(p.fase === 'roto' && !p.otro))
        setDonde((d) => {
          if (d.en !== 'sala' || !d.reta || !onRecado || enCalma()) return { en: 'partida' };
          return d.si ? d : { ...d, si: true };
        });
      pinta(0);
    };
    setPartida(p);
  };
  const conEnlace = (e: Enlace, yo: 'a' | 'b') =>
    engancha(new Partida(e, yo, nombre, VERSION, amigos.id));

  const alMenu = () => {
    intento.current++;
    setDormida(0);
    setPartida(null);
    setConectando(false);
    setSinPermiso(false);
    setError('');
    setDonde({ en: 'menu' });
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  };

  const vuelve = () => (directo.current && onSalir ? onSalir() : alMenu());

  const prepara = async <T,>(f: () => Promise<T>): Promise<T> => {
    if (!cerca) return f();
    const [x, si] = await aLaVista(f);
    setSinPermiso(!si);
    return x;
  };
  // Con un código a medias se cambia de app para mandarlo: la página no puede dormirse.
  const lumbre = useRef<(() => void) | null>(null);
  const apaga = () => {
    lumbre.current?.();
    lumbre.current = null;
  };
  const enciende = () => {
    apaga();
    lumbre.current = mantenDespierta(t('duelo.conecta.espera_titulo'));
  };
  useEffect(() => apaga, []);
  const aMedias = donde.en === 'invita' || donde.en === 'entra';
  const conectado = donde.en === 'partida';
  useEffect(() => {
    if (aMedias) return vigilaSueno(setDormida);
    if (!conectado) return apaga();
    // Ya conectados, hasta que vuelva a esta pantalla.
    const mira = () => {
      if (!document.hidden) apaga();
    };
    mira();
    document.addEventListener('visibilitychange', mira);
    return () => document.removeEventListener('visibilitychange', mira);
  }, [aMedias, conectado]);

  const crea = async () => {
    alMenu();
    enciende();
    const este = intento.current;
    setDonde({ en: 'invita' });
    try {
      const inv = await prepara(invita);
      if (este !== intento.current) return inv.enlace.cierra();
      conEnlace(inv.enlace, 'a');
      setDonde({ en: 'invita', inv });
    } catch {
      if (este !== intento.current) return;
      setError(t('duelo.conecta.fallo'));
    }
  };
  const responde = async (inv: InvitacionAbierta, codigo: string) => {
    if (deCodigo(codigo)?.tipo === 'offer') {
      setError(t('duelo.conecta.otro_codigo'));
      return false;
    }
    const ok = await inv.responde(codigo);
    setError(ok ? '' : t('duelo.conecta.malo'));
    if (ok) setConectando(true);
    return ok;
  };
  const entra = async (codigo: string) => {
    if (deCodigo(codigo)?.tipo !== 'offer') return setError(t('duelo.conecta.malo'));
    alMenu();
    enciende();
    const este = intento.current;
    setDonde({ en: 'entra', codigo: '' });
    try {
      const inv = await prepara(() => acepta(codigo));
      if (!inv) throw new Error();
      if (este !== intento.current) return inv.enlace.cierra();
      conEnlace(inv.enlace, 'b');
      setDonde({ en: 'entra', codigo: inv.codigo, suyo: codigo });
    } catch {
      if (este !== intento.current) return;
      setDonde({ en: 'entra' });
      setError(t('duelo.conecta.fallo'));
    }
  };
  // El enlace de vuelta: a la pestaña que espera, o de ella.
  const espera = donde.en === 'invita' ? donde.inv : undefined;
  useEffect(() => (espera ? recibe((c) => responde(espera, c)) : undefined), [espera]);
  useEffect(() => {
    if (!vuelta) return;
    setDonde({ en: 'entrega', codigo: vuelta });
    void entrega(vuelta).then((hecho) => setDonde({ en: 'entrega', codigo: vuelta, hecho }));
  }, [vuelta]);

  const porPuente = (yo: 'a' | 'b', codigo?: string, reta?: Amigo[], de?: Invitacion | null) => {
    alMenu();
    const e = new PorPuente(PUENTE, yo, codigo);
    let dicho = '';
    e.onAviso = () => {
      // En cuanto hay sala, se le manda el reto.
      if (reta && e.codigo && e.codigo !== dicho) {
        dicho = e.codigo;
        for (const a of reta) amigos.reta(a.id, e.codigo);
      }
      pinta(0);
    };
    conEnlace(e, yo);
    setDonde({ en: 'sala', e, yo, ...(reta ? { reta } : {}), ...(de ? { de } : {}) });
  };
  const salaInvitada = invitado ? leeCodigo(invitado) : null;
  const quienInvita = salaInvitada && !largo ? leeInvitacion(invitado!)?.nombre : null;
  const enSala = (texto: string) => {
    const c = leeCodigo(texto);
    if (c) return porPuente('b', c, undefined, leeInvitacion(texto));
    // También vale pegar aquí uno de los largos.
    if (deCodigo(texto)) return void entra(texto);
    setError(t(leeFijo(texto) ? 'duelo.puente.de_amigo' : 'duelo.puente.malo'));
  };
  const acciones = largo
    ? {
        crea: () => void crea(),
        entra: () => (invitado ? void entra(invitado) : setDonde({ en: 'entra' })),
      }
    : {
        crea: () => porPuente('a'),
        entra: () => (invitado ? enSala(invitado) : setDonde({ en: 'letras' })),
      };

  // Los amigos: quién está y los retos.
  useEffect(() => amigos.enciende(casaDe), [casaDe]);
  const aceptaReto = (r: Reto | null) => r && porPuente('b', r.codigo);
  useEffect(() => void aceptaReto(reto ?? null), [reto]);
  const dichoSi = donde.en === 'sala' && !!donde.si;
  const jugando = dichoSi || (donde.en === 'partida' && partida?.fase !== 'roto');
  useEffect(() => {
    amigos.ocupado = jugando;
    return () => void (amigos.ocupado = false);
  }, [jugando]);
  useEffect(() => {
    if (!dichoSi) return;
    const id = setTimeout(() => setDonde({ en: 'partida' }), VUELVE);
    return () => clearTimeout(id);
  }, [dichoSi]);
  // Ha llegado tarde: se guarda quién le invitaba, para pedirle amistad.
  const tarde = donde.en === 'sala' && tardia(donde.e) ? donde.de : undefined;
  useEffect(() => {
    if (tarde?.codigo) amigos.ponInvita(tarde);
  }, [tarde]);
  const retado = donde.en === 'sala' && !donde.si ? donde.reta : undefined;
  /** La torre a la vista, con la espera en una tarjeta. */
  const enTorre = !!onRecado && donde.en === 'sala' && !!donde.reta;
  const van = !enTorre
    ? donde.en === 'migas'
      ? donde.si
        ? []
        : ['migas']
      : null
    : retado && donde.e.estado !== 'roto'
      ? retado.filter((a) => !donde.noes?.includes(a.id)).map((a) => a.id)
      : [];
  const vuelan = van && van.join();
  useEffect(() => onRecado?.(van), [vuelan]);
  useEffect(() => () => onRecado?.(null), []);
  useEffect(() => {
    if (!retado) return;
    const faltan = new Set(retado.map((a) => a.id));
    amigos.onNo = (de, por) => {
      if (!faltan.delete(de)) return;
      setDonde((d) => (d.en === 'sala' ? { ...d, noes: [...(d.noes ?? []), de] } : d));
      if (faltan.size) return;
      // Un duelo rápido sin nadie que pueda: contra el muñeco.
      if (pide?.que === 'rapido') return solo();
      setDonde((d) => (d.en === 'sala' ? { ...d, no: por } : d));
    };
    return () => {
      amigos.onNo = () => {};
      for (const a of retado) amigos.retira(a.id);
    };
  }, [retado]);

  const conLargos = () => {
    directo.current = false;
    alMenu();
    setLargo(true);
  };
  const solo = () => {
    const p = practica(nombre, t('duelo.maquina'), VERSION);
    engancha(p);
    setDonde({ en: 'partida' });
  };

  /** El amigo contra cuyo grupo se practica. */
  const contra = pide?.que === 'grupo' ? pide : null;

  /** El primer reto, contra el muñeco: como los de verdad, con Migas llevándolo. */
  const primero = () => (onRecado && !enCalma() ? setDonde({ en: 'migas' }) : solo());
  const migas = donde.en === 'migas' ? (donde.si ? 'vuelve' : 'va') : null;
  useEffect(() => {
    if (!migas) return;
    const id = setTimeout(
      () => (migas === 'va' ? setDonde({ en: 'migas', si: true }) : solo()),
      migas === 'va' ? MIGAS_VA : VUELVE,
    );
    return () => clearTimeout(id);
  }, [migas]);

  /** El primer amigo que acepte de los que están; si no hay nadie, el muñeco. */
  const rapido = () => {
    const estan = amigos.lista.filter((a) => amigos.aqui.has(a.id));
    if (estan.length) porPuente('a', undefined, estan);
    else solo();
  };
  useEffect(() => {
    if (!pide) return;
    if (pide.que === 'reta') porPuente('a', undefined, [pide.amigo]);
    else if (pide.que === 'rapido') rapido();
    else if (pide.que === 'practica') solo();
    else if (pide.que === 'primero') primero();
    else if (pide.que === 'grupo') {
      const rival = t('duelo.practica.grupo_de', { nombre: pide.amigo.nombre });
      engancha(practicaContra(nombre, rival, VERSION, pide.grupo));
      setDonde({ en: 'partida' });
    } else if (pide.que === 'repite') {
      engancha(new Repeticion(pide.pelea, 'b', nombre, pide.amigo.nombre));
      setDonde({ en: 'partida' });
    } else acciones[pide.que]();
  }, [pide]);
  // Se juega: si tenían un reto pendiente, era este.
  const conQuien = partida?.fase === 'pelea' ? partida.otroId : null;
  useEffect(() => {
    if (conQuien && amigos.pendiente(conQuien)) amigos.queda('recoge', conQuien);
  }, [conQuien]);
  const acabado = partida?.fase === 'fin' ? partida.duelo : null;
  useEffect(() => {
    if (!acabado?.fin || !contra || !partida?.montada) return;
    const gano = acabado.fin.gana === partida.yo;
    const { id } = contra.amigo;
    if (gano) practicas.vence(id, quienesSon(contra.grupo));
    const fin: Guardada['fin'] = [acabado.step, acabado.huella()];
    const pelea: Guardada = { ...partida.montada, o: partida.ordenes, fin };
    void practicas.cuenta(id, gano, enPie(acabado), JSON.stringify(pelea));
  }, [acabado]);
  useEffect(() => {
    const id = partida?.otroId;
    if (!acabado?.fin || !id) return;
    const { gana } = acabado.fin;
    apuntaCara(id, !gana ? 'empate' : gana === partida.yo ? 'gano' : 'pierdo', {
      yo: gestas(acabado, partida.yo),
      el: gestas(acabado, partida.rival),
    });
  }, [acabado]);

  // Una repetición: al acabar, a donde estaba.
  if (partida?.mira)
    return <Pelea partida={partida} onAcaba={() => (onSalir ? onSalir() : alMenu())} />;
  // (Acabada, sigue en pantalla hasta que se ha visto el final.)
  if (
    donde.en === 'partida' &&
    partida &&
    (partida.fase === 'pelea' || (partida.fase === 'fin' && visto !== partida.duelo))
  )
    return <Pelea key={partida.ronda} partida={partida} onAcaba={() => setVisto(partida.duelo)} />;

  if (onRecado && directo.current && donde.en === 'menu' && pide && pide.que in ALLI) return null;
  if (enTorre)
    return (
      <div class="duelo-recado">
        <RetoLlega onAcepta={aceptaReto} />
        <EsperaSala
          e={donde.e}
          yo="a"
          reta={{ id: '', nombre: nombres(donde.reta!) }}
          vuelan={donde.reta!.length}
          acepta={donde.si ? partida?.otro : undefined}
          no={donde.no}
          onOtra={() => porPuente('a', undefined, donde.reta)}
          onLargos={conLargos}
          onRetira={vuelve}
        />
      </div>
    );

  if (migas)
    return (
      <div class="duelo-recado">
        <RetoLlega onAcepta={aceptaReto} />
        <section class="duelo-codigo">
          <h2>{t('duelo.primero.titulo')}</h2>
          <p class="duelo-lema" role="status">
            {t(migas === 'va' ? 'duelo.primero.va' : 'duelo.primero.acepta')}
          </p>
          {migas === 'va' && (
            <div class="duelo-botones">
              <button class="btn btn-wood" onClick={vuelve}>
                {t('duelo.amigos.retira')}
              </button>
              <button class="btn btn-gold" onClick={solo}>
                {t('duelo.primero.ya')}
              </button>
            </div>
          )}
        </section>
      </div>
    );

  const equipo: Equipo = { semilla: g.semilla, heroes: g.heroes };
  // Con amigos, lo primero; si no, solo se cuenta que se puede.
  const lista = !largo && <ListaAmigos onReta={(a) => porPuente('a', undefined, [a])} />;
  return (
    <main class="duelo">
      <header class="duelo-cab">
        <h1>
          {t(
            donde.en === 'menu' && vista === 'tablon'
              ? 'tablon.titulo'
              : donde.en === 'partida' && partida?.practica
                ? 'duelo.practica.titulo'
                : 'duelo.titulo',
          )}
        </h1>
        {(donde.en !== 'menu' || onSalir) && (
          <button class="btn btn-wood" onClick={donde.en === 'menu' ? onSalir : vuelve}>
            {t('duelo.menu.volver')}
          </button>
        )}
      </header>
      {!jugando && <RetoLlega onAcepta={aceptaReto} />}
      {donde.en === 'menu' && PUENTE && (
        <div class="duelo-botones" role="tablist">
          {(['duelo', 'tablon'] as const).map((v) => (
            <button
              key={v}
              class="btn btn-wood"
              role="tab"
              aria-selected={vista === v}
              onClick={() => setVista(v)}
            >
              {t(`tablon.vista.${v}`)}
            </button>
          ))}
        </div>
      )}
      {donde.en === 'menu' && vista === 'tablon' && <Tablon juego={juego} nombre={nombre} />}
      {donde.en === 'menu' && vista === 'duelo' && (
        <>
          {quienInvita && (
            <h2 class="duelo-invita">{t('duelo.puente.invita', { nombre: quienInvita })}</h2>
          )}
          <p class="duelo-lema">{t('duelo.lema')}</p>
          {/* (El apodo se cambia en El Palomar.) */}
          {!amigos.apodo && (
            <label class="duelo-campo">
              <span>{t('duelo.nombre')}</span>
              <input
                value={g.nombre}
                maxLength={20}
                autocomplete="off"
                onInput={(e) => guarda({ nombre: e.currentTarget.value })}
              />
            </label>
          )}
          {largo && !hayOnline() && <p class="duelo-mal">{t('duelo.menu.sin_red')}</p>}
          {largo && hayOnline() && (
            <label class="duelo-cerca">
              <input
                type="checkbox"
                checked={cerca}
                onChange={(e) => setCerca(e.currentTarget.checked)}
              />
              <span>
                <b>{t('duelo.cerca.titulo')}</b>
                <small>{t('duelo.cerca.que')}</small>
              </span>
            </label>
          )}
          {!!amigos.lista.length && lista}
          <ul class="duelo-menu">
            {(
              [
                ['crea', acciones.crea, !largo || hayOnline()],
                ['entra', acciones.entra, !largo || hayOnline()],
                ['practica', solo, true],
              ] as const
            ).map(([id, f, si]) => (
              <li key={id}>
                <button
                  class={`btn ${(invitado ? id === 'entra' : id === 'crea') ? 'btn-gold' : 'btn-wood'}`}
                  disabled={!si}
                  onClick={f}
                >
                  {id === 'entra' && salaInvitada && !largo
                    ? t('duelo.puente.entra_en', { codigo: salaInvitada })
                    : t(`duelo.menu.${id}`)}
                </button>
                <small>{t(`duelo.menu.${id}_que`)}</small>
              </li>
            ))}
          </ul>
          {!amigos.lista.length && lista}
          {PUENTE && (
            <button class="btn btn-wood duelo-otro" onClick={() => setLargo(!largo)}>
              {t(largo ? 'duelo.puente.cortos' : 'duelo.puente.largos')}
            </button>
          )}
        </>
      )}
      {donde.en === 'letras' && <EntraSala onEntra={enSala} />}
      {donde.en === 'sala' && (
        <EsperaSala
          e={donde.e}
          yo={donde.yo}
          soy={{ nombre: amigos.apodo || casaDe, codigo: amigos.apodo && amigos.codigo }}
          de={donde.de}
          reta={donde.reta && { id: '', nombre: nombres(donde.reta) }}
          no={donde.no}
          onOtra={() =>
            donde.yo === 'a' ? porPuente('a', undefined, donde.reta) : setDonde({ en: 'letras' })
          }
          onLargos={conLargos}
        />
      )}
      {tarde && !onSalir && (
        <a class="btn btn-gold duelo-otro" href="../">
          {t('palomar.invitado.va')}
        </a>
      )}
      {donde.en === 'invita' &&
        (donde.inv ? (
          <>
            <Codigo codigo={donde.inv.codigo} invita />
            <PegaCodigo
              titulo={t('duelo.conecta.paso2')}
              ocupado={conectando}
              onPega={(c) => void responde(donde.inv!, c)}
            />
          </>
        ) : (
          !error && <p>{t('duelo.conecta.buscando')}</p>
        ))}
      {donde.en === 'entra' &&
        (donde.codigo ? (
          <>
            <Codigo codigo={donde.codigo} conEnlace={admiteEnlace(donde.suyo ?? '')} />
            <p class="duelo-lema">{t('duelo.conecta.devuelve_que')}</p>
          </>
        ) : donde.codigo === '' ? (
          <p>{t('duelo.conecta.buscando')}</p>
        ) : (
          <PegaCodigo titulo={t('duelo.conecta.pega')} onPega={(c) => void entra(c)} />
        ))}
      {donde.en === 'partida' && partida && (
        <Sala
          partida={partida}
          equipo={equipo}
          casa={casa ?? null}
          escudo={juego ? [customOf(juego).color, customOf(juego).symbol] : undefined}
          vencido={contra ? practicas.vencido(contra.amigo.id, quienesSon(contra.grupo)) : null}
          onEquipo={(heroes) => guarda({ heroes })}
        />
      )}
      {donde.en === 'entrega' &&
        (donde.hecho ? (
          <p class="duelo-fin is-bien" role="status">
            {t('duelo.entrega.hecho')}
          </p>
        ) : donde.hecho === undefined ? (
          <p>{t('duelo.entrega.buscando')}</p>
        ) : (
          <>
            <p class="duelo-mal" role="alert">
              {t('duelo.entrega.nadie')}
            </p>
            <Codigo codigo={donde.codigo} conEnlace={false} />
          </>
        ))}
      {aMedias && lumbre.current && <p class="duelo-lema">{t('duelo.conecta.lumbre')}</p>}
      {aMedias && dormida > 0 && (
        <div class="duelo-mal duelo-codigo" role="alert">
          <p>{t('duelo.conecta.dormida', { s: dormida })}</p>
          <button
            class="btn btn-wood"
            onClick={() => void (donde.en === 'entra' && donde.suyo ? entra(donde.suyo) : crea())}
          >
            {t('duelo.conecta.otro')}
          </button>
        </div>
      )}
      {error && (
        <p class="duelo-mal" role="alert">
          {error}
        </p>
      )}
      {sinPermiso && (donde.en === 'invita' || donde.en === 'entra') && (
        <p class="duelo-mal">{t('duelo.cerca.sin_permiso')}</p>
      )}
      {tarda && donde.en === 'invita' && (
        <div class="duelo-mal">
          <p>{t('duelo.conecta.tarda')}</p>
          {donde.inv && <Datos d={donde.inv.datos()} />}
        </div>
      )}
    </main>
  );
}

/** Por qué puede que no conecte, en una línea (para contárnoslo; sin direcciones). */
function Datos({ d }: { d: DatosConexion }) {
  return (
    <small>
      {t('duelo.conecta.datos', {
        aqui: t('duelo.conecta.sitios', d.aqui),
        alli: t('duelo.conecta.sitios', d.alli),
        estado: d.estado,
      })}
    </small>
  );
}

/** Ya conectados: el marcador, cómo ha ido la última y el equipo para la siguiente. */
function Sala({
  partida: p,
  equipo,
  casa,
  escudo: miEscudo,
  vencido,
  onEquipo,
}: {
  partida: Partida;
  equipo: Equipo;
  casa: Casa | null;
  /** El de su taberna. */
  escudo?: readonly [string, string] | undefined;
  /** Las veces que ha vencido a ese grupo, si se practica contra el de un amigo. */
  vencido: number | null;
  onEquipo: (h: Elegido[]) => void;
}) {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  // Cada uno con su ficha; los de prueba, al nivel de los suyos.
  const heroes = useMemo(() => fichados(equipo.heroes, casa), [equipo.heroes, casa]);
  // Aquí también se sondea la red (si va lenta).
  useEffect(() => {
    const id = setInterval(() => {
      p.mueve(performance.now());
      pinta(0);
    }, 500);
    return () => clearInterval(id);
  }, [p]);
  if (p.fase === 'roto')
    return (
      <section class="duelo-fin">
        <h2>{t('duelo.roto.titulo')}</h2>
        <p>{t('duelo.roto.texto')}</p>
      </section>
    );
  const fin = p.fase === 'fin' ? p.duelo?.fin : null;
  const final = fin ? finalDe(p) : null;
  const gano = !!final?.gano;
  const listo = p.estaListo(p.yo);
  const nombre = p.otro;
  const suyo = amigos.lista.find((x) => x.id === p.otroId);
  // Sus elegidos no se enseñan: solo los de la última pelea, o el grupo contra el que se practica.
  const visto = p.montada?.[p.rival].heroes ?? (p.practica ? p.equipoRival?.heroes : null) ?? [];
  const suListo = !p.practica && p.estaListo(p.rival);
  const gente = (hs: readonly Elegido[]) =>
    hs.map((h) => ({ id: h.quien?.id ?? h.cls, ...retrato(h) }));
  const lema = (como: string, lento = false) => (
    <small class="grupos-estado">
      {como}
      {lento && ` · ${t('duelo.sala.lenta')}`}
    </small>
  );
  return (
    <>
      <EscenaGrupos
        heading="bosque"
        hour={13}
        cara
        label={t('duelo.sala.escena', { yo: p.nombre, el: nombre })}
        grupos={[
          {
            id: 'yo',
            gente: gente(heroes),
            sombras: 1,
            escudo: miEscudo,
            listo,
            festeja: gano,
            pie: (
              <>
                <b>{p.nombre}</b>
                {lema(t('duelo.sala.estado', { listo }))}
              </>
            ),
          },
          {
            id: 'el',
            gente: gente(visto),
            sombras: POR_BANDO,
            escudo: suyo?.escudo ?? (p.practica ? undefined : ['noche', 'jarra']),
            listo: suListo,
            festeja: !!fin && fin.gana === p.rival,
            pie: (
              <>
                <b>{nombre}</b>
                {p.practica
                  ? vencido !== null && lema(t('duelo.practica.vencido', { n: vencido }))
                  : lema(t('duelo.sala.estado', { listo: suListo }), (p.ms ?? 0) > LENTA)}
              </>
            ),
          },
        ]}
      >
        {vencido === null && (
          <div class="duelo-marcador">
            <b>{t('duelo.sala.marcador', { yo: p.marcador[p.yo], el: p.marcador[p.rival] })}</b>
            {p.ganaCon > 1 && <small>{t('duelo.sala.gana_con', { n: p.ganaCon })}</small>}
          </div>
        )}
      </EscenaGrupos>
      {fin && (
        <section class={`duelo-fin ${gano ? 'is-bien' : ''}`} role="status">
          <h2>{final!.texto}</h2>
          {fin.por === 'tiempo' && <p>{t('duelo.fin.tiempo')}</p>}
          {fin.por === 'rendido' && (
            <p>{gano ? t('duelo.fin.rendido_el', { nombre }) : t('duelo.fin.rendido_tu')}</p>
          )}
        </section>
      )}
      {p.cortado && (
        <p class="duelo-mal" role="status">
          {t('duelo.sala.cortado', { nombre, s: queda(p.cortado) })}
        </p>
      )}
      <OfreceAmistad partida={p} />
      {p.otraVersion && <p class="duelo-mal">{t('duelo.sala.otra_version')}</p>}
      <div class="duelo-modo">
        {p.yo === 'a' ? (
          <div class="duelo-segmentos" role="radiogroup" aria-label={t('duelo.sala.modo')}>
            {([true, false] as const).map((r) => (
              <button
                key={String(r)}
                role="radio"
                aria-checked={p.real === r}
                disabled={listo}
                onClick={() => p.ponModo(r)}
              >
                {t(r ? 'duelo.sala.real' : 'duelo.sala.igualado')}
              </button>
            ))}
          </div>
        ) : (
          <b>{t(p.real ? 'duelo.sala.real' : 'duelo.sala.igualado')}</b>
        )}
        <p class="duelo-lema">
          {t(p.real ? 'duelo.sala.real_que' : 'duelo.sala.igualado_que')}
          {p.yo === 'b' && ` ${t('duelo.sala.modo_suyo', { nombre })}`}
        </p>
      </div>
      <EligeEquipo
        heroes={heroes}
        casa={casa}
        real={p.real}
        onCambia={(hs) => onEquipo(hs.map((e) => ({ ...e, ficha: undefined })))}
        quieto={listo}
      />
      <p class="duelo-lema">{t('duelo.sala.consejo')}</p>
      <div class="duelo-listo">
        <span role="status">
          {!heroes.length
            ? t('duelo.sala.nadie')
            : p.practica
              ? ''
              : listo
                ? t('duelo.sala.esperando', { nombre })
                : p.estaListo(p.rival)
                  ? t('duelo.sala.el_listo', { nombre })
                  : t('duelo.sala.el_no', { nombre })}
        </span>
        <button
          class="btn btn-gold"
          disabled={listo || !heroes.length}
          onClick={() => p.listo({ ...equipo, heroes })}
        >
          {t(
            !fin
              ? 'duelo.sala.listo'
              : vencido !== null
                ? 'duelo.practica.otra'
                : p.campeon
                  ? 'duelo.fin.revancha'
                  : 'duelo.fin.otra',
          )}
        </button>
      </div>
    </>
  );
}
