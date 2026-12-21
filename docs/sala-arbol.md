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

Siguiente: con las respuestas, el encargo de arte (paso 3).
