# Encargo (arte): intención y respuesta en la pelea (borrador)

> **Estado:** borrador de T3.3, pendiente de que el usuario apruebe las maquetas
> ([`../maquetas/combate-intenciones/`](../maquetas/combate-intenciones/README.md)). No empieces
> hasta que el agente principal lo dé por bueno; lo que cambie en las dudas cambia esta lista.

Para el agente de arte. Antes, lee [`../../CLAUDE.md`](../../CLAUDE.md),
[`../plan-arte.md`](../plan-arte.md), [`../enemigos.md`](../enemigos.md) y §3.2, §3.5 y §6 de
[`../propuesta-combate.md`](../propuesta-combate.md). Las maquetas llevan iconos, telegrafías y
poses **provisionales** pintados a mano (`lamina.js`): sirven de medida y de idea, no de modelo.
No dibujes enemigos ni héroes nuevos: solo lo que la pelea necesita para avisar y responder.

Todo vale para el **visor** (`world/visor/`, donde pelearán también los jefes, T3.4) y, mientras
exista, la arena de los jefes (`world/battle.ts`). Los iconos van en la interfaz (barra de
enemigos y tarjetas) y sobre el enemigo en la escena.

**Dónde está lo provisional (T3.3, pintado en código):** los iconos (mapas de píxeles) y los
colores de familia en `src/art/intenciones.ts`; su anillo de 8 trozos en `src/ui/PixIcon.tsx`;
las telegrafías del suelo (zona, línea, arco, runas), la diana, los aros del héroe elegido y el
efecto de invocar en `src/world/intenciones.ts`. Lo que pintes sustituye a eso sin tocar la
interfaz: mismos nombres de icono (`IconId`) y mismas funciones de dibujo.

## 1. Iconos de intención (prioridad alta)

Uno por intención, legibles a 12–16 px y con dos tamaños (barra y escena). El color lo pone la
familia (el del botón que la para), así que dibuja la forma en claro sobre oscuro y deja el tinte
al código, o entrega uno por color:

- naranja, **a uno**: carga, agarre, a por el débil, tiro (arquero), zarpazo;
- azul, **área y barrera**: barrido, aliento, lluvia de ceniza, Lamento, barrera;
- violeta, **se corta**: conjuro, cura (venda), invocar;
- verde: veneno; amarillo: huir con botín (bolsa); rojo: furia; gris: golpe normal;
- de fase: vuelo (alas), y el estado **roto** de cualquier icono (gris, partido).

El anillo de la cuenta atrás (8 trozos, el último latiendo) puede ser de código; si lo dibujas,
que case con el marco del icono.

## 2. Iconos de ataque y respuesta (prioridad alta)

Para los botones de las tarjetas: **Interponerse** (guerrero), **Esquivar** (pícaro), **Escudo
arcano** (maga), **Purificar** (clérigo), **Tiro certero / Marcar** (explorador) y los ataques de
hoy (Provocar, Bola de fuego, Curar, Puñalada, Andanada…), más **Contraataque** (crítico).
Mírate los de `ui/` que ya hay para el tamaño y el trazo.

## 3. Telegrafía en el suelo (prioridad alta)

Tramada al píxel de la escena, sin transparencias, siempre en rojo (duda 1 de las maquetas):

- **zona** de área que se llena de fuera adentro (varios fotogramas);
- **línea de carga** del enemigo a su blanco, con flechas que avanzan, y la **diana** a los pies;
- **arco de puntos** del tiro, del arquero a su blanco;
- **círculo de runas** bajo quien lanza un conjuro o una cura, con las runas encendiéndose;
- **aros** en el suelo: blanco posible y blanco elegido (al tocar a un héroe).

## 4. Efectos de la respuesta (prioridad media)

- chispa de **parada** (la carga contra Interponerse) y el **círculo que se rompe** al cortar;
- el enemigo **aturdido** un momento (estrellas o similar, corto);
- burbuja del **Escudo arcano** sobre el grupo; destello de **Purificar**; la marca de
  **Marcar** sobre el que huye.

## 5. Poses nuevas (prioridad media)

- héroes: guerrero **en guardia / interponiéndose** (escudo delante del aliado), pícaro
  **esquivando**, maga **con el escudo arcano**, clérigo **purificando**, explorador **apuntando**
  (tiro certero);
- enemigos: un **amago** (windup) que se reconozca por intención (la carga se agacha, el arquero
  tensa el arco, el cabecilla se venda, la ganzúa agarra la bolsa); la dragona de las ruinas **en
  vuelo** con su sombra (fase 2);
- bandidos: que los cuatro tipos se distingan de un vistazo (matón, arquero con arco, ganzúa con
  bolsa, cabecilla), sobre el dibujo de la tira (`contrabandistaArt`).

## 6. La nota de la primera vez (prioridad baja)

El retrato de Fausto (la voz del tutorial) para la nota que sale la primera vez de cada
intención, si no sirve uno que ya haya.

## Forma de trabajar

Un PR por punto, contra `main`, con capturas a 1280 × 760 y 420 × 860 (en el visor:
`tools/visor-png.ts`). No cambies reglas del juego. La interfaz (barra, tarjetas, leyenda) la
programa el agente de combate (T3.3, segunda parte): entrega los dibujos donde se usan
(`art/`) y dile cómo se llaman.
