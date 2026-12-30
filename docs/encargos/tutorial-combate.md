# El tutorial del combate: el entrenamiento

**Estado: en el juego (30 dic, con Beta).** Aprobado por el usuario el 29 dic («Vale todo lo propuesto»).

## Lo que pidió

> «podriamos hacer que haya algun tutorial del nuevo combate?? […] o donde se explique el combate con las notas de
> fausto..» · «debe ser en otro entorno que no sea en un combate que le toque jugar al jugador por sus cosas en marcha»

## Cómo es

- Tres amigos de Fausto contra tres **muñecos de paja con ruedas**, de día, en el prado de detrás de la taberna. Seis
  pasos: elegir blanco, el especial, parar un golpe, la ficha (dejar el dedo), arrastrar a otro rival y acabarla. En cada
  uno la pelea se para del todo hasta que se hace; se puede saltar y repetir, y **no toca la partida**.
- **Cuándo sale:** solo, justo antes de la primera pelea que se vaya a jugar (jefe, expedición, emboscada o asalto); al
  acabar o saltarlo, empieza la suya. Una vez por navegador, también
  a quien ya jugaba. Sin aviso de novedades por ahora (usuario, 30 dic).
- **Para repetirlo:** Guía del gremio › «El combate», ocho tarjetas para releer que acaban en «Entrenar».
- **El arma del muñeco** (usuario, 30 dic): el saco de arena parecía una bola; ahora, un **palo largo** con la punta
  acolchada. Y los brazos, por detrás del cuerpo: el listón que le cruzaba el pecho le chirriaba.

## Dónde está

- `src/core/entreno.ts`: la pelea, y cuándo toca (`tocaEntreno`). `src/art/estafermo.ts`: el muñeco (`muneco_paja` en
  `src/data/enemigos.ts`).
- `src/ui/Entreno.tsx`: los pasos y las notas. Para la pelea con la propiedad `tutor` de `BossFight` (el ritmo, qué
  órdenes valen y una mirada por cuadro): solo en directo y sin nadie al otro lado, **nunca en un duelo**.
- En `src/ui/App.tsx`: `antesEntrena` (antes de una pelea) y `entrena` (desde la guía o el aviso).
- Textos: `entreno` en `peleas.yaml`, `combate` en `guias.yaml` y `entreno` en `novedades.yaml` (es y en).
- Fotos del aviso y de la guía: `tools/shots/entreno-novedades.mjs`.

## Lo que queda

- Que el usuario lo pruebe en un móvil de verdad.
- **Al llegar la Beta a todos:** un solo aviso del combate nuevo que invite a entrenar; los demás del combate quedan en la
  Guía del gremio. El de invitar a entrenar ya está hecho (`AVISO_ENTRENO`, con su foto y sus
  textos): falta ponerlo en `AVISOS`. Enseñárselo al usuario antes.
