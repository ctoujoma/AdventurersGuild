/** La página para decidir El Palomar (ver `monta.mjs`). No es código del juego. */
import { P } from '../../src/art/palette';
import { PixelBuffer } from '../../src/art/pixel';
import { bufferCanvas } from '../../src/art/canvas';
import { sprite } from '../../src/art/pets';
import { NIDO, nidoGrande, nidoTira, type Pintada } from './aves';
import { AMIGOS, Diorama, imagen, type Amigo, type Opciones, type Vista } from './diorama';
import {
  CASOS,
  COMARCA,
  CUANDO,
  ESTANCIAS,
  HECHOS,
  NIVELES,
  PUNTOS,
  type Decision,
  type Punto,
} from './puntos';
import { alto } from './asoma';
import { TRAMOS, escudito, nido, ocupa } from './torre';

type Hijo = Node | string | null | undefined | false;
/** `h('div.clase', { onclick }, hijos…)` */
function h<T extends HTMLElement = HTMLElement>(
  q: string,
  at: Record<string, unknown> = {},
  ...hijos: Hijo[]
): T {
  const [tag, ...cl] = q.split('.');
  const e = document.createElement(tag!) as T;
  if (cl.length) e.className = cl.join(' ');
  for (const [k, v] of Object.entries(at))
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k.startsWith('aria-')) e.setAttribute(k, String(v));
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, String(v));
  e.append(...(hijos.filter((x) => x) as (Node | string)[]));
  return e;
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

// ---------- Dibujos pequeños ----------

const copia = (b: PixelBuffer) => {
  const c = bufferCanvas(b);
  c.setAttribute('aria-hidden', 'true');
  return c;
};
/** Un nido suelto con su paloma (o vacío). */
const nidito = (a: Amigo | null) => {
  const b = new PixelBuffer(13, 16);
  nido(b, { x: 1, y: 1 });
  if (a) {
    const ave = nidoTira(a.raza)[a.esta ? NIDO.frente : NIDO.duerme]!;
    ocupa(b, { x: 1, y: 0 }, ave, a.esta, a.escudo);
  }
  return copia(b);
};
const escudo = (i: number) => {
  const b = new PixelBuffer(7, 7);
  if (i >= 0) escudito(b, 0, 0, i);
  else {
    // Los del juego: gris, con una jarra.
    b.rect(0, 0, 7, 4, P.steel);
    b.hline(1, 4, 5, P.steel);
    b.hline(2, 5, 3, P.steel);
    b.hline(0, 0, 7, P.fog);
    b.rect(2, 2, 2, 2, P.mist);
    b.set(4, 2, P.mist);
  }
  const c = copia(b);
  c.style.cssText = 'width:21px;height:21px';
  return c;
};
const C = {
  k: P.black,
  o: P.oak,
  t: P.tan,
  s: P.sand,
  w: P.white,
  f: P.fog,
  g: P.gold,
  r: P.red,
  v: P.wine,
};
const ICONO: Record<string, string[]> = {
  Amigos: [
    '...www....',
    '..wwwww...',
    '..wkwkw...',
    '..wwgww...',
    '.fwwwwwf..',
    '.ffwwwff..',
    '..fffff...',
    'ttttttttt.',
  ],
  Noticias: [
    'ssssssss..',
    'skkkkkks..',
    'ssssssss..',
    'skkskkks..',
    'skkskkks..',
    'ssssssss..',
    'skkkkkks..',
    'ssssssss..',
  ],
  Retos: [
    'f......f..',
    'ff....ff..',
    '.ff..ff...',
    '..ffff....',
    '...ff.....',
    'g.f..f.g..',
    '.gg..gg...',
    '.ogg.go...',
  ],
  Envíos: [
    '..r..r....',
    '...rr.....',
    'ttttrtttt.',
    'ttttrtttt.',
    'rrrrrrrrr.',
    'ttttrtttt.',
    'ttttrtttt.',
    'oooooooo..',
  ],
};
const icono = (n: string) => copia(sprite(ICONO[n]!, C));

// ---------- Respuestas ----------

type Resp = { opcion?: string; estado?: string; nota?: string; cuando?: string };
type Snap = { docs: { id: string; data(): Resp }[] };
interface Db {
  doc(p: string): { set(d: Resp): Promise<void> };
  collection(p: string): {
    onSnapshot(ok: (s: Snap) => void, mal: (e: { code?: string }) => void): void;
  };
}
const TODAS = PUNTOS.flatMap((p) => p.decisiones);
let resp: Record<string, Resp> = {};
let db: Db | null = null;
let leido = false;
const colas = new Map<string, Promise<void>>();
/** Lo que va de camino: manda sobre lo que llegue de lo guardado hasta que acabe de guardarse. */
const deCamino = new Map<string, Resp>();

const recado = (t: string, ms = 2600) => {
  const r = $('#recado');
  r.textContent = t;
  r.hidden = false;
  clearTimeout(Number(r.dataset.t));
  r.dataset.t = String(setTimeout(() => (r.hidden = true), ms));
};
function guarda(id: string, d: Resp) {
  const r = (resp[id] = { ...d, cuando: new Date().toISOString() });
  refresca();
  if (!db)
    return recado('Apuntado aquí, pero no guardado: usa «Copiar» y pégalo en el chat.', 4200);
  deCamino.set(id, r);
  const antes = colas.get(id) ?? Promise.resolve();
  const va = antes
    .then(() => db!.doc(`respuestas/${id}`).set(r))
    .catch((e: { code?: string }) =>
      recado(
        e?.code === 'not_granted'
          ? 'No tienes permiso para contestar.'
          : 'No se ha guardado. Prueba otra vez.',
        4200,
      ),
    )
    .then(() => {
      if (deCamino.get(id) === r) deCamino.delete(id);
    });
  colas.set(id, va);
}
const contesta = (d: Decision, opcion: string) =>
  guarda(d.id, { opcion, estado: opcion === d.rec ? 'aprobada' : 'cambiar' });

// ---------- Los bocetos ----------

const vivo = (o: Opciones, cls = 'marco', nombre?: string) => {
  const c = h<HTMLCanvasElement>(
    'canvas',
    nombre ? { role: 'img', 'aria-label': nombre } : { 'aria-hidden': 'true' },
  );
  const caja = h(`div.${cls}`, {}, c);
  // (Se monta al estar en la página: necesita saber cuánto mide.)
  queueMicrotask(() => {
    (caja as HTMLElement & { d?: Diorama }).d = new Diorama(c, o);
  });
  return caja as HTMLElement & { d?: Diorama };
};
const negrita = (t: string) => t.split('**').map((x, i) => (i % 2 ? h('b', {}, x) : x));

const gaceta = (n = 5) =>
  h(
    'article.gaceta',
    {},
    h('h3', {}, 'La Gaceta de la Comarca'),
    h('div.pie', {}, h('span', {}, 'Número 14'), h('span', {}, '26 de diciembre')),
    h(
      'ul',
      {},
      ...HECHOS.slice(0, n).map(([, , t]) => {
        const quien = AMIGOS.find((a) => t.includes(`**${a.nombre}**`))!;
        const b = new PixelBuffer(9, 9);
        escudito(b, 1, 2, quien.escudo);
        return h('li', {}, copia(b), h('span', {}, ...negrita(t)));
      }),
    ),
  );

