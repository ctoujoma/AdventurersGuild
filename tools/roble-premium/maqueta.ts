/** La maqueta tocable de la ventana de El Roble y los puntos para decidir (`pagina.html`). */
import {
  ALTO,
  eje,
  fruto,
  lienzo,
  pinta,
  rama,
  sitios,
  upNivel,
  type Estado,
  type Icono,
  type N,
  type Piel,
} from './dibujo';

interface Clase {
  id: string;
  nombre: string;
  luz: string;
  ramas: { id: string; nombre: string; lema: string }[];
  nodos: N[];
}
declare global {
  interface Window {
    DATOS: { clases: Clase[]; iconos: Record<string, Icono> };
    AHORA: Record<Fmt, string>;
  }
}
type Fmt = 'pc' | 'movil' | 'tumbado';
const { clases: C, iconos: I } = window.DATOS;
const $ = <T extends HTMLElement>(q: string, r: ParentNode = document) => r.querySelector<T>(q)!;
const nodo = (id: string) => C.flatMap((c) => c.nodos).find((n) => n.id === id)!;
const claseDe = (id: string) => C.find((c) => c.nodos.some((n) => n.id === id))!;

/* ---------- La partida de la maqueta ---------- */

interface Partida {
  planta: number;
  visto: Record<string, number>;
  hecho: Set<string>;
  cola: string[];
  frac: number;
  oro: number;
}
const todos = (cls: string, hasta: number) =>
  C.find((c) => c.id === cls)!
    .nodos.filter((n) => n.rama && n.nivel <= hasta && n.k !== 'pronto')
    .map((n) => n.id);
const PARTIDAS: Record<string, () => Partida> = {
  inicio: () => ({
    planta: 1,
    visto: { guerrero: 10, picaro: 6, mago: 15, clerigo: 5, explorador: 3 },
    hecho: new Set(['provocar', 'tajo', 'rayo', 'parpadeo', 'escarcha']),
    cola: ['muro', 'golpe_bajo', 'escudazo'],
    frac: 0.4,
    oro: 3190,
  }),
  tarde: () => ({
    planta: 3,
    visto: { guerrero: 15, picaro: 12, mago: 15, clerigo: 15, explorador: 10 },
    hecho: new Set([
      ...todos('guerrero', 10),
      'arremeter',
      ...todos('picaro', 8),
      ...todos('mago', 12),
      ...todos('clerigo', 8),
      ...todos('explorador', 5),
    ]),
    cola: ['desviar', 'mejora_curar'],
    frac: 0.65,
    oro: 14200,
  }),
};
let P = PARTIDAS.inicio!();
let piel: Piel | 'ahora' = 'vivo';
let fmt: Fmt = innerWidth < 900 ? 'movil' : 'pc';
let partida = 'inicio';
let cls = 'guerrero';
let mira = 'muralla';
let sel: string | null = 'romper';
let abierta = false;
let nace: string | null = null;

const estado = (n: N): Estado => {
  if (n.k === 'pronto') return 'pronto';
  if (!n.rama || P.hecho.has(n.id)) return 'hecho';
  const i = P.cola.indexOf(n.id);
  if (i >= 0) return i ? 'cola' : 'curso';
  if ((P.visto[claseDe(n.id).id] ?? 1) < n.nivel) return 'oculto';
  return P.planta < n.planta ? 'planta' : 'puede';
};
const ESTADO: Record<Estado, string> = {
  hecho: 'investigada',
  curso: 'investigando',
  cola: 'en espera',
  puede: 'se puede investigar',
  planta: 'falta nivel de El Roble',
  oculto: 'sin descubrir',
  secreto: 'falta su pergamino',
  pronto: 'próximamente',
};
const dias = (d: number) => {
  const m = Math.max(1, Math.ceil(d * 2 - 1e-6));
  if (m === 1) return 'medio día';
  return `${m >> 1} ${m >> 1 === 1 ? 'día' : 'días'}${m % 2 ? ' y medio' : ''}`;
};
/** El ritmo de la partida: fray Ovidio (+20 %) y la ayuda (+5 %), más un 25 % por planta. */
const ritmo = () => 1.2 * 1.05 * (1 + 0.25 * (P.planta - 1));
const falta = (i: number) =>
  P.cola
    .slice(0, i + 1)
    .reduce((s, id, j) => s + (nodo(id).dias * (j ? 1 : 1 - P.frac)) / ritmo(), 0);
