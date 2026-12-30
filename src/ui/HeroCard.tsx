import { tierOf } from '../art/tiers';
import { EXP_POTION_HP, HP_GRAVE, HP_LIGHT } from '../core/balance';
import { canDrink } from '../core/expedition';
import { healthOf, hpOf, workFactor } from '../core/health';
import { restHours } from '../core/infirmary';
import { restText } from '../data/labels';
import { CACHE_OWED_MORALE, REFUSE_GRUDGE, VEIL_CAP } from '../core/balance';
import { useEffect, useState } from 'preact/hooks';
import { DRESS_GOLD, GUARD_BONUS, LEVEL_MAX, MASTER_LEVEL } from '../core/balance';
import { VET_LEVEL, XP_PER_LEVEL } from '../core/balance';
import { isVet } from '../core/beds';
import { craftState, dressStatus, dressingOf, enTaller } from '../core/crafting';
import { hasUnlock, unlockSource } from '../core/goals';
import { PERKS } from '../core/classes';
import { canHire, gearInStock, requestAmount } from '../core/game';
import type { GameState, Hero, Item, ItemIcon } from '../core/model';
import { SKILLS, attr, moraleBand, skill, type SkillId, type TraitId } from '../core/party';
import { CLASS_NAMES, MORALE_INFO, statusLabel } from '../data/labels';
import { HIDDEN_TRAIT_HINT, TRAIT_INFO, rasgoDesc, traitLabel } from '../data/traits';
import { isBeta } from '../core/motor/beta';
import { caminos } from '../core/gestas';
import { EligeGesta } from './EligeGesta';
import { FICHA } from '../core/ficha';
import { HeroHabilidades, type Ranura } from './HeroHabilidades';
import { HeroKit } from './HeroKit';
import { HeroTacticas } from './HeroTacticas';
import type { RamaId } from '../core/arboles';
import type { Kit } from '../core/clases';
import { CombateCompara, CombateFicha, avisoPieza, ctxOf, sirveTexto } from './fichaCombate';
import { poderDe } from '../core/fichaVista';
import { EtiquetaPoder } from './EtiquetaPoder';
import { CasillaEquipo } from './CasillaEquipo';
import { LeyendaEquipo } from './PiezaCifras';
import { ArmaCompara } from './ArmaCompara';
import { ArmaDibujo, ArmaTipo, SinArma, armaVista, clasesDe, nombreSerie } from './armaVista';
import { armaDeObjeto } from '../core/armas';
import { noPuede } from '../core/equipar';
import { elMejor, provecho } from '../core/provecho';
import { slotIcon } from '../art/materials';
import { RARITY_NAMES, itemEffect, itemName } from '../data/items';
import { BufferImage } from './BufferImage';
import { gearHintText, upgradesFor } from './gearHint';
import { ItemImage, itemProps } from './ItemImage';
import { help } from './HoldHelp';
import { apagado, Why } from './Why';
import { Icon } from './icons';
import { taskLabel } from './crew';
import type { Task } from './drop';
import { TaskSelect } from './panels/CrewList';
import { Tabs } from './Tabs';
import { ItemGrid } from './ItemGrid';
import { Portrait } from './Portrait';
import { PotionIcon } from './PotionIcon';
import { heroFrame, lookOf, marksOf, memberOf } from './view';
import { GARMENTS, TINTS, TINT_IDS, type Dress, type GarmentId, type TintId } from '../data/custom';
import { SLOTS, SLOT_NAMES, slotOf, type Slot } from '../core/gear';
import { numero, t, tx } from '../textos';
import { timeLeft } from './tiempo';
import { SheetGrip } from './SheetGrip';
import { SheetBar } from './SheetBar';

interface Props {
  game: GameState;
  hero: Hero;
  candidate: boolean;
  onClose: () => void;
  /** U1: el panel de debajo (su nombre): «←» vuelve a él y la X cierra todo (`onCloseAll`). */
  from?: string;
  onCloseAll?: () => void;
  onHire: () => void;
  /** Candidato: que se vaya (deja sitio a otro). */
  onReject?: () => void;
  onFire: () => void;
  onLocate: () => void;
  onAnswer: (yes: boolean) => void;
  /** Pagar el caché que se le negó. */
  onPayOwed: () => void;
  onEquip: (itemId: string) => void;
  onUnequip: (slot: Slot) => void;
  /** Con Beta: vuelve a coger su arma de serie. */
  onSuArma?: () => void;
  /** Cambiar su tarea mientras está en casa (trabajar, entrenar, guardia o descansar). */
  onTask?: (task: Task) => void;
  /** Encargar ropa nueva a la sastrería (acción `dressAt`): va andando y el sastre le viste. */
  onDressAt?: (room: string, d: Dress) => void;
  /** Modo prueba: probar la ropa gratis y al momento (acción `dress`). */
  onDress?: (d: Dress) => void;
  /** La cámara le sigue mientras está abierto «Ropa y colores» (`false`: suelta). */
  onFollow?: (on: boolean) => void;
  /** Cambiarle el nombre (solo a los de casa). */
  onRename?: (name: string) => void;
  /** Guardar lo que lleva a la pelea (T4.5, pestaña «Tácticas»; `null`: lo de serie). */
  onKit?: (kit: Kit | null) => void;
  /** La gesta que espera (Beta): el rasgo que deja por ella, o nada. */
  onGesta?: (rasgo: TraitId, quita: TraitId | null) => void;
  /** «Ver el árbol», en «Habilidades»: abre El Roble y, al volver, la ficha con `habs`. */
  onArbol?: (a: { rama?: RamaId; nodo?: string; ranura: Ranura }) => void;
  /** Abrir ya en «Habilidades», con esa ranura marcada (al volver de El Roble). */
  habs?: { ranura?: Ranura };
  /** Darle una poción de la alquimia (en casa, si le falta vida). */
  onDrink?: () => void;
  /** Candidato que vuelve con una expedición (se les unió por el camino): hay que responder (no se
   * cierra), en vez de su frase se dice de dónde viene y, si no se le puede contratar, «que espere
   * en la barra» (`onBar`). */
  joined?: boolean;
  onBar?: () => void;
}

