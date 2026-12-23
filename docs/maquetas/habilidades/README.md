# Maqueta: el panel «Habilidades» (tres propuestas) y lo elegido

**Decidido por el usuario (23 dic):** la **B** para la ficha del héroe (elegir qué lleva) y la **A**
para la sala (investigar). La ficha lleva un botón «Ver el árbol» que abre la sala en la clase y la
rama del héroe; allí, «atrás» vuelve al mismo héroe, en la ranura donde estaba.

Elegir rama: al tocar en la ficha una rama que no es la suya, un telón tapa ranuras y habilidades, la
presenta y pide elegirla (`telon` en `motor.js`).

`elegida.html` es la maqueta de las dos pantallas, conectadas (https://claude.ai/artifact/9Sq2ZAPPSBPvfomh9dzZ1n).
Para el agente principal: la ficha (`verB` y `fila` en `motor.js`). Para el de la sala: `sala.js`, con
sus reglas de `docs/sala-arbol.md` (rama `claude/stoic-noether-u9qqil`), que siguen por aprobar.

Respuesta al encargo `docs/encargos/diseno-habilidades/` (rama `claude/gifted-mayer-eempkm`). Es una
maqueta para decidir: no toca el código del juego.

- `index.html`: la página entera en un fichero (letras e imágenes dentro). Se abre tal cual.
- `hacer.mjs`: la junta desde los demás (`node docs/maquetas/habilidades/hacer.mjs`).
- `motor.js`: el prototipo (propuestas A, B y C); `estilo.css`: los dos temas y las formas;
  `datos.js`: los héroes y los árboles; `iconos.js`: los iconos del juego; `pagina.*`: lo de alrededor.

**A, el árbol** (la recomendada): un tronco que crece hacia arriba, por ramas. **B, el petate**:
primero la ranura y luego lo que cabe en ella. **C, el camino**: las dos ramas a la vez, de lado.

Comunes a las tres: la forma dice el tipo, la barra el color y el marco el estado; la rama se mira en
su pestaña y se cambia con un botón; al 15, el propio botón dice a qué especial quita.

Inventado para probar: las habilidades de la «rama grande», los escalones I a III, qué maestrías hay
y sus iconos. Sin hacer: la carta de la pelea (era opcional) y los textos en inglés.
