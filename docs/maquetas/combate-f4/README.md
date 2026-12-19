# Maquetas · F4: formación, pausa, cámara, qué se juega y tácticas

Para que el usuario las apruebe **antes de programar**. Solo maquetas: no cambian reglas ni código
del juego. Encargo: F4 de [`../../encargos/combate.md`](../../encargos/combate.md) (T4.3, T4.4 y
T4.5), con CB3, CB8 y CB9 de [`../../propuesta-combate.md`](../../propuesta-combate.md) y las
respuestas del 13 de diciembre a las maquetas de distribución (R1–R7, rama
`claude/combate-distribucion-maquetas`): ritmo de quien sale, pega y vuelve; 4 por línea; cámara
que encuadra a todos con zoom a mano; guerrero y pícaro delante de serie; pausa al empezar con
«Listo» y 30 s, solo en peleas en directo.

- Encima del **juego de verdad** (`main`, c424617, con Beta y el campo de pruebas): `captura.mjs`
  lleva cada pantalla a su sitio e inyecta `lamina.css` y `lamina.js`, que pintan lo nuevo con las
  clases y colores de los componentes que ya hay.
- Las escenas de pelea con el grupo en **dos líneas** aún no existen en el juego: salen de las
  maquetas de distribución (`escenas/*.png` y `escenas/pos.json`), puestas en el lienzo del visor.
