import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * V2: todos los colores de la interfaz salen de la paleta. Un color escrito a mano solo vale en
 * una definición (`--algo: #…`, en `:root` o en un bloque de estilo) o en una regla marcada
 * «pintura» (un dibujo con sus propios tonos: el cielo, la moneda, la pantalla de arranque…).
 */
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

/** Cada bloque de declaraciones con su selector (los @media y @keyframes, abiertos por dentro). */
function rules(text: string): { sel: string; body: string }[] {
  const out: { sel: string; body: string }[] = [];
  const stack: { sel: string; start: number }[] = [];
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      i = text.indexOf('*/', i + 2) + 1;
      continue;
    }
    if (c === '{') {
      stack.push({ sel: text.slice(from, i).trim(), start: i + 1 });
      from = i + 1;
    } else if (c === '}') {
      const r = stack.pop()!;
      out.push({ sel: r.sel, body: text.slice(r.start, i) });
      from = i + 1;
    } else if (c === ';') from = i + 1;
  }
  return out;
}

/** Las declaraciones de verdad (sin las de bloques anidados ni las definiciones `--algo`). */
function looseColors(re: RegExp): string[] {
  const found: string[] = [];
  for (const { sel, body } of rules(css)) {
    if (body.includes('{') || body.includes('/* pintura')) continue;
    const decls = body.replace(/\/\*[\s\S]*?\*\//g, '').split(';');
    for (const d of decls) {
      const [prop, ...rest] = d.split(':');
      if (!rest.length || prop!.trim().startsWith('--')) continue;
      for (const m of rest.join(':').match(re) ?? []) found.push(`${sel.split('\n').pop()} → ${m}`);
    }
  }
  return found;
}

describe('V2: los colores, de la paleta', () => {
  it('ningún color hexadecimal suelto fuera de las definiciones y las pinturas', () => {
    expect(looseColors(/#[0-9a-f]{3,8}\b/gi)).toEqual([]);
  });

  it('las transparencias sueltas no crecen (las de tinta, ya con nombre: --sombra, --velo…)', () => {
    // Quedan las de otros colores (brillos, filos de oro…): que no haya más de las que había.
    const loose = looseColors(/rgba?\([^)]*\)/gi);
    expect(loose.filter((x) => /\(\s*24[\s,]+20[\s,]+37\b/.test(x))).toHaveLength(6);
    expect(loose.length).toBeLessThanOrEqual(142);
  });
});
