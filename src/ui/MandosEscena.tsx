/**
 * Los mandos de la pelea, en la escena (usuario, 27 dic: que los ojos estén en la pelea y no en los
 * botones de abajo): el aviso de cada enemigo con su anillo, la vida de los nuestros sobre la
 * cabeza, sus botones en fila bajo los pies (a casi un héroe de distancia) y la ficha del que se mantiene pulsado. Qué se enseña llega por
 * estado (unas diez veces por segundo); dónde, en cada cuadro y sin repintar (`pon`).
 */
import { useEffect, useRef } from 'preact/hooks';
import { FAMILY_HEX, intentIcon, type IconId } from '../art/intenciones';
import { alive, type FightUnit, type HeroChoices } from '../core/fight';
import { intentLook, intentName } from '../core/movimientos';
import { t } from '../textos';
import { BotonHeroe, colorEspecial, type EstadoBoton } from './BotonHeroe';
import { actsOf, whyText, type ActView } from './intenciones';
import { PixIcon } from './PixIcon';

/** Un héroe tal como lo enseñan los mandos. */
export interface MandoHeroe {
  id: string;
  nombre: string;
  hp: number;
  /** Su vida en cifras (en la ficha). */
  vida: string;
  down: boolean;
  acts: ActView[];
  /** El especial que prepara (ya elegido) y lo que le falta (de 1 a 0). */
  lanza?: { act: ActView; queda: number } | undefined;
  /** Su reacción pararía algo de lo que avisan, pero aún recarga. */
  tarde?: ActView | undefined;
}
/** Lo que prepara un enemigo. */
export interface MandoAviso {
  id: string;
  color: string;
  icono: IconId;
  nombre: string;
  /** Lo que le falta (de 1 a 0). */
  queda: number;
  /** Los héroes que pueden pararlo ahora. */
  paran: string[];
}
/** Un enemigo en pie, con su vida (0–1). */
export interface MandoEnemigo {
  id: string;
  nombre: string;
  hp: number;
  jefe: boolean;
}
export interface Mandos {
  heroes: MandoHeroe[];
  enemigos: MandoEnemigo[];
  avisos: MandoAviso[];
}
/** Dónde está uno en la pantalla (px del escenario). */
export interface Sitio {
  x: number;
  top: number;
  feet: number;
}
export interface Sitios {
  w: number;
  h: number;
  /** Uno por héroe y por enemigo a la vista, por su id. */
  de: (id: string) => Sitio | null;
}
/** Coloca los mandos (en cada cuadro). */
export type PonMandos = (s: Sitios, dt: number) => void;

/** Lo que hace tocar a un héroe: parar lo que avisan o, si no, su especial listo (o ponerlo en cola). */
export const mandoDe = (h: Pick<MandoHeroe, 'acts' | 'lanza'>): ActView | undefined =>
  h.acts.find((a) => a.now) ??
  h.lanza?.act ??
  h.acts.find((a) => a.kind !== 'respuesta' && a.ready) ??
  h.acts
    .filter((a) => a.kind !== 'respuesta')
    .sort(
      (a, b) =>
        Number(!!b.queued) - Number(!!a.queued) ||
        // El que solo recarga, antes que el que ahora no sirve (Levantar sin nadie caído).
        Number(b.why === 'recarga') - Number(a.why === 'recarga') ||
        b.charge - a.charge,
    )[0];

/** Los nuestros para los mandos. `prepara` recuerda cuánto dura lo que prepara cada uno. */
export function mandosHeroe(
  u: FightUnit & { name: string },
  ch: HeroChoices | undefined,
  foes: readonly FightUnit[],
  prepara: Map<string, number>,
): MandoHeroe {
  const vivo = alive(u);
  const acts = ch && vivo ? actsOf(u, ch, foes) : [];
  let lanza: MandoHeroe['lanza'];
  const act = u.aviso && acts.find((a) => a.kind === (u.aviso!.r === 2 ? 'ataque2' : 'ataque'));
  if (u.aviso && act) {
    const todo = Math.max(prepara.get(u.id) ?? 0, u.aviso.left);
    prepara.set(u.id, todo);
    lanza = { act, queda: todo > 0 ? u.aviso.left / todo : 0 };
  } else prepara.delete(u.id);
  return {
    id: u.id,
    nombre: u.name.split(' ')[0]!,
    hp: Math.max(0, u.hp) / u.max,
    vida: t('paneles.pelea.cifra', { n: Math.max(0, Math.ceil(u.hp)), max: Math.round(u.max) }),
    down: !vivo,
    acts,
    lanza,
    tarde: ch?.respuesta?.para.length
      ? acts.find((a) => a.kind === 'respuesta' && !a.ready && a.why === 'recarga')
      : undefined,
  };
}

