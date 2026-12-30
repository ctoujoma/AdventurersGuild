# Encargo: la «Guía del gremio», un sitio para repasar todo lo que explica el juego

**Estado (29 dic): hecho, con aviso de novedades (`guia`). En PR.**
Página donde decidió: https://claude.ai/artifact/5EzPgqPAnqYZsWTBePoJqu

## Lo que pidió el usuario

> «hay varios tutoriales, […] revisarlos todos y ver que se puedan acceder a ellos una vez completados. es un juego
> complejo con mucha info»

> «el tutorial del inicio es un poco complicado de repetir porque la taberna habrá cambiado en otros momentos, podemos
> buscar otros recursos como explicarlo en un slideshow con las cosas que se explicaban ahí, como los trabajadores, las
> salas, y lo que pueda faltar para alguien nuevo»

## Lo decidido (usuario, 29 dic)

- **Nombre:** «Guía del gremio». Se abre desde el Gremio, el engranaje y Ajustes.
- **Para alguien nuevo:** «Los primeros días» (9) y «El día a día» (7). Habla el juego, como en las otras guías.
- **Tres guías más, solo con Beta:** talleres y Templar, habilidades y El Roble, El Palomar y las visitas. Las guías se
  ven siempre, aunque aún no se tenga lo que cuentan.
- **Al acabar o saltar el tutorial,** una frase dice dónde está la guía.
- **Notas de Fausto:** «en algún submenú, solo para curiosos, que marque las leídas y las no leídas». Al volver a
  recibirlas, las atrasadas no saltan; solo salen las que aún no les había tocado. Si no queda ninguna, no hay botón.
- **Novedades:** las 27 que aún enseñan algo, con marca de leído y sin leer.
- **Al día:** «Excava», el glosario (que pasa de Ajustes a la guía) y las capturas de obras y expediciones.

## Cómo está hecho

- `src/ui/GuiaGremio.tsx`: la lista y sus tres apartados (novedades, glosario y notas). Las tarjetas, `GuideCards.tsx`.
- **Añadir una guía** (la de combate la pone el orquestador del combate, con la pelea-tutorial): sus tarjetas en
  `GUIDES` y su sitio en `GUIDE_GROUPS` (`src/data/guides.ts`); si es de Beta, también en `GUIDES_BETA`; sus textos en
  `guias.yaml`, con `nombre` y `lema`. `guides.test.ts` comprueba que no falte nada.
- **Leer no cambia la partida:** solo marca lo leído. `tipRead` apunta la nota en `tips` sin entregar la carta del
  cronista (eso lo hace `tip`, al cerrarla en la taberna).
- **Notas apagadas:** `'*'` en `tips`. `tipsOn` lo quita y guarda en `tipsCalladas` las que habrían salido mientras
  tanto (`tipsAtrasadas`). Una nota nueva con un momento que se pasa lleva `pasada` en `src/ui/tips.ts`.
- **Novedades:** `avisosGuia` da los avisos con su `when`, así que los de algo que aún no se ha abierto (obras,
  expediciones, plantas de El Palomar) llegan con ello. `viejo: true` saca uno de la lista. La marca de leído es la del
  dispositivo (`jarro:novedades-vistas`): una partida nueva los da todos por vistos y no serviría.
- **Escape y «atrás»** dan un paso: la tarjeta, el apartado, la guía (`atras`).
- **Capturas:** `tools/shots/guia-nuevos.mjs` (las dos de alguien nuevo) y `tools/shots/guia.mjs` (obras y
  expediciones). Las de Beta usan las imágenes de sus avisos de novedades. Son en español en los dos idiomas.
- **El «?» de las pantallas** (pedido por el usuario, 30 dic): `GuiaLink.tsx` abre la guía en su tarjeta, encima y sin
  cerrar nada; al cerrarla (×, fuera, Escape o «atrás») se vuelve a donde se estaba. A qué tarjeta va cada una está en
  `ENLACES` (`src/data/guides.ts`). Los paneles y las hojas lo ponen con `guia` en `Panel` y `SheetBar`; el resto, con
  `<GuiaLink a="…" />` (o `texto`, dentro de una explicación más corta, como la de los iconos del equipo). **Una
  pantalla nueva que salga en la guía lleva el suyo.** No sale en el tutorial ni, si su guía es de Beta, sin Beta.
- **Una tarjeta en varias guías** (el triángulo de las armas): `de` dice de qué guía salen sus textos.
