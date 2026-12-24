/**
 * Lo que cuesta El Roble (Beta): investigar todo el árbol de cada clase, por planta, en oro, días
 * de jornada y materiales, y cuánto tarda con el cronista (fray Ovidio) en cada nivel de la sala.
 * Con un JSON de la auditoría (`npm run auditoria -- <json>`), lo cruza con el oro y el nivel de
 * los héroes por día. No se usa en el juego. Uso:
 * `node tools/textos/esbuild.mjs tools/roble-coste.ts roble-coste [auditoria.json]`.
 */
import { readFileSync } from 'node:fs';
import { ARBOLES } from '../src/core/arboles';
import * as B from '../src/core/balance';
import { plantaDe, precioDe } from '../src/core/roble';
import type { ClassId } from '../src/core/party';

declare const process: { argv: string[] };

const ritmoDe = (nivel: number, ayuda = false) =>
  (1 + B.ROBLE_MANA * (B.CRONISTA_MANA - 4)) *
  (1 + B.ROBLE_PLANTA * (nivel - 1)) *
  (ayuda ? 1 + B.ROBLE_AYUDA : 1);

interface Fila {
  n: number;
  oro: number;
  dias: number;
  hierbas: number;
  cristal: number;
}
const vacia = (): Fila => ({ n: 0, oro: 0, dias: 0, hierbas: 0, cristal: 0 });
const suma = (a: Fila, b: Fila): Fila => ({
  n: a.n + b.n,
  oro: a.oro + b.oro,
  dias: a.dias + b.dias,
  hierbas: a.hierbas + b.hierbas,
  cristal: a.cristal + b.cristal,
});

const plantas = [1, 2, 3];
const porClase: Record<string, Fila[]> = {};
for (const [cls, nodos] of Object.entries(ARBOLES) as [ClassId, (typeof ARBOLES)['guerrero']][]) {
  const f = plantas.map(vacia);
  for (const n of nodos) {
    if (!n.rama || n.k === 'pronto') continue;
    const p = precioDe(n);
    const x = f[plantaDe(n) - 1]!;
    x.n++;
    x.oro += p.gold;
    x.dias += p.need;
    x.hierbas += p.mats.hierbas ?? 0;
    x.cristal += p.mats.cristal ?? 0;
  }
  porClase[cls] = f;
}
const total = plantas.map((_, i) =>
  Object.values(porClase).reduce((a, f) => suma(a, f[i]!), vacia()),
);

console.log('Ritmo con fray Ovidio (días de jornada por jornada):');
for (const nv of plantas) console.log(`  El Roble Nv ${nv}: ${ritmoDe(nv).toFixed(2)}`);
console.log('\nPor clase (las dos ramas) y planta: nodos · oro · días base · hierbas · cristal');
for (const [cls, f] of Object.entries(porClase))
  console.log(
    `  ${cls.padEnd(11)} ` +
      f
        .map(
          (x, i) => `P${i + 1}: ${x.n} · ${x.oro} · ${x.dias} d · ${x.hierbas} h · ${x.cristal} c`,
        )
        .join('   '),
  );
console.log(
  '\nTodo el gremio (las 5 clases), por planta, con el tiempo real en la planta que la abre:',
);
const acOro = B.ROBLE_COST.slice(1).reduce((a, b) => a + b, 0);
let acDias = 0;
total.forEach((x, i) => {
  const real = x.dias / ritmoDe(i + 1);
  acDias += real;
  console.log(
    `  Planta ${i + 1}: ${x.n} nodos · ${x.oro} de oro · ${x.dias} días base → ${real.toFixed(1)} días con Nv ${i + 1} · ${x.hierbas} hierbas · ${x.cristal} cristal`,
  );
});
const oroArbol = total.reduce((a, x) => a + x.oro, 0);
console.log(
  `  Total: ${oroArbol} de oro del árbol + ${acOro} de las obras = ${oroArbol + acOro}; ${acDias.toFixed(1)} días de jornada seguidos (sin huecos en la cola)`,
);
const una = porClase['guerrero']!;
console.log(
  `  Una sola clase (guerrero): ${una.reduce((a, x) => a + x.oro, 0)} de oro, ${una.reduce((a, x, i) => a + x.dias / ritmoDe(i + 1), 0).toFixed(1)} días`,
);

const file = process.argv[2];
if (file) {
  const aud = JSON.parse(readFileSync(file, 'utf8')) as {
    daily: {
      day: number;
      gold: number;
      goldP10: number;
      maxLvl: number;
      avgLvl: number;
      libre: number;
      [k: string]: number;
    }[];
  };
  const ing = ['salon', 'encargos', 'expediciones', 'ventas', 'asaltos', 'otros'];
  const gas = ['sueldos', 'deuda', 'obras', 'contratos', 'saqueos', 'camara'];
  console.log(
    '\nLa partida de la auditoría (medias): día · % en libre · oro · oro p10 · neto/día (media de 10 días) · nivel máx · medio',
  );
  const d = aud.daily;
  for (const day of [10, 20, 30, 40, 50, 60, 80, 100, 120, 150]) {
    const xs = d.filter((x) => x.day > day - 10 && x.day <= day);
    if (!xs.length) continue;
    const neto =
      xs.reduce(
        (a, x) =>
          a + ing.reduce((s, k) => s + (x[k] ?? 0), 0) - gas.reduce((s, k) => s + (x[k] ?? 0), 0),
        0,
      ) / xs.length;
    const x = xs[xs.length - 1]!;
    console.log(
      `  ${String(day).padStart(3)} · ${String(x.libre).padStart(5)} % · ${String(x.gold).padStart(6)} · ${String(x.goldP10).padStart(6)} · ${neto.toFixed(0).padStart(5)} · ${x.maxLvl} · ${x.avgLvl}`,
    );
  }
}