/** Los enemigos en pie, para su barra de vida. */
export const enemigosDe = (
  foes: readonly FightUnit[],
  ficha: (u: FightUnit) => { name: string; big?: boolean },
): MandoEnemigo[] =>
  foes.filter(alive).map((u) => ({
    id: u.id,
    nombre: ficha(u).name,
    hp: Math.max(0, u.hp) / u.max,
    jefe: !!ficha(u).big,
  }));

/** Los avisos de los enemigos (jefes, manadas…). */
export const avisosDe = (foes: readonly FightUnit[], heroes: readonly MandoHeroe[]): MandoAviso[] =>
  foes.flatMap((f) => {
    const it = f.intent;
    if (!it || !alive(f)) return [];
    return [
      {
        id: f.id,
        color: FAMILY_HEX[intentLook(it).family],
        icono: intentIcon(it),
        nombre: intentName(it),
        queda: Math.max(0, Math.min(1, it.left / it.warn)),
        paran: heroes.filter((h) => h.acts.some((a) => a.now && a.to === f.id)).map((h) => h.id),
      },
    ];
  });

interface Props extends Mandos {
  label: string;
  /** El jugador da órdenes (si no, solo se mira). */
  playing: boolean;
  /** Recibe la función que los coloca. */
  pon: { current: PonMandos | null };
  /** Empezar a pulsar un botón: tocar, mantener (la ficha) o arrastrar (su blanco). */
  onPress: (id: string, e: PointerEvent) => void;
  /** Tocar a un héroe (con el teclado, o su aviso). */
  onToca: (id: string) => void;
  /** El de la ficha abierta. */
  ficha: string | null;
  /** Lo último que se mandó, para el destello a sus pies. */
  eco?: { n: number; id: string; color: string } | null;
  /** Q, W, E y R: un héroe cada una, por su sitio en la fila. */
  teclas?: boolean;
}

/** El aviso de un enemigo, con su anillo: tocarlo lo para. */
export function AvisoMando({
  a,
  playing,
  onToca,
}: {
  a: MandoAviso;
  playing: boolean;
  onToca: (id: string) => void;
}) {
  return (
    <button
      class={`me-aviso ${a.paran.length ? 'is-para' : ''}`}
      style={{ '--c': a.color, '--q': a.queda }}
      disabled={!playing || !a.paran.length}
      aria-label={t('peleas.mandos.parar', { nombre: a.nombre })}
      onClick={() => onToca(a.paran[0]!)}
    >
      <i />
      <PixIcon id={a.icono} color={a.color} size={24} />
      <span>{a.nombre}</span>
    </button>
  );
}

/** El botón de un héroe con lo que hace ahora. */
export function BotonMando({
  h,
  playing,
  onPress,
  onToca,
}: { h: MandoHeroe } & Pick<Props, 'playing' | 'onPress' | 'onToca'>) {
  const a = mandoDe(h);
  const estado: EstadoBoton = a?.now
    ? 'is-para'
    : h.lanza
      ? 'is-lanza'
      : a?.ready
        ? 'is-listo'
        : 'is-gris';
  // Agarrado, aturdido…: el porqué, debajo.
  const no = a && !a.ready && !h.lanza && a.why && a.why !== 'recarga' ? a.why : undefined;
  return (
    <button
      class={`me-boton ${estado} ${a ? '' : 'is-caido'}`}
      data-heroe={h.id}
      disabled={!a || !playing}
      aria-label={a ? `${h.nombre}: ${a.name}` : h.nombre}
      onPointerDown={(e) => onPress(h.id, e)}
      onClick={(e) => {
        // Con el dedo o el ratón decide `onPress`; esto, para el teclado.
        if (e.detail === 0) onToca(h.id);
      }}
    >
      {a && (
        <BotonHeroe
          estado={estado}
          icon={a.icon}
          color={a.now ? (a.color ?? colorEspecial(a.id)) : colorEspecial(a.id)}
          carga={h.lanza?.queda ?? a.charge}
          dos={h.acts.filter((x) => x.kind !== 'respuesta' && x.ready).length > 1}
          cola={h.acts.some((x) => x.queued)}
          critico={!!a.counter}
          tarde={h.tarde && { icon: h.tarde.icon, color: h.tarde.color!, carga: h.tarde.charge }}
        />
      )}
      {no && <span class="me-no">{whyText(no)}</span>}
    </button>
  );
}

