# Capturas de T4.4 · La interfaz de las dos filas

Lo aprobado en las maquetas de F4 (`docs/maquetas/combate-f4/`, láminas a, b, c1 y c2, con las
respuestas del usuario del 14 de diciembre), ya en el juego, con Beta. Sin Beta no cambia nada.

| Captura                    | Qué enseña                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `a1-formacion-expedicion`  | La hoja de la expedición: Rufo, arrastrado a Detrás (a medias: «Suelta aquí» y el aviso).    |
| `a2-formacion-soltado`     | Ya soltado: «Personalizada», Rufo detrás con su −% y el aviso de lo que cambia.             |
| `a3-formacion-encargo`     | La hoja de un encargo: el mismo bloque (Bruno, tocado, pasa delante).                       |
| `b1-pausa-nota`            | La pausa del principio, la primera vez: la nota de Fausto (la cuenta espera).               |
| `b2-pausa-arrastre`        | La pausa: el cartel, las dos líneas con sus huecos y su nombre, Quiteria arrastrada delante. |
| `b3-pausa-colocada`        | Soltada: su carta dice «→ Delante» en verde; las demás, su fila.                            |
| `c1-pista-camara`          | Tras «¡Listo!», la primera pelea: la pista de la cámara (rueda del ratón o dos dedos).      |
| `c2-camara-mano`           | Con zoom a mano: «×N · a mano» y «Cámara automática».                                       |

`-esc`, 1280 × 760; `-mov`, 420 × 860.

## Qué hace

- **La formación en la hoja** (expediciones y encargos): dos columnas, Detrás | Delante, con los
  enemigos a la derecha. Se arrastra cada tarjeta (o se toca: pasa a la otra fila), hasta 4 por
  fila; el cobarde, con candado, siempre detrás. «De serie» / «Personalizada» alterna entre la de
  la clase y la puesta a mano. Es de cada salida (L1 b): se guarda en la misión o la expedición
  (`filas`), no en el héroe, y la siguiente vuelve a la de serie.
- **La pausa al empezar** una pelea en directo (jefes y las peleas jugables del campo de pruebas):
  tras la entrada, la pelea se para con «Coloca a los tuyos». En el suelo, los huecos de las dos
  líneas y su nombre; arrastrar a un héroe lo cambia de fila (con el aviso de lo que cambia); tocar
  a un héroe y luego a un enemigo marca a por quién va primero (L4). La cuenta de 30 s (número y
  barra) y «¡Listo!» ocupan el sitio de los mandos; las cartas dicen la fila (la que cambia, en
  verde). La formación de la pausa va con las órdenes al núcleo, que resuelve la pelea igual.
- **La cámara**: de serie encuadra a todos; rueda del ratón o dos dedos para el zoom (sin mover la
  página); con zoom, se arrastra el suelo; «×N · a mano» y «Cámara automática» solo si se ha movido.
- **Las notas de la primera vez** (Fausto): la de la pausa y la formación, y la pista de la cámara
  en la primera pelea. Se guardan con las de las intenciones (Ajustes › «Repetir tutoriales» ›
  «Combate» las vuelve a sacar).

## Cómo se rehacen

Con `npm run build` y `npx vite preview --port <puerto>` en marcha (Playwright, el instalado a mano):

```sh
NODE_PATH=/opt/node-tools/node_modules node docs/maquetas/combate-t44-interfaz/captura.mjs <puerto> esc,mov
NODE_PATH=/opt/node-tools/node_modules node docs/maquetas/combate-t44-interfaz/captura.mjs <puerto> mov b2-pausa-arrastre
```

Las peleas van en tiempo real: con la máquina cargada se ven otros momentos.
