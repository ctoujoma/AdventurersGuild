import type { GameState, PendingEvent } from '../core/model';
import { generateLook, type HeadgearId, type HeroLook, type OutfitId } from '../art/heroes/look';
import { Speaker, Typed, voiceOf } from './Speaker';
import { heroFrame, lookOf, workerFrame, workerLook } from './view';
import { t, tx } from '../textos';

interface Props {
  game: GameState;
  event: PendingEvent;
  onChoose: (index: number) => void;
}

interface Face {
  look: HeroLook;
  name: string;
  frame?: string;
  voice: number;
}

/** Quien viene de fuera en cada suceso: su traje (y su sombrero, si lo lleva fijo). */
const VISITOR: Record<string, { outfit: OutfitId; hat?: HeadgearId }> = {
  buhonero: { outfit: 'mercader', hat: 'paja' },
  noble: { outfit: 'noble' },
  bardo: { outfit: 'forastero', hat: 'pluma' },
  apuesta: { outfit: 'forastero', hat: 'capucha' },
  lobos: { outfit: 'campesino' },
};

/** El visitante del suceso (el buhonero, el noble, el bardo…), con una cara nueva cada día. */
function visitor(game: GameState, id: string): Face | null {
  const v = VISITOR[id];
  if (!v) return null;
  const seed = `visita-${id}-${game.day}`;
  const base = generateLook(seed, v.outfit, 'm');
  return {
    look: v.hat ? { ...base, headgear: v.hat } : base,
    name: t(`barra.eventcard.visita.${id}`),
    voice: voiceOf(seed, 'm'),
  };
}

const heroFace = (game: GameState, id: string | undefined): Face | null => {
  const h = game.heroes.find((x) => x.id === id);
  return h
    ? {
        look: lookOf(h),
        name: h.name.split(' ')[0]!,
        frame: heroFrame(h),
        voice: voiceOf(h.seed, h.sex),
      }
    : null;
};

/** Quien atiende el salón (el camarero) o, si no hay, el primero de la casa. */
function host(game: GameState): Face | null {
  const w = game.workers.find((x) => x.trade === 'salon') ?? game.workers[0];
  return w
    ? {
        look: workerLook(w),
        name: w.name.split(' ')[0]!,
        frame: workerFrame(w),
        voice: voiceOf(w.seed, w.sex),
      }
    : null;
}

/**
 * Las dos caras del suceso, una a cada lado del texto: los dos que se pelean; o quien viene (el
 * buhonero, el noble, el bardo, el forastero, los aldeanos) y quien le atiende (el héroe que
 * saldría a ayudar o el camarero). Habla el de la izquierda, que se voltea para mirar al otro (los
 * retratos miran de serie a la izquierda). Sin una de las dos, una sola cara.
 */
export function faces(game: GameState, ev: PendingEvent): Face[] {
  const heroes = ev.who.map((id) => heroFace(game, id)).filter((f) => !!f);
  if (heroes.length >= 2) return heroes.slice(0, 2);
  const guest = visitor(game, ev.id);
  const other = ev.id === 'lobos' ? (heroes[0] ?? host(game)) : host(game);
  return [guest ?? heroes[0] ?? null, other].filter((f): f is Face => !!f).slice(0, 2);
}

/** Un suceso en la taberna: hay que decidir. */
export function EventCard({ game, event, onChoose }: Props) {
  const [a, b] = faces(game, event);
  return (
    <div class="card-backdrop">
      <article
        class="herocard eventcard"
        role="dialog"
        aria-label={t('barra.eventcard.suceso_en_la_taberna')}
      >
        <div class="qs-scroll">
          <span class="eyebrow">{t('barra.eventcard.mientras_tanto_en_la')}</span>
          <div class="says-box">
            <div class={a ? `says ${b ? 'is-duo' : ''}` : ''}>
              {a && <Speaker look={a.look} name={a.name} frame={a.frame} scale={2} facing={!!b} />}
              <Typed class="event-text" text={tx(event.text)} voice={a?.voice} />
              {b && <Speaker look={b.look} name={b.name} frame={b.frame} scale={2} />}
            </div>
          </div>
          <div class="event-options">
            {event.options.map((o, i) => (
              <button
                key={i}
                class={`btn ${i === 0 ? 'btn-gold' : 'btn-wood'}`}
                onClick={() => onChoose(i)}
              >
                <span>{tx(o.label)}</span>
                <small>{tx(o.hint)}</small>
              </button>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