/** En la repisa, corto: «1½ días». */
const corto = (d: number) => {
  const m = Math.max(1, Math.ceil(d * 2 - 1e-6));
  return m === 1 ? '½ día' : m === 2 ? '1 día' : `${m >> 1}${m % 2 ? '½' : ''} días`;
};
const miles = (n: number) => (n >= 10000 ? n.toLocaleString('es-ES') : String(n));
const cuenta = (c: Clase, r?: string) => {
  const xs = c.nodos.filter((n) => n.rama && n.k !== 'pronto' && (!r || n.rama === r));
  return [xs.filter((n) => P.hecho.has(n.id)).length, xs.length] as const;
};

/* ---------- Las piezas ---------- */

const ficha = (id: string, e?: Estado, css = '') =>
  `<canvas class="fr ${css}" data-f="${id}" data-e="${e ?? estado(nodo(id))}"></canvas>`;
const moneda = '<i class="mon"></i>';
const MATS: Record<string, string> = { hierbas: 'hierbas', cristal: 'cristal' };

const detalle = () => {
  if (!sel)
    return `<section class="det vacio"><p>Toca un fruto del árbol para ver qué hace, qué pide y cuánto cuesta.</p></section>`;
  const n = nodo(sel);
  const e = estado(n);
  const tapa = e === 'oculto';
  const c = claseDe(sel);
  const i = P.cola.indexOf(sel);
  const caro = P.oro < n.oro;
  const pie =
    e === 'puede'
      ? `<p class="precio"><span class="${caro ? 'corto' : ''}">${moneda}${miles(n.oro)}</span>${Object.entries(
          n.mats,
        )
          .map(([m, q]) => `<span><i class="mat ${m}"></i>${q} ${MATS[m] ?? m}</span>`)
          .join(
            '',
          )}<span><i class="rel"></i>${dias(n.dias / ritmo())}</span></p><button type="button" class="oro" data-a="pon" ${caro || P.cola.length > 5 ? 'disabled' : ''}>${P.cola.length ? 'Poner en espera' : 'Investigar'}</button>`
      : e === 'curso' || e === 'cola'
        ? `<p class="precio"><span><i class="rel"></i>${e === 'curso' ? 'Falta' : 'Lista en'} ${dias(falta(i))}</span></p><button type="button" class="liso" data-a="quita">${e === 'curso' ? 'Dejar de investigar' : 'Quitar de la espera'}</button>${i > 1 ? '<button type="button" class="liso" data-a="sube">Adelantar</button>' : ''}`
        : e === 'planta'
          ? `<p class="pide">Pide El Roble a nivel ${n.planta}.</p><button type="button" class="liso" data-a="mejora">Mejorar El Roble</button>`
          : '';
  const nota =
    e === 'hecho'
      ? n.rama
        ? `Investigada: la puede llevar toda la clase desde el nivel ${n.nivel}.`
        : 'Toda la clase la tiene desde el principio.'
      : e === 'puede'
        ? n.nivel <= 9 && c.id === 'guerrero'
          ? 'La podrá llevar ya: Jimena.'
          : ''
        : '';
  return `<section class="det"><div class="det-c">${ficha(sel, undefined, 'g')}<div><h4>${tapa ? 'Sin descubrir' : n.nombre}</h4><p class="tipo">${tapa ? '' : n.tipo}</p></div><button type="button" class="x" data-a="cierra" aria-label="Cerrar el detalle">×</button></div><p>${tapa ? `Ningún héroe de esta clase ha llegado aún al nivel ${n.nivel}. Cuando llegue uno, se descubrirá.` : n.texto}</p>${n.recarga && !tapa ? `<p class="dato">Recarga <b>${n.recarga} s</b> · Nivel <b>${n.nivel}</b></p>` : ''}${nota ? `<p class="nota">${nota}</p>` : ''}${pie}</section>`;
};

