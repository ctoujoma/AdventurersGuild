import { EXP_HOURS } from '../core/balance';
import { matGlow } from '../core/expedition';
import { matsMsg } from '../core/materials';
import type { Material } from '../core/materials';
import type { BossFight, ExpLine, ExpWeather, Heading } from '../core/model';
import { t, tx, type Msg, type Txt } from '../textos';
import { choiceOf } from './expChoice';
import { ExpLogLine } from './ExpLogLine';
import { glowClass } from './glow';
import { Icon } from './icons';
import { MatIcon } from './mats';
import { PotionIcon } from './PotionIcon';

/** Lo menor del día (el camino, la noche tranquila, «nadie dice nada»): plegado. */
const MINOR = new Set<ExpLine['k']>(['camino', 'noche', 'eleccion']);
/** Lo que va plegado en «N cosas más»; lo que salió de una decisión, nunca. */
const minor = (l: ExpLine) => MINOR.has(l.k) && !l.fight && !l.g && !choiceOf(l);

/** La última línea que cuenta algo (lo menor solo si no hay otra): la franja del visor grande. */
export function lastNotable(log: ExpLine[]): { l: ExpLine; i: number } | null {
  for (let i = log.length - 1; i >= 0; i--) {
    const l = log[i];
    if (!minor(l)) return { l, i };
  }
  return log.length ? { l: log[log.length - 1], i: log.length - 1 } : null;
}

const SKY_KEY = 'expediciones.diario.tiempo.';
/** Las líneas de cuando dejan de volver y siguen explorando. */
const KEEP_ON = new Set(['expediciones.diario.sigue', 'expediciones.diario.retoma']);

interface Day {
  n: number;
  /** Las líneas del día con su sitio en el diario (para saber cuáles son nuevas). */
  lines: { l: ExpLine; i: number }[];
  sky: ExpWeather;
  rations?: number;
  back: boolean;
}

const key = (t: Txt) => (typeof t === 'string' ? '' : t.k);

type Chip =
  { k: 'oro' | 'raciones' | 'pociones'; n: number } | { k: 'mat'; m: Material; n: number };

/**
 * Lo encontrado que cabe en una chapa: monedas, materiales sueltos, raciones y pociones (sin
 * brillo: lo raro sigue en su línea). Se suma por clase.
 */
function chips(lines: ExpLine[]): { chips: Chip[]; used: Set<ExpLine> } {
  const used = new Set<ExpLine>();
  const sum = new Map<string, Chip>();
  const add = (c: Chip) => {
    const id = c.k === 'mat' ? `mat-${c.m}` : c.k;
    const was = sum.get(id);
    if (was) was.n += c.n;
    else sum.set(id, { ...c });
  };
  for (const l of lines) {
    if (typeof l.t === 'string' || l.g || l.fight) continue;
    const p = l.t.p ?? {};
    if (l.t.k === 'expediciones.diario.oro') add({ k: 'oro', n: Number(p.oro) || 0 });
    else if (l.t.k === 'expediciones.diario.raciones') add({ k: 'raciones', n: Number(p.n) || 0 });
    else if (l.t.k === 'expediciones.diario.pocion_hallada') add({ k: 'pociones', n: 1 });
    else if (l.t.k === 'expediciones.diario.hallazgo') {
      const xs = (p.que as Msg | undefined)?.p?.xs as Msg[] | undefined;
      const one = xs?.length === 1 ? xs[0].p : undefined;
      const m = (one?.material as Msg | undefined)?.k.split('.')[1] as Material | undefined;
      if (!one || !m) continue;
      add({ k: 'mat', m, n: Number(one.n) || 0 });
    } else continue;
    used.add(l);
  }
  return { chips: [...sum.values()], used };
}

/** Una chapa: el icono y «+N»; el nombre entero, para el lector y al pasar por encima. */
function FindChip({ c }: { c: Chip }) {
  const label =
    c.k === 'mat'
      ? tx(matsMsg({ [c.m]: c.n }))
      : t(`expediciones.diariodias.${c.k === 'oro' ? 'monedas' : c.k}`, { n: c.n });
  return (
    <span
      class={`fact ${c.k === 'mat' ? glowClass(matGlow(c.m)) : ''}`}
      role="img"
      aria-label={label}
      title={label}
    >
      {c.k === 'oro' && <Icon name="coin" size={12} />}
      {c.k === 'raciones' && <Icon name="pan" size={12} />}
      {c.k === 'pociones' && <PotionIcon />}
      {c.k === 'mat' && <MatIcon m={c.m} size={12} />}+{c.n}
    </span>
  );
}

