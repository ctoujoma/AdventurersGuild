/**
 * La ficha de combate en la interfaz (T2.3, solo con Beta; maquetas aprobadas en
 * `docs/maquetas/combate-ficha/`): el bloque «En combate» de la ficha del héroe con de dónde sale
 * cada cifra, la comparación al equipar, lo que da cada pieza en la pelea (arcón) y el texto del
 * consejo. Las cuentas son de `core/fichaVista.ts`; aquí solo se escriben.
 */
import { useState } from 'preact/hooks';
import type { FichaCtx } from '../core/ficha';
import {
  CIFRAS,
  atributoSirve,
  comparar,
  desglose,
  fichaVisible,
  num,
  piezaDa,
  poderDe,
  quitaDe,
  repetidos,
  subeEnPelea,
  ventajas,
  type Cifra,
  type Parte,
  type Repetido,
} from '../core/fichaVista';
import { RESPUESTA } from '../core/clases';
import {
  DESPIERTA,
  TOPE_LEYENDA,
  despierto,
  suDespertar,
  type DespiertaId,
  type Poder,
} from '../core/despertar';
import { AREA } from '../core/movimientos';
import { isBeta } from '../core/motor/beta';
import { RITMO } from '../core/combat';
import { ABILITIES, HEAL, MISS } from '../core/fight';
import { SLOTS, type Gear, type Slot } from '../core/gear';
import type { GameState, Hero, Item, ItemPerk } from '../core/model';
import type { AttrId } from '../core/party';
import { CLASS_NAMES } from '../data/labels';
import { itemName, perkName, perkText } from '../data/items';
import { list, numero, t } from '../textos';
import { Icon } from './icons';
import { CifraIcono } from './PiezaCifras';
import { segundos } from './textosHab';

/** Decimales con que se enseña cada cifra (la duda 2: con un decimal). */
const DEC: Record<Cifra, number> = {
  max: 0,
  atk: 1,
  def: 1,
  every: 1,
  dodge: 0,
  crit: 0,
  mind: 1,
  cool: 1,
};
/** Las que se enseñan en %. */
const PCT: Partial<Record<Cifra, true>> = { dodge: true, crit: true };

/** El contexto de la ficha en la partida (la armería de la casa). */
export const ctxOf = (game: Pick<GameState, 'fac' | 'arbol'>): FichaCtx => ({
  fac: game.fac,
  arbol: game.arbol,
});

type F = ReturnType<typeof fichaVisible>;

/** La recarga de su habilidad (segundos de verdad), con la Mente. */
const recarga = (f: F) => (ABILITIES[f.ability].every / f.mind) * RITMO;

/** Una cifra tal como se enseña (sin unidad). */
export function cifraNum(c: Cifra, f: F): string {
  if (c === 'mind') return numero(recarga(f), DEC.mind);
  const v = num(f, c);
  return numero(PCT[c] ? v * 100 : v, DEC[c]);
}

/** La cifra grande de una casilla, con su unidad. */
export const cifraValor = (c: Cifra, f: F) => t(`ficha.combate.valor.${c}`, { n: cifraNum(c, f) });

/** El nombre de una cifra (la de la habilidad, el de su habilidad). */
export const cifraNombre = (c: Cifra, f: F) =>
  c === 'mind' ? ABILITIES[f.ability].name : t(`ficha.combate.cifra.${c}`);

/** Lo pequeño de debajo de una casilla. */
export function cifraNota(c: Cifra, f: F): string {
  if (c === 'def') return t('ficha.combate.nota.def', { n: Math.round(quitaDe(f.def) * 100) });
  if (c === 'every') return t('ficha.combate.nota.every');
  if (c === 'cool' && f.first) return t('ficha.combate.nota.cool_alerta');
  if (c !== 'mind') return '';
  const ab = f.ability;
  const fuerza = (k: number) => numero(f.atk * k * f.mind, 0);
  if (ab === 'curar')
    return t('ficha.combate.habilidad_nota.curar', { n: Math.round(HEAL * f.mind * 100) });
  if (ab === 'punalada') return t('ficha.combate.habilidad_nota.punalada', { n: fuerza(3) });
  if (ab === 'bola') return t('ficha.combate.habilidad_nota.bola', { n: fuerza(1.4) });
  if (ab === 'andanada') return t('ficha.combate.habilidad_nota.andanada', { n: fuerza(1.1) });
  return t('ficha.combate.habilidad_nota.provocar');
}