const barra = () => `<span class="sav"><i style="width:${Math.round(P.frac * 100)}%"></i></span>`;
const curso = () => {
  const id = P.cola[0];
  if (!id)
    return '<section class="cur"><p class="nada">Nada en marcha. Toca una habilidad del árbol para investigarla.</p></section>';
  const n = nodo(id);
  return `<section class="cur"><button type="button" data-n="${id}">${ficha(id)}<span><small>Investigando · ${claseDe(id).nombre}</small><b>${n.nombre}</b>${barra()}<small>Falta: ${dias(falta(0))}</small></span></button></section>`;
};
/** La espera, en cinco huecos de una repisa: se ve de un vistazo lo que cabe. */
const espera = () => {
  const xs = P.cola.slice(1);
  return `<section class="esp"><h5>En espera <small>${xs.length}/5</small></h5><div class="rep">${[
    0, 1, 2, 3, 4,
  ]
    .map((i) =>
      xs[i]
        ? `<button type="button" data-n="${xs[i]}" aria-label="${nodo(xs[i]!).nombre}, lista en ${dias(falta(i + 1))}">${ficha(xs[i]!, undefined, 'p')}<small>${corto(falta(i + 1))}</small></button>`
        : '<span class="hue"></span>',
    )
    .join('')}</div></section>`;
};
const ayuda = () =>
  `<section class="ayu"><h5>Ayuda <small>+5 %</small></h5><div><button type="button" class="on">Jimena</button><button type="button">Sancha</button></div><p class="nota">Fray Ovidio investiga al ${Math.round(ritmo() * 100)} % de ritmo.</p></section>`;

const arbol = (r: string, w: number) => {
  const c = C.find((x) => x.id === cls)!;
  const W = Math.round(w / 2);
  const ss = sitios(
    c.nodos.filter((n) => !n.rama || n.rama === r),
    W,
  );
  const cx = Math.round(W / 2);
  const visto = P.visto[cls] ?? 1;
  const marcas = [5, 8, 10, 12, 15]
    .map(
      (nv) =>
        `<span class="nv ${visto >= nv ? '' : 'no'}" style="left:${(cx + eje(upNivel(nv))) * 2}px;bottom:${upNivel(nv) * 2 + (nv === 10 || nv === 15 ? 34 : -10)}px">Nv ${nv}</span>`,
    )
    .join('');
  const plantas = [
    [2, 10, 12],
    [3, 15, 15],
  ]
    .map(
      ([p, nv, t]) =>
        `<span class="pl ${P.planta >= p! ? 'si' : ''}" style="bottom:${upNivel(nv!) * 2 - 91}px">${P.planta >= p! ? '' : '<i class="cand"></i>'}Planta ${p} · hasta Nv ${t}</span>`,
    )
    .join('');
  const nodos = ss
    .map((s) => {
      const e = estado(s.n);
      const nom = e === 'oculto' ? '' : e === 'pronto' ? 'Próximamente' : s.n.nombre;
      const turno = P.cola.indexOf(s.n.id);
      return `<button type="button" class="nd ${s.lado ? '' : 'ctr'} e-${e} ${sel === s.n.id ? 'sel' : ''} ${nace === s.n.id ? 'nace' : ''}" style="left:${(cx + s.x) * 2}px;bottom:${s.up * 2}px" data-n="${s.n.id}" aria-pressed="${sel === s.n.id}" aria-label="${nom || 'Sin descubrir'}: ${ESTADO[e]}">${e === 'hecho' ? '<i class="halo"></i>' : ''}${ficha(s.n.id, e)}${e === 'cola' ? `<b class="tur">${turno + 1}.º</b>` : ''}${e === 'planta' ? '<i class="cand"></i>' : ''}<span class="nom">${nom}${e === 'puede' ? `<em class="${P.oro < s.n.oro ? 'corto' : ''}">${moneda}${miles(s.n.oro)}</em>` : ''}</span></button>`;
    })
    .join('');
  const niebla =
    visto < 15
      ? `<span class="nie" style="height:${(ALTO - upNivel([5, 8, 10, 12, 15].filter((x) => x > visto)[0]!)) * 2 + 40}px"></span>`
      : '';
  return `<div class="arb" data-arb="${r}"><div class="lie" style="height:${ALTO * 2}px;width:${W * 2}px;--luz:${c.luz}"><canvas class="mad" data-r="${r}" data-w="${W}"></canvas>${niebla}${marcas}${plantas}<span class="aqui" style="bottom:${upNivel(visto >= 15 ? 15 : [1, 5, 8, 10, 12].filter((x) => x <= visto).pop()!) * 2 + 66}px">Visto hasta el nivel ${visto}</span>${nodos}<i class="luc a"></i><i class="luc b"></i><i class="luc c"></i></div></div>`;
};
const cartela = (c: Clase, r: Clase['ramas'][number], tab?: boolean) => {
  const [a, b] = cuenta(c, r.id);
  const pips = `<span class="pip" aria-label="${a} de ${b}">${Array.from({ length: b }, (_, i) => `<i class="${i < a ? 'on' : ''}"></i>`).join('')}</span>`;
  return tab
    ? `<button type="button" class="tab ${mira === r.id ? 'on' : ''}" data-r2="${r.id}" aria-pressed="${mira === r.id}"><b>${r.nombre}</b>${pips}${fmt === 'tumbado' ? `<small>${r.lema}</small>` : ''}</button>`
    : `<header class="crt"><h4>${r.nombre}</h4><p>${r.lema}</p>${pips}</header>`;
};

