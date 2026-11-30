# Rework HQ de los héroes: plan

Rehacer los héroes con calco de hojas del usuario, como los enemigos (ver [`enemigos.md`](enemigos.md)).
Estado general del arte en [`plan-arte.md`](plan-arte.md). Los retratos se quedan como están.

## Decidido con el usuario (29 de noviembre)

- **Alcance total, por partes:** primero **A** (fuera de casa, de perfil: visor de expediciones, pelea
  de jefe, tira de encargos); si gusta, **B** (la casa: frente, espaldas, tres cuartos, escalera,
  sentado, cama, beber…, y oficios y visitantes).
- **Retratos:** no se tocan.
- **Datos:** no cambian. `HeroLook` y `HeroMarks` sirven tal cual; no se sube `SAVE_VERSION`.
- **Láminas de revisión:** con un nombre corto bajo cada fotograma (`gue·andar_3`).

## Hoy

- Héroes de cabezón: cuerpo 16×22 (+4 de sombrero), cabeza casi la mitad. El contrabandista
  calcado mide 25 px con proporciones de persona: juntos chocan.
- `src/art/heroes/`: capas por traje (`layers.ts` de frente, `layersSide.ts` de perfil), pelo,
  barba, tocados, equipo por nivel (`gear.ts`) y sastrería (`sastre.ts`). Lo mismo dibuja a
  oficios y visitantes (15 trajes).
- Poses: ~20 de casa (`heroSprites`), 8 tiempos de andar y 5 de pelea (`fightSprites`), con el arma
  aparte girando en la mano (`HAND`, `SWING`, `world/weapons.ts`).
- Un arma por clase (`KITS` en `world/battle.ts`): guerrero espada y escudo, pícaro dos dagas,
  mago bastón, clérigo maza, explorador arco.

## Cómo se construye

1. **Una hoja base por clase y sexo** (10). Ver «Hojas» abajo.
2. **Calco** con `tools/bocetos/enemigos/encoge.py` → `directo()`, anclado en los pies, a **24 px**
   de alto (sin tocado). Un píxel por cada ~7 de la hoja.
3. **Recolor por familias** de la base (como `recolor`/`ExpFoe.looks` del contrabandista):
   - piel → los 6 tonos de `SKIN`;
   - ropa → color de la clase o tinte de la sastrería (`TINTS`);
   - metal → nivel del equipo (`METAL`, `TRIM`, `ACCENT` de `tiers.ts`).
4. **Capas a mano a 24 px**, colocadas con **anclas por fotograma** (cabeza, cuello, espalda, mano,
   cintura, pies) que se sacan del calco y se revisan en lámina:
   - pelo (6 peinados × 6 colores), barba, tocados (casco, capucha, sombrero, gorra, boina…);
   - equipo: coraza, capa, escudo, amuleto, botas, ganzúas, varita, legendarios propios, corona;
   - sastrería: capa, tabardo, faja, bufanda.
5. **Si una capa no casa** (capa o coraza en la caída o en un ataque abierto), se pide una hoja
   extra solo de esa pieza sobre la misma figura. Nada de forzarla.
6. Se pierde fuera de casa (la cara son 2–3 px): cejas, boca, pecas. Siguen en casa y retrato.

## Hojas (fase A)

Una por clase y sexo: `guerrero_m`, `guerrero_f`, `picaro_m`, … Mirando a la derecha, figura de
~160 px, fondo transparente, el mismo personaje en todas las filas.

| Fila | Fotogramas | Nota |
| --- | --- | --- |
| quieto | 5 | respirar |
| andar | 8 | un ciclo completo |
| ataque | 6 | con el arma de su clase |
| herido | 4 | recula |
| caída | 6 | hasta quedar tendido |
| celebrar | 4 | brazo en alto o saltito |

Calvo, sin tocado; ropa de un solo color fuerte; piel de tono medio; metal gris. Plantilla con
casillas y nombres: `hoja-guia.png` (se rehace con el guion de etiquetas si hace falta).

## Fases (un PR cada una, contra `main`)

- [ ] **0. Prueba con el guerrero** (solo herramienta y lámina, sin tocar el juego): calco,
      recolor, capas de pelo y equipo; lámina con nombres de ~12 combinaciones y GIF por pose.
      Visto bueno antes de calcar las otras 9.
