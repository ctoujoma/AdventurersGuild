/**
 * El entrenamiento (`core/entreno.ts`): el tutorial del combate. La pelea de siempre, con las notas de Fausto:
 * en cada paso se para hasta que se hace lo que pide, y luego se acaba sola o a mano. No toca la partida.
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import { peleaEntreno } from '../core/entreno';
import { alive } from '../core/fight';
import { t } from '../textos';
import { BossFight, type Tutor } from './BossFight';
import { faustoLook, Speaker, Typed, VOICE, type Mood } from './Speaker';

type PasoId = 'blanco' | 'especial' | 'parar' | 'ficha' | 'arrastra' | 'libre';

/** Lo que suelta al acertar, sin parar la pelea (`peleas.entreno.bravo`). */
const BRAVO: readonly PasoId[] = ['especial', 'parar', 'arrastra'];
const CARA: Partial<Record<PasoId, Mood>> = { parar: 'preocupado', libre: 'orgulloso' };
/** Lo que se deja entre un paso y el siguiente (s) y lo que dura el «¡Eso es!» (ms). */
const RESPIRO = 1.4;
const BRAVO_MS = 1900;
/**
 * Antes de pararse, frena un momento, y no se para con un golpe entrando (se quedaría el destello en
 * blanco): lo que frena al menos y como mucho (s), a qué ritmo, y lo que dura un destello (s de pelea).
 */
const FRENADA = { dura: 0.5, tope: 2.5, topeParar: 1, ritmo: 0.3, destello: 0.3 };
/** Un paso que puede esperar no empieza con un golpe a punto de entrar: hasta cuánto espera (s). */
const CALMA = { antes: 0.17, tope: 2 };
/** Lo que va la escena por detrás de la pelea (s, el `LAG` de `BossFight.tsx`). */
const DETRAS = 0.4;

/** Dónde está lo que hay que tocar (px de la ventana). */
interface Foco {
  x: number;
  y: number;
  r: number;
}
const q = (s: string) => document.querySelector(s);
const boton = (s: string) => q(`.me-boton${s}`);
const centro = (e: Element | null, r = 34): Foco | null => {
  if (!e) return null;
  const b = e.getBoundingClientRect();
  return b.width || b.x
    ? { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2), r }
    : null;
};
/** El mismo sitio, sin repintar por cada cuadro. */
const igual = (a: Foco | null, b: Foco | null) =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.r === b.r);

/** Lo que va entre asteriscos, en negrita. */
const negrita = (x: string) => x.split('*').map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p));

/** El entrenamiento, que se puede repetir. `onSal`: hecho o saltado. */
export function Entreno({ onSal }: { onSal: () => void }) {
  const [vez, setVez] = useState(0);
  return <Ensayo key={vez} vez={vez} onSal={onSal} onOtra={() => setVez((v) => v + 1)} />;
}

