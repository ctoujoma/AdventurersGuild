# Propuesta: más equipo para fabricar y para encontrar (1 ene 2027)

**Pendiente de decidir.** Página para contestar: «Equipo nuevo» (https://claude.ai/artifact/VseMxEwKLVAE1YNuUsJUaW; las
respuestas, con la herramienta de datos del artefacto, colección `respuestas`). Nada de esto está en el juego.

La lista entera (nombres, frases, lo que da, costes, despertares) está en
[`tools/propuestas/equipo.js`](../tools/propuestas/equipo.js); aquí, el porqué.

## Qué se propone

- **4 armas nuevas** que completan el triángulo: ballesta (explorador), cachiporra (pícaro) y grimorio (mago), pesadas; y
  lanza (guerrero), ligera. Hoy esos tres solo tienen armas de un lado. El grimorio pega de lejos, como se decidió.
- **2 modelos más por cada arma de hoy** (14): abren ritmo, defensa y esquiva, que en la mano no los daba ninguno.
- **8 piezas** (de 12 a 20): dos túnicas al cuerpo; anillos, guantes y cinturones de complemento.
- **6 ventajas** (hoy, 4): Espinas, Sed, Temple, Firmeza, Arranque y Buen ojo.
- **17 legendarias** (hoy, 20): once armas, con su crítico y su despertar a +5, y seis reliquias.
- **4 conjuntos**, casi todos de legendarias que ya hay.
- **De dónde sale:** planos en cofres y con el buhonero; partes de jefe para forjar la que elijas; elegir ventaja al
  fabricar; tercera legendaria en cada guarida.

Cifras, costes y horas son de salida, **sin medir**. Falta medir ventajas, despertares y conjuntos antes de meterlos, y
mirar que el botín no ahogue a la forja ([`economia.md`](economia.md)).

## Los dibujos

Hechos todos, en `src/world/visor/banco/`: `equipo-dibujos.ts` (34 modelos y 17 legendarias, en la misma rejilla de
14 × 14 que los del juego) y `equipo.ts` (el golpe de cada arma nueva, el crítico de cada legendaria y lo que hace cada
reliquia). Al aprobar una, su rejilla pasa a `items.ts` o `legendaries.ts` y su crítico, a las leyendas del visor.