/** Parte el diario por días: el tiempo que hizo, las raciones al acampar y si iban de vuelta. */
export function diaryDays(log: ExpLine[], heading?: Heading): Day[] {
  const days: Day[] = [];
  let sky: ExpWeather = 'claro';
  let back = false;
  log.forEach((l, i) => {
    const n = Math.floor(l.h / EXP_HOURS) + 1;
    let d = days.find((x) => x.n === n);
    if (!d) days.push((d = { n, lines: [], sky, back }));
    const k = key(l.t);
    if (k.startsWith(SKY_KEY)) d.sky = sky = k.slice(SKY_KEY.length) as ExpWeather;
    if (l.k === 'vuelta') d.back = back = true;
    // Media vuelta: ya no van a casa.
    if (KEEP_ON.has(k)) d.back = back = false;
    if (heading && k === `expediciones.diario.noche.${heading}` && typeof l.t !== 'string')
      d.rations = Number(l.t.p?.raciones);
    d.lines.push({ l, i });
  });
  return days.sort((a, b) => a.n - b.n);
}

interface Props {
  log: ExpLine[];
  heading?: Heading;
  onWatch?: (f: BossFight) => void;
  /** En el visor, cómo van ahora (el día de hoy lleva el tiempo y las raciones de ahora). */
  now?: { sky: ExpWeather; rations: number };
  /** Desde qué línea es nuevo (lo que ha pasado con el visor abierto). */
  freshFrom?: number;
}

/**
 * El diario por días (I2): una cabecera por día (tiempo, raciones, «nuevo»), lo importante en su
 * línea (las peleas, en tarjeta con «Ver»), lo encontrado en chapas y lo menor plegado. Lo último,
 * arriba.
 */
export function ExpDiary({ log, heading, onWatch, now, freshFrom = Infinity }: Props) {
  const days = diaryDays(log, heading);
  return (
    <div class="diary">
      {[...days].reverse().map((d, di) => {
        const today = di === 0 && !!now;
        const sky = today ? now.sky : d.sky;
        const rations = today ? now.rations : d.rations;
        const fresh = d.lines.some((x) => x.i >= freshFrom);
        const plain = d.lines.map((x) => x.l);
        const found = chips(plain);
        const main = d.lines.filter((x) => !found.used.has(x.l) && !minor(x.l));
        const folded = d.lines.filter((x) => !found.used.has(x.l) && minor(x.l));
        return (
          <section key={d.n} class={`diary-day ${fresh ? 'is-new' : ''}`}>
            <h5 class="diary-head">
              <b>
                {t('expediciones.expeditionview.dia', { dia: d.n, vuelta: d.back ? 'si' : 'no' })}
              </b>
              <span>{t(`expediciones.diariodias.tiempo.${sky}`)}</span>
              {rations !== undefined && !Number.isNaN(rations) && (
                <span>{t('expediciones.expeditionview.raciones', { n: rations })}</span>
              )}
              {fresh && <span class="diary-new">{t('expediciones.diariodias.nuevo')}</span>}
            </h5>
            {main.length > 0 && (
              <ol class="trip-log exp-log">
                {[...main].reverse().map(({ l, i }) => (
                  <ExpLogLine key={i} l={l} onWatch={onWatch} bare fresh={i >= freshFrom} />
                ))}
              </ol>
            )}
            {found.chips.length > 0 && (
              <div class="chips diary-finds">
                {found.chips.map((c, ci) => (
                  <FindChip key={ci} c={c} />
                ))}
              </div>
            )}
            {folded.length > 0 && (
              <details class="diary-more">
                <summary>{t('expediciones.diariodias.mas_cosas', { n: folded.length })}</summary>
                <ol class="trip-log exp-log">
                  {[...folded].reverse().map(({ l, i }) => (
                    <ExpLogLine key={i} l={l} bare fresh={i >= freshFrom} />
                  ))}
                </ol>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
