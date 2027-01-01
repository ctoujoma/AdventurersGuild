# Propuesta: árboles más llenos y una rama más por clase (1 ene 2027)

**Pendiente de decidir.** Página para contestar: «Árboles y habilidades»
(https://claude.ai/artifact/ViEBvTnuGmnGE9RQ93HHnP; las respuestas, con la herramienta de datos del artefacto, colección
`respuestas`: `v` es `si` o `cambiar`, `n` la nota). Nada de esto está en el juego.

El catálogo entero (nombre, color, nivel, aviso, qué hace, cifras) está en
[`tools/propuestas/arboles.js`](../tools/propuestas/arboles.js); aquí, el porqué.

## Qué se propone

- **Lo de hoy no se toca.** Se sigue llevando un especial y una respuesta; cada una se investiga en El Roble.
- **3 habilidades más en cada rama de hoy** (30): una respuesta al 8, un especial al 10 y la del 15, que era un
  «próximamente». En Sanador ya estaba Levantar: el Ángel de la guarda sería la otra opción.
- **Una rama nueva por clase** (30, seis cada una, con el patrón 5/5/8/10 mejora/12/12/15):

  | Clase | Rama | De qué va |
  | --- | --- | --- |
  | Guerrero | Capitán | Da las voces: el grupo pega más, a la vez y más a menudo |
  | Pícaro | Tahúr | Azar con premio de consuelo y engaños a los jefes |
  | Mago | Ilusionista | Copias, mariposas, gallinas y un telón |
  | Clérigo | Bodeguero | Empapa con cerveza y luego prende |
  | Explorador | Montero | Un lobo y un halcón |

- **9 mecánicas**, para aprobar aparte: preparar y rematar, zonas en el suelo, compañeros y copias, mover de sitio, robar y
  retrasar, vínculos, aguantar el gesto, engañar al jefe y jugársela.
- **2 reglas para responder mejor:** parada perfecta (al final del aviso, a mano) y guarda de dos colores al 15.
- **6 trucos de los enemigos:** púas, coraza de placas, esconderse, robavida, escudo espejo y cambiar de color a medio aviso.

A cada clase le sigue faltando algún color para responder, a propósito: es lo que la hace distinta. El pícaro lo tapa con el
As en la manga, una vez cada mucho.

## Lo que pide al motor

- **Casi nada:** gastar un estado, mover de línea, robar una mejora, retrasar un aviso, gastar la réplica.
- **Nuevo:** una zona con dueño y reloj (las brasas de la dragona se acercan), repartir el daño al entrar (vínculos),
  compañeros de los nuestros (los enemigos ya invocan) y especiales de varios golpes que se pueden cortar.

Las cifras son de salida, **sin medir**. Antes de entrar, cada una pasa por el simulador, sola y con las de su rama.

## Las animaciones

Hechas las 60, más 8 de los enemigos y de las dos reglas, en `src/world/visor/banco/` (un fichero por clase y
`enfrente.ts`). El juego no las carga: al aprobar una, su gesto pasa a `gestos.ts` o a las respuestas. Para verlas:

```bash
node tools/textos/esbuild.mjs tools/banco.ts banco <carpeta> halcon,red hoja
```

La página se monta con `tools/banco.ts` y [`tools/propuestas/monta.py`](../tools/propuestas/monta.py).
