/** La maqueta «Los asaltos, en la escena» (28 dic): ver `vite.config.ts` y `docs/combate-rumbo.md`. */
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
import { Capa, escena, juego, type Modo } from './Capa';
import { Decidir } from './Decidir';
import { taberna } from './taberna';

installPixelUi('cristal');
setBeta(true);

const TABS: [Modo | 'decidir', string][] = [
  ['hoy', 'Hoy'],
  ['grupo', 'Por salas'],
  ['abajo', 'Abajo'],
  ['decidir', 'Decidir'],
];
const COMO: Record<Modo, string> = {
  hoy: 'Las tarjetas y las fichas de siempre, para comparar.',
  grupo:
    'Cada héroe, con su botón bajo los pies, en fila con los de su sala. Los que no se ven, al borde con el nombre de su sala.',
  abajo:
    'Los seis botones, siempre en el mismo sitio, abajo. Si alguien está en otra sala, lo dice encima.',
};

function Maqueta() {
  const [tab, setTab] = useState<Modo | 'decidir'>('grupo');
  const [enMarcha, setEnMarcha] = useState(false);
  const [listo, setListo] = useState(false);
  const modo: Modo = tab === 'decidir' ? 'grupo' : tab;
  useEffect(() => {
    document.body.dataset.modo = tab === 'decidir' ? 'grupo' : tab;
    const s = escena();
    if (s) s.raidHold = tab === 'decidir';
  }, [tab]);
  useEffect(() => {
    const id = setInterval(() => {
      setListo(!!escena() && !!juego());
      setEnMarcha(!!escena()?.liveRaid);
    }, 300);
    return () => clearInterval(id);
  }, []);
  const empieza = () => (juego() as unknown as { asalto(lvl: number | null): void }).asalto(null);
  return (
    <div class="mq">
      <nav class="mq-tabs" aria-label="Versiones">
        {TABS.map(([id, n]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {n}
          </button>
        ))}
      </nav>
      <div class="mq-pelea">
        <div class="ca-juego">
          <Juego />
        </div>
        {listo && <Capa modo={modo} op={{ freno: true }} />}
        {!enMarcha && tab !== 'decidir' && (
          <div class="ca-empieza">
            <p>{COMO[tab]}</p>
            {tab !== 'hoy' && (
              <p>
                Toca un botón para lanzar el especial, o para parar un golpe si es un escudo.
                Mantenlo pulsado para ver qué hace. Arrástralo a un bandido para ir a por él, o a
                una sala para mandarle allí.
              </p>
            )}
            <button class="mq-ya" disabled={!listo} onClick={empieza}>
              {listo ? 'Que vengan los bandidos' : 'Abriendo la taberna…'}
            </button>
          </div>
        )}
        {tab === 'decidir' && (
          <div class="ca-hoja">
            <Decidir />
          </div>
        )}
      </div>
    </div>
  );
}

saveGame(taberna());
void loadFondo().then(() => render(<Maqueta />, document.getElementById('app')!));