- [ ] **1. Visor de expediciones** (`world/visor/gente.ts`, `fuego.ts`, `sucesos.ts`): andar,
      pelear, herido, caída, celebrar, las 5 clases. Coordinar con el agente de expediciones.
- [ ] **2. Pelea de jefe** (`world/battle.ts`): el arma viene dibujada; deja de girar en la mano.
      Los efectos (curar, flechas, chispas) siguen.
- [ ] **3. Tira de encargos** (`world/tripStrip.ts`).
- [ ] **4. Decidir B** (la casa) y pedir sus hojas: frente, espaldas, tres cuartos, sentado, cama;
      y los oficios y visitantes. Coordinar con el agente principal (salas).

## Riesgos

- Hojas de IA incoherentes entre clases (proporción, grosor de línea): pedir todas con el mismo
  texto y la misma plantilla; descartar fotogramas que no casen y hacer los que falten sintéticos.
- Anclas de las capas en poses raras (caída): revisar en lámina; hoja extra si hace falta.
- Contrabandista a 25 px y héroes a 24: los enemigos humanos, «como mucho unos píxeles más».

## Primera hoja del guerrero (29 de noviembre): lo aprendido

- El tamaño y el detalle de la hoja valen (figura de 162 px → 24 px, un píxel por cada 6,75).
- **Proporciones:** el prompt pedía «7 cabezas» y salió un hombre esbelto que no casa con los
  enemigos calcados (más robustos, cabeza algo grande, hombros anchos). Se pide otra pasada con las
  proporciones de la hoja de referencia.
- **Andar:** los 8 fotogramas salieron casi iguales (piernas siempre abiertas): pedir un ciclo que
  alterne piernas separadas y juntas, y pantalón de color medio (el oscuro se funde con el contorno).
- **Contorno:** el negro de `borde=True` pesa; mejor fino, del tono oscuro de cada zona.
- **Armas:** calcadas a 24 px no se leen. Se borran de la hoja (guardando empuñadura y ángulo) y
  se pintan encima a 24 px: así sale espada, hacha o maza de la misma hoja, con el color de su nivel.
  Donde la hoja no trae arma (andar, herido), envainada al cinto. Anclas: automáticas con repaso a mano.
- Sin armadura ni escudo en la hoja: van como capa del equipo.

## Segunda hoja del guerrero: dirección de estilo (29 de noviembre) — en pausa

- Proporciones robustas (~5 cabezas, hombros anchos): **casan** con el contrabandista (24 px, mismo
  ancho). Es la dirección de estilo. El usuario: «mucho mejor».
- Quieto calcado con contorno fino, espada pintada a 24 px y **colores estables** entre fotogramas
  (11 colores; lo que casi no cambia, igual que en la mayoría de fotogramas).
- La hoja trae errores de la espada (cambia de mano, se duplica) en otras filas: da igual porque
  se pinta encima; se marcan a mano empuñadura y ángulo y se descartan los peores fotogramas.
- Hoja sin fondo transparente (crema): se quita por distancia al color del fondo.
- Pausa hasta poder generar más hojas. Guiones de la prueba en `tools/bocetos/heroes/` (ver su
  README).
- Las filas de esta hoja (salvo el quieto) quedan casi estáticas, sin respirar: se pulirán con
  hojas nuevas.

## Capas de personalización (29 de noviembre): lo aprendido

Prueba sobre el quieto del guerrero (`tools/bocetos/heroes/capas.py`). El usuario: «mucho mejor».

- **Cada clase con su cuerpo:** el pícaro sacado del guerrero no vale (el guerrero es mucho más
  corpulento). Cada clase, su hoja; de momento no se hacen más clases.
- **Recolor por familias** (de la paleta del calco): túnica → color de clase; piel → los tonos del
  juego. Funciona y da mucha variedad.
- **Ancla de la cabeza:** la primera fila con color y la siguiente dan nuca, coronilla y frente;
  todas las capas de la cabeza se ponen desde ahí (así siguen la cabeza en otras poses).
