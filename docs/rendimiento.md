# Rendimiento con la taberna grande

Los probadores con 20 héroes o más esperaban más de 10 segundos en el móvil para abrir un menú
(diciembre de 2026). Medido con una partida de 34 héroes y el procesador frenado ×6 (cómo repetirlo:
[`tools/shots/README.md`](../tools/shots/README.md), punto 9b).

## Qué pasaba y qué se hizo

- **Buscar el mejor grupo para cada encargo** (`suggestParty`): probaba todos los grupos de hasta
  cuatro, y con 34 héroes son decenas de miles por encargo. Se hacía al abrir el tablón y cada vez que
  cambiaba quién está libre. Ahora se prueban los mismos grupos con cuentas ya preparadas
  (`partyScorer`, en `core/resolve.ts`). Un test compara el resultado con el de antes.
- **La defensa del gremio** (`holdOdds`): simulaba diez asaltos enteros en cada repintado del panel,
  cuatro veces por segundo. Ahora se cuenta una vez, de asalto en asalto y sin parar la pantalla
  (`ui/useDefense.ts`), y solo se repite si cambia algo que cuente.
- **Las luces**: cada píxel miraba todos los focos a la vista (unos 100). Ahora hay una rejilla y cada
  píxel mira solo los que le llegan (`world/rooms/lightGrid.ts`). La imagen es la misma.
- **El mapa, la primera vez**: menos cuentas por píxel (`art/mapTerrain.ts`, `art/mapColor.ts`), con
  el mismo dibujo, y se prepara durante la carga (`ui/mapAhead.ts`, `art/paced.ts`). La niebla se guarda entre una
  vez y la siguiente.
- **El arranque**: montar la escena tenía el móvil entre 12 y 16 segundos en negro. Ahora sale
  enseguida una pantalla de carga (en `index.html`; la quita `ui/loader.ts`), y pintar los búferes
  (`PixelBuffer.rect`) cuesta menos: unos 4 segundos menos hasta el logo.
- **El fondo, como imagen**: el cielo, las nubes, los montes, el bosque y el lago, y los dos dibujos
  del mapa, van ya pintados en `src/assets/fondo.webp` (906 KB, sin pérdida: sale idéntico). Era casi
  la mitad del arranque. **Al cambiar su dibujo: `npm run fondo`** (un test avisa si no está al día).
  Sin la hoja, se pinta como antes. Código: `world/rooms/fondo.ts`.
- **La carga, con consejos** (`textos/*/carga.yaml`): cinco al azar que se turnan. Todo el trabajo va
  ahí; el logo y el título ya no preparan nada.
- **Límite de fotogramas** (`platform/frames.ts`, Ajustes › Rendimiento): 60 o 30 por segundo, en la
  taberna y en las peleas. En una pantalla de 120 Hz se pintaba el doble.
- **Con una partida de verdad** (la de un tester: día 284, 61 héroes, 61 de servicio, 34 salas y 52
  objetos en el arcón), Héroes aún tardaba de 3 a 8 s con ×6: el consejo de equipo, que es el mismo
  para toda la casa, se hacía entero por cada fila y en cada repintado. Ahora se hace una vez y vale
  mientras no cambien los héroes ni el arcón (`ui/gearHint.ts`): 0,5 s. Y el reloj ya no copia la
  partida entera en cada paso si hay heridos (`healFor`). La de `taberna-grande.ts` no lo enseñaba:
  su arcón va casi vacío.
- **Las obras** (usuario, 26 dic: construir o mover una sala congelaba el móvil unos segundos). Con la
  partida de un tester (30 salas) y ×6, cada obra paraba la pantalla de 4,5 a 5 s; ahora, cerca de 1 s:
  - La caché de dibujos (`world/rooms/memo.ts`) tiene un tope y esa taberna no cabía: se echaba y se
    repintaba **todo** en cada obra (615 dibujos). Ahora lo que usan los dos últimos montajes no se
    echa nunca (`memoRound`): rehacer la escena, de 3,9 a 0,8 s; deshacer, de 4,2 a 0,45.
  - La tierra bajo el edificio, si no cambia, no se vuelve a subir a la gráfica (`cutOf`).
  - La vista desde fuera (1,5 s de golpe tras cada obra) espera a salir de las obras y se hace a
    ratos (`outsideSteps`, `coverIdle`).
  - Desde la fase 5 de [`carga-progresiva.md`](carga-progresiva.md), el edificio entero se monta a trozos.
  - La tarjeta que vuela al cajón va con `transform` y sale antes de rehacer la escena (`flyCard.ts`,
    `works.ts`): se mueve aunque el juego esté ocupado.