/** Lo que suma una parte, con signo y unidad (la Mente, en %). */
function sumaTexto(c: Cifra, v: number, signo: boolean): string {
  const pct = PCT[c] || c === 'mind';
  const x = pct ? v * 100 : v;
  const dec = pct ? (Math.abs(x) < 1 ? 1 : 0) : DEC[c] || (c === 'max' ? 0 : 1);
  return t(`ficha.combate.suma.${c}`, { n: numero(x, dec, signo) });
}

/** Si una parte se ve (no se queda en cero al redondear). */
function seVe(c: Cifra, v: number): boolean {
  const pct = PCT[c] || c === 'mind';
  const x = Math.abs(pct ? v * 100 : v);
  const dec = pct ? 1 : DEC[c];
  return Math.round(x * 10 ** dec) > 0;
}

/** Una parte de «de dónde sale»: «+2,4 por su Fuerza (6)», «5 de clériga». */
export function parteTexto(c: Cifra, p: Parte, h: Pick<Hero, 'cls' | 'sex'>, primera: boolean) {
  const v = sumaTexto(c, p.v, !primera);
  const fu = p.fuente;
  if (fu.k === 'clase')
    return t('ficha.combate.fuente.clase', { v, clase: CLASS_NAMES[h.cls][h.sex].toLowerCase() });
  if (fu.k === 'attr')
    return t('ficha.combate.fuente.attr', {
      v,
      atributo: t(`etiquetas.atributos.${fu.a}`),
      n: fu.n,
    });
  if (fu.k === 'nivel') return t('ficha.combate.fuente.nivel', { v, n: fu.n });
  if (fu.k === 'rasgos') return t('ficha.combate.fuente.rasgos', { v });
  if (fu.k === 'armeria') return t('ficha.combate.fuente.armeria', { v });
  return t('ficha.combate.fuente.pieza', { v, objeto: itemName(fu.item) });
}

/** Las partes que se ven de una cifra, ya escritas y juntas con « · ». */
export function partesTexto(c: Cifra, partes: Parte[], h: Pick<Hero, 'cls' | 'sex'>): string {
  const vis = partes.filter((p) => seVe(c, p.v));
  return vis.map((p) => parteTexto(c, p, h, p.fuente.k === 'clase')).join(' · ');
}

/**
 * La explicación de una cifra tocada: la cifra, de dónde sale (en palabras y sumas, nunca la
 * fórmula) y qué es.
 */
export function explicaCifra(
  c: Cifra,
  h: Hero,
  f: F,
  partes: Parte[],
): { titulo: string; texto: string } {
  const titulo = `${cifraNombre(c, f)} ${cifraValor(c, f)}.`;
  if (c === 'mind') {
    const ab = ABILITIES[f.ability];
    const mente = partesTexto(
      'mind',
      partes.filter((p) => p.fuente.k !== 'clase'),
      h,
    );
    const hace = t('ficha.combate.habilidad', {
      texto: ab.text,
      nota: cifraNota('mind', f),
      s: numero(recarga(f), 1),
    });
    const mas = mente
      ? t('ficha.combate.habilidad_mente', { partes: mente, mas: f.mind >= 1 })
      : '';
    return { titulo: `${ab.name}.`, texto: mas ? `${hace} ${mas}` : hace };
  }
  const porque =
    c === 'def'
      ? t('ficha.combate.porque.def', { n: Math.round(quitaDe(f.def) * 100) })
      : c === 'dodge'
        ? t('ficha.combate.porque.dodge', { fallo: Math.round(MISS * 100) })
        : c === 'crit'
          ? t('ficha.combate.porque.crit', {
              mult: numero(RESPUESTA.critico, 1),
              azar: Math.round(f.azar * 100),
            })
          : c === 'cool' && f.first
            ? t('ficha.combate.porque.cool_alerta')
            : t(`ficha.combate.porque.${c}`);
  const de = partesTexto(c, partes, h);
  return { titulo, texto: de ? `${de}. ${porque}` : porque };
}

/** Bajo cada atributo, para qué le sirve en la pelea («vida y golpe»). */
export function sirveTexto(h: Pick<Hero, 'cls'>, a: AttrId): string {
  const cura = h.cls === 'clerigo';
  return list(
    atributoSirve(h.cls)[a].map((c) =>
      c === 'mind' && cura ? t('ficha.combate.sirve.mind_curar') : t(`ficha.combate.sirve.${c}`),
    ),
  );
}

