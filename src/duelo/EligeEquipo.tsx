import { useMemo } from 'preact/hooks';
import { ATK_ICON, FAMILY_HEX, RESP_ICON } from '../art/intenciones';
import { generateLook } from '../art/heroes/hero';
import { ARMAS_DE, type ArmaId } from '../core/armas';
import { RESPUESTAS, delArbol, type AtaqueId, type RespuestaId } from '../core/clases';
import { COLOR_ESPECIAL, POR_BANDO, batibles, deClase, deHeroe, type Elegido } from '../core/duelo';
import { aspectoCon } from '../core/duelo-aspecto';
import type { Casa, FichaDuelo } from '../core/duelo-ficha';
import { ABILITIES } from '../core/fight';
import { poderDe } from '../core/fichaVista';
import { gearList } from '../core/gear';
import { CLASSES } from '../core/generate';
import type { Hero } from '../core/model';
import { itemName } from '../data/items';
import { CLASS_NAMES } from '../data/labels';
import { t } from '../textos';
import { EtiquetaPoder } from '../ui/EtiquetaPoder';
import { PixIcon } from '../ui/PixIcon';
import { Portrait } from '../ui/Portrait';
import { TraitChip } from '../ui/TraitChip';
import { textoAtaque, textoRespuesta } from '../ui/textosHab';

const caraDe = (h: Elegido) =>
  h.quien
    ? { ...generateLook(h.quien.seed, h.cls, h.quien.sex), ...h.quien.dress }
    : generateLook(`galeria-${h.cls}`, h.cls, 'f');
/** Su retrato, con lo que lleva puesto (el arma, si pelea con ella). */
export const retrato = (h: Elegido) => ({
  look: caraDe(h),
  marks: aspectoCon(h.quien?.aspecto, h.arma),
});
/** El Poder de un equipo «con todo»: la suma de los suyos. */
export const poderEquipo = (hs: readonly Elegido[]) =>
  hs.reduce((a, h) => a + (h.ficha?.poder ?? 0), 0);
const colorAtaque = (a: AtaqueId) => FAMILY_HEX[COLOR_ESPECIAL[a] ?? 'golpe'];
const colorReaccion = (r: RespuestaId) => FAMILY_HEX[RESPUESTAS[r].color];

/**
 * El equipo: todos los de su taberna (y uno de prueba de cada clase), que se tocan para ponerlos o
 * quitarlos, y debajo los elegidos. Con todo, lo que trae cada uno; igualados, se eligen sus
 * habilidades y su arma.
 */
