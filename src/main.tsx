import { render } from 'preact';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
// La letra del estilo cristal (se descarga solo si se usa).
import '@fontsource/silkscreen/latin-400.css';
import './styles.css';
import { App } from './ui/App';
import { afterLoaderPaint, showTips } from './ui/loader';
import { installPixelUi } from './ui/pixelui';
import { loadSettings } from './platform/settings';
import { setBeta } from './core/motor/beta';
import { currentLang, t } from './textos';
import { registerSw } from './platform/update';
import { VERSION } from './version';
import { loadFondo } from './world/rooms/fondo';

document.documentElement.lang = currentLang();
document.title = t('pantallas.title.app');
installPixelUi(loadSettings().style);
setBeta(loadSettings().beta);
// Los consejos con su letra y el fondo de la escena, ya pintado, antes de montar nada: luego el
// procesador está ocupado y no llegarían.
void Promise.all([showTips(), loadFondo()]).then(() =>
  afterLoaderPaint(() => render(<App />, document.getElementById('app')!)),
);

// PWA: en la web publicada se guarda para abrirse sin conexión e instalarse como app.
if (
  import.meta.env.PROD &&
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.hostname === 'localhost')
) {
  registerSw(VERSION).catch(() => {
    /* sin service worker (p. ej. dentro de un iframe): el juego funciona igual */
  });
}