/* ---------- La ventana ---------- */

const TALLA: Record<Fmt, [number, number]> = {
  pc: [1080, 720],
  movil: [390, 744],
  tumbado: [768, 334],
};
const scroll: Record<string, number> = {};
const v = $('#ventana');
const marco = $('#marco');

function dibuja(resto = true) {
  v.querySelectorAll<HTMLElement>('.arb').forEach((a) => {
    scroll[a.dataset.arb!] = resto ? a.scrollHeight - a.scrollTop - a.clientHeight : 0;
  });
  const [w, h] = TALLA[fmt];
  document.querySelectorAll<HTMLElement>('[data-op]').forEach((b) => {
    const [k, x] = b.dataset.op!.split(':');
    b.setAttribute('aria-pressed', String({ piel, fmt, partida }[k as 'piel'] === x));
  });
  marco.style.height = 'auto';
  v.className = `v ${piel} f-${fmt}`;
  v.style.width = `${w}px`;
  if (piel === 'ahora') {
    v.style.height = 'auto';
    v.innerHTML = `<img src="${window.AHORA[fmt]}" alt="La ventana de ahora">`;
    escala();
    return;
  }
  v.style.height = `${h}px`;
  const c = C.find((x) => x.id === cls)!;
  const cab = `<header class="cab"><i class="arbolito"></i><div><h3>El Roble</h3><p>Nv ${P.planta} · hasta Nv ${[0, 8, 12, 15][P.planta]}</p></div><span class="bol">${fmt === 'pc' ? `<span>${moneda}${miles(P.oro)}</span>` : ''}<span><i class="mat hierbas"></i>6</span><span><i class="mat cristal"></i>4</span></span><button type="button" class="liso">Sala</button><button type="button" class="x" aria-label="Cerrar">×</button></header>`;
  const cl = `<nav class="cls">${C.map((x) => {
    const [a, b] = cuenta(x);
    return `<button type="button" class="${x.id === cls ? 'on' : ''}" data-c="${x.id}" aria-pressed="${x.id === cls}" style="--luz:${x.luz}"><i class="orb"></i><span>${x.nombre}</span><small>${a}/${b}</small></button>`;
  }).join('')}</nav>`;
  const una = c.ramas.find((r) => r.id === mira)!;
  const tabs = `<nav class="tabs">${c.ramas.map((r) => cartela(c, r, true)).join('')}</nav>`;
  const lema = `<p class="lema">${una.lema}</p>`;
  if (fmt === 'pc')
    v.innerHTML = `${cab}<div class="cue"><aside>${detalle()}${curso()}${espera()}${ayuda()}</aside><div class="der">${cl}<div class="dos">${c.ramas.map((r) => `<section>${cartela(c, r)}${arbol(r.id, 348)}</section>`).join('')}</div></div></div>`;
  else if (fmt === 'tumbado')
    v.innerHTML = `${cab}<div class="cue"><aside>${detalle()}${curso()}${espera()}</aside><div class="der">${cl}${tabs}${arbol(una.id, 440)}</div></div>`;
  else
    v.innerHTML = `${cab}<div class="tira">${curso()}<button type="button" class="liso mas" data-a="abre" aria-expanded="${abierta}">En espera<b>${Math.max(0, P.cola.length - 1)}/5</b></button></div>${abierta ? `<div class="desp">${espera()}${ayuda()}</div>` : ''}${cl}${tabs}${lema}${arbol(una.id, 382)}${sel ? detalle() : ''}`;
  v.querySelectorAll<HTMLCanvasElement>('canvas[data-f]').forEach((cv) =>
    fruto(cv, nodo(cv.dataset.f!), cv.dataset.e as Estado, piel as Piel, I, P.frac),
  );
  v.querySelectorAll<HTMLCanvasElement>('canvas.mad').forEach((cv) => {
    const W = Number(cv.dataset.w);
    const ss = sitios(
      c.nodos.filter((n) => !n.rama || n.rama === cv.dataset.r),
      W,
    );
    lienzo(cv, pinta(W, piel as Piel, ss, estado, P.visto[cls] ?? 1));
  });
  v.querySelectorAll<HTMLElement>('.arb').forEach((a) => {
    a.scrollTop = a.scrollHeight - a.clientHeight - (scroll[a.dataset.arb!] ?? 0);
  });
  // En el móvil el detalle tapa el pie del árbol: se deja sitio y el elegido queda a la vista.
  const det = v.querySelector<HTMLElement>(':scope > .det');
  const a = det && v.querySelector<HTMLElement>('.arb');
  if (det && a) {
    $('.lie', a).style.marginBottom = `${det.offsetHeight}px`;
    const n = a.querySelector<HTMLElement>('.nd.sel');
    if (n) a.scrollTop = Math.max(0, n.offsetTop - 70);
  }
  escala();
}
function escala() {
  const k = Math.min(1, marco.clientWidth / TALLA[fmt][0]);
  v.style.zoom = String(k);
}

