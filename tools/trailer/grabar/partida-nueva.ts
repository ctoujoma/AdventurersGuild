// La partida del principio (la carta leída y el tutorial saltado), siempre la misma: OBRA/partidas/nueva.json
//   node tools/trailer/grabar/empaqueta.mjs tools/trailer/grabar/partida-nueva.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { newGame, reduce } from '../../../src/core/game';

// (Una semilla con un guerrero en casa y cinco oficios distintos entre los de casa y los que buscan trabajo.)
let s = newGame('jarro-1332', { tutorial: true });
s = reduce(s, { type: 'tutorial', op: 'carta' });
s = reduce(s, { type: 'tutorial', op: 'saltar' });
const dir = `${process.env.OBRA}/partidas`;
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/nueva.json`, JSON.stringify(s));
console.log(`${dir}/nueva.json`);
