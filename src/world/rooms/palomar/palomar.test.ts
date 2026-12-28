/** La vida de El Palomar: los nidos de los amigos, las que vuelan y los héroes que suben de visita. */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { ShaderMaterial } from 'three';
import { generateLook } from '../../../art/heroes/hero';
import { uncleBuilding } from '../../../core/rooms';
import type { SceneHero } from '../../scene';
import { Crowd, SUBE } from '../crowd';
import type { Shared } from '../gl';
import { roomsLayout } from '../layout';
import { eyeOf, project, scaleAt } from '../view3d';
import { DETRAS, PalomarArt } from './index';
import { estancias } from './forma';
import { sitioPalomar } from './sitio';
import { PASOS } from './vela';
import { PalomarVida, type Pared } from './vida';
import { camino, donde } from './visitas';

const NADA = {} as Shared;
const pared: Pared = { w: 180, h: 100, dx: 10, dy: 10, k: 0.86, suelo: 0, techo: -110 };
const en = (x: number, y: number, d: number) => new Vector3(x, -y, -d);
const amigo = (i: number, aqui = true) => ({ id: `amigo${i}`, nombre: `A${i}`, aqui });
/** Las que vuelan, tras un buen rato. */
function vuelan(v: PalomarVida): string[] {
  const out = new Set<string>();
  const aves = (v as unknown as { aves: { id: string; modo: string }[] }).aves;
  for (let i = 0; i < 1200; i++) {
    v.update(0.05);
    for (const a of aves) if (a.modo !== 'posada') out.add(a.id);
  }
  return [...out].sort();
}

const BRAVIAS = [0, 1, 2, 3, 4].map((i) => `bravia${i}`);