let subiendo = false;
/** Media jornada: avanza la savia; al acabar una, sube por su rama y se enciende el fruto. */
function avanza() {
  const id = P.cola[0];
  if (!id || piel === 'ahora' || subiendo) return;
  const n = nodo(id);
  P.frac += (0.5 * ritmo()) / n.dias;
  if (P.frac < 1) return dibuja();
  cls = claseDe(id).id;
  mira = n.rama!;
  const lie = () => v.querySelector<HTMLElement>(`[data-arb="${mira}"] .lie`)!;
  P.frac = 1;
  dibuja();
  subiendo = true;
  const fin = () => {
    subiendo = false;
    if (P.cola[0] !== id) return;
    P.hecho.add(id);
    P.cola.shift();
    P.frac = 0;
    nace = id;
    dibuja();
    nace = null;
  };
  const el = lie();
  const W = el.clientWidth / 2;
  const s = sitios(
    C.find((x) => x.id === cls)!.nodos.filter((x) => !x.rama || x.rama === mira),
    W,
  ).find((x) => x.n.id === id)!;
  el.querySelector(`[data-n="${id}"]`)?.scrollIntoView({ block: 'nearest' });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return fin();
  const cam = s.lado ? rama(s).slice(0, 4) : [];
  const pts = [[0, 20], [4, s.up / 2], ...cam.map(([x, u]) => [x, u]), [s.x, s.up]];
  for (let i = 0; i < 6; i++) {
    const g = document.createElement('i');
    g.className = 'gota';
    el.append(g);
    g.animate(
      pts.map(([x, u]) => ({ left: `${(W / 2 + x!) * 2}px`, bottom: `${u! * 2}px` })),
      { duration: 900, delay: i * 70, fill: 'both', easing: 'steps(22)' },
    );
  }
  setTimeout(fin, 1300);
}

