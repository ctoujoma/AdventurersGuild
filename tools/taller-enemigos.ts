// El «Taller de enemigos» (artefacto https://claude.ai/artifact/6LWnstUbbsM9f2qKTeKtmf): retoques
// a mano de los calcos de `src/art/expCalcos.ts`. Ver `docs/enemigos.md`.
//
// - `node tools/textos/esbuild.mjs tools/taller-enemigos.ts taller datos <salida.json>`: los datos
//   que carga el taller (calcos y, de `expFoes.ts`, qué fotogramas forman cada animación).
// - `node tools/textos/esbuild.mjs tools/taller-enemigos.ts taller aplica <cambios.json>`: lleva lo
//   guardado en el taller a `expCalcos.ts` (y las secuencias a `expFoes.ts`). `cambios.json`:
//   `{ cambios: [{ enemigo, fotograma, filas }], rampas: [{ enemigo, ramp }], anims: [{ enemigo,
//   seq }] }` (las colecciones `cambios`, `rampas` y `anims` de su base).
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { BOCA, CALCOS } from '../src/art/expCalcos';

const CALCOS_TS = 'src/art/expCalcos.ts';
const FOES_TS = 'src/art/expFoes.ts';
const IDX = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

type Anim = { pose?: Record<string, number>; seq?: Record<string, number[]> };
type Llamada = { what: string | null; anim: Anim; seq?: { start: number; end: number } };

/**
 * Cada `calcoArt(kind, 'nombre', poses, big, seq)` de `expFoes.ts`: sus poses y secuencias, y dónde
 * está el objeto de las secuencias en el texto. `what` es `null` en el de `dragonArt(what)`.
 */
function llamadas(src: string): Llamada[] {
  const ts = createRequire(import.meta.url)('typescript') as typeof import('typescript');
  const sf = ts.createSourceFile('f.ts', src, ts.ScriptTarget.Latest, true);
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
  const out: Llamada[] = [];
  const walk = (n: import('typescript').Node): void => {
    if (ts.isCallExpression(n) && n.expression.getText() === 'calcoArt') {
      const [, w, pose, , seq] = n.arguments;
      out.push({
        what: w && ts.isStringLiteral(w) ? w.text : null,
        anim: { pose: pose && lit(pose), seq: seq && lit(seq) } as Anim,
        seq:
          seq && ts.isObjectLiteralExpression(seq)
            ? { start: seq.getStart(sf), end: seq.getEnd() }
            : undefined,
      });
    }
    ts.forEachChild(n, walk);
  };
  walk(sf);
  return out;
}

const DRAGONES = ['dragon', 'dragon_ojos'];
/** Las llamadas de un calco (los dos dragones salen de la misma, la de `dragonArt`). */
const deCalco = (ls: Llamada[], k: string) =>
  ls.filter((l) => l.what === k || (l.what === null && DRAGONES.includes(k)));

function anims(): Record<string, Anim> {
  const ls = llamadas(readFileSync(FOES_TS, 'utf8'));
  const out: Record<string, Anim> = {};
  for (const k of Object.keys(CALCOS)) {
    const l = deCalco(ls, k)[0];
    if (l) out[k] = l.anim;
  }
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
    anims?: { enemigo: string; seq: Record<string, number[]> }[];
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
  // Los nuevos van al final, en orden (el taller los numera seguidos).
  const cambios = [...(d.cambios ?? [])].sort((a, b) => a.fotograma - b.fotograma);
  for (const x of cambios) {
    const c = C[x.enemigo];
    if (c && x.fotograma === c.frames.length) c.frames.push(x.filas);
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
  aplicaAnims(d.anims ?? [], C);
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

/** Las secuencias cambiadas en el taller, al objeto `seq` de sus `calcoArt` en `expFoes.ts`. */
function aplicaAnims(
  anims: { enemigo: string; seq: Record<string, number[]> }[],
  C: Record<string, { frames: string[][] }>,
): void {
  if (!anims.length) return;
  let src = readFileSync(FOES_TS, 'utf8');
  const ls = llamadas(src);
  const edits: { start: number; end: number; text: string }[] = [];
  const hechos = new Map<number, string>();
  for (const { enemigo: k, seq } of anims) {
    const n = C[k]?.frames.length ?? 0;
    for (const [s, q] of Object.entries(seq))
      if (!q.length || q.some((i) => !Number.isInteger(i) || i < 0 || i >= n))
        throw new Error(`${k}: la secuencia «${s}» usa fotogramas que no hay`);
    const mine = deCalco(ls, k);
    const first = mine[0];
    if (!first?.seq) throw new Error(`${k}: su calcoArt no trae secuencias literales; a mano`);
    const text = `{ ${Object.entries(seq)
      .map(([s, q]) => `${s}: [${q.join(', ')}]`)
      .join(', ')} }`;
    // Las llamadas del mismo calco con las mismas secuencias que la primera (el lobo del bosque y el
    // de la sierra) cambian juntas; las que tienen otras, se avisa y se dejan.
    for (const l of mine) {
      if (!l.seq) continue;
      if (JSON.stringify(l.anim.seq) !== JSON.stringify(first.anim.seq)) {
        console.warn(`${k}: una llamada con otras secuencias se deja como estaba`);
        continue;
      }
      const prev = hechos.get(l.seq.start);
      if (prev !== undefined && prev !== text)
        throw new Error(`${k}: comparte calcoArt con otro calco y sus secuencias no casan`);
      hechos.set(l.seq.start, text);
      if (prev === undefined) edits.push({ ...l.seq, text });
    }
  }
  for (const e of edits.sort((a, b) => b.start - a.start))
    src = src.slice(0, e.start) + e.text + src.slice(e.end);
  writeFileSync(FOES_TS, src);
  execFileSync('npx', ['prettier', '--write', FOES_TS], { stdio: 'inherit' });
  console.log(`${anims.length} animaciones aplicadas a ${FOES_TS}`);
}

const [modo, file] = process.argv.slice(2);
if (modo === 'datos' && file) datos(file);
else if (modo === 'aplica' && file) aplica(file);
else {
  console.error('Uso: taller-enemigos.ts datos <salida.json> | aplica <cambios.json>');
  process.exit(1);
}