/** La ficha del que se mantiene pulsado: su vida y sus habilidades. */
export function FichaMando({ f }: { f: MandoHeroe }) {
  return (
    <section class="me-ficha" aria-label={f.nombre}>
      <h2>
        {f.nombre} <small>{f.vida}</small>
      </h2>
      {f.acts.map((a) => (
        <p key={a.kind}>
          <PixIcon
            id={a.icon}
            color={a.kind === 'respuesta' ? a.color! : colorEspecial(a.id)}
            size={22}
          />
          <span>
            <b>{a.name}</b>
            {' · '}
            {a.ready
              ? t('peleas.mandos.lista')
              : a.secs !== undefined
                ? t('peleas.intencion.recarga', { s: a.secs })
                : a.why
                  ? whyText(a.why)
                  : ''}
            <small>{a.text}</small>
          </span>
        </p>
      ))}
    </section>
  );
}

/** La fila: entre dos botones, y lo que se deja al borde (móvil y ancho). */
const ANCHO = 700;
const filaDe = (w: number, n: number) =>
  w < ANCHO
    ? { paso: Math.min(54, (w - 56) / Math.max(1, n - 1)), borde: 28 }
    : { paso: 76, borde: 36 };
/** Lo que baja la fila de los pies, en héroes. */
const BAJA = 0.9;
/** Lo que se tiene que alejar el grupo (px) para que la fila lo siga: no baila con cada paso. */
const QUIETA = 22;
/** Lo más arriba que llegan los avisos (px del escenario). */
const TECHO = 50;

