/** Cifras de 3×5 píxeles (precios de las obras, números de la pelea). */
const DIGITS = [
  '111101101101111',
  '010110010010111',
  '111001111100111',
  '111001111001111',
  '101101111001001',
  '111100111001111',
  '111100111101111',
  '111001001001001',
  '111101111101111',
  '111101111001111',
];

/** Pinta `text` (cifras) con su esquina de arriba a la izquierda en (x, y), 4 px por cifra. */
export function tinyDigits(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  ctx.fillStyle = color;
  [...text].forEach((ch, i) => {
    const g = DIGITS[Number(ch)];
    if (!g) return;
    for (let k = 0; k < 15; k++)
      if (g[k] === '1') ctx.fillRect(x + i * 4 + (k % 3), y + Math.floor(k / 3), 1, 1);
  });
}

/** Letras de 3×5 (y los signos de exclamación, de 1) para las palabras de la pelea («¡FALLA!»). */
const LETTERS: Record<string, string> = {
  A: '010101111101101',
  B: '110101110101110',
  C: '011100100100011',
  D: '110101101101110',
  E: '111100110100111',
  F: '111100110100100',
  G: '011100101101011',
  H: '101101111101101',
  I: '111010010010111',
  J: '001001001101010',
  K: '101101110101101',
  L: '100100100100111',
  M: '101111111101101',
  N: '110101101101101',
  O: '010101101101010',
  P: '110101110100100',
  Q: '010101101110011',
  R: '110101110101101',
  S: '011100010001110',
  T: '111010010010010',
  U: '101101101101111',
  V: '101101101101010',
  W: '101101111111101',
  X: '101101010101101',
  Y: '101101010010010',
  Z: '111001010100111',
  '!': '11101',
  '¡': '10111',
  // La ventaja de las armas, a favor y en contra.
  '▲': '0000000100011101111100000',
  '▼': '0000011111011100010000000',
  "'": '11000',
  '.': '00001',
  ',': '00011',
  '-': '000000111000000',
  '+': '000010111010000',
  '&': '010101010101011',
};
/** Sin tildes (las letras de 3×5 no las llevan). */
const plain = (s: string) =>
  s
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/’/g, "'");
const glyphW = (ch: string) => (ch === ' ' ? 2 : (LETTERS[ch]?.length ?? 15) / 5);

/** Lo que ocupa a lo ancho una palabra de `tinyText` (px). */
export const tinyTextWidth = (text: string) =>
  [...plain(text)].reduce((a, ch) => a + glyphW(ch) + 1, 0) - 1;

/** Pinta `text` (letras, cifras y ¡!) en mayúsculas de 5 px de alto desde (x, y). */
export function tinyText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  ctx.fillStyle = color;
  let at = x;
  for (const ch of plain(text)) {
    const w = glyphW(ch);
    const g = LETTERS[ch] ?? DIGITS[Number(ch)];
    if (g && ch !== ' ')
      for (let k = 0; k < g.length; k++)
        if (g[k] === '1') ctx.fillRect(at + (k % w), y + Math.floor(k / w), 1, 1);
    at += w + 1;
  }
}

/**
 * La silueta de una palabra de `tinyText` (para pintarla en un `PixelBuffer`): su ancho y si cada
 * píxel (i, j) está encendido.
 */
export function tinyMask(text: string): { w: number; on: (i: number, j: number) => boolean } {
  const cols: (string | null)[] = [];
  for (const ch of plain(text)) {
    const w = glyphW(ch);
    const g = ch === ' ' ? undefined : (LETTERS[ch] ?? DIGITS[Number(ch)]);
    for (let i = 0; i < w; i++)
      cols.push(g ? [0, 1, 2, 3, 4].map((j) => g[j * w + i]).join('') : '00000');
    cols.push(null);
  }
  cols.pop();
  return { w: cols.length, on: (i, j) => j >= 0 && j < 5 && cols[i]?.[j] === '1' };
}
