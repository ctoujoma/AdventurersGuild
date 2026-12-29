# Encargo: la sala del árbol (investigar habilidades)

Para un agente aparte. Léelo entero, y antes `CLAUDE.md`, `docs/salas/README.md` y, en
`docs/combate-rumbo.md`, «Parte 3» (la forma de los árboles), «Parte 3b» (los cinco árboles) y
el bloque de 4d (respuestas del 21 dic y la segunda vuelta).

## Qué es

Los héroes aprenden especiales y reacciones de un **árbol por clase** (nodo inicial común y dos
ramas, que son las subclases). La sala del gremio **investiga** los nodos: una vez investigado,
lo tiene **toda la clase**, y cada héroe lo puede llevar cuando llega a su nivel. Sin la sala,
cada héroe lleva solo el nodo inicial de su clase (decidido: sin parches intermedios).

Todo va con **Beta** (como el resto de R3). Sin Beta, el juego no cambia.

## Ya decidido (no se vuelve a preguntar)

- La sala investiga **para toda la clase**. Para llevar un nodo, el héroe además necesita su nivel.
- Niveles: 1, el nodo inicial; 5, elige rama y se abren sus dos primeros (un especial y una
  reacción); 8, el segundo especial de la rama; 10, la mejora; 12, las reacciones altas; 15, una
  segunda ranura de especial y el nodo del 15. Máximo de hoy: nivel 15.
- **Coste de investigar:** oro y tiempo; en algunos nodos, materiales (hierbas), y en los altos,
  cristales. Medir con la economía (`docs/economia.md`, `npm run auditoria`).
- **Mejoras:** una vez investigadas, las tiene todo héroe de la clase que llegue a su nivel y lleve
  esa habilidad (no se eligen).
- **Nodos sin ver:** sin héroe de esa clase al nivel del nodo, sale «?» con «falta un guerrero de
  nivel X para verlo».
- **Nodos secretos y pergaminos:** los pergaminos son como planos: cada uno es de una habilidad
  concreta de una clase concreta; quita el «?» de su nodo y permite investigarlo (siempre se
  investiga). Salen de expediciones y de recompensas de encargos o historias. Pocos nodos así, uno o
  dos por rama. Los requisitos de cada nodo (nivel, investigado, pergamino) y los pergaminos
  encontrados los deja 4d-1 en los datos y en la partida; dar pergaminos (botín, recompensas) puede
  ir en un PR posterior.
- Elegir qué lleva cada héroe **no** es cosa de la sala: es el panel «Habilidades» de la ficha (lo
  hace el agente principal en 4d-1).

## Reparto con el agente principal (no pisarse)

- **Agente principal, 4d-1** (rama `claude/gifted-mayer-eempkm`): el árbol como datos
  (`src/core/arboles.ts`: nodos con clase, rama, nivel, tipo y habilidad), el catálogo común de
  especiales, el nodo inicial y el panel «Habilidades». Deja en el estado de la partida el campo de
  lo investigado (por clase, la lista de nodos; vacío = solo el nodo inicial) y una función que
  dice si un héroe puede llevar un nodo (nivel + investigado). **No toques esos ficheros**: si
  necesitas algo de ellos, pídelo en tu PR o al usuario.
- **Tú:** la sala (tipo de sala, obras, su arte), la cola de investigación (qué se investiga, cuánto
  cuesta, cuánto tarda, quién trabaja ahí si trabaja alguien), su ventana, y llenar ese campo de lo
  investigado. Si empiezas antes de que 4d-1 esté en `main`, haz primero los pasos 1 a 3 (no
  necesitan código del árbol).

## Pasos

1. **Lee** cómo son las salas hoy (`src/core/rooms.ts`, `src/core/balance.ts` `ROOM_COST`, el
   resto en `docs/salas/README.md`) y cómo se pagan las cosas (`docs/economia.md`).
2. **Página para decidir** (artefacto simple, como las de `tools/r3-*.html`: cada punto «vale /
   cambiar / fuera» con nota y «Copiar respuestas»). Lo creativo lo decide el usuario: nombre de
   la sala; tamaño y plantas; desde qué momento se puede construir (¿rango?); si trabaja alguien
   (un trabajador con oficio, un héroe, nadie) y qué aporta su nivel; una investigación a la vez
   o varias; costes y tiempos de ejemplo por nivel de nodo (con la auditoría); cómo se ve la cola;
   qué pasa con el árbol de una clase sin héroes. Con **maqueta** de la ventana de la sala (es
   interfaz: maqueta antes de código).
3. **Encargo de arte** de la sala para el agente de arte (como los de `docs/encargos/arte-*.md`),
   una vez aprobada la página.
4. **Código** (cuando 4d-1 esté en `main`): núcleo con tests en `src/core`, la ventana, textos en
   `src/textos/<idioma>/*.yaml` (es y en, mismas claves). Guardado: evita subir `SAVE_VERSION`.
5. **Comprobar:** `npm run lint && npm run format:check && npm run typecheck && npm test && npm run build`,
   capturas, y `npm run auditoria` antes y después.
6. **PR contra `main`**. Antes, pregunta al usuario si quiere aviso de novedades
   (`docs/novedades.md`).

Apunta el estado y las decisiones en `docs/combate-rumbo.md` (bloque de 4d) al acabar cada paso.
