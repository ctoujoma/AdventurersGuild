/** La maqueta «Los ojos en la pelea» (26 dic): ver `vite.config.ts` y `docs/combate-rumbo.md`. */
import { render } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import '@fontsource/pixelify-sans/latin-400.css';
import '@fontsource/pixelify-sans/latin-700.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '@fontsource/silkscreen/latin-400.css';
import '../../src/styles.css';
import './maqueta.css';
import { audio } from '../../src/audio/audio';
import { grupoMano, peleaPrueba, type HeroeMano, type Prueba } from '../../src/core/campo';
import { newGame } from '../../src/core/game';
import { setBeta } from '../../src/core/motor/beta';
import { BossFight } from '../../src/ui/BossFight';
import { NOTA_CAMARA } from '../../src/ui/FightHelp';
import { verLeccion } from '../../src/ui/leyenda';
import { installPixelUi } from '../../src/ui/pixelui';
import { Capa, type Modo, type Vidas } from './Capa';
import { Decidir } from './Decidir';

installPixelUi('cristal');
setBeta(true);
verLeccion(NOTA_CAMARA);
audio.setLevels({ music: 0, sfx: 0.6, ambient: 0 });
addEventListener('pointerdown', () => audio.unlock());

const alguien = (cls: HeroeMano['cls'], respuesta: HeroeMano['respuesta']): HeroeMano => ({
  cls,
  lvl: 11,
  respuesta,
});
/** Cada pelea, con un grupo que para casi todo lo que avisa y, a menudo, con dos que pueden. */
const PELEAS: { id: string; nombre: string; pelea: Prueba; grupo: HeroeMano[] }[] = [
  {
    id: 'sierpe',
    nombre: 'La sierpe',
    pelea: { kind: 'jefe', boss: 'sierpe' },
    grupo: [
      alguien('guerrero', 'muro'),
      alguien('mago', 'escudo_arcano'),
      alguien('clerigo', 'purificar'),
      alguien('explorador', 'hierbas'),
    ],
  },
  {
    id: 'dragona',
    nombre: 'La dragona',
    pelea: { kind: 'jefe', boss: 'dragona' },
    grupo: [
      alguien('guerrero', 'desviar'),
      alguien('mago', 'escudo_arcano'),
      alguien('clerigo', 'egida'),
      alguien('explorador', 'rodar'),
    ],
  },
  {
    id: 'manada',
    nombre: 'Una manada',
    pelea: { kind: 'expedicion', heading: 'bosque', foe: 0, dist: 5, many: 4 },
    grupo: [
      alguien('guerrero', 'desviar'),
      alguien('mago', 'parpadeo'),
      alguien('clerigo', 'escudo_fe'),
      alguien('explorador', 'rodar'),
    ],
  },
];

const MODOS: { id: Modo; corto: string; titulo: string; como: string[] }[] = [
  {
    id: 'hoy',
    corto: 'Hoy',
    titulo: 'Como está hoy',
    como: ['Las cuatro tarjetas de abajo, con sus botones. Sirve para comparar.'],
  },
  {
    id: 'tocar',
    corto: '1 Tocar',
    titulo: '1. Tocar en la escena',
    como: [
      'El enemigo prepara un ataque: un anillo se cierra sobre él.',
      'El héroe que puede pararlo se enciende del mismo color. Tócalo a él, o toca el aviso.',
      'Una burbuja dorada sobre un héroe es su especial, listo para lanzarse. Tócalo.',
    ],
  },
  {
    id: 'pulgares',
    corto: '2 Pulgares',
    titulo: '2. Dos botones, sin mirarlos',
    como: [
      'Pulgar derecho: reaccionar. Se enciende cuando el anillo del enemigo se puede parar.',
      'Pulgar izquierdo: lanzar el siguiente especial listo.',
      'El juego elige al héroe. Tú miras la pelea y decides el momento.',
    ],
  },
  {
    id: 'momentos',
    corto: '3 Momentos',
    titulo: '3. Momentos clave',
    como: [
      'Los héroes pelean solos, con sus especiales. Tú miras.',
      'Ante un golpe gordo, todo se frena: toca a quien quieras que lo pare.',
      'Si dejas pasar el anillo, se lo comen.',
    ],
  },
];

function App() {
  const [modo, setModo] = useState<Modo | 'decidir'>('tocar');
  const [cual, setCual] = useState(0);
  const [vez, setVez] = useState(0);
  const [empezada, setEmpezada] = useState(false);
  const [vidas, setVidas] = useState<Vidas>('escena');
  const { fight, game } = useMemo(() => {
    const heroes = grupoMano(PELEAS[cual]!.grupo);
    const g = newGame('campo');
    g.heroes = heroes;
    return { fight: peleaPrueba(PELEAS[cual]!.pelea, heroes, null, `ojos-${vez}`), game: g };
  }, [cual, vez, modo]);
  const ir = (m: Modo | 'decidir') => {
    setModo(m);
    setEmpezada(false);
  };
  const otra = () => {
    setVez((v) => v + 1);
    setEmpezada(false);
  };
  const m = MODOS.find((x) => x.id === modo);
  return (
    <div class="mq">
      <nav class="mq-tabs" aria-label="Versiones">
        {MODOS.map((x) => (
          <button key={x.id} aria-pressed={modo === x.id} onClick={() => ir(x.id)}>
            {x.corto}
          </button>
        ))}
        <button class="mq-decide" aria-pressed={modo === 'decidir'} onClick={() => ir('decidir')}>
          Decidir
        </button>
      </nav>
      {!m ? (
        <Decidir />
      ) : (
        <main class={`mq-pelea es-${m.id} vidas-${vidas}`}>
          {empezada ? (
            <Fragmento key={`${m.id}-${cual}-${vez}`}>
              <BossFight fight={fight} game={game} onClose={otra} onResult={() => {}} />
              {m.id !== 'hoy' && <Capa modo={m.id} vidas={vidas} fight={fight} game={game} />}
            </Fragmento>
          ) : (
            <div class="mq-antes">
              <h1>{m.titulo}</h1>
              <ul>
                {m.como.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              <fieldset>
                <legend>Contra quién</legend>
                {PELEAS.map((p, i) => (
                  <button key={p.id} aria-pressed={cual === i} onClick={() => setCual(i)}>
                    {p.nombre}
                  </button>
                ))}
              </fieldset>
              {m.id !== 'hoy' && (
                <fieldset>
                  <legend>Las vidas del grupo</legend>
                  <button aria-pressed={vidas === 'escena'} onClick={() => setVidas('escena')}>
                    Bajo cada héroe
                  </button>
                  <button aria-pressed={vidas === 'tira'} onClick={() => setVidas('tira')}>
                    En una tira abajo
                  </button>
                </fieldset>
              )}
              <button class="mq-ya" id="empezar" onClick={() => setEmpezada(true)}>
                Empezar
              </button>
            </div>
          )}
        </main>
      )}
    </div>
  );
}
function Fragmento({ children }: { children: preact.ComponentChildren }) {
  return <>{children}</>;
}

render(<App />, document.getElementById('app')!);
