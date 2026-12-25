import { ATK_ICON, FAMILY_HEX, RESP_ICON } from '../art/intenciones';
import { generateLook } from '../art/heroes/hero';
import { ARMAS_DE, type ArmaId } from '../core/armas';
import { RESPUESTAS, delArbol, type AtaqueId, type RespuestaId } from '../core/clases';
import { COLOR_ESPECIAL, deClase, type Elegido } from '../core/duelo';
import { ABILITIES } from '../core/fight';
import { CLASSES } from '../core/generate';
import type { ClassId } from '../core/party';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { PixIcon } from '../ui/PixIcon';
import { Portrait } from '../ui/Portrait';

/** Los tres héroes: su clase, su especial, su reacción y su arma, con lo que hace cada cosa. */
export function EligeEquipo({
  heroes,
  onCambia,
  quieto,
}: {
  heroes: readonly Elegido[];
  onCambia: (h: Elegido[]) => void;
  /** Ya ha dicho que está listo: no se toca. */
  quieto: boolean;
}) {
  const set = (i: number, patch: Partial<Elegido>) =>
    onCambia(heroes.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  return (
    <section class="duelo-equipo" aria-label={t('duelo.sala.tu_equipo')}>
      {heroes.map((h, i) => {
        const pool = delArbol(h.cls);
        const ca = FAMILY_HEX[COLOR_ESPECIAL[h.ataque] ?? 'golpe'];
        const cr = FAMILY_HEX[RESPUESTAS[h.respuesta].color];
        return (
          <fieldset key={i} class="duelo-heroe" disabled={quieto}>
            <div class="duelo-quien">
              <Portrait look={generateLook(`galeria-${h.cls}`, h.cls, 'f')} scale={1} />
              <select
                aria-label={t('duelo.sala.clase')}
                value={h.cls}
                onChange={(e) =>
                  onCambia(
                    heroes.map((x, j) => (j === i ? deClase(e.currentTarget.value as ClassId) : x)),
                  )
                }
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {CLASS_NAMES[c].m}
                  </option>
                ))}
              </select>
              <select
                aria-label={t('duelo.sala.arma')}
                value={h.arma}
                onChange={(e) => set(i, { arma: e.currentTarget.value as ArmaId })}
              >
                {ARMAS_DE[h.cls].map((a) => (
                  <option key={a} value={a}>
                    {t(`peleas.armas.nombre.${a}`)}
                  </option>
                ))}
              </select>
            </div>
            <label style={{ '--c': ca }}>
              <span>
                <PixIcon id={ATK_ICON[h.ataque]} color={ca} />
                {t('duelo.sala.especial')}
              </span>
              <select
                value={h.ataque}
                onChange={(e) => set(i, { ataque: e.currentTarget.value as AtaqueId })}
              >
                {pool.ataques.map((a) => (
                  <option key={a} value={a}>
                    {ABILITIES[a].name}
                  </option>
                ))}
              </select>
              <small>
                {h.ataque === 'trampa' ? t('duelo.sala.trampa') : t(`peleas.ataques.${h.ataque}`)}
              </small>
            </label>
            <label style={{ '--c': cr }}>
              <span>
                <PixIcon id={RESP_ICON[h.respuesta]} color={cr} />
                {t('duelo.sala.reaccion')}
              </span>
              <select
                value={h.respuesta}
                onChange={(e) => set(i, { respuesta: e.currentTarget.value as RespuestaId })}
              >
                {pool.respuestas.map((r) => (
                  <option key={r} value={r}>
                    {t(`peleas.respuestas.${r}.nombre`)}
                  </option>
                ))}
              </select>
              <small>{t(`peleas.respuestas.${h.respuesta}.texto`)}</small>
            </label>
          </fieldset>
        );
      })}
    </section>
  );
}
