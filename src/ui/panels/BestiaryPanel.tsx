import { createPortal } from 'preact/compat';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { bossArtFor, bossStill } from '../../art/bossCalco';
import { bandit, cabecilla, type FoeArt } from '../../art/foes';
import { expFoeArt, expGuardianArt } from '../../art/expFoes';
import { breathe, renderHero } from '../../art/heroes/hero';
import { PixelBuffer } from '../../art/pixel';
import { HEADINGS } from '../../core/expedition';
import type { GameState, Heading, Hero } from '../../core/model';
import { Rng } from '../../core/rng';
import { BOSSES, type BossKind } from '../../data/bosses';
import { HISTORIAS } from '../../data/chains';
import { cuantosExp, guardiansOf } from '../../data/rivales';
import { placeMsg } from '../../data/places';
import { isBeta } from '../../core/motor/beta';
import { fotoBanda, sombraBanda } from '../../world/visor/fotoBanda';
import { MOVES, intentName, type MoveId } from '../../core/movimientos';
import { paraDe } from '../../core/replicas';
import { movesByPhase, tipoDe } from '../../data/enemigos';
import { FAMILY_HEX, intentIcon } from '../../art/intenciones';
import { BufferImage } from '../BufferImage';
import { acechaDe, aRas, escalaLista, fichasDe, genteDe, presaDe, tiposDe } from '../bestiario';
import { TipoIcon, tipoNombre } from '../armaVista';
import { Icon } from '../icons';
import { PixIcon } from '../PixIcon';
import { lookOf, marksOf } from '../view';
import { msg, t, tl, tx, type Txt } from '../../textos';

/** Una entrada del bestiario: su clave (`core/bestiary.ts`), el nombre, la pista y el dibujo. */
interface Entry {
  key: string;
  name: Txt;
  hint: Txt;
  /** Un guardián: va aparte de los corrientes, con su marco. */
  guardian?: true;
  art: () => PixelBuffer;
  /** En guardia, respirando (para la ficha). */
  idle: () => readonly PixelBuffer[];
  /** Una banda (Beta): la foto de los seis, y su sombra si aún no se conoce. */
  foto?: { vista: () => readonly PixelBuffer[]; sombra: () => PixelBuffer };
}

type Section = { id: string; entries: Entry[] };

/** El primer fotograma en guardia (los calcados respiran: el primero de su bucle). */
const still = (a: FoeArt) => a.seq?.idle?.[0] ?? a.poses.idle;

/** En guardia, su bucle; sin él (las bandas, con cuerpo de héroe), respira como los héroes. */
const breath = (a: FoeArt) => a.seq?.idle ?? [a.poses.idle, breathe(a.poses.idle)];

/** La banda: con Beta, su cabecilla; sin ella, un bandido cualquiera, como siempre. */
const bandaArt = (i: number) => (isBeta() ? cabecilla(i) : bandit(new Rng(`bestiario-banda-${i}`)));