/** Unas teclas que cambian un boceto y se marcan solas. */
function teclas(alCambiar: () => void) {
  const bs: [HTMLElement, () => boolean][] = [];
  const mira = () => {
    for (const [e, on] of bs) e.setAttribute('aria-pressed', String(on()));
    alCambiar();
  };
  const b = (t: string, f: () => void, on: () => boolean) => {
    const e = h(
      'button.tecla',
      {
        'aria-pressed': on(),
        onclick: () => {
          f();
          mira();
        },
      },
      t,
    );
    bs.push([e, on]);
    return e;
  };
  return { b, mira };
}

/** La ruina, en su taberna y en la del primer día. */
function ruina(): HTMLElement {
  let casa: 'tuya' | 'dia1' = 'tuya';
  let [noche, amigos] = [false, 0];
  const c = vivo(
    { vista: 'lejos', casa, nivel: 0, amigos },
    'marco',
    'La ruina, detrás de tu taberna',
  );
  const { b } = teclas(() => c.d!.pon({ casa, noche, amigos }));
  return h(
    'div.asoma',
    {},
    c,
    h(
      'div.tira',
      {},
      b(
        'Tu taberna',
        () => (casa = 'tuya'),
        () => casa === 'tuya',
      ),
      b(
        'El primer día',
        () => (casa = 'dia1'),
        () => casa === 'dia1',
      ),
      h('span.hueco'),
      b(
        'Noche',
        () => (noche = !noche),
        () => noche,
      ),
      b(
        'Con palomas esperando',
        () => (amigos = amigos ? 0 : 9),
        () => amigos > 0,
      ),
    ),
  );
}

/** Los casos difíciles: cada taberna, con su torre. */
function casos(): HTMLElement {
  let caso = CASOS[0]!;
  let despues = true;
  const img = h('img', { width: 1060, height: 1420, loading: 'lazy' }) as HTMLImageElement;
  const pie = h('p.sub-b', { 'aria-live': 'polite' });
  const pinta = () => {
    const f = caso.antes ? (despues ? 'despues' : 'antes') : caso.id;
    img.src = `img/c-${f}.webp`;
    pie.textContent =
      caso.antes && !despues ? 'Tres plantas, y la torre detrás de su escalera.' : caso.d;
    img.alt = `${caso.t}. ${pie.textContent}`;
    otra.hidden = !caso.antes;
  };
  const { b, mira } = teclas(pinta);
  const otra = h(
    'div.tira',
    {},
    b(
      'Antes',
      () => (despues = false),
      () => !despues,
    ),
    b(
      'Después',
      () => (despues = true),
      () => despues,
    ),
  );
  const lista = h(
    'div.tira',
    {},
    ...CASOS.map((c) =>
      b(
        c.t,
        () => (caso = c),
        () => caso === c,
      ),
    ),
  );
  mira();
  return h(
    'div.casos',
    {},
    h('h3', {}, 'Los casos difíciles'),
    lista,
    h('div.caso', {}, img, h('div', {}, pie, otra)),
  );
}

/** Pintar la paloma por zonas, y verla en su nido grande con el escudo de la casa. */
function pintapalomas(): HTMLElement {
  const COLOR: [string, string, string][] = [
    ['Blanco', P.white, P.mist],
    ['Gris', P.fog, P.steel],
    ['Canela', P.tan, P.clay],
    ['Pizarra', P.steel, P.slate],
    ['Noche', P.slate, P.navy],
    ['Rojo', P.red, P.wine],
    ['Oro', P.gold, P.amber],
    ['Verde', P.leaf, P.forest],
    ['Azul', P.sky, P.ocean],
    ['Rosa', P.rose, P.coral],
  ];
  const ZONAS: [string, 'w' | 'n' | 'a' | 'l'][] = [
    ['Cuerpo', 'w'],
    ['Cuello', 'n'],
    ['Alas', 'a'],
    ['Lazo', 'l'],
  ];
  const mia: Pintada = {
    id: 'mia',
    w: P.white,
    g: P.mist,
    n: P.sky,
    a: P.steel,
    l: P.red,
  };
  const cara = h('div.ave');
  const pinta = () => {
    const b = new PixelBuffer(17, 16);
    b.rect(0, 0, 17, 16, P.black);
    b.rect(0, 0, 17, 13, P.rust);
    b.rect(1, 1, 15, 12, P.amber);
    b.hline(0, 14, 17, P.sand);
    b.hline(0, 15, 17, P.rust);
    b.hline(1, 13, 15, P.gold);
    b.blit(nidoGrande(mia)[NIDO.frente]!, 3, 2);
    cara.replaceChildren(copia(b));
  };
  const { b, mira } = teclas(pinta);
  const zonas = ZONAS.map(([nombre, z]) =>
    h(
      'div.zona',
      { role: 'group', 'aria-label': nombre },
      h('b', {}, nombre),
      h(
        'div.muestras',
        {},
        ...COLOR.map(([t, claro, oscuro]) => {
          const e = b(
            '',
            () => {
              mia[z] = claro;
              if (z === 'w') mia.g = oscuro;
            },
            () => mia[z] === claro,
          );
          e.className = 'color';
          e.setAttribute('aria-label', t);
          e.title = t;
          e.style.background = claro;
          return e;
        }),
      ),
    ),
  );
  mira();
  const azar = h(
    'button.tecla',
    {
      onclick: () => {
        const uno = () => COLOR[Math.floor(Math.random() * COLOR.length)]!;
        const [, w, g] = uno();
        Object.assign(mia, { w, g, n: uno()[1], a: uno()[1], l: uno()[1] });
        mira();
      },
    },
    'Al azar',
  );
  return h('div.pinta', {}, h('div', {}, cara, azar), h('div', {}, ...zonas));
}

/** Los dos cortes de la torre, uno al lado del otro, con la vista donde se quiera. */
function cortes(): HTMLElement {
  let alta = false;
  const lados = [
    ['redondo', 'Redondo', 'Asoma el borde de los pisos y el tejado entero.'],
    ['recto', 'Recto, por la mitad', 'Como las demás salas. El tejado, con su hastial.'],
  ] as const;
  const fotos = lados.map(([c, t]) => {
    const img = h<HTMLImageElement>('img', {
      width: 400,
      height: 640,
      alt: `Corte: ${t.toLowerCase()}`,
    });
    return { c, img };
  });
  const barra = h<HTMLInputElement>('input', {
    type: 'range',
    min: 0,
    max: 4,
    step: 1,
    value: 2,
    'aria-label': 'Correr la vista de lado',
    oninput: () => pinta(),
  });
  const teclas = (['Desde abajo', 'A su altura'] as const).map((t, i) =>
    h(
      'button.tecla',
      {
        onclick: () => {
          alta = i === 1;
          pinta();
        },
      },
      t,
    ),
  );
  const pinta = () => {
    for (const f of fotos) f.img.src = `img/${f.c}-${alta ? 'alta' : 'baja'}-${barra.value}.webp`;
    teclas.forEach((b, i) => b.setAttribute('aria-pressed', String(alta === (i === 1))));
  };
  pinta();
  return h(
    'div.cortes',
    {},
    h(
      'div.dos',
      {},
      ...lados.map(([, t, d], i) =>
        h('figure', {}, fotos[i]!.img, h('figcaption', {}, h('b', {}, t), h('small', {}, d))),
      ),
    ),
    barra,
    h('div.teclas', {}, ...teclas),
    h(
      'p.sub-b',
      {},
      'Corre la vista de lado y elige desde dónde se mira. Las dos cambian a la vez.',
    ),
  );
}

