# Maquetas · la ficha de combate en la interfaz (T2.3)

Para aprobar **antes de programar** (CB7). Todo lo nuevo, solo con Beta; sin Beta, todo como hoy. Las cifras son
las de T2.1 (`combatStats`, rama `claude/combate-t21-ficha`), sacadas con un script para cuatro héroes de nivel 5:
Telmo (guerrero, valiente), Quiteria (maga), Casilda (clériga) y Bruno (pícaro), con su equipo y un arcón de ocho
piezas.

- `index.html`: todas las láminas (autocontenida). Cada lámina sola: `index.html?l=<id>` (p. ej. `?l=a-ficha-mov`).
- Las pantallas son **el DOM del juego de verdad** (con el CSS del juego) sacado de la partida, con lo nuevo encima;
  los números blancos se explican en la página y abajo.
- PNG a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`), `deviceScaleFactor` 1.
- Cómo se rehace: `cifras.ts` → `cifras.json` (las cifras, comprobadas contra `combatStats`; por stderr, el consejo
  de hoy y el de la ficha); `tools/shots/combate-ficha.mjs` (las de hoy); `captura.mjs` (el DOM, con
  `vite preview`); `hacer.mjs` (la página); `fotos.mjs` (los PNG). Instrucciones en la cabecera de cada uno.

## Cómo se ve hoy (con Beta)

| Imagen                                                          | Qué enseña                                                                                       |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `hoy-ficha-*.png` (`hoy-ficha-abajo-mov.png`)                   | Ficha de Telmo: atributos y habilidades de los encargos; nada de la pelea.                       |
| `hoy-equipar-*.png`, `hoy-equipar-bruno-*.png`                  | Al equipar: solo «Combate 20 → 21» (habilidades), aunque la pieza dé defensa y vida en la pelea. |
| `hoy-arcon-*.png`, `hoy-arcon-recuadro-*.png`, `…-recuadro-2-*` | Arcón: chapas CMB/SUP/TRA/ARC y recuadro con «+2 Combate» en un escudo y «se hiere la mitad».    |
| `hoy-consejo-lista-*.png`, `…-lista-ayuda-*`, `…-consejo-ficha-*` | El consejo: marca del cofre en los cuatro; a Telmo le propone el mandoble y a Bruno las ganzúas de sombra (peores en la pelea). |
| `hoy-pelea-inicio-*.png`, `hoy-pelea-*.png`                     | La pelea nueva (Beta): no se ve ni el fallo, ni la esquiva, ni quién pega primero.               |

## Maquetas

| Imagen                | Qué enseña                                                                                                                                                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `a-ficha-*.png`       | **(a)** Ficha de Casilda. 1: bloque «En combate» con ocho cifras (vida, golpe, defensa y lo que quita, ritmo, esquiva, crítico, su habilidad con recarga y lo que cura, primer golpe). 2: la tocada dice de dónde sale («5 de clériga · +2,4 por su Fuerza (6) · +3,6 por su Mente (9)…»; en el móvil, la de Curar con la Mente). 3: ventajas con su efecto y la pieza. 4: bajo cada atributo, a qué sirve (por clase). 5: «En los encargos» encima de las habilidades de siempre. |
| `b-equipar-*.png`     | **(b)** Telmo, cota de anillas → escudo de la torre. 1: frase con lo que gana («Aguanta un 22 % más · pega igual»). 2: solo lo que cambia, antes → después (vida 97 → 99, defensa 5,5 → 6, guardia — → −15 %). 3: lo de los encargos, en pequeño. Las casillas, con DEF/VID. |
| `b2-equipar-*.png`    | **(b)** Bruno, ganzúas de latón → de sombra: sube una cosa y baja otra («Pega un 6 % menos, pero pega el primero»; golpe 10,2 → 9,7 y crítico 27 → 24 % en rojo). En los encargos, Trampas sube.                                                                  |
| `c-arcon-*.png`       | **(c)** Arcón. 1: el recuadro del escudo dice lo que da por su ranura (+3 defensa, +8 vida), sin «Combate». 2: la ventaja en la pelea. 3: lo de los encargos al pie. 4: chapas de pelea en cada casilla (GOL en armas, DEF/VID en el cuerpo, la ventaja en los complementos que la tienen). |
| `c2-arcon-*.png`      | **(c)** Unas ganzúas con emboscada: un complemento con ventaja no da nada más en la pelea.                                                                                                                                                                      |
| `d-consejo-*.png`     | **(d)** Lista de héroes: el cofre solo en quien gana de verdad (Telmo y Bruno) y el aviso con lo que gana: «Hay un escudo mejor en el arcón para Telmo: aguantaría un 22 % más».                                                                                 |
| `d2-consejo-*.png`    | **(d)** Ficha de Bruno: «mejor» en el arma (hacha rúnica) y el cuerpo (coraza +1), y el aviso («aguantaría un 35 % más y pegaría un 14 % más»).                                                                                                                 |
| `e-pelea-*.png`       | **(e)** 1: «¡Falla!» (gris) donde saldría el número. 2: «¡Esquiva!» (azul) sobre quien esquiva. 3 (opcional): escudito junto al número cuando la guardia quita daño.                                                                                            |
| `e2-pelea-*.png`      | **(e)** Al empezar: 1, cartel «¡Bruno se adelanta! Pega el primero (Destreza 10)» (con emboscada: «¡Emboscada! Bruno pega al instante»); 2, el orden del primer golpe sobre cada tarjeta (1º 0,5 s…), los primeros segundos. Vale igual en el visor y el asalto. |

## Decisiones tomadas

- Mismo estilo y piezas que hoy: las cifras de combate usan la rejilla de los atributos, el párrafo de los rasgos
  (`chip-desc`) y las chapas de las casillas; sin arte nuevo.
- «De dónde sale», con palabras y sumas («+3,6 por su Mente (9)»), nunca con la fórmula; la defensa dice el % que
  quita. Esquiva y crítico en %, ritmo en segundos entre golpes.
- Al comparar, una frase (cuánto más aguanta y cuánto más pega, de la ficha) y solo las cifras que cambian, en verde
  o rojo. Lo de los encargos sigue, en pequeño, porque los encargos aún tiran dados.
- Chapas de las casillas: GOL (golpe), DEF, VID, CRÍ, MEN y la ventaja en los complementos que la llevan.
- Las ventajas, con nombre (hoy no lo tienen): Guardia, Suerte, Amparo, Emboscada (ver duda 3).

## Dudas para el usuario

1. **Dónde va «En combate».** (A) Un bloque en la ficha, entre atributos y habilidades (maqueta). (B) Una pestaña
   «Combate» junto a «Ficha» y «Ropa y colores». *Recomiendo A*: se ve junto al equipo y a los atributos que lo
   mueven.
2. **Decimales.** (A) Con un decimal (golpe 14,7, defensa 5,5; maqueta). (B) Enteros. *Recomiendo A*: las piezas
   dan medios puntos (+0,5 de golpe) y con enteros muchas no cambiarían nada a la vista.
3. **Nombres de las ventajas.** Guardia (−15 % de daño), Suerte (+10 % de crítico), **Amparo** (el golpe fuerte quita
   un 40 % menos; hoy sin nombre, y «amuleto» se confunde con la pieza) y Emboscada (pega el primero). ¿Valen?
4. **Con qué compara el consejo del arcón.** (A) Lo que más sube su fuerza en combate (media de cuánto pega y cuánto
   aguanta): el escudo de la torre iría a la maga (+23 %). (B) Según su papel: guerrero y clérigo cuentan más el
   aguantar; pícaro, mago y explorador, el pegar: el escudo va a Telmo (+15 %). En las dos, aviso desde un 5 % (hoy
   avisaba en los cuatro por minucias). Emboscada y amparo no salen en esa cuenta (valen 0 o un tanto fijo).
   *Recomiendo B con 5 %* (la maqueta).
5. **Lo de los encargos** (Combate, Trampas…): (A) se queda, en pequeño, hasta que los encargos se decidan con el
   motor (T4.2; maqueta). (B) Fuera ya con Beta. *Recomiendo A.*
6. **Rasgos ocultos.** `combatStats` cuenta los rasgos aún sin descubrir (un cobarde oculto baja el golpe): enseñar la
   cifra exacta los delata. (A) La ficha enseña la cifra sin los ocultos, como hoy las habilidades. (B) La de verdad.
   *Recomiendo A.*
7. **En la pelea**, ¿cuánto se enseña? *Recomiendo*: «¡Falla!» y «¡Esquiva!» siempre; el orden del primer golpe en
   las tarjetas, los primeros segundos; el cartel solo con emboscada (en cada pelea cansaría); el escudito de la
   guardia, no (ruido).

## Para T2.2 (visto al sacar las cifras; no es de la interfaz)

- El arma da golpe por lo que suben sus bonos, sea la habilidad que sea: una varita de serbal (Arcano 2) le da a un
  guerrero lo mismo que una espada de soldado.
- El arma pesa poco: el mandoble (Combate 3) frente a la espada de soldado son +0,5 de golpe (un 2–3 %).
- Un complemento con ventaja pierde lo demás: para Bruno las ganzúas de sombra son peores en la pelea (−6 %) que las
  de latón.
- La armadura vale más en quien tiene poca vida y defensa: el escudo de la torre sube un 23 % a la maga y un 11 % al
  guerrero (de ahí la duda 4).
- De paso (de antes de Beta): en las casillas de equipo de la ficha, la letra clara sobre fondo de papel se lee mal.