/**
 * «Ropa y colores»: se elige tinte y prenda (el retrato enseña cómo quedaría) y se encarga a la
 * sastrería. Los tintes que no se tienen salen con candado y de dónde se ganan; abajo, si se
 * puede pagar y la sastrería está libre, o por qué no.
 */
function DressMenu({
  game,
  hero: h,
  draft,
  setDraft,
  onDressAt,
  onDress,
}: {
  game: GameState;
  hero: Hero;
  draft: Dress;
  setDraft: (d: Dress) => void;
  onDressAt?: (room: string, d: Dress) => void;
  onDress?: (d: Dress) => void;
}) {
  const [locked, setLocked] = useState<string | null>(null);
  const st = dressStatus(game, h.id, draft);
  const sewing = dressingOf(game, h.id);
  const sw = sewing ? craftState(game, sewing) : null;
  const swatch = (id: TintId | undefined, label: string, bg?: string) => {
    const why = id && !hasUnlock(game, `tint:${id}`) ? unlockSource(`tint:${id}`) : null;
    const lock = id && !hasUnlock(game, `tint:${id}`);
    const text = lock
      ? `${label}. ${why ? t('ficha.herocard.se_gana_con', { why }) : t('ficha.herocard.aun_no_lo_teneis')}`
      : label;
    return (
      <button
        key={id ?? 'nada'}
        role="radio"
        aria-checked={draft.dye === id}
        aria-disabled={!!lock}
        aria-label={text}
        title={text}
        class={`tav-swatch room-swatch ${id ? '' : 'house'} ${draft.dye === id ? 'on' : ''} ${lock ? 'locked' : ''}`}
        style={bg ? { background: bg } : undefined}
        onClick={() => {
          if (lock)
            return setLocked(
              t('ficha.herocard.bloqueado', { que: label, hay: !!why, como: why ?? '' }),
            );
          setLocked(null);
          setDraft({ ...draft, dye: id });
        }}
      >
        {lock && <Icon name="candado" size={10} />}
      </button>
    );
  };
  const noTailor =
    st.state === 'ok' && !game.workers.some((w) => w.room === st.room && w.trade === 'sastreria');
  return (
    <div class="room-tint dress-menu">
      <span class="row-sub">{t('ficha.herocard.tinte_de_la_ropa')}</span>
      <div class="tav-swatches" role="radiogroup" aria-label={t('ficha.herocard.tinte_de_la_ropa')}>
        {swatch(undefined, t('ficha.herocard.sin_tinte'))}
        {TINT_IDS.map((id) => {
          const [, d, m, l] = TINTS[id].ramp;
          return swatch(id, TINTS[id].name, `linear-gradient(${l} 0 30%, ${m} 30% 70%, ${d} 70%)`);
        })}
      </div>
      {locked && <small class="lock-why">{locked}</small>}
      <span class="row-sub">{t('ficha.herocard.prenda')}</span>
      <div class="tav-symbols" role="radiogroup" aria-label={t('ficha.herocard.prenda')}>
        {([undefined, ...(Object.keys(GARMENTS) as GarmentId[])] as const).map((g) => (
          <button
            key={g ?? 'nada'}
            role="radio"
            aria-checked={draft.garment === g}
            class={`btn btn-wood`}
            onClick={() => setDraft({ ...draft, garment: g })}
          >
            {g ? GARMENTS[g].name : t('ficha.herocard.nada')}
          </button>
        ))}
      </div>
      {sw ? (
        <p class="dress-state" role="status">
          {sw.walking
            ? t('ficha.herocard.va_de_camino_a', { nombre: h.name })
            : sw.hoursLeft === null
              ? t('ficha.herocard.espera_en_la_sastreria', { nombre: h.name })
              : t('ficha.herocard.le_estan_cosiendo_acaba', {
                  horas: timeLeft(sw.hoursLeft),
                })}
        </p>
      ) : st.state === 'ok' ? (
        <>
          <button
            class="btn btn-gold dress-go"
            onClick={() => onDressAt?.(st.room, draft)}
            disabled={!onDressAt}
          >
            <Icon name="coin" size={12} />{' '}
            {t('ficha.herocard.encargar_a_la_sastreria', { coste: st.cost })}
          </button>
          <small class="lock-why">
            {noTailor
              ? t('ficha.herocard.no_hay_sastre_en')
              : t('ficha.herocard.ira_andando_y_el', { nombre: h.name })}
          </small>
        </>
      ) : st.state === 'same' ? (
        <small class="lock-why">{t('ficha.herocard.asi_va_ahora_elige')}</small>
      ) : (
        <>
          <button class="btn btn-wood dress-go locked" disabled>
            {st.state === 'lock' ? (
              <Icon name="candado" size={12} />
            ) : (
              <Icon name="coin" size={12} />
            )}{' '}
            {t('ficha.herocard.encargar_a_la_sastreria', { coste: DRESS_GOLD })}
          </button>
          <small class="lock-why">{st.why}</small>
        </>
      )}
      {onDress && st.state !== 'same' && (
        <button class="btn btn-wood dress-go" onClick={() => onDress(draft)}>
          {t('ficha.herocard.probar_gratis_modo_prueba')}
        </button>
      )}
    </div>
  );
}

/** La silueta de cada ranura vacía (un objeto típico, en sombra). */
const SILHOUETTE: Record<Slot, ItemIcon> = {
  arma: 'espada',
  cuerpo: 'coraza',
  complemento: 'amuleto',
};

/**
 * El muñeco del equipo: las tres ranuras (arma, cuerpo, complemento), con lo que lleva o su
 * silueta si están vacías. Tocar una abre lo que cabe en ella del arcón, con lo que cambia cada
 * habilidad («Combate 9 → 11»), y deja quitar lo que lleva.
 */
