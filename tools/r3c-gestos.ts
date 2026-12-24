// R3c, paso 3: el gesto y el efecto propio de cada especial de héroe del pool
// (`tools/r3-pool.html`), pintados con el visor de verdad (los muñecos del juego, sus posturas y
// sus armas; la luz de `luces.ts`). Los gestos son los del juego (`world/visor/gestos.ts`); aquí,
// lo que dice cada carta y una animación por especial para la página (`tools/r3c-gestos.html`).
// `node tools/textos/esbuild.mjs tools/r3c-gestos.ts gestos <carpeta> [ids,…] [hora]`
// deja en la carpeta los fotogramas (`<id>/0000.png…`) y `gestos.json` (lo que dice cada carta).
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { PixelBuffer } from '../src/art/pixel';
import { GUARDADOS } from '../src/world/visor/gestos-guardados';
import { setBeta } from '../src/core/motor/beta';
import { ARMA_MANO } from '../src/world/armaMano';
import { LEYENDAS, type LeyendaId } from '../src/data/hilos';
import type { ClassId } from '../src/core/party';
import { ESCRITORIO } from '../src/world/visor/encuadre';
import { Visor } from '../src/world/visor/escena';
import { drawGaleria, type EfectoGaleria } from '../src/world/visor/galeria';
import {
  AVISO,
  GESTOS,
  duraDe,
  fxCarga,
  posturaCarga,
  remateFx,
  type Gesto,
  type Sitio,
} from '../src/world/visor/gestos';
import type { Fx } from '../src/world/visor/vfx';

import { png } from './visor-png';

/** Lo que dice la carta de cada especial (el gesto y el efecto, en `GESTOS`). */
interface Texto {
  nombre: string;
  cls: ClassId;
  armaNota?: string;
  gesto: string;
  efecto: string;
  /** Otro héroe en la escena (el aliado, para los que van a los suyos). */
  segundo?: { cls: ClassId; x: number };
}
type Carta = Texto & Gesto & { id: string };

const W = ESCRITORIO.w;
/** `LEY=<id>`: con esa legendaria (y su remate). */
const LEY = process.env.LEY as LeyendaId | undefined;
/** Los sitios de la galería: el héroe en 0,36 y el enemigo en 0,66. */
const SITIO: Sitio = {
  x0: Math.round(W * 0.36),
  dist: Math.round(W * 0.66) - Math.round(W * 0.36),
};