document.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>('button');
  if (!b) return;
  const d = b.dataset;
  if (d.op) {
    const [k, x] = d.op.split(':') as [string, string];
    if (k === 'piel') piel = x as Piel;
    if (k === 'fmt') {
      fmt = x as Fmt;
      if (fmt === 'movil') sel = null;
      const suya = sel && nodo(sel).rama;
      if (suya) mira = suya;
    }
    if (k === 'partida') {
      partida = x;
      P = PARTIDAS[x]!();
    }
  } else if (d.va) return avanza();
  else if (d.c) {
    cls = d.c;
    mira = C.find((c) => c.id === cls)!.ramas[0]!.id;
    sel = null;
  } else if (d.r2) {
    mira = d.r2;
    sel = null;
  } else if (d.n) {
    const n = nodo(d.n);
    const mismo = sel === d.n && b.classList.contains('nd');
    sel = mismo ? null : d.n;
    cls = claseDe(d.n).id;
    if (n.rama) mira = n.rama;
    else if (!C.find((c) => c.id === cls)!.ramas.some((r) => r.id === mira))
      mira = C.find((c) => c.id === cls)!.ramas[0]!.id;
    abierta = false;
  } else if (d.a === 'cierra') sel = null;
  else if (d.a === 'abre') abierta = !abierta;
  else if (d.a === 'pon' && sel) {
    P.oro -= nodo(sel).oro;
    P.cola.push(sel);
  } else if (d.a === 'quita' && sel) {
    const i = P.cola.indexOf(sel);
    P.cola.splice(i, 1);
    if (!i) P.frac = 0;
    P.oro += nodo(sel).oro / (i ? 1 : 2);
  } else if (d.a === 'sube' && sel) {
    const i = P.cola.indexOf(sel);
    P.cola.splice(i, 1);
    P.cola.splice(i - 1, 0, sel);
  } else if (d.a === 'mejora') P.planta = Math.min(3, P.planta + 1);
  else return;
  dibuja(!d.op?.startsWith('fmt'));
});
const mide = new ResizeObserver(escala);
mide.observe(marco);

/* ---------- Los puntos ---------- */