- **La cara es de tres cuartos:** se ve la cara entera y la nuca a la izquierda. Nada de lo que
  se pinte en la cabeza puede tapar la cara:
  - pelo largo: cae por detrás de la oreja, no por la mejilla;
  - barba: un píxel más abajo de lo que parece (bajo la boca) y en los tonos oscuros del pelo, o
    se funde con las sombras de la piel;
  - casco: cúpula, ala sobre la frente y nuca; **sin** pieza delante de la cara.
- **El casco (y los demás tocados) son aspecto, no equipo** (usuario).
- **Coraza:** la ropa del pecho pasa a metal del nivel, con dibujo por tipo (placas con juntas,
  cota en puntos, escamas en damero), hombrera, filo del color del nivel y gema si es legendaria;
  así dos corazas de la misma rareza con otro nombre se distinguen. **La manga del brazo de
  delante sigue de tela** o el brazo se pierde. El dorado legendario, apagado (oro viejo: `bark`,
  `oak`, `amber`, `gold`), nunca el amarillo chillón.
- **Capa:** por detrás, solo en huecos vacíos, ensanchando hacia abajo; con broche junto al cuello
  y tira por encima del hombro.
- **Escudo:** en la otra mano, delante del pecho (brazo de atrás adelantado), no a la espalda.
- **Respirar sintético:** una fila menos a la altura del pecho cada medio segundo.

## Pendiente: cambiar el arma en las animaciones sin que quede mal

En el quieto basta con borrar la espada y pintar otra en la mano. En el resto hay que pensarlo:

- **Datos por fotograma:** empuñadura (x, y), ángulo y, si hace falta, si el arma va por delante o
  por detrás del cuerpo (en la carga suele quedar detrás de la cabeza). Automático desde la hoja
  con repaso a mano en lámina con nombres; donde la hoja falla (espada en la otra mano, duplicada),
  a mano.
- **Borrar bien la espada de la hoja:** sin dejar la cruz, la empuñadura vieja ni huecos en la
  mano o el cuerpo que tapaba (rellenar con el color vecino si queda un agujero).
- **Cada arma con su largo y su forma**, desde la empuñadura: espada, hacha (mango largo y hoja al
  final, el filo hacia delante), maza (cabeza al final), dagas (cortas). Comprobar que en el
  golpe el arma larga no se sale del cuadro ni atraviesa la cabeza.
- **Estelas del golpe:** si la hoja trae estela, quitarla y pintarla según el arma (más ancha para
  el hacha) o no pintarla.
- **Sin arma en la hoja** (andar, herido): envainada o colgada al cinto según el arma (la espada
  envainada, el hacha y la maza colgadas). En la caída: suelta en el suelo junto al cuerpo.
- **Al celebrar:** el arma en alto con la mano levantada (ancla de la mano en alto).
- **Mezclas que no casan:** si en un fotograma el arma pintada choca con la pose (mano abierta,
  puño), descartar ese fotograma antes que forzar.
- Probarlo con GIF de cada fila y las tres armas (espada, hacha, maza) antes de dar nada por bueno.

## Probador y capas por mano (29 de noviembre)