export function EligeEquipo({
  heroes,
  casa,
  real,
  onCambia,
  quieto,
}: {
  /** Los elegidos, con la ficha calculada. */
  heroes: readonly Elegido[];
  casa: Casa | null;
  real: boolean;
  onCambia: (h: Elegido[]) => void;
  /** Ya ha dicho que está listo: no se toca. */
  quieto: boolean;
}) {
  const lleno = heroes.length >= POR_BANDO;
  // Con todo, de más a menos Poder; igualados no cuenta.
  const poder = useMemo(
    () => new Map(real && casa ? casa.heroes.map((h) => [h.id, poderDe(h, casa)]) : []),
    [casa, real],
  );
  const suyos = (casa ? batibles(casa.heroes) : []).sort(
    (a, b) => (poder.get(b.id) ?? 0) - (poder.get(a.id) ?? 0),
  );
  const alterna = (i: number, nuevo: () => Elegido) =>
    onCambia(i >= 0 ? heroes.filter((_, j) => j !== i) : [...heroes, nuevo()]);
  const ficha = (
    key: string,
    i: number,
    nuevo: () => Elegido,
    nombre: string,
    nota?: string,
    suPoder?: number,
  ) => (
    <li key={key}>
      <button
        class="duelo-opcion"
        aria-pressed={i >= 0}
        disabled={quieto || (i < 0 && lleno)}
        onClick={() => alterna(i, nuevo)}
      >
        <Portrait {...retrato(i >= 0 ? heroes[i]! : nuevo())} scale={1} />
        <span>
          <b>{nombre}</b>
          {nota && <small>{nota}</small>}
          {suPoder !== undefined && <EtiquetaPoder n={suPoder} />}
        </span>
      </button>
    </li>
  );
  return (
    <section class="duelo-elige" aria-label={t('duelo.sala.tu_equipo')}>
      <h2>
        {t('duelo.sala.tu_equipo')}{' '}
        <small>{t('duelo.sala.cuantos', { n: heroes.length, max: POR_BANDO })}</small>
        {real && heroes.length > 0 && (
          <EtiquetaPoder n={poderEquipo(heroes)} cuantos={heroes.length} />
        )}
      </h2>
      {suyos.length > 0 && (
        <>
          <h3>{t('duelo.sala.tus_heroes')}</h3>
          <ul class="duelo-opciones">
            {suyos.map((h) =>
              ficha(
                h.id,
                heroes.findIndex((x) => x.quien?.id === h.id),
                () => deHeroe(h, casa?.arbol),
                h.name,
                t('duelo.sala.clase_nivel', { clase: CLASS_NAMES[h.cls][h.sex], n: h.lvl }),
                poder.get(h.id),
              ),
            )}
          </ul>
          <h3>{t('duelo.sala.de_prueba')}</h3>
        </>
      )}
      <ul class="duelo-opciones">
        {CLASSES.map((c) =>
          ficha(
            c,
            heroes.findIndex((x) => !x.quien && x.cls === c),
            () => deClase(c),
            CLASS_NAMES[c].f,
          ),
        )}
      </ul>
      <div class="duelo-equipo">
        {heroes.map((h, i) => {
          const suyo = suyos.find((x) => x.id === h.quien?.id);
          return (
            <fieldset key={h.quien?.id ?? h.cls} class="duelo-heroe" disabled={quieto}>
              <div class="duelo-quien">
                <Portrait {...retrato(h)} scale={1} />
                <b>{h.quien?.name ?? CLASS_NAMES[h.cls].f}</b>
                <small>
                  {real && h.ficha
                    ? t('duelo.sala.clase_nivel', {
                        clase: CLASS_NAMES[h.cls][h.quien?.sex ?? 'f'],
                        n: h.ficha.lvl,
                      })
                    : CLASS_NAMES[h.cls][h.quien?.sex ?? 'f']}
                </small>
                {real && h.ficha?.poder !== undefined && <EtiquetaPoder n={h.ficha.poder} />}
              </div>
              {real && h.ficha ? (
                <DeVerdad ficha={h.ficha} suyo={suyo} />
              ) : (
                <AMano
                  h={h}
                  onCambia={(patch) =>
                    onCambia(heroes.map((x, j) => (j === i ? { ...x, ...patch } : x)))
                  }
                />
              )}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}

/** Lo que trae de su partida: cifras, habilidades, equipo y rasgos (no se toca). */
function DeVerdad({ ficha, suyo }: { ficha: FichaDuelo; suyo?: Hero }) {
  const { u, arma } = ficha;
  const ataques = [u.ability, u.ability2].filter((a): a is AtaqueId => !!a);
  const r = u.response!;
  const lleva = suyo ? gearList(suyo).map((it) => itemName(it)) : [];
  return (
    <>
      <p class="duelo-cifras">
        {t('duelo.sala.cifras', {
          vida: Math.round(u.max),
          golpe: Math.round(u.atk),
          defensa: Math.round(u.def),
        })}
      </p>
      <ul class="duelo-trae">
        {ataques.map((a) => (
          <li
            key={a}
            style={{ '--c': colorAtaque(a) }}
            title={a === 'trampa' ? t('duelo.sala.trampa') : textoAtaque(a)}
          >
            <PixIcon id={ATK_ICON[a]} color={colorAtaque(a)} />
            {ABILITIES[a].name}
          </li>
        ))}
        <li style={{ '--c': colorReaccion(r) }} title={textoRespuesta(r)}>
          <PixIcon id={RESP_ICON[r]} color={colorReaccion(r)} />
          {t(`peleas.respuestas.${r}.nombre`)}
        </li>
      </ul>
      <p class="duelo-lleva">
        {lleva.length ? lleva.join(' · ') : t(`peleas.armas.nombre.${arma}`)}
      </p>
      {!!suyo?.traits.length && (
        <div class="duelo-rasgos">
          {suyo.traits.map((x) => (
            <TraitChip key={x.id} trait={x} sex={suyo.sex} />
          ))}
        </div>
      )}
    </>
  );
}

/** Igualados: el arma, el especial y la reacción, a elegir. */
function AMano({ h, onCambia }: { h: Elegido; onCambia: (patch: Partial<Elegido>) => void }) {
  const pool = delArbol(h.cls);
  const [ca, cr] = [colorAtaque(h.ataque), colorReaccion(h.respuesta)];
  return (
    <>
      <select
        aria-label={t('duelo.sala.arma')}
        value={h.arma}
        onChange={(e) => onCambia({ arma: e.currentTarget.value as ArmaId })}
      >
        {ARMAS_DE[h.cls].map((a) => (
          <option key={a} value={a}>
            {t(`peleas.armas.nombre.${a}`)}
          </option>
        ))}
      </select>
      <label style={{ '--c': ca }}>
        <span>
          <PixIcon id={ATK_ICON[h.ataque]} color={ca} />
          {t('duelo.sala.especial')}
        </span>
        <select
          value={h.ataque}
          onChange={(e) => onCambia({ ataque: e.currentTarget.value as AtaqueId })}
        >
          {pool.ataques.map((a) => (
            <option key={a} value={a}>
              {ABILITIES[a].name}
            </option>
          ))}
        </select>
        <small>{h.ataque === 'trampa' ? t('duelo.sala.trampa') : textoAtaque(h.ataque)}</small>
      </label>
      <label style={{ '--c': cr }}>
        <span>
          <PixIcon id={RESP_ICON[h.respuesta]} color={cr} />
          {t('duelo.sala.reaccion')}
        </span>
        <select
          value={h.respuesta}
          onChange={(e) => onCambia({ respuesta: e.currentTarget.value as RespuestaId })}
        >
          {pool.respuestas.map((r) => (
            <option key={r} value={r}>
              {t(`peleas.respuestas.${r}.nombre`)}
            </option>
          ))}
        </select>
        <small>{textoRespuesta(h.respuesta)}</small>
      </label>
    </>
  );
}
