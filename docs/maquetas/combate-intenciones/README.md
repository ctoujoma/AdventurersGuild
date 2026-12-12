# Maquetas · intención y respuesta en la pantalla de pelea (T3.3, primera parte)

Para que el usuario las apruebe **antes de programar**. Solo maquetas: no cambian reglas ni
código. Encargo: T3.3 de [`../../encargos/combate.md`](../../encargos/combate.md); diseño en
§3.2, §3.5 y §6 de [`../../propuesta-combate.md`](../../propuesta-combate.md) (CB6, CB7) y los
nombres de U5 ([`../../propuesta-unificar.md`](../../propuesta-unificar.md)): la respuesta del
guerrero es **Interponerse** (su don, **Protector**) y la intención del enemigo, **barrera**.

- `index.html`: todas las maquetas en una página autocontenida (fondos y letras dentro). Es la
  pantalla de pelea de hoy con Beta (estilo cristal, `FightHud` + `FightCrew` capturados del
  juego) con lo nuevo encima. Una sola lámina: `index.html?l=c-botones&s=mov`.
- Los PNG salen de esa página con Playwright, a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`).
- Fondos: la arena del jefe (bestia de Hondogrís) y el **visor** de las expediciones (CB11: los
  jefes pasan al visor) con los bandidos de la tira (`contrabandistaArt`, cuatro tipos) y la
  dragona de las ruinas. Son fotogramas reales del juego; los iconos, telegrafías y poses
  nuevas son **provisionales** (pintados a mano en `lamina.js`), para el agente de arte
  ([`../../encargos/arte-combate.md`](../../encargos/arte-combate.md)).

## Cómo se ve hoy (con Beta)

| Imagen                                           | Qué enseña                                                                                                   |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `hoy-jefe-esc.png`, `hoy-jefe-mov.png`           | Jefe en directo: barra del jefe con el hueco de intención vacío, tarjetas con un botón y el «¡Ahora!» rombo. |
| `hoy-bandidos-esc.png`, `hoy-bandidos-mov.png`   | «Ver la pelea» de una expedición con bandidos (visor). Nada avisa de lo que va a hacer cada uno.             |
| `hoy-guardian-esc.png`, `hoy-guardian-mov.png`   | Lo mismo con el guardián de las ruinas (la dragona).                                                         |

## Maquetas

| Imagen                                       | Qué enseña                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------ |
| `a-intencion-esc.png`, `a-intencion-mov.png` | **(a)** Un enemigo con su intención y cuenta atrás, en la barra y en la escena. |
| `b-telegrafia-esc.png`, `-mov.png`           | **(b)** Telegrafía en el suelo: área, carga y conjuro.                         |
| `c-botones-esc.png`, `c-botones-mov.png`     | **(c)** Ataque y respuesta por héroe, recarga, y qué pasa al tocar a un héroe. |
| `d-carga-esc.png`, `d-carga-mov.png`         | **(d)** Respuesta correcta: carga parada y contraataque crítico.               |
| `d2-corte-esc.png`, `d2-corte-mov.png`       | **(d)** El conjuro (aquí, la cura del cabecilla) cortado.                      |
| `e-fase-esc.png`, `e-fase-mov.png`           | **(e)** Jefe con fase a media vida (la dragona alza el vuelo).                 |
| `f-varios-esc.png`, `f-varios-mov.png`       | **(f)** Cuatro bandidos (matón, arquero, ganzúa, cabecilla) sin que se monte.  |
| `g-primera-esc.png`, `g-primera-mov.png`     | **(g)** Cómo aprende: la primera vez de cada intención.                        |
| `g2-leyenda-esc.png`, `g2-leyenda-mov.png`   | **(g)** La leyenda «Qué para qué».                                             |

Los números blancos de cada lámina:

- **(a)** 1: en la barra, el hueco de intención (T1.2) se llena: icono en su anillo (se vacía
  con la cuenta), segundos, nombre y a por quién va. 2: sobre el enemigo, el mismo icono y
  anillo encima de su barra fina (sin texto en el móvil). 3: la telegrafía en el suelo (ver b).
  4: diana sobre la cabeza del blanco. 5: su tarjeta, con borde y chapa de ese color y los
  segundos. 6: el botón que la para (Interponerse, de Telmo) en el mismo color: «¡ahora!».
  7: la cuenta atrás: 8 trozos que se apagan; el último segundo late; al pararla, se rompe en gris.
- **(b)** 1: área (barrido, aliento, Lamento): zona roja que se llena de fuera adentro; al
  cerrarse, pega. 2: carga: banda del enemigo a su blanco con flechas que avanzan con la cuenta,
  y la diana a sus pies. 3: conjuro o cura: círculo de runas bajo quien lo lanza; las runas se
  encienden con la cuenta. 4: tramado al tamaño del píxel de la escena, sin transparencias; el
  suelo siempre en rojo (peligro), el color de la familia va en el icono y el botón.
- **(c)** 1: tocar a un héroe (su tarjeta o él en la escena): cámara lenta al 30 % (CB6), bandas
  y la escena algo apagada. 2: su tarjeta con marco dorado; en el móvil se ensancha. 3: la
  respuesta lleva una franja de su color; se enciende entera con «¡ahora!» si hay algo que para.
  4: el ataque (el de hoy; si no lo tocas, lo lanza la IA); la recarga se llena de oro. 5: los
  blancos posibles, con un aro en el suelo; el que toca ya va marcado: tocar el botón otra vez
  lo usa con él. 6: una línea dice qué hacer ahora (sin el párrafo fijo de hoy). 7: lo que no se
  puede usar (Purificar sin veneno), apagado y con el motivo.
- **(d)** 1: en la barra, la intención rota en gris y «¡Parada!». 2: «¡Parada!» en la escena, el
  aro bajo Telmo y la bestia aturdida un momento. 3: el siguiente golpe de Telmo, crítico
  (amarillo, como hoy); sin rombo (CB7). 4: su tarjeta: la respuesta recargando y el ataque
  como «Contraataque» hasta que pega. 5: la secuencia en tres pasos.
- **(d2)** 1: la ficha del cabecilla con su intención rota (los bandidos no tienen brujo: el
  cabecilla se venda; un conjuro iría igual). 2: «¡Cortada!» en violeta y el círculo en trozos.
  3: el contraataque de Bruno, crítico. 4: su tarjeta con «Contraataque». 5: lo demás sigue: el
  arquero aún apunta a Quiteria y Telmo puede interponerse.
- **(e)** 1: la marca de la fase en la vida, desde el principio; al pasarla, la chapa «fase 2» y
  «en el aire». 2: un rótulo al cambiar de fase. 3: lo nuevo de la fase: Lluvia de ceniza
  (área, azul). 4: vuela: dibujo más arriba y sombra (pose nueva). 5: quien no la alcanza (cuerpo
  a cuerpo), apagado con el motivo. 6: el Escudo arcano de Quiteria, «¡ahora!»; su Bola de fuego
  sí la alcanza. 7: lo que sabe hacer en cada fase (lo mismo que sale al tocar al enemigo).
- **(f)** 1: en la barra, todos en el orden de la escena, cada ficha con su intención en pequeño
  (el golpe de siempre, gris). 2: lo que aún tarda (la ganzúa se escabulle con la bolsa en 6 s),
  solo en la barra. 3: en la escena, solo las dos más próximas, en fila y con un palito hasta su
  dueño. 4: el tiro del arquero a Quiteria: arco de puntos y diana. 5: dos «¡ahora!» a la vez,
  cada uno de su color. 6: las reglas para que no se monte.
- **(g)** 1: la primera vez de cada intención, la pelea se para (solo esa vez). 2: una nota corta
  con la voz del tutorial (Fausto): qué va a hacer, qué botón la para y de qué color. 3: se
  ilumina el icono… 4: … y el botón del mismo color. 5: «Ver todas» abre la leyenda; Ajustes ›
  «Repetir tutoriales» las vuelve a enseñar.
- **(g2)** 1: el «?» de los mandos abre la leyenda, con la pelea en cámara lenta. 2: la regla de
  un vistazo: el color del icono es el del botón que lo para. 3: cada familia con sus iconos y
  los botones que la paran. 4: lo que tu grupo no lleva, apagado (aquí, sin explorador).

## Decisiones tomadas (dentro de lo que dice la propuesta)

- **El color de la intención es el del botón que la para**, por familias:
  - naranja, **a uno** (carga, agarre, a por el débil, tiro): Interponerse o Esquivar;
  - azul, **área y barrera** (barrido, aliento, Lluvia de ceniza, Lamento, barrera): Escudo
    arcano (y la Bola de fuego rompe la barrera);
  - violeta, **se corta** (conjuro, cura, invocar): Puñalada o Tiro certero;
  - verde, **veneno**: Purificar;
  - amarillo, **huir con botín**: Marcar (o tumbarlo antes);
  - rojo, **furia**: no se para, se aguanta;
  - el golpe de siempre, gris y sin anillo.
- Barra: icono en un anillo de 8 trozos + segundos + nombre + blanco. Escena: icono y anillo
  sobre el enemigo; diana sobre el blanco; tarjeta del blanco con chapa del mismo color.
- Suelo: zona, línea de carga, arco de puntos (tiro) y círculo de runas (§3.5), tramados al
  píxel de la escena y siempre rojos.
- Tarjeta: ataque arriba, respuesta debajo con franja de color; un ataque que también responde
  (Bola de fuego contra la barrera) lleva el icono de esa familia.
- Tocar a un héroe: cámara lenta ×0,3 (CB6), sin pausa; blancos con aro, el sugerido ya marcado.
- Respuesta correcta: intención rota en gris, «¡Parada!» / «¡Cortada!», el enemigo aturdido y el
  siguiente golpe de ese héroe es el crítico (contraataque); el rombo «¡Ahora!» desaparece (CB7).
- Fases: la marca a media vida desde el principio; al cruzarla, rótulo, chapa «fase 2» y
  repertorio nuevo; «no llega» en lo que no alcanza.
- Muchos enemigos: la barra en el orden de la escena; en la escena solo las dos intenciones más
  próximas; el resto, solo en la barra.
- Aprender: primera vez con pausa y nota del tutorial; leyenda en el «?»; lo que falta al grupo,
  apagado.

## Dudas para el usuario

**Respondidas el 12 de diciembre: el usuario aprueba las maquetas y elige lo recomendado en las 7.**
Cambia una cosa: la marca «IA» se llama **«Auto»**. Quedan pendientes el interruptor «Auto» en la pelea en directo
y el tutorial de combate (ver `docs/combate-estado.md`).

1. **Color de la telegrafía.** ¿El suelo siempre rojo (peligro) o del color de la familia?
   Recomiendo **siempre rojo**: se lee como «quítate de ahí» y el color de la familia ya va en
   icono y botón.
2. **La primera vez, ¿pausa del todo?** CB6 descartó la pausa para jugar, no para enseñar.
   Recomiendo **sí, solo la primera vez de cada intención** (y nunca en las repeticiones).
3. **¿La IA usa la respuesta si no la tocas?** El ataque sí (§6). Recomiendo que **a veces y
   tarde** (según las tácticas de serie), con una marca «IA», para que tocar a tiempo valga más.
   Lo concreta T3.2.
4. **El agarre:** ¿lo para Interponerse (naranja, como la carga) o la Puñalada (lo suelta)?
   Recomiendo **Interponerse**: menos casos que aprender.
5. **Móvil: botones con icono y nombre cortado**, y la tarjeta tocada se ensancha (maqueta), o
   **solo iconos**. Recomiendo lo de la maqueta.
6. **En la escena, solo las dos intenciones más próximas** (maqueta) o todas. Recomiendo dos.
7. **Texto sobre el enemigo en el móvil:** recomiendo **solo icono** (el texto ya va en la barra).

## Visto de paso (Beta, no es de esta tarea)

En «Ver la pelea» (`ExpFightReplay`), el lienzo del visor se estira sin guardar proporción:
320 × 176 se ve a 1280 × 555 (×4 de ancho, ×3,15 de alto); en el móvil, 156 × 277 a 420 × 613
(y 420 × 523 con la barra en dos filas). No se recalcula al cambiar el hueco (`frameFor`). Se ve
en `hoy-bandidos-*.png`. Las maquetas usan `object-fit: cover`.

## Cómo se rehace

Con `npm run build && npx vite preview --port 4191` en marcha:

1. `node docs/maquetas/combate-intenciones/captura.mjs <cap> 1280 760 4191` y lo mismo con
   `420 860`: fotogramas del jefe, de los bandidos y del guardián, el DOM de la pelea y las «hoy».
2. `node tools/textos/esbuild.mjs docs/maquetas/combate-intenciones/escena.ts escena <esc>`:
   escenas del visor (cuatro bandidos, las ruinas sin dragona y la dragona suelta).
3. `node docs/maquetas/combate-intenciones/hacer.mjs <cap> <esc>`: `index.html` (los
   fotogramas elegidos están en `hacer.mjs`: los de la arena salen a veces con el destello).
4. `node docs/maquetas/combate-intenciones/fotos.mjs <cap>`: los PNG.