/** La línea de una ventaja: «★ Bloqueo: … (Coraza abollada)». */
export function VentajaLinea({ perk, item }: { perk: ItemPerk; item?: Item }) {
  return (
    <p class="ficha-ventaja">
      <Icon name="star" size={10} /> <b>{perkName(perk)}:</b> {perkText(perk)}
      {item && <small> {t('ficha.combate.ventaja_de', { objeto: itemName(item) })}</small>}
    </p>
  );
}

/**
 * El bloque «En combate» de la ficha (a): ocho casillas con las cifras de la pelea; la tocada dice
 * de dónde sale; debajo, sus ventajas con su efecto y la pieza que la da.
 */
export function CombateFicha({ game, hero: h }: { game: GameState; hero: Hero }) {
  const [sel, setSel] = useState<Cifra | null>(null);
  const ctx = ctxOf(game);
  const f = fichaVisible(h, h.worn, ctx);
  const d = desglose(h, h.worn, ctx);
  const shown = sel ? explicaCifra(sel, h, f, d[sel]) : null;
  return (
    <section class="ficha-combate" aria-label={t('ficha.combate.titulo')}>
      <h4 class="ficha-sec">
        {t('ficha.combate.titulo')} <small>· {t('ficha.combate.sub')}</small>
      </h4>
      <div class="combate-grid" role="group" aria-label={t('ficha.combate.titulo')}>
        {CIFRAS.map((c) => {
          const nota = cifraNota(c, f);
          return (
            <button
              key={c}
              class={`combate-cifra ${sel === c ? 'is-sel' : ''}`}
              aria-pressed={sel === c}
              onClick={() => setSel(sel === c ? null : c)}
            >
              <b>{cifraValor(c, f)}</b>
              <small>{cifraNombre(c, f)}</small>
              {nota && <i>{nota}</i>}
            </button>
          );
        })}
      </div>
      {shown && (
        <p class="chip-desc" role="status">
          <b>{shown.titulo}</b> {shown.texto}
        </p>
      )}
      {ventajas(h.worn).map((v) => (
        <VentajaLinea key={v.perk} perk={v.perk} item={v.item} />
      ))}
      {SLOTS.map((s) => {
        const it = h.worn?.[s];
        return it && despierto(it) && <DespiertaLinea key={s} it={it} de />;
      })}
    </section>
  );
}

/** La frase de lo que gana al cambiar de equipo (b): «Aguanta un 22 % más · pega igual». */
export function fraseCambio(aguante: number, pegada: number): { texto: string; tono: string } {
  const lado = (x: number) => (x >= 0.005 ? 'mas' : x <= -0.005 ? 'menos' : 'igual');
  const a = lado(aguante);
  const p = lado(pegada);
  const texto = t('ficha.combate.frase', {
    aguanta: a,
    a: Math.round(Math.abs(aguante) * 100),
    pega: p,
    p: Math.round(Math.abs(pegada) * 100),
  });
  const up = a === 'mas' || p === 'mas';
  const down = a === 'menos' || p === 'menos';
  return { texto, tono: up && !down ? 'up' : down && !up ? 'down' : up ? 'mix' : '' };
}

/** El poder de una legendaria despierta, con sus cifras (`core/despertar.ts`). */
export function despiertaTexto(id: DespiertaId): string {
  const { n = 0, solo = 0, s = 0 }: Poder = DESPIERTA[id];
  const pct = (x: number) => numero(x * 100, 1);
  return t(`objetos.despertar.${id}.hace`, {
    n: pct(n),
    solo: pct(solo),
    veces: numero(n, 1),
    s: segundos(s),
    marca: pct(RESPUESTA.mark),
    flojo: pct(1 - AREA.flojo.x),
  });
}

/** «★ Derrumbe: …» de una legendaria; si aún no ha llegado a +5, que ahí despierta. */
export function DespiertaLinea({ it, de }: { it: Item; de?: boolean }) {
  const id = suDespertar(it);
  if (!id || !isBeta()) return null;
  const ya = !!despierto(it);
  return (
    <p class={`ficha-ventaja ficha-despierta ${ya ? 'is-ya' : ''}`}>
      <Icon name="star" size={10} />{' '}
      {!ya && <small>{t('objetos.despertar.falta', { n: TOPE_LEYENDA })} · </small>}
      <b>{t(`objetos.despertar.${id}.nombre`)}:</b> {despiertaTexto(id)}
      {de && <small> {t('ficha.combate.ventaja_de', { objeto: itemName(it) })}</small>}
    </p>
  );
}

