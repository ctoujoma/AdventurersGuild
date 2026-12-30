import { distAt } from '../core/expedition';
import type { GameState, Hero } from '../core/model';
import type { Go } from './alerts';
import { Portrait } from './Portrait';
import { heroFrame, lookOf, marksOf } from './view';
import { dawnIn } from './when';
import { compartidas } from '../platform/compartidas';
import { esperaTuya } from './Juntos';
import { t, tx } from '../textos';

interface Row {
  key: string;
  hero?: Hero;
  title: string;
  sub: string;
  wait: boolean;
  go: Go;
}

/** Quién está fuera, para la barra lateral de PC: lo que espera respuesta, primero. */
export function awayRows(s: GameState): Row[] {
  const byId = (id: string) => s.heroes.find((h) => h.id === id);
  const rows: Row[] = [];
  for (const e of s.expeditions ?? [])
    rows.push({
      key: `exp:${e.id}`,
      hero: e.heroIds.map(byId).find((h) => !!h),
      title: t('expediciones.expeditionview.titulo', { rumbo: e.heading }),
      sub: e.pending
        ? t('barra.lateral.pregunta')
        : t('barra.lateral.exp_estado', { vuelta: !!e.turn, dias: Math.floor(distAt(e)) }),
      wait: !!e.pending,
      go: { exp: e.id },
    });
  for (const c of s.compartidas ?? []) {
    const m = compartidas.una(c.id);
    const e = c.va ? m?.viaje?.e : undefined;
    const wait = !!m && esperaTuya(m);
    rows.push({
      key: `juntos:${c.id}`,
      hero: c.heroIds.map(byId).find((h) => !!h),
      title: t(c.va ? 'compartida.fila.va' : 'compartida.fila.prepara', {
        rumbo: c.heading,
        con: m ? compartidas.con(m) : c.con,
      }),
      sub: wait
        ? t(c.va ? 'barra.lateral.pregunta' : 'compartida.mesa.todos')
        : e
          ? t('barra.lateral.exp_estado', { vuelta: !!e.turn, dias: Math.floor(distAt(e)) })
          : '',
      wait,
      go: e || (m && !c.va) ? { juntos: { que: 've', id: c.id } } : { panel: 'fuera' },
    });
  }
  for (const m of s.missions)
    rows.push({
      key: `trip:${m.id}`,
      hero: m.heroIds.map(byId).find((h) => !!h),
      title: t('barra.lateral.grupo', { titulo: tx(m.quest.title), n: m.heroIds.length }),
      sub: m.waiting
        ? t('barra.lateral.jefe')
        : t('barra.lateral.en_casa', { cuando: dawnIn(m.daysLeft) }),
      wait: !!m.waiting,
      go: { trip: m.id },
    });
  return rows.sort((a, b) => Number(b.wait) - Number(a.wait));
}

/**
 * En PC (U6), bajo las pestañas: quién está fuera, cada grupo con la cara de quien va delante y
 * cómo va; lo que espera respuesta, en dorado y arriba. Tocar uno abre su viaje.
 */
export function AwayList({ game, onGo }: { game: GameState; onGo: (g: Go) => void }) {
  const rows = awayRows(game);
  return (
    <section class="away" aria-label={t('barra.lateral.fuera')}>
      <h2 class="away-h">{t('barra.lateral.fuera')}</h2>
      {rows.length ? (
        <ul class="away-list">
          {rows.map((r) => (
            <li key={r.key}>
              <button class={`away-row ${r.wait ? 'is-wait' : ''}`} onClick={() => onGo(r.go)}>
                <span class="away-face" aria-hidden="true">
                  {r.hero && (
                    <Portrait
                      look={lookOf(r.hero)}
                      marks={marksOf(r.hero)}
                      frame={heroFrame(r.hero)}
                      scale={1}
                      alive={false}
                    />
                  )}
                </span>
                <span class="away-text">
                  <b>{r.title}</b>
                  <small>{r.sub}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p class="away-none">{t('barra.lateral.nadie')}</p>
      )}
    </section>
  );
}
