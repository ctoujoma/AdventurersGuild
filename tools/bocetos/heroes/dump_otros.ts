import { writeFileSync } from 'node:fs';
import { contrabandistaArt, expFoeArt } from '../src/art/expFoes';
import { generateLook, heroSprites } from '../src/art/heroes/hero';
import { alpha, toHex, type PixelBuffer } from '../src/art/pixel';
const g = (b: PixelBuffer) => Array.from({ length: b.h }, (_, y) => Array.from({ length: b.w }, (_, x) => { const c = b.get(x, y); return alpha(c) ? toHex(c).slice(0, 7) : null; }));
const con = contrabandistaArt(); const saq = expFoeArt('ruinas', 1).art;
const h = heroSprites(generateLook('a', 'guerrero', 'm'));
const pick = (a: typeof con) => ({ idle: g(a.poses.idle), walk1: g(a.poses.walk1 ?? a.poses.idle), walk2: g(a.poses.walk2 ?? a.poses.idle), strike: g(a.poses.strike) });
writeFileSync(process.argv[2]!, JSON.stringify({ contrabandista: pick(con), saqueador: pick(saq), heroe_hoy: { idle: g(h.idle[0]), walk1: g(h.walk[0]!), walk2: g(h.walk[4]!), strike: g(h.walk[2]!) } }));