/** El aviso de que una pieza trae un efecto que ya le da otra (T2.4): «Ya lleva Bloqueo (…)». */
export const repetidoTexto = (r: Repetido) =>
  t('ficha.combate.no_se_suma', { efecto: perkName(r.perk), objeto: itemName(r.ya) });

/** El aviso de una pieza del arcón para quien la llevaría en `slot` (o null si no repite). */
export function avisoPieza(worn: Gear | undefined, slot: Slot, it: Item): string | null {
  const r = repetidos(worn, { ...worn, [slot]: it })[0];
  return r ? repetidoTexto(r) : null;
}

/**
 * Al equipar (b): la frase de lo que gana en la pelea y solo las cifras que cambian, antes →
 * después (en verde o en rojo), y las ventajas que gana o pierde.
 */
export function CombateCompara({
  game,
  hero: h,
  despues,
  sin = [],
}: {
  game: GameState;
  hero: Hero;
  despues: Gear;
  /** Las cifras que ya se dicen al lado (el arma: su golpe y su ritmo). */
  sin?: readonly Cifra[];
}) {
  const ctx = ctxOf(game);
  const cmp = comparar(h, h.worn, despues, ctx);
  const a = fichaVisible(h, h.worn, ctx);
  const b = fichaVisible(h, despues, ctx);
  const frase = fraseCambio(cmp.aguante, cmp.pegada);
  const poder = [poderDe(h, ctx), poderDe(h, ctx, despues)] as const;
  // Más es mejor salvo en el ritmo y el primer golpe (segundos: menos es más rápido).
  const mejor = (c: Cifra, x: number, y: number) => (c === 'every' || c === 'cool' ? y < x : y > x);
  return (
    <div class="combate-cmp">
      <p class={`combate-frase ${frase.tono}`}>{frase.texto}</p>
      {poder[0] !== poder[1] && (
        <span class={`combate-row ${poder[1] > poder[0] ? 'up' : 'down'}`}>
          <span>{t('ficha.poder.nombre')}</span>
          <b>{t('ficha.combate.cambio', { antes: numero(poder[0]), despues: numero(poder[1]) })}</b>
        </span>
      )}
      {cmp.cambios
        .filter((x) => !sin.includes(x.c))
        .map((x) => {
          const up = mejor(x.c, valorDe(x.c, a), valorDe(x.c, b));
          return (
            <span key={x.c} class={`combate-row ${up ? 'up' : 'down'}`}>
              <span>{cifraNombre(x.c, a)}</span>
              <b>
                {t('ficha.combate.cambio', {
                  antes: cifraValor(x.c, a),
                  despues: cifraValor(x.c, b),
                })}
              </b>
            </span>
          );
        })}
      {cmp.gana.map((p) => (
        <span key={p} class="combate-row up">
          <span>
            <Icon name="star" size={10} /> {perkName(p)}
          </span>
          <b>{t('ficha.combate.gana_ventaja')}</b>
        </span>
      ))}
      {cmp.pierde.map((p) => (
        <span key={p} class="combate-row down">
          <span>
            <Icon name="star" size={10} /> {perkName(p)}
          </span>
          <b>{t('ficha.combate.pierde_ventaja')}</b>
        </span>
      ))}
      {repetidos(h.worn, despues).map((r) => (
        <small key={r.perk} class="combate-aviso">
          <Icon name="star" size={10} /> {repetidoTexto(r)}
        </small>
      ))}
    </div>
  );
}
const valorDe = (k: Cifra, f: F) => (k === 'mind' ? -recarga(f) : num(f, k));

/** Las cifras de una casilla de equipo (c): dos como mucho; sin cifras, su ventaja. */
export function chapasPelea(it: Item): ({ k: Cifra; n: string } | { k: 'perk'; n: string })[] {
  const da = piezaDa(it);
  // Lo que viene de su ventaja ya lo dice la estrella (o su nombre, si no da nada más).
  const sin = it.perk ? piezaDa({ ...it, perk: undefined }) : da;
  const orden: Cifra[] = ['atk', 'def', 'max', 'crit', 'mind', 'dodge', 'every'];
  const out = orden
    .filter((k) => da[k] !== undefined && da[k] === sin[k] && seVe(k, da[k]!))
    .slice(0, 2)
    .map((k) => ({ k, n: chapaNum(k, da[k]!) }));
  if (!out.length && it.perk) return [{ k: 'perk', n: perkName(it.perk).toUpperCase() }];
  return out;
}
/** Lo que se dice de una pieza (el primer golpe de la Alerta ya lo dice su ventaja). */
const EN_PIEZA = CIFRAS.filter((k) => k !== 'cool');
const chapaNum = (k: Cifra, v: number) =>
  PCT[k] || k === 'mind'
    ? t('ficha.combate.pct_corto', { n: numero(v * 100, 0) })
    : numero(v, k === 'max' ? 0 : 1);

