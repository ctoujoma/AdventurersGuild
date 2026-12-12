// El «Taller de enemigos» (artefacto https://claude.ai/artifact/6LWnstUbbsM9f2qKTeKtmf): retoques
// a mano de los calcos de `src/art/expCalcos.ts`. Ver `docs/enemigos.md`.
//
// - `node tools/textos/esbuild.mjs tools/taller-enemigos.ts taller datos <salida.json>`: los datos
//   que carga el taller (calcos y, de `expFoes.ts`, qué fotogramas forman cada animación).
// - `node tools/textos/esbuild.mjs tools/taller-enemigos.ts taller aplica <cambios.json>`: lleva lo
//   guardado en el taller a `expCalcos.ts`. `cambios.json`: `{ cambios: [{ enemigo, fotograma,
//   filas }], rampas: [{ enemigo, ramp }] }` (las colecciones `cambios` y `rampas` de su base).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { BOCA, CALCOS } from '../src/art/expCalcos';

const CALCOS_TS = 'src/art/expCalcos.ts';
const FOES_TS = 'src/art/expFoes.ts';
const IDX = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type Anim = { pose?: Record<string, number>; seq?: Record<string, number[]> };

/** De cada `calcoArt(kind, 'nombre', poses, big, seq)` de `expFoes.ts`, sus poses y secuencias. */
function anims(): Record<string, Anim> {
  const ts = createRequire(import.meta.url)('typescript') as typeof import('typescript');
  const sf = ts.createSourceFile(
    'f.ts',
    readFileSync(FOES_TS, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const lit = (n: import('typescript').Node): unknown => {
    if (ts.isNumericLiteral(n)) return +n.text;
    if (ts.isArrayLiteralExpression(n)) {
      const a = n.elements.map(lit);
      return a.includes(undefined) ? undefined : a;
    }
    if (ts.isObjectLiteralExpression(n)) {
      const o: Record<string, unknown> = {};
      for (const p of n.properties) {
        if (!ts.isPropertyAssignment(p) || !ts.isIdentifier(p.name)) return undefined;
        const v = lit(p.initializer);
        if (v === undefined) return undefined;
        o[p.name.text] = v;
      }
      return o;
    }
    return undefined;
  };
  const out: Record<string, Anim> = {};
  let generic: Anim | undefined; // el de `dragonArt(what)`, que vale para los dos dragones
  const walk = (n: import('typescript').Node): void => {
    if (ts.isCallExpression(n) && n.expression.getText() === 'calcoArt') {
      const [, w, pose, , seq] = n.arguments;
      const a = { pose: pose && lit(pose), seq: seq && lit(seq) } as Anim;
      if (w && ts.isStringLiteral(w)) out[w.text] ??= a;
      else generic ??= a;
    }
    ts.forEachChild(n, walk);
  };
  walk(sf);
  for (const k of ['dragon', 'dragon_ojos']) if (!out[k] && generic) out[k] = generic;
  return out;
}

function datos(file: string): void {
  const a = anims();
  const E: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(CALCOS))
    E[k] = { ramp: c.ramp, frames: c.frames, anim: a[k] ?? null };
  writeFileSync(file, JSON.stringify({ BOCA, E }));
  console.log(`${Object.keys(E).length} enemigos en ${file}`);
}

function aplica(file: string): void {
  const d = JSON.parse(readFileSync(file, 'utf8')) as {
    cambios?: { enemigo: string; fotograma: number; filas: string[] }[];
    rampas?: { enemigo: string; ramp: string[] }[];
  };
  const C: Record<string, { ramp: string[]; frames: string[][] }> = {};
  for (const [k, c] of Object.entries(CALCOS))
    C[k] = { ramp: [...c.ramp], frames: c.frames.map((f) => [...f]) };
  for (const r of d.rampas ?? []) {
    const c = C[r.enemigo];
    if (!c) throw new Error(`No hay calco «${r.enemigo}»`);
    if (r.ramp.length > IDX.length || r.ramp.slice(0, c.ramp.length).join() !== c.ramp.join())
      throw new Error(
        `La paleta de «${r.enemigo}» no sigue a la del calco: solo se añaden colores al final`,
      );
    c.ramp = r.ramp;
  }
  const valid = new Set(['.', ...Object.keys(BOCA)]);
  for (const x of d.cambios ?? []) {
    const c = C[x.enemigo];
    if (!c || !c.frames[x.fotograma]) throw new Error(`No hay ${x.enemigo} ${x.fotograma}`);
    const w = x.filas[0]?.length ?? 0;
    for (const row of x.filas) {
      if (row.length !== w) throw new Error(`${x.enemigo} ${x.fotograma}: filas de distinto ancho`);
      for (const ch of row)
        if (!valid.has(ch) && !(IDX.indexOf(ch) >= 0 && IDX.indexOf(ch) < c.ramp.length))
          throw new Error(`${x.enemigo} ${x.fotograma}: color «${ch}» fuera de la paleta`);
    }
    c.frames[x.fotograma] = x.filas;
  }
  const src = readFileSync(CALCOS_TS, 'utf8');
  const head = src.slice(0, src.indexOf('export const CALCOS'));
  const q = (s: string) => `'${s}'`;
  const body = Object.entries(C)
    .map(
      ([k, c]) =>
        `  ${k}: {\n    ramp: [${c.ramp.map(q).join(', ')}],\n    frames: [\n` +
        c.frames
          .map((f) => `      [\n${f.map((r) => `        ${q(r)},\n`).join('')}      ],\n`)
          .join('') +
        `    ],\n  },\n`,
    )
    .join('');
  writeFileSync(CALCOS_TS, `${head}export const CALCOS: Record<string, Calco> = {\n${body}};\n`);
  execFileSync('npx', ['prettier', '--write', CALCOS_TS], { stdio: 'inherit' });
  const n = d.cambios?.length ?? 0;
  console.log(`${n} fotogramas y ${d.rampas?.length ?? 0} paletas aplicados a ${CALCOS_TS}`);
}

const [modo, file] = process.argv.slice(2);
if (modo === 'datos' && file) datos(file);
else if (modo === 'aplica' && file) aplica(file);
else {
  console.error('Uso: taller-enemigos.ts datos <salida.json> | aplica <cambios.json>');
  process.exit(1);
}
