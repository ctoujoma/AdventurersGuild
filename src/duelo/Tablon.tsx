/** El tablón de renombre: lo ganado este mes, entre amigos y en la Comarca. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { empieza, type Puesto, type Respuesta, type Tarjeta } from '../../puente/tablon';
import { P } from '../art/palette';
import { gradoDe, gradoMsg } from '../core/balance';
import { BOTS, botsPara, type BotId } from '../core/bots';
import { customOf } from '../core/custom';
import type { GameState } from '../core/model';
import { CUALES, mesDe, temporadaDe, type Cual } from '../core/temporada';
import { CREST_COLORS, type CrestColor } from '../data/custom';
import { amigos } from '../platform/amigos';
import {
  borraTablon,
  guardaPreferencias,
  miraPasado,
  miraTablon,
  preferencias,
  type Preferencias,
} from '../platform/tablon';
import { currentLang, t, tl, tx } from '../textos';
import { BufferImage } from '../ui/BufferImage';
import { crestBoard } from '../world/props';
import { useAmigos } from './Amigos';

type Nombre = Tarjeta['nombre'];

/** El nombre por piezas (la tercera, 0 = ninguna). Una pieza que no se conoce, la primera. */
export function nombrePiezas([a, b, c]: Nombre): string {
  const de = (lista: string, i: number) => {
    const xs = tl(`tablon.${lista}`);
    return xs[i] ?? xs[0]!;
  };
  return t('tablon.nombre', {
    que: de('piezas_que', a),
    como: de('piezas_como', b),
    hay: c > 0,
    lugar: c > 0 ? de('piezas_lugar', c - 1) : '',
  });
}

const alAzar = (): Nombre => {
  const n = (lista: string, mas = 0) =>
    Math.floor(Math.random() * (tl(`tablon.${lista}`).length + mas));
  return [n('piezas_que'), n('piezas_como'), n('piezas_lugar', 1)];
};

const nombreMes = (mes: string) =>
  new Intl.DateTimeFormat(currentLang(), { month: 'long', timeZone: 'UTC' }).format(empieza(mes));

/** «hace 3 días»; nada si es de hoy. */
function hace(ms: number): string {
  const dias = Math.floor((Date.now() - ms) / 86_400_000);
  return dias < 1
    ? ''
    : new Intl.RelativeTimeFormat(currentLang(), { numeric: 'auto' }).format(-dias, 'day');
}

/** El escudo de los BOT, sin color. */
const GRIS = { field: P.steel, dark: P.slate };

export function Escudo({
  escudo: [color, simbolo],
  scale = 1,
}: {
  escudo: readonly [string, string];
  scale?: number;
}) {
  const buf = useMemo(() => {
    const c = color === 'bot' ? GRIS : (CREST_COLORS[color as CrestColor] ?? CREST_COLORS.vino);
    return crestBoard(c.field, c.dark, simbolo || 'jarra');
  }, [color, simbolo]);
  return <BufferImage buf={buf} scale={scale} class="tablon-escudo" />;
}

interface Linea {
  clave: string;
  puesto: number | null;
  nombre: string;
  escudo: readonly [string, string];
  /** Debajo del nombre: el rango y, si es de otro día, de cuándo. */
  debajo: string;
  valor: number | null;
  yo?: boolean;
  /** Aún no se muestra: el puesto que le tocaría, a trazos. */
  seria?: boolean;
  /** Lo pone el juego: sin puesto, y al tocarlo cuenta quién es. */
  bot?: BotId;
}

function Lista({
  lineas,
  espera,
  onEntra,
}: {
  lineas: Linea[];
  /** Es lo de antes: lo nuevo está al llegar. */
  espera?: boolean;
  onEntra?: () => void;
}) {
  const n = new Intl.NumberFormat(currentLang());
  /** El BOT del que se lee la historia. */
  const [lee, setLee] = useState<string | null>(null);
  return (
    <ol class={`tablon-lista ${espera ? 'is-espera' : ''}`} aria-busy={espera}>
      {lineas.map((x) => (
        <li
          key={x.clave}
          class={`${x.yo ? 'is-yo' : ''} ${x.seria ? 'is-seria' : ''} ${x.bot ? 'is-bot' : ''} ${x.puesto && x.puesto < 4 ? `is-podio is-p${x.puesto}` : ''}`}
        >
          <b class="tablon-puesto">{x.bot ? '' : (x.puesto ?? '–')}</b>
          <Escudo escudo={x.escudo} />
          <span>
            {x.bot ? (
              <button
                class="tablon-bot"
                aria-expanded={lee === x.clave}
                aria-label={t('tablon.bot.mira', { nombre: x.nombre })}
                onClick={() => setLee(lee === x.clave ? null : x.clave)}
              >
                <b>{x.nombre}</b>
                <i>{t('tablon.bot.marca')}</i>
              </button>
            ) : (
              <b>{x.nombre}</b>
            )}
            {!x.seria && (!x.bot || lee === x.clave) && <small>{x.debajo}</small>}
            {x.seria && onEntra && (
              <button class="btn btn-gold" onClick={onEntra}>
                {t('tablon.comarca.entra')}
              </button>
            )}
          </span>
          <b class="tablon-valor">{x.valor === null ? '–' : n.format(x.valor)}</b>
        </li>
      ))}
    </ol>
  );
}