const BOCETOS: Record<string, () => HTMLElement> = {
  estancias: () =>
    h(
      'div',
      {},
      h(
        'div.leyenda',
        { 'aria-hidden': 'true' },
        ...(['ya', 'con', 'luego'] as const).map((c) => h(`span.${c}`, {}, h('i'), CUANDO[c])),
      ),
      h(
        'div.cuatro',
        {},
        ...ESTANCIAS.map((e) =>
          h(
            'div.estancia',
            {},
            vivo({ ancho: () => 236, vista: e.id, nivel: 3, noche: true, amigos: 9 }),
            h(
              'div',
              {},
              h('h3', {}, e.nombre),
              h('p', {}, e.que),
              h(
                'ul',
                {},
                ...e.cosas.map(([t, d, c]) =>
                  h(`li.${c}`, { title: CUANDO[c] }, t, h('small', {}, d)),
                ),
              ),
            ),
          ),
        ),
      ),
    ),
  gente: () => {
    const f = h(
      'div.sube',
      {},
      ...(
        [
          [
            'corte7',
            600,
            780,
            'Tu escalera de la derecha',
            'Sube un tramo más y entra en la torre.',
          ],
          [
            'corte1',
            600,
            780,
            'Tu otra escalera',
            'Aquí también cabe, aunque queda pegada al vigía. Por eso sale sola en la otra.',
          ],
          [
            'gente',
            380,
            610,
            'Dentro de la torre',
            'Uno sube a echar grano, otra lee el tablón, dos miran la mesa.',
          ],
        ] as const
      ).map(([f, w, a, t, d]) =>
        h(
          'figure',
          {},
          h('img', {
            src: `img/${f}.webp`,
            width: w,
            height: a,
            alt: `${t}. ${d}`,
            loading: 'lazy',
          }),
          h('figcaption', {}, h('b', {}, t), h('small', {}, d)),
        ),
      ),
    );
    return h('div', {}, f, h('h3.sub-h', {}, 'Los dos cortes'), cortes());
  },
  asoma: () => {
    const c = vivo(
      { vista: 'lejos', casa: 'tuya', nivel: 3, amigos: 9 },
      'marco',
      'La torre, detrás de tu taberna',
    );
    const pie = h('p.sub-b', { 'aria-live': 'polite' });
    const bs: [HTMLElement, () => boolean][] = [];
    const mira = () => {
      for (const [b, on] of bs) b.setAttribute('aria-pressed', String(on()));
      const d = c.d!;
      pie.textContent =
        d.casa === 'tuya'
          ? 'Tu taberna: detrás de tu escalera de la derecha, con tu teja y tus colores.'
          : 'La taberna del primer día: ya destaca, y crecerá con ella.';
    };
    const b = (t: string, f: () => void, on: () => boolean) => {
      const e = h(
        'button.tecla',
        {
          onclick: () => {
            f();
            mira();
          },
        },
        t,
      );
      bs.push([e, on]);
      return e;
    };
    const caja = h(
      'div.asoma',
      {},
      c,
      h(
        'div.tira',
        {},
        b(
          'De lejos',
          () => c.d!.mira('lejos'),
          () => c.d!.vista === 'lejos',
        ),
        b(
          'De cerca',
          () => c.d!.mira('entera'),
          () => c.d!.vista === 'entera',
        ),
        h('span.hueco'),
        b(
          'Tu taberna',
          () => c.d!.pon({ casa: 'tuya' }),
          () => c.d!.casa === 'tuya',
        ),
        b(
          'El primer día',
          () => c.d!.pon({ casa: 'dia1' }),
          () => c.d!.casa === 'dia1',
        ),
        h('span.hueco'),
        b(
          'Noche',
          () => c.d!.pon({ noche: !c.d!.noche }),
          () => c.d!.noche,
        ),
      ),
      pie,
    );
    queueMicrotask(mira);
    return h('div', {}, caja, casos());
  },
  calendario: () => {
    const dia = (d: number) => `${((d - 1) / 109) * 100}%`;
    const marca = (d: number, t: string, s: string) =>
      h('span', { style: `left:${dia(d)}` }, t, h('small', {}, s));
    const barra = (t: string, d: number, txt: string, rec = false) => [
      h('b', {}, t),
      h(`div.barra${rec ? '.rec' : ''}`, {}, h('i', { style: `left:${dia(d)}` }, txt)),
    ];
    return h(
      'div',
      {},
      ruina(),
      h(
        'div.desliza',
        { tabindex: 0, role: 'group', 'aria-label': 'Desde qué día se podría reparar' },
        h(
          'div.linea',
          {},
          h('span'),
          h(
            'div.dias',
            {},
            marca(5, 'Día 1', 'ruina'),
            marca(28, 'Día 28', 'fin de la deuda'),
            marca(58, 'Día 58', 'el más rápido'),
            marca(101, 'Día 101', 'el más lento'),
          ),
          ...barra('Se ve la ruina', 1, 'Asoma detrás del tejado'),
          ...barra('Se repara', 68, 'Cuatro de nivel 15', true),
        ),
      ),
      h(
        'p.sub-b',
        {},
        'Hacia el día 68 según el simulador (12 partidas, sin Beta), que juega bastante bien: una persona tardará más.',
      ),
    );
  },
  niveles: () => {
    const cs = NIVELES.map((n, i) =>
      vivo(
        {
          ancho: () => 300,
          vista: { cx: 0, cy: -205 },
          casa: 'tuya',
          nivel: i,
          amigos: i ? 9 : 0,
        },
        'marco',
        n.t,
      ),
    );
    let casa: 'tuya' | 'dia1' = 'tuya';
    let noche = false;
    const bs: [HTMLElement, () => boolean][] = [];
    const b = (t: string, f: () => void, on: () => boolean) => {
      const e = h(
        'button.tecla',
        {
          'aria-pressed': on(),
          onclick: () => {
            f();
            for (const c of cs) c.d!.pon({ casa, noche });
            for (const [x, y] of bs) x.setAttribute('aria-pressed', String(y()));
          },
        },
        t,
      );
      bs.push([e, on]);
      return e;
    };
    return h(
      'div',
      {},
      h(
        'div.tira',
        { style: 'margin-bottom:12px' },
        b(
          'Tu taberna',
          () => (casa = 'tuya'),
          () => casa === 'tuya',
        ),
        b(
          'El primer día',
          () => (casa = 'dia1'),
          () => casa === 'dia1',
        ),
        h('span.hueco'),
        b(
          'Noche',
          () => (noche = !noche),
          () => noche,
        ),
      ),
      h(
        'div.desliza',
        { tabindex: 0, role: 'group', 'aria-label': 'Los cuatro estados de la torre' },
        h(
          'div.niveles',
          {},
          ...NIVELES.map((n, i) =>
            h(
              'figure',
              {},
              cs[i]!,
              h(
                'figcaption',
                {},
                h('b', {}, n.t),
                h('small', {}, n.precio),
                h('ul', {}, ...n.cosas.map((x) => h('li', {}, x))),
              ),
            ),
          ),
        ),
      ),
    );
  },
  gestos: () => {
    const g = (t: string, d: string, o: Partial<Opciones>) =>
      h(
        'figure',
        {},
        vivo({ ancho: () => 132, vista: { cx: 0, cy: -84 }, ...o }, 'marco', t),
        h('figcaption', {}, h('b', {}, t), h('small', {}, d)),
      );
    const gs = h(
      'div.gestos',
      {},
      g('Está jugando · No está', 'Encendido y despierta, o a oscuras y dormida.', {
        noche: true,
        amigos: 8,
        vista: { cx: -36, cy: -88 },
        ancho: () => 90,
      }),
      g('Le retas', 'Su paloma sale por el arco con tu carta y vuelve con la respuesta.', {
        bucle: (d) => d.reta(0),
        cada: 7,
      }),
      g('Te retan', 'Entra una con el sobre lacrado, se planta en el comedero y sale el aviso.', {
        bucle: (d) => {
          d.contesta(2);
          d.teReta(2);
        },
        cada: 7,
      }),
      g('Llega la gaceta', 'El cuervo se posa en la buhardilla con el periódico.', {
        bucle: (d) => d.gaceta(),
        cada: 8,
        vista: { cx: 0, cy: -180 },
        ancho: () => 170,
      }),
      g('Con 0 amigos', 'Migas, los nidos vacíos y el comedero lleno.', {
        amigos: 0,
        ancho: () => 190,
      }),
      ...TRAMOS.map((n, i) =>
        g(
          `Hasta ${n} amigos`,
          [
            'Así empieza: palomas grandes, con su escudo colgado.',
            'Al llegar el noveno se amplía solo, gratis.',
            'El máximo. Solo se mueven las despiertas.',
          ][i]!,
          { amigos: n, noche: i > 0, ancho: () => 190 },
        ),
      ),
    );
    return h('div', {}, gs, h('h3.sub-h', {}, 'Pinta tu paloma'), pintapalomas());
  },
  ventana: () => {
    const caja = h('div');
    const pinta = (movil: boolean) => {
      caja.replaceChildren(
        h(
          'div.cambia',
          { role: 'group', 'aria-label': 'Aparato' },
          h('button.tecla', { 'aria-pressed': movil, onclick: () => pinta(true) }, 'Móvil'),
          h('button.tecla', { 'aria-pressed': !movil, onclick: () => pinta(false) }, 'Escritorio'),
        ),
        movil ? ventana(true) : h('div.desliza', { tabindex: 0 }, ventana(false)),
      );
    };
    pinta(true);
    return caja;
  },
  gaceta: () =>
    h(
      'div.dosg',
      {},
      h(
        'div',
        {},
        gaceta(6),
        h(
          'div.j.j-carta.sin-carbon',
          {},
          h('div.j-t', {}, 'Si no tienes a Carbón'),
          h('p', {}, 'La gaceta la trae un cuervo, y no hay ninguno en nómina.'),
          h(
            'span.j-b.oro',
            { style: 'display:grid;place-items:center' },
            'Contratar a Carbón · 80 de oro',
          ),
        ),
      ),
      h(
        'div.desliza',
        { style: 'margin:0;padding:0' },
        h(
          'table.hechos',
          {},
          h(
            'caption',
            {},
            'Lo que manda cada juego al puente: una clave y su hueco. Nada escrito a mano. El nombre lo pone tu lista de amigos.',
          ),
          h('tr', {}, h('th', {}, 'Clave'), h('th', {}, 'Hueco'), h('th', {}, 'Cuándo')),
          ...HECHOS.map(([k, q], i) =>
            h(
              'tr',
              {},
              h('td', {}, h('code', {}, k)),
              h('td', {}, q),
              h(
                'td',
                {},
                [
                  'La primera vez que cae',
                  'Al repelerlo',
                  'Al subir',
                  'Al morir uno de nivel alto',
                  'Al forjarla o encontrarla',
                  'A partir de 10 días',
                  'Al cerrarla',
                  'A partir de 3',
                  'Al acabar el mes',
                ][i]!,
              ),
            ),
          ),
        ),
      ),
    ),
  encender: () => {
    const paso = (t: string, d: string, o: Partial<Opciones>, ...dentro: Hijo[]) =>
      h(
        'figure',
        {},
        vivo({ ancho: () => 270, vista: { cx: 0, cy: -130 }, ...o }),
        h('div.j.j-carta', {}, ...dentro),
        h('figcaption', {}, h('b', {}, t), h('small', {}, d)),
      );
    const b = (t: string, c = '') =>
      h(`span.j-b${c}`, { style: 'display:grid;place-items:center' }, t);
    return h(
      'div.pasos4',
      {},
      paso(
        '1. Lo de los amigos',
        'Antes de cobrar, en llano.',
        { nivel: 0, amigos: 0, vista: { cx: 0, cy: -100 } },
        h('div.j-t', {}, 'Abrir el Palomar'),
        h('p', {}, 'Tus amigos verán:'),
        h(
          'ul',
          {},
          h('li', {}, 'Si tienes el juego abierto.'),
          h('li', {}, 'Tu escudo, tu rango y tus cifras del mes.'),
          h('li', {}, 'Lo más sonado de tu gremio, en su gaceta.'),
          h('li.no', {}, 'No se manda tu partida ni el nombre de tus héroes.'),
        ),
        h('div.par', {}, b('Aceptar y reparar · 2500', '.oro'), b('Ahora no')),
      ),
      paso(
        '2. Mostrarse al mundo, aparte',
        'Al subir a nivel 2. Dos botones iguales, y se cambia luego.',
        { nivel: 2, amigos: 9, noche: true, vista: 'posta' },
        h('div.j-t', {}, '¿Mostrarte al mundo como El Oso Tenaz del Norte?'),
        h(
          'p.j-s',
          { style: 'margin-top:6px' },
          'Te verá cualquiera que mire la Comarca: ese nombre, tu escudo, tu rango y tus cifras del mes.',
        ),
        h(
          'ul',
          {},
          h('li', {}, 'Para el mundo: El Oso Tenaz del Norte. Lo eliges por piezas.'),
          h('li', {}, 'Para tus amigos: El Jarro Partido, el de siempre. Nadie más lo ve.'),
        ),
        h('div', { style: 'margin-top:10px;display:grid' }, b('Cambiar el nombre público')),
        h('div.par', {}, b('Mostrarme'), b('Ahora no')),
      ),
      paso(
        '3. Sin internet, o cerrado',
        'Postigos echados. Si es la red, lo reintenta solo.',
        { cerrado: true, amigos: 9 },
        h('div.j-t', {}, 'No hay línea con la comarca'),
        h(
          'p.j-s',
          { style: 'margin-top:6px' },
          'Las palomas no salen con este tiempo. Lo seguimos intentando. Tus amigos y tu última gaceta están aquí.',
        ),
        h('div', { style: 'margin-top:10px;display:grid' }, b('Probar otra vez')),
      ),
      paso(
        '4. Mientras no se pueda',
        'Con el código de un amigo y la torre aún en ruinas.',
        { nivel: 0, amigos: 0, vista: { cx: 0, cy: -100 } },
        h('div.j-t', {}, 'Nerea te invita'),
        h(
          'p.j-s',
          { style: 'margin-top:6px' },
          'Para responder hay que reparar el Palomar: cuatro héroes de nivel 15 y 2500 de oro. La invitación te espera.',
        ),
        h('div', { style: 'margin-top:10px;display:grid' }, b('Llevas 2 de 4 héroes')),
      ),
    );
  },
  comarca: () => h('div.j.j-carta', { style: 'max-width:560px' }, comarca()),
  mejoras: () => {
    const brinda = h(
      'button.j-b',
      {
        'aria-pressed': false,
        onclick: () => {
          const on = brinda.getAttribute('aria-pressed') !== 'true';
          brinda.setAttribute('aria-pressed', String(on));
          brinda.textContent = on ? 'Has brindado' : '¡Salud!';
          brinda.classList.toggle('oro', on);
        },
      },
      '¡Salud!',
    );
    return h(
      'div.cuatro',
      {},
      h(
        'div.j.j-carta',
        {},
        h('div.j-t', {}, 'Brindar'),
        h('p', { style: 'margin:8px 0 12px' }, ...negrita(HECHOS[0]![2])),
        brinda,
      ),
      h(
        'div.j.j-carta',
        {},
        h('div.j-t', {}, 'Iván no está'),
        h('p', { style: 'margin:8px 0 12px' }, 'Puedes retarle igual, de dos formas:'),
        h(
          'div',
          { style: 'display:grid;gap:8px' },
          h('span.j-b.oro', { style: 'display:grid;place-items:center' }, 'Pelear contra su grupo'),
          h('small.j-s', {}, 'Ahora. Su grupo lo lleva el juego, y le llega el resultado.'),
          h('span.j-b', { style: 'display:grid;place-items:center' }, 'Dejarle un reto en directo'),
          h('small.j-s', {}, 'Lo ve al conectarse. Se juega cuando estéis los dos.'),
        ),
      ),
      h(
        'div.j.j-carta',
        {},
        h('div.j-t', {}, 'Y al conectarse, Iván ve'),
        h(
          'p',
          { style: 'margin:8px 0 12px' },
          'Tienes un reto de Nerea, de ayer. Está en el juego ahora mismo.',
        ),
        h(
          'div',
          { style: 'display:grid;gap:8px' },
          h('span.j-b.oro', { style: 'display:grid;place-items:center' }, '¡A la Arena!'),
          h('span.j-b', { style: 'display:grid;place-items:center' }, 'Ahora no'),
          h('small.j-s', {}, 'Si Nerea no está, el reto espera a que coincidáis.'),
        ),
      ),
      h(
        'div.j.j-carta',
        {},
        h('div.j-t', {}, 'Lo primero de después'),
        h(
          'p',
          { style: 'margin:8px 0 12px' },
          'La taberna de Lucía, por dentro y en directo. Miras, y si te gusta, dejas propina.',
        ),
        h('span.j-b', { style: 'display:grid;place-items:center' }, 'Visitar su taberna'),
      ),
    );
  },
  menu: () => {
    const b = (t: string, c = '') =>
      h(`span.j-b${c}`, { style: 'display:grid;place-items:center' }, t);
    return h(
      'div.menus',
      {},
      h(
        'figure',
        {},
        h(
          'div.j.menu-j',
          {},
          b('Continuar · Día 34', '.oro'),
          b('Nueva partida'),
          b('Duelo rápido'),
          b('Amigos y tablón'),
          b('Guardar y cargar'),
          b('Ajustes'),
        ),
        h(
          'figcaption',
          {},
          h('b', {}, 'El menú, con la torre'),
          h(
            'small',
            {},
            'Con el número de amigos que están. «Duelo rápido» te lleva derecho a la Arena.',
          ),
        ),
      ),
      h(
        'figure',
        {},
        vivo(
          { ancho: () => 190, vista: { cx: 0, cy: -130 }, nivel: 0, amigos: 9 },
          'marco',
          'La ruina con palomas esperando en el alero',
        ),
        h(
          'figcaption',
          {},
          h('b', {}, 'Quien ya tenía amigos'),
          h('small', {}, 'Sus palomas, cada una con su escudo, esperan en el alero roto.'),
        ),
      ),
    );
  },
};

