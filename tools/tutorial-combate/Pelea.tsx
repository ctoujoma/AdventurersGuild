/** El tutorial jugable: la pelea del juego, que se para en cada paso hasta que se hace lo que pide Fausto. */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { grupoMano, peleaPrueba } from '../../src/core/campo';
import { alive } from '../../src/core/fight';
import { newGame } from '../../src/core/game';
import type { CombatRun } from '../../src/core/motor';
import { BossFight } from '../../src/ui/BossFight';
import type { Impact } from '../../src/ui/impact';
import { faustoLook, Speaker, Typed, VOICE, type Mood } from '../../src/ui/Speaker';
import type { Visor } from '../../src/world/visor/escena';
import { BRAVO, FINAL, GUION, type PasoId } from './guion';

const mundo = window as unknown as {
  __combat?: CombatRun | null;
  __impact?: Impact;
  __escena?: { visor: Visor | null };
};
const negrita = (x: string) => x.split('*').map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p));

const CARA: Partial<Record<PasoId, Mood>> = { parar: 'preocupado', libre: 'orgulloso' };

/** Dónde está lo que hay que tocar (px de la ventana). */
interface Foco {
  x: number;
  y: number;
  r: number;
}
const centro = (e: Element | null, r = 34): Foco | null => {
  if (!e) return null;
  const b = e.getBoundingClientRect();
  return b.width || b.x ? { x: b.x + b.width / 2, y: b.y + b.height / 2, r } : null;
};

/** Un muñeco de la escena, para señalarlo al elegir blanco. */
const rival = (): Foco | null => {
  const cv = document.querySelector<HTMLCanvasElement>('.fight-canvas');
  const b = mundo.__escena?.visor?.cajas.foes[0];
  if (!cv || !b) return null;
  const r = cv.getBoundingClientRect();
  const k = r.width / cv.width;
  return { x: r.left + b.x * k, y: r.top + ((b.top + b.feet) / 2) * k, r: 40 };
};

function monta(vez: number) {
  const heroes = grupoMano([
    { cls: 'guerrero', lvl: 6, respuesta: 'interponerse', ataque: 'tajo' },
    { cls: 'mago', lvl: 6, respuesta: 'escudo_arcano', ataque: 'bola' },
    { cls: 'clerigo', lvl: 6, respuesta: 'escudo_fe', ataque: 'curar' },
  ]);
  const game = newGame('campo');
  game.heroes = heroes;
  const fight = peleaPrueba(
    { kind: 'expedicion', heading: 'bosque', foe: 0, dist: 0, many: 4 },
    heroes,
    null,
    `tutorial-${vez}`,
  );
  // De día, junto a casa, contra tres muñecos de paja (embisten con aviso) y con vida para todos los pasos.
  fight.foe = 'Muñeco';
  fight.where = 'En el prado de detrás de la taberna';
  fight.hora = 10;
  const setup = fight.sim!.setup;
  setup.units = setup.units.filter((x) => x.foe !== 'lobo_acechador');
  for (const x of setup.units)
    if (x.side === 'e') {
      x.foe = 'jabali_monte';
      x.max = 210;
      x.hp = x.max;
    }
  return { fight, game };
}

export function Pelea({ onSal }: { onSal: () => void }) {
  const [vez, setVez] = useState(0);
  return <Ensayo key={vez} vez={vez} onSal={onSal} onOtra={() => setVez((v) => v + 1)} />;
}