/** Todo lo que se puede vencer, por secciones (los jefes, cada rumbo y las bandas). */
function sections(): Section[] {
  const bosses = (Object.keys(BOSSES) as BossKind[]).map((k): Entry => {
    const chain = HISTORIAS.find((c) => c.steps.some((st) => st.boss === k));
    const step = chain?.steps.find((st) => st.boss === k);
    return {
      key: `jefe:${k}`,
      name: BOSSES[k].name,
      hint: msg('bestiario.pista.jefe', {
        historia: chain?.name ?? '',
        lugar: step ? placeMsg(step.place) : '',
      }),
      art: () => bossStill(k),
      idle: () => bossArtFor(k).seq?.ready ?? [bossStill(k)],
    };
  });
  const rumbo = (h: Heading) => msg(`expediciones.rumbos.${h}.nombre`);
  const byHeading = HEADINGS.map((h): Section => {
    const foes = Array.from({ length: cuantosExp(h) }, (_, i): Entry => ({
      key: `exp:${h}:${i}`,
      name: msg(`expediciones.enemigos.${h}.${i}`),
      hint: msg('bestiario.pista.exp', { rumbo: rumbo(h) }),
      art: () => still(expFoeArt(h, i).art),
      idle: () => breath(expFoeArt(h, i).art),
    }));
    // Sus tres guardianes, en el orden en que salen (la clave, por criatura).
    const guardians = guardiansOf(h).map((g, i): Entry => ({
      key: `guardian:${g.key}`,
      name: msg(`expediciones.guardianes.${g.key}`),
      hint: msg('bestiario.pista.guardian', { rumbo: rumbo(h) }),
      guardian: true,
      art: () => still(expGuardianArt(h, i)),
      idle: () => breath(expGuardianArt(h, i)),
    }));
    return { id: h, entries: [...foes, ...guardians] };
  });
  const bands: Entry[] = tl<readonly unknown[]>('asaltos.bandas').map((_, i) => ({
    key: `banda:${i}`,
    name: msg(`asaltos.bandas.${i}.nombre`),
    hint: msg('bestiario.pista.banda'),
    art: () => still(bandaArt(i)),
    idle: () => breath(bandaArt(i)),
    ...(isBeta() ? { foto: { vista: () => fotoBanda(i), sombra: () => sombraBanda(i) } } : {}),
  }));
  return [{ id: 'jefes', entries: bosses }, ...byHeading, { id: 'bandas', entries: bands }];
}

/** Lo que sabe hacer (las intenciones de todas sus fases, sin repetir), con su nombre propio. */
function movesOfEntry(key: string): { foe: string; move: MoveId; name?: string }[] {
  const out: { foe: string; move: MoveId; name?: string }[] = [];
  for (const foe of [...fichasDe(key), ...acechaDe(key)])
    for (const phase of movesByPhase(foe))
      for (const m of phase)
        if (
          MOVES[m.id].family !== 'golpe' &&
          !out.some((x) => x.move === m.id && x.name === m.name)
        )
          out.push({ foe, move: m.id, ...(m.name ? { name: m.name } : {}) });
  return out;
}

/** Lo apuntado de uno conocido. */
type Visto = NonNullable<GameState['bestiary']>[string];

/** Cada dibujo, una vez (son caros de hacer), recortado a lo que se ve. */
const drawn = new Map<string, PixelBuffer>();
const artOf = (e: Entry) => {
  let b = drawn.get(e.key);
  if (!b) drawn.set(e.key, (b = aRas([e.art()])[0]!));
  return b;
};

/** Primera letra en mayúscula (los nombres van en minúscula para ir dentro de una frase). */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * El bestiario (usuario, 27 de noviembre), como un cuaderno de cazador: cada enemigo vencido con su
 * dibujo y las veces; lo que aún no, en sombra con una pista. Todos a la misma escala, y los
 * guardianes de cada rumbo aparte, con su marco. Al tocar uno, su ficha en una ventana flotante.
 */