const rango = (grado: number) => tx(gradoMsg(grado));
const dePuesto = (p: Puesto): Linea => {
  const nombre = nombrePiezas(p.nombre);
  return {
    clave: p.yo ? 'yo' : `${p.puesto}-${p.nombre.join('-')}-${p.escudo.join('')}`,
    puesto: p.puesto,
    nombre: p.yo ? t('tablon.tu', { nombre }) : nombre,
    escudo: p.escudo,
    debajo: rango(p.grado),
    valor: p.valor,
    yo: !!p.yo,
  };
};

/** El mes de la temporada y lo que queda: «Diciembre · queda 1 día». */
export function mesTablon(): string {
  const mes = mesDe(Date.now());
  const dias = Math.floor((empieza(mes, 1) - Date.now()) / 86_400_000);
  return `${nombreMes(mes)} · ${t('tablon.quedan', { dias })}`;
}

export function Tablon({
  juego,
  nombre,
  onPref,
}: {
  juego: GameState | null;
  nombre: string;
  /** En su bloque de El Palomar, que ya pone el título y, aparte, lo que se comparte (`ui/QueVen.tsx`). */
  onPref?: () => void;
}) {
  useAmigos();
  const [pestana, setPestana] = useState<'amigos' | 'comarca'>('amigos');
  const [cual, setCual] = useState<Cual>('fama');
  const [pref, setPref] = useState<Preferencias>(preferencias);
  /** Lo que ha contestado el puente y de qué cifra (al cambiar, la de antes sigue hasta que llega). */
  const [llega, setLlega] = useState<{ cual: Cual; r: Respuesta } | null>(null);
  const res = llega?.r ?? null;
  const [pasado, setPasado] = useState<Puesto[]>([]);
  const [fallo, setFallo] = useState(false);
  const [vez, setVez] = useState(0);
  /** Ha tocado «Mostrarme al mundo»: se le pide con qué nombre. */
  const [entra, setEntra] = useState(false);
  const [borrado, setBorrado] = useState<'si' | 'mal' | null>(null);
  const mes = mesDe(Date.now());
  const mia = juego ? temporadaDe(juego, mes) : null;
  const quienes = amigos.lista.map((a) => a.id).join();

  useEffect(() => {
    let vale = true;
    setFallo(false);
    miraTablon(juego, cual).then(
      (r) => vale && setLlega({ cual, r }),
      () => vale && setFallo(true),
    );
    return () => void (vale = false);
    // (La partida va cambiando sola: se manda la de ahora al mirar.)
  }, [cual, pref, vez, quienes]);
  useEffect(() => {
    let vale = true;
    miraPasado(cual).then(
      (r) => vale && setPasado(r.arriba.filter((x) => x.puesto <= 3)),
      () => {},
    );
    return () => void (vale = false);
  }, [cual]);

  const cambia = (x: Partial<Preferencias>) => {
    const p = { ...preferencias(), ...x };
    guardaPreferencias(p);
    setPref(p);
    setBorrado(null);
    onPref?.();
  };

  /** La cifra que enseña la lista. */
  const ve = pestana === 'comarca' && llega ? llega.cual : cual;

  const entreAmigos = (): Linea[] => {
    const c = juego ? customOf(juego) : null;
    const yo: Linea[] =
      juego && c && mia
        ? [
            {
              clave: 'yo',
              puesto: null,
              nombre: t('tablon.tu', { nombre: amigos.apodo || nombre }),
              escudo: [c.color, c.symbol],
              debajo: rango(gradoDe(juego.rep)),
              valor: mia[cual],
              yo: true,
            },
          ]
        : [];
    const ellos = amigos.lista.map((a): Linea => {
      const f = res?.amigos.find((x) => x.id === a.id);
      return {
        clave: a.id,
        puesto: null,
        nombre: a.nombre,
        escudo: f?.escudo ?? ['vino', 'jarra'],
        debajo: f
          ? [rango(f.grado), hace(f.t)].filter(Boolean).join(' · ')
          : t('tablon.amigos.sin_noticias'),
        valor: f ? f.cifras[cual] : null,
      };
    });
    const todos = [...yo, ...ellos].sort((a, b) => (b.valor ?? -1) - (a.valor ?? -1));
    return todos.map((x) => ({
      ...x,
      puesto: x.valor === null ? null : 1 + todos.filter((y) => (y.valor ?? -1) > x.valor!).length,
    }));
  };

  const lineas = pestana === 'amigos' ? entreAmigos() : (res?.arriba.map(dePuesto) ?? []);
  // Fuera de los primeros, su puesto al final.
  if (pestana === 'comarca' && res?.yo && !lineas.some((x) => x.yo) && res.yo.valor > 0)
    lineas.push(dePuesto(res.yo));
  // Quien no se muestra ve su fila donde le tocaría, a trazos, con el botón.
  if (pestana === 'comarca' && res && juego && mia && !pref.comarca && !mia.trucos) {
    const c = customOf(juego);
    const valor = mia[ve];
    const i = lineas.filter((x) => (x.valor ?? 0) >= valor).length;
    // (Fuera de los que se ven, no se sabe cuál sería.)
    const visto = i < lineas.length || lineas.length >= res.total;
    lineas.splice(i, 0, {
      clave: 'yo',
      puesto: visto ? i + 1 : null,
      nombre: t('tablon.comarca.irias'),
      escudo: [c.color, c.symbol],
      debajo: rango(gradoDe(juego.rep)),
      valor,
      yo: true,
      seria: true,
    });
  }
  // Con poca gente, los BOT hacen compañía: entre los demás por sus cifras, sin quitar puesto.
  const nadie = !lineas.length;
  const bots = pestana === 'comarca' && res ? botsPara(ve, lineas.length, Date.now()) : [];
  for (const { id, valor } of bots) {
    const i = lineas.findIndex((x) => (x.valor ?? 0) < valor);
    lineas.splice(i < 0 ? lineas.length : i, 0, {
      clave: `bot-${id}`,
      puesto: null,
      nombre: t(`tablon.bots.${id}.nombre`),
      escudo: ['bot', BOTS[id].simbolo],
      debajo: t(`tablon.bots.${id}.historia`),
      valor,
      bot: id,
    });
  }
  const dias = Math.floor((empieza(mes, 1) - Date.now()) / 86_400_000);

  return (
    <section class="tablon">
      {!onPref && (
        <p class="tablon-mes">
          {t('tablon.temporada', { mes: nombreMes(mes) })}{' '}
          <small>{t('tablon.quedan', { dias })}</small>
        </p>
      )}
      <div class="tablon-quienes" role="tablist">
        {(['amigos', 'comarca'] as const).map((p) => (
          <button key={p} role="tab" aria-selected={pestana === p} onClick={() => setPestana(p)}>
            {t(`tablon.pestana.${p}`)}
          </button>
        ))}
      </div>
      <div class="tablon-cifras" role="radiogroup" aria-label={t('tablon.titulo')}>
        {CUALES.map((c) => (
          <button key={c} role="radio" aria-checked={cual === c} onClick={() => setCual(c)}>
            {t(`tablon.cifras.${c}`)}
          </button>
        ))}
      </div>
      <p class="duelo-lema">{t(`tablon.cifras_que.${cual}`)}</p>
      {!juego && <p class="duelo-lema">{t('tablon.sin_partida')}</p>}
      {fallo && (
        <div class="duelo-mal duelo-codigo" role="alert">
          <p>{t('tablon.fallo')}</p>
          <button class="btn btn-wood" onClick={() => setVez(vez + 1)}>
            {t('tablon.otra_vez')}
          </button>
        </div>
      )}
      {!res && !fallo && <p role="status">{t('tablon.trayendo')}</p>}
      {pestana === 'amigos' && !amigos.lista.length && (
        <p class="duelo-lema">{t('tablon.amigos.ninguno')}</p>
      )}
      {pestana === 'comarca' && res && nadie && (
        <p class="duelo-lema">{t('tablon.comarca.nadie')}</p>
      )}
      {lineas.length > 0 && (
        <Lista lineas={lineas} espera={ve !== cual} onEntra={() => setEntra(true)} />
      )}
      {pestana === 'comarca' && res && (
        <div class="tablon-notas">
          {cual === 'fama' && <p>{t('tablon.copa.promesa')}</p>}
          {bots.length > 0 && <p>{t('tablon.bot.que')}</p>}
          {res.total > 0 && <p>{t('tablon.comarca.total', { n: res.total })}</p>}
        </div>
      )}
      {pestana === 'comarca' && juego && (pref.comarca || entra || !!mia?.trucos) && (
        <Comarca
          pref={pref}
          onCambia={cambia}
          aviso={
            pref.comarca && mia?.trucos ? 'trucos' : pref.comarca && res?.fuera ? 'fuera' : null
          }
        />
      )}
      {pestana === 'comarca' && pasado.length > 0 && (
        <>
          <h2>{t('tablon.comarca.pasado', { mes: nombreMes(mesDe(empieza(mes) - 1)) })}</h2>
          <Lista lineas={pasado.map(dePuesto)} />
        </>
      )}
      {!onPref && juego && (pref.sale || (pestana === 'amigos' && amigos.lista.length > 0)) && (
        <Privado
          sale={pref.sale}
          onSale={() => cambia({ sale: true })}
          onBorra={() =>
            borraTablon().then(
              () => {
                cambia({});
                setBorrado('si');
              },
              () => setBorrado('mal'),
            )
          }
        />
      )}
      {borrado && (
        <p role="status">{t(borrado === 'mal' ? 'tablon.fallo' : 'tablon.privado.borrado')}</p>
      )}
    </section>
  );
}

