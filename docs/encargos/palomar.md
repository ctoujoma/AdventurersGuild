# Encargo: el Palomar, la sala del online

Para un agente nuevo, sin el historial de la conversación. Primero **diseñar con el usuario**; el código,
cuando haya elegido.

Antes de nada: [`../../CLAUDE.md`](../../CLAUDE.md), [`../online.md`](../online.md) (lo decidido y lo hecho),
[`../salas/README.md`](../salas/README.md) (cómo son las salas) y [`../sala-arbol.md`](../sala-arbol.md) con
[`arte-roble.md`](arte-roble.md): la última sala nueva, buen ejemplo de cómo se decidió y se hizo.

Trabaja en tu rama, PR contra `main`, en español y breve. Todo con **Beta**.

## Qué es

La sala desde la que el gremio trata con otros gremios: los **amigos**, el **tablón de renombre** y la
**gaceta de la comarca**. Es la cara dentro de la taberna de lo que hoy está en «Pruebas multijugador».

## Lo que ya está decidido (no reabrir)

- **Construirla enciende el online y pide aceptar la privacidad** (N5). Sin sala, el juego va entero.
- El tablón se ve en el Palomar **y también en un menú** (R6).
- **Gaceta:** la trae el **cuervo**, con lo más épico de cada amigo (R6). Pocas líneas y con gracia.
- La **Arena** (duelos y torneos) es **otra sala**: fuera de este encargo.
- Las copas de temporada van con los demás trofeos (arcón y pared del salón): aquí no hacen falta.

## Qué se hace en ella

**En este encargo:**

- **Amigos:** verlos, saber quién está jugando, retar, contestar a un reto, añadir (jugando un duelo con código)
  y quitar.
- **Tablón:** entre amigos y en la Comarca, por temporadas de un mes, con cuatro cifras.
- **Gaceta:** lo más épico de cada amigo.
- **Privacidad:** aceptar, entrar y salir de la Comarca, cambiar el nombre y borrar los datos.

**La Comarca, que no esté vacía** (aprobado por el usuario, 26 de diciembre). Nadie sale sin decir que sí:

1. **Preguntarlo una vez y bien:** al construir la sala, con el nombre por piezas ya puesto: «¿Salir en la
   Comarca como _El Oso Tenaz del Norte_?». Dos botones iguales, «Salir» y «Ahora no», ninguno marcado. Es una
   pregunta aparte de la de los amigos y se puede cambiar luego en la ficha.
2. **Dar motivos:** la lista la ve todo el mundo, también quien no ha entrado, con el puesto en que iría («irías
   el 12.º», calculado en su aparato, sin mandar sus cifras) y la copa del mes.
3. **Gremios del propio juego** para rellenar, marcados como tales, sin quitar puestos ni copas a nadie.

**Más adelante** (no se hacen aquí, pero la ficha tiene que poder crecer; decididas en
[`../online.md`](../online.md), J1–J6). Dónde iría cada una es una propuesta, para confirmar en la página:

| Función | Dónde |
| --- | --- |
| Regalos (una ronda a un amigo) | Palomar |
| Visitar la taberna de un amigo, con propina | Palomar |
| Caravanas de materiales | Palomar |
| Héroe prestado y expedición conjunta (hasta 6 héroes) | Se invita desde el Palomar; se juega en el mapa |
| Jefe de la comarca | Lo anuncia la gaceta; se juega en el mapa |
| Asaltar la taberna de un amigo | Por decidir; en espera del combate |
| Duelos con apuestas, torneo mensual | Arena |

## Lo que ya existe y se aprovecha

| Qué | Dónde |
| --- | --- |
| Amigos: lista, quién está, retar, aviso de reto sobre la taberna | `platform/amigos.ts`, `duelo/Amigos.tsx` |
| Tablón: pestañas, cifras, aceptar, nombre por piezas, borrar | `platform/tablon.ts`, `duelo/Tablon.tsx` |
| Duelo con un amigo | `duelo/DueloApp.tsx` |
| Encender el online, avisos y abrir el duelo | `ui/App.tsx` (`amigos.enciende`, `dueloOpen`, `RetoLlega`) |
| Carbón, el cuervo mensajero (se compra; +1 de fama cada tantos días) | `custom.raven`, `world/rooms/pets.ts` |
| Cartas del amanecer, por si la gaceta va ahí | `core/cartas.ts` |

De quien lleva el online (no los cambies; si te falta algo, apúntalo en el PR): `puente/`,
`platform/{amigos,tablon,puente,hilo,cable}.ts` y `core/duelo*.ts`. Lo que la gaceta tenga que contar de un
amigo aún no viaja por el puente: **define qué necesitas** (qué hechos, cuántos, qué largo) y lo prepara él.
Nada de texto libre: hechos con clave y huecos, para traducirlos y que no haya nada que moderar.

