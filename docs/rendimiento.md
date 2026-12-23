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
  el mismo dibujo, y se adelanta a ratos mientras salen el logo y el título (`ui/mapAhead.ts`,
  `art/paced.ts`). Si se abre antes de acabar, se hace lo que falte. La niebla se guarda entre una
  vez y la siguiente.
- **El arranque**: montar la escena tenía el móvil entre 12 y 16 segundos en negro. Ahora sale
  enseguida una pantalla de carga (en `index.html`; la quita `ui/loader.ts`), y pintar los búferes
  (`PixelBuffer.rect`) cuesta menos: unos 4 segundos menos hasta el logo.

**Si se toca `estimate` o `canSend`, hay que tocar también `partyScorer`** (el test avisa).

## Lo que queda

- **El arranque sigue siendo largo** (14 s con ×6): se pintan de golpe el cielo y los montes de fondo,
  el terreno, la fachada y todas las salas. Se puede repartir o guardar ya pintado.
- En cada fotograma se sube a la gráfica la lámina de delante (chispas, humo, barras): un tercio de lo
  que gasta el procesador en la escena.
- Con un panel abierto, la escena de detrás se sigue pintando a todo ritmo. Bajarla a la mitad daría
  aire a los menús, pero se notaría algo en lo que asoma.
