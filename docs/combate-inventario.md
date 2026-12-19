# Inventario del combate nuevo (para repensar la dirección)

19 de diciembre. El usuario ha parado el combate: al probarlo, tiene cosas de juego **por turnos**,
pero el nuestro es un combate **en tiempo real**. Esta lista es para decidir qué se queda, qué cambia
y qué se va. Todo lo nuevo va detrás de **Beta**: sin Beta, el juego es el de antes.

Columna «Sabe a»:

- **TR**: propio del tiempo real.
- **Turnos**: propio de los juegos por turnos.
- **Neutro**: vale para los dos.

Contexto: [`combate-estado.md`](combate-estado.md) (diario y decisiones) y
[`propuesta-combate.md`](propuesta-combate.md) (CB1–CB15).

## 1. Cómo corre la pelea

| Pieza                                                      | PR         | Sabe a | Por qué                                                                   |
| ---------------------------------------------------------- | ---------- | ------ | ------------------------------------------------------------------------- |
| Cada uno pega a su ritmo (golpe cada X s), sin turnos      | F1–F2      | TR     | Es la base: nadie espera a nadie.                                         |
| Dos filas por bando y un hueco en medio                    | #360, #365 | Neutro | Da posición; se lee bien.                                                 |
| El cuerpo a cuerpo salta, pega y vuelve; detrás pega menos | #360, #365 | Neutro | Se ve en tiempo real, pero el castigo por fila es una regla «de tablero». |
| La línea de detrás avanza si se vacía la de delante        | #360       | TR     | Pasa sola, sin que decidas.                                               |
| Cámara que encuadra a todos, zoom a mano                   | #360, #363 | Neutro |                                                                           |
| Velocidad ×1/×2, «Saltar», «Ver la pelea»                  | F3         | TR     |                                                                           |
| Pasiva, ataque y respuesta por clase                       | #350       | Neutro |                                                                           |
| Enemigos con movimientos y familias (área, carga, agarre…) | #349       | Neutro | Variedad; depende de cómo se avisen (ver abajo).                          |

## 2. Lo que decide el jugador en la pelea

| Pieza                                                                        | PR         | Sabe a     | Por qué                                                                                                                                                     |
| ---------------------------------------------------------------------------- | ---------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dos botones por héroe (ataque y respuesta), cada uno con su recarga          | #354       | Mixto      | Las recargas son de tiempo real, pero 4 héroes × 2 botones son muchas cosas que mirar a la vez.                                                             |
| Respuestas que **paran** familias concretas («Qué para qué»)                 | #350, #355 | **Turnos** | Leer la intención y elegir la contra exacta es un puzle de piedra-papel-tijera.                                                                             |
| Intenciones del enemigo con antelación: barra, tarjetas, marcas en la escena | #354       | **Turnos** | Enseñar lo que hará el enemigo antes de que lo haga es lo típico de los juegos por turnos. En tiempo real se suele avisar con una señal corta en la escena. |
| Notas de Fausto que **paran** la pelea la primera vez                        | #354       | **Turnos** | Cortan el ritmo.                                                                                                                                            |
| Pausa al empezar: formación, objetivo, «¡Listo!» o 30 s                      | #363       | Mixto      | Es una fase de colocación, como en los autobattlers. Encaja si es corta.                                                                                    |
| Marcar el objetivo de cada héroe                                             | #363       | TR         | Como en un juego de estrategia en tiempo real.                                                                                                              |
| Habilidad en cola mientras recarga                                           | #366       | TR         | Quita la necesidad de reflejos.                                                                                                                             |
| «Auto»: la IA juega por ti                                                   | #354       | TR         |                                                                                                                                                             |
| Tocar al héroe manda sobre sus tácticas                                      | #366       | TR         |                                                                                                                                                             |

## 3. Lo que se prepara antes

| Pieza                                                     | PR   | Sabe a | Por qué                                                                         |
| --------------------------------------------------------- | ---- | ------ | ------------------------------------------------------------------------------- |
| Formación en la hoja de salida (de serie o personalizada) | #363 | Neutro |                                                                                 |
| Tácticas: reglas condición → botón, hasta 4               | #366 | TR     | Como los «gambits» de las peleas automáticas, pero añade una capa de programar. |
| Abanico de 3 ataques y 3 respuestas por clase, por nivel  | #366 | Neutro | Progresión; está sin calibrar.                                                  |

## 4. Dónde se usa

| Pieza                                                                         | PR   | Sabe a |
| ----------------------------------------------------------------------------- | ---- | ------ |
| Encargos decididos por el motor, siempre solos                                | #361 | Neutro |
| Expediciones solas; las peleas importantes avisan («Jugar» / «Auto-resolver») | #364 | Neutro |
| Jefes en directo en el visor                                                  | #357 | TR     |
| Regla común para aplicar el resultado de cualquier pelea                      | #361 | Neutro |

## 5. Ayudas

Leyenda «i» «Qué para qué», guía en Ajustes, Bestiario y campo de pruebas (#355, #357). Las ayudas
dependen de lo que se decida arriba: si las respuestas dejan de parar familias, sobra casi todo
«Qué para qué».

## Lo que más pesa hacia los turnos

1. **Intenciones con antelación**, en tarjetas y en la barra.
2. **Respuestas que paran una familia concreta.**
3. **Dos botones por héroe** para cuatro héroes a la vez.
4. **Notas que paran la pelea.**

Las cuatro van juntas: el juego te enseña lo que viene para que elijas la contra a tiempo. Si se cambia
una, se mueven las demás.

## Preguntas para decidir

1. ¿Qué debe sentirse en la pelea? Escribirlo en 3–5 frases y nombrar 1–2 juegos de tiempo real de
   referencia.
2. ¿Cuánto se decide **durante** la pelea frente a **antes** (formación, tácticas)?
3. ¿Se quiere leer la intención del enemigo y contrarrestarla? Si sí, ¿con un aviso corto en la
   escena en vez de tarjetas?
4. ¿Un botón por héroe, dos o uno compartido por el grupo?
5. ¿Qué se quita ya (con Beta) y qué se deja para comparar jugando?
