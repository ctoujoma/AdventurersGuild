/**
 * La página suelta del duelo en directo (`/duelo/`): la que abre el amigo con el enlace, sin tener
 * el juego (dentro de él está en el menú, con Beta; `docs/online.md`). Se empaqueta en un solo HTML (`vite.duelo.config.ts`), que
 * vale tanto publicado como mandado a un amigo y abierto desde el disco.
 */
import { render } from 'preact';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/silkscreen/latin-400.css';
import '../styles.css';
import { setBeta } from '../core/motor/beta';
import { currentLang, t } from '../textos';
import { installPixelUi } from '../ui/pixelui';
import { DueloApp } from './DueloApp';

document.documentElement.lang = currentLang();
document.title = t('duelo.titulo');
installPixelUi('cristal');
// El duelo va siempre con el combate nuevo.
setBeta(true);
render(<DueloApp />, document.getElementById('app')!);