/**
 * Lo que da una pieza en la pelea, en su recuadro del arcón (c): una línea por cifra (con su
 * icono), su ventaja y, si no da nada más que su ventaja, que lo diga.
 */
export function PiezaPelea({ it }: { it: Item }) {
  const da = piezaDa(it);
  const filas = EN_PIEZA.filter((k) => da[k] !== undefined && seVe(k, da[k]!));
  return (
    <div class="item-tip-stats pieza-pelea">
      {filas.map((k) => (
        <span key={k}>
          <CifraIcono k={k} size={16} />{' '}
          {t(`ficha.combate.pieza.${k}`, {
            n: PCT[k] || k === 'mind' ? numero(da[k]! * 100, 0, true) : numero(da[k]!, 1, true),
          })}
        </span>
      ))}
      {it.perk && (
        <span>
          <Icon name="star" size={12} /> <b>{perkName(it.perk)}:</b> {perkText(it.perk)}
        </span>
      )}
      <DespiertaLinea it={it} />
      {it.perk && !filas.length && <small>{t('ficha.combate.pieza_ventaja_sola')}</small>}
    </div>
  );
}

/** El entreno (con Beta): lo que da en la pelea un punto más de un atributo. */
export function entrenoTexto(h: Hero, a: AttrId, game: Pick<GameState, 'fac'>): string {
  const sube = subeEnPelea(h, a, ctxOf(game));
  const partes = (Object.keys(sube) as Cifra[]).map((k) =>
    t(`ficha.combate.pieza.${k}`, {
      n:
        PCT[k] || k === 'mind'
          ? numero(sube[k]! * 100, 0, true)
          : numero(sube[k]!, k === 'max' ? 0 : DEC[k], true),
    }),
  );
  return partes.length
    ? t('ficha.combate.entreno', { gana: list(partes) })
    : t('ficha.combate.entreno_nada');
}

/** Lo que da una pieza en la pelea, en una línea corta (las casillas de la ficha). */
export function piezaResumen(it: Item): string {
  const da = piezaDa(it);
  const partes = EN_PIEZA.filter((k) => da[k] !== undefined && seVe(k, da[k]!)).map((k) =>
    t(`ficha.combate.pieza.${k}`, {
      n: PCT[k] || k === 'mind' ? numero(da[k]! * 100, 0, true) : numero(da[k]!, 1, true),
    }),
  );
  if (it.perk) partes.push(`★ ${perkName(it.perk)}`);
  return partes.join(' · ');
}

/** Lo que gana una pieza al pasar de `a` a `b` (el taller): cada cifra que cambia, escrita. */
export function piezaGana(a: Item, b: Item): { k: Cifra; texto: string }[] {
  const de = piezaDa(a);
  const da = piezaDa(b);
  return EN_PIEZA.flatMap((k) => {
    const v = (da[k] ?? 0) - (de[k] ?? 0);
    if (!seVe(k, v)) return [];
    const pct = PCT[k] || k === 'mind';
    return [
      {
        k,
        texto: t(`ficha.combate.pieza.${k}`, {
          n: pct ? numero(v * 100, 0, true) : numero(v, 1, true),
        }),
      },
    ];
  });
}

/** Lo que se enseña el orden del primer golpe al empezar la pelea (s de pelea; la duda 7). */
export const ORDEN_DURA = 3;

/**
 * El orden del primer golpe de los nuestros (e): cada uno con su puesto y cuándo pega, por lo que
 * le falta al empezar (`cool`, de su Destreza; con Alerta, 0). Y quién pega al instante (Alerta).
 */
export function ordenPrimerGolpe(heroes: readonly { id: string; cool: number }[]): {
  orden: Map<string, { n: number; s: number }>;
  alerta: string[];
} {
  const xs = [...heroes].sort((a, b) => a.cool - b.cool || a.id.localeCompare(b.id));
  return {
    orden: new Map(xs.map((u, i) => [u.id, { n: i + 1, s: u.cool }])),
    alerta: xs.filter((u) => u.cool <= 0).map((u) => u.id),
  };
}

/** La chapa del orden en una tarjeta: «1º 0,5 s». */
export const ordenTexto = (o: { n: number; s: number }) =>
  t('ficha.combate.orden', { n: o.n, s: numero(o.s, 1) });
