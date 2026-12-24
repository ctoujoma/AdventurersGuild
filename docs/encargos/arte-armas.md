# Encargo de arte: armas

Para el agente de arte. Aprobado por el usuario (24 dic) como encargo; **los dibujos, con propuesta
antes** de darlos por buenos. Contexto: [`../combate-rumbo.md`](../combate-rumbo.md), «Armas». Los
dibujos de los héroes no se tocan.

- **En la mano** (`WEAPONS`, `src/world/weapons.ts`, apuntando hacia arriba y con su punto de agarre):
  falta la **varita**. El **báculo** usa el dibujo `baston` de hoy; espada, daga, hacha, maza y arco ya
  están.
- **Icono de objeto** (`ItemIcon`, `src/art/itemGrids.ts` y `src/art/items.ts`): faltan **puñal, maza,
  arco y báculo**, con sus rarezas como los de hoy. Que la varita y el báculo no se confundan.
- **Segundo puñal:** lo da la maestría (decidido el 24 de diciembre); sale del mismo dibujo, en la otra
  mano. El explorador va solo con arco.
- **Un dibujo por hilo:** cada arma tiene tres modelos (`src/data/hilos.ts`, 21) y hoy comparten el dibujo de su arma.
  Que se distingan en la casilla del taller. Y las 14 legendarias, el suyo.