// ---------- La Comarca ----------

let dentroComarca = false;
function comarca(): HTMLElement {
  const caja = h('div');
  const pinta = () => {
    const filas = COMARCA.map(([n, nombre, e, fama]) => {
      const tu = n < 0;
      const puesto = tu ? 4 : n === 0 ? 0 : n > 3 ? n + 1 : n;
      return h(
        `tr${tu ? '.tu' : ''}`,
        tu && !dentroComarca ? { style: 'outline:2px dashed #feae34;outline-offset:-2px' } : {},
        h(
          'td',
          {},
          h(
            'span',
            {
              style: 'display:grid;grid-template-columns:34px 21px 1fr;gap:8px;align-items:center',
            },
            h(
              'b',
              { style: 'font-family:var(--pixel);text-align:right' },
              puesto ? `${puesto}.º` : '',
            ),
            escudo(e),
            h(
              'span',
              {},
              tu ? (dentroComarca ? `${nombre} (tú)` : `Irías el ${puesto}.º`) : nombre,
              n === 0 && h('small.j-s', { style: 'display:block' }, 'BOT'),
              tu && !dentroComarca && h('small.j-s', { style: 'display:block' }, `Como ${nombre}`),
            ),
          ),
        ),
        h('td', {}, String(fama)),
      );
    });
    caja.replaceChildren(
      h(
        'p.j-s',
        {},
        'Temporada de diciembre · quedan 5 días. Los tres primeros en fama se llevan una copa para la pared del salón.',
      ),
      h('table.tab', {}, h('tr', {}, h('th', {}, 'Gremio'), h('th', {}, 'Fama')), ...filas),
      h(
        'div',
        { style: 'display:grid;margin-top:12px' },
        h(
          'button.j-b',
          {
            onclick: () => {
              dentroComarca = !dentroComarca;
              pinta();
            },
          },
          dentroComarca ? 'Dejar de mostrarme' : 'Mostrarme al mundo',
        ),
      ),
    );
  };
  pinta();
  return caja;
}

