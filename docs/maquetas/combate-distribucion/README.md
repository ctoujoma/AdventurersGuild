# Maquetas · la pelea, repartida (dos líneas, un hueco y el ir y volver)

Para que el usuario las vea **antes de programar** las dos líneas de los héroes (CB8, T4.4 en F4).
Solo maquetas y una propuesta: no cambian reglas ni código del juego. Motivo: hoy la pelea «hace
muchas cosas a la vez»; la idea es separar a cada bando en dos líneas y dejar un hueco en medio.
Encargo: el orquestador del combate ([`../../combate-estado.md`](../../combate-estado.md), 13 dic).

- `index.html`: todas las láminas en una página autocontenida. Una sola: `index.html?l=b-reina&s=mov`.
- PNG a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`), sacados con Playwright de esa página.
- Debajo, la pantalla de pelea del jefe **de la rama del #357** (`claude/combate-t34-visor`, commit
  `cb2c391`, con Beta): su DOM y su CSS (barra, controles, tarjetas de T3.3). Las capturas de «hoy»
  son de esa rama tal cual. La escena de la propuesta es un **fotograma del visor de verdad**
  (paisaje, luz y tiempo del sitio de cada pelea) con los dibujos de siempre (`fightSprites`,
  `heroSprites`, los calcos de los enemigos), puestos por `escena.ts` donde dice la propuesta.
  Sin dibujos nuevos. Iconos y anillos, los provisionales de T3.3; la telegrafía del suelo, la de
  verdad (`drawTele`).
- El grupo: Telmo (guerrero), Quiteria (maga), Casilda (clériga) y Bruno (explorador), como pidió
  el usuario (guerrero delante; maga, explorador y clérigo detrás). En la tira (f), Ramiro es un
  segundo guerrero puesto en la 2.ª línea.

## Láminas

| Imagen                     | Qué enseña                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `hoy-jefe-*.png`           | **Hoy**: la bestia de Hondogrís sola (captura del juego, #357).                             |
| `hoy-reina-*.png`          | **Hoy**: la Reina y tres esqueletos (captura). El «muchas cosas a la vez».                  |
| `hoy-manada-*.png`         | **Hoy**: una manada de tres lobos como la pinta «Ver la pelea» (en corrillo, ×4 / ×3).      |
| `hoy-dragona-*.png`        | **Hoy**: el peor caso, la dragona (en el móvil se sale por la derecha).                     |
| `a-jefe-*.png`             | **(a)** Propuesta: un jefe solo.                                                            |
| `b-reina-*.png`            | **(b)** Propuesta: la Reina detrás de sus tres esqueletos (peor caso de jefe con esbirros). |
| `c-manada-*.png`           | **(c)** Propuesta: una manada de tres.                                                      |
| `d-dragona-*.png`          | **(d)** Propuesta, peor caso: la dragona.                                                   |
| `e-manada6-*.png`          | **(e)** Propuesta, peor caso: una manada de seis (tres y tres).                             |
| `f-mov-heroes-*.png`       | **(f)** Ir y volver: un guerrero delante y otro detrás, con la línea del tiempo.            |
| `g-mov-enemigos-*.png`     | **(g)** Ir y volver: un lobo delante y otro detrás; el explorador tira sin moverse.         |
| `h-mov-carga-*.png`        | **(h)** Una carga avisa, cruza el hueco, muerde y vuelve.                                   |
| `i-cabe-*.png`             | **(i)** Cuánto cabe a cada aumento (×5/×4/×3 escritorio; ×3/×2 móvil).                      |
| `j-marcas-*.png`           | **(j)** Las marcas de T3.3 (icono, zona, carga, diana) con el hueco.                        |

Los números blancos de cada lámina:

- **(a)–(e)** 1: la 1.ª línea de los héroes (Telmo). 2: la 2.ª (Quiteria, Casilda, Bruno), escalonada.
  3: la 1.ª línea enemiga. 4 (si la hay): la 2.ª línea enemiga (la Reina; los otros tres lobos).
  Luego, el hueco (tierra de nadie) y la cámara (el aumento que sale de la regla).
- **(f)** 1: salen los dos guerreros. 2: Telmo pega a los 0,4 s; Quiteria tira desde su sitio. 3:
  Ramiro pega a los 0,7 s, cuando Telmo ya vuelve. 4: la línea del tiempo (46 frente a 34 golpes por minuto).
- **(g)** 1: muerden uno de cada línea. 2: cruzan el hueco; Bruno tira sin moverse. 3: los golpes
  se escalonan solos. 4: la línea del tiempo.
- **(h)** 1: el aviso (icono y línea roja que cruza el hueco). 2: la carga cruza al doble de
  velocidad y muerde. 3: vuelve andando.
- **(i)** 1–3: el mismo caso a cada aumento; la raya, lo que hace falta (verde: cabe; roja: no).
- **(j)** 1: el icono sobre la Reina (en el cielo, no tapa). 2: el icono sobre el esqueleto que
  carga (con tres escalonados, roza la cabeza del de detrás). 3: la zona del Lamento sobre las
  dos líneas. 4: la línea de la carga cruza el hueco limpia. 5: la diana. 6: el hueco, libre para
  cifras y palabras.

## Lo que se ve

- **Hoy** todo pasa en un palmo: el grupo en fila pegada y los enemigos encima. Con la Reina y sus
  esqueletos, golpes, cifras y caídas caen en el mismo sitio (escritorio y, peor, móvil).
- **Con dos líneas y el hueco** se lee de un vistazo quién es de qué bando, quién está delante y
  quién se mueve: en el hueco solo hay alguien cuando va a pegar o carga. Las marcas de T3.3
  ganan: la línea de la carga cruza un suelo vacío.
- **En escritorio todo cabe a ×5** (el aumento de jefe), hasta la manada de seis. Los aumentos ×4 y
  ×3 solo harían falta pasado el tope de seis por bando.
- **En el móvil es justo**: a ×3 caben un jefe solo, la dragona y una manada de tres; la Reina con
  esbirros y la manada de seis piden ×2, y ahí los muñecos salen pequeños (duda 4). La barra con
  muchos esbirros, además, se come alto de la escena (seis lobos: tres filas de fichas).

## Propuesta con cifras

La regla cuenta en **pasos**; el visor los pasa a píxeles. Así la pelea no depende de la pantalla.

| Cifra                                   | Regla       | Escritorio (×5)            | Móvil (×3 / ×2)                  |
| --------------------------------------- | ----------- | -------------------------- | -------------------------------- |
| Un paso                                 | —           | 19 px de escena (95 de pantalla) | 11 px (33 / 22 de pantalla) |
| Hueco entre las dos 1.ªs líneas (cuerpos) | 2 pasos   | 38 px (190)                | 22 px (66 / 44)                  |
| De la 1.ª a la 2.ª línea de los héroes (centros) | 1,5 pasos | 28,5 px              | 16,5 px                          |
| Dentro de una línea de héroes (dx, dy)  | —           | (+10, −5), (−3, +4), (−16, −3) | lo mismo × 0,8 en dx         |
| Enemigos: dentro de la línea            | —           | cada uno, un 35 % de su ancho más allá; dy −4 / +4 / −1 | igual          |
| Enemigos: 2.ª línea                     | —           | 7 px tras el borde de la 1.ª, 3 px más al fondo | 4 px                     |
| Margen a cada lado del cuadro           | —           | 5 px                       | 5 px                             |

- **Posiciones** (px de escena, desde el centro del hueco; los héroes a la izquierda): Telmo a
  −25 (su borde a −19); la 2.ª línea de los héroes, centrada en −53,5; la 1.ª línea enemiga, con su
  borde a +19; la 2.ª, detrás. La cámara centra el conjunto (héroes, hueco y enemigos): con un
  enemigo grande el hueco queda algo a la izquierda del centro.
- **Aumento** (la regla aprobada en el #357): el mayor de ×5/×4/×3 (escritorio) o ×3/×2 (móvil)
  con el que caben todos con su hueco y el margen. Lo que hace falta y lo que sale:

  | Caso            | Ancho que hace falta (px de escena) | Escritorio (256 a ×5) | Móvil (140 a ×3, 210 a ×2) |
  | --------------- | ----------------------------------- | --------------------- | -------------------------- |
  | Bestia sola     | 159 / 128                           | ×5                    | ×3                         |
  | Manada de 3     | 169 / 138                           | ×5                    | ×3                         |
  | Dragona         | 170 / 139                           | ×5                    | ×3 (por 1 px)              |
  | Reina + 3       | 220 / 186                           | ×5                    | ×2                         |
  | Manada de 6     | 239 / 205                           | ×5                    | ×2                         |

- **Cuánto cabe:** 3 por línea y 2 líneas, **6 por bando en la escena**; el resto, solo en la
  barra, y entra cuando cae uno (la regla del #357: alejar antes que dejar a nadie fuera; si aun
  así no cabe, solo en la barra). En escritorio a ×5 caben dos líneas de tres medianos (lobos) o un
  jefe grande con tres esbirros; a ×4 o ×3 cabría más, pero los muñecos salen pequeños. En el
  móvil a ×3 cabe una línea enemiga (un grande o tres medianos); con dos líneas enemigas, ×2.
- **Ir y volver** (idea del usuario): quien pega cuerpo a cuerpo sale de su sitio, cruza, pega y
  vuelve. Los de lejos (maga, explorador, arquero, la Reina con sus conjuros) tiran desde su sitio.
  Corren a **5 pasos/s**: ida desde la 1.ª línea **0,4 s** (2 pasos), desde la 2.ª **0,7 s**
  (3,5 pasos); el golpe dura **0,35 s**; la vuelta, lo mismo que la ida. La carga va al doble a la
  ida y vuelve andando.
- **Ritmo** (regla propuesta, duda 1 (a)): entre golpe y golpe pasa
  `máx(ritmo, ida + golpe + vuelta)`; si el viaje cabe en su ritmo, sale antes y pega a su hora.

  | Quién (ritmo de hoy)     | Delante                 | Detrás                    |
  | ------------------------ | ----------------------- | ------------------------- |
  | Guerrero (1,3 s, 46/min) | 1,3 s · 46/min (igual)  | 1,75 s · 34/min (−26 %)   |
  | Pícaro (1,0 s, 60/min)   | 1,15 s · 52/min (−13 %) | 1,75 s · 34/min (−43 %)   |
  | Enemigo medio (1,3 s)    | 1,3 s · 46/min (igual)  | 1,75 s · 34/min (−26 %)   |
  | Lento (1,6 s, 38/min)    | 1,6 s (igual)           | 1,75 s · 34/min (−9 %)    |

  A ojo: un guerrero detrás pega **una cuarta parte menos**, y mientras está fuera de su línea está
  delante (le alcanzan cargas y cuerpo a cuerpo): más seguro en su sitio, menos daño. Los rápidos
  pierden más (el pícaro corre más que pega); los lentos, casi nada. Los de lejos no pierden nada.
  La regla y las cifras las decide el usuario; esto es para verlo.
- **A quién pega el cuerpo a cuerpo enemigo:** a la 1.ª línea (CB8), o a quien esté fuera de la
  suya; los tiros y las áreas, a cualquiera.
- **Los muertos** (duda 3 (a)): se quedan tendidos donde caen y nadie se recoloca dentro de su
  línea (así no salta nada); si una línea entera se queda vacía, la de detrás avanza andando a su
  sitio (en los dos bandos: el hueco sigue igual de ancho). Lo que invoca la Reina sale donde cayó
  el suyo (se levanta ese mismo, como ya hace el #357).

## Decisiones tomadas (dentro de lo pedido)

- Las cifras de la regla, en **pasos** (independientes de la pantalla); el visor los pasa a
  píxeles (19 en escritorio, 11 en el móvil).
- La cámara centra el conjunto, no el hueco.
- Dentro de una línea, escalonados (adelante, atrás y de lado), nunca en fila ni en montón; en el
  móvil algo más juntos (cada píxel cuenta para seguir a ×3).
- La Reina va en la 2.ª línea (ya lo hace el #357: `detras`), sus esqueletos delante. En una
  manada de seis, tres y tres (los de detrás también muerden, más despacio).
- Al ir y volver, el enemigo va por delante de los suyos (más cerca de la cámara) para no pisarlos;
  al volver se da la vuelta.

## Dudas para el usuario

1. **El ritmo del cuerpo a cuerpo.** (a) **Entre golpes, lo mayor entre su ritmo y lo que tarda en
   ir, pegar y volver**: delante casi igual que hoy; detrás, un guerrero pega un 26 % menos; (b) el
   viaje se suma siempre al ritmo (todos más lentos; hay que recalibrar); (c) un castigo fijo para el
   cuerpo a cuerpo detrás (×0,75), sin mirar distancias: la animación solo lo enseña. Recomiendo (a).
2. **El ancho del hueco.** (a) **2 pasos** (190 px en escritorio, 66 en el móvil a ×3); (b) 1,5
   pasos (más apretado; el móvil sigue a ×3 más a menudo, pero el hueco se lee menos); (c) 3 pasos
   (muy claro; en el móvil casi siempre ×2 y viajes más largos). Recomiendo (a).
3. **Los muertos.** (a) **Se quedan donde caen; si una línea se vacía, la de detrás avanza a su
   sitio** (los dos bandos); (b) nadie se mueve nunca (los de detrás cruzan más; la pelea se
   alarga); (c) la línea se cierra siempre (el siguiente ocupa el sitio del caído: más movimiento
   en pantalla). Recomiendo (a).
4. **El móvil con dos líneas enemigas** (la Reina con esbirros, la manada de seis). (a) **Alejar a
   ×2** (todo a la vista, muñecos pequeños, la regla del #357); (b) en el móvil, la 2.ª línea más al
   fondo (más arriba) en vez de más atrás, para seguir a ×3; (c) en el móvil, la 2.ª línea enemiga
   solo en la barra. Recomiendo (a) y probarlo en el juego (el campo de pruebas del #357).
5. **Tope en la escena.** (a) **3 por línea y 2 líneas: 6 por bando**; el resto en la barra, y
   entra al caer uno; (b) sin tope, alejando la cámara lo que haga falta; (c) 4 por línea.
   Recomiendo (a).
6. **La carga.** (a) **Ida al doble de deprisa y vuelta andando** (se distingue del golpe normal);
   (b) igual que el cuerpo a cuerpo (solo la distingue el aviso); (c) se queda donde pega hasta su
   siguiente golpe (rompe el hueco). Recomiendo (a).
7. **Quién va delante por defecto.** (a) **Los de cuerpo a cuerpo** (guerrero y pícaro) delante;
   maga, explorador y clérigo detrás; el cobarde siempre detrás (U7); (b) solo el guerrero delante;
   (c) todos delante salvo la maga. Recomiendo (a).

## Respuestas del usuario (13 de diciembre)

- **R0 (la dirección):** sí.
- **R1 (a):** el ritmo es lo mayor entre su ritmo y el viaje.
- **R2 (a):** el hueco es de 2 pasos.
- **R3 (a), con nota:** los muertos se quedan donde caen. Cuando se vacía la línea de delante, solo
  avanzan los que prefieren ir delante: entre los héroes, guerrero y pícaro; entre los enemigos, los de
  cuerpo a cuerpo. El cobarde se queda siempre detrás.
- **R4 (a):** en el móvil se aleja la cámara.
- **R5 (b), con nota:** no hay tope. De momento caben 4 por línea, y la cámara siempre encuadra a
  todos: el zoom de serie depende del tamaño de la pelea (en la barra ya salen todos). Encima de eso,
  el jugador puede hacer zoom a mano (con la rueda del ratón en el ordenador, con dos dedos en el
  móvil), y un botón devuelve la cámara a la automática.
- **R6 (a):** la carga va al doble de deprisa y vuelve andando.
- **R7 (a), con nota:** de serie, guerrero y pícaro van delante. El jugador elige la formación: la
  pelea arranca en pausa y empieza cuando el jugador pulsa «Listo». Si no lo pulsa, a los 30 s empieza
  con la formación tal como esté. Esto vale solo para las peleas que se juegan en directo; las que se
  resuelven solas (porque lo elige el jugador, o porque son de encargos o menores) no tienen pausa.

## Cómo se rehace

Con la rama del #357 en otra carpeta (`git worktree add --detach <t34> origin/claude/combate-t34-visor`),
`npm run build` en ella y `npx vite preview --port 4195` en marcha (y `playwright` a mano en
`node_modules`):

1. `node docs/maquetas/combate-distribucion/captura.mjs <cap> 1280 760 4195 bestia,reina,dragona`
   y lo mismo con `420 860`: las capturas de hoy (`full-*`) y el DOM de la pelea (`dom-*`).
2. `node tools/textos/esbuild.mjs docs/maquetas/combate-distribucion/escena.ts dist1 <esc>`: las
   escenas del visor (`pos.json`: dónde cae cada uno; `cifras.json`: lo que hace falta a cada aumento
   y las cifras de la regla). Las cifras de la propuesta están arriba del todo de `escena.ts`.
3. `node docs/maquetas/combate-distribucion/hacer.mjs <t34>/dist/assets <cap> <esc>`: `index.html`.
4. `node docs/maquetas/combate-distribucion/fotos.mjs`: los PNG.
