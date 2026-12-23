# La sala del árbol (investigar habilidades): estado

Encargo: `docs/encargos/sala-arbol.md` (de momento en la rama `claude/gifted-mayer-eempkm`, como
`docs/combate-rumbo.md`). Este fichero lleva el estado mientras esos dos no estén en `main`; al
fusionarse, se pasa al bloque de 4d de `combate-rumbo.md`.

## Paso 1: lo leído (21 dic)

- Salas: `src/data/rooms.ts` (tipo, `maxW`, `maxH`, `place`, `unique`) y costes en
  `ROOM_COST`; las salas nuevas se abren con un rango en `LEVEL_RANK` (sastrería y pintor con
  hierro, alquimia con plata). Las obras nuevas se abren al pagar la deuda (día 28).
- Talleres: avanzan en horas de jornada, también con el juego cerrado; los mueve un trabajador
  con oficio y su Maña (`core/crafting.ts`, `core/workers.ts`).
- Economía (`npm run auditoria`, 20 partidas): caja ≈1.650 el día 28, 6.000 el 42, 14.500 el 56
  y 25–39 mil del 70 en adelante; se pierden ~50 mil por partida con la cámara llena. Primer héroe
  a nivel 5 hacia el día 21, a 8 el 35, a 12–13 el 56 y a 15 el 70. Rango oro hacia el 35,
  leyenda el 56. Hierbas valen 25 y el cristal 40 (este, de expediciones de 3 días o más).

## Paso 2: página para decidir (en revisión)

https://claude.ai/artifact/4vGmoAkEtyDDN7suCS1RaC (fuente: `tools/r3-sala-arbol.html`). Maqueta
tocable de la ventana (puestos, cola, pestañas por clase, árbol con sus estados, ficha del nodo) y
12 puntos: nombre (El Roble / Escuela de Maestros / Archivo de Gestas / Sala de Técnicas),
dirección artística (el roble que atraviesa la casa / sala de los maestros / archivo de gestas),
tamaño (1→3 huecos, un puesto por hueco), desde cuándo (tras la deuda con hierro; niveles 2 y 3
con plata y oro), quién trabaja (un cronista con Maña), cola (hasta 5, se paga al ponerla),
costes por nivel del nodo (5: 150 oro y 1 día; 8: 350, 2 días y 3 hierbas; 10: 600, 2 días y 5
hierbas; 12: 1.000, 3 días y 2 cristales; 15: 2.000, 4 días y 4 cristales: ~52 mil todo el
árbol), qué da cada nivel de sala (hasta nodos 8 / 12 / 15), la ventana y el aviso, clase sin
héroes (lo visto sigue visto: pediría a 4d-1 guardar los nodos vistos), pergaminos en la ventana
y Beta/guardado.

**Ventana elegida (23 dic):** la propuesta A del panel «Habilidades», el árbol que crece hacia
arriba (maqueta https://claude.ai/artifact/9Sq2ZAPPSBPvfomh9dzZ1n; fuente en la rama
`claude/gifted-tesla-pg151d`, `docs/maquetas/habilidades/`: `sala.js`, `estilo.css`, se abre con
`elegida.html`). Sustituye a la maqueta de mi página, que ahora la enseña en vivo; el punto 9 queda
como decidido salvo el escritorio (¿ventana ancha con las dos ramas?). Puntos nuevos: 13 («Ver el
árbol» sin sala: propuesta, abrirlo solo para mirar con «Construye El Roble para investigar» donde
van los puestos) y 14 (maestrías: propuesta, se investigan a mitad de precio). Es una maqueta: el
código saldrá de lo que ya hay en el juego, y no se empieza hasta tener las respuestas.

**Cómo se abre desde la ficha (propuesta para el agente principal, por acordar):** la ventana de la
sala recibe `{ cls: ClassId; rama?: RamaId; nodo?: string; vuelve?: { heroId: string; ranura?: string } }`.
«Ver el árbol» pasa `cls` y la `rama` del héroe; «Ver en la sala», además, el `nodo` (id de
`arboles.ts`), que sale elegido con su detalle abierto. Con `vuelve`, la ventana pinta la flecha con
la cara del héroe y al tocarla vuelve a su ficha, a «Habilidades», con esa ranura marcada. Sin
`rama`, la primera de la clase; sin sala construida, la misma ventana solo para mirar (punto 13).
Los vistos por clase, en `ArbolState` (los guarda 4d-1); la cola y los puestos, en un campo mío
aparte.

Siguiente: con las respuestas, el encargo de arte (paso 3).