function Ensayo({ vez, onSal, onOtra }: { vez: number; onSal: () => void; onOtra: () => void }) {
  const { fight, game } = useMemo(() => monta(vez), [vez]);
  const [paso, setPaso] = useState<PasoId | null>(null);
  const [foco, setFoco] = useState<Foco | null>(null);
  const [bravo, setBravo] = useState('');
  const [fin, setFin] = useState<'gana' | 'pierde' | null>(null);
  const [auto, setAuto] = useState(false);
  const ahora = useRef<PasoId | null>(null);
  const hechos = useRef(new Set<PasoId>());
  const espera = useRef(0);
  const frenada = useRef(0);
  /** En la colocación, ya le ha dado un blanco a alguien. */
  const elegido = useRef(false);
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState<Foco | null>(null);

  const pon = (p: PasoId | null) => {
    ahora.current = p;
    setPaso(p);
    frenada.current = 0;
    setAviso(null);
    setLeyendo(false);
    if (!p) setFoco(null);
  };
  const hecho = (p: PasoId) => {
    hechos.current.add(p);
    espera.current = p === 'blanco' ? 0 : 1.4;
    pon(null);
    const b = BRAVO[p];
    if (b) {
      setBravo(b);
      setTimeout(() => setBravo(''), 1900);
    }
  };
  const hechoRef = useRef(hecho);
  hechoRef.current = hecho;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let con: CombatRun | null = null;
    let reloj: Impact | null = null;
    let vista = false;
    const q = (s: string) => document.querySelector(s);
    const cuadro = (t: number) => {
      raf = requestAnimationFrame(cuadro);
      const dt = Math.min(0.1, (t - last) / 1000);
      last = t;
      const c = mundo.__combat;
      const imp = mundo.__impact;
      if (!c || !imp) return;
      if (imp !== reloj) {
        reloj = imp;
        const da = imp.step.bind(imp);
        // Parada del todo mientras Fausto espera; en la pausa del principio ya lo está.
        imp.step = (d: number) => {
          const p = ahora.current;
          if (!p || p === 'blanco') return da(d);
          // Frena en vez de pararse en seco: así no se quedan los destellos del último golpe.
          frenada.current += d;
          return da(frenada.current < 0.5 ? d * 0.3 : 0);
        };
      }
      if (c !== con) {
        con = c;
        const orden = c.order.bind(c);
        c.order = (o: Parameters<typeof orden>[0]) => {
          const p = ahora.current;
          const vale =
            !p ||
            p === 'blanco' ||
            (p === 'especial' && o.kind === 'skill') ||
            (p === 'parar' && o.kind === 'respond') ||
            (p === 'arrastra' && o.kind === 'target');
          if (!vale) return false;
          const ok = orden(o);
          if (ok && p === 'blanco') elegido.current = true;
          if (ok && p && p !== 'blanco') hechoRef.current(p);
          return ok;
        };
      }
      const ya = hechos.current;
      if (c.result) {
        if (ahora.current) pon(null);
        return;
      }
      const boton = (s: string) => q(`.me-boton${s}`);
      if (!ya.has('blanco')) {
        if (c.t > 0) hechoRef.current('blanco');
        else if (q('.fpausa-listo')) {
          if (!ahora.current) pon('blanco');
          setFoco(
            elegido.current
              ? centro(q('.fpausa-listo'), 44)
              : q('.tc-card.is-chosen')
                ? rival()
                : centro(q('.tc-card .tc-face'), 38),
          );
        }
        return;
      }
      if (ahora.current) {
        const p = ahora.current;
        if (p === 'parar') setAviso(centro(q('.me-sitio.is-para .me-aviso'), 52));
        setFoco(
          p === 'especial'
            ? centro(boton('.is-listo'))
            : p === 'parar'
              ? centro(boton('.is-para'), 40)
              : p === 'libre'
                ? centro(q('.fctl-auto') ?? q('.fmanda'), 40)
                : centro(boton(':not(.is-caido)')),
        );
        if (p === 'ficha') {
          const abierta = !!q('.me-ficha');
          if (vista && !abierta) hechoRef.current('ficha');
          vista = abierta;
          setLeyendo(abierta);
        }
        return;
      }
      espera.current -= dt;
      if (espera.current > 0) return;
      // El primero que toque: un especial listo o un golpe que se puede parar.
      if (!ya.has('parar') && boton('.is-para')) return pon('parar');
      if (!ya.has('especial') && boton('.is-listo') && !boton('.is-para')) return pon('especial');
      if (!ya.has('parar') || !ya.has('especial')) return;
      if (boton('.is-para')) return;
      if (!ya.has('ficha')) return pon('ficha');
      if (!ya.has('arrastra') && c.foes().filter(alive).length > 1) return pon('arrastra');
      if (!ya.has('libre')) pon('libre');
    };
    raf = requestAnimationFrame(cuadro);
    return () => cancelAnimationFrame(raf);
  }, []);

  const g = paso && GUION[paso];
  const nota = fin ? FINAL[fin] : '';
  return (
    <div class={`tu ${paso ? `en-${paso}` : ''} ${leyendo ? 'is-leyendo' : ''}`}>
      <BossFight
        fight={fight}
        game={game}
        auto={auto}
        onAuto={setAuto}
        onResult={() => {}}
        onClose={() => setFin(mundo.__combat?.result?.won ? 'gana' : 'pierde')}
      />
      {foco && !fin && (
        <span
          class="tu-foco"
          style={{
            left: `${foco.x}px`,
            top: `${foco.y}px`,
            width: `${foco.r * 2}px`,
            height: `${foco.r * 2}px`,
          }}
          aria-hidden="true"
        />
      )}
      {aviso && !fin && (
        <span
          class="tu-foco is-aviso"
          style={{ left: `${aviso.x}px`, top: `${aviso.y}px`, width: '104px', height: '104px' }}
          aria-hidden="true"
        />
      )}
      {g && !fin && (
        <aside class="notebook has-speaker tu-nota" role="dialog" aria-label={g.titulo}>
          <Speaker look={faustoLook(CARA[paso] ?? 'serio')} name="Fausto" charcoal />
          <span class="notebook-head">{g.titulo}</span>
          <Typed key={paso} text={g.texto} voice={VOICE.fausto} render={negrita} />
          <div class="notebook-actions">
            <button class="tu-salta" onClick={onSal}>
              Saltar el tutorial
            </button>
            {paso === 'libre' && (
              <button class="btn btn-gold" onClick={() => hecho('libre')}>
                Vamos
              </button>
            )}
          </div>
        </aside>
      )}
      {bravo && !paso && !fin && (
        <p class="tu-bravo" role="status">
          {bravo}
        </p>
      )}
      {fin && (
        <div class="tu-fin">
          <aside
            class="notebook has-speaker tu-nota"
            role="dialog"
            aria-label="Fin del entrenamiento"
          >
            <Speaker
              look={faustoLook(fin === 'gana' ? 'orgulloso' : 'guino')}
              name="Fausto"
              charcoal
            />
            <span class="notebook-head">{fin === 'gana' ? '¡Bien peleado!' : 'Otra vez será'}</span>
            <Typed text={nota} voice={VOICE.fausto} render={negrita} />
            <div class="notebook-actions">
              <button class="btn btn-wood" onClick={onOtra}>
                Repetir
              </button>
              <button class="btn btn-gold" onClick={onSal}>
                Hecho
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
