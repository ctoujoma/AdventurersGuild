import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Los bloqueadores de anuncios esconden, en cualquier web, los elementos con clases como `ad-row`
 * o `ad-text`: el cartel de la barra no se veía en un navegador con extensiones (sí en incógnito).
 * Ninguna clase de la interfaz empieza así.
 */
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const BLOCKED = /\.(ad|ads|adv|advert|advertisement|sponsor|sponsored)(-[\w-]+)?(?![\w-])/g;

describe('clases que esconden los bloqueadores', () => {
  it('ninguna clase del CSS se llama ad-… ni parecido', () => {
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(plain.match(BLOCKED) ?? []).toEqual([]);
  });
});
