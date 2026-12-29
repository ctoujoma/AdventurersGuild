import { expect, it } from 'vitest';
import { Rng } from '../core/rng';
import { Hilo, type Trozo } from './hilo';

it('aunque se corte muchas veces, llega todo, una vez y en orden', () => {
  const rng = new Rng('hilo');
  for (let caso = 0; caso < 20; caso++) {
    const oye: Record<'a' | 'b', number[]> = { a: [], b: [] };
    const cable: { a: Trozo[]; b: Trozo[] } = { a: [], b: [] };
    let vivo = true;
    const h = {
      a: new Hilo(
        (t) => vivo && cable.b.push(t),
        (d) => oye.a.push(d as number),
      ),
      b: new Hilo(
        (t) => vivo && cable.a.push(t),
        (d) => oye.b.push(d as number),
      ),
    };
    const reparte = (n: number) => {
      for (let i = 0; i < n; i++) {
        const p = rng.int(0, 1) ? 'a' : 'b';
        const t = cable[p].shift();
        if (t) h[p].recibe(t);
      }
    };
    const vuelve = () => {
      vivo = true;
      h.a.sigue();
      h.b.sigue();
    };
    for (let n = 1; n <= 200; n++) {
      h.a.envia(n);
      h.b.envia(-n);
      reparte(rng.int(0, 5));
      if (n % 23 === 0) {
        // Se corta: lo que iba de camino se pierde, y lo que digan mientras tanto también.
        vivo = false;
        cable.a = [];
        cable.b = [];
      } else if (!vivo && rng.int(0, 3) === 0) vuelve();
    }
    vuelve();
    while (cable.a.length || cable.b.length) reparte(10);
    const todos = Array.from({ length: 200 }, (_, i) => i + 1);
    expect(oye.b).toEqual(todos);
    expect(oye.a).toEqual(todos.map((x) => -x));
  }
});
