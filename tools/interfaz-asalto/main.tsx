/** Para probar los asaltos con la interfaz del juego. La maqueta «Los asaltos, en la escena» (28 dic): ver `vite.config.ts` y `docs/combate-rumbo.md`. */
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/silkscreen/latin-400.css';
import '../../src/styles.css';
import '../interfaz-pelea/maqueta.css';
import './maqueta.css';
import { setBeta } from '../../src/core/motor/beta';
import { saveGame } from '../../src/platform/storage';
import { installPixelUi } from '../../src/ui/pixelui';
import { App as Juego } from '../../src/ui/App';
import { loadFondo } from '../../src/world/rooms/fondo';
import { taberna } from './taberna';

installPixelUi('cristal');
setBeta(true);

interface Prueba {
  __scene?: { liveRaid: unknown };
  __game?: { asalto(lvl: number | null): void };
}
const w = window as unknown as Prueba;

function Maqueta() {
  const [enMarcha, setEnMarcha] = useState(false);
  const [listo, setListo] = useState(false);
  useEffect(() => {
    const id = setInterval(() => {
      setListo(!!w.__scene && !!w.__game);
      setEnMarcha(!!w.__scene?.liveRaid);
    }, 300);
    return () => clearInterval(id);
  }, []);
  return (
    <div class="mq">
      <div class="mq-pelea">
        <div class="ca-juego">
          <Juego />
        </div>
        {!enMarcha && (
          <div class="ca-empieza">
            <p>
              Toca el botón de un héroe para lanzar su especial, o para parar un golpe si es un
              escudo. Mantenlo pulsado para ver qué hace. Arrástralo a un bandido para ir a por él,
              o a una sala para mandarle allí.
            </p>
            <button class="mq-ya" disabled={!listo} onClick={() => w.__game!.asalto(null)}>
              {listo ? 'Que vengan los bandidos' : 'Abriendo la taberna…'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

saveGame(taberna());
void loadFondo().then(() => render(<Maqueta />, document.getElementById('app')!));
