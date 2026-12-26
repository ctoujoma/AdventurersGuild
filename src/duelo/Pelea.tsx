/**
 * La pelea del duelo: arriba, los del rival con lo que preparan; en medio, la escena; abajo, tus
 * tarjetas (las de siempre, `FightCrew`). Los botones no se aplican aquí: se piden a la partida,
 * que los hace valer en los dos ordenadores a la vez.
 */
import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks';
import { ATK_ICON, FAMILY_HEX } from '../art/intenciones';
import { aspectoCon, type Aspecto } from '../core/duelo-aspecto';
import { RETARDO } from '../core/duelo-sincro';
import { ABILITIES, STEP, alive, type Unit } from '../core/fight';
import type { AtaqueId } from '../core/clases';
import { GRACIA } from '../platform/puente';
import { audio } from '../audio/audio';
import { t } from '../textos';
import { FightCrew, crewCard } from '../ui/FightCrew';
import { Life } from '../ui/FightHud';
import { PixIcon } from '../ui/PixIcon';
import { Portrait } from '../ui/Portrait';
import { aCola, actsOf, type ActView } from '../ui/intenciones';
import { bandas } from '../ui/impact';
import { aumentoQueCabe, sigueHueco } from '../ui/lienzo';
import { pintaCapa } from '../world/intenciones';
import { AUMENTO, ESCRITORIO } from '../world/visor/encuadre';
import { DueloEnVisor } from './enVisor';
import type { Partida } from './partida';

/** Cuadros por segundo de la escena y cada cuánto se repintan las tarjetas (ms). */
const CUADRO = 1000 / 30;
const TARJETAS = 100;
/** Cuánto se espera al otro sin decir nada (ms). */
const CALLA = 600;

const TECLAS: readonly [ActView['kind'], readonly string[]][] = [
  ['ataque', ['Digit1', 'Digit2', 'Digit3', 'Digit4']],
  ['respuesta', ['KeyQ', 'KeyW', 'KeyE', 'KeyR']],
  ['ataque2', ['KeyA', 'KeyS', 'KeyD', 'KeyF']],
];

/** Segundos que aún se espera al que se ha cortado. */
export const queda = (desde: number) =>
  Math.max(0, Math.ceil((desde + GRACIA - Date.now()) / 1000));

/** Lo que dice el final de una ronda (en la escena y luego en la sala). */
export function finalDe(p: Partida): { gano: boolean; texto: string } | null {
  const fin = p.duelo?.fin;
  if (!fin) return null;
  const gano = fin.gana === p.yo;
  const nombre = p.otro;
  const texto = !fin.gana
    ? t('duelo.fin.empate')
    : p.campeon
      ? gano
        ? t('duelo.fin.campeon')
        : t('duelo.fin.derrota', { nombre })
      : gano
        ? t('duelo.fin.ganas')
        : t('duelo.fin.pierdes', { nombre });
  return { gano, texto };
}

const corto = (u: Unit) => u.name.split(' ')[0]!;