describe('las palomas de los amigos', () => {
  it('vuelan las de quienes están jugando, Migas y las bravías', () => {
    const v = new PalomarVida(NADA);
    v.set([amigo(1), amigo(2, false), amigo(3)], true, 1, pared, en);
    expect(vuelan(v)).toEqual(['amigo1', 'amigo3', ...BRAVIAS, 'migas']);
  });

  it('sin nadie jugando, las bravías siguen; al cortarse la conexión, se van', () => {
    const v = new PalomarVida(NADA);
    v.set([], true, 1, pared, en);
    expect(vuelan(v)).toEqual([...BRAVIAS, 'migas']);
    v.set([], false, 1, pared, en);
    for (let i = 0; i < 100; i++) v.update(0.05);
    expect(vuelan(v)).toEqual([]);
  });

  it('sin conexión, o en ruinas, no vuela ninguna', () => {
    const v = new PalomarVida(NADA);
    v.set([amigo(1), amigo(2)], false, 2, pared, en);
    expect(vuelan(v)).toEqual([]);
    v.set([amigo(1), amigo(2)], true, 0, pared, en);
    expect(vuelan(v)).toEqual([]);
  });

  it('Migas también lleva recados: se va con el primer reto y vuelve a su sitio', () => {
    const v = new PalomarVida(NADA);
    const migas = () =>
      (v as unknown as { aves: { id: string; modo: string }[] }).aves.find(
        (a) => a.id === 'migas',
      )!;
    v.set([], true, 1, pared, en, { van: ['migas'], llega: null });
    for (let i = 0; i < 400 && migas().modo !== 'fuera'; i++) v.update(0.05);
    expect(migas().modo).toBe('fuera');
    v.set([], true, 1, pared, en);
    for (let i = 0; i < 400 && migas().modo !== 'posada'; i++) v.update(0.05);
    expect(migas().modo).toBe('posada');
  });

  it('Carbón espera en la posta con la gaceta hasta que se lee', () => {
    const v = new PalomarVida(NADA);
    const el = () =>
      (v as unknown as { aves: { id: string; modo: string; carta: boolean }[] }).aves.find(
        (a) => a.id === 'gaceta',
      );
    // Sin posta (nivel 1), no hay dónde.
    v.set([], true, 1, pared, en, undefined, true);
    expect(el()).toBeUndefined();
    const conPosta = { ...pared, posta: { suelo: 70, w: 190 } };
    v.set([], true, 2, conPosta, en, undefined, true);
    for (let i = 0; i < 100; i++) v.update(0.05);
    expect(el()).toMatchObject({ modo: 'posada', carta: true });
    v.set([], true, 2, conPosta, en);
    for (let i = 0; i < 100; i++) v.update(0.05);
    expect(el()?.modo).toBe('fuera');
  });

  it('Carbón da una vuelta cuando deja su cartel, también en ruinas, y luego se va', () => {
    const v = new PalomarVida(NADA);
    v.set([], false, 0, pared, en);
    const c = (v as unknown as { aves: { id: string; modo: string }[] }).aves[0]!;
    v.update(1, false);
    expect(c.modo).toBe('posada');
    for (let i = 0; i < 100; i++) v.update(0.1, true);
    expect(c.modo).toBe('gira');
    for (let i = 0; i < 30; i++) v.update(0.1, false);
    expect(c.modo).toBe('posada');
  });

  type Vista = {
    id: string;
    modo: string;
    carta: boolean;
    q: number[];
    sobre: { visible: boolean };
  };
  const ave = (v: PalomarVida, id: string) =>
    (v as unknown as { aves: Vista[] }).aves.find((a) => a.id === id);
  const pasa = (v: PalomarVida, s: number) => {
    for (let i = 0; i < s * 20; i++) v.update(0.05);
  };

  it('al retar, su paloma se va con la carta, por delante, y vuelve con la respuesta', () => {
    const lista = [amigo(1), amigo(2)];
    // Esté como esté al retarla: en el nido, saliendo, dando vueltas o entrando.
    for (const antes of [0, 3, 9, 14, 15, 16, 17, 21, 26]) {
      const v = new PalomarVida(NADA);
      v.set(lista, true, 1, pared, en);
      pasa(v, antes);
      const reta = { van: ['amigo1'], llega: null };
      v.set(lista, true, 1, pared, en, reta);
      let delante = false;
      let i = 0;
      for (; i < 400 && ave(v, 'amigo1')!.modo !== 'fuera'; i++) {
        v.update(0.05);
        const a = ave(v, 'amigo1')!;
        if (a.carta && a.sobre.visible && a.q[2]! < 0) delante = true;
      }
      expect(i, `tarda, ${antes}`).toBeLessThan(240);
      expect(delante, `se ve, ${antes}`).toBe(true);
      pasa(v, 60);
      expect(ave(v, 'amigo1')!.modo).toBe('fuera');
      v.set(lista, true, 1, pared, en);
      pasa(v, 1);
      expect(ave(v, 'amigo1')).toMatchObject({ modo: 'vuelve', carta: true });
      pasa(v, 1);
      expect(ave(v, 'amigo1')).toMatchObject({ modo: 'posada', carta: false });
    }
  });

  it('si contesta antes de que se pierda de vista, da la vuelta', () => {
    for (const s of [0.5, 2, 4, 5]) {
      const v = new PalomarVida(NADA);
      v.set([amigo(1)], true, 1, pared, en, { van: ['amigo1'], llega: null });
      pasa(v, s);
      v.set([amigo(1)], true, 1, pared, en);
      let i = 0;
      for (; i < 400 && ave(v, 'amigo1')!.modo !== 'posada'; i++) v.update(0.05);
      expect(i).toBeLessThan(160);
      expect(ave(v, 'amigo1')!.carta).toBe(false);
    }
  });

  it('un reto lo trae una mensajera, que espera con el sobre y se va al contestar', () => {
    const v = new PalomarVida(NADA);
    v.set([amigo(1)], true, 1, pared, en);
    expect(ave(v, 'mensajera')).toBeUndefined();
    const llega = { van: [], llega: 'amigo1' };
    v.set([amigo(1)], true, 1, pared, en, llega);
    pasa(v, 3);
    // (Aunque mientras cambie la lista.)
    v.set([amigo(1), amigo(2)], true, 1, pared, en, llega);
    pasa(v, 60);
    expect(ave(v, 'mensajera')).toMatchObject({ modo: 'posada', carta: true });
    expect(ave(v, 'mensajera')!.sobre.visible).toBe(true);
    v.set([amigo(1), amigo(2)], true, 1, pared, en);
    pasa(v, 1);
    expect(ave(v, 'mensajera')!.modo).toBe('va');
    pasa(v, 1);
    expect(ave(v, 'mensajera')!.modo).toBe('fuera');
    v.set([amigo(1)], true, 1, pared, en);
    expect(ave(v, 'mensajera')).toBeUndefined();
  });

  it('las velas tiemblan un poco; con «menos movimiento», quietas; sin nadie jugando, no hay', () => {
    const v = new PalomarVida(NADA);
    const paso = () =>
      (v as unknown as { vela: ShaderMaterial | null }).vela?.uniforms.uUvOffset!.value.x as number;
    v.set([amigo(1)], true, 1, pared, en);
    const vistos = new Set<number>();
    for (let i = 0; i < 100; i++) vistos.add((v.update(0.05), paso()));
    expect(vistos.size).toBe(PASOS);
    const antes = paso();
    for (let i = 0; i < 100; i++) v.update(0.05, false, true);
    expect(paso()).toBe(antes);
    v.set([amigo(1, false)], true, 1, pared, en);
    expect(paso()).toBeUndefined();
  });

  it('cada amigo tiene su nido, y al tocarlo se sabe de quién es', () => {
    for (const n of [3, 12, 40]) {
      const v = new PalomarVida(NADA);
      const lista = Array.from({ length: n }, (_, i) => amigo(i, false));
      v.set(lista, true, 3, pared, en);
      const vistos = new Set<string>();
      for (let x = -110; x < 110; x += 2)
        for (let y = -120; y < 0; y += 2) {
          const q = v.quien(x, y);
          if (q) vistos.add(q.id);
        }
      expect(vistos.size).toBe(n);
    }
  });
});