const TEXTOS: Record<string, Texto> = {
  escudazo: {
    nombre: 'Embestida (antes Escudazo)',
    cls: 'guerrero',
    gesto:
      'Se agacha tras el escudo y arranca: carrera corta con estela roja, el escudo por delante, y vuelve a su sitio.',
    efecto:
      'Golpe rojo con destello del escudo; el enemigo sale despedido un paso y le giran las estrellas.',
  },
  golpe_brutal: {
    nombre: 'Golpe brutal',
    cls: 'guerrero',
    armaNota: 'arma pesada: el hacha',
    gesto:
      'Levanta el hacha muy alto y la sostiene mientras tiembla y se le juntan chispas en el filo; da un paso largo y la deja caer.',
    efecto: 'Tajo grande hacia abajo, golpe rojo grande, polvo y temblor fuerte de la escena.',
  },
  tajo: {
    nombre: 'Tajo amplio',
    cls: 'guerrero',
    armaNota: 'espada o hacha',
    gesto: 'Echa la espada atrás, avanza y barre en horizontal toda la primera línea.',
    efecto:
      'Un arco de estela azul más ancho que el tajo de siempre, y golpe azul en cada uno de los de delante.',
  },
  desgarro: {
    nombre: 'Desgarro',
    cls: 'guerrero',
    gesto: 'Pegado al enemigo, tres hachazos seguidos, cada uno de un lado.',
    efecto:
      'Tres tajos rojos cruzados con punta blanca; después sangra (gotas por el costado y sus cifras).',
  },
  provocar: {
    nombre: 'Provocar',
    cls: 'guerrero',
    gesto: 'Golpea el escudo dos veces con el puño en alto (la postura de levantar) y se planta.',
    efecto:
      'Dos aros amarillos que salen del escudo y cruzan hasta los enemigos; sobre el enemigo, un «!» que le gira hacia él. Mientras dura, un aro amarillo a sus pies.',
  },
  punalada: {
    nombre: 'Puñalada',
    cls: 'picaro',
    armaNota: 'puñal: la daga',
    gesto:
      'Se agacha, salta en arco por encima hasta la espalda del enemigo (aunque esté en la segunda línea), apuñala y salta de vuelta.',
    efecto: 'Estela roja del salto; golpe rojo grande por la espalda, con sangre; polvo al caer.',
  },
  cuchillo: {
    nombre: 'Cuchillo arrojadizo',
    cls: 'picaro',
    gesto: 'Echa el brazo atrás y lanza (la mano se queda vacía un momento); saca otro.',
    efecto: 'El cuchillo vuela girando con su rastro; golpe naranja al clavarse.',
  },
  hoja_veneno: {
    nombre: 'Hoja envenenada',
    cls: 'picaro',
    gesto: 'Mientras avisa, la hoja gotea verde; se lanza y clava de frente, y vuelve.',
    efecto:
      'Golpe verde con salpicón de veneno; el enemigo se queda con burbujas verdes sobre la cabeza.',
  },
  golpe_bajo: {
    nombre: 'Golpe bajo',
    cls: 'picaro',
    gesto: 'Se agacha mucho, se desliza a ras de suelo hasta las patas y corta abajo.',
    efecto:
      'Polvo del deslizar, un corte morado a la altura de las patas y el aro morado a sus pies.',
  },
  danza: {
    nombre: 'Danza de hojas',
    cls: 'picaro',
    gesto: 'Salta por encima hasta la segunda línea, gira tres veces y vuelve.',
    efecto: 'Tres giros de filo azul a su alrededor, con hojas que salen en abanico.',
  },
  levantar: {
    nombre: 'Levantar',
    cls: 'clerigo',
    gesto: 'Alza el báculo y lo mantiene hacia el compañero caído.',
    efecto: 'Un haz suave baja sobre él y dos alas de luz lo ponen en pie.',
    segundo: { cls: 'guerrero', x: 0.52 },
  },
  rayo: {
    nombre: 'Rayo',
    cls: 'mago',
    gesto: 'Alza el bastón, que chisporrotea; lo baja de golpe apuntando y suelta el rayo.',
    efecto: 'Un rayo quebrado de la punta del bastón al enemigo; golpe naranja y destello.',
  },
  bola: {
    nombre: 'Bola de fuego',
    cls: 'mago',
    gesto:
      'Alza el bastón con un círculo de runas a sus pies y la bola crece en la punta; la lanza con todo el brazo.',
    efecto:
      'Una bola maciza (blanca y amarilla por dentro, naranja y el borde rojo, que tiembla como una llama) cruza con su estela de ascuas y revienta: golpe grande, ceniza y brasas por el suelo de toda la línea enemiga.',
  },
  plaga: {
    nombre: 'Nube tóxica',
    cls: 'mago',
    gesto: 'Hace girar el bastón sobre la cabeza y lo clava en el suelo apuntando a los enemigos.',
    efecto:
      'Una nube verde cae sobre los enemigos (el salivazo, sin boca: de arriba) y se posa alrededor de la zona, densa y arremolinada, un rato; se quedan con burbujas.',
  },
  escarcha: {
    nombre: 'Escarcha',
    cls: 'mago',
    gesto:
      'Golpea el suelo con el bastón: el hielo corre por el suelo hasta el enemigo y lo cuaja.',
    efecto:
      'Una onda helada por el suelo; la escarcha cuaja en el enemigo y el aro morado a sus pies.',
  },
  barrera: {
    nombre: 'Barrera',
    cls: 'mago',
    gesto: 'Apunta el bastón al aliado más tocado y dibuja en el aire.',
    efecto:
      'Una luz va del bastón al aliado; a su alrededor sube el muro de losas (en amarillo) y se queda el contorno brillante (la barrera de los jefes) mientras dura.',
    segundo: { cls: 'guerrero', x: 0.5 },
  },
  castigo: {
    nombre: 'Castigo',
    cls: 'clerigo',
    gesto: 'Alza la maza, que se llena de luz; salta corto hacia el enemigo y la descarga.',
    efecto:
      'Al pegar, una columna de luz cae sobre el enemigo; golpe rojo, polvo y estrellas (queda aturdido).',
  },
  lanza_luz: {
    nombre: 'Lanza de luz',
    cls: 'clerigo',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Echa el báculo atrás como una jabalina y lo empuja hacia delante.',
    efecto:
      'Una lanza de luz dorada, recta y con su punta, cruza y se clava: golpe naranja con chispas blancas. (Retocada: con forma de lanza.)',
  },
  luz_sagrada: {
    nombre: 'Luz sagrada',
    cls: 'clerigo',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Alza el báculo al cielo y lo mantiene.',
    efecto:
      'Una columna de luz, estrecha y rellena, baja despacio sobre cada enemigo de delante, una tras otra; golpe azul en cada uno. (Retocada: más estrecha, rellena y más lenta.)',
  },
  atadura: {
    nombre: 'Atadura sagrada',
    cls: 'clerigo',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Apunta el báculo al enemigo y lo sostiene mientras lo «ata».',
    efecto:
      'Un círculo de runas doradas crece bajo el enemigo y se cierra: aro morado a sus pies y tiembla sin poder moverse.',
  },
  curar: {
    nombre: 'Curar',
    cls: 'clerigo',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Alza el báculo hacia el aliado más tocado.',
    efecto:
      'Una luz va al aliado; le envuelve la columna dorada (como purificar, más corta) y suben motas.',
    segundo: { cls: 'guerrero', x: 0.52 },
  },
  bendicion: {
    nombre: 'Bendición',
    cls: 'clerigo',
    armaNota: 'báculo: hoy, el bastón del mago',
    gesto: 'Alza el báculo y abre un círculo grande bajo todo el grupo.',
    efecto:
      'Círculo de runas amarillo bajo cada uno de los suyos, motas que suben y un destello en cada uno.',
    segundo: { cls: 'guerrero', x: 0.5 },
  },
  disparo_apuntado: {
    nombre: 'Disparo apuntado',
    cls: 'explorador',
    gesto: 'Tensa el arco y apunta quieto todo el aviso (una diana sobre el blanco); suelta.',
    efecto: 'La flecha cruza muy rápida; golpe naranja grande y el enemigo retrocede un paso.',
  },
  lluvia: {
    nombre: 'Lluvia de flechas',
    cls: 'explorador',
    gesto: 'Apunta al cielo y suelta varias flechas seguidas hacia arriba.',
    efecto:
      'Las flechas caen sobre toda la zona enemiga (aquí, con el granizo de la dragona en su lugar: habría que dibujar la caída de flechas) y golpe azul.',
  },
  flecha_fuego: {
    nombre: 'Flecha incendiaria',
    cls: 'explorador',
    gesto: 'Enciende la punta de la flecha (ascuas en el arco) y dispara.',
    efecto:
      'La flecha vuela con su llama; al clavarse, golpe naranja y el suelo del enemigo arde un rato (brasas): es daño que dura, por eso verde.',
  },
  trampa: {
    nombre: 'Trampa',
    cls: 'explorador',
    armaNota: 'sin arma (la pone con las manos)',
    gesto: 'Se agacha y deja el cepo en el suelo, entre las dos líneas; vuelve a su sitio.',
    efecto:
      'El cepo abierto con su brillo morado parpadeando; el primero que lo pisa queda clavado (ya en la galería, «Trampa»).',
  },
  grito: {
    nombre: 'Silbido de caza',
    cls: 'explorador',
    gesto: 'Se lleva la mano a la boca (la postura de levantar) y silba.',
    efecto:
      'Ondas amarillas cortas que salen de su cabeza y corren hasta su blanco: se le queda el icono amarillo encima y su aro a los pies (marcado: todo el grupo le pega más). (Retocado: antes parecía ir a un aliado.)',
  },
};

