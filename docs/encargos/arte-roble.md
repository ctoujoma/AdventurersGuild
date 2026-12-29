# Encargo (arte): El Roble, la sala del árbol

Para un agente de arte. Léelo entero; antes, [`../../CLAUDE.md`](../../CLAUDE.md),
[`../salas/README.md`](../salas/README.md) (sobre todo «Mapa del código» y «Vida en las salas»),
[`../plan-arte.md`](../plan-arte.md), [`../salas/encargo-arte.md`](../salas/encargo-arte.md) (cómo se
hizo el arte de las demás salas) y [`arte-anexo-jardin.md`](arte-anexo-jardin.md) (el anexo y su
jardín, que quedan al lado). El estado de la sala y sus reglas: [`../sala-arbol.md`](../sala-arbol.md).

Trabaja en tu rama, PR contra `main`, en español. Todo va con **Beta** (Ajustes): sin Beta, El
Roble no sale y la escena queda como hoy.

## Qué es (decidido con el usuario, 23 dic)

**El Roble** (_The Old Oak_) es la sala donde el gremio **investiga las habilidades** del árbol de
cada clase. Es un **edificio aparte, a la derecha del todo**, pasado el anexo: un roble enorme y
antiguo que atraviesa una casa grande de tres plantas. Está siempre en el mismo sitio (no se
mueve ni se destruye) y **se ve desde el principio, en ruinas**, con el roble asomando: es la
promesa de lo que viene. Se arregla pagando (tras la deuda) y al mejorarlo **crece hacia arriba**,
una planta por nivel.

- **Referencia** (la hizo otra IA para el usuario: El Roble **a nivel 3**, el máximo, con el anexo
  y su jardín a la izquierda): [`capturas/roble-referencia.webp`](capturas/roble-referencia.webp).
  Tómala como **composición y ambiente**: el roble en el centro, las galerías de madera alrededor
  del tronco con escaleras de mano, ventanales en arco a un lado, cubierta de cristal con vigas por
  la que sale la copa, raíces que levantan el suelo, luz cálida de farolillos.
- **El estilo es el del juego**, no el de la referencia: 3D pixelado (cámara lateral, render a baja
  resolución con la paleta y su trama), «entre el actual y la dirección A» (aventura gráfica VGA),
  como las demás salas. Una sala mide 110 × 90 px de juego por dentro: El Roble entero son unos
  380 × 320 px, con menos píxeles que la referencia. El listón: que **a la escala del juego** se
  lea igual de bien y con el mismo encanto; no hace falta (ni se puede) el mismo detalle fino.
- **3 huecos de ancho y 3 plantas**, fijo. Entre el anexo y El Roble, **un patio de 2 huecos**.
- **Dentro, ritual y aprendizaje**, sin ser un aula ni una biblioteca (palabras del usuario): poca
  estantería; aquí se aprende **del roble**.

## La pieza clave: los orbes (el progreso, a la vista)

Por el árbol, **como frutos**, cuelgan **orbes que brillan**: **uno por cada habilidad
investigada**, del **color de su clase**. Así El Roble enseña de un vistazo cuánto lleva
investigado el gremio y de qué clases. Sin nada investigado, ninguno; con el árbol lleno, la copa
cuajada.

- Colores de clase (propuesta tuya, que no choque con los siete colores del combate en la medida
  de lo posible; da una hoja para que el usuario elija): por ejemplo guerrero rojo, pícaro morado,
  mago azul, clérigo dorado, explorador verde.
- Brillo con halo, como los focos (`haloOf`, `glow` en `RoomScene.ts`): que se tramen como el resto
  de luces y no se corran al mover la cámara. De noche, más.
- Sitio estable: cada orbe nuevo sale siempre en el mismo sitio (por orden de clase y número), así
  no bailan al investigar otro. Reparto por las ramas de las plantas que estén arregladas y, con
  muchos, también la copa. Los árboles serán **extensos** (decenas de habilidades por clase): que
  quepan unos 150 sin que se vea un empacho (más pequeños o agrupados en racimos si hace falta).
- Al acabar una investigación, el orbe nuevo **aparece** (crece desde una yema, destello, unas
  hojas que caen) y el cronista lo mira.

## Cómo se ve cada nivel

| Nivel | Plantas en uso | Lo que se ve |
| --- | --- | --- |
| 0, ruina (sin construir) | ninguna | La casa de 3 plantas sin tejado, forjados hundidos, el tronco subiendo por el hueco y la copa al aire. Tablas, cascotes, hiedra, raíces que levantan el suelo. Como base, lo de las salas rotas (`ruina.ts`: luz fría, plano en tiza de lo que tendrá). Se ve de lejos en la partida nueva. |
| 1 | la baja | Planta baja arreglada alrededor del tronco: suelo nuevo entre las raíces, el círculo, el atril del cronista. Arriba sigue roto. |
| 2 | baja y primera | Forjado y galería de madera con barandilla alrededor del tronco, escalera de mano. |
| 3 | las tres y la cubierta | Como la referencia: tres plantas con galerías, ventanales en arco y la cubierta de cristal por la que sale la copa. |

## Dentro: ritual y aprendizaje