export function BestiaryPanel({
  game,
  calm,
  pick,
  onPick,
}: {
  game: GameState;
  calm: boolean;
  /** La ficha abierta (al entrar, la de la banda del chivatazo). La lleva `App`: Escape y «atrás». */
  pick?: string;
  onPick: (key?: string) => void;
}) {
  const beta = isBeta();
  // Los conocidos: los vencidos y, con Beta, los que han ganado al gremio.
  const seen: Record<string, Visto> = Object.fromEntries(
    Object.entries(game.bestiary ?? {}).filter(([, x]) => x.n > 0 || (beta && !!x.lost)),
  );
  // El Archivero es de la historia del cronista: sin Beta no se enseña (salvo si ya se ha vencido).
  const all = sections().map((x) => ({
    ...x,
    entries: x.entries.filter((e) => e.key !== 'jefe:archivero' || isBeta() || seen[e.key]),
  }));
  const total = all.reduce((a, s) => a + s.entries.length, 0);
  const got = all.reduce((a, s) => a + s.entries.filter((e) => seen[e.key]?.n).length, 0);
  const chosen = all.flatMap((s) => s.entries).find((e) => e.key === pick);
  const scale = escalaLista(window.devicePixelRatio || 1);
  const cell = (e: Entry) => {
    const s = seen[e.key];
    const on = pick === e.key;
    return (
      <button
        key={e.key}
        class={`bestiary-cell ${e.guardian ? 'is-guardian' : ''} ${s ? '' : 'is-unknown'} ${on ? 'is-on' : ''}`}
        aria-label={s ? cap(tx(e.name)) : t('bestiario.desconocido')}
        aria-pressed={on}
        onClick={() => onPick(on ? undefined : e.key)}
      >
        <span class="bestiary-art">
          <BufferImage buf={artOf(e)} scale={scale} />
        </span>
        <span class="bestiary-name">{s ? cap(tx(e.name)) : t('bestiario.desconocido')}</span>
        {beta && s && (
          <span class="bestiary-tipos">
            {tiposDe(e.key).map((x) => (
              <TipoIcon key={x.tipo} tipo={x.tipo} size={12} />
            ))}
          </span>
        )}
        {s && s.n > 0 && <span class="bestiary-count">{t('bestiario.veces', { n: s.n })}</span>}
        {s && !s.n && <span class="bestiary-count is-lost">{t('bestiario.sin_vencer')}</span>}
      </button>
    );
  };
  return (
    <div class="bestiary">
      <p class="row-sub">{t('bestiario.intro', { n: got, total })}</p>
      {all.map((sec) => {
        const guardianes = sec.entries.filter((e) => e.guardian);
        return (
          <section key={sec.id}>
            <h3 class="sec-title">{t(`bestiario.seccion.${sec.id}`)}</h3>
            <div class="bestiary-grid">{sec.entries.filter((e) => !e.guardian).map(cell)}</div>
            {guardianes.length > 0 && (
              <>
                <h4 class="bestiary-guardianes">{t('bestiario.guardianes')}</h4>
                <div class="bestiary-grid is-guardianes">{guardianes.map(cell)}</div>
              </>
            )}
          </section>
        );
      })}
      {chosen &&
        // Fuera del panel: dentro, su animación descoloca lo que va en posición fija.
        createPortal(
          <Ficha
            key={chosen.key}
            entry={chosen}
            seen={seen[chosen.key]}
            beta={beta}
            calm={calm}
            heroe={game.heroes[0]}
            onClose={() => onPick(undefined)}
          />,
          document.body,
        )}
    </div>
  );
}

/** El fotograma de ahora de uno en guardia (con solo dos, más pausado); en calma, el primero. */
function useBreath(frames: readonly PixelBuffer[], on: boolean): PixelBuffer {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!on || frames.length < 2) return;
    const id = setInterval(() => setI((n) => n + 1), frames.length > 2 ? 200 : 500);
    return () => clearInterval(id);
  }, [on, frames]);
  return frames[on ? i % frames.length : 0]!;
}

/** Un héroe del gremio mirando al enemigo (del revés: los dibujos miran a la derecha). */
const deFrente = (h: Hero): PixelBuffer => {
  const b = renderHero(lookOf(h), marksOf(h));
  const o = new PixelBuffer(b.w, b.h);
  o.blit(b, 0, 0, true);
  return aRas([o])[0]!;
};

/**
 * La ficha de uno, en su ventana: en el móvil, encima del panel; en PC, en medio de la escena, con
 * la lista al lado para ir de uno a otro. Con su dibujo junto a un héroe de casa, a la misma escala
 * los dos (cuánto de grande es), cuántas veces se le ha vencido o, si aún no, la pista.
 */
