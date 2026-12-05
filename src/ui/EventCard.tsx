import type { GameState, PendingEvent } from '../core/model';
import { Speaker, Typed, voiceOf } from './Speaker';
import { heroFrame, lookOf, workerFrame, workerLook } from './view';
import { t, tx } from '../textos';

interface Props {
  game: GameState;
  event: PendingEvent;
  onChoose: (index: number) => void;
}

/**
 * Quién lo cuenta (I1): el héroe que sale en el suceso o, si no sale nadie, quien atiende el
 * salón (el camarero). Sin nadie, sin cara.
 */
function teller(game: GameState, ev: PendingEvent) {
  const h = ev.who.map((id) => game.heroes.find((x) => x.id === id)).find((x) => !!x);
  if (h)
    return { look: lookOf(h), name: h.name, frame: heroFrame(h), voice: voiceOf(h.seed, h.sex) };
  const w = game.workers.find((x) => x.trade === 'salon') ?? game.workers[0];
  if (w)
    return {
      look: workerLook(w),
      name: w.name,
      frame: workerFrame(w),
      voice: voiceOf(w.seed, w.sex),
    };
  return null;
}

/** Un suceso en la taberna: hay que decidir. */
export function EventCard({ game, event, onChoose }: Props) {
  const who = teller(game, event);
  return (
    <div class="card-backdrop">
      <article
        class="herocard eventcard"
        role="dialog"
        aria-label={t('barra.eventcard.suceso_en_la_taberna')}
      >
        <div class="qs-scroll">
          <span class="eyebrow">{t('barra.eventcard.mientras_tanto_en_la')}</span>
          <div class={who ? 'says' : ''}>
            {who && (
              <Speaker look={who.look} name={who.name.split(' ')[0]!} frame={who.frame} scale={2} />
            )}
            <Typed class="event-text" text={tx(event.text)} voice={who?.voice} />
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
