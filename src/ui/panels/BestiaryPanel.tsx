import { useEffect, useState } from 'preact/hooks';
import { bossArtFor, bossStill } from '../../art/bossCalco';
import { bandit, cabecilla, type FoeArt } from '../../art/foes';
import { expFoeArt, expGuardianArt } from '../../art/expFoes';
import { breathe } from '../../art/heroes/hero';
import type { PixelBuffer } from '../../art/pixel';
import { HEADINGS } from '../../core/expedition';
import type { GameState, Heading } from '../../core/model';
import { Rng } from '../../core/rng';
import { BOSSES, type BossKind } from '../../data/bosses';
import { HISTORIAS } from '../../data/chains';
import { expFoes, guardiansOf } from '../../data/rivales';
import { placeMsg } from '../../data/places';
import { isBeta } from '../../core/motor/beta';
import { fotoBanda, sombraBanda } from '../../world/visor/fotoBanda';
import { MOVES, intentName, type MoveId } from '../../core/movimientos';
import { paraDe } from '../../core/replicas';
import { movesByPhase, tipoDe } from '../../data/enemigos';
import { FAMILY_HEX, intentIcon } from '../../art/intenciones';
import { BufferImage } from '../BufferImage';
import { acechaDe, fichasDe, genteDe, presaDe, tiposDe } from '../bestiario';
import { TipoIcon, tipoNombre } from '../armaVista';
import { PixIcon } from '../PixIcon';
import { msg, t, tl, tx, type Txt } from '../../textos';

/** Una entrada del bestiario: su clave (`core/bestiary.ts`), el nombre, la pista y el dibujo. */
interface Entry {
  key: string;
  name: Txt;
  hint: Txt;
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
    const foes = Array.from(
      { length: expFoes(h, false).length + expFoes(h, true).length },
      (_, i): Entry => ({
        key: `exp:${h}:${i}`,
        name: msg(`expediciones.enemigos.${h}.${i}`),
        hint: msg('bestiario.pista.exp', { rumbo: rumbo(h) }),
        art: () => still(expFoeArt(h, i).art),
        idle: () => breath(expFoeArt(h, i).art),
      }),
    );
    // Sus tres guardianes, en el orden en que salen (la clave, por criatura).
    const guardians = guardiansOf(h).map((g, i): Entry => ({
      key: `guardian:${g.key}`,
      name: msg(`expediciones.guardianes.${g.key}`),
      hint: msg('bestiario.pista.guardian', { rumbo: rumbo(h) }),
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

/** Cada dibujo, una vez (son caros de hacer). */
const drawn = new Map<string, PixelBuffer>();
const artOf = (e: Entry) => {
  let b = drawn.get(e.key);
  if (!b) drawn.set(e.key, (b = e.art()));
  return b;
};

/** Escala para que quepa en su hueco (sin pasar de ×2: los pequeños no se emborronan). */
const fit = (b: PixelBuffer, w: number, h: number) => Math.min(2, w / b.w, h / b.h);

/** Primera letra en mayúscula (los nombres van en minúscula para ir dentro de una frase). */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * El bestiario (usuario, 27 de noviembre), como un cuaderno de cazador: cada enemigo vencido con su
 * dibujo y las veces; lo que aún no, en sombra con una pista. Al tocar uno, su ficha arriba.
 */
export function BestiaryPanel({
  game,
  calm,
  abre,
}: {
  game: GameState;
  calm: boolean;
  /** La ficha que se abre al entrar (la banda del chivatazo). */
  abre?: string;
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
  const [pick, setPick] = useState<string | null>(abre ?? null);
  const chosen = all.flatMap((s) => s.entries).find((e) => e.key === pick);
  return (
    <div class="bestiary">
      <p class="row-sub">{t('bestiario.intro', { n: got, total })}</p>
      {chosen && (
        <Card key={chosen.key} entry={chosen} seen={seen[chosen.key]} beta={beta} calm={calm} />
      )}
      {all.map((sec) => (
        <section key={sec.id}>
          <h3 class="sec-title">{t(`bestiario.seccion.${sec.id}`)}</h3>
          <div class="bestiary-grid">
            {sec.entries.map((e) => {
              const s = seen[e.key];
              const b = artOf(e);
              return (
                <button
                  key={e.key}
                  class={`bestiary-cell ${s ? '' : 'is-unknown'} ${pick === e.key ? 'is-on' : ''}`}
                  aria-label={s ? cap(tx(e.name)) : t('bestiario.desconocido')}
                  aria-pressed={pick === e.key}
                  onClick={() => setPick(pick === e.key ? null : e.key)}
                >
                  <span class="bestiary-art">
                    <BufferImage buf={b} scale={fit(b, 64, 52)} />
                  </span>
                  <span class="bestiary-name">
                    {s ? cap(tx(e.name)) : t('bestiario.desconocido')}
                  </span>
                  {beta && s && (
                    <span class="bestiary-tipos">
                      {tiposDe(e.key).map((x) => (
                        <TipoIcon key={x.tipo} tipo={x.tipo} size={12} />
                      ))}
                    </span>
                  )}
                  {s && s.n > 0 && (
                    <span class="bestiary-count">{t('bestiario.veces', { n: s.n })}</span>
                  )}
                  {s && !s.n && (
                    <span class="bestiary-count is-lost">{t('bestiario.sin_vencer')}</span>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** El fotograma de ahora de uno en guardia (con solo dos, más pausado); en sombra o en calma, ninguno. */
function useBreath(entry: Entry, on: boolean): PixelBuffer | undefined {
  const [frames] = useState(() => (on ? (entry.foto?.vista ?? entry.idle)() : []));
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!on || frames.length < 2) return;
    const id = setInterval(() => setI((n) => n + 1), frames.length > 2 ? 200 : 500);
    return () => clearInterval(id);
  }, [on, frames]);
  return on ? frames[i % frames.length] : undefined;
}

/** La ficha de uno: grande, con su nombre y cuántas veces (o, si no, la pista). */
function Card({
  entry,
  seen,
  beta,
  calm,
}: {
  entry: Entry;
  seen?: Visto;
  /** Con Beta: su tipo, a quién ataca y lo que sabe hacer (en sombra hasta conocerle). */
  beta: boolean;
  /** «Menos movimiento»: quieto. */
  calm: boolean;
}) {
  const foto = entry.foto;
  const b = foto ? (seen ? foto.vista()[0]! : foto.sombra()) : artOf(entry);
  const now = useBreath(entry, !!seen && !calm) ?? b;
  const presa = presaDe(entry.key);
  const gente = genteDe(entry.key);
  const para = fichasDe(entry.key).flatMap(paraDe);
  const moves = beta ? movesOfEntry(entry.key) : [];
  return (
    <article class={`bestiary-card ${seen ? '' : 'is-unknown'} ${foto ? 'is-foto' : ''}`}>
      <span class={`bestiary-art ${foto ? 'is-foto' : 'is-big'}`}>
        <BufferImage buf={now} scale={foto ? 2 : Math.min(3, 150 / b.w, 110 / b.h)} />
      </span>
      <div>
        <b>{seen ? cap(tx(entry.name)) : t('bestiario.desconocido')}</b>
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
      </div>
    </article>
  );
}
