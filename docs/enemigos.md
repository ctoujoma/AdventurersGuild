# Enemigos de las expediciones: cómo se hacen

Lo aprendido con sierra (#237), para retomarlo en otro rumbo. El estado y el plan están en
[`plan-arte.md`](plan-arte.md).

Glosario de todos los enemigos y jefes, con sus animaciones y dónde salen: [`glosario-enemigos.html`](glosario-enemigos.html)
(se regenera con `node tools/textos/esbuild.mjs tools/glosario-enemigos.ts glosario docs/glosario-enemigos.html`
al cambiar un enemigo).

## Flujo

1. El usuario trae una hoja por enemigo, hecha con otra IA. Funciona mejor así: fondo liso, de perfil
   mirando a la derecha y las poses en fila. Si una pose está mal (por ejemplo, el garrote cogido
   del revés), se descarta; no se arregla.
2. Se calca con `tools/bocetos/enemigos/calco3.py` y un guion por rumbo (`sierra_calco.py`
   sirve de modelo). Luego `a_ts.py` regenera `src/art/expCalcos.ts`, que no se edita a mano.
   Los JSON intermedios no van a git; `de_ts.py` saca los del bosque del `.ts`.
3. Se le asignan las poses en `src/art/expFoes.ts` con `calcoArt(kind, what, poses, big, seq, fade)`.
4. Se revisa con GIFs (`tools/enemigos-gif.ts`: quieto, ataque, herido y muerte) y con capturas del
   visor (`tools/visor-pelea.ts <carpeta> <rumbo>`, que también saca el guardián y el final al ganar).
   El usuario ve los GIF antes de fusionar.

## Taller de enemigos (retoques a mano)

El usuario retoca píxeles de los calcos en el artefacto «Taller de enemigos»
(https://claude.ai/artifact/6LWnstUbbsM9f2qKTeKtmf, slug `2b372f2c-ee19-4084-af97-a3830437ba2a`):
elige enemigo y fotograma, pinta con su paleta (puede añadir colores al final, hasta 36) y ve la
animación. También cambia las secuencias (qué fotogramas forman quieto, carga, golpe, herido y
caída, y en qué orden) y crea fotogramas nuevos (duplicados o en blanco), que van al final. Lo guardado va a la base del artefacto: colección `cambios` (doc `<enemigo>__<n>`:
`enemigo`, `fotograma`, `filas` en el formato de `expCalcos.ts`; los nuevos, con el número siguiente
al último), `rampas` (`enemigo`, `ramp`) y `anims` (`enemigo`, `seq`: todas sus secuencias).

- **Aplicar** («aplica los cambios del taller de enemigos»): leer las tres colecciones (`db_list`),
  juntarlas en `{ cambios: [...], rampas: [...], anims: [...] }` y
  `node tools/textos/esbuild.mjs tools/taller-enemigos.ts taller aplica <cambios.json>`, que reescribe
  `src/art/expCalcos.ts` (comprueba anchos y colores) y el objeto `seq` de cada `calcoArt` de ese
  calco en `src/art/expFoes.ts` (todas las llamadas con las mismas secuencias: el lobo del bosque y
  el de la sierra; los dos dragones comparten la de `dragonArt`). Los comentarios dentro de ese
  objeto se pierden: reponer los que sigan valiendo. Las poses sueltas (`pose`) no cambian. Enseñar el antes y el después (GIF) y, una vez
  fusionado, borrar de la base lo aplicado para que el taller parta del juego.
- **Enemigo nuevo o calco rehecho:** regenerar los datos del taller con
  `node tools/textos/esbuild.mjs tools/taller-enemigos.ts taller datos datos.json` y publicarlos como
  `datos.json` del artefacto (sin tocar su `index.html`). El nombre que se ve sale de `NAMES` en el
  `index.html`; si falta, el de la clave.
- Un retoque vale para todos los enemigos que salen de ese calco (el lobo gris de la sierra, las
  capas del contrabandista…). Si un calco se rehace desde su hoja (`a_ts.py`), se pierden los
  retoques: volver a aplicarlos o rehacerlos.

## Calco directo de hojas con transparencia (`encoge.py`)

- **`directo`** (contrabandista, culebra): de la hoja al tamaño del juego sin pasar por el calco
  grande, promediando con la transparencia premultiplicada. La rejilla se ancla en los pies de cada
  fotograma, así lo que no se mueve sale igual en todos (si no, un fotograma sale un píxel más
  delgado que otro). `borde`: contorno con el tono más oscuro (al promediar se pierde la línea fina),
  salvo lo muy claro (estelas, agua). `ojo`: un píxel de color en el centro del ojo de la hoja.
- **`encoge`**: lo mismo desde un calco grande (ahogado, esqueleto, trol).
- **Quietos que cambian de ancho en la hoja:** respirar con los que casan y uno sintético (una fila
  menos en el pecho), no con todos.
- **Colores de un mismo dibujo:** `calcoArt(..., { ramp })` cambiando solo una familia de color (la
  capa del contrabandista) y `ExpFoe.looks` para que cada uno del grupo lleve uno.

## Por código (`src/art/bichos.ts`)

Murciélago, avispa y espectro (tres colores cada uno). Orco no hay: el usuario prefiere usar los trasgos. Página:
«Enemigos nuevos: a decidir», https://claude.ai/artifact/JgummXX5NJaSes3Ego2tB5. Ya salen en los encargos y las expediciones. Colores: murciélago pardo (en la sierra,
ceniciento), avispa amarilla (en las marismas, verdosa); el rojizo y la naranja son sus acechadores, uno por grupo
(`art/acechadores.ts`). El espectro, verdemar o gris al azar (brujo: su lamento); el violeta es otro tipo, tirador: desde 6 días va detrás del
normal y pega con el rayo de los conjuros (`FoeArt.rayo`). Mientras pelean con un espectro el cielo se nubla poco a poco y luego
escampa (`espectral`, `visor/escena.ts`), con el techo de nubarrones del visor (`Nubes.drawTecho`, `visor/cielo.ts`: los de la
taberna), que también sale con lluvia, nieve y tormenta. Lo que dijo el usuario:

- **Murciélago:** vale. Bosque y ruinas; solo de noche, al anochecer y al amanecer (nunca a pleno sol) o al entrar
  en cuevas. Cuevas (las hace
  el agente de combate): una cada ~7 días de marcha, en los cuatro rumbos y de dos tipos: con tirada (si sale mal,
  murciélagos o, solo en bosque y sierra, lobos; en la sierra, los grises) y de combate y botín, con murciélagos.
- **Avispa:** vale. Bosque, sierra y marismas.
- **Espectro:** vale. Sierra, marismas y ruinas. Ni brazos ni manos: zarpas sueltas de tres garfios (`GARRAS`);
  cuanto más realista la mano, menos le gustó.


- Mismo contrato que los calcados. `bola` da volumen, `pieza` separa con contorno oscuro y cada pose
  es una llamada con sus ángulos y su sitio.
- **Los que vuelan** llevan la altura en el dibujo (aire por debajo): la sombra del visor ya queda
  separada en el suelo. `FoeArt.vuela` dice a cuántos fps aletea, quieto y al andar (`foeFrame`).
- Capturas: `tools/bichos-hoja.ts` (todos los fotogramas), `tools/bichos-visor.ts` (pelea de día y de
  noche) y `tools/bichos-pagina.ts` (los datos de la página).

### Qué falta (31 de diciembre)

- **Guardianes:** todos los rumbos tienen tres, pero no igual de variados. El bosque es el más flojo: dos
  jabalíes y el lobo enorme crecido. En la sierra y las ruinas, uno de los tres es el mismo gigante crecido.
- **Corrientes:** las ruinas tienen 6 (la mitad, repetidos de otros rumbos); bosque y sierra, 7; marismas, 9.
- **Encargos cuyo texto no casa con quien sale:** «una bruja del pantano» y «un brujo de feria» (salen
  saqueadores), «un antiguo guardián» (esqueletos). Las arañas y los limos solo salen en encargos.
- **Sesenta y nueve nuevos, dibujados y animados a prueba** (el usuario: «haz libremente todas tus propuestas y más»,
  «¿puedes crear bastantes más?» y «otra tanda extensa»). El juego aún no los usa: decide uno a uno en
  [«Enemigos nuevos por decidir»](https://claude.ai/artifact/SarBMMBjhG4iJMuGPuJnQi) (colección `decisiones`, un
  documento por enemigo: `voto` y `nota`).
  - **Primera tanda, guardianes** (`src/art/guardianesNuevos.ts`): el Astado (bosque), la Lechuza del Ventisquero
    (sierra), el Sapo Abuelo (marismas) y la Campana Rota (ruinas).
  - **Primera tanda, corrientes** (`src/art/bichosNuevos.ts`): bruja del pantano, mímico, fuego fatuo, seta
    brincadora, canto rodante y armadura hueca.
  - **Segunda tanda** (`src/art/nuevos/`, uno por fichero; la cabecera dice rumbo, aviso y muerte). Guardianes: el
    Tocón Rey (bosque), el Gusano de la Veta (sierra), el Barquero y el Cangrejo Naufragio (marismas) y la Gran
    Lámpara (ruinas). Corrientes: espejo hambriento, kobold velero, cerrojo andante, babosa ácida, erizo zarza,
    espantapájaros, tragahéroes, grimorio mordedor, gárgola de canalón, carnero peñasco, duende carámbano, títere sin
    dueño, tótem parlanchín, pez farolero y urraca remedona. Todos los corrientes tienen dos o tres colores.
  - **Tercera tanda** (también en `src/art/nuevos/`; el usuario: «no abandonemos la temática RPG de fantasía» y «en los
    guardianes, dos o tres ataques»). Guardianes: la Tejedora, el Descabezado, la Reina Polilla y el Licántropo (bosque);
    el Mamut, el Coloso de Lava, la Mantícora y el Fénix (sierra); la Hidra, el Kraken y la Gorgona (marismas); el
    Minotauro, el Liche, el Ojo del Sello y Cerbero (ruinas). Corrientes: jinete de huargo, mandrágora, escarabajo y hada espina (bosque); arpía, yeti, guiverno,
    salamandra, cocatriz, tres elementales y topo zapador (sierra); sabueso negro, lagarto lancero, necrófago, medusa y
    quelpi (marismas); momia, cubo, diablillo, ciempiés, escorpión, rata alquimista, arquero de hueso y cultista (ruinas).
  - **Varios ataques** (`FoeArt.ataques`: clave, aviso y golpe): se suman al de siempre, que sigue en `seq`. Los tienen
    todos los guardianes nuevos (los de las dos primeras tandas, en `src/art/guardianesMas.ts` o en su fichero). El
    combate aún no los lee: es cosa del agente de combate. `que` es una clave sin tildes (`lluvia-de-brasas`): el nombre
    que se vea en el juego irá en `src/textos/`; el de la página está en `tools/nuevos-pagina.ts`.
  - **Ataques nuevos para los doce guardianes del juego** (`src/art/ataquesGuardianes.ts`): tres para cada uno, doblando
    su propio dibujo, sin repintar el cuerpo. Van en la última sección de la página y se deciden igual.
  - **Tamaños:** los guardianes miden de 55 a 85 px; los corrientes, de 20 a 50. Si uno sale grande, no se reduce la
    imagen: se dibuja a escala (`Talla` con `k`, o un `Encogido` de `src/art/pinceles.ts`), que encoge las formas y deja
    el contorno en un píxel. Los efectos que se pinten encima van en las medidas del dibujo.
  - **Que no se note que van por piezas** (queja del usuario): desde la segunda tanda se dibujan con `Talla`
    (`src/art/talla.ts`), que junta toda la luz en un lienzo y pone el color y el contorno de una vez. Las partes se
    funden (`masa` con varios bultos) o se sueldan a lo que ya hay (`une: junta(sitio, radio)`). Cada paso es una lista de
    cambios sobre la pose quieta (`posa`), y los intermedios salen solos (`hacia`, `entre`).
  - **Para reutilizar:** alas, patas, garras, zarpas y calaveras en `src/art/nuevos/partes.ts`; tajos, polvo, rayos, ondas,
    estacas y círculos en `src/art/efectos.ts`; poses nuevas de un dibujo ya hecho (girar, estirar o inclinar una zona)
    en `src/art/cuadros.ts`, y un lienzo mayor para los ataques en `src/art/hoja.ts`.
  - Los pinceles comunes están en `src/art/pinceles.ts` y `src/art/nuevos/comun.ts`. Hojas de fotogramas:
    `tools/nuevos-hoja.ts`; datos de la página (tiras y peleas de día y de noche): `tools/nuevos-pagina.ts`.
  - Al acabar de decidir: borrar los descartados, retocar los que lo pidan y dejar los buenos al agente de combate.

## Calco (`calco3.py`)

- **`k`:** cuántos píxeles de la referencia caben en un píxel del juego. Se elige por el tamaño final;
  la búsqueda de rejilla no es fiable con estas hojas.
- **Tamaños de referencia:** un héroe mide unos 22 px. Una alimaña, unos 16 px de alto; el gigante,
  unos 42; el dragón, unos 55.
- **`n` colores:** salen por k-medias para toda la criatura. Como mucho caben 36 colores por calco,
  contando los bordes oscurecidos.
- **`split`:** separa las familias de color (la sanguijuela verde y roja) para que no salgan medias
  marrones.
- **`lift`:** aclara los tonos medios. `edge` oscurece el borde: con figuras finas, súbelo
  (0,6–0,7) o quedan negras.
- **`acc`:** guarda los detalles pequeños, como los ojos rojos, con un predicado sobre los píxeles.
  Los ojos de estas hojas son de un rojo apagado: R > G+25 y R > B+8.
- **`drop`:** quita píxeles, como las sombras grises. Ojo: puede comerse los brillos de figuras
  oscuras.
- **Cajas de varias hojas:** una caja puede ser `(imagen, x0, y0, x1, y1, k)`, para usar otra hoja
  con la misma paleta (la muerte del dragón).
- **`feet=True`:** alinea todos los fotogramas por los pies (el centro de las 3 filas de abajo), no
  por la izquierda. Sin esto, la figura baila al cambiar de pose. Una variante sintética de un
  fotograma debe usar la alineación de su original.

## Animación

- **`FoeArt.seq`:** varios fotogramas por pose (`idle`, `windup`, `strike`, `hurt`, `down`). Quieto
  se reproduce en bucle a 5 fps. La carga, el golpe, el daño y la caída avanzan con la fase del
  turno (`foeFrame` en `visor/gente.ts`).
- **Mezclar dibujos de poses distintas** dentro de una misma acción hace parpadear la figura (el chorro del dragón
  en dos ángulos, el «recoger el garrote»). Es mejor repetir un fotograma, o hacer una variante sintética
  que no mueva el cuerpo (la llama que titila), que meter uno que no casa.
- **Rellenar huecos de la hoja:**
  - respirar: el fotograma quieto con una fila menos a la altura del pecho;
  - titilar: el mismo dibujo con el borde comido en tramado;
  - desaparecer: `fade` pasos de tramado Bayer al final de la muerte.
  - Nada de opacidad: no encaja con el pixel art.
- **Embestida:** los que traen el golpe dibujado no se mueven 3 px hacia delante, porque ya se echan
  adelante en el dibujo.

## En el visor (estándar para todos los rumbos)

- **La pelea, tal cual fue** (usuario, 28 de noviembre): el visor y «Ver la pelea» repiten la pelea de
  verdad (`visor/replay.ts`: `Combat` con el `sim.setup` que guarda el diario). Cada uno pega
  cuando pegó, a quien pegó y lo que quitó (las cifras son las de verdad; críticos en amarillo,
  curas en verde); el golpe fuerte del jefe tiembla; cae quien cayó, con el golpe que le tumba, y
  los héroes caídos quedan tendidos.
  - En directo, la pelea cabe en su hora del camino (va más deprisa si duró más de 12 s); al
    repetirla, a su paso, con botón de velocidad (×1, ×2, ×4) y «Al final».
  - Si el motor y el dibujo no cuentan los mismos enemigos (la manada de tres lobos es una unidad;
    los esbirros del ahogado no se dibujan), la vida de todos se reparte entre los muñecos: cada
    uno cae con el golpe que se lleva su parte. Pedido al agente de expediciones que el motor
    arme tantas unidades como muñecos.
  - Capturas: `node tools/textos/esbuild.mjs tools/visor-replay.ts replay <carpeta> <rumbo> <n> [lejanía]`.
- **Al ganar:** los enemigos que quedan en pie caen y el grupo lo celebra (`cheer` y saltitos) durante
  unos 3,6 s, con el paisaje parado, y luego sigue andando.
  - Vale para cualquier enemigo y rumbo.
  - Solo hay animación de caída si el enemigo trae `seq.down`; si no, pasa de golpe a `down`. Hoy
    la traen todos los calcados (bosque, sierra, el ahogado y los guardianes calcados); sin ella
    quedan los de dibujo viejo de marismas y ruinas (arqueros, culebra, incendiarios, ratas,
    gólem), hasta que lleguen sus hojas.
  - Al perder no hay ni caída ni celebración.
- **Esbirros** (usuario, 28 de noviembre): los jefes y guardianes traen los suyos, que se ven y
  pelean (cada uno su unidad `esbirro-N` en el motor; qué criatura, en `data/rivales.ts`). El
  dibujo es el calco del enemigo de su rumbo (`minionArt`): lobos, lobos grises, jabalíes, trasgos,
  sanguijuelas, ahogados, esqueletos. En el visor van en corrillo pegados al jefe (uno algo más
  adelante, otro más atrás; con un jefe muy grande, medio delante de él para no salirse del
  cuadro). En la pelea de jefe de los encargos (`world/battle.ts`), los esbirros del jefe salen con
  su calco (`Fighter.beast`, `drawBeast`) en vez de los bandidos fantasma.
- **Guardián:** la pelea sale con su dibujo (`expGuardianArt`, `rival.guardian`). El modo pelea busca
  la línea de pelea de esa hora del diario, no la última, porque detrás puede venir el botín.
- **Grandes:** los de más de 50 px de ancho no se separan los 10 px extra, para que no se corten en
  el móvil.

## En los encargos (la pelea contra un jefe y la tira)

- **Jefes calcados** (`src/art/bossCalco.ts`): `BOSS_CALCO` dice qué jefe sale de qué calco (la
  bestia de Hondogrís, del huargo; el jabalí de ceniza, de su hoja con `cenizaArt()`; el Rey Ahogado, con `reyArt()`, que cae tendido
  con su propia muerte en vez de hundirse como el antiguo: `calcoBoss` no pone `fall`). `calcoBoss` hace el `BossArt` con sus poses y, en `seq`, los
  fotogramas; `world/battle.ts` (`bossFrame`) los pasa: en guardia respira a 5 fps, y la carga, el
  golpe, el daño y la caída avanzan desde que empieza la pose (`SEQ_POSE`, `SEQ_DOWN`). Los golpes
  y lo que hace en la pelea siguen siendo los de su jefe. Para pasar otro: una línea en `BOSS_CALCO`.
- **La tira de los encargos** (`world/tripStrip.ts`, usuario, 4 de diciembre): se pinta con el
  visor de las expediciones (`Visor` con un encuadre bajo de 88 px, `tiraEncuadre`), con el
  paisaje del bioma del terreno (`biomaOf`: monte → sierra, pantano → marismas, ruina → ruinas y
  el resto, bosque), su luz a la hora de la taberna y lo lejos que van (`wild`). `questMarch` pasa
  el `JourneyNow` a `MarchNow`: andan de ida y vuelta, acampan de noche, se paran en el sitio (con
  el cofre si buscan algo), pelean con `foes` (los calcados de abajo) y `loop` (la pelea vuelve a
  empezar sin que caiga nadie mientras no se sabe cómo acaba), y ante un jefe se esconden con
  `jefe` al otro lado (`sucesos.ts`; vencido, tendido con el fotograma más bajo de su caída).
  Haciendo lo suyo, a ratos trabajan con su arma (`work`, `Gente.gesture`); escoltando, el carro
  detrás (`cart`); de vuelta tras ganar, los sanos con el saco del botín a la espalda (`loot`;
  `art/tripProps.ts`). Debajo, 12 px con la línea del viaje de siempre: ida y vuelta por el mismo
  camino y, al volver, lo andado se va borrando detrás de ellos (usuario: no quitarlo). Capturas:
  `node tools/shots/tira.mjs <carpeta>` (con `npx vite preview` en marcha). `STRIP_CALCO` dice qué familias salen
  calcadas (las bestias, como los lobos del bosque; los trasgos de la sierra; los muertos,
  esqueletos o, con agua de por medio —`Journey.wet`—, ahogados; y el trol de piedra, el gigante),
  con `foeFrame` como en el visor. El jefe
  que espera al final del camino también respira si es calcado.
- **La pelea de los encargos, de verdad** (usuario, 4 de diciembre; opción 2): la tirada sigue
  decidiendo (A6), pero va con su propio dado (`resolverRng`, `core/questFight.ts`) y da lo mismo
  al empezar la pelea que al resolverse. Al empezar (`fightDue` en `tickMissions`) se mira cómo
  acabará sobre una copia de la partida (`previewOutcome`) y se juega con el motor una pelea que
  acabe igual (`fightLike`: el grupo contra `packUnits` de la criatura de su familia, tantos como
  `foeCount`; se prueban semillas y enemigos más fuertes o flojos, y se prefiere la que tumba a los
  que vuelven heridos). Se guarda en `Mission.fight`; la tira la repite (`MarchNow.sim`, desde donde
  va con `fightU`), con sus cifras y caídas. Las peleas de antes (sin `Mission.fight`) siguen con el
  guion de relleno. «Ver la pelea» desde el informe (`questFightRecord`, `BossFight.quest`): se
  abre en la pantalla de las expediciones (`ExpFightReplay`, `replayNow` → `questReplayNow`) con el
  terreno, la hora de entonces y los enemigos calcados; no llama a verla al amanecer
  (`lastFight`, solo los jefes). Más adelante, quizá, la opción 3
  (que el motor decida los encargos, reabriendo A6).
- **Lo que hacía la tira vieja, ya en el visor:** en retirada, deprisa (`hurry`) y mirando atrás
  (`glance`); ganado, celebrándolo (`cheer`); perdida la pelea, los enemigos en pie viéndolos
  marchar (`stay`); al llegar, mirando alrededor (`look`).
- **Sacos al volver de las expediciones** (usuario, 4 de diciembre): `expSacks` en
  `ui/expedition.ts`. Un saco por cada `EXP_SACK` (300) de botín (oro, valor de los objetos y 5 por
  material), llevados por los sanos de delante atrás (`MarchNow.sacks`); con `EXP_RICH` (800) de
  oro o un objeto épico o mejor, el del primero lleva oro asomando.

