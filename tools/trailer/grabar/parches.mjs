// Retoques del código, solo en la copia de rodaje: sin barras, cifras ni palabras, y con un corte entre capa y capa de las peleas.
// Cada uno busca un trozo exacto del juego: si el juego cambia y no lo encuentra, falla y dice cuál es (se busca el nuevo y se pone aquí).
const cambia = (code, pares, id) => {
  for (const [a, b] of pares) {
    if (!code.includes(a))
      throw new Error(`Retoque de rodaje que ya no encaja en ${id}: ${a.slice(0, 80)}`);
    code = code.replace(a, b);
  }
  return code;
};
export const PARCHES = {
  '/src/main.tsx': (c) => `import '../tools/trailer/grabar/plato.ts';\n` + c,
  // El asalto, sin barras ni números.
  '/src/world/rooms/raid.ts': (c, id) =>
    cambia(
      c,
      [
        [
          'if (!w || w.down || hp <= 0) continue;\n      const x = Math.round(w.x - px) - 6;',
          'continue;\n      const x = Math.round(w!.x - px) - 6;',
        ],
        [
          'if (!w || w.down) continue;\n      const x = Math.round(w.x - px);\n      const y = Math.round(w.y - py) - 40 - beat;',
          'continue;\n      const x = Math.round(w!.x - px);\n      const y = Math.round(w!.y - py) - 40 - beat;',
        ],
        ['this.drawTorches(ctx, px, py, view);', 'this.drawTorches(ctx, px, py);'],
        ['this.drawLeader(ctx, px, py);', ''],
        ['const TORCH_EVERY = 3;', 'const TORCH_EVERY = 2;'],
        ['if (isBeta() && this.live?.choices) this.drawIntents(ctx, px, py);', ''],
        [
          'this.floats = this.floats.filter((f) => this.t - f.t0 < FLOAT_LIFE * RAID_SPEED);',
          'this.floats = [];',
        ],
        ['if (this.door) bar(', 'if (this.door && !bar) bar('],
        [
          'if (this.lock) {\n      const a = this.lock.area;',
          'if (this.lock && !bar) {\n      const a = this.lock.area;',
        ],
      ],
      id,
    ),
  '/src/world/rooms/raidGestos.ts': (c, id) =>
    cambia(
      c,
      [["texto: tx('ficha.combate.parado')", "texto: tx('ficha.combate.parado').slice(0, 0)"]],
      id,
    ),
  // Las peleas, sin cifras ni palabras, y con un corte entre capa y capa.
  '/src/world/visor/gente.ts': (c, id) =>
    cambia(
      c,
      [
        ['for (const p of this.pops) {', 'for (const p of [] as typeof this.pops) {'],
        [
          "const texto = (k: 'parado' | 'fallo') => t(`ficha.combate.${k}`);",
          "const texto = (k: 'parado' | 'fallo') => t(`ficha.combate.${k}`).slice(0, 0);",
        ],
      ],
      id,
    ),
  '/src/world/visor/vfx-r3.ts': (c, id) =>
    cambia(
      c,
      [
        [
          'if (f.texto && a > 0.05 && a < 0.75) {',
          'if ((1 as number) === 2 && f.texto && a > 0.05 && a < 0.75) {',
        ],
      ],
      id,
    ),
  '/src/world/visor/vfx-revancha.ts': (c, id) =>
    cambia(c, [["case 'barra': {", "case 'barra': {\n      if (1 as number) break;"]], id),
  '/src/world/visor/escena.ts': (c, id) => {
    const k = (n) => `(globalThis as any).__corte?.('${n}', b);\n    `;
    return cambia(
      c,
      [
        ["layer('lejos');", k('cielo') + "layer('lejos');"],
        ["layer('sierra');", k('lejos') + "layer('sierra');"],
        ["layer('medio');", k('sierra') + "layer('medio');"],
        ["layer('cerca');", k('medio') + "layer('cerca');"],
        ["layer('suelo');", k('cerca') + "layer('suelo');"],
        ['// La gente.\n', k('suelo') + '\n'],
        ["layer('delante');", k('gente') + "layer('delante');"],
        ["layer('copas');", k('delante') + "layer('copas');"],
        [
          '// El golpe de un grande: todo el cuadro tiembla un píxel.\n    if (this.gente.shake) shiftY(b, this.gente.shake);',
          k('aire') + '(globalThis as any).__temblor = this.gente.shake;',
        ],
      ],
      id,
    );
  },
};