/** `onAcaba`: ya se ha visto cómo acaba (la cámara lenta y el cartel). */
export function Pelea({ partida: p, onAcaba }: { partida: Partida; onAcaba: () => void }) {
  const d = p.duelo!;
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  const [elegido, setElegido] = useState<string | null>(null);
  const [rendirse, setRendirse] = useState(false);
  const [espera, setEspera] = useState(false);
  // Lo elegido en la pausa del principio: aún no ha llegado a la pelea, pero ya se enseña.
  const [antes, setAntes] = useState<{ to: Record<string, string>; cola: string[] }>({
    to: {},
    cola: [],
  });
  const enPausa = d.step <= RETARDO;
  const lienzo = useRef<HTMLCanvasElement>(null);
  const capa = useRef<HTMLCanvasElement>(null);
  const franjas = useRef<HTMLDivElement>(null);
  const [cartel, setCartel] = useState(false);
  const escena = useMemo(() => new DueloEnVisor(ESCRITORIO, d, p.yo), [d, p]);
  escena.elegido = elegido;
  const mios = d.bando(p.yo);
  const suyos = d.bando(p.rival);

  // El reloj va aparte del dibujo: con la pestaña detrás, el navegador no pinta, pero esto sigue.
  useEffect(() => {
    let parado = 0;
    let anterior = performance.now();
    const id = setInterval(() => {
      const ahora = performance.now();
      p.mueve(ahora);
      parado = p.cortado || (p.previa <= 0 && p.sincro?.esperando) ? parado + ahora - anterior : 0;
      anterior = ahora;
      setEspera(parado > CALLA);
    }, 25);
    const tarjetas = setInterval(() => pinta(0), TARJETAS);
    return () => {
      clearInterval(id);
      clearInterval(tarjetas);
    };
  }, [p]);

  const acaba = useRef(onAcaba);
  acaba.current = onAcaba;
  useEffect(() => {
    const c = lienzo.current!;
    const ctx = c.getContext('2d')!;
    let img: ImageData | null = null;
    const ancho = () => c.parentElement!.clientWidth > c.parentElement!.clientHeight;
    const hueco = sigueHueco(
      c,
      (W, H) =>
        aumentoQueCabe(
          [...(W > H ? AUMENTO.jefe : AUMENTO.movil), 2, 1],
          W,
          H,
          W > H,
          (e) => e.h >= 96 && escena.cabe(e, W > H),
        ),
      ancho,
      (e) => {
        escena.encuadra(e, ancho());
        img = null;
      },
    );
    let visto = 'pelea';
    let raf = 0;
    let ultimo = 0;
    let movido = '';
    const cuadro = (ahora: number) => {
      raf = requestAnimationFrame(cuadro);
      if (ahora - ultimo < CUADRO - 2) return;
      ultimo = ahora;
      const b = escena.pinta((d.step + p.entre) * STEP, ahora / 1000);
      if (!img || img.width !== b.w || img.height !== b.h)
        img = new ImageData(new Uint8ClampedArray(b.data.buffer as ArrayBuffer), b.w, b.h);
      ctx.putImageData(img, 0, 0);
      // El temblor y la cámara lenta del final: mueven el lienzo, no la pelea.
      const { x, y } = escena.golpe.shake;
      const z = escena.golpe.zoom;
      const css =
        z > 1.001 || x || y
          ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${z.toFixed(3)})`
          : '';
      if (css !== movido) c.style.transform = movido = css;
      bandas(franjas.current, escena.golpe);
      const { flechas, aros } = escena.marcas();
      if (capa.current) pintaCapa(c, capa.current, c.width, flechas, aros);
      if (escena.fase === visto) return;
      visto = escena.fase;
      setCartel(true);
      if (visto === 'fin') acaba.current();
      else if (d.fin?.gana === p.rival) audio.sting('derrota');
    };
    raf = requestAnimationFrame(cuadro);
    return () => {
      cancelAnimationFrame(raf);
      hueco.deja();
    };
  }, [d, p, escena]);

  const contra = (id: string) => {
    const quien = elegido ? [elegido] : mios.filter(alive).map((u) => u.id);
    for (const who of quien) p.pide({ kind: 'target', who, to: id });
    if (enPausa)
      setAntes((x) => ({
        ...x,
        to: { ...x.to, ...Object.fromEntries(quien.map((w) => [w, id])) },
      }));
    setElegido(null);
  };
  const toca = (id: string) => {
    const u = d.unit(id);
    if (!u || !alive(u)) return;
    if (suyos.includes(u)) contra(id);
    else setElegido((x) => (x === id ? null : id));
  };
  const usa = (id: string, a: Pick<ActView, 'kind' | 'ready' | 'why' | 'queued'>) => {
    // En la pausa del principio y mientras recarga, se queda en cola.
    if (aCola(a as ActView, p.previa > 0)) {
      p.pide({ kind: 'cola', who: id, act: a.kind });
      const k = `${id}:${a.kind}`;
      if (enPausa)
        setAntes((x) => ({
          ...x,
          cola: x.cola.includes(k) ? x.cola.filter((y) => y !== k) : [...x.cola, k],
        }));
    } else if (a.ready)
      p.pide(
        a.kind === 'respuesta'
          ? { kind: 'respond', who: id }
          : { kind: 'skill', who: id, ...(a.kind === 'ataque2' ? { r: 2 } : {}) },
      );
  };

  const marcas = useMemo(
    () =>
      new Map(
        [...d.heroesDe.a, ...d.heroesDe.b].map((h) => [h.id, aspectoCon(h.aspecto, h.serie)]),
      ),
    [d],
  );
  const crew = mios.map((u) => {
    const va = (enPausa && antes.to[u.id]) || u.target;
    const to = va ? d.unit(va) : undefined;
    const acts = actsOf(u, d.choices(u.id), suyos);
    return crewCard(u, {
      name: corto(u),
      look: escena.lookDe(u.id),
      marks: marcas.get(u.id),
      acts: enPausa
        ? acts.map((a) => (antes.cola.includes(`${u.id}:${a.kind}`) ? { ...a, queued: true } : a))
        : acts,
      note: to && alive(to) ? `→ ${corto(to)}` : '',
    });
  });

  // Con teclado, una fila por botón: 1–4, los especiales; Q-W-E-R, las reacciones; A-S-D-F, los
  // segundos especiales.
  const actos = useRef(crew);
  actos.current = crew;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const fila = TECLAS.find(([, xs]) => xs.includes(e.code));
      if (!fila) return;
      const h = actos.current[fila[1].indexOf(e.code)];
      const a = h?.acts?.find((x) => x.kind === fila[0]);
      if (h && a && !h.down) usa(h.id, a);
    };
    addEventListener('keydown', tecla);
    return () => removeEventListener('keydown', tecla);
  }, [p]);

  const alTocar = (e: PointerEvent) => {
    const c = lienzo.current!;
    const r = c.getBoundingClientRect();
    const id = escena.en(
      ((e.clientX - r.left) / r.width) * c.width,
      ((e.clientY - r.top) / r.height) * c.height,
    );
    if (id) toca(id);
    else setElegido(null);
  };

  const final = finalDe(p);
  return (
    <div class="duelo-pelea">
      <header class="duelo-rival">
        <ul aria-label={t('duelo.pelea.suyos', { nombre: p.otro })}>
          {suyos.map((u) => (
            <Rival
              key={u.id}
              u={u}
              escena={escena}
              marcas={marcas.get(u.id)}
              mios={mios}
              onToca={() => toca(u.id)}
            />
          ))}
        </ul>
        <div class="duelo-datos">
          <b>{p.otro}</b>
          <span>
            {t('duelo.pelea.ronda', { n: p.ronda })}
            {' · '}
            {t('duelo.sala.marcador', { yo: p.marcador[p.yo], el: p.marcador[p.rival] })}
          </span>
          {p.ms !== null && <span>{t('duelo.sala.ping', { ms: p.ms })}</span>}
          <button
            class="btn btn-wood"
            disabled={!!d.fin}
            onClick={() => {
              if (rendirse) p.pide({ kind: 'rendir', who: '' });
              setRendirse(!rendirse);
            }}
          >
            {rendirse ? t('duelo.pelea.seguro') : t('duelo.pelea.rendirse')}
          </button>
        </div>
      </header>
      <div class="fight-stage duelo-escena">
        <canvas ref={lienzo} class="fight-canvas pixel" onPointerDown={alTocar} />
        <canvas ref={capa} class="fight-flechas" aria-hidden="true" />
        {cartel && final && (
          <p class={`fight-banner ${final.gano ? 'is-won' : 'is-lost'}`} role="status">
            {final.texto}
          </p>
        )}
        <div class="fight-bandas" ref={franjas} aria-hidden="true" />
        {p.previa > 0 && (
          <div class="duelo-aviso" role="status">
            <b>{Math.ceil(p.previa)}</b>
            <strong>{t('duelo.pelea.empieza')}</strong>
            <p>{t('duelo.pelea.empieza_que')}</p>
            <p class="duelo-teclas">{t('duelo.pelea.teclas')}</p>
          </div>
        )}
        {espera && (
          <div class="duelo-aviso" role="status">
            <strong>{t('duelo.pelea.espera', { nombre: p.otro })}</strong>
            {p.cortado && (
              <>
                <p>{t('duelo.pelea.cortado', { s: queda(p.cortado) })}</p>
                <button class="btn btn-wood" onClick={() => p.sal()}>
                  {t('duelo.pelea.dejar')}
                </button>
              </>
            )}
          </div>
        )}
        {p.sincro?.distinto !== null && p.sincro && (
          <p class="duelo-mal duelo-abajo">
            {t('duelo.pelea.distinto', { paso: p.sincro.distinto! })}
          </p>
        )}
      </div>
      <div class="fight-bottom">
        <FightCrew
          crew={crew}
          label={t('duelo.pelea.tuyos')}
          playing
          chosen={elegido}
          onSkill={() => {}}
          onAct={usa}
          onPick={toca}
          colocando={p.previa > 0}
        />
      </div>
    </div>
  );
}

/** Uno del rival: su cara, su vida y, si carga un especial, cuál es, de qué color y a quién va. */
function Rival({
  u,
  escena,
  marcas,
  mios,
  onToca,
}: {
  u: Unit;
  escena: DueloEnVisor;
  marcas?: Aspecto;
  mios: Unit[];
  onToca: () => void;
}) {
  const av = escena.duelo.avisoVisible(u);
  const color = av ? FAMILY_HEX[av.color] : undefined;
  const va = av ? mios.filter((m) => av.to.includes(m.id)) : [];
  const a = av?.id ?? (u.ability as AtaqueId);
  return (
    <li>
      <button
        class={`duelo-ficha ${av ? 'is-avisa' : ''} ${alive(u) ? '' : 'is-down'}`}
        style={{ '--c': color ?? 'transparent' }}
        disabled={!alive(u)}
        onClick={onToca}
      >
        <Portrait look={escena.lookDe(u.id)} marks={marcas} scale={1} alive={alive(u)} />
        <span class="duelo-ficha-info">
          <span class="duelo-ficha-nombre">{corto(u)}</span>
          <Life hp={u.hp / u.max} foe />
          <span class="duelo-ficha-que">
            <PixIcon id={ATK_ICON[a]} color={color ?? '#8b9bb4'} size={12} />
            {ABILITIES[a].name}
            {av && (
              <em>
                {va.length === 0
                  ? t('duelo.pelea.a_los_suyos')
                  : va.length > 1
                    ? t('duelo.pelea.a_todos')
                    : t('duelo.pelea.a_uno', { nombre: corto(va[0]!) })}
              </em>
            )}
          </span>
        </span>
        {av && <i class="duelo-carga" style={{ width: `${av.k * 100}%` }} />}
      </button>
    </li>
  );
}
