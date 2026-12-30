# Tráileres

Los guiones con los que se hicieron el **vídeo de lanzamiento** (60 s) y el **tráiler de juego** (107 s): graban el juego
fotograma a fotograma, montan, componen la música y exportan. Sirven para rehacerlos y, sobre todo, para los siguientes.
Lo que se va a hacer se decide en la página [«Plan de tráilers»](https://claude.ai/artifact/QoEdUxW38d2LqUmUQeRwfA).

Aquí **no** están las partidas ni lo grabado (unos 30 GB): va todo a una carpeta de trabajo fuera del repo.

## Reglas de dirección (lo que dijo el usuario al ver los dos primeros)

- **Cámara de frente.** La gente es 2D y, con la cámara ladeada, se nota. En el de lanzamiento caben licencias, sin abusar.
- **Cada idea acaba antes de que empiece la siguiente.** Nada de cortes que se pisan.
- **Se escribe para quien no conoce el juego.** Un jefe se presenta como si fuera la primera vez, no como si «volviera».
- **Frases de persona**, cortas; sin explicarlo todo ni sonar a anuncio.
- Siempre con la **Beta** puesta (ya lo hace `navegador.mjs`).

## Preparar

- Node con `npm ci`, `ffmpeg`, y Playwright con su Chromium (`CHROMIUM=<ruta>` si no está en `/opt/pw-browsers/chromium`).
- Python en un entorno aparte, con `pip install -r tools/trailer/requisitos.txt`.
- La orquesta: `apt-get install -y --no-install-recommends fluidsynth fluid-soundfont-gm musescore-general-soundfont`.
- Variables, para todo lo de abajo:

| Variable   | Qué es                                                                                       |
| ---------- | -------------------------------------------------------------------------------------------- |
| `OBRA`     | la carpeta de trabajo, fuera del repo                                                        |
| `PARTIDAS` | una carpeta con `dia-303.json` y `dia-585.json`, dos partidas avanzadas exportadas del juego |
| `PYTHON`   | el Python del entorno (solo para los `.sh`)                                                  |

Las tomas buscan a gente y salas concretas de esas dos partidas; con otras hay que retocar los nombres (`h1`, `h144`…) en
`grabar/tomas.js`. Son del usuario: no se suben.

## Paso a paso

Desde la raíz del repo, con `T=tools/trailer`.

**1. Grabar** (`grabar/`)

```bash
node $T/grabar/copia-rodaje.mjs                                      # el juego sin barras ni cifras → OBRA/dist
node $T/grabar/empaqueta.mjs $T/grabar/partida-nueva.ts              # la partida del primer día
node $T/grabar/filma.mjs gameplay crece sprint salon alba            # la taberna, a 1080p60
node $T/grabar/filma.mjs lanzamiento ruinaFuera ruinaDentro crece salon sprint alba silencio horda1 horda3 linea puerta carga rayos escudo melee melee2 bola remate ultima gato
node $T/grabar/peleas/peleas.mjs                                     # las peleas, por capas
node $T/grabar/interfaz/rueda.mjs <escena…> --borrador               # la interfaz: primero el borrador…
node $T/grabar/interfaz/rueda.mjs <escena…>                          # …y luego la buena, solo lo que se usa
node $T/grabar/sonidos.mjs                                           # los sonidos del juego
node $T/grabar/rotulos/rotulos.mjs                                   # rótulos y nombre
node $T/grabar/empaqueta.mjs $T/grabar/rotulos/escudo.ts
node $T/grabar/rotulos/notas.mjs                                     # las notas de Fausto
```

Las escenas de la interfaz necesitan el juego servido: `npm run build && npx vite preview --port 4173`. La de la visita
(`visita`) usa además el puente en local:

```bash
VITE_PUENTE=ws://localhost:8787 npx vite --port 4174 --strictPort
npx wrangler dev --port 8787 --var ORIGENES:http://localhost:4174     # en una copia de puente/, con wrangler instalado
```

Para probar antes de grabar: `filma.mjs … --previa`, `fotos.mjs <toma@fotograma>`, `rueda.mjs <escena> --fotos 0,60` y
`empaqueta.mjs $T/grabar/peleas/explora.ts dragona` (una pelea entera, en fotos).

**2. Montar** (`montar/`). `*_planos.py` es la lista de planos: **ahí se cambia el montaje**, una línea por plano.

```bash
$PYTHON $T/montar/lanzamiento.py 0 0 - --fotos 0,120,300             # fotogramas sueltos → OBRA/look
$T/montar/tramos.sh lanzamiento 0-200 200-400 400-600                # definitivo, por tramos (y así hasta 3600)
$T/montar/tramos.sh gameplay 0-120 120-240                           # los de este, de 120 en 120 (hasta 6420)
```

Si se repiten los tramos 4200-4320 o 4560-4680 del de juego, después van `suaviza.py 4230-4260` y `4560-4590` (parpadeaban
demasiado).

**3. Sonido** (`sonido/`). Por orden, y con `OMP_NUM_THREADS=1`: `<película>_musica.py`, `_efectos.py` y `_mezcla.py`.

**4. Exportar** (`exportar/`). `exporta.sh <película>` une los tramos y saca el máster y una copia ligera. `empalma.py` cambia
un trozo sin volver a exportarlo todo.

**5. Revisar** (`revisar/`). Antes de dar un vídeo por bueno: `destellos.py` y `rojos.py` (fotosensibilidad; es un control
propio, no un certificado), `repaso.py` (hoja de fotogramas) y `clics.py` (chasquidos en la mezcla). Para las escenas de la
interfaz: `desfase.py`, `parpadeo.py` y `repara.py`.

## Conviene saber

- **`tomas.js` va de frente.** Las cámaras ladeadas del lanzamiento entregado solo salen con la película `lanzamiento`.
  `antorchas`, `puerta`, `melee2`, `bola` y `ultima` aún no tienen versión de frente. `tomas-plan.js` son las tomas nuevas de
  la página del plan, de momento fotos fijas.
- **Otra película** es otro nombre: `filma.mjs combate …` guarda en `OBRA/cap/combate`, con las cámaras de frente.
- **Filmar dos veces no da lo mismo al píxel**: cámara y ritmo sí; la gente de fondo puede estar en otro sitio. Una toma se
  filma entera, sin pegar trozos de dos veces.
- **`parches.mjs` retoca el juego buscando trozos exactos de su código.** Si el juego cambia y uno no encaja, falla y dice cuál.
- **Los dos vídeos se grabaron con el juego del commit `ea2e1fd`.** Para rehacerlos como eran: un `git worktree` en ese commit,
  con esta carpeta copiada dentro. Aun así cinco tomas del lanzamiento (`crece`, `salon`, `sprint`, `melee`, `melee2`)
  temblaban más deprisa que ahora.
- **El sonido lo hizo un agente, que no puede oírlo**: está medido, no escuchado. Hay que oírlo antes de publicar.
- Si cambia una lista de planos, hay que rehacer también los efectos y la mezcla: colocan cada golpe según esa lista.
- Los textos de las notas (`grabar/rotulos/lineas.mjs`) y los rótulos no son del juego: se aprueban en la página del plan.
