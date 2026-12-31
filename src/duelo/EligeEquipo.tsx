import { useMemo, useState } from 'preact/hooks';
import { audio } from '../audio/audio';
import { ATK_ICON, FAMILY_HEX, RESP_ICON, type IconId } from '../art/intenciones';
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
import { Icon } from '../ui/icons';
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

/** Desde cuántos héroes suyos los de prueba se quedan plegados. */
const BASTAN = POR_BANDO;

/**
 * El equipo: los cuatro puestos (tocar uno enseña lo que lleva) y debajo a quién poner, los de su taberna y uno
 * de prueba de cada clase. Con todo, cada uno pelea con lo suyo; igualados, se eligen su arma y sus habilidades.
 */
export function EligeEquipo({
  heroes,
  casa,
  real,
  onCambia,
  quieto,
  enBloque,
}: {
  /** Los elegidos, con la ficha calculada. */
  heroes: readonly Elegido[];
  casa: Casa | null;
  real: boolean;
  onCambia: (h: Elegido[]) => void;
  /** Ya ha dicho que está listo: no se toca. */
  quieto: boolean;
  /** En un bloque de El Palomar, con su título: con el equipo lleno, los demás héroes se abren aparte. */
  enBloque?: boolean;
}) {
  const lleno = heroes.length >= POR_BANDO;
  /** El que se mira (igualados, de entrada el primero: hay que elegirle cosas). */
  const [mira, setMira] = useState<string | null>(null);
  const [cambia, setCambia] = useState(false);
  const clave = (h: Elegido) => h.quien?.id ?? h.cls;
  const visto = heroes.findIndex((h) => clave(h) === mira);
  const i = visto < 0 && !real && !quieto && heroes.length ? 0 : visto;
  const h = heroes[i];
  // Con todo, de más a menos Poder; igualados no cuenta.
  const poder = useMemo(
    () => new Map(real && casa ? casa.heroes.map((x) => [x.id, poderDe(x, casa)]) : []),
    [casa, real],
  );
  const suyos = (casa ? batibles(casa.heroes) : []).sort(
    (a, b) => (poder.get(b.id) ?? 0) - (poder.get(a.id) ?? 0),
  );
  const nombre = (x: Elegido) => x.quien?.name ?? CLASS_NAMES[x.cls].f;
  /** Su clase, bajo el nombre (los de prueba ya se llaman como ella). */
  const clase = (x: Elegido) => x.quien && CLASS_NAMES[x.cls][x.quien.sex];
  const quita = (k: number) => {
    audio.play('deselect');
    onCambia(heroes.filter((_, j) => j !== k));
  };
  const opcion = (
    key: string,
    nuevo: () => Elegido,
    nombre: string,
    lvl?: number,
    suPoder?: number,
  ) => {
    const k = heroes.findIndex((x) => clave(x) === key);
    const x = heroes[k] ?? nuevo();
    return (
      <li key={key}>
        <button
          class="duelo-opcion"
          aria-pressed={k >= 0}
          disabled={k < 0 && lleno}
          onClick={() => {
            if (k >= 0) return quita(k);
            audio.play('select');
            onCambia([...heroes, nuevo()]);
          }}
        >
          <Portrait {...retrato(x)} scale={1} alive={false} />
          <b>{nombre.split(' ')[0]}</b>
          {clase(x) && <small>{clase(x)}</small>}
          {lvl !== undefined && (
            <span class="pick-lvl">{t('paneles.questsheet.nv', { nivel: lvl })}</span>
          )}
          {suPoder !== undefined && <EtiquetaPoder n={suPoder} />}
          {k >= 0 && (
            <span class="check" aria-hidden="true">
              <Icon name="check" size={12} />
            </span>
          )}
        </button>
      </li>
    );
  };
  const dePrueba = (
    <ul class="duelo-opciones">
      {CLASSES.map((c) => opcion(c, () => deClase(c), CLASS_NAMES[c].f))}
    </ul>
  );
  const suyo = h && suyos.find((x) => x.id === h.quien?.id);
  return (
    <section class="duelo-elige" aria-label={t('duelo.sala.tu_equipo')}>
      {!enBloque && (
        <h2>
          {t('duelo.sala.tu_equipo')} <CuantoEquipo heroes={heroes} real={real} />
        </h2>
      )}
      <ul class="duelo-puestos">
        {Array.from({ length: POR_BANDO }, (_, k) => {
          const x = heroes[k];
          return (
            <li key={x ? clave(x) : `hueco${k}`}>
              {x ? (
                <button
                  aria-expanded={k === i}
                  aria-label={t('duelo.sala.mira', {
                    nombre: [nombre(x), clase(x)].filter(Boolean).join(', '),
                  })}
                  onClick={() => {
                    audio.play('click', 0.5);
                    setMira(k === visto ? null : clave(x));
                  }}
                >
                  <Portrait {...retrato(x)} scale={1} alive={false} />
                  <b>{nombre(x).split(' ')[0]}</b>
                  {clase(x) && <small>{clase(x)}</small>}
                  <span class="duelo-iconos" aria-hidden="true">
                    {habilidades(x, real).map(({ icono, color }, n) => (
                      <PixIcon key={n} id={icono} color={color} />
                    ))}
                  </span>
                </button>
              ) : (
                <span class="duelo-hueco" aria-hidden="true">
                  +
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {h ? (
        <div class="duelo-ve">
          <div class="duelo-ve-cab">
            <span>
              <b>{nombre(h)}</b>
              <small>
                {real && h.ficha
                  ? t('duelo.sala.clase_nivel', {
                      clase: CLASS_NAMES[h.cls][h.quien?.sex ?? 'f'],
                      n: h.ficha.lvl,
                    })
                  : CLASS_NAMES[h.cls][h.quien?.sex ?? 'f']}
              </small>
            </span>
            {!quieto && (
              <button class="linklike" onClick={() => quita(i)}>
                {t('duelo.sala.quita')}
              </button>
            )}
          </div>
          {real && h.ficha ? (
            <DeVerdad ficha={h.ficha} suyo={suyo} />
          ) : (
            <AMano
              h={h}
              quieto={quieto}
              onCambia={(patch) => {
                setMira(clave(h));
                onCambia(heroes.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              }}
            />
          )}
        </div>
      ) : (
        heroes.length > 0 && <p class="duelo-pista">{t('duelo.sala.toca')}</p>
      )}
      {enBloque && (lleno || cambia) && (
        <button class="btn btn-wood" aria-expanded={cambia} onClick={() => setCambia(!cambia)}>
          {t(cambia ? 'duelo.sala.hecho' : 'duelo.sala.cambia')}
        </button>
      )}
      {!quieto &&
        (!enBloque || !lleno || cambia) &&
        (suyos.length > 0 ? (
          <>
            <h3>
              {t('duelo.sala.tus_heroes')}
              {lleno && <small> {t('duelo.sala.llenos')}</small>}
            </h3>
            <ul class="duelo-opciones">
              {suyos.map((x) =>
                opcion(x.id, () => deHeroe(x, casa?.arbol), x.name, x.lvl, poder.get(x.id)),
              )}
            </ul>
            <details
              class="duelo-prueba"
              open={suyos.length < BASTAN || heroes.some((x) => !x.quien)}
            >
              <summary>{t('duelo.sala.de_prueba')}</summary>
              {dePrueba}
            </details>
          </>
        ) : (
          dePrueba
        ))}
    </section>
  );
}

/** Cuántos van y, con todo, el Poder que suman. */
export function CuantoEquipo({ heroes, real }: { heroes: readonly Elegido[]; real: boolean }) {
  return (
    <>
      <small>{t('duelo.sala.cuantos', { n: heroes.length, max: POR_BANDO })}</small>
      {real && heroes.length > 0 && (
        <EtiquetaPoder n={poderEquipo(heroes)} cuantos={heroes.length} />
      )}
    </>
  );
}

/** Sus especiales y su reacción, con su color. */
function habilidades(h: Elegido, real: boolean) {
  const u = real ? h.ficha?.u : undefined;
  const ataques = u ? [u.ability, u.ability2] : [h.ataque];
  const r = u?.response ?? h.respuesta;
  return [
    ...ataques
      .filter((a): a is AtaqueId => !!a)
      .map((a) => ({ icono: ATK_ICON[a], color: colorAtaque(a) })),
    { icono: RESP_ICON[r], color: colorReaccion(r) },
  ];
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
          <li key={a} style={{ '--c': colorAtaque(a) }} title={queHace(a)}>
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

const queHace = (a: AtaqueId) => (a === 'trampa' ? t('duelo.sala.trampa') : textoAtaque(a));

/** Igualados: el arma, el especial y la reacción, a elegir. */
function AMano({
  h,
  quieto,
  onCambia,
}: {
  h: Elegido;
  quieto: boolean;
  onCambia: (patch: Partial<Elegido>) => void;
}) {
  const pool = delArbol(h.cls);
  const fila = <T extends string>(
    titulo: string,
    xs: readonly T[],
    vale: T,
    pinta: (x: T) => { nombre: string; icono?: IconId; color?: string },
    pon: (x: T) => void,
    nota?: string,
  ) => (
    <div class="duelo-fila">
      <h4>{titulo}</h4>
      <div role="radiogroup" aria-label={titulo}>
        {xs.map((x) => {
          const { nombre, icono, color } = pinta(x);
          return (
            <button
              key={x}
              role="radio"
              aria-checked={x === vale}
              disabled={quieto}
              style={color ? { '--c': color } : undefined}
              onClick={() => {
                audio.play('select', 0.6);
                pon(x);
              }}
            >
              {icono && <PixIcon id={icono} color={color!} />}
              {nombre}
            </button>
          );
        })}
      </div>
      {nota && <small>{nota}</small>}
    </div>
  );
  return (
    <>
      {fila(
        t('duelo.sala.especial'),
        pool.ataques,
        h.ataque,
        (a) => ({ nombre: ABILITIES[a].name, icono: ATK_ICON[a], color: colorAtaque(a) }),
        (ataque) => onCambia({ ataque }),
        queHace(h.ataque),
      )}
      {fila(
        t('duelo.sala.reaccion'),
        pool.respuestas,
        h.respuesta,
        (r) => ({
          nombre: t(`peleas.respuestas.${r}.nombre`),
          icono: RESP_ICON[r],
          color: colorReaccion(r),
        }),
        (respuesta) => onCambia({ respuesta }),
        textoRespuesta(h.respuesta),
      )}
      {fila<ArmaId>(
        t('duelo.sala.arma'),
        ARMAS_DE[h.cls],
        h.arma,
        (a) => ({ nombre: t(`peleas.armas.nombre.${a}`) }),
        (arma) => onCambia({ arma }),
      )}
    </>
  );
}