export function MandosEscena({
  heroes,
  enemigos,
  avisos,
  label,
  playing,
  pon,
  onPress,
  onToca,
  ficha,
  eco,
  teclas,
}: Props) {
  /** Las piezas que se mueven, por su clave. */
  const piezas = useRef(new Map<string, HTMLElement | SVGLineElement>());
  const orden = useRef<string[]>([]);
  const fila = useRef<{ x: number; y: number } | null>(null);
  const ahora = useRef({ heroes, enemigos, avisos });
  ahora.current = { heroes, enemigos, avisos };
  const ref = (k: string) => (el: HTMLElement | SVGLineElement | null) => {
    if (el) piezas.current.set(k, el);
    else piezas.current.delete(k);
  };

  pon.current = (s, dt) => {
    const { heroes, enemigos, avisos } = ahora.current;
    const en = new Map(heroes.map((h) => [h.id, h.down ? null : s.de(h.id)]));
    const mueve = (k: string, x: number, y: number, ve = true) => {
      const el = piezas.current.get(k);
      if (!el) return;
      el.style.visibility = ve ? 'visible' : 'hidden';
      if (ve) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    };
    const linea = (k: string, p: Sitio | null, x1: number, y1: number, x2: number, y2: number) => {
      const el = piezas.current.get(k);
      if (!el) return;
      el.style.visibility = p ? 'visible' : 'hidden';
      for (const [a, v] of [
        ['x1', x1],
        ['y1', y1],
        ['x2', x2],
        ['y2', y2],
      ] as const)
        el.setAttribute(a, v.toFixed(1));
    };
    // El sitio de cada uno en la fila no cambia en toda la pelea.
    if (orden.current.length !== heroes.length) {
      const x = (id: string) => en.get(id)?.x ?? 0;
      orden.current = heroes.map((h) => h.id).sort((a, b) => x(a) - x(b));
      if (heroes.some((h) => !h.down && !en.get(h.id))) orden.current.length = 0;
    }
    const vivos = [...en.values()].filter((p) => !!p);
    const { paso, borde } = filaDe(s.w, heroes.length);
    if (vivos.length) {
      const largo = paso * (heroes.length - 1);
      const media = vivos.reduce((a, p) => a + p.x, 0) / vivos.length;
      const meta = {
        x: Math.max(borde, Math.min(s.w - borde - largo, media - largo / 2)),
        y: Math.min(
          s.h - borde * 1.6,
          Math.max(...vivos.map((p) => p.feet)) +
            BAJA * Math.max(...vivos.map((p) => p.feet - p.top)),
        ),
      };
      const d = (fila.current ??= meta);
      for (const e of ['x', 'y'] as const)
        if (Math.abs(meta[e] - d[e]) > QUIETA) d[e] += (meta[e] - d[e]) * Math.min(1, dt * 2.5);
    }
    const d = fila.current;
    const sitio = new Map(orden.current.map((id, i) => [id, (d?.x ?? 0) + paso * i]));
    for (const h of heroes) {
      const p = en.get(h.id) ?? null;
      const x = sitio.get(h.id);
      mueve(`b-${h.id}`, x ?? 0, d?.y ?? 0, x !== undefined && !!d);
      mueve(`v-${h.id}`, p?.x ?? 0, p?.top ?? 0, !!p);
      mueve(`p-${h.id}`, p?.x ?? 0, p?.feet ?? 0, !!p);
      linea(
        `t-${h.id}`,
        x === undefined || !d ? null : p,
        x ?? 0,
        (d?.y ?? 0) - 22,
        p?.x ?? 0,
        (p?.feet ?? 0) + 4,
      );
    }
    for (const f of enemigos) {
      const p = s.de(f.id);
      mueve(`v-${f.id}`, p?.x ?? 0, p?.top ?? 0, !!p);
    }
    // Los avisos, por encima de la vida de cada enemigo (los grandes, a un lado: encima suben las cifras del daño);
    // sin taparse entre ellos.
    const puestos: { x: number; y: number }[] = [];
    for (const a of avisos) {
      const p = s.de(a.id);
      let x = p?.x ?? 0;
      if (p && p.feet - p.top > 90) x += 58;
      x = Math.max(50, Math.min(s.w - 50, x));
      const y = Math.max(TECHO, (p?.top ?? 0) - (s.w < ANCHO ? 66 : 78));
      while (puestos.some((q) => Math.hypot(q.x - x, q.y - y) < 92) && x > 110) x -= 30;
      puestos.push({ x, y });
      mueve(`a-${a.id}`, x, y, !!p);
      for (const id of a.paran)
        linea(`h-${a.id}-${id}`, d ? p : null, sitio.get(id) ?? 0, d?.y ?? 0, x, y);
    }
  };

  const tecla = useRef(onToca);
  tecla.current = onToca;
  useEffect(() => {
    if (!teclas || !playing) return;
    const baja = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const i = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(e.code);
      const id = orden.current[i];
      if (id) tecla.current(id);
    };
    addEventListener('keydown', baja);
    return () => removeEventListener('keydown', baja);
  }, [teclas, playing]);

  const f = ficha ? heroes.find((h) => h.id === ficha) : undefined;
  return (
    <div class={`me ${playing ? '' : 'is-mirar'}`} role="group" aria-label={label}>
      <svg class="me-hilos" aria-hidden="true">
        {avisos.flatMap((a) =>
          a.paran.map((id) => (
            <line
              key={`${a.id}-${id}`}
              ref={ref(`h-${a.id}-${id}`)}
              class="me-hilo"
              stroke={a.color}
            />
          )),
        )}
        {heroes.map((h) => {
          const a = mandoDe(h);
          const vivo = a && (a.now || a.ready || h.lanza);
          return (
            <line
              key={h.id}
              ref={ref(`t-${h.id}`)}
              class={`me-tallo ${vivo ? '' : 'is-off'}`}
              stroke={vivo ? (a.now ? a.color : colorEspecial(a.id)) : undefined}
            />
          );
        })}
      </svg>
      {heroes.map((h) => {
        const para = h.acts.find((a) => a.now);
        return (
          <span key={`p-${h.id}`} ref={ref(`p-${h.id}`)} class="me-sitio">
            {para && <i class="me-aro" style={{ '--c': para.color }} />}
            {eco?.id === h.id && <i key={eco.n} class="me-eco" style={{ '--c': eco.color }} />}
          </span>
        );
      })}
      {[...enemigos, ...heroes].map((u) => (
        <span key={`v-${u.id}`} ref={ref(`v-${u.id}`)} class="me-sitio">
          <span
            class={`me-vida ${'acts' in u ? (u.hp < 0.35 ? 'is-low' : '') : `is-foe ${u.jefe ? 'is-jefe' : ''}`}`}
            role="img"
            aria-label={t('peleas.mandos.vida', { nombre: u.nombre, n: Math.round(u.hp * 100) })}
          >
            <i style={{ width: `${u.hp * 100}%` }} />
          </span>
        </span>
      ))}
      {avisos.map((a) => (
        <span
          key={a.id}
          ref={ref(`a-${a.id}`)}
          class={`me-sitio ${a.paran.length ? 'is-para' : ''}`}
        >
          <AvisoMando a={a} playing={playing} onToca={onToca} />
        </span>
      ))}
      {heroes.map((h) => (
        <span
          key={h.id}
          ref={ref(`b-${h.id}`)}
          class={`me-sitio ${h.acts.some((a) => a.now) ? 'is-para' : ''}`}
        >
          <BotonMando h={h} playing={playing} onPress={onPress} onToca={onToca} />
        </span>
      ))}
      {f && <FichaMando f={f} />}
    </div>
  );
}
