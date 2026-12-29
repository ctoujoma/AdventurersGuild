/** La maqueta del tutorial del combate (29 dic): ver `vite.config.ts` y `docs/encargos/tutorial-combate.md`. */
import './idioma';
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/silkscreen/latin-400.css';
import '../../src/styles.css';
import '../interfaz-pelea/maqueta.css';
import './maqueta.css';
import { audio } from '../../src/audio/audio';
import { setBeta } from '../../src/core/motor/beta';
import { NOTA_CAMARA } from '../../src/ui/FightHelp';
import { verLeccion } from '../../src/ui/leyenda';
import { installPixelUi } from '../../src/ui/pixelui';
import { Decidir } from './Decidir';
import { Guia } from './Guia';
import { Pelea } from './Pelea';

installPixelUi('cristal');
setBeta(true);
verLeccion(NOTA_CAMARA);
audio.setLevels({ music: 0, sfx: 0.6, ambient: 0 });
addEventListener('pointerdown', () => audio.unlock());

type Pestana = 'ensayo' | 'guia' | 'decidir';
const PESTANAS: [Pestana, string][] = [
  ['ensayo', 'Entrenar'],
  ['guia', 'La guía'],
  ['decidir', 'Decidir'],
];

function App() {
  const [en, setEn] = useState<Pestana>('ensayo');
  const [jugando, setJugando] = useState(false);
  const ir = (p: Pestana) => {
    setEn(p);
    setJugando(false);
  };
  return (
    <div class="mq">
      <nav class="mq-tabs" aria-label="Partes">
        {PESTANAS.map(([id, n]) => (
          <button key={id} aria-pressed={en === id} onClick={() => ir(id)}>
            {n}
          </button>
        ))}
      </nav>
      {en === 'decidir' ? (
        <Decidir />
      ) : (
        <main class="mq-pelea es-hoy">
          {en === 'guia' ? (
            <Guia
              onEnsaya={() => {
                setEn('ensayo');
                setJugando(true);
              }}
            />
          ) : jugando ? (
            <Pelea onSal={() => setJugando(false)} />
          ) : (
            <div class="mq-antes">
              <h1>El entrenamiento de Fausto</h1>
              <p>
                Justo antes de tu primera pelea, Fausto saca los muñecos al prado de detrás de la
                taberna. Se para en cada paso hasta que haces lo que pide.
              </p>
              <button class="mq-ya" id="empezar" onClick={() => setJugando(true)}>
                Empezar
              </button>
            </div>
          )}
        </main>
      )}
    </div>
  );
}

render(<App />, document.getElementById('app')!);