// ---------- La ventana de maqueta ----------

const GENTE = AMIGOS.slice(0, 6);
const ESTAN = GENTE.filter((a) => a.esta).length;
function ventana(movil: boolean): HTMLElement {
  const esc = vivo(
    { ancho: () => (movil ? 236 : 290), vista: 'nidos', nivel: 3, amigos: 6 },
    'vista',
  );
  const dentro = h('div.dentro', { role: 'tabpanel', tabindex: 0 });
  const estado = h('div.j-s');
  const aviso = h('div.aviso.j.j-carta', { role: 'status', hidden: true });
  esc.append(aviso);
  let pest = 'Amigos';
  let abierto = -1;
  let noti = 'gaceta';
  let codigo = false;
  const di = (t: string) => {
    aviso.replaceChildren(t);
    aviso.hidden = false;
    clearTimeout(Number(aviso.dataset.t));
    aviso.dataset.t = String(setTimeout(() => (aviso.hidden = true), 3200));
  };
  const reta = (i: number) => {
    const a = GENTE[i]!;
    if (pest !== 'Amigos') pon('Amigos');
    di(`Se lo hemos dicho. Esperando a ${a.nombre}…`);
    esc.d?.reta(i, undefined, () => di(`${a.nombre} acepta. ¡A la Arena!`));
  };
  const amigos = () => {
    const orden = GENTE.map((a, i) => ({ a, i })).sort(
      (x, y) => Number(y.a.esta) - Number(x.a.esta),
    );
    return [
      ...orden.map(({ a, i }) =>
        h(
          `div.am${a.esta ? '.on' : ''}`,
          {},
          nidito(a),
          h(
            'button.quien',
            {
              'aria-expanded': abierto === i,
              onclick: () => {
                abierto = abierto === i ? -1 : i;
                pinta();
              },
            },
            h('b', {}, a.nombre),
            h('small', {}, a.esta ? 'Está en el juego' : 'No está'),
          ),
          a.esta
            ? h('button.j-b.oro', { onclick: () => reta(i) }, 'Retar')
            : h(
                'button.j-b',
                {
                  onclick: () =>
                    di(
                      'Con el combate nuevo: pelear contra su grupo o dejarle un reto en directo.',
                    ),
                },
                'Reto',
              ),
          abierto === i &&
            h(
              'div.todo',
              {},
              h(
                'p.j-s',
                { style: 'grid-column:1/-1' },
                `Gremio de plata II · 190 de fama este mes`,
              ),
              h(
                'button.j-b',
                { onclick: () => di('Aquí, sus cifras del mes y sus copas.') },
                'Ver su gremio',
              ),
              h(
                'button.j-b.peligro',
                { onclick: () => di(`¿Quitar a ${a.nombre}? Dejaréis de veros.`) },
                'Quitar',
              ),
              h(
                'p.j-s',
                { style: 'grid-column:1/-1' },
                'Cuando existan, aquí también: visitar, mandar una ronda, invitar a una expedición.',
              ),
            ),
        ),
      ),
      codigo &&
        h(
          'div',
          { style: 'padding:12px 0' },
          h('div', {}, 'Dile este código a tu amigo'),
          h('div.codigo', {}, 'KVRTA'),
          h('small.j-s', {}, 'Al ponerlo, os guardáis los dos. El duelo, cuando queráis.'),
        ),
      h(
        'div.par',
        {},
        h(
          'button.j-b',
          {
            onclick: () => {
              codigo = !codigo;
              pinta();
            },
          },
          'Invitar a un amigo',
        ),
        h(
          'button.j-b',
          { onclick: () => di('Se escribe el código de cinco letras.') },
          'Tengo un código',
        ),
      ),
      h('p.j-s', { style: 'margin-top:12px' }, '6 de 8 nidos. Al llenarse, se amplía solo.'),
    ];
  };
  const noticias = () => {
    const sub = h(
      'div.sub',
      {},
      ...[
        ['gaceta', 'Gaceta'],
        ['amigos', 'Amigos'],
        ['comarca', 'Comarca'],
      ].map(([k, t]) =>
        h(
          'button.j-b',
          {
            'aria-pressed': noti === k,
            onclick: () => {
              noti = k!;
              pinta();
            },
          },
          t!,
        ),
      ),
    );
    if (noti === 'gaceta') return [sub, gaceta(4)];
    if (noti === 'comarca') return [sub, comarca()];
    const filas: [string, number, number, number, number, number][] = [
      ['Nerea', AMIGOS[0]!.escudo, 231, 2, 3, 14],
      ['El Jarro Partido (tú)', 0, 164, 1, 2, 11],
      ['Lucía', AMIGOS[2]!.escudo, 98, 0, 2, 9],
      ['Tomás', AMIGOS[3]!.escudo, 40, 0, 1, 5],
    ];
    return [
      sub,
      h('p.j-s', {}, 'Temporada de diciembre · quedan 5 días'),
      h(
        'table.tab',
        {},
        h('tr', {}, ...['Gremio', 'Fama', 'Jefes', 'Asalt.', 'Enc.'].map((t) => h('th', {}, t))),
        ...filas.map(([n, e, ...c], i) =>
          h(
            `tr${i === 1 ? '.tu' : ''}`,
            {},
            h(
              'td',
              {},
              h('span', { style: 'display:flex;gap:8px;align-items:center' }, escudo(e), n),
            ),
            ...c.map((x) => h('td', {}, String(x))),
          ),
        ),
      ),
      h(
        'p.j-s',
        { style: 'margin-top:10px' },
        'Cuenta lo que ganas este mes: todos empiezan de cero el día 1.',
      ),
    ];
  };
  const hacer = (t: string, d: string, b: Hijo, lona = false) =>
    h(`div.hacer${lona ? '.lona' : ''}`, {}, h('div', {}, h('b', {}, t), h('small', {}, d)), b);
  const pronto = (e: 2 | 3) => [
    h(
      'p.j-s',
      { style: 'margin-top:16px' },
      'Solo en este boceto: así cabría lo que vendrá. En el juego no sale hasta que se pueda usar.',
    ),
    ...ESTANCIAS[e]!.cosas.filter((c) => c[2] === 'luego').map(([t, d]) => hacer(t, d, null, true)),
  ];
  const retos = () => [
    hacer(
      'Retar a un amigo',
      `${ESTAN} están en el juego.`,
      h('button.j-b.oro', { onclick: () => pon('Amigos') }, 'Elegir'),
    ),
    hacer(
      'Duelo con un código',
      'Con alguien que aún no tienes.',
      h('button.j-b', { onclick: () => di('Crea un código, o escribe el suyo.') }, 'Abrir'),
    ),
    hacer(
      'Practicar solo',
      'Contra el muñeco de paja.',
      h('button.j-b', { onclick: () => di('¡A la Arena, a por el muñeco!') }, 'Pelear'),
    ),
    ...pronto(2),
  ];
  const pinta = () => {
    dentro.replaceChildren(
      ...((pest === 'Amigos'
        ? amigos()
        : pest === 'Noticias'
          ? noticias()
          : pest === 'Retos'
            ? retos()
            : pronto(3)
      ).filter(Boolean) as Node[]),
    );
    estado.textContent =
      pest === 'Envíos'
        ? 'Esta pestaña llega con los regalos'
        : `${ESTAN} de tus ${GENTE.length} amigos están en el juego`;
    for (const b of tabs.querySelectorAll('button'))
      b.setAttribute('aria-selected', String(b.dataset.p === pest));
  };
  const pon = (p: string) => {
    pest = p;
    esc.d?.mira(ESTANCIAS.find((e) => e.pestana === p)!.id);
    pinta();
    dentro.scrollTop = 0;
  };
  const tabs = h(
    'div.pest',
    { role: 'tablist' },
    ...ESTANCIAS.map((e) =>
      h(
        'button',
        { role: 'tab', 'data-p': e.pestana, onclick: () => pon(e.pestana) },
        icono(e.pestana),
        e.pestana,
      ),
    ),
  );
  const hoja = h(
    'div.hoja',
    {},
    h(
      'div.cab',
      {},
      h('div', {}, h('div.j-t', {}, 'El Palomar'), estado),
      h(
        'button.j-b',
        {
          onclick: () =>
            di(
              'Privacidad, tu nombre público, pintar tu paloma, cerrar el Palomar y mejorar la sala.',
            ),
        },
        'Sala',
      ),
      h('button.j-b', { 'aria-label': 'Cerrar', onclick: () => di('Vuelve a la taberna.') }, '×'),
    ),
    tabs,
    dentro,
  );
  pinta();
  return h(`div.aparato.j.${movil ? 'movil' : 'pc'}`, {}, esc, hoja);
}