const CARTAS: Carta[] = Object.entries(TEXTOS).map(([id, t]) => ({
  id,
  ...t,
  // `GUARDADOS=1`: los de antes, los que ya no se usan (`gestos-guardados.ts`).
  ...(process.env.GUARDADOS ? (GUARDADOS[id] ?? GESTOS[id]!) : GESTOS[id]!),
}));

/** La carta como entrada de la galería: avisa (firma, icono y su postura), actúa y descansa. */
function entrada(c: Carta): EfectoGaleria {
  const A = AVISO[c.aviso];
  const D = duraDe(c);
  return {
    id: c.id,
    color: c.color,
    dur: 0.3 + A + D + 0.5,
    de: 'heroe',
    cls: c.cls,
    arma: LEY ? ARMA_MANO[LEYENDAS[LEY].arma]! : c.arma,
    ...(LEY
      ? { mano: { cls: c.cls, leyenda: LEY } }
      : c.arma === 'arco'
        ? { mano: { cls: c.cls, arma: 'arco' as const } }
        : {}),
    ...(c.segundo ? { segundo: c.segundo } : {}),
    actores: (s) => {
      const k = (s - 0.3) / A;
      if (k >= 0 && k < 1) return { heroe: posturaCarga(c, k) };
      if (k >= 1) return c.accion(s - 0.3 - A, SITIO);
      return {};
    },
    make: (p, s) => {
      const k = (s - 0.3) / A;
      const out: Fx[] = [];
      if (k >= 0 && k < 1) out.push(...fxCarga(c, p, k, s));
      if (k >= 1) out.push(...c.fx(p, s - 0.3 - A, SITIO));
      if (k >= 1 && LEY) out.push(...remateFx(LEY, GESTOS[c.id]!, p, s - 0.3 - A));
      return out;
    },
  };
}