function Ficha({
  entry,
  seen,
  beta,
  calm,
  heroe,
  onClose,
}: {
  entry: Entry;
  seen?: Visto;
  /** Con Beta: su tipo, a quién ataca y lo que sabe hacer (en sombra hasta conocerle). */
  beta: boolean;
  /** «Menos movimiento»: quieto. */
  calm: boolean;
  /** Con quién se compara. */
  heroe?: Hero;
  onClose: () => void;
}) {
  const foto = entry.foto;
  const frames = useMemo(
    () =>
      foto ? (seen ? foto.vista() : [foto.sombra()]) : aRas(seen ? entry.idle() : [entry.art()]),
    [entry.key, !!seen],
  );
  const now = useBreath(frames, !!seen && !calm);
  const junto = useMemo(() => (foto || !heroe ? null : deFrente(heroe)), [entry.key, heroe?.id]);
  // Enteros: ×3, y ×2 en las pantallas pequeñas (el más grande, con el héroe, no cabría).
  const scale = foto || window.innerWidth < 380 || window.innerHeight < 600 ? 2 : 3;
  const presa = presaDe(entry.key);
  const gente = genteDe(entry.key);
  const para = fichasDe(entry.key).flatMap(paraDe);
  const moves = beta ? movesOfEntry(entry.key) : [];
  const nombre = seen ? cap(tx(entry.name)) : t('bestiario.desconocido');
  return (
    <div class="bestiary-velo" onClick={onClose}>
      <article
        class={`equip-pop bestiary-ficha ${entry.guardian ? 'is-guardian' : ''} ${seen ? '' : 'is-unknown'}`}
        role="dialog"
        aria-label={nombre}
        onClick={(e) => e.stopPropagation()}
      >
        <h4>
          <span>{nombre}</span>
          <button class="btn-icon" aria-label={t('barra.panel.cerrar')} onClick={onClose}>
            <Icon name="close" size={12} />
          </button>
        </h4>
        <span class={`bestiary-escena ${foto ? 'is-foto' : ''}`}>
          <BufferImage buf={now} scale={scale} class="bestiary-el" />
          {junto && <BufferImage buf={junto} scale={scale} />}
        </span>
        {!!seen?.n && (
          <span class="row-sub">{t('bestiario.vencido', { n: seen.n, dia: seen.day })}</span>
        )}
        {beta && !!seen?.lost && (
          <span class="row-sub bestiary-lost">{t('bestiario.te_gano', { n: seen.lost })}</span>
        )}
        <span class="row-sub">{tx(entry.hint)}</span>
        {beta &&
          seen &&
          tiposDe(entry.key).map((x) => (
            <span key={x.tipo} class="bestiary-tipo">
              <TipoIcon tipo={x.tipo} size={16} /> {tipoNombre(x.tipo)}
              <small>{t('bestiario.llevar')}</small>
              <TipoIcon tipo={x.gana} size={16} /> <b>{tipoNombre(x.gana)}</b>
            </span>
          ))}
        {beta && seen && gente.length > 0 && (
          <span class="bestiary-moves">
            <small>{t('bestiario.viene')}</small>
            {gente.map((g) => (
              <span key={g.foe} class="bestiary-move">
                <TipoIcon tipo={tipoDe(g.foe)!} size={14} />
                {t(`bestiario.gente.${g.foe}`, { n: g.n })}
              </span>
            ))}
          </span>
        )}
        {beta && seen && presa && <span class="row-sub">{t(`bestiario.presa.${presa}`)}</span>}
        {moves.length > 0 && (
          // T3.3: lo que sabe hacer, con el color del botón que lo para; en sombra hasta conocerle.
          <span class="bestiary-moves">
            <small>{t('bestiario.sabe')}</small>
            {moves.map((m) => {
              const ok = !!seen;
              const fam = MOVES[m.move].family;
              return (
                <span
                  key={`${m.move}.${m.name ?? ''}`}
                  class={`bestiary-move ${ok ? '' : 'is-unknown'}`}
                >
                  <PixIcon id={intentIcon(m)} color={ok ? FAMILY_HEX[fam] : '#3a4466'} size={16} />
                  {ok ? intentName(m) : t('bestiario.desconocido')}
                </span>
              );
            })}
          </span>
        )}
        {beta && seen && para.length > 0 && (
          <span class="bestiary-moves">
            <small>{t('bestiario.para')}</small>
            {para.map((c) => (
              <span key={c} class="bestiary-move">
                <i class="bestiary-color" style={{ background: FAMILY_HEX[c] }} />
                {t(`bestiario.color.${c}`)}
              </span>
            ))}
          </span>
        )}
      </article>
    </div>
  );
}