// ---------- Los puntos ----------

const marcas: (() => void)[] = [];
function decision(d: Decision) {
  const radios: HTMLInputElement[] = [];
  const f = h(
    'fieldset.decision',
    { id: `d-${d.id}` },
    h('legend', {}, d.nueva && h('span.nueva', {}, 'Nueva'), d.pregunta),
    h(
      'div.opciones',
      {},
      ...d.opciones.map((o) => {
        const r = h<HTMLInputElement>('input', {
          type: 'radio',
          name: d.id,
          value: o.id,
          onchange: () => contesta(d, o.id),
        });
        radios.push(r);
        return h(
          'label.op',
          {},
          r,
          h('b', {}, o.t),
          h('span', {}, o.d),
          o.id === d.rec && h('i', {}, 'Lo que recomiendo'),
          o.img && h('img', { src: `img/${o.img}.webp`, alt: '', loading: 'lazy' }),
        );
      }),
    ),
    h('p.porque', {}, h('b', {}, 'Por qué: '), d.porque),
  );
  marcas.push(() => {
    for (const r of radios) r.checked = resp[d.id]?.opcion === r.value;
  });
  return f;
}
const notas = new Map<string, HTMLTextAreaElement>();
function cuidaNota(t: HTMLTextAreaElement, id: string, abre?: HTMLDetailsElement) {
  notas.set(id, t);
  let reloj = 0;
  const va = () => {
    clearTimeout(reloj);
    if ((resp[`nota-${id}`]?.nota ?? '') !== t.value) guarda(`nota-${id}`, { nota: t.value });
  };
  t.addEventListener('input', () => {
    clearTimeout(reloj);
    reloj = window.setTimeout(va, 900);
  });
  t.addEventListener('blur', va);
  marcas.push(() => {
    const n = resp[`nota-${id}`]?.nota ?? '';
    if (document.activeElement !== t && t.value !== n) t.value = n;
    if (n && abre) abre.open = true;
  });
}
const AVES: Amigo[] = PUNTOS.map((p, i) => ({
  ...AMIGOS[(i * 3) % 11]!,
  escudo: i % 8,
  nombre: p.titulo,
}));
const hecho = (p: Punto) => p.decisiones.every((d) => resp[d.id]?.opcion);
/** El nido de un punto: se enciende al contestarlo entero. */
const nidoPunto = (p: Punto) => {
  const caja = h('span', { style: 'display:contents' });
  let antes: boolean | null = null;
  marcas.push(() => {
    const on = hecho(p);
    if (on === antes) return;
    antes = on;
    caja.replaceChildren(nidito({ ...AVES[p.n - 1]!, esta: on }));
  });
  return caja;
};
function punto(p: Punto) {
  const area = h<HTMLTextAreaElement>('textarea', { 'aria-label': `Nota sobre «${p.titulo}»` });
  const det = h<HTMLDetailsElement>(
    'details.nota',
    {},
    h('summary', {}, '+ Añadir una nota'),
    area,
  );
  cuidaNota(area, `p${p.n}`, det);
  return h(
    'section.punto',
    { id: `p${p.n}` },
    h('header', {}, nidoPunto(p), h('h2', {}, `${p.n}. ${p.titulo}`), h('p', {}, p.intro)),
    p.decidido &&
      h('ul.decidido', { 'aria-label': 'Ya decidido' }, ...p.decidido.map((x) => h('li', {}, x))),
    p.respuesta &&
      h(
        'div.respuesta',
        {},
        h('b', {}, 'Sobre tu nota'),
        ...p.respuesta.map((x) => h('p', {}, ...negrita(x))),
      ),
    p.boceto && h('div.boceto', {}, BOCETOS[p.boceto]!()),
    ...p.decisiones.map(decision),
    det,
  );
}