// ---------------- Salida ----------------
const [dir, ids, hora] = process.argv.slice(2);
mkdirSync(dir!, { recursive: true });
setBeta(true);
const visor = new Visor(ESCRITORIO);
const FPS = 15;
const lista = ids ? CARTAS.filter((c) => ids.split(',').includes(c.id)) : CARTAS;
for (const c of lista) {
  const ef = entrada(c);
  const e = visor.e;
  const x0 = Math.round(e.w * (c.segundo && c.segundo.x < 0.3 ? 0.1 : 0.24));
  const x1 = Math.round(e.w * 0.84);
  const y0 = Math.max(0, e.feet - 72);
  const y1 = Math.min(e.h, e.feet + 6);
  const out = `${dir}/${c.id}`;
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const n = Math.round(ef.dur * FPS);
  for (let i = 0; i < n; i++) {
    const s = i / FPS;
    const b = drawGaleria(visor, ef, { heading: 'bosque', hour: Number(hora ?? 13) }, s, s);
    const r = new PixelBuffer(x1 - x0, y1 - y0);
    for (let y = 0; y < r.h; y++)
      for (let x = 0; x < r.w; x++) r.data[y * r.w + x] = b.data[(y0 + y) * b.w + x0 + x]!;
    writeFileSync(`${out}/${String(i).padStart(4, '0')}.png`, png(r, 1));
  }
}
writeFileSync(
  `${dir}/gestos.json`,
  JSON.stringify(
    CARTAS.map(({ id, nombre, cls, color, aviso, arma, armaNota, gesto, efecto }) => ({
      id,
      nombre,
      cls,
      color,
      aviso,
      arma,
      armaNota,
      gesto,
      efecto,
    })),
    null,
    2,
  ),
);
console.log(`${lista.length} gestos en ${dir}`);
