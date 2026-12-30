/** Maqueta de «asaltar una base» con la escena del juego (`docs/encargos/asedio.md`). Ver `vite.config.ts`. */
import { render } from 'preact';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/silkscreen/latin-400.css';
import '../../src/styles.css';
import type { AssaultSetup } from '../../src/core/assault';
import { setBeta } from '../../src/core/motor/beta';
import type { Rng } from '../../src/core/rng';
import { saveGame } from '../../src/platform/storage';
import { App as Juego } from '../../src/ui/App';
import { installPixelUi } from '../../src/ui/pixelui';
import { loadFondo } from '../../src/world/rooms/fondo';
import { PUESTOS, base } from './base';
import { Toma } from './toma';

installPixelUi('cristal');
setBeta(true);
(window as unknown as { __monta: unknown }).__monta = (setup: AssaultSetup, rng: Rng) => {
  const t = new Toma(setup, rng, PUESTOS);
  (window as unknown as { __toma: Toma }).__toma = t;
  return t;
};
saveGame(base());
void loadFondo().then(() => render(<Juego />, document.getElementById('app')!));