- un **círculo tallado** en el suelo alrededor del tronco, con velas entre las raíces;
- el **atril con el libro del cronista**, con su vela;
- marcas talladas en la corteza (la señal de los héroes que han aprendido allí);
- cuencos de ofrendas, farolillos colgados de las ramas;
- en las galerías altas, recogimiento: cojines para meditar, un cuenco de agua, cintas al aire.

## Gente y vida

- **El cronista** (trabajador nuevo, único; llega con un encargo de historia, «Rescatar al
  cronista»): en el atril escribiendo; sube por las escaleras de mano a mirar el orbe nuevo.
- **Un héroe** puede ir a ayudar (segundo puesto): sentado en el círculo, meditando.
- Pájaros en la copa; de noche, velas y farolillos encendidos con su halo.
- La gente llega por la planta baja, cruzando el patio (y, sin anexo, el terreno de en medio).

## Lo que te da el núcleo (lo hace el agente de la sala, en paralelo)

El agente de la sala pone la sala en el juego (`src/core/roble.ts`: niveles, la cola de
investigación, el cronista). A la escena ya le llega, solo con Beta, `SceneModel.roble`
(`src/world/scene.ts`, tipo `RobleScene`; lo rellena `robleScene` desde `ui/view.ts`):

```ts
roble?: {
  nivel: number; // 0: ruina sin arreglar; 1 a 3, las plantas
  orbes: { cls: ClassId; n: number }[]; // habilidades investigadas por clase (un orbe cada una)
  nuevo?: { cls: ClassId; i: number }; // la última investigada hoy (para animar su orbe)
  cronista: boolean; // hay cronista
  ayuda: boolean; // hay un héroe ayudando
};
```

Si `docs/sala-arbol.md` dice que ese núcleo aún no está en `main`, trae la rama
`claude/stoic-noether-u9qqil` o finge el dato.
Mientras no esté, **empieza con una hoja de pruebas** que lo finja (todos los niveles, de día y
de noche, con 0, 20 y 150 orbes), como las de `tools/shots/` (ver su README; Chromium ya está en el
contenedor). Para el sitio en la cuadrícula, El Roble ocupa los huecos 17 a 19 (`WING_COL` +
`WING_MAX` + el patio de 2); el patio, el 15 y el 16. Si te falta algo del núcleo, pídelo en el PR.

**Ya en la rama (23 dic): El Roble es una sala más de las obras.** Es el tipo `roble` de
`data/rooms.ts` (una `Room` de 3 × 3 en el hueco 17, planta 0, id `roble`; su `level` es el nivel),
con su propio solar (`lotes`/`pasos` en `core/rooms.ts`). Hoy se pinta con lo genérico (fachada,
tejado, salas vacías): te toca registrar su arte en `ART` de `world/rooms/salas/index.ts` como las
demás salas (y su fachada y tejado aparte, con la copa del roble). Lo de entre solares sale en
`RoomsLayout.pasos` (`tipo` `jardin` / `patio` / `terreno`, con su `rect`): el patio y el terreno
hoy son hierba lisa con el suelo de siempre. Capturas: `node tools/shots/roble.mjs <carpeta>` (con
`ANCHO=3000` se ve todo; `NIVELES=i,0,1,2,3`, `NOCHE=1`). La miniatura de la hoja de obras
(`src/assets/miniaturas/roble.png`) es provisional: rehazla con `tools/shots/miniaturas.py` cuando
tenga su arte.

## En este orden

1. **El roble**: tronco que sube las tres plantas con sus brazos y la copa por encima del tejado,
   raíces en la planta baja. Que se vea bien roto y arreglado.
2. **Los orbes**: reparto, colores, brillo y la aparición. Es lo que más le importa al usuario.
3. **La ruina** (nivel 0), desde lejos en la partida nueva.
4. **Las plantas** (niveles 1 a 3) y la cubierta de cristal.
5. **Dentro**: el círculo, el atril, galerías y escaleras de mano.
6. **El patio** de 2 huecos y, sin anexo, el camino hasta El Roble.
7. **Vida**: el cronista, el héroe que medita, pájaros, luces de noche.

### Extra: el terreno sin anexo (pedido por el usuario, 23 dic)

Sin anexo, entre la casa y El Roble quedan **13 huecos** de terreno (paso `terreno` en
`RoomsLayout.pasos`), y hoy es hierba lisa: se ve muy largo y vacío. Que se lea como **los solares
sin comprar** de camino a una ruina: un camino pisado de tierra de la casa a El Roble (por donde
cruza la gente, hacia `WALK_Z`), y a los lados cosas de solar en venta: mojones o estacas con
cuerda marcando las parcelas, algún cartel de «se vende», maleza alta, piedras, un tocón, un muro
bajo caído cerca de la ruina. Al comprar el anexo, los huecos del anexo y del jardín dejan de ser
terreno (el paso se parte en jardín y patio): el camino y los mojones tienen que salir de
`pasos`, no de huecos fijos. En la captura de inicio (`NIVELES=i ANCHO=3000`) se ve entero.

Comprueba antes de subir: `npm run lint && npm run format:check && npm run typecheck && npm test &&
npm run build`. Hojas de cada paso en `capturas/roble/`; apunta lo hecho en `plan-arte.md`.