## Paso 1: la página para decidir

Una página con bocetos y opciones, como las otras del proyecto (con respuestas y notas del usuario), con una
recomendación en cada punto. Que se vea en el móvil. **No escribas código del juego hasta tener las
respuestas.** Puntos:

1. **Nombre: decidido** (26 de diciembre), **«El Palomar» / _Pigeon Post_**. Queda por ver cómo cuadran las
   palomas con Carbón, el cuervo que trae la gaceta (punto 8).
2. **Dónde va.** (a) Encima del tejado, como la Torre del vigía (hoy solo la torre puede ir ahí:
   `place: 'tejado'`, con reglas propias en `core/rooms.ts`): ¿conviven?; (b) sala normal en cualquier planta
   alta, con ventana; (c) caseta aparte, en el patio o el jardín. Que no quite sitio a lo que da de comer.
3. **Cuándo y cuánto cuesta.** Es la puerta a jugar con amigos: barata y pronto. Hoy las salas nuevas llegan
   tras la deuda (día 28): ¿esta antes? Que no estorbe al tutorial.
4. **Tamaño y niveles.** Recomendación: única, de 1 hueco y con pocos niveles; mejorar da **comodidad o
   aspecto, nunca ventaja** ni más amigos. Si no hay buenas mejoras, un solo nivel.
5. **¿Alguien trabaja en ella?** Recomendación: nadie obligatorio (lo de los amigos no puede pararse porque
   falte personal).
6. **Lo que se ve en la escena.** Idea de partida: un nido por amigo, con su escudo; el ave, despierta si el
   amigo está jugando y dormida si no; al retar, una sale volando; al llegarte un reto, una entra con el papel
   en la pata. Con 0 amigos, con 5 y con 40 (el máximo).
7. **La ficha de la sala.** Amigos, Tablón y Gaceta, y cómo se reta desde ahí. Bocetos en móvil y escritorio,
   siguiendo [`../rework-ui.md`](../rework-ui.md).
8. **El cuervo.** La gaceta la trae Carbón, pero hoy se compra: ¿viene con la sala, se compra igual o hay otro
   para quien no lo tenga? ¿Cada cuánto llega y dónde se lee (carta del amanecer, ficha)?
9. **Encender y apagar.** La pantalla de aceptar al construirla (qué se manda, en llano), qué se ve si se dice
   que no, sin internet, y si se destruye la sala. Aceptar lo de los amigos no mete a nadie en la Comarca:
   son dos preguntas, seguidas.
10. **La entrada del menú.** Qué queda en el menú principal, y qué pasa con quien ya tiene amigos guardados y
    aún no tiene la sala (que no los pierda ni deje de verlos).
11. **Lo que vendrá.** Confirmar qué funciones de «Más adelante» viven aquí y enseñar en un boceto cómo cabrían
    en la ficha y en la escena, sin enseñar en el juego nada que aún no se pueda usar.
12. **Los gremios de relleno de la Comarca.** Cuántos, con qué nombres y cifras, y cómo se distinguen.

## Paso 2: hacerlo (tras las respuestas)

En PR separados, cada uno jugable:

1. **Núcleo:** la sala en `data/rooms.ts`, `ROOM_COST`, `LEVEL_RANK`, `data/roomInfo.ts` y las reglas de sitio,
   con tests. Sin subir `SAVE_VERSION`. Sin Beta, nada cambia.
2. **Ficha:** los componentes de hoy dentro de la sala, con el encendido y la privacidad.
3. **Arte:** la sala en `world/rooms/salas/`, rota y por niveles, de día y de noche, y las aves. A la escena le
   llegan los datos por `SceneModel` (amigos con escudo y si están; **la escena no toca el online**).
4. **Gaceta y Comarca** (la pregunta, «irías el…» y los gremios del juego): con quien lleva el online.

## Reglas

- Textos en `src/textos/{es,en}/*.yaml`, frases enteras. En la interfaz se dice «fama», no «renombre».
- Que se pueda usar todo sin ver las animaciones y con teclado; tamaños de toque cómodos en móvil.
- Vigila el rendimiento: hasta 40 aves en escena ([`../rendimiento.md`](../rendimiento.md)).
- Antes de subir: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`.
- Pregunta al usuario antes de abrir cada PR, y si quiere aviso de novedades.
- Lleva el estado y las respuestas en `docs/palomar.md`, para que otro pueda retomarlo.