/** Mostrarse al mundo en la Comarca (o dejar de mostrarse), y con qué nombre. */
function Comarca({
  pref,
  onCambia,
  aviso,
}: {
  pref: Preferencias;
  onCambia: (p: Partial<Preferencias>) => void;
  aviso: 'trucos' | 'fuera' | null;
}) {
  const [edita, setEdita] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  // (Se abre desde la fila, más arriba: que se vea.)
  useEffect(() => form.current?.scrollIntoView({ block: 'nearest' }), []);
  const [n, setN] = useState<Nombre>(() => pref.nombre ?? alAzar());
  if (pref.comarca && !edita)
    return (
      <div class="duelo-codigo">
        {aviso ? (
          <p class="duelo-mal">{t(`tablon.comarca.${aviso}`)}</p>
        ) : (
          <p>{t('tablon.comarca.sales', { nombre: nombrePiezas(n) })}</p>
        )}
        <div class="duelo-botones">
          <button class="btn btn-wood" onClick={() => setEdita(true)}>
            {t('tablon.comarca.cambia')}
          </button>
          <button class="btn btn-wood" onClick={() => onCambia({ comarca: false })}>
            {t('tablon.comarca.sal')}
          </button>
        </div>
      </div>
    );
  const pon = (i: number, v: number) => setN(n.map((x, k) => (k === i ? v : x)) as Nombre);
  const listas = [
    tl('tablon.piezas_que'),
    tl('tablon.piezas_como'),
    [t('tablon.comarca.sin_lugar'), ...tl('tablon.piezas_lugar')],
  ];
  return (
    <form
      ref={form}
      class="duelo-codigo tablon-entra"
      onSubmit={(e) => {
        e.preventDefault();
        setEdita(false);
        onCambia({ comarca: true, nombre: n, sale: true });
      }}
    >
      {!pref.comarca && (
        <>
          <h2>{t('tablon.comarca.entra_titulo')}</h2>
          <p class="duelo-lema">{t('tablon.comarca.entra_que')}</p>
        </>
      )}
      <p>
        {t('tablon.comarca.tu_nombre')} <b class="tablon-nombre">{nombrePiezas(n)}</b>
      </p>
      <div class="tablon-piezas">
        {listas.map((xs, i) => (
          <label key={i}>
            <span>{t(`tablon.comarca.pieza_${(i + 1) as 1 | 2 | 3}`)}</span>
            <select value={n[i]} onChange={(e) => pon(i, Number(e.currentTarget.value))}>
              {xs.map((x, k) => (
                <option key={k} value={k}>
                  {x}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div class="duelo-botones">
        <button class="btn btn-wood" type="button" onClick={() => setN(alAzar())}>
          {t('tablon.comarca.al_azar')}
        </button>
        <button class="btn btn-gold" type="submit">
          {t(pref.comarca ? 'tablon.comarca.guarda' : 'tablon.comarca.entra')}
        </button>
      </div>
    </form>
  );
}

/** Qué se guarda: aceptarlo para que te vean los amigos, o borrarlo. */
function Privado({
  sale,
  onSale,
  onBorra,
}: {
  sale: boolean;
  onSale: () => void;
  onBorra: () => void;
}) {
  const [seguro, setSeguro] = useState(false);
  // Antes de aceptar, a la vista; después, plegado.
  if (!sale)
    return (
      <footer class="tablon-privado">
        <p>{t('tablon.privado.no_te_ven')}</p>
        <small>{t('tablon.privado.que')}</small>
        <button class="btn btn-gold" onClick={onSale}>
          {t('tablon.privado.sal')}
        </button>
      </footer>
    );
  return (
    <details class="tablon-privado set-fold">
      <summary>{t('tablon.privado.resumen')}</summary>
      <small>{t('tablon.privado.que')}</small>
      <button
        class="btn btn-wood"
        onBlur={() => setSeguro(false)}
        onClick={() => {
          setSeguro(!seguro);
          if (seguro) onBorra();
        }}
      >
        {t(seguro ? 'tablon.privado.seguro' : 'tablon.privado.borra')}
      </button>
    </details>
  );
}
