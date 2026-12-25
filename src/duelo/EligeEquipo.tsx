import { ATK_ICON, FAMILY_HEX, RESP_ICON } from '../art/intenciones';
import { generateLook } from '../art/heroes/hero';
import { ARMAS_DE, type ArmaId } from '../core/armas';
import { RESPUESTAS, delArbol, type AtaqueId, type RespuestaId } from '../core/clases';
import type { ArbolState } from '../core/arboles';
import { COLOR_ESPECIAL, batibles, deClase, deHeroe, type Elegido } from '../core/duelo';
import { ABILITIES } from '../core/fight';
import { CLASSES } from '../core/generate';
import type { Hero } from '../core/model';
import type { ClassId } from '../core/party';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { PixIcon } from '../ui/PixIcon';
import { Portrait } from '../ui/Portrait';

/** Los tres héroes: quién es (uno de su partida o uno de prueba de una clase), su especial, su reacción y su arma, con lo que hace cada cosa. */
export function EligeEquipo({
  heroes,
  suyos,
  arbol,
  onCambia,
  quieto,
}: {
  heroes: readonly Elegido[];
  suyos: readonly Hero[];
  arbol?: ArbolState;
  onCambia: (h: Elegido[]) => void;
  /** Ya ha dicho que está listo: no se toca. */
  quieto: boolean;
}) {
  const set = (i: number, patch: Partial<Elegido>) =>
    onCambia(heroes.map((h, j) => (j === i ? { ...h, ...patch } : h)));
  const pon = (i: number, v: string) => {
    const h = suyos.find((x) => x.id === v);
    const e = h ? deHeroe(h, arbol) : deClase(v as ClassId);
    onCambia(heroes.map((x, j) => (j === i ? e : x)));
  };
  const clases = CLASSES.map((c) => (
    <option key={c} value={c}>
      {CLASS_NAMES[c].m}
    </option>
  ));
  return (
    <section class="duelo-equipo" aria-label={t('duelo.sala.tu_equipo')}>
      {heroes.map((h, i) => {
        const pool = delArbol(h.cls);
        const ca = FAMILY_HEX[COLOR_ESPECIAL[h.ataque] ?? 'golpe'];
        const cr = FAMILY_HEX[RESPUESTAS[h.respuesta].color];
        return (
          <fieldset key={i} class="duelo-heroe" disabled={quieto}>
            <div class="duelo-quien">
              <Portrait
                look={
                  h.quien
                    ? { ...generateLook(h.quien.seed, h.cls, h.quien.sex), ...h.quien.dress }
                    : generateLook(`galeria-${h.cls}`, h.cls, 'f')
                }
                scale={1}
              />
              <select
                aria-label={t('duelo.sala.quien')}
                value={h.quien?.id ?? h.cls}
                onChange={(e) => pon(i, e.currentTarget.value)}
              >
                {suyos.length ? (
                  <>
                    <optgroup label={t('duelo.sala.tus_heroes')}>
                      {batibles(suyos).map((x) => (
                        <option
                          key={x.id}
                          value={x.id}
                          disabled={heroes.some((y, j) => j !== i && y.quien?.id === x.id)}
                        >
                          {t('duelo.sala.heroe', {
                            nombre: x.name,
                            clase: CLASS_NAMES[x.cls][x.sex],
                          })}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label={t('duelo.sala.de_prueba')}>{clases}</optgroup>
                  </>
                ) : (
                  clases
                )}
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