- Probador interactivo: artefacto «Probador de héroes» (https://claude.ai/artifact/EvV2jYt3g5ejeUgFb4pAgi),
  copia en `tools/bocetos/heroes/probador-heroes.html`.
- **Arma y escudo, capas aparte que siguen a su mano:** el cuerpo se anima (respirar baja cabeza,
  pecho y el brazo de delante con su mano) y después se pintan arma y escudo en el ancla de su
  mano de ese fotograma. Así cualquier animación mueve el arma con la mano, y se puede animar el
  arma por su cuenta (balanceo, ángulo) sin tocar el cuerpo. Para las filas nuevas: por fotograma,
  ancla de la mano de delante (arma) y de la de atrás (escudo), con ángulo.
- **Tocado = aspecto de su clase** (casco guerrero, capucha pícaro, sombrero mago, gorra
  explorador). La capucha necesita rehacerse entera (tapa la cara de forma rara): se espera a la
  hoja del pícaro, igual que sombrero y gorra con las suyas.

## Capas de verdad: el cuerpo, sin arma (29 de noviembre)

- Borrar la espada de la hoja deja huecos (lo que tapaba: pierna, mano, túnica); al mover el arma
  se ven. **El cuerpo tiene que venir entero, sin arma**, y el arma ser una capa aparte.
- Como en otros juegos (muñeco de papel): por fotograma, cuerpo completo; encima pelo, ropa y
  equipo; el arma como sprite aparte en el ancla de la mano con su ángulo y su orden (delante o
  detrás del cuerpo); y, si hace falta, la mano de delante otra vez por encima de la empuñadura
  para que parezca agarrada. Los golpes: el arma girada al ángulo de cada fotograma, o dibujada
  por ángulo (8 direcciones) para que no se deforme al girar.
- **Hojas nuevas: sin arma**, con la mano de delante cerrada en puño como si empuñara y la otra
  vacía (o cerrada si lleva escudo). El ancla y el ángulo del arma se marcan por fotograma (lámina
  con nombres que revisa el usuario). La hoja con espada sirve de guía para los ángulos.

## Taller de píxeles: pintar a mano entre el usuario y el agente

- Artefacto «Taller de píxeles» (https://claude.ai/artifact/PZ8PmPGfD866nrPeT5PUcS): lápiz, goma,
  cuentagotas, cubo, deshacer, fotograma anterior en transparente, la paleta del calco y la del
  juego, vista previa animada con el arma, y la **mano del arma** (empuñadura y ángulo) por
  fotograma. Lo guardado va a su base de datos (colección `marcos`) y el agente lo lee para
  seguir con el calco y las capas. Formato en `tools/bocetos/heroes/README.md`.
- Primer uso: tapar los huecos que dejó la espada en los 5 quietos y ajustar la mano.

## Tercera hoja del guerrero: animaciones sin arma (29 de noviembre)

- Hecha con otra IA, con la hoja 2 de referencia, el guerrero de 24 px ×8 y la hoja guía: muy
  coherente (mismo personaje en todo), sin arma y con el puño cerrado. Seis filas: quieto 4,
  andar 8, ataque 6, herido 4, caída 6, celebrar 4. El usuario: «promete».
- **Cada fila viene a una escala distinta** (la postura neutra mide 156, 150, 147, 136, 140 y 141
  px): se calca cada fila con su escala para que la primera postura mida 24 px.
- Cargada en el taller (32 fotogramas `g3-…`) para retocar y marcar la mano del arma.

## Ángulo de cabeza y capas giradas (29 de noviembre)

- Girar capas a 24 px: ningún método da diagonales limpias (RotSprite y vectorial pixelado quedan
  parecidos a 45°; el vectorial además pierde el dibujo a mano y hace bailar los píxeles entre
  fotogramas). Elegido: **RotSprite** (Scale2x ×3, giro sin suavizar, muestreo del centro).
- **Ángulo de la cabeza por fotograma:** de la línea del centro del pecho (la ropa) al centro de la
  cabeza (la mayor mancha de piel), menos el del quieto; en pasos de 15°, recto si es menos de 10°,
  y tumbado (−90°) si el fotograma mide menos de 16 px. Solo se inclinan unos pocos: ataque 3–5,
  herido 2–3, caída 2–6, celebrar 3–4.
- Pelo, barba y tocado se pintan en una cabeza virtual derecha y se pegan girados al ángulo de esa
  cabeza (derecha, tal cual). Pendiente: herramienta «cabeza» en el taller para corregir el ángulo,
  y retocar a mano las capas giradas que queden feas (valen para todos).

## Cuarta hoja (andar corregido), ancla de la cabeza y herramienta «Cabeza» (29 de noviembre)

- La cuarta hoja corrige el andar (8 fotogramas, ya sin quitar ninguno). Calcada igual que la tercera.
- **Pelo un píxel desplazado:** la caja de la piel incluye la oreja, un píxel a la izquierda de la
  coronilla. El ancla de la cabeza ya lo compensa: con la cabeza recta, la caja de la piel +1; girada,
  el centro de la piel con el mismo desfase girado.
- **Taller:** herramienta «Cabeza» (K): centro de la cabeza y ángulo de 15 en 15°. Los 32 fotogramas
  `g3-…` llevan ya `mano` y `cabeza` automáticos para corregir; el probador se regenera con lo guardado.

## Taller con probador dentro y anclas del equipo (29 de noviembre)

- **«Probar con capas» dentro del taller:** el probador lee los fotogramas del taller al momento
  (guardados o no), así que el usuario ve sus cambios sin avisar al agente. El probador suelto queda
  como foto fija.
- **Anclas del equipo movibles** (herramienta «Anclas», A): escudo, hombrera, cuello (amuleto y
  broche de la capa) y capa (dónde empieza). Las automáticas se ven con trazo discontinuo; «Volver
  a la automática» quita la propia. Se guardan en `anclas`.
- **Hombrera:** un píxel más arriba en todas las armaduras (usuario).
- El orden de cada animación lo da el taller (y los fotogramas «fuera» no se usan); las secuencias
  del probador se adaptan a cuántos fotogramas tenga cada animación.

## Guerrero terminado y encargo del pícaro (29 de noviembre)

- Guerrero cerrado en el taller por el usuario: quieto 4, andar 4 (el andar nuevo sin su quinto),
  ataque 6, herido 4, caída 6, celebrar 4; retoques a mano, mano del arma, cabeza y anclas.
  Copia en `tools/bocetos/heroes/marcos/`.
- Encargo del pícaro a la IA de imagen: hoja HQ del guerrero (estilo y tamaño), guerrero terminado
  a 24 px ×8 (cómo debe quedar), hoja guía con los mismos fotogramas. Cuerpo propio (más delgado y
  ágil), sin arma y con los dos puños cerrados (dos dagas), calvo y sin capucha (va como capa).

## Pícaro (29 de noviembre)

- La IA devolvió dos hojas: una ya pixelada (a ~24 px) y la hoja guía rellena en alta. El usuario se
  queda con **ataque y celebrar de la guía** y el resto de la pixelada. Calcado con la piel del
  guerrero (mismas familias para cabeza, puños y recolor). Ojo: los de la guía salen algo más
  delgados (15–16 px frente a 18): retocar en el taller.
- Taller por clases y «Probar» por clase; el equipo elegido en «Probar» se ve encima del lienzo al
  dibujar (usuario).
- **Celebrar del pícaro más pequeño:** los dibujos de la guía tienen la cabeza y el cuerpo más
  pequeños a igual altura (cabeza 4–5×6 frente a 5–6×8). Celebrar se recalca un 15 % más grande
  (`FGUIA=0.85`): cabeza como la del quieto. El ataque, igual, sigue algo menor; pendiente de decidir.

## Capucha del pícaro y taller más cómodo (29 de noviembre)

- **Capucha en 3/4** (ni de frente ni de perfil; `tools/bocetos/heroes/capucha.json`): lado cercano
  ancho (nuca y oreja) a la izquierda, solo una tira estrecha del lado lejano a la derecha de la
  cara, ala baja sobre la frente, abertura que deja ver ojo, nariz y boca, y caída sobre los
  hombros. Se gira con la cabeza (RotSprite) como el resto de tocados. Ya no está en WIP.
- **Taller:** barra de herramientas grande encima del lienzo (con su tecla), selector de clase
  (Guerrero, Pícaro, Todas) que filtra lista, flechas y vista previa, y «Las dos clases»: guerrero y
  pícaro haciendo la misma animación con el equipo elegido en «Probar».
- **Capucha abierta por delante** (usuario): sin la tira del lado lejano junto a la cara, que la
  tapaba. El ala sigue bajando sobre la frente y la caída sobre los hombros.
- **Capucha un píxel más ancha** (por la nuca) y **con el ala acabada en punta** sobre la frente,
  que asoma hacia delante (usuario).
- Capucha **otro píxel más ancha** por la nuca (usuario: «perfecto»). Diseño final en
  `tools/bocetos/heroes/capucha.json`.

## Pasar del taller al juego 1:1 (pendiente)

Todo lo del taller está guardado píxel a píxel (`tools/bocetos/heroes/marcos/`: píxeles, orden,
fotogramas fuera, mano del arma, cabeza y anclas de cada fotograma) y entra al juego tal cual:
1. Un guion genera `src/art/heroCalcos.ts` desde `marcos/` (como `a_ts.py` con `expCalcos.ts`): por
   clase y animación, los fotogramas en uso, en orden, con sus anclas.
2. El motor de capas del taller (`tools/bocetos/heroes/probador2.js`: recolor, pelo, barba, tocados
   girados con RotSprite, coraza, capa, escudo, amuleto, botas, armas) se porta a TypeScript en
   `src/art/heroes/`, con tests, dando `PixelBuffer` como hoy.
3. Se cambian los dibujos de fuera de casa (visor, pelea de jefe, tira de encargos) por los nuevos,
   por fases y con permiso del usuario. Sin tocar `SAVE_VERSION` ni datos: el aspecto sale de
   `HeroLook` (piel, pelo, barba, tocado) y del equipo que ya lleva cada héroe.

## Capucha como la del contrabandista y mago (30 de noviembre)

- **Capucha ceñida** (usuario: sobresalía mucho por detrás): como la de los contrabandistas, un
  píxel alrededor de la cabeza, poco vuelo por la nuca y cuello hasta los hombros; se mantiene la
  punta del ala.
- **Mago:** hoja ya pixelada de la IA; calcado con la piel del guerrero y cargado en el taller
  (`m1-…`). Cuerpo delgado y alto, cabeza pequeña. El taller tiene «Mago» en el selector y en «Las
  clases juntas»; en «Probar», Mago ya no está en WIP. Pendiente: su sombrero como capa.

### Mago más alto y ancho (hecho)

- Petición: cabeza estrecha (el pelo sobresalía), mago un par de px más alto que el resto.
- Recalco `mago2_calco.py` con `ALTO=26 ANCHO=1.15` (ensancha la hoja antes de reducir; margen de 30 px para que
  las cajas no se salgan). Paleta nueva: ropa `#162240,#233a61,#27344f`, botas `#36211b,#673e2f` (en el motor).
- `mago2_cabeza.py`: cabeza +1 ancho y +1 alto duplicando la fila y la columna centrales de la cara; crece hacia
  arriba y hacia la nuca, y el ancla de cabeza se corre (−1 en y, −0,5 en x). Total: **27 px** de alto (héroe normal 24).
- No rompe nada: cada clase puede tener su altura (como los enemigos); las capas van ancladas por marco y el visor
  alinea por los pies. Ojo: las capas de pelo/barba se pintan para la cabeza del guerrero; en el mago quedan algo
  justas, se retocan en el taller o se hace una variante.

### Armas que faltaban (hecho en el motor)

- El probador solo tenía espada, hacha, maza y dagas. Añadidas las del juego (`src/world/weapons.ts`, kits de
  `battle.ts` e iconos de `items.ts`): **bastón** (mago; común/raro/legendario), **varita** (icono de objetos del
  mago) y **arco** (explorador). La gema cambia con la rareza (cian, morado, rojo-oro).
- Bastón: casi vertical (±25° como mucho, sea cual sea el ángulo de la mano), gema por encima de la cabeza y la vara
  por detrás del cuerpo, salvo junto a la mano. Arco: siempre vertical y hacia delante, como en el juego.
- Pendiente: en andar del mago la mano detectada es la de atrás (dentro de la túnica); se recoloca en el taller.
- Barba por clase de cuerpo: `BARBA_DY = {mago: 1}` en el motor (cara más larga). Va por la clase de los marcos
  (`D.baseClase`), no por el aspecto elegido; el guerrero y el pícaro no cambian.
- Bastón corregido: los lienzos del taller medían 34 px y lo cortaban (ahora 46; la vista previa deja 12 px de
  margen fuera del marco). Va **por delante del cuerpo y por detrás de la cabeza** (antes, por detrás de todo, se
  escondía en andar, donde la mano está dentro de la túnica). Si la mano queda bajo la cabeza, se inclina hacia la
  espalda (−114°) para que se vea la gema. En el editor el bastón sigue recortado al marco (36×32).

## Retoques del usuario y encargo de clérigo y explorador (30 de noviembre)

- Copiados al repo los marcos del taller con los retoques del usuario (sobre todo el mago: filas, manos, cabeza,
  orden y fuera; dos marcos nuevos `m1-andar-2_2` y `m1-ataque-3_2`). Mago en uso: quieto 5, andar 4, ataque 6,
  herido 4, caída 6, celebrar 4.
- Encargo a la IA de imagen (`tools/bocetos/heroes/encargo-clerigo-explorador/`, sale de `referencias_clase2.py`):
  1) los tres héroes terminados a 24 px ×8 (una columna por clase), 2) guerrero completo (pose de cada fotograma),
  3) hoja guía. Clérigo: túnica blanca, robusto, maza (capa aparte), puños cerrados. Explorador: verde, enjuto, arco
  aparte; en el ataque, puño delantero estirado y el de atrás tensando junto a la mejilla.

