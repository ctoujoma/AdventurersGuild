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

1. **Nombre, en español y en inglés.** El usuario duda de «Palomar» y le gustaría algo más descriptivo. El
   literal, _Dovecote_, casi no se conoce. Propuesta de partida: **«El Palomar» / _Pigeon Post_** (_pigeon post_
   es el correo por palomas: se entiende para qué sirve). Otras: «Correo de la comarca» / _Post Room_;
   «Casa de correos» / _Post House_; «La Cuervera» / _The Rookery_ (por Carbón). Ojo: que nombre, aves y
   cuervo cuadren entre sí.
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
   que no, sin internet, y si se destruye la sala. Aceptar aquí no mete a nadie en la Comarca: eso sigue
   pidiéndose aparte.
10. **La entrada del menú.** Qué queda en el menú principal, y qué pasa con quien ya tiene amigos guardados y
    aún no tiene la sala (que no los pierda ni deje de verlos).

## Paso 2: hacerlo (tras las respuestas)

En PR separados, cada uno jugable:

1. **Núcleo:** la sala en `data/rooms.ts`, `ROOM_COST`, `LEVEL_RANK`, `data/roomInfo.ts` y las reglas de sitio,
   con tests. Sin subir `SAVE_VERSION`. Sin Beta, nada cambia.
2. **Ficha:** los componentes de hoy dentro de la sala, con el encendido y la privacidad.
3. **Arte:** la sala en `world/rooms/salas/`, rota y por niveles, de día y de noche, y las aves. A la escena le
   llegan los datos por `SceneModel` (amigos con escudo y si están; **la escena no toca el online**).
4. **Gaceta:** con quien lleva el online.

## Reglas

- Textos en `src/textos/{es,en}/*.yaml`, frases enteras. En la interfaz se dice «fama», no «renombre».
- Que se pueda usar todo sin ver las animaciones y con teclado; tamaños de toque cómodos en móvil.
- Vigila el rendimiento: hasta 40 aves en escena ([`../rendimiento.md`](../rendimiento.md)).
- Antes de subir: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`.
- Pregunta al usuario antes de abrir cada PR, y si quiere aviso de novedades.
- Lleva el estado y las respuestas en `docs/palomar.md`, para que otro pueda retomarlo.