function Ensayo({ vez, onSal, onOtra }: { vez: number; onSal: () => void; onOtra: () => void }) {
  const { fight, game } = useMemo(() => peleaEntreno(vez), [vez]);
  const [paso, setPaso] = useState<PasoId | null>(null);
  const [foco, ponFoco] = useState<Foco | null>(null);
  const [aviso, ponAviso] = useState<Foco | null>(null);
  const [bravo, setBravo] = useState<PasoId | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [fin, setFin] = useState<'gana' | 'pierde' | null>(null);
  // El suyo: probar «Auto» aquí no cambia el ajuste del jugador.
  const [auto, setAuto] = useState(false);
  const hecho = useRef<(p: PasoId) => void>(() => {});
  const gana = useRef<boolean | null>(null);

  const tutor = useMemo<Tutor>(() => {
    const hechos = new Set<PasoId>();
    let ahora: PasoId | null = null;
    let espera = 0;
    let frenada = 0;
    /** La vida de cada uno y cuándo ha recibido los últimos golpes. */
    const vida = new Map<string, number>();
    let golpes: number[] = [];
    let destella = false;
    /** En la colocación, ya le ha dado un blanco a alguien; y si se ha visto la ficha abierta. */
    let elegido = false;
    let vista = false;
    const setFoco = (f: Foco | null) => ponFoco((a) => (igual(a, f) ? a : f));
    const setAviso = (f: Foco | null) => ponAviso((a) => (igual(a, f) ? a : f));
    const pon = (p: PasoId | null) => {
      ahora = p;
      frenada = 0;
      setPaso(p);
      setAviso(null);
      setLeyendo(false);
      if (!p) setFoco(null);
    };
    const acaba = (p: PasoId) => {
      if (hechos.has(p)) return;
      hechos.add(p);
      espera = p === 'blanco' ? 0 : RESPIRO;
      pon(null);
      if (!BRAVO.includes(p)) return;
      setBravo(p);
      setTimeout(() => setBravo((b) => (b === p ? null : b)), BRAVO_MS);
    };
    hecho.current = acaba;
    return {
      ritmo: (real) => {
        // En la pausa del principio ya está parada.
        if (!ahora || ahora === 'blanco') return 1;
        frenada += real;
        // (Con un golpe que parar, poco más: llegaría.)
        const tope = ahora === 'parar' ? FRENADA.topeParar : FRENADA.tope;
        const sigue = destella && frenada < tope;
        if (frenada < FRENADA.dura || sigue) return FRENADA.ritmo;
        frenada = FRENADA.tope;
        return 0;
      },
      vale: (o) => {
        // «Auto», solo cuando Fausto ya lo ha contado.
        if (o.kind === 'auto') return ahora === 'libre' || hechos.has('libre');
        if (!ahora || ahora === 'blanco') return true;
        return (
          (ahora === 'especial' && o.kind === 'skill') ||
          (ahora === 'parar' && o.kind === 'respond') ||
          (ahora === 'arrastra' && o.kind === 'target')
        );
      },
      hecha: (o) => {
        if (ahora === 'blanco') elegido ||= o.kind === 'target';
        else if (ahora) acaba(ahora);
      },
      cuadro: (c, real, sitio) => {
        for (const u of c.units) {
          if (u.hp < (vida.get(u.id) ?? u.hp)) golpes.push(c.t);
          vida.set(u.id, u.hp);
        }
        const visto = c.t - DETRAS;
        golpes = golpes.filter((g) => visto < g + FRENADA.destello);
        destella = golpes.some((g) => visto >= g - 0.05);
        if (c.result) {
          gana.current = c.result.won;
          if (ahora) pon(null);
          return;
        }
        if (!hechos.has('blanco')) {
          if (c.t > 0) acaba('blanco');
          else if (q('.fpausa-listo')) {
            if (!ahora) pon('blanco');
            const rival = c.foes().find(alive);
            setFoco(
              elegido
                ? centro(q('.fpausa-listo'), 44)
                : q('.tc-card.is-chosen') && rival
                  ? sitio(rival.id)
                  : centro(q('.tc-card .tc-face'), 38),
            );
          }
          return;
        }
        // Se le ha pasado la ocasión mientras frenaba: ya vendrá otra.
        if (
          (ahora === 'parar' && !boton('.is-para')) ||
          (ahora === 'especial' && !boton('.is-listo'))
        )
          return pon(null);
        if (ahora) {
          if (ahora === 'parar') setAviso(centro(q('.me-sitio.is-para .me-aviso'), 52));
          setFoco(
            ahora === 'especial'
              ? centro(boton('.is-listo'))
              : ahora === 'parar'
                ? centro(boton('.is-para'), 40)
                : ahora === 'libre'
                  ? centro(q('.fctl-auto') ?? q('.fmanda'), 40)
                  : centro(boton(':not(.is-caido)')),
          );
          if (ahora === 'ficha') {
            const abierta = !!q('.me-ficha');
            setLeyendo(abierta);
            if (vista && !abierta) acaba('ficha');
            vista = abierta;
          }
          return;
        }
        espera -= real;
        if (espera > 0) return;
        // El primero que toque: un golpe que se puede parar o un especial listo.
        const para = !!boton('.is-para');
        if (!hechos.has('parar') && para) return pon('parar');
        if (!hechos.has('especial') && !para && boton('.is-listo')) return pon('especial');
        if (!hechos.has('parar') || !hechos.has('especial') || para) return;
        if (golpes.some((g) => visto >= g - CALMA.antes) && espera > -CALMA.tope) return;
        if (!hechos.has('ficha')) return pon('ficha');
        if (!hechos.has('arrastra') && c.foes().filter(alive).length > 1) return pon('arrastra');
        if (!hechos.has('libre')) pon('libre');
      },
    };
  }, [vez]);

  const nota = (mood: Mood, k: string) => (
    <>
      <Speaker look={faustoLook(mood)} name={t('pantallas.tutorialnote.fausto')} charcoal />
      <span class="notebook-head">{t(`${k}.titulo`)}</span>
      <Typed key={k} text={t(`${k}.texto`)} voice={VOICE.fausto} render={negrita} />
    </>
  );
  const aro = (f: Foco, cls = '') => (
    <span
      class={`entreno-foco ${cls}`}
      style={{ left: `${f.x}px`, top: `${f.y}px`, width: `${f.r * 2}px`, height: `${f.r * 2}px` }}
      aria-hidden="true"
    />
  );
  return (
    <div class={`entreno ${leyendo ? 'is-leyendo' : ''}`}>
      <BossFight
        fight={fight}
        game={game}
        auto={auto}
        onAuto={(on) => {
          setAuto(on);
          if (on) hecho.current('libre');
        }}
        onResult={() => {}}
        // Dejada a medias, es saltarlo.
        onClose={() => (gana.current === null ? onSal() : setFin(gana.current ? 'gana' : 'pierde'))}
        tutor={tutor}
      />
      {foco && !fin && aro(foco)}
      {aviso && !fin && aro(aviso, 'is-aviso')}
      {paso && !fin && (
        <aside
          class="notebook has-speaker entreno-nota"
          role="dialog"
          aria-label={t(`peleas.entreno.${paso}.titulo`)}
        >
          {nota(CARA[paso] ?? 'serio', `peleas.entreno.${paso}`)}
          <div class="notebook-actions">
            <button class="entreno-salta" onClick={onSal}>
              {t('peleas.entreno.saltar')}
            </button>
            {paso === 'libre' && (
              <button class="btn btn-gold" onClick={() => hecho.current('libre')}>
                {t('peleas.entreno.vamos')}
              </button>
            )}
          </div>
        </aside>
      )}
      {bravo && !paso && !fin && (
        <p class="entreno-bravo" role="status">
          {t(`peleas.entreno.bravo.${bravo}`)}
        </p>
      )}
      {fin && (
        <div class="entreno-fin">
          <aside
            class="notebook has-speaker entreno-nota"
            role="dialog"
            aria-label={t(`peleas.entreno.${fin}.titulo`)}
          >
            {nota(fin === 'gana' ? 'orgulloso' : 'guino', `peleas.entreno.${fin}`)}
            <div class="notebook-actions">
              <button class="btn btn-wood" onClick={onOtra}>
                {t('peleas.entreno.repetir')}
              </button>
              <button class="btn btn-gold" onClick={onSal}>
                {t('peleas.entreno.hecho')}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
