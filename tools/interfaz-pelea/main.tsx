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
import { ATK_ICON, FAMILY_HEX, RESP_ICON } from '../../src/art/intenciones';
import { audio } from '../../src/audio/audio';
import { grupoMano, peleaPrueba, type HeroeMano, type Prueba } from '../../src/core/campo';
import { newGame } from '../../src/core/game';
import { setBeta } from '../../src/core/motor/beta';
import { BossFight } from '../../src/ui/BossFight';
import { NOTA_CAMARA } from '../../src/ui/FightHelp';
import { verLeccion } from '../../src/ui/leyenda';
import { installPixelUi } from '../../src/ui/pixelui';
import { Capa, type Modo, type Vidas } from './Capa';
import { Boton, colorDe, ESTILOS, type Estilo } from './Boton';
import { Decidir } from './Decidir';
import { fighterLook } from '../../src/ui/view';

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
/** A nivel 15, con sus dos especiales. */
const dos = (
  cls: HeroeMano['cls'],
  respuesta: HeroeMano['respuesta'],
  ataque: HeroeMano['ataque'],
  ataque2: HeroeMano['ataque2'],
): HeroeMano => ({ cls, lvl: 15, respuesta, ataque, ataque2 });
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
    nombre: 'La dragona (nivel 15)',
    pelea: { kind: 'jefe', boss: 'dragona' },
    grupo: [
      dos('guerrero', 'interponerse', 'escudazo', 'tajo'),
      dos('mago', 'escudo_arcano', 'bola', 'rayo'),
      dos('clerigo', 'escudo_fe', 'curar', 'castigo'),
      dos('explorador', 'cuerpo_tierra', 'disparo_apuntado', 'lluvia'),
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
    corto: 'Tocar',
    titulo: 'Tocar en la escena',
    como: [
      'El enemigo prepara un ataque: un anillo se cierra sobre él.',
      'El héroe que puede pararlo se enciende del mismo color. Tócalo a él, o toca el aviso.',
      'Cada héroe tiene su botón. En gris, el arco dice cuánto le falta a su especial; encendido, está listo.',
      'Una marca pequeña del color del ataque: ese héroe podría pararlo, pero su reacción aún recarga.',
      'Deja el dedo sobre un héroe para ver lo que lleva. Arrástralo hasta un enemigo para que vaya a por él.',
    ],
  },
  {
    id: 'momentos',
    corto: 'Momentos',
    titulo: 'Momentos clave: la idea del tutorial',
    como: [
      'Los héroes pelean solos, con sus especiales. Tú miras.',
      'Ante un golpe gordo, todo se frena: toca a quien quieras que lo pare.',
      'Si dejas pasar el anillo, se lo comen.',
    ],
  },
];

/** Los cuatro momentos de un botón, para verlos juntos. */
const MUESTRA = [
  { estado: 'is-gris', icon: ATK_ICON.escudazo, color: colorDe('escudazo'), carga: 0.6 },
  {
    estado: 'is-listo',
    icon: ATK_ICON.escarcha,
    color: colorDe('escarcha'),
    carga: 1,
    dos: true,
  },
  { estado: 'is-para', icon: RESP_ICON.escudo_fe, color: FAMILY_HEX.azul, carga: 1 },
  {
    estado: 'is-listo',
    icon: ATK_ICON.flecha_fuego,
    color: colorDe('flecha_fuego'),
    carga: 1,
    tarde: { icon: RESP_ICON.cuerpo_tierra, color: FAMILY_HEX.azul, carga: 0.4 },
  },
] as const;

function App() {
  const [modo, setModo] = useState<Modo | 'decidir'>('tocar');
  const [cual, setCual] = useState(0);
  const [vez, setVez] = useState(0);
  const [empezada, setEmpezada] = useState(false);
  const [directo, setDirecto] = useState(false);
  const [fila, setFila] = useState(true);
  const [estilo, setEstilo] = useState<Estilo>('color');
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
              {m.id !== 'hoy' && (
                <Capa
                  modo={m.id}
                  vidas={vidas}
                  directo={directo}
                  fila={fila}
                  estilo={estilo}
                  fight={fight}
                  game={game}
                />
              )}
            </Fragmento>
          ) : (
            <div class="mq-antes">
              <h1>{m.titulo}</h1>
              <ul>
                {m.como.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
              {m.id === 'tocar' && fila && (
                <fieldset class="mq-estilos">
                  <legend>Cómo son los botones</legend>
                  <p>Recargando, listo, para un ataque y sin la reacción lista.</p>
                  {ESTILOS.map((e) => (
                    <button
                      key={e.id}
                      aria-pressed={estilo === e.id}
                      onClick={() => setEstilo(e.id)}
                    >
                      <span class="mq-muestra">
                        {MUESTRA.map((x, i) => (
                          <Boton
                            key={i}
                            {...x}
                            estilo={e.id}
                            look={fighterLook(game, fight.heroes[i]!)}
                          />
                        ))}
                      </span>
                      <span>
                        <b>{e.nombre}</b>
                        <small>{e.que}</small>
                      </span>
                    </button>
                  ))}
                </fieldset>
              )}
              <fieldset>
                <legend>Contra quién</legend>
                {PELEAS.map((p, i) => (
                  <button key={p.id} aria-pressed={cual === i} onClick={() => setCual(i)}>
                    {p.nombre}
                  </button>
                ))}
              </fieldset>
              {m.id === 'tocar' && (
                <fieldset>
                  <legend>Cómo se juega</legend>
                  <button aria-pressed={!directo} onClick={() => setDirecto(false)}>
                    Sin conexión: frena en los golpes del jefe
                  </button>
                  <button aria-pressed={directo} onClick={() => setDirecto(true)}>
                    En línea: sin freno
                  </button>
                </fieldset>
              )}
              {m.id === 'tocar' && (
                <fieldset>
                  <legend>Los botones</legend>
                  <button aria-pressed={fila} onClick={() => setFila(true)}>
                    En fila, siempre a la vista
                  </button>
                  <button aria-pressed={!fila} onClick={() => setFila(false)}>
                    Sobre cada héroe, solo cuando toca
                  </button>
                </fieldset>
              )}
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