function GearDoll({
  game,
  hero: h,
  canGear,
  onEquip,
  onUnequip,
  onSuArma,
  start,
  lock,
}: {
  game: GameState;
  hero: Hero;
  canGear: boolean;
  /** Por qué no se le puede cambiar el equipo ahora (está fuera): se ve lo que lleva y esto. */
  lock?: string | null;
  onEquip: (itemId: string) => void;
  onUnequip: (slot: Slot) => void;
  /** Con Beta: vuelve a coger su arma de serie. */
  onSuArma?: (() => void) | undefined;
  /** En la ventana de equipar (U12): la ranura elegida, sin la fila de ranuras y con el retrato. */
  start?: Slot;
}) {
  // Las ranuras con algo mejor en el arcón llevan marca; al abrir, la primera de ellas.
  const better = new Set(upgradesFor(game, h).map((u) => u.slot));
  const [sel, setSel] = useState<Slot | null>(
    start ?? SLOTS.find((x) => better.has(x)) ?? SLOTS.find((x) => !h.worn?.[x]) ?? 'arma',
  );
  const was = sel ? h.worn?.[sel] : undefined;
  const deRanura = sel ? gearInStock(game).filter((it) => slotOf(it) === sel) : [];
  // Con Beta (Armas): las de otras clases y los escudos sin mano libre, en gris y al final.
  const noVale = (it: Item) => {
    const no = noPuede(h, it);
    const a = armaDeObjeto(it);
    return no === 'manos'
      ? t('ficha.arma.sin_mano')
      : no && a
        ? t('ficha.arma.de_clase', { clases: clasesDe(a) })
        : null;
  };
  const fits = deRanura.filter((it) => !noPuede(h, it));
  const otras = deRanura.filter((it) => noPuede(h, it));
  // Con Beta, la ranura del arma nunca está vacía: la suya de serie o los puños.
  const suya = isBeta() && sel === 'arma' && !was ? armaVista(h) : null;
  // Con Beta: lo que gana con cada una; de más a menos, y la mejor para él, resaltada.
  const provs = new Map(
    isBeta()
      ? fits.map((it) => [it.id, provecho(h, it, { fac: game.fac, arbol: game.arbol })] as const)
      : [],
  );
  if (provs.size) fits.sort((a, b) => provs.get(b.id)!.gana - provs.get(a.id)!.gana);
  const mejor = elMejor(fits.map((it) => provs.get(it.id)));
  // El elegido en la rejilla (un toque); debajo sale lo que cambia y «Ponérselo».
  const [pick, setPick] = useState<string | null>(null);
  const picked = fits.find((it) => it.id === pick);
  /** Lo que cambia cada habilidad al ponerse `it` (o quitarse lo de la ranura, sin él). */
  const deltas = (it?: Item) => {
    const keys = new Set([
      ...Object.keys(it?.bonus ?? {}),
      ...Object.keys(was?.bonus ?? {}),
    ]) as Set<SkillId>;
    const after = { ...h.worn, [sel!]: it };
    if (!it) delete after[sel!];
    return [...keys].map((k) => ({
      k,
      now: skill(memberOf(h, game.fac), k),
      then: skill(memberOf({ ...h, worn: after }, game.fac), k),
    }));
  };
  const deltaText = (d: { k: SkillId; now: number; then: number }[]) =>
    d.map((x) => (
      <span key={x.k} class={x.then > x.now ? 'up' : x.then < x.now ? 'down' : ''}>
        {x.k} {x.now} → {x.then}
      </span>
    ));
  // El retrato ya pinta el equipo: antes y con lo elegido puesto (o sin lo de la ranura).
  const after = sel ? { ...h.worn, [sel]: picked } : h.worn;
  if (sel && !picked && after) delete after[sel];
  const preview = start && sel && (
    <div class="equip-prev" aria-hidden="true">
      <span>
        <Portrait
          look={lookOf(h)}
          marks={marksOf(h)}
          frame={heroFrame(h)}
          scale={2}
          alive={false}
        />
        <small>{t('ficha.herocard.ahora')}</small>
      </span>
      {!lock && (
        <>
          <b class="equip-arrow">→</b>
          <span class={picked ? 'is-new' : ''}>
            <Portrait
              look={lookOf(h)}
              marks={marksOf(picked ? { ...h, worn: after } : h)}
              frame={heroFrame(h)}
              scale={2}
              alive={false}
            />
            <small>{picked ? itemName(picked) : t('ficha.herocard.elige_abajo')}</small>
          </span>
        </>
      )}
    </div>
  );
  return (
    <div class="doll">
      {preview}
      <div
        class="doll-slots"
        role="radiogroup"
        aria-label={t('ficha.herocard.equipo')}
        hidden={!!start}
      >
        {SLOTS.map((sl) => {
          const it = h.worn?.[sl];
          return (
            <button
              key={sl}
              role="radio"
              aria-checked={sel === sl}
              aria-label={t('ficha.herocard.ranura', {
                ranura: SLOT_NAMES[sl],
                lleva: !!it,
                objeto: it ? itemName(it) : '',
                mejor: better.has(sl),
              })}
              class={`doll-slot tier-${tierOf(it?.rarity)} ${it ? '' : 'is-empty'} ${sel === sl ? 'is-sel' : ''} ${better.has(sl) ? 'has-better' : ''}`}
              onClick={() => setSel(sel === sl ? null : sl)}
            >
              {it ? (
                <ItemImage {...itemProps(it, SILHOUETTE[sl])} scale={2} />
              ) : (
                // Vacía: su silueta apagada.
                <BufferImage buf={slotIcon(sl, 16)} scale={2} />
              )}
              {it?.plus ? <b class="doll-plus">+{it.plus}</b> : null}
              <small>{SLOT_NAMES[sl]}</small>
            </button>
          );
        })}
      </div>
      {sel && (
        <div class="doll-pick">
          {/* Lo que lleva → lo elegido, lo que cambia y los botones juntos (siempre aquí). */}
          <div class="swap">
            <div class="swap-row">
              <span
                class={`swap-box tier-${tierOf(was?.rarity)} ${was || suya?.serie ? '' : 'is-empty'}`}
                aria-hidden="true"
              >
                {was ? (
                  <ItemImage {...itemProps(was, SILHOUETTE[sel])} scale={2} />
                ) : suya ? (
                  <ArmaDibujo arma={suya.arma} />
                ) : (
                  <BufferImage buf={slotIcon(sel, 16)} scale={2} />
                )}
              </span>
              {picked && (
                <>
                  <span class="swap-arrow" aria-hidden="true">
                    →
                  </span>
                  <span class={`swap-box tier-${tierOf(picked.rarity)}`} aria-hidden="true">
                    <ItemImage {...itemProps(picked)} scale={2} />
                  </span>
                </>
              )}
              <span class={`swap-info tier-${tierOf((picked ?? was)?.rarity)}`}>
                {picked ? (
                  <>
                    <b>{itemName(picked)}</b>
                    <small>
                      <em>{RARITY_NAMES[picked.rarity ?? 0]}</em>
                    </small>
                    {isBeta() ? (
                      <>
                        <CombateCompara
                          game={game}
                          hero={h}
                          despues={after ?? {}}
                          sin={sel === 'arma' ? ['atk', 'every'] : []}
                        />
                        <small class="doll-deltas combate-encargos">
                          <span>{t('ficha.combate.en_los_encargos')}</span>
                          {deltaText(deltas(picked))}
                        </small>
                      </>
                    ) : (
                      <small class="doll-deltas">{deltaText(deltas(picked))}</small>
                    )}
                  </>
                ) : was ? (
                  <>
                    <b>{itemName(was)}</b>
                    <small>
                      <em>{RARITY_NAMES[was.rarity ?? 0]}</em> · {itemEffect(was)}
                    </small>
                    {isBeta() && sel === 'arma' && <ArmaTipo arma={armaVista(h).arma} />}
                  </>
                ) : suya ? (
                  <>
                    <b>{suya.nombre}</b>
                    {suya.serie ? (
                      <ArmaTipo arma={suya.arma} serie />
                    ) : (
                      <small>{t('ficha.arma.sin_texto')}</small>
                    )}
                  </>
                ) : (
                  <small>{t('ficha.herocard.no_lleva_nada', { ranura: SLOT_NAMES[sel] })}</small>
                )}
                {canGear && !picked && fits.length > 0 && (
                  <small class="swap-hint">{t('ficha.herocard.toca_uno_del_arcon')}</small>
                )}
                {lock && <small class="swap-hint">{lock}</small>}
              </span>
            </div>
            {isBeta() && sel === 'arma' && picked && (
              <ArmaCompara game={game} hero={h} it={picked} />
            )}
            {canGear && (was || picked || suya) && (
              <div class="swap-btns">
                {was && (
                  <button class="btn btn-wood" onClick={() => onUnequip(sel)}>
                    {t('ficha.herocard.quitar')}
                  </button>
                )}
                {suya?.serie && (
                  <button class="btn btn-wood" onClick={() => onUnequip('arma')}>
                    {t('ficha.arma.quitar_suya')}
                  </button>
                )}
                {suya && !suya.serie && (
                  <button class="btn btn-wood" onClick={onSuArma}>
                    {t('ficha.arma.suya', { arma: nombreSerie(h) })}
                  </button>
                )}
                {picked && (
                  <button
                    class="btn btn-gold"
                    data-tut="ponerselo"
                    onClick={() => {
                      onEquip(picked.id);
                      setPick(null);
                    }}
                  >
                    {was ? t('ficha.herocard.cambiar') : t('ficha.herocard.ponerselo')}
                  </button>
                )}
              </div>
            )}
          </div>
          {canGear && deRanura.length > 0 && (
            <ItemGrid
              label={t('ficha.herocard.del_arcon', { ranura: SLOT_NAMES[sel].toLowerCase() })}
              tut="equipar"
              entries={[...fits, ...otras].map((it, i) => {
                // Con Beta: si su efecto ya se lo da otra pieza, que lo diga (T2.4).
                const aviso = isBeta() ? avisoPieza(h.worn, sel, it) : null;
                const no = noVale(it);
                const prov = provs.get(it.id);
                return {
                  it,
                  key: it.id,
                  ...(aviso && !no ? { aviso } : {}),
                  ...(no ? { no } : {}),
                  ...(prov ? { prov, mejor: i === mejor } : {}),
                };
              })}
              selected={pick}
              onPick={setPick}
            />
          )}
          {canGear && sel === 'cuerpo' && otras.length > 0 && (
            <p class="row-sub">{t('ficha.arma.dos_manos', { arma: armaVista(h).nombre })}</p>
          )}
          {canGear && !deRanura.length && (
            <span class="row-sub">
              {t('ficha.herocard.en_el_arcon_no', {
                ranura: SLOT_NAMES[sel].toLowerCase(),
                vacio: !game.inventory.length,
              })}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

const ATTRS = [
  ['F', t('ficha.herocard.fuerza')],
  ['D', t('ficha.herocard.destreza')],
  ['M', t('ficha.herocard.mente')],
] as const;

/** El signo de cada rasgo, además del color (V5): * sabe hacer, + le ayuda, − le estorba. */
const SIGN: Record<string, string> = {
  'trait-perk': '* ',
  'trait-pos': '+ ',
  'trait-neg': '− ',
  'trait-mix': '± ',
};

/** Lo que se ha desplegado debajo de los botones: la tarea o el equipo. */
type Open = 'trabajo' | 'equipo' | null;

/**
 * Ficha de un héroe, como hoja desde abajo: retrato y estado; tres botones (su tarea, el
 * equipo y verlo en la taberna); atributos y habilidades; y los rasgos en chapas que se leen
 * con un toque.
 */
export function HeroCard({
  game,
  hero: h,
  candidate,
  onClose,
  from,
  onCloseAll,
  onHire,
  onReject,
  onFire,
  onLocate,
  onAnswer,
  onPayOwed,
  onEquip,
  onUnequip,
  onSuArma,
  onTask,
  onDressAt,
  onDress,
  onFollow,
  onRename,
  onDrink,
  onKit,
  onGesta,
  onArbol,
  habs: habs0,
  joined = false,
  onBar,
}: Props) {
  const [open, setOpen] = useState<Open>(null);
  /** El combate nuevo (Beta): la ficha de combate a la vista (T2.3). */
  const beta = isBeta();
  /** La ventana de equipar, abierta en una ranura (U12). */
  const [equipSlot, setEquipSlot] = useState<Slot | null>(null);
  /** El panel «Habilidades» (R3 4d), abierto. */
  const [habs, setHabs] = useState(!!habs0);
  /** La ropa que se está mirando en «Ropa y colores» (el retrato la enseña). */
  const [draft, setDraft] = useState<Dress>(h.dress ?? {});
  /** Pestaña: la ficha de siempre o «Ropa y colores». */
  const [view, setView] = useState<'ficha' | 'ropa' | 'tacticas'>('ficha');
  const dressing = view === 'ropa';
  // La cámara le sigue mientras se mira la ropa; al cerrar (o al irse la ficha), suelta.
  useEffect(() => {
    if (!dressing) return;
    onFollow?.(true);
    return () => onFollow?.(false);
  }, [dressing]);
  /** Escribiendo un nombre nuevo. */
  const [naming, setNaming] = useState(false);
  /** Rasgo (o habilidad de clase) cuya explicación se ve. */
  const [chip, setChip] = useState<string | null>(null);
  const [history, setHistory] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const canGear = !candidate && (h.status === 'ok' || h.status === 'herido');
  // De encargo o de expedición: se ve lo que lleva, pero no se cambia hasta que vuelva.
  const gearLock =
    !candidate && h.status === 'mision'
      ? t('ficha.herocard.equipo_fuera', {
          nombre: h.name.split(' ')[0]!,
          exp: [...(game.expeditions ?? []), ...(game.compartidas ?? [])].some((e) =>
            e.heroIds.includes(h.id),
          ),
        })
      : null;
  // Equipo olvidado: lo mejor del arcón para sus ranuras (marca en el botón del equipo).
  const ups = candidate ? [] : upgradesFor(game, h);
  const gearHint = ups.length ? gearHintText(h.name.split(' ')[0]!, ups, h, game) : null;
  const m = memberOf(h, game.fac);
  const why = candidate ? canHire(game, h.id) : null;
  const gone = h.status === 'muerto' || h.status === 'desaparecido';
  const maxed = h.lvl >= LEVEL_MAX;
  const title = h.lvl >= MASTER_LEVEL ? 'maestro' : isVet(h) ? 'veterano' : 'no';
  const band = moraleBand(h.morale);
  const moraleK = band === 'animado' ? 'ok' : band === 'normal' ? 'mid' : 'low';
  const perk = PERKS[h.cls];
  const home = !candidate && h.status === 'ok';
  const canTask = home && !!onTask;
  const task = taskLabel(game, h.id);
  const toggle = (o: Open) => setOpen(open === o ? null : o);
  const chips = [
    {
      id: 'perk',
      label: perk.name,
      cls: 'trait-perk',
      desc: t('ficha.herocard.habilidad_de_clase', { desc: perk.desc }),
    },
    ...h.traits.map((t) => ({
      id: t.id,
      label: traitLabel(t, h.sex),
      cls: t.hidden ? 'trait-hidden' : `trait-${TRAIT_INFO[t.id].tone}`,
      desc: t.hidden ? HIDDEN_TRAIT_HINT : rasgoDesc(t),
    })),
  ];
  // Las gestas a medias (Beta): translúcidas; al tocarlas, por dónde va.
  if (beta && !candidate && !gone)
    for (const c of caminos(h))
      chips.push({
        id: `camino-${c.rasgo}`,
        label: TRAIT_INFO[c.rasgo][h.sex],
        cls: `trait-${TRAIT_INFO[c.rasgo].tone} trait-camino`,
        desc: t(`rasgos.gestas.camino.${c.rasgo}`, {
          n: c.n,
          de: c.de,
          con: game.heroes.find((x) => x.id === c.con)?.name.split(' ')[0] ?? '',
        }),
      });
  const shown = chips.find((c) => c.id === chip);

  return (
    <div class="card-backdrop as-sheet" onClick={joined ? undefined : onClose}>
      <article
        class="herocard herosheet"
        role={joined ? 'alertdialog' : undefined}
        onClick={(e) => e.stopPropagation()}
        aria-label={t('ficha.herocard.ficha_de', { nombre: h.name })}
      >
        {!joined && <SheetGrip onDown={onClose} />}
        <SheetBar
          guia={
            joined ? undefined : view === 'tacticas' ? 'tacticas' : dressing ? undefined : 'moral'
          }
          title={
            onRename && !candidate && !naming ? (
              <button
                data-tut="nombre"
                class="linklike rename-btn"
                aria-label={t('ficha.herocard.cambiar_el_nombre_de', { nombre: h.name })}
                onClick={() => setNaming(true)}
              >
                <span class="rename-name">{h.name}</span>
                <span class="rename-pen">
                  <Icon name="lapiz" size={20} />
                </span>
              </button>
            ) : (
              h.name
            )
          }
          back={from ? { label: from, onBack: onClose } : undefined}
          onClose={joined ? undefined : (onCloseAll ?? onClose)}
          closeLabel={t('ficha.herocard.cerrar')}
        />
        {habs && (
          <HeroHabilidades
            hero={h}
            arbol={game.arbol}
            lock={
              !candidate && h.status === 'mision'
                ? t('ficha.habilidades.fuera', { nombre: h.name.split(' ')[0]! })
                : null
            }
            {...(onKit && !candidate ? { onKit } : {})}
            {...(onArbol ? { onArbol } : {})}
            {...(habs0?.ranura ? { ranura: habs0.ranura } : {})}
            onClose={() => setHabs(false)}
          />
        )}
        <div class="qs-scroll">
          <div class="herocard-top is-ficha">
            <span class="con-marca">
              <Portrait
                look={lookOf(dressing ? { ...h, dress: draft } : h)}
                marks={marksOf(h)}
                frame={heroFrame(h)}
                scale={2}
                label={t('ficha.herocard.retrato_de', { nombre: h.name })}
              />
              {!candidate && !gone && <SinArma hero={h} />}
              {beta && !gone && <EtiquetaPoder n={poderDe(h, ctxOf(game))} />}
            </span>
            <div class="herocard-id">
              {naming ? (
                <form
                  class="rename"
                  data-tut="nombre-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = (e.currentTarget.elements.namedItem('name') as HTMLInputElement)
                      .value;
                    if (v.trim()) onRename?.(v);
                    setNaming(false);
                  }}
                >
                  <input
                    name="name"
                    maxLength={24}
                    defaultValue={h.name}
                    autoFocus
                    aria-label={t('ficha.herocard.nombre')}
                  />
                  <button class="btn btn-gold" data-tut="nombre-ok">
                    {t('ficha.herocard.vale')}
                  </button>
                </form>
              ) : null}
              {h.nick && <span class="nick">{tx(h.nick)}</span>}
              <span class="row-sub">
                {t('ficha.herocard.nivel', {
                  clase: CLASS_NAMES[h.cls][h.sex],
                  nivel: h.lvl,
                  titulo: candidate ? 'no' : title,
                  sexo: h.sex,
                })}{' '}
                <Icon name="coin" size={10} />
                {t('ficha.herocard.sem', { prima: candidate, fichaje: h.fee, sueldo: h.salary })}
              </span>
              {!candidate && !gone && (
                <div class="meters">
                  {/* La vida que se guarda: marcas del 50 % (leve) y del 20 % (grave). */}
                  <div
                    class="meter meter-hp"
                    {...help(
                      t('ficha.herocard.vida_ayuda', {
                        estado: healthOf(h),
                        sexo: h.sex,
                        leve: Math.round(HP_LIGHT * 100),
                        grave: Math.round(HP_GRAVE * 100),
                        falta: restText(restHours(game, h)),
                        hay_falta: restHours(game, h) > 0,
                        rinde: Math.round(workFactor(h) * 100),
                      }),
                    )}
                  >
                    <span>{t('ficha.herocard.vida')}</span>
                    <span class="track">
                      <i
                        class={`hp-${healthOf(h)}`}
                        style={{ width: `${Math.round(hpOf(h) * 100)}%` }}
                      />
                      <b style={{ left: `${HP_GRAVE * 100}%` }} />
                      <b style={{ left: `${HP_LIGHT * 100}%` }} />
                    </span>
                    <small>{Math.round(hpOf(h) * 100)}</small>
                  </div>
                  <div
                    class="meter"
                    {...help(
                      t('ficha.herocard.experiencia_al_llegar_a', {
                        xp_per_level: XP_PER_LEVEL,
                        vet_level: VET_LEVEL,
                        maestro: MASTER_LEVEL,
                        max: LEVEL_MAX,
                      }),
                    )}
                  >
                    <span>{t('ficha.herocard.xp')}</span>
                    <span class="track">
                      <i
                        class="xp"
                        style={{ width: `${maxed ? 100 : (h.xp / XP_PER_LEVEL) * 100}%` }}
                      />
                    </span>
                    <small>{maxed ? t('ficha.herocard.nivel_maximo') : h.xp}</small>
                  </div>
                  <div
                    class="meter"
                    {...help(
                      t('ficha.herocard.baja_con_los_viajes', {
                        animo: MORALE_INFO[band].label[h.sex],
                        desc: MORALE_INFO[band].desc,
                      }),
                    )}
                  >
                    <span>{t('ficha.herocard.moral')}</span>
                    <span class="track">
                      <i class={moraleK} style={{ width: `${h.morale}%` }} />
                    </span>
                    <small>{h.morale}</small>
                  </div>
                </div>
              )}
              {/* Lo que le pasa, en su hueco bajo las barras: ahí cabe junto al retrato, y nada se
                  mueve al aparecer. En casa, lo que hace ya lo dice el botón de su tarea. */}
              <div class="herocard-linea">
                {(candidate || h.status !== 'ok') && (
                  <span class={`pill pill-${candidate ? 'candidato' : h.status}`}>
                    {statusLabel(h, candidate, game)}
                  </span>
                )}
              </div>
            </div>
          </div>
          {!candidate && !gone && (
            <Tabs
              label={t('ficha.herocard.ficha_de', { nombre: h.name })}
              value={view}
              onChange={(v) => {
                if (v === 'ropa' && !dressing) setDraft(h.dress ?? {});
                setView(v);
              }}
              tabs={[
                { id: 'ficha', label: t('ficha.herocard.ficha'), icon: 'heroe' },
                { id: 'ropa', label: t('ficha.herocard.ropa_y_colores'), icon: 'tijeras' },
                // T4.5: lo que lleva a la pelea y sus tácticas (con Beta).
                ...(beta
                  ? [
                      {
                        id: 'tacticas' as const,
                        label: t('ficha.tacticas.pestana'),
                        icon: 'espadas' as const,
                      },
                    ]
                  : []),
              ]}
            />
          )}
          {joined ? (
            <p class="quote">{t('expediciones.joiner.texto', { nombre: h.name })}</p>
          ) : (
            candidate && <p class="quote">{tx(h.quote)}</p>
          )}
          {dressing && (
            <DressMenu
              game={game}
              hero={h}
              draft={draft}
              setDraft={setDraft}
              onDressAt={onDressAt}
              onDress={onDress}
            />
          )}
          {view === 'tacticas' && <HeroTacticas hero={h} arbol={game.arbol} onKit={onKit} />}
          {view === 'ficha' && (
            <>
              {h.request && !candidate && (
                <div
                  class="request"
                  role="status"
                  {...help(
                    h.request === 'cache'
                      ? t('ficha.herocard.nivel_ya_no_soy', {
                          nivel: h.cacheAt ?? h.lvl,
                          moral: CACHE_OWED_MORALE,
                        })
                      : t('ficha.herocard.con_lo_que_me', { dias: REFUSE_GRUDGE.days }),
                  )}
                >
                  <span>
                    <b>
                      {h.request === 'cache'
                        ? t('ficha.herocard.pide_su_cache_de', {
                            titulo: (h.cacheAt ?? h.lvl) >= MASTER_LEVEL ? 'maestro' : 'veterano',
                            sexo: h.sex,
                          })
                        : t('ficha.herocard.pide_un_aumento')}
                    </b>
                    {t('ficha.herocard.por_semana', { oro: requestAmount(h) })}
                  </span>
                  <div class="herocard-actions">
                    <button class="btn btn-gold" onClick={() => onAnswer(true)}>
                      <Icon name="coin" size={12} />{' '}
                      {t('ficha.herocard.sem_2', { sueldo: h.salary + requestAmount(h) })}
                    </button>
                    <button class="btn btn-wood" onClick={() => onAnswer(false)}>
                      {t('ficha.herocard.no')}
                    </button>
                  </div>
                </div>
              )}

              {!candidate &&
                !gone &&
                onGesta &&
                h.gestas?.espera?.map((g) => (
                  <EligeGesta key={g.id} hero={h} gesta={g} onElige={(q) => onGesta(g.id, q)} />
                ))}
              {!candidate && !gone && !!h.owed && (
                <div
                  class="request"
                  role="status"
                  {...help(t('ficha.herocard.debe_cache_ayuda', { oro: h.owed }))}
                >
                  <span class="room-bad">
                    <b>{t('ficha.herocard.debe_cache', { moral: CACHE_OWED_MORALE })}</b>
                  </span>
                  <div class="herocard-actions">
                    <button class="btn btn-gold" onClick={onPayOwed}>
                      <Icon name="coin" size={12} />{' '}
                      {t('ficha.herocard.pagar_cache', { sueldo: h.salary + h.owed })}
                    </button>
                  </div>
                </div>
              )}
              {!candidate && !gone && h.grudge && h.grudge.until > game.day && (
                <p class="row-sub room-bad" {...help(t('ficha.herocard.le_negaste_lo_que'))}>
                  {t('ficha.herocard.resentido', {
                    sexo: h.sex,
                    tope: h.grudge.cap,
                    dias: h.grudge.until - game.day,
                  })}
                </p>
              )}
              {!candidate && !gone && h.veil && h.veil > game.day && (
                <p class="row-sub room-bad" {...help(t('ficha.herocard.volvio_de_entre_los'))}>
                  {t('ficha.herocard.vuelto_del_velo_moral', {
                    veil_cap: VEIL_CAP,
                    dias: h.veil - game.day,
                  })}
                </p>
              )}
              {!candidate && !gone && h.vetSnub && (
                <p class="row-sub room-bad">{t('ficha.herocard.quiere_dormir_en_el')}</p>
              )}
              {!candidate && !gone && (
                <div class="acts">
                  {canTask && (
                    <button
                      class={`act ${task !== t('ficha.crew.descansa') ? 'on' : ''}`}
                      aria-expanded={open === 'trabajo'}
                      aria-label={t('ficha.herocard.tarea', { tarea: task })}
                      {...help(
                        t('ficha.herocard.mientras_esta_en_casa', {
                          guard_bonus: GUARD_BONUS,
                        }),
                      )}
                      onClick={() => toggle('trabajo')}
                    >
                      <Icon name={h.guard ? 'escudo' : 'martillo'} size={18} />
                      <span class="act-label">{task}</span>
                    </button>
                  )}
                  {onDrink && canDrink(game, h.id) && (
                    <button
                      class="act"
                      {...help(
                        t('ficha.herocard.pocion_ayuda', { pct: Math.round(EXP_POTION_HP * 100) }),
                      )}
                      onClick={onDrink}
                    >
                      <PotionIcon />
                      <span class="act-label">
                        {t('ficha.herocard.pocion', { n: game.potions ?? 0 })}
                      </span>
                    </button>
                  )}
                  <button
                    class="act"
                    onClick={onLocate}
                    {...help(t('ficha.herocard.ver_donde_esta_en'))}
                  >
                    <Icon name="home" size={18} />
                    {t('ficha.herocard.buscar')}
                  </button>
                </div>
              )}
              {/* El equipo, a la vista (U12): tres casillas que abren la ventana de equipar. */}
              {!candidate && !gone && (
                <div
                  class="gear-row"
                  data-tut="equipo"
                  {...(gearHint && !beta ? help(gearHint) : {})}
                  role="group"
                  aria-label={t('ficha.herocard.equipo')}
                >
                  {SLOTS.map((sl) => {
                    const it = h.worn?.[sl];
                    const better = ups.some((u) => u.slot === sl);
                    if (beta)
                      return (
                        <CasillaEquipo
                          key={sl}
                          hero={h}
                          slot={sl}
                          mejor={better}
                          nota={gearHint}
                          onOpen={() => setEquipSlot(sl)}
                        />
                      );
                    return (
                      <button
                        key={sl}
                        data-tut={`equipo-${sl}`}
                        class={`doll-slot gear-cell tier-${tierOf(it?.rarity)} ${it ? '' : 'is-empty'} ${better ? 'has-better' : ''}`}
                        aria-label={t('ficha.herocard.ranura', {
                          ranura: SLOT_NAMES[sl],
                          lleva: !!it,
                          objeto: it ? itemName(it) : '',
                          mejor: better,
                        })}
                        onClick={() => setEquipSlot(sl)}
                      >
                        {it ? (
                          <ItemImage {...itemProps(it, SILHOUETTE[sl])} scale={2} />
                        ) : (
                          <BufferImage buf={slotIcon(sl, 16)} scale={2} />
                        )}
                        <b>{it ? itemName(it) : SLOT_NAMES[sl]}</b>
                        <small>{it ? itemEffect(it, true) : t('ficha.herocard.vacio')}</small>
                        {better && <span class="gear-better">{t('ficha.herocard.mejor')}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
              {gearLock && <p class="row-sub gear-lock">{gearLock}</p>}
              {enTaller(game, h.id).map((c) => (
                <p key={c.id} class="row-sub gear-lock">
                  {t('talleres.templar.en_taller', {
                    objeto: itemName(c.item!),
                    listo: !!c.ready,
                  })}
                </p>
              ))}
              {open === 'trabajo' && canTask && (
                <TaskSelect game={game} who={h.id} name={h.name} onTask={(_, t) => onTask!(t)} />
              )}
              {equipSlot && (
                <div class="equip-scrim" onClick={() => setEquipSlot(null)}>
                  <div
                    class="equip-pop"
                    role="dialog"
                    aria-label={t('ficha.herocard.equipar_ranura', {
                      ranura: SLOT_NAMES[equipSlot],
                      nombre: h.name,
                    })}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h4>
                      {t('ficha.herocard.equipar_ranura', {
                        ranura: SLOT_NAMES[equipSlot],
                        nombre: h.name.split(' ')[0]!,
                      })}
                      {beta && <LeyendaEquipo />}
                      <button
                        class="btn-icon"
                        data-tut="cerrar"
                        aria-label={t('ficha.herocard.cerrar')}
                        onClick={() => setEquipSlot(null)}
                      >
                        <Icon name="close" size={10} />
                      </button>
                    </h4>
                    <GearDoll
                      key={equipSlot}
                      game={game}
                      hero={h}
                      canGear={canGear}
                      lock={gearLock}
                      start={equipSlot}
                      onEquip={(id) => {
                        onEquip(id);
                        setEquipSlot(null);
                      }}
                      onUnequip={(sl) => {
                        onUnequip(sl);
                        setEquipSlot(null);
                      }}
                      onSuArma={
                        onSuArma &&
                        (() => {
                          onSuArma();
                          setEquipSlot(null);
                        })
                      }
                    />
                  </div>
                </div>
              )}

              <div class="attrs">
                {ATTRS.map(([k, label]) => (
                  <div key={k} class="attr">
                    <b>{attr(m, k)}</b>
                    <small>{label}</small>
                    {beta && <i class="attr-sirve">{sirveTexto(h, k)}</i>}
                  </div>
                ))}
              </div>
              {beta && <CombateFicha game={game} hero={h} />}
              {beta && <HeroKit hero={h} arbol={game.arbol} onOpen={() => setHabs(true)} />}
              {beta && (
                <h4 class="ficha-sec">
                  {t('ficha.combate.encargos')} <small>· {t('ficha.combate.encargos_sub')}</small>
                </h4>
              )}
              <div class={`skills ${beta ? 'is-small' : ''}`}>
                {(beta ? SKILLS.filter((s) => s !== 'Combate') : SKILLS).map((s) => (
                  <span key={s} class="skill">
                    <span>{s}</span>
                    <b>{skill(m, s)}</b>
                  </span>
                ))}
              </div>
              {beta && (
                <p class="trait-legend">
                  {t('ficha.combate.habilidades_pelea', {
                    golpe: numero(FICHA.tabla.Combate),
                    vida: numero(FICHA.tabla.Supervivencia),
                    mente: numero(FICHA.tabla.Arcano * 100),
                    critico: numero(FICHA.tabla.Trampas * 100),
                  })}
                </p>
              )}
              <div class="chips">
                {chips.map((c) => (
                  <button
                    key={c.id}
                    class={`trait ${c.cls}`}
                    aria-pressed={chip === c.id}
                    onClick={() => setChip(chip === c.id ? null : c.id)}
                  >
                    {SIGN[c.cls] ?? ''}
                    {c.label}
                  </button>
                ))}
              </div>
              {chips.length > 0 && !shown && (
                <p class="trait-legend">{t('ficha.herocard.leyenda_rasgos')}</p>
              )}
              {shown && (
                <p class="chip-desc" role="status">
                  <b>{shown.label}.</b> {shown.desc}
                </p>
              )}
              {history && h.history.length > 0 && (
                <ul class="hist">
                  {h.history.map((x, i) => (
                    <li key={i}>{tx(x)}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
        {dressing ? null : confirm ? (
          <div class="confirm">
            <span>{t('ficha.herocard.despedir_a_se_va', { nombre: h.name })}</span>
            <div class="herocard-actions">
              <button class="btn btn-red" onClick={onFire}>
                {t('ficha.herocard.si_despedir')}
              </button>
              <button class="btn btn-wood" onClick={() => setConfirm(false)}>
                {t('ficha.herocard.no')}
              </button>
            </div>
          </div>
        ) : (
          <div class={`herocard-actions ${joined ? 'is-joined' : ''}`}>
            {candidate && (
              <button class="btn btn-gold" {...apagado(why)} onClick={onHire}>
                <Icon name="coin" size={14} /> {t('ficha.herocard.contratar', { paga: h.fee })}
              </button>
            )}
            {joined && why && onBar && (
              <button class="btn btn-wood" onClick={onBar}>
                {t('expediciones.joiner.barra')}
              </button>
            )}
            {candidate && onReject && (
              <button
                class="btn btn-wood"
                {...help(
                  t(joined ? 'expediciones.joiner.que_se_vaya' : 'ficha.herocard.rechazar_ayuda'),
                )}
                onClick={onReject}
              >
                {t(joined ? 'expediciones.joiner.que_se_vaya' : 'ficha.herocard.rechazar')}
              </button>
            )}
            {candidate && !joined && (
              <button class="btn btn-wood" onClick={onLocate}>
                <Icon name="home" size={14} /> {t('ficha.herocard.ver')}
              </button>
            )}
            {!candidate && h.history.length > 0 && (
              <button
                class="btn btn-wood"
                aria-expanded={history}
                onClick={() => setHistory(!history)}
              >
                <Icon name="historia" size={14} /> {t('ficha.herocard.historia')}
              </button>
            )}
            {home && (
              <button class="btn btn-wood" onClick={() => setConfirm(true)}>
                <Icon name="papelera" size={14} /> {t('ficha.herocard.despedir')}
              </button>
            )}
          </div>
        )}
        <Why why={why} />
      </article>
    </div>
  );
}