function refresca() {
  for (const m of marcas) m();
  const quedan = TODAS.filter((d) => d.nueva && !resp[d.id]?.opcion);
  $('#nuevas').replaceChildren(
    h(
      'b',
      {},
      quedan.length
        ? quedan.length > 1
          ? `Quedan ${quedan.length} preguntas nuevas`
          : 'Queda una pregunta nueva'
        : 'Todo contestado',
    ),
    quedan.length
      ? h('ul', {}, ...quedan.map((d) => h('li', {}, h('a', { href: `#d-${d.id}` }, d.pregunta))))
      : h('p', {}, 'Gracias. Con tu visto bueno en el chat empiezo a hacerlo en el juego.'),
    h('p', {}, 'He contestado a cada nota en su punto, en el recuadro «Sobre tu nota».'),
  );
  const n = TODAS.filter((d) => resp[d.id]?.opcion).length;
  $('#cuenta').textContent = `${n} de ${TODAS.length} decididas`;
  $('#acepta').hidden = n === TODAS.length;
  $('#acepta').textContent = n ? 'Aceptar lo que falta' : 'Aceptar lo recomendado';
}

// ---------- Arriba ----------

function arriba() {
  const aviso = $('#aviso');
  let reloj = 0;
  const calla = () => {
    clearTimeout(reloj);
    aviso.hidden = true;
  };
  const di = (ms: number, ...x: Hijo[]) => {
    clearTimeout(reloj);
    aviso.replaceChildren(...(x.filter(Boolean) as Node[]));
    aviso.hidden = false;
    if (ms) reloj = window.setTimeout(calla, ms);
  };
  const d = new Diorama($<HTMLCanvasElement>('#escena canvas'), {
    vista: 'lejos',
    casa: 'tuya',
    nivel: 3,
    noche:
      matchMedia('(prefers-color-scheme: dark)').matches ||
      document.documentElement.dataset.theme === 'dark',
    amigos: 8,
    toca: (i, x, y) => {
      // De lejos, tocar la torre acerca la vista (como en el juego).
      if (d.lejos) {
        if (Math.abs(x) < 130 && y < 0) ve('entera');
        return;
      }
      if (i !== null && d.nivel) return ficha(i);
      if (!d.nivel && Math.abs(x) < 115 && y < 60 && y > -210)
        return di(
          6000,
          h('div.j-t', {}, 'El Palomar, en ruinas'),
          h('p.j-s', {}, 'Para repararlo, cuatro héroes de nivel 15: llevas 2.'),
        );
      if (Math.abs(x) > 140 || y > 0 || !d.nivel) return;
      const desde = -alto(d.nivel);
      const k = x < -100 ? 3 : y < desde + 124 ? 0 : y < desde + 230 ? 1 : 2;
      const e = ESTANCIAS[k]!;
      if (y > desde) di(6000, h('div.j-t', {}, e.nombre), h('p.j-s', {}, e.que));
    },
  });
  const reta = (i: number) => {
    const a = d.gente[i]!;
    di(0, `Se lo hemos dicho. Esperando a ${a.nombre}…`);
    d.reta(i, undefined, () => di(4000, h('div.j-t', {}, `${a.nombre} acepta. ¡A la Arena!`)));
  };
  const ficha = (i: number) => {
    const a = d.gente[i]!;
    const n = nidito(a);
    n.style.cssText = 'width:52px;height:64px';
    di(
      9000,
      h(
        'div.fila',
        {},
        n,
        h(
          'div',
          {},
          h('div.j-t', {}, a.nombre),
          h('div.j-s', {}, a.esta ? 'Está en el juego' : 'No está'),
        ),
      ),
      h(
        'div.bot',
        {},
        a.esta
          ? h('button.j-b.oro', { onclick: () => reta(i) }, 'Retar')
          : h('button.j-b.no', { disabled: true }, 'Retar'),
        h('button.j-b', { onclick: calla }, 'Cerrar'),
      ),
    );
  };
  const grupo = (t: string, ops: [string, () => void, () => boolean][]) => {
    const bs = ops.map(([n, f, on]) => {
      const b = h(
        'button.tecla',
        {
          onclick: () => {
            f();
            mira();
          },
        },
        n,
      );
      mandos.push(() => b.setAttribute('aria-pressed', String(on())));
      return b;
    });
    return h(
      'div.mando',
      {},
      h('b', {}, t),
      h('div.tira', { role: 'group', 'aria-label': t }, ...bs),
    );
  };
  const mandos: (() => void)[] = [];
  const mira = () => mandos.forEach((m) => m());
  const ve = (v: Vista) => {
    d.mira(v);
    mira();
  };
  const vistas: [string, Vista][] = [
    ['De lejos', 'lejos'],
    ['Entera', 'entera'],
    ...ESTANCIAS.slice(0, 3).map((e): [string, Vista] => [e.nombre, e.id as Vista]),
  ];
  const accion = (t: string, f: () => void) => h('button.tecla', { onclick: f }, t);
  const listo = () => {
    if (!d.nivel || d.cerrado) d.pon({ nivel: d.nivel || 1, cerrado: false });
    if (d.amigos < 3) d.pon({ amigos: 8 });
    if (d.lejos) d.mira('nidos');
    mira();
  };
  $('#mandos').append(
    grupo(
      'Mirar',
      vistas.map(([n, v]) => [
        n,
        () => {
          // Una planta que aún no está: con el nivel que la trae.
          const pide = v === 'mesa' ? 3 : v === 'posta' ? 2 : 0;
          if (d.nivel < pide) d.pon({ nivel: pide });
          ve(v);
        },
        () => d.vista === v,
      ]),
    ),
    grupo(
      'Nivel',
      ['Ruina', '1', '2', '3'].map((n, i) => [
        n,
        () => {
          const falta = (d.vista === 'mesa' && i < 3) || (d.vista === 'posta' && i < 2);
          d.pon({ nivel: i });
          if (falta) d.mira('entera');
        },
        () => d.nivel === i,
      ]),
    ),
    grupo('Taberna', [
      ['La tuya', () => d.pon({ casa: 'tuya' }), () => d.casa === 'tuya'],
      ['La del primer día', () => d.pon({ casa: 'dia1' }), () => d.casa === 'dia1'],
    ]),
    grupo(
      'Amigos',
      [0, 8, 16, 40].map((n) => [String(n), () => d.pon({ amigos: n }), () => d.amigos === n]),
    ),
    grupo('Hora', [
      ['Día', () => d.pon({ noche: false }), () => !d.noche],
      ['Noche', () => d.pon({ noche: true }), () => d.noche],
    ]),
    h(
      'div.mando',
      {},
      h('b', {}, 'Que pase algo'),
      h(
        'div.tira',
        {},
        accion('Retar a Nerea', () => {
          listo();
          reta(0);
        }),
        accion('Que te reten', () => {
          listo();
          d.contesta(2);
          const a = d.gente[2]!;
          d.teReta(2, () =>
            di(
              0,
              h('div.j-t', {}, `${a.nombre} te reta a un duelo`),
              h(
                'div.bot',
                {},
                h(
                  'button.j-b.oro',
                  {
                    onclick: () => {
                      d.contesta(2);
                      di(2500, '¡A la Arena!');
                    },
                  },
                  'Aceptar',
                ),
                h(
                  'button.j-b',
                  {
                    onclick: () => {
                      d.contesta(2);
                      calla();
                    },
                  },
                  'Ahora no',
                ),
              ),
            ),
          );
        }),
        accion('Que llegue la gaceta', () => {
          d.gaceta(() =>
            di(
              0,
              h('div.j-t', {}, 'Ha llegado la gaceta'),
              h(
                'div.bot',
                {},
                h(
                  'button.j-b.oro',
                  {
                    onclick: () => {
                      calla();
                      d.seVa();
                      $('#p8').scrollIntoView();
                    },
                  },
                  'Leer',
                ),
                h(
                  'button.j-b',
                  {
                    onclick: () => {
                      calla();
                      d.seVa();
                    },
                  },
                  'Luego',
                ),
              ),
            ),
          );
        }),
        accion('Quedarse sin internet', () => {
          d.pon({ nivel: d.nivel || 1, cerrado: !d.cerrado });
          mira();
          if (d.cerrado)
            di(
              5000,
              h('div.j-t', {}, 'No hay línea con la comarca'),
              h('p.j-s', {}, 'Las palomas se quedan dentro. Lo seguimos intentando.'),
            );
          else calla();
        }),
      ),
    ),
  );
  mira();
}

