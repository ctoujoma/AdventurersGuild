# Encargo: el cuaderno, un sitio para repasar todo lo que explica el juego

**Estado (29 dic): propuesta hecha, esperando al usuario. No se programa nada hasta que conteste.**
Página para decidir: https://claude.ai/artifact/5EzPgqPAnqYZsWTBePoJqu (respuestas en su base de datos,
colección `respuestas`: un documento por decisión, `{ opcion }`, y otro por nota, `nota-<id>`, `{ texto }`).

## Lo que pidió el usuario

> «hay varios tutoriales, […] revisarlos todos y ver que se puedan acceder a ellos una vez completados. es un juego
> complejo con mucha info»

> «el tutorial del inicio es un poco complicado de repetir porque la taberna habrá cambiado en otros momentos, podemos
> buscar otros recursos como explicarlo en un slideshow con las cosas que se explicaban ahí, como los trabajadores, las
> salas, y lo que pueda faltar para alguien nuevo»

## La propuesta (lo recomendado; nada está decidido)

| Id          | Qué se decide                       | Recomendado                                                         |
| ----------- | ----------------------------------- | ------------------------------------------------------------------- |
| `nombre`    | Nombre del sitio                    | El cuaderno de Fausto                                               |
| `acceso`    | Desde dónde, además de Ajustes      | Botón en el Gremio y en el engranaje                                |
| `partes`    | Diapositivas para alguien nuevo     | Dos guías: «Los primeros días» (9) y «El día a día» (7)             |
| `voz`       | Quién habla en ellas                | El juego, como en las otras guías                                   |
| `avisar`    | Decirlo al acabar el tutorial       | Sí, una frase en el paso `fin` y un aviso al saltarlo               |
| `cuales`    | Notas de Fausto que se releen       | Las que ya han salido, y la carta                                   |
| `volver`    | Al reactivar las notas              | Una al día como mucho                                               |
| `avisos`    | Novedades que se guardan            | 27: sin `obras-cajon`, `obras-lateral`, `fluidez`, `fluidez-heroes` |
| `guias`     | Talleres, habilidades y El Palomar  | Las tres, con lo de sus avisos; solo con Beta                       |
| `cuando`    | Guías de lo que aún no se tiene     | Se ven siempre                                                      |
| `aldia`     | «Excava», capturas y glosario al día | Sí; el glosario pasa al cuaderno                                    |

Los textos de las 16 diapositivas y sus imágenes están en la página (`datos.js` e `img/`).

## Al programarlo

- **Leer no cambia la partida:** nada de `dispatch` al releer. El tutorial regala oro y crea ratas y un rumor, y cerrar
  la nota `cronista` puede entregar su carta (`tip` en `core/game.ts`).
- Las guías van en `data/guides.ts`. **Dejar sitio a la de combate:** la añade el orquestador del combate, que también
  lleva la pelea-tutorial y los textos de Tácticas, Jefes y Asaltos.
- Al saltar el tutorial se dan por leídas 8 notas (`TUTORIAL_TIPS`); al acabar el de obras, 4 (`OBRAS_TIPS`).
- `'*'` en `tips` apaga las notas para siempre e impide que empiece el tutorial de obras: reactivarlas es quitarlo.
  `nextTip` da la siguiente en cuanto se cierra una: para «una al día» hace falta apuntar el día.
- Una partida nueva da los avisos por vistos (`seenNews`): la lista no puede salir de ahí, sino de `AVISOS` con su `when`.
- En las obras, las capturas se sacan con `tools/shots/guia.mjs`.
- Todo en `es` y `en`; que quepa en 390 × 844 y en escritorio.