### Clérigo (30 de noviembre)

- Hoja de la IA ya pixelada a rejilla de 6 px, con dos andares; el usuario elige el **B** (los 4 últimos: barriga y
  altura como el resto de la hoja). GIF de los dos para comparar.
- **Mismo tamaño en todas las animaciones:** las cabezas miden igual en toda la hoja (42 px de alto en la fuente), así
  que se calca con **una sola escala, la de la rejilla** (`clerigo1_calco.py`), no fila a fila como el mago. Sale de
  **27 px** como el mago (cabeza del tamaño de la del guerrero). Si se quiere a 24, `ESCALA=6.8`, pero se emborrona.
- Fondo: solo el blanco unido al borde (la túnica es blanca). Ataque 4 y 5 se tocaban en la hoja: se separan por
  manchas. La sombra de la cara salía del marrón de botas: pasa a sombra de piel salvo los ojos.
- Taller: `c1-…` (`clerigo1_semilla.py`), «Clérigo» en clases, en «Las clases juntas» y en «Probar» (ya no WIP).
  Blancos de la túnica añadidos a `ropa` (peto de la coraza). Mano del arma automática (la de atrás, ángulo 30 como
  el guerrero): revisar en el taller.

### Explorador (30 de noviembre)

- Hoja de la IA con fondo transparente, ya pixelada pero reescalada (sin rejilla limpia): se calca a escala 6
  (`explorador1_calco.py`; las cabezas miden igual en toda la hoja). Andar con 5 fotogramas (la guía pedía 4): se
  cargan los 5, el usuario elige.