// ---------- Todo junto ----------

function texto() {
  const l = ['El Palomar: respuestas'];
  for (const p of PUNTOS) {
    l.push('', `${p.n}. ${p.titulo}`);
    for (const d of p.decisiones) {
      const o = d.opciones.find((x) => x.id === resp[d.id]?.opcion);
      l.push(
        `- ${d.id}: ${o ? o.t + (o.id === d.rec ? '' : ' (no era la recomendada)') : 'sin decidir'}`,
      );
    }
    const n = resp[`nota-p${p.n}`]?.nota;
    if (n) l.push(`  Nota: ${n}`);
  }
  const n = resp['nota-final']?.nota;
  if (n) l.push('', `Algo más: ${n}`);
  return l.join('\n');
}

$('#puntos').append(...PUNTOS.map(punto));
$('#nav').append(
  ...PUNTOS.map((p) =>
    h(
      'a',
      { href: `#p${p.n}`, 'aria-label': `${p.n}. ${p.titulo}`, title: `${p.n}. ${p.titulo}` },
      nidoPunto(p),
    ),
  ),
);
cuidaNota($<HTMLTextAreaElement>('#nota-final'), 'final');
$('#acepta').addEventListener('click', () => {
  if (db && !leido) return recado('Un momento: aún estoy leyendo tus respuestas.');
  const faltan = TODAS.filter((d) => !resp[d.id]?.opcion);
  for (const d of faltan) contesta(d, d.rec);
  if (db) recado(`${faltan.length} aceptadas. Puedes cambiar cualquiera.`);
});
$('#copia').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(texto());
    recado('Copiado.');
  } catch {
    const t = $<HTMLTextAreaElement>('#nota-final');
    recado('No me deja copiar: selecciona el texto y cópialo.', 4000);
    const v = h<HTMLTextAreaElement>('textarea', { readonly: true, 'aria-label': 'Respuestas' });
    v.value = texto();
    t.after(v);
    v.focus();
    v.select();
  }
});
imagen('t1-dia');
arriba();
refresca();

void (async () => {
  const claude = (window as unknown as { claude?: { use(n: string): Promise<Db | null> } }).claude;
  const reloj = setTimeout(
    () => !leido && recado('Aún no puedo leer las respuestas guardadas.', 4000),
    10000,
  );
  db = claude ? await claude.use('db').catch(() => null) : null;
  if (!db) {
    clearTimeout(reloj);
    return recado('En esta vista no se guardan las respuestas. Usa «Copiar».', 4500);
  }
  db.collection('respuestas').onSnapshot(
    (s) => {
      clearTimeout(reloj);
      leido = true;
      const nuevo: Record<string, Resp> = {};
      for (const x of s.docs) nuevo[x.id] = { ...x.data() };
      for (const [id, r] of deCamino) nuevo[id] = r;
      resp = nuevo;
      refresca();
    },
    (e) => {
      clearTimeout(reloj);
      recado(`No he podido leer las respuestas (${e?.code ?? 'error'}).`, 4000);
    },
  );
})();
