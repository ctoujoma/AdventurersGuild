# Encargo: la interfaz del Palomar en PC

Para «UI del palomar», un agente nuevo que trabaja directamente con el usuario, sin el historial de la conversación
principal. Primero **diseñar con el usuario** (bocetos y opciones); el código del juego, cuando haya elegido.

Antes de nada: [`../../CLAUDE.md`](../../CLAUDE.md), [`../palomar.md`](../palomar.md) («El panel» y «Los paneles y la
campana») y [`../rework-ui.md`](../rework-ui.md).

## Qué pide (30 de diciembre, usuario)

> «Perfecto para móvil. Para PC podríamos lucirnos con una interfaz más oxigenada aprovechando el ancho de la pantalla o
> usando subpaneles en ventanas flotantes que ocupen más espacio en pantalla, en lugar de estar limitadas al marco
> derecho en el que salen los paneles de sala.»

- **El móvil no se toca:** tiene que quedar igual que ahora, también en tableta y con el móvil tumbado.
- Las dos ideas suyas, para bocetar: a lo ancho, o subpaneles en ventanas flotantes. Se puede proponer una tercera.
- Si sale bien, puede servir de modelo para las demás salas; pero aquí solo el Palomar.

## Cómo está

- PC es `useWide()` (`src/ui/useWide.ts`: apaisado, 1100 × 600 o más); la misma consulta está en `styles.css`.
- El panel es `ui/PalomarPanel.tsx`, dentro de `Panel` (`half`), que en PC es la columna de la derecha. Cinco pestañas (Sala,
  Amigos, Noticias, Grupo y Cesta) y tres hojas encima: un amigo (`HojaAmigo.tsx`), añadir y pintar la paloma.
- Todo va en bloques (`ui/Bloque.tsx`): uno por cosa, con su icono. Son las piezas que hay que recolocar; no hace falta
  rehacerlas. Estilos en `src/duelo/duelo.css`.
- Otras pantallas del Palomar: la expedición (`Juntos.tsx`) y «Llegas tarde», y la sala del duelo, a pantalla
  completa (`duelo/DueloApp.tsx`), las dos con `EscenaGrupos.tsx`.
- La escena se mueve a la planta de cada pestaña (`enLaTorre`, en `App.tsx`), y tocar un nido abre la hoja de ese amigo. La
  torre a la vista es parte de la gracia: decidir con el usuario cuánto se tapa.
- Ejemplo de ventana que aprovecha el ancho: El Roble (`ui/RobleVentana.tsx`).

## Lo que ya ha dicho el usuario

- Agobia lo muy apilado y lo que mezcla cosas; también demasiados elementos y nombres que no entiende alguien nuevo.
- No le gustó poner todo en fila a lo ancho («me falla que pongas todo dispuesto en un layout horizontal»): el ancho es para dar
  aire y agrupar, no para una tira de tarjetas.
- La hoja del amigo le gusta: lo suyo a la izquierda, su botón a la derecha.
- «Duelo rápido» y «Practicar», alineados abajo del todo.
- Mantener la dirección estética, con creatividad: si algo queda muy rico, puede ser el nuevo estándar.

## Reglas

- Rama propia, `claude/ui-palomar-pc`, sacada de `claude/zen-cray-ztt6fl` (o de `main`, si ya se ha fusionado). PR contra `main`
  solo cuando lo pida el usuario, y preguntando si quiere aviso de novedades. Si la otra rama se fusiona, traer `main`.
- **Reparto:** «El Palomar diseño y bocetos» sigue a la vez con lo pendiente (ahora, el héroe prestado). Suyos: `puente/`,
  `src/core/`, `src/platform/` y los bloques nuevos de la hoja del amigo. De este encargo: cómo se coloca todo en PC. Cambiar
  lo menos posible dentro de los bloques, para no chocar.
- Todo sigue en Beta. Nada de lo que hace cada botón cambia. Textos en `src/textos/{es,en}`; teclado (Escape cierra, foco
  visible) y «menos movimiento».
- Lo decidido se apunta en `docs/palomar.md`.

## Probar

Con el puente en local ([`puente/README.md`](../../puente/README.md)) y
`VITE_PUENTE=ws://localhost:8787 npx vite --port 4174`. `tools/shots/juntos-novedades.mjs` abre tres jugadores inventados
y los hace amigos: sirve de base para las capturas. Mirar 1280 × 720, 1440 × 900 y 1920 × 1080, en español e inglés, con 0, 1 y 40
amigos, y comprobar que en 412 × 860 no cambia nada.