- **Las filas no medían lo mismo:** misma cabeza, pero el cuerpo de quieto (23 px), andar y ataque (22) más largo que
  herido, caída y celebrar (21). Usuario: mejor bajar el quieto que estirar el resto. Se quitan filas del cuerpo
  (tronco y piernas, lejos de la cabeza): **todo a 21 px**, 3 menos que el guerrero (pedía «un poco más bajito»).
- Taller: `e1-…` (`explorador1_semilla.py`), «Explorador» en clases, «Las clases juntas» y «Probar». Verdes del jubón
  en `ropa`. Calco algo turbio (la hoja venía suavizada): caras y jubón para retocar.

### Escenas con los cinco héroes (30 de noviembre)

- Copiados los retoques del taller (guerrero, pícaro, clérigo, explorador).
- Recreación en el visor real (320×200): `escena_visor2.ts` pinta los fondos sin el grupo (un `Visor` por escena; si
  se reutiliza, funde una escena con otra), `escena_heroes_poses.js` compone en el taller cada héroe con su equipo y
  `escena_heroes.py` los pega donde el juego pone al grupo (andando: hueco 13; peleando: 15). Cuatro situaciones:
  marismas (cruzan, pelean contra contrabandistas, al clérigo le dan, lo celebran), bosque con lluvia (contra la
  bestia; al pícaro le dan y cae), sierra con niebla (los cinco en marcha) y ruinas (parados). Capturas en `escena/`.

### Ajustar capas de la cabeza por clase (30 de noviembre)

- Antes, pelo, barba y tocados solo se movían con el ancla de la cabeza de cada marco (todo junto) o con un ajuste
  fijo en el código (barba del mago). Ahora el motor tiene `AJ[clase][capa] = {x, y}` (clase del cuerpo; capas: pelo,
  barba, casco, capucha, sombrero, gorra) y el taller, en «Probar», un panel **«Ajustar capas de la cabeza»**: flechas
  de un píxel para cada capa que se ve, «A cero» y «Guardar ajustes» (colección `ajustes`, un documento por clase:
  `{capas: {…}}`). Vale para todos los fotogramas de esa clase.
- Puestos de inicio: capucha del pícaro 1 px más abajo (usuario) y barba del mago 1 px más abajo (antes `BARBA_DY`).
  Copia en `tools/bocetos/heroes/ajustes-capas.json`. Al pasar al juego, estos ajustes van con las capas.
