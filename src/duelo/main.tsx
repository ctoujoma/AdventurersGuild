/**
 * La página suelta del duelo en directo (`/duelo/`): la que abre el amigo con el enlace, tenga
 * o no el juego (dentro de él está en el menú, con Beta; `docs/online.md`). Se empaqueta en un solo HTML (`vite.duelo.config.ts`), que
 * vale tanto publicado como mandado a un amigo y abierto desde el disco.
 */
import { render } from 'preact';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/silkscreen/latin-400.css';
import '../styles.css';
import { audio } from '../audio/audio';
import { customOf } from '../core/game';
import { palomarOnline } from '../core/palomar';
import { setBeta } from '../core/motor/beta';
import { setHaptics } from '../platform/haptics';
import { loadSettings } from '../platform/settings';
import { loadGame } from '../platform/storage';
import { currentLang, t } from '../textos';
import { installPixelUi } from '../ui/pixelui';
import { leeInvitacion, suelta } from '../platform/invitacion';
import { deCodigo } from '../platform/online-codigo';
import { DueloApp } from './DueloApp';
import { Invitado } from './Invitado';

document.documentElement.lang = currentLang();
document.title = t('duelo.titulo');
installPixelUi('cristal');
// El duelo va siempre con el combate nuevo.
setBeta(true);
// Suena la pelea, sin la música ni el ambiente de la taberna (los navegadores piden un toque antes).
const ajustes = loadSettings();
document.documentElement.classList.toggle('calma', ajustes.calm);
setHaptics(ajustes.vibrate);
audio.setLevels({ music: 0, sfx: ajustes.sfx, ambient: 0 });
addEventListener('pointerdown', () => audio.unlock());
// Quien ya juega en este navegador entra con su taberna y sus héroes (aquí la partida solo se lee).
const partida = (() => {
  try {
    return loadGame();
  } catch {
    return null;
  }
})();
// Para jugar con otros hacen falta dos torres: sin El Palomar, se le cuenta. (El enlace de vuelta solo
// lleva su código a la pestaña que espera; y en el modo prueba se entra siempre.)
const deVuelta = deCodigo(suelta(location.hash.slice(1)))?.tipo === 'answer';
const entra = deVuelta || ajustes.tester || (!!partida && palomarOnline(partida));
render(
  entra ? (
    <DueloApp
      nombre={partida ? customOf(partida).name : ''}
      casa={partida ?? undefined}
      juego={partida}
    />
  ) : (
    <Invitado partida={partida} de={leeInvitacion(location.hash)} />
  ),
  document.getElementById('app')!,
);