describe('el sitio de la torre', () => {
  it('es un punto fijo del mundo: se corre lo que toca a su hondura, de lado y de arriba abajo', () => {
    const torre = new PalomarArt(NADA);
    const s = { x: 300, y: -400, fuste: 800, rellano: 2 };
    (torre as unknown as { sitio: typeof s }).sitio = s;
    const k = scaleAt(DETRAS);
    for (const [px, py] of [
      [0, 0],
      [-500, -900],
      [420, 130],
    ] as const) {
      const v = { px, py, vw: 640, vh: 480 };
      const c = torre.corre(eyeOf(v));
      // Una esquina suya, a 90 de su eje y 200 por encima de su pie, en el mundo de verdad.
      const p = project(v, s.x + 90 / k, s.y - 200 / k, DETRAS);
      expect(p.x + px).toBeCloseTo(s.x + 90 + c.x, 6);
      expect(p.y + py).toBeCloseTo(s.y - 200 + c.y, 6);
    }
  });
});

describe('de visita en la torre', () => {
  it('sale por la trampilla, llega a su estancia y vuelve antes de la hora', () => {
    for (const nivel of [1, 2, 3])
      for (const id of ['a', 'b', 'c', 'd', 'e']) {
        const v = { id, desde: 10, hasta: 70 };
        expect(donde(v, nivel, 10 + SUBE / 2)).toBeNull();
        const suelos = estancias(nivel).map((e) => e.y + e.h);
        const quieto = donde(v, nivel, 40)!;
        expect(quieto.hace).toBe('mira');
        expect(suelos).toContain(quieto.y);
        expect(donde(v, nivel, 70 - SUBE / 2)).toBeNull();
        // Sin saltos por el camino.
        let antes = donde(v, nivel, 10 + SUBE + 0.01)!;
        for (let t = 10 + SUBE + 0.05; t < 70 - SUBE - 0.05; t += 0.05) {
          const q = donde(v, nivel, t)!;
          expect(Math.hypot(q.x - antes.x, q.y - antes.y)).toBeLessThan(3);
          antes = q;
        }
      }
  });

  it('a la planta de arriba se sube por las escaleras de mano', () => {
    expect(camino(3, 2, 20).filter((c) => c.hace === 'trepa')).toHaveLength(3);
  });

  const heroe = (id: string, extra: Partial<SceneHero> = {}) =>
    ({
      id,
      name: id,
      title: '',
      status: 'ok',
      look: generateLook(id, 'guerrero', 'f'),
      marks: {},
      guard: false,
      ...extra,
    }) as SceneHero;
  /** Una casa con dos héroes libres y la torre en su sitio. */
  function casa() {
    const L = roomsLayout(uncleBuilding());
    const s = sitioPalomar(L, L.stairs[0]!.at)!;
    const c = new Crowd(NADA, () => ({ ambient: [1, 1, 1], sun: 1 }));
    c.setLayout(L);
    c.setTorre({ x: s.x, rellano: s.rellano });
    c.setPeople([heroe('uno'), heroe('dos')]);
    let t = 0;
    const pasa = (n: number, hasta: () => boolean = () => false) => {
      for (const fin = t + n; t < fin && !hasta(); t += 0.05) c.update(0.05, t);
    };
    return { c, s, pasa };
  }

  it('los libres suben un rato y vuelven a la casa', () => {
    const { c, pasa } = casa();
    pasa(1500, () => c.arriba().length > 0);
    const [v] = c.arriba();
    expect(v).toBeDefined();
    expect(c.present(v!.id)).toBe(false);
    // (Si sale de expedición, la despedida le espera.)
    expect(c.porSalir(v!.id)).toBe(true);
    pasa(200, () => c.present(v!.id));
    expect(c.present(v!.id)).toBe(true);
    pasa(8);
    expect(c.where(v!.id)!.floor).toBeLessThanOrEqual(2);
  });

  it('si anochece, le llega una tarea o cambia la casa, baja', () => {
    for (const corta of [
      (c: Crowd) => c.setNight('dusk'),
      (c: Crowd) => c.setPeople([heroe('uno', { work: 'x' }), heroe('dos', { work: 'x' })]),
      (c: Crowd) => c.setLayout(roomsLayout(uncleBuilding())),
      (c: Crowd) => c.setScripted(true),
      (c: Crowd) => c.setTorre(null),
    ]) {
      const { c, s, pasa } = casa();
      pasa(1500, () => c.arriba().length > 0);
      const id = c.arriba()[0]!.id;
      corta(c);
      expect(c.arriba()).toEqual([]);
      expect(c.where(id)!.floor).toBeLessThanOrEqual(s.rellano);
    }
  });

  it('a medio tramo, una tarea nueva le hace volver sin saltos', () => {
    const { c, s, pasa } = casa();
    const alto = () =>
      ['uno', 'dos'].find(
        (id) =>
          (c.pathOf(id) ?? []).length === 2 &&
          c.where(id)!.floor === s.rellano &&
          c.where(id)!.x !== s.x &&
          c.pathOf(id)![1]!.x === s.x,
      );
    pasa(1500, () => !!alto());
    const id = alto()!;
    expect(id).toBeDefined();
    c.runTo(id, { x: 60, floor: 0 }, 5);
    pasa(30);
    expect(c.where(id)!.floor).toBeLessThanOrEqual(s.rellano);
  });
});