- **Moverse por la taberna** (usuario, 27 dic: nunca ha ido fluido en su móvil). Con la partida del
  tester y ×6, el procesador dedicaba a cada fotograma 85 ms de cerca y 328 de lejos moviendo la cámara;
  ahora 50 y 121. Con la misma imagen (comparada píxel a píxel, con lluvia, con nieve y de noche):
  - El cielo y las chispas van en lienzos aparte, debajo y encima del de la escena, que es transparente
    donde se ve el cielo (`skyCanvas` y `top` en `RoomScene`; `.scene-lamina`). Antes se mandaban enteros
    a la gráfica en cada fotograma. **Lo que sume luz tiene que usar `LUZ_SUMADA`** (`gl.ts`), no el
    `AdditiveBlending` de three.js, que dejaría un borde negro sobre el cielo.
  - Lo de delante se pinta primero (`setOpaqueSort`): lo tapado ya no se alumbra. De lejos, casi un 30 %
    menos de gráfica, y el Palomar, que añadía un 15–20 % estando casi todo detrás de la taberna, ya no
    pesa cuando lo tapa ella.
  - En la pantalla de carga se mandan a la gráfica los dibujos de toda la taberna (`calienta`): antes iba
    cada uno la primera vez que salía en la vista, y explorar daba tirones.
- **La pestaña Equipo** con Beta, de 5 s a 0,75 con ×6: cada pieza contaba sus cifras de pelea cuatro
  veces y pintaba sus iconos con un rectángulo por píxel. Ahora se cuentan una vez (`piezaDa`), cada
  icono son tres trazos (`PixIcon`) y las casillas que no caben en la pantalla se montan después
  (`ItemGrid`).
- **Modo rendimiento** (Ajustes › Rendimiento; antes «Pocas luces», y quien la tenía sigue con él): las
  tres luces grandes de cada sala (`pocasLuces`), el relieve sin sombras (`uMarch`), dos tercios de
  resolución de lejos (`LITE_RES`) y otro tanto al mover la cámara si sirve (`world/soltura.ts`), sin charcos ni salpicaduras y sin desenfoque en los paneles
  (`.ligero`). La gráfica trabaja la mitad de cerca y un tercio de lejos. Si la taberna va por debajo de
  22 fotogramas un buen rato, se propone una vez (`platform/vigia.ts`).

- **Toda la gente a la vista** (usuario, 28 dic). La escena dibujaba a 30 como mucho; el tester tiene 110
  en casa (día 303, 36 salas) y su salón salía vacío. Con ×6, un fotograma cuesta casi lo mismo con 30
  que con 110 (de cerca, 27 y 32 ms; la gráfica, igual). Lo que cuesta es hacer cada dibujo: 35 ms y
  1 MB. Por eso salen 30 de golpe y los demás de uno en uno (`Crowd.trae`, cada `TRAE_CADA`; todos, en
  unos 25 s). En modo rendimiento, 60 como mucho (`TOPE_LIGERO`), por la memoria.

**Si se toca `estimate` o `canSend`, hay que tocar también `partyScorer`** (el test avisa).

## Lo que queda

- **El arranque**: de 15,8 a 11,8 s con ×6 y 34 héroes. Lo que queda es montar la taberna: salas,
  terreno, fachada y gente. Repartirlo en trozos dejaría poner una barra que avance de verdad.
- **Un logo de carga más entretenido** que la jarra quieta (idea del usuario, para más adelante; en
  `index.html`, y animado solo con `transform` y `opacity`, o se para con el procesador ocupado).
- **El historial de los héroes no tiene límite**: en esa partida es más de la mitad de lo guardado
  (0,55 de 0,96 MB). Aún no se nota al jugar, pero crece con los días.
- La escena hace unos 400 dibujos por fotograma de cerca y 1700 de lejos.
  Juntarlos es lo que más fluidez daría ya, y es una obra grande.
- Con un panel abierto, la escena de detrás se sigue pintando a todo ritmo. Bajarla a la mitad daría
  aire a los menús, pero se notaría algo en lo que asoma.
