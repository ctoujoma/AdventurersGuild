// Junta la maqueta en un solo fichero (index.html), con letras e imágenes dentro.
// node docs/maquetas/habilidades/hacer.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = fileURLToPath(new URL('.', import.meta.url));
const lee = (f) => readFileSync(aqui + f, 'utf8');
const b64 = (f) => readFileSync(aqui + f).toString('base64');
const letra = (n, w, f) =>
  `@font-face{font-family:'${n}';font-weight:${w};src:url(data:font/woff2;base64,${b64(f)}) format('woff2');`;
const letras = [
  letra('Alegreya Sans', 400, 'recursos/alegreya-sans-latin-400-normal.woff2') + '}',
  letra('Alegreya Sans', 700, 'recursos/alegreya-sans-latin-700-normal.woff2') + '}',
  letra('Pixelify Sans', 400, 'recursos/pixelify-sans-latin-400-normal.woff2') + '}',
  letra('Pixelify Sans', 600, 'recursos/pixelify-sans-latin-600-normal.woff2') + '}',
  // Los números, como en el juego (src/styles.css).
  letra('Cifras', '400 700', '../../../src/assets/fonts/jersey-10-latin-400-normal.woff2') +
    'unicode-range:U+0030-0039;size-adjust:125%}',
].join('\n');
const img = {};
for (const f of readdirSync(aqui + 'recursos'))
  if (/\.(png|webp)$/.test(f))
    img[f.replace(/\.\w+$/, '')] = `data:image/${f.split('.').pop()};base64,${b64('recursos/' + f)}`;
const junta = (molde, partes, sale) =>
  writeFileSync(
    aqui + sale,
    lee(molde)
      .replace('{{css}}', () => letras + '\n' + lee('estilo.css'))
      .replace(
        '{{js}}',
        () => `{\nconst IMG = ${JSON.stringify(img)};\n${partes.map(lee).join('\n')}\n}`,
      ),
  );
const base = ['iconos.js', 'datos.js', 'motor.js'];
// Las tres propuestas, y la elegida: la B en la ficha y la A en la sala.
junta('pagina.html', [...base, 'pagina.js'], 'index.html');
junta('elegida-pagina.html', [...base, 'sala.js', 'elegida-pagina.js'], 'elegida.html');