type Q = { id: string; n: string; d: string; o?: [string, string, string, boolean?][] };
const QS: Q[] = [
  {
    id: 'direccion',
    n: 'La dirección',
    d: 'Se cambian arriba, en la maqueta. Se puede mezclar: «A con la columna de B».',
    o: [
      [
        'A',
        'El roble vivo',
        'El mismo roble de la escena, de noche dentro de la sala, con los frutos colgando. Pega con lo que se ve al abrir la ventana.',
        true,
      ],
      [
        'B',
        'El códice de fray Ovidio',
        'Un libro abierto: el árbol a tinta y lo investigado en pan de oro. Lo más distinto del resto de ventanas, siempre claro.',
      ],
      [
        'C',
        'La talla',
        'Un tablón tallado, con metal que rellena los surcos al investigar. La más sobria y la más legible.',
      ],
    ],
  },
  {
    id: 'arbol',
    n: 'Un árbol que crece de verdad',
    d: 'Tronco torcido con corteza y raíces, ramas curvas y habilidades que cuelgan a distinta altura. Lo pinta el mismo código que el roble de la escena, así que cada rama sale distinta sin dibujar nada a mano.',
  },
  {
    id: 'estados',
    n: 'Los estados, en el árbol',
    d: 'Investigada: ficha clara con marco dorado, su halo del color de la clase (el del orbe de la escena) y hojas en su rama. Investigando: se llena de savia. En espera: marco dorado y su turno. Se puede: marco de madera y su precio. Falta planta: hierro apagado y candado. Sin descubrir: un capullo con «?», sin letrero. En las tres se mantiene la forma por tipo y la barra de color.',
  },
  {
    id: 'plantas',
    n: 'Las plantas de la sala, en el árbol',
    d: 'Una viga marca hasta dónde llega cada planta de El Roble («Planta 2 · hasta Nv 12», con candado). Hoy eso solo se lee nodo a nodo.',
  },
  {
    id: 'lema',
    n: 'El lema de cada rama',
    d: 'Bajo el nombre de la rama en escritorio; en el móvil, una línea bajo las pestañas; tumbado, dentro de cada una. Igual en «Habilidades» de la ficha. Las cuentas «1/6» pasan a marcas que se llenan.',
  },
  {
    id: 'columna',
    n: 'La columna',
    d: 'Tres pesos en vez de uno: arriba, el detalle, en pergamino claro, lo que más destaca; luego lo que se investiga; y la espera, en una repisa de cinco huecos en vez de una lista (se ve lo que cabe; se toca uno para quitarlo o adelantarlo). La ayuda, en una línea.',
  },
  {
    id: 'clases',
    n: 'Las clases',
    d: 'Cada una con el orbe de su color, el mismo que cuelga en la escena, en vez del icono de su pasiva.',
  },
  {
    id: 'marco',
    n: 'Marco y botones con relieve',
    d: 'Marco de madera, cabecera como un cartel, botones con canto y sombra. Solo en esta ventana y en el árbol de la ficha.',
  },
  {
    id: 'animaciones',
    n: 'Animaciones discretas',
    d: 'Al acabar una habilidad, la savia sube por el tronco y el fruto se enciende (botón «Pasar medio día»). De fondo, los halos laten despacio y hay alguna luciérnaga. Con «reducir movimiento», nada se mueve.',
  },
  {
    id: 'estilos',
    n: 'Madera y cristal',
    d: 'El árbol se ve igual en los dos estilos de Ajustes; el marco, los botones y las letras siguen el elegido.',
    o: [
      [
        'A',
        'Igual en los dos estilos',
        'Un solo aspecto, el de la maqueta, elija lo que elija el jugador. Más carácter y menos que mantener.',
        true,
      ],
      [
        'B',
        'El árbol igual; el marco, según el estilo',
        'Con cristal, la ventana sigue oscura y lisa alrededor del árbol.',
      ],
    ],
  },
  {
    id: 'ficha',
    n: 'También en la ficha del héroe',
    d: '«Habilidades» usa el mismo árbol y las mismas fichas con relieve (también en las ranuras), con su lema.',
  },
];
const CLAVE = 'roble-premium-v1';
let st: Record<string, { v?: string; nota?: string }> = {};
try {
  st = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
} catch {
  /* sin memoria */
}
const guarda = () => {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(st));
  } catch {
    /* sin memoria */
  }
};
$('#qs').innerHTML = QS.map(
  (q) =>
    `<section class="q"><div><h3>${q.n}</h3><p>${q.id === 'estilos' ? 'Ajustes deja elegir entre dos estilos de interfaz. Qué hace esta ventana con ellos.' : q.d}</p></div><div class="res" data-q="${q.id}">${
      q.o
        ? q.o
            .map(
              ([k, t, d, r]) =>
                `<button type="button" class="opc" data-v="${k}"><b>${k}. ${t}${r ? ' <i>propuesta</i>' : ''}</b><span>${d}</span></button>`,
            )
            .join('')
        : `<div class="tri">${['Vale', 'Cambiar', 'Fuera'].map((x) => `<button type="button" data-v="${x}">${x}</button>`).join('')}</div>`
    }<textarea id="n-${q.id}" rows="1" placeholder="Nota" aria-label="Nota: ${q.n}"></textarea></div></section>`,
).join('');
const marca = () => {
  document
    .querySelectorAll<HTMLElement>('.res')
    .forEach((r) =>
      r
        .querySelectorAll<HTMLElement>('[data-v]')
        .forEach((b) =>
          b.setAttribute('aria-pressed', String(st[r.dataset.q!]?.v === b.dataset.v)),
        ),
    );
  $('#van').textContent = `${QS.filter((q) => st[q.id]?.v).length} de ${QS.length} respondidos`;
  guarda();
};
$('#qs').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-v]');
  if (!b) return;
  const q = b.closest<HTMLElement>('.res')!.dataset.q!;
  st[q] = { ...st[q], v: st[q]?.v === b.dataset.v ? undefined : b.dataset.v };
  marca();
});
for (const q of QS) {
  const a = $<HTMLTextAreaElement>(`#n-${q.id}`);
  a.value = st[q.id]?.nota ?? '';
  a.addEventListener('input', () => {
    st[q.id] = { ...st[q.id], nota: a.value };
    guarda();
  });
}
$('#copia').addEventListener('click', async () => {
  const txt = QS.map((q) => {
    const s = st[q.id] ?? {};
    const o = q.o?.find((x) => x[0] === s.v);
    return `${q.n}: ${o ? `${o[0]} (${o[1]})` : (s.v ?? 'sin responder')}${s.nota?.trim() ? ` · ${s.nota.trim()}` : ''}`;
  }).join('\n');
  try {
    await navigator.clipboard.writeText(txt);
    $('#van').textContent = 'Copiado. Pégalo en el chat.';
  } catch {
    const p = $('#crudo');
    p.hidden = false;
    p.textContent = txt;
    $('#van').textContent = 'No se pudo copiar: selecciona el texto de abajo.';
  }
});
if (fmt === 'movil') sel = null;
marca();
dibuja(false);