- PNG a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`), a ×2. Los círculos blancos numerados son marcas
  de la maqueta, no van en el juego.

## Láminas

| Imagen                 | Qué enseña                                                                     |
| ---------------------- | ------------------------------------------------------------------------------ |
| `a-formacion-*.png`    | **T4.4** · Elegir la formación en la hoja de la expedición, arrastrando.       |
| `b-pausa-*.png`        | La pausa al empezar una pelea en directo: colocar en la escena y «¡Listo!».    |
| `c1-camara-auto-*.png` | Cámara automática: encuadra a todos; cómo se hace zoom.                        |
| `c2-camara-mano-*.png` | Cámara a mano (con zoom) y el botón «Cámara automática» para volver.           |
| `d1-aviso-*.png`       | **T4.3** · Una pelea importante de la expedición avisa: «Jugar» o «Que se…».   |
| `d2-ajuste-*.png`      | **T4.3** · El ajuste «Avisar de todas las peleas de las expediciones».         |
| `e1-habilidades-*.png` | **T4.5** · Qué ataque y qué respuesta lleva el héroe, del abanico de su clase. |
| `e2-tacticas-*.png`    | **T4.5** · Sus tácticas: reglas de una lista (condición → acción).             |

### (a) La formación en la hoja del grupo

1. Bloque «Formación» debajo de los elegidos, antes de «Que salgan».
2. Columna «Delante»: cuerpo a cuerpo y cargas. Del lado de los enemigos (a la derecha, como en la
   escena).
3. Columna «Detrás»: solo áreas y tiros.
4. El cobarde, con candado: siempre detrás. Un cuerpo a cuerpo detrás lleva «↻ sale, pega y
   vuelve · −26 %» (cifra de R1).
5. Arrastrando a Rufo detrás: hueco «Suelta aquí» y un aviso con lo que cambia (−43 % de golpes
   para el pícaro, y le alcanzan las cargas mientras está fuera).
6. «Como de serie» vuelve a guerrero y pícaro delante, el resto detrás. «Hasta 4 por fila».

### (b) La pausa del principio

1. Cartel «Coloca a los tuyos»: arrastra a cada héroe a su fila; empieza al pulsar «Listo» o, si
   no, cuando acabe la cuenta, tal como estén.
2. La cuenta (30 s; en la lámina quedan 24) con número y barra, en la fila de mandos (los
   ×1/×2/Auto/Saltar vuelven al empezar).
3. «¡Listo!».
4. y 5. Las dos líneas en el suelo, con sus huecos (4 por línea) y su nombre.
5. Bruno arrastrado de detrás a delante: el hueco se ilumina y un aviso dice qué cambia.
6. En las cartas, mientras dura la pausa, la etiqueta dice la fila; la que cambia, en verde.
7. «En pausa», el mismo cartel que en las repeticiones.

Las peleas que se resuelven solas no paran.

### (c) La cámara

- **c1** · 1: la cámara encuadra a todos (de serie). 2: una pista para descubrir el zoom
  («Rueda del ratón» / «Dos dedos»; cuándo sale, L9). 3: con la cámara automática, no hay botón.
- **c2** · 1: «×8 · a mano» (×5 en el móvil). 2: «Cámara automática» vuelve a encuadrar a todos.
  3: con zoom, quien queda fuera no se ve: para eso está el botón.

### (d) Qué se juega (T4.3)

- **d1** · Emboscada de seis lobos en el bosque. 1: chip «Pelea importante». 2: «Jugar» (en
  directo; empieza en la pausa de la lámina b). 3: «Que se las apañen» (solos, con sus tácticas;
  luego en el diario). 4: si no contestas, esperan como los guardianes (2 horas de juego) y pelean
  solos.
- **d2** · Ajustes › Lectura. 1: «Avisar de todas las peleas de las expediciones» (sin marcar:
  solo las importantes). 2: al lado de «Peleas en Auto», que va de lo mismo.

### (e) En la pelea: lo que lleva y sus tácticas (T4.5)

Pestaña nueva **«En la pelea»** en la ficha del héroe (Casilda, clériga).

- **e1** · 1: la pestaña. 2: su ataque, el botón de arriba (puesto: Curar). 3: los del abanico
  aún cerrados («Se abre con el nivel»). 4: su respuesta, el botón de abajo (Purificar). 5:
  resumen de las tácticas y «Cambiarlas».
- **e2** · 1: la pestaña. 2: regla cambiada por el jugador (chip «cambiada»). 3: el desplegable
  de condiciones (las cuatro que ya entiende el motor: en cuanto esté listo, aliado por debajo de
  X %, un enemigo avisa de algo que para su botón, alguien lleva un rato en el suelo). 4: la
  acción: su ataque o su respuesta. 5: «Añadir regla». 6: «Volver a las de serie». Se leen de
  arriba abajo y se reordenan arrastrando; tocar al héroe en la pelea siempre manda.

## Lo que ya estaba decidido (y la maqueta solo pinta)

- Dos filas, 4 por línea; delante cuerpo a cuerpo y cargas, detrás áreas y tiros (CB8, R5).
- Un cuerpo a cuerpo detrás sale, pega y vuelve: guerrero −26 %, pícaro −43 % de golpes (R1).
- De serie: guerrero y pícaro delante; maga, explorador y clérigo detrás; el cobarde, siempre
  detrás (R7 y el encargo).
- Pausa al empezar solo en peleas en directo, con «Listo» y 30 s (R7).
- Cámara que encuadra a todos, zoom a mano y botón para volver (R5).
- Peleas importantes de la expedición con «Jugar» / «Que se las apañen» y un ajuste para todas
  (CB3, T4.3).
- Abanico por clase y tácticas en reglas de una lista con unas de serie (CB9, T4.5); las reglas de
  serie de la lámina son las de `core/clases.ts`.

## Dudas para el usuario

Cada una con opciones; la recomendada, en **negrita**.

- **L0 · Aprobar el conjunto.** **(a) Aprobar y programar F4 con estas pantallas**; (b) aprobar
  con cambios lámina a lámina; (c) rehacer alguna lámina antes.
- **L1 · De quién es la formación.** **(a) De cada héroe: se recuerda entre salidas y la hoja la
  enseña para retocar**; (b) de cada salida: vuelve a la de serie cada vez; (c) del grupo guardado.
- **L2 · ¿La hoja de encargos también la enseña?** **(a) Sí, el mismo bloque** (el motor también
  pelea los encargos); (b) no, usa la guardada sin enseñarla; (c) solo un resumen («2 delante · 2
  detrás») que abre el bloque.
- **L3 · Cómo se dibuja en la hoja.** **(a) Dos columnas Detrás | Delante, enemigos a la derecha,
  como la escena**; (b) dos filas apiladas, delante arriba; (c) una escena pequeña con los muñecos.
- **L4 · Qué más se puede hacer en la pausa.** **(a) Solo colocar** (lo decidido); (b) también
  cambiar qué ataque y respuesta lleva cada uno; (c) también marcar a quién atacar primero.
- **L5 · Dónde van «Listo» y la cuenta.** **(a) En la fila de mandos, en lugar de ×1/×2/Auto/
  Saltar mientras dura, con número y barra**; (b) botón grande en medio de la escena; (c) dentro
  del cartel de arriba.
- **L6 · La etiqueta de las cartas durante la pausa.** **(a) Dice la fila en vez del turno, solo
  mientras dura la pausa**; (b) siempre la fila, y el turno a otro sitio; (c) nada en las cartas,
  solo en la escena.
- **L7 · El botón «Cámara automática».** **(a) Solo aparece si has movido la cámara**; (b)
  siempre a la vista; (c) sin botón: doble toque o doble clic en el suelo.
- **L8 · Mover la cámara con zoom.** **(a) Arrastrando el suelo** (arrastrar desde un héroe lo
  cambia de fila en la pausa); (b) no se mueve: el zoom va al centro de la pelea; (c) sigue sola al
  héroe que tocas.
- **L9 · Cómo se descubre el zoom.** **(a) Una pista en la primera pelea y sin botones (rueda,
  pellizco, panel táctil)**; (b) botones + y − siempre, junto a «Cámara automática»; (c) la pista
  siempre a la vista.
- **L10 · Cuánto espera una pelea importante sin respuesta.** **(a) Como los guardianes: unas
  horas de juego y luego pelean solos**; (b) la expedición se para hasta que contestes; (c) un
  rato corto de tiempo real.
- **L11 · Las mismas palabras en todos los avisos.** Hoy el guardián dice «Pelear en directo /
  Que peleen solos» y la espera del jefe «Ver la pelea / Que se las apañen». **(a) Todos «Jugar /
  Que se las apañen» (y la tercera de cada caso, como rodear, se queda)**; (b) solo los nuevos;
  (c) dejarlos como hoy.
- **L12 · Qué pelea es «importante».** **(a) Marcada en los datos: guardianes y élites por su
  tipo; emboscadas, las de muchos enemigos (el suceso lo dice)**, previsible y sin código por
  enemigo; (b) por dificultad medida contra el grupo (la herramienta de medir); (c) solo
  guardianes y élites.
- **L13 · Dónde va el ajuste.** **(a) Ajustes › Lectura, junto a «Peleas en Auto»**; (b) en la
  hoja de cada expedición; (c) en los dos.
- **L14 · Dónde van el kit y las tácticas.** **(a) Pestaña nueva «En la pelea» en la ficha**; (b)
  dentro de «Ficha», debajo de lo que lleva hoy; (c) en la hoja del grupo, todos a la vez.
- **L15 · El abanico: cuántas y cuándo se abren.** **(a) 3 ataques y 3 respuestas por clase, que
  se abren con el nivel (cifras con el agente de combate)**; (b) 2 de cada; (c) se abren con otra
  cosa (gremio, libros) en vez del nivel.
- **L16 · Cómo se leen las reglas.** **(a) De arriba abajo, la primera que se cumpla; se
  reordenan arrastrando**; (b) cada botón con su regla fija («ataque cuando…», «respuesta
  cuando…»); (c) prioridad con número.
- **L17 · Cuántas reglas y qué condiciones.** **(a) Hasta 4 reglas con las 4 condiciones de hoy y
  su umbral** (CB9: «tres o cuatro»); (b) hasta 6, y añadir pronto «si es el jefe», «si está
  delante», «guárdala para las cargas»; (c) sin límite.

## Cómo se rehacen

Desde la raíz del repositorio:

```sh
npm ci && npm run build
npx vite preview --port 4173 &
node docs/maquetas/combate-f4/captura.mjs 4173            # todas, escritorio y móvil
node docs/maquetas/combate-f4/captura.mjs 4173 b-pausa mov  # una, un tamaño
```

`comun.mjs` abre la partida (Beta, grupo a nivel 5, expediciones abiertas); `captura.mjs` lleva
cada lámina a su pantalla; `lamina.js` y `lamina.css` pintan lo nuevo.

## Respuestas del usuario (14 de diciembre)

Todas en la (a), salvo L1 (b). Notas:

- **L0:** en la hoja (antes de la pelea), un botón para elegir entre la formación **de serie** (por
  la clase de cada héroe) y una **personalizada**. Guardar formaciones queda para más adelante.
- **L1 (b):** la formación es de cada salida: vuelve a la de serie cada vez.
- **L3:** los enemigos también van en dos columnas. El usuario quiere ver en el juego cómo quedan
  las columnas para retocar las posiciones (con Beta, en el campo de pruebas, tras el #360).
- **L4:** en la pausa, además de colocar a cada uno, se le marca a qué enemigo ataca primero, como
  en la pelea; se explica en una pantalla de ayuda. Las habilidades empiezan la pelea cargadas.
  Abierto: ¿se puede dejar una habilidad «en cola» mientras recarga, para que salga en cuanto esté
  lista, y también la primera, ya en la pausa?
- **L9:** un cartel que lo explique la primera vez, y un **tutorial de combate** que se pueda abrir
  cuando se quiera: diapositivas con capturas, marcas y texto.
- **L10:** idea para más adelante: en Android, una notificación cuando se calcule que llega el
  encuentro con el jefe.
- **L11:** los botones dicen **«Jugar» / «Auto-resolver»**.
- **L12:** abierto: dónde cuenta «importante». Propuesta: solo en las expediciones, porque los
  encargos se resuelven siempre solos y los jefes y los asaltos avisan siempre.
- **L14:** la pestaña se llama **«Tácticas»**, con una explicación: son como «macros» del héroe
  (si pasa esto, haz esto).
- **L15:** idea para más adelante: una sala donde aprender ataques y respuestas nuevos.
- **L17:** proponer condiciones nuevas al programar T4.5.
