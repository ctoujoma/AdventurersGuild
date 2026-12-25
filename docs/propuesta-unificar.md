# Propuesta: un significado por cosa (atributos, habilidades, rasgos y equipo)

7 de diciembre. Encargo U del orquestador del combate. **Solo documento: no cambia nada del juego.**
Para decidir con el usuario por partes (**U1–U8**, al final), antes de recalibrar (T2.2) y de
diseñar clases y enemigos (F3). Antecedentes: [`propuesta-combate.md`](propuesta-combate.md)
(CB1–CB15), [`encargos/combate.md`](encargos/combate.md), el PR #332 (ficha de combate, T2.1) y las
maquetas de T2.3 (`docs/maquetas/combate-ficha/` en la rama `claude/combate-t23-ficha-ui`).

## Resumen para el usuario

- Hoy el juego tiene **dos mundos**. En los **encargos** se tiran dados con las **habilidades**
  (Combate, Trampas, Arcano, Supervivencia), y ahí cuentan los rasgos y los efectos del equipo. En
  las **peleas** (jefes, expediciones, asaltos, ladrón) cuentan los **atributos** (Fuerza, Destreza,
  Mente) y, de los rasgos, solo lo que suman a Combate.
- Por eso la misma cosa hace cosas distintas según el sitio: un **escudo** «con guardia» hace que
  en un encargo pierdas por heridas **una cuarta parte** de lo normal, y en la pelea (con Beta) recibas **un 15 % menos**;
  sin Beta, en la pelea no hace nada. Un objeto con **emboscada** te libra de emboscadas en el
  encargo y en la pelea te hace **emboscar** tú (pegar primero): lo contrario.
- Muchos **rasgos** no hacen nada en la pelea: el afortunado no tiene suerte, el gafe no gafa, el
  cobarde no huye en las expediciones ni en los asaltos, y el «odia las criptas» del supersticioso
  no hace nada en ningún sitio.
- Además, varias palabras se pisan: «guardia» es el puesto de noche, un efecto del equipo y la
  respuesta del guerrero que viene en F3; «escudo» es una pieza, el don del guerrero y una
  intención de los enemigos.
- Propongo **tres capas**: los atributos son el cuerpo y valen en todo; las habilidades son los
  oficios para lo que no es pelea (trampas, magia, monte); la pelea va con la ficha, y todo lo demás
  (rasgos, moral, armería, equipo) entra en ella con **una tabla fija**. Cada rasgo y cada efecto,
  **una frase que vale en todas partes**.
- Nombres nuevos para los efectos: **Bloqueo** (para parte de cada golpe), **Suerte** (se libra de
  lo peor una vez), **Amparo** (contra el gafe y los golpes fuertes) y **Alerta** (no le pillan
  desprevenido).
- Para los testers no cambia nada mientras vaya tras Beta; los nombres nuevos sí podrían salir ya.

## 1. Inventario: qué hace cada cosa en cada sitio

Leyenda: **(!)** no hace nada donde el jugador esperaría que hiciera algo · **(≠)** hace cosas
distintas según el sitio · «v1» es sin Beta (el motor de siempre) y «Beta» con Beta encendida (la
ficha de T2.1). Los encargos sueltos tiran dados igual con y sin Beta; los encargos con jefe (el
final de las historias) y el resto de peleas van con el motor.

Las cifras de un ejemplo: en un encargo, cada punto de habilidad del grupo por encima o por debajo
de la dificultad mueve **9 puntos** la probabilidad de superar ese desafío. Un guerrero de nivel 5
pega unos 14 por golpe con Beta.

### 1.1 Atributos

| Atributo | Encargo (dados) | Jefe de historia | Expedición: peleas · sucesos | Asalto | Ladrón | Otros sitios |
| --- | --- | --- | --- | --- | --- | --- |
| **Fuerza** | Pesa en Combate (guerrero ×2; pícaro, explorador y clérigo ×1) y en Supervivencia (guerrero, explorador) | v1: vida (5 por punto) y golpe a través de Combate. Beta: vida (2 por punto) y golpe (0,8 por punto el guerrero; a medias clérigo, pícaro y explorador; el mago, nada) | Peleas, como el jefe. Sucesos: forzar el cofre o la torre, entrar en la cueva (la Fuerza a pelo, sin equipo ni nivel) | Como el jefe; de guardia, +3 de golpe y ×1,5 de vida | Como el jefe | Se entrena en la sala de armas; sube el sueldo y el precio al contratar (suma de atributos). El entreno enseña lo que sube en habilidades, no en la pelea **(≠)** |
| **Destreza** | Combate (guerrero, pícaro, explorador), Trampas (pícaro ×2; guerrero, explorador), Supervivencia | v1: solo como parte de Combate; el ritmo es fijo por clase **(!)**. Beta: ritmo, esquiva, crítico e iniciativa; algo de golpe al pícaro y al explorador | Peleas, como el jefe. Sucesos: ganzúa, registrar, subir, rodear al oso, entrar con cuidado, escapar | v1: nada propio. Beta: como el jefe, salvo la iniciativa (los que duermen despiertan cuando toca) | Como el jefe | Galería de tiro |
| **Mente** | Arcano (mago ×2, clérigo ×1,5), Trampas (mago, pícaro), Combate del mago y del clérigo, Supervivencia | v1: el golpe del mago y del clérigo (por Arcano o Combate, el mayor); las habilidades no la usan. Beta: multiplica habilidades, curas y su recarga; golpe del mago (y medio del clérigo) | Peleas, como el jefe. Sucesos: unirse al viajero, leer las runas (mago) | Como el jefe | Como el jefe | Biblioteca |

### 1.2 Habilidades

| Habilidad | Encargo (dados) | Jefe de historia | Expedición | Asalto y ladrón | Otros sitios |
| --- | --- | --- | --- | --- | --- |
| **Combate** | Principal en Cazar, Escoltar y Limpiar; a veces en Recuperar e Investigar | Los desafíos solo dicen lo fuerte que es el jefe (media × número). v1: el golpe sale de Combate. Beta: Combate no cuenta; solo lo que le suman rasgos, moral y armería (0,8 de golpe por punto) | Peleas, como el jefe. **La pista de riesgo del mapa la calcula con Combate**, también con Beta **(≠)** | v1: golpe. Beta: como el jefe | Tablón (la dificultad sale de la media de las cuatro habilidades de tus mejores héroes), hoja del grupo, consejo del arcón |
| **Trampas** | Principal en Recuperar; secundaria en casi todos | Solo hace al jefe más duro: el pícaro no desactiva nada **(!)** | Sucesos de cerraduras y cofres: van por Destreza, **las ganzúas no ayudan** **(!)** | Nada | Lo mismo |
| **Arcano** | Principal en Investigar; secundaria en Explorar y Limpiar | Solo hace al jefe más duro. v1: golpe del mago y del clérigo si es su mejor habilidad. Beta: nada **(!)** | Runas: por Mente, no por Arcano; el equipo de Arcano no cuenta **(!)** | v1: golpe de mago y clérigo. Beta: nada | Lo mismo |
| **Supervivencia** | Principal en Explorar; secundaria en Cazar, Escoltar y Recuperar | Solo hace al jefe más duro **(!)** | Rastrear, rodear, el monte: van por Destreza o por clase **(!)** | Nada | Lo mismo |

### 1.3 Rasgos

Cada héroe nace con dos de los nueve primeros (uno visible y otro **oculto**, que solo se descubre
tras su primer encargo, nunca en una expedición **(!)**); los cinco últimos se ganan.

| Rasgo | Encargo (dados) | Peleas con el motor (jefe, expedición, asalto, ladrón) | Otros sitios |
| --- | --- | --- | --- |
| **Valiente** | +2 Combate (unos +18 puntos en un desafío de Combate); +8 % de probabilidad de herirse | v1 y Beta: +1,6 de golpe (un 11 % a un guerrero de nivel 5). Lo de herirse más, no **(≠)** | Nunca junto a un cobarde |
| **Cobarde** | −2 Combate; si le toca morir, un 40 % de las veces huye y se salva (también en encargos con jefe) | −1,6 de golpe. **En expediciones y asaltos no huye** **(!)** | — |
| **Codicioso** | Se queda el 10 % del oro; +5 de moral si la paga es alta | Nada (es de dinero). **En las expediciones no se queda nada del botín** **(≠)** | — |
| **Afortunado** | Repite la primera tirada fallida del encargo (lo mismo que el efecto «suerte») | **Nada** **(!)** (tampoco en los encargos con jefe ni en los sucesos) | — |
| **Gafe** | −5 puntos en todas las tiradas del grupo (el amuleto lo anula). Oculto, cuenta pero no se ve | **Nada** **(!)** | — |
| **Bebedor** | −1 Destreza | −1 Destreza (Beta: algo de ritmo, esquiva y crítico) | Más moral con la taberna mejorada |
| **Leal** | Doble pena de moral si muere un compañero | — | Nunca deserta. **Si muere uno en una expedición, la misma pena que los demás** **(≠)** |
| **Arrogante** | No sale con héroes de menor nivel (si se conoce) | — | **A una expedición sí sale** **(≠)** |
| **Supersticioso** | −2 Arcano. «Odia las criptas»: **no hace nada** **(!)** | v1: puede bajar el golpe del mago o del clérigo. Beta: **nada** **(!)** | — |
| **Tuerto** (secuela) | −1 Destreza, +1 Combate | +0,8 de golpe, −1 Destreza | Parche en el retrato |
| **Cojo** (secuela) | −2 Supervivencia | **Nada** **(!)** | — |
| **Cara cortada** (secuela) | +1 Combate | +0,8 de golpe | Cicatriz en el retrato |
| **Curtido** (perdido y vuelto) | +2 Supervivencia | **Nada** **(!)** | — |
| **Vuelto del velo** (forastero) | +2 Arcano, −1 Fuerza | Beta: −2 de vida y menos golpe; **lo de Arcano, nada** **(≠)** (v1: más golpe a mago y clérigo) | — |

Rasgos ocultos: en la tirada del encargo cuentan, en la estimación no; en la ficha de combate (Beta)
cuentan (T2.3 propone no enseñar la cifra que los delata).

### 1.4 Efectos del equipo

Hoy se llaman `guard`, `luck`, `ward` y `ambush` por dentro; en la interfaz solo se ve su frase.
Todos suman además «uno» al precio de la pieza y al consejo del arcón.

| Efecto (frase de hoy) | Lo llevan | Encargo sin jefe | Jefe de historia | Expedición | Asalto | Ladrón |
| --- | --- | --- | --- | --- | --- | --- |
| **guardia** («Quien lo lleva se hiere la mitad») | Corazas y escudos (5 del botín, 6 recetas) | La herida le toca la mitad de veces y quita la mitad: **un 75 % menos** de vida perdida por heridas (el rasguño, igual) | v1: **nada** **(!)**. Beta: −15 % de daño **(≠)** | v1: nada **(!)**. Beta: −15 % | v1: nada **(!)**. Beta: −15 % | v1: nada. Beta: −15 % |
| **suerte** («Repite una tirada fallida por misión») | Hacha rúnica, báculo de ceniza, hoja de Vadoverde (y 1 receta) | Repite una tirada fallida (como el rasgo afortunado) | v1: nada **(!)**. Beta: +10 puntos de ocasión de crítico (el rombo) **(≠)** | v1: nada. Beta: crítico. Sucesos: nada | v1: nada. Beta: crítico | Igual |
| **amuleto** («Anula al gafe del grupo») | Amuletos de hueso y del vigía, corona del Rey Ahogado, varita de la abuela Tormenta (y 1 receta) | Anula el −5 % del gafe; **si no hay gafe, nada** | v1: nada. Beta: −40 % del golpe fuerte del jefe **(≠)**. Al gafe no lo anula, porque en la pelea el gafe no hace nada | v1: nada. Beta: golpe fuerte | v1: nada. Beta: golpe fuerte del cabecilla | Nada (el ladrón no tiene golpe fuerte) |
| **emboscada** («Esquiva la mitad de las emboscadas») | Capas de explorador y élfica, ganzúas de sombra, botas de siete leguas (y 2 recetas) | Solo si fallan todos los desafíos y sale emboscada: la mitad de las veces se evita el desastre. Con un explorador en el grupo, nada más (no se suman) | v1: nada. Beta: **pega primero** (lo contrario: emboscar en vez de librarse) **(≠)** | v1: nada. Beta: pega primero | **Nada, ni con Beta** **(!)** | Beta: pega primero |

### 1.5 Ranuras, mejoras y armería

| Cosa | Encargo (dados) | Peleas v1 (sin Beta) | Peleas Beta (ficha) |
| --- | --- | --- | --- |
| **Arma** (espada, hacha, varita) | Sus bonos a sus habilidades | Solo su bono de Combate (y el de Arcano a mago y clérigo) da golpe | +0,5 de golpe por punto de bono, **sea de la habilidad que sea**: una varita le da al guerrero lo mismo que una espada **(≠)**; el mandoble frente a la espada de soldado, +0,5 (un 2–3 %) |
| **Cuerpo** (coraza, escudo, capa) | Sus bonos (muchas corazas dan Combate) | **Una coraza hace pegar más** (su Combate) y no protege **(≠)** | Defensa (coraza y escudo 1,5, capa 0,5, +0,5 por punto) y vida. El escudo de la torre sube un 23 % a la maga y un 11 % al guerrero |
| **Complemento** (botas, amuleto, ganzúas) | Sus bonos | Nada, salvo si da Combate (o Arcano a mago y clérigo) **(!)** | Sin efecto: poco de su habilidad (Trampas → crítico, Supervivencia → vida, Arcano → Mente, Combate → golpe). **Con efecto: solo el efecto; pierde sus bonos** **(!)** |
| **Mejora del taller** (+1, +2) | +N a la habilidad principal de la pieza | Solo si esa habilidad es Combate | +N como un bono más (golpe en el arma; defensa y vida en el cuerpo) |
| **Armería** (sala) | +1/+1/+2 Combate; desde el nivel 2, +1 Trampas y +1 Supervivencia | Solo su Combate (golpe) | Solo su Combate (0,8 de golpe por punto); Trampas y Supervivencia, nada **(!)** |
| Sucesos de expedición | — | Ninguna pieza cuenta **(!)** | Ninguna pieza cuenta **(!)** |

### 1.6 Moral, nivel, vida y dones de clase

| Cosa | Encargo (dados) | Peleas con el motor | Otros sitios |
| --- | --- | --- | --- |
| **Moral** | Animado +1 a todas las habilidades; desanimado −1 | ±0,8 de golpe (v1 y Beta) | Sucesos de expedición: nada **(!)**. Deserción, aumento de sueldo, cabezadas del de guardia |
| **Nivel** | +1 a cada habilidad por nivel (y un punto del atributo principal) | v1: +4 de vida y golpe por Combate. Beta: +4 de vida y +0,8 de golpe por nivel | Sucesos: solo por el punto de atributo **(≠)**. Sueldo; menos cabezadas |
| **Vida (heridas)** | **No cuenta en la tirada**: un herido leve tira como sano **(!)** | Entra con la vida que le queda | Sucesos y pista de riesgo de la expedición: sí cuenta **(≠)** |
| **Guerrero · «Escudo»** | Sus compañeros se hieren la mitad | Nada como don; en la pelea, Provocar (v1: +16 de vida) | — |
| **Pícaro · «Manos largas»** | +10 % de oro y trae el objeto en un éxito parcial | Puñalada | **En las expediciones, nada** **(≠)** |
| **Mago · «Sexto sentido»** | Descubre el giro y el peligro real | Bola de fuego | — |
| **Clérigo · «Plegaria»** | 40 % de salvar a la baja; las derrotas desaniman la mitad | Curar | Expedición: salva y cura al acampar. **Asalto: no salva** **(!)** |
| **Explorador · «Atajos»** | Un día menos en viajes largos; esquiva la mitad de los desastres por emboscada | Andanada | Expedición: pista de riesgo fina; asalto: más chivatazos |

### Para los agentes: dónde está cada cosa

- Encargos: `core/resolve.ts` (`resolveMission`: desafíos, `lucky`, `jinx`, `warded`, `ambush`,
  `armored`, `guarded`, cobarde, codicioso, leal), `core/party.ts` (`WEIGHTS`, `TRAIT_EFFECTS`,
  `skill`, `skillMods`, `chance`, `estimate`), `core/classes.ts` (`partyMods`), `core/balance.ts`
  (`INJURY`, `WOUND_HP`, `CASUALTY`, `COWARD_FLEE`, `CLERIC_SAVE`, `SCOUT_AMBUSH`, `WARRIOR_GUARD`,
  `ARMORY`). Ojo: el comentario de `INJURY` dice «un clérigo la reduce a la mitad» y en el código es
  el guerrero (`mods.guard`).
- Ficha: `core/ficha.ts` (`FICHA`, `ATK_ATTR`, `combatStats`, `heroUnit`, `heroUnitV1`). El motor:
  `core/fight.ts` (`shield` = la guardia, `brace` = el amuleto, `MISS`, `DEF_SCALE`, `special` =
  golpe fuerte).
- Jefe: `core/combat.ts` (`missionCombat`, `questFoes`); tira de los encargos: `core/questFight.ts`
  (busca una pelea que cuadre con la tirada; con Beta los efectos cambian la pelea que se ve, no el
  resultado).
- Expedición: `core/expedition.ts` (`partyPower` y `riskNow` con `skill('Combate')`; `doer` y
  `optionChance` con `attr`; `battleSetup` con `heroUnit`; muertes con `CLERIC_SAVE`, sin cobarde);
  `data/expEvents.ts` (qué atributo pide cada opción).
- Asalto: `core/assault.ts` (`assaultSetup`: `fxOf` pasa esquiva, crítico, Mente, `shield` y `brace`,
  no la iniciativa); muertes en `core/raids.ts` (sin clérigo ni cobarde). Ladrón:
  `core/incidents.ts` (`thiefDuel`).
- Otros: `game.ts` (arrogante solo en `canSend`; bebedor y leal por la noche), `core/training.ts`
  (`skillGain`), `core/gear.ts` (`gearPower`, `gearValueFor`, `gearAdvice`), `core/generate.ts`
  (`BORN_TRAITS`, sueldo), `data/items.ts` (`PERK_INFO`), textos en `objetos.efectos`,
  `rasgos.rasgos` y `clases`.

## 2. Problemas, de más a menos importante

1. **Los efectos del equipo cambian de significado según el sitio.** Un escudo con guardia: en un
   encargo, un 75 % menos de heridas (la frase dice «la mitad»); en la pelea con Beta, un 15 % menos
   de daño; sin Beta, nada. Unas ganzúas de sombra: en el encargo te libran de emboscadas; en la
   pelea te hacen pegar el primero, como si emboscaras tú. Un amuleto: en el encargo solo sirve si
   llevas un gafe; en la pelea para el golpe fuerte. La «suerte» de una espada: en el encargo repite
   un dado; en la pelea, más rombos de crítico (que desaparecen en F3, CB7). El jugador no puede
   saber qué compra ni qué se pone.
2. **Los rasgos no son lo que el jugador cree.** El usuario pensaba que valían en todo, y es lo
   lógico: el afortunado no tiene suerte en ninguna pelea, el gafe no gafa, el cobarde huye en un
   encargo pero no en una expedición ni en un asalto, el curtido y el cojo no notan nada fuera de
   los encargos, y lo de las criptas no existe. Y cuando cuentan, pesan muy distinto: un valiente
   suma unos 18 puntos en un desafío de Combate, pero en la pelea un 11 % de golpe.
3. **Palabras que se pisan.** «Guardia» es el puesto de noche (lo que el usuario entiende), la
   ventaja de las corazas («guardia −15 %») y la respuesta del guerrero de F3. «Escudo» es la pieza,
   el don del guerrero («Escudo: cubre al grupo»), el Escudo arcano del mago (F3) y la intención
   «escudo» de los enemigos (F3). «Emboscada» es el efecto, el desastre de los encargos y lo que trae
   la niebla en las expediciones. «Suerte» es el rasgo afortunado y el efecto, con el mismo efecto.
4. **Las habilidades no existen en la pelea, y en los encargos con jefe se pierden.** Un encargo con
   jefe que pide Arcano y Trampas solo usa esas cifras para hacer al jefe más duro: el mago no lee
   las runas y el pícaro no desactiva nada. En T4.2 todos los encargos irán así si no se decide qué
   hacer con los desafíos que no son pelea. En las expediciones, los sucesos van por atributo: unas
   ganzúas de sombra no abren el cofre mejor; y la pista de riesgo del mapa sigue calculándose con
   Combate aunque la pelea (con Beta) sea la ficha.
5. **El equipo en la pelea (lo que vio T2.3).** El arma pesa poco (el mandoble frente a la espada
   de soldado, un 2–3 %) y da golpe por bonos de cualquier habilidad (una varita al guerrero); un
   complemento con efecto pierde sus bonos (para el pícaro, las ganzúas de sombra son peores que las
   de latón); la armadura rinde el doble en la maga que en el guerrero. Sin Beta, una coraza hace
   pegar más y no protege.
6. **Lo de carácter y de clase solo vale en los encargos.** El codicioso no toca el botín de una
   expedición, el pícaro tampoco suma oro allí, el arrogante sale con cualquiera de expedición, el
   leal no sufre más si cae un compañero en una expedición, el clérigo no salva a nadie en un asalto,
   los rasgos ocultos solo se descubren de encargo.
7. **Pequeños.** Un herido leve tira en el encargo como si estuviera sano. El entreno enseña «Combate
   +1» cuando con Beta el punto de Fuerza da vida y golpe. El explorador y el efecto emboscada no se
   suman. La armería da Trampas y Supervivencia que no cuentan en la pelea.

## 3. Propuesta

### 3.1 El principio: tres capas

1. **Atributos = el cuerpo.** Fuerza, Destreza y Mente valen en todas partes. Ya casi es así; queda
   que los sucesos de las expediciones usen la habilidad (punto 3.3) y que el entreno enseñe lo que
   sube en la pelea.
2. **Habilidades = los oficios para lo que no es pelea.** Trampas, Arcano y Supervivencia deciden las
   pruebas del camino (encargos y sucesos de expedición). **Combate deja de ser una habilidad cuando
   los encargos se decidan con el motor (T4.2)**: su sitio en la ficha lo ocupa el bloque «En
   combate» de T2.3 (vida, golpe, defensa…). Hasta entonces sigue como hoy.
3. **Pelea = la ficha.** Todo lo que no es atributo ni equipo entra en la pelea por una **tabla fija**
   («lo que vale cada habilidad en la pelea», 3.2): rasgos, moral, armería y bonos del equipo.
4. **Rasgos y efectos del equipo: una frase que vale en todas partes.** Si en un sitio no tiene
   sentido (el codicioso en un asalto), la frase lo dice o no lo promete.

### 3.2 La tabla: lo que vale cada habilidad en la pelea

La ficha de T2.1 ya la usa para los complementos sin efecto; se extiende a todo lo que suma o resta
habilidades (rasgos, moral, armería, bonos del equipo). Cifras de partida; las afina T2.2.

| Un punto de… | En la pelea | Ejemplos |
| --- | --- | --- |
| **Combate** | +0,8 de golpe | Valiente (+2), cara cortada (+1), la armería |
| **Supervivencia** | +3 de vida | Curtido (+2: +6 de vida), cojo (−2), botas |
| **Arcano** | +5 % a habilidades y curas (como la Mente) | Vuelto del velo (+2), supersticioso (−2), amuletos |
| **Trampas** | +3 % de crítico hasta F3; desde F3, esquiva | Ganzúas, la armería desde el nivel 2 |

La moral (±1 a todas) da así un poco de todo, igual que en los encargos.

### 3.3 Los desafíos que no son pelea (y cómo encajan en T4.2)

Hasta T4.2, los encargos siguen tirando dados. En T4.2 (CB1: decide el motor) un encargo pasa a ser
**pruebas del camino + la pelea**:

- Cada desafío de **Trampas, Arcano o Supervivencia** es una prueba con su habilidad (la misma cuenta
  de hoy: lo que suma el grupo frente a la dificultad; cuentan afortunado, gafe, Suerte y Amparo).
  Se ve en la tira como un suceso del viaje y **prepara la pelea**:

  | Prueba | Si sale bien | Si sale mal |
  | --- | --- | --- |
  | Trampas | Llegan sin ruido: pegan primero | Trampa (heridas antes de pelear; el Bloqueo las para en parte) o alarma (un enemigo más) |
  | Supervivencia | Llegan frescos | Llegan cansados: menos vida, o un día más de viaje |
  | Arcano | Descubren el giro o rompen la protección del enemigo | El enemigo empieza protegido (el Amparo lo anula) |

- El desafío de **Combate es la pelea**, con la fuerza que pide.
- Un encargo **sin desafío de Combate** (muchos de Explorar, Recuperar, Investigar): si las pruebas
  salen bien, no hay pelea; si alguna sale mal, una pelea pequeña («les pillaron»).
- El resultado (brillante, éxito, parcial, fracaso, desastre) sale de las pruebas y la pelea juntas;
  lo calibra T4.2 con la herramienta.

Así lo que se ve decide (CB1), el pícaro y el mago siguen siendo útiles fuera de la pelea, y el
equipo de oficios (ganzúas, botas, amuletos) sigue valiendo. Los **sucesos de las expediciones**
pasan a usar la habilidad que les toca (ganzúa y cerradura, Trampas; rastrear y rodear,
Supervivencia; runas y viajero, Arcano; forzar, Fuerza como hoy): así el equipo cuenta también allí.

### 3.4 Los rasgos, uno a uno

| Rasgo | Propuesta (vale en todas partes) |
| --- | --- |
| Valiente | +2 Combate (más golpe). **No se cubre**: el «¡Cubríos!» no le vale (sustituye a lo de herirse más) |
| Cobarde | −2 Combate. Si cae, un 40 % de librarse de morir, **en encargos, expediciones y asaltos** |
| Codicioso | Se queda el 10 % del oro que trae, **también del botín de las expediciones**. Más moral con buena paga |
| Afortunado | **Una vez por salida se libra de lo peor:** en una prueba o suceso, repite la tirada fallida; en la pelea, el golpe que le tumbaría le deja en pie (con 1 de vida) |
| Gafe | Su grupo falla más: −5 puntos en las pruebas y **+3 % de fallos en la pelea**. El Amparo lo anula |
| Bebedor | Como hoy (−1 Destreza, en todas partes) |
| Leal | Nunca deserta. Doble pena si cae un compañero, **también en expediciones y asaltos** |
| Arrogante | No sale con héroes de menor nivel, **tampoco de expedición** |
| Supersticioso | −2 Arcano (en la pelea, por la tabla) y **odia las criptas**: contra los muertos, menos golpe (cuando los enemigos tengan familia, F3). Hasta entonces, la frase sin las criptas |
| Tuerto, cara cortada, cojo, curtido, vuelto del velo | Por la tabla (3.2): el cojo pierde vida, el curtido la gana, el vuelto del velo gana Mente |
| Ocultos | Cuentan siempre; no se enseñan (tampoco en la ficha de combate); se descubren tras la primera salida, **encargo o expedición** |

### 3.5 Los efectos del equipo: uno por efecto y con nombre

| Hoy | Nombre nuevo | Qué hace (en todas partes) |
| --- | --- | --- |
| guardia | **Bloqueo** | «Para parte de cada golpe»: −15 % del daño que recibe en la pelea, y −15 % de las heridas en las pruebas y encargos (hoy, −75 %: se iguala) |
| suerte | **Suerte** | Lo mismo que el rasgo afortunado: una vez por salida se libra de lo peor. Se suma con el rasgo (afortunado con Suerte: dos veces) |
| amuleto | **Amparo** | «Le guarda de lo que no es un golpe normal»: anula al gafe del grupo (pruebas y pelea) y quita un 40 % del golpe fuerte; desde F3, de los golpes de área y conjuros (barrido, aliento, Lamento) y del veneno |
| emboscada | **Alerta** | «No le pillan desprevenido»: evita la mitad de las emboscadas (con un explorador, se suman), pega el primero y, en un asalto, se despierta al momento |

**Nombres comprobados** contra los textos del juego, el código y los planes:

- **Bloqueo:** no aparece en el juego. Dos avisos: en la ficha, «bloqueado» significa «aún no lo
  tenéis» (otra palabra), y el usuario llamó «bloquear» a las respuestas (CB4): las respuestas tienen
  su nombre propio, así que no se confunden. Alternativas libres: **Firmeza**, **Blindaje**.
- **Amparo** y **Alerta:** no aparecen en ningún texto (alerta solo es el nombre interno de un
  icono). Amparo ya lo propuso T2.3.
- **Suerte:** ya existe como rasgo y en los relatos («la suerte de X lo enderezó»): ahora es la misma
  cosa, así que el choque desaparece.

Y para quitar los otros choques:

- **La respuesta del guerrero de F3, «Guardia» → «Interponerse»** (libre): «guardia» se queda solo
  para el puesto de noche, que es lo que el jugador ya entiende.
- **El don del guerrero, «Escudo» → «Protector»** (libre): «escudo» se queda para la pieza. El
  Escudo arcano del mago (F3) es nombre compuesto y no se confunde; la intención enemiga «escudo»
  de F3, mejor «barrera» (libre).

Por dentro los ids (`guard`, `luck`, `ward`, `ambush`) se quedan: están en las partidas guardadas.
Solo cambian los textos (`objetos.efectos`, `clases.guerrero.nombre`); conviene renombrar en el
código `Unit.shield` (la guardia) a `block` para que no se confunda con los escudos.

### 3.6 El equipo en la pelea (las notas de T2.3 para T2.2)

- **La ranura dice qué da; los bonos, cuánto y a quién.** Arma, golpe; cuerpo, defensa y vida;
  complemento, su efecto o lo de su habilidad (tabla 3.2).
- **Arma con aptitud y más peso.** Un fijo por llevarla y más golpe por punto, multiplicado por lo
  que la clase usa la habilidad de cada bono (`skillUse`, la cuenta del consejo del arcón): el
  mandoble da mucho al guerrero y poco a la maga; la varita, al revés (el golpe de la maga es un
  conjuro). Arregla «el arma pesa poco» y «da golpe por cualquier habilidad».
- **Un complemento con efecto da también sus bonos** (por la tabla): las ganzúas de sombra dejan de
  ser peores que las de latón.
- **La armadura pesada estorba a quien no es guerrero ni clérigo**: coraza y escudo restan algo de
  ritmo al pícaro, a la maga y al explorador (la capa no). Así el escudo de la torre deja de ir mejor
  a la maga que al guerrero y la frase se entiende («Estorba a Quiteria: pega un 10 % más despacio»).
- Las cifras (cuánto da cada punto, cuánto estorba) son de T2.2, con `npm run combate`.

## 4. Decisiones

Cada una: qué problema resuelve, qué supone cada opción y por qué se recomienda la (a).

### U1 · Qué significa cada cosa

Hoy hay dos mundos: los encargos con habilidades, rasgos y efectos; las peleas con atributos. La
misma cosa vale distinto según el sitio (problemas 1, 2 y 4).

- **(a) Tres capas** (recomendada). Atributos, el cuerpo, en todas partes; habilidades, los oficios
  para lo que no es pelea; la pelea, con la ficha, y todo lo demás entra por una tabla fija. Cada
  rasgo y efecto, una frase que vale en todas partes. Hay que tocar la ficha (T2.2), los textos
  (T2.3) y los encargos (T4.2).
- **(b) Dos mundos, pero dichos.** Se queda como está y la interfaz explica «en los encargos…» y «en
  la pelea…» en cada cosa. Barato, pero cada pieza lleva dos frases y el jugador tiene que
  aprenderse dos juegos; con T4.2 los encargos pasan a la pelea y el mundo de los dados se vacía.
- **(c) Todo es pelea.** También trampas, magia y monte se resuelven con el motor (como
  modificadores). Lo más simple de explicar, pero el pícaro y el mago pierden su papel fuera de la
  pelea y el equipo de oficios deja de servir.

**Por qué la (a):** Es la única en la que «lo que pone es lo que hace» en todas partes, y no tira
nada: los oficios siguen teniendo sentido y la pelea recoge todo lo demás.

### U2 · Los desafíos que no son pelea cuando decida el motor (T4.2)

Con CB1, en T4.2 el motor decide los encargos. Pero los encargos piden también Trampas, Arcano y
Supervivencia, y hoy, en los encargos con jefe, esas cifras solo hacen más duro al jefe.

- **(a) Pruebas del camino que preparan la pelea** (recomendada). Cada desafío de oficio se tira como
  hoy y se ve en la tira; salir bien da ventaja en la pelea (pegar primero, llegar frescos, quitar la
  protección del enemigo) y salir mal la complica (heridas, cansancio, un enemigo más). Sin desafío de
  Combate, solo hay pelea si algo sale mal. **Combate deja de ser habilidad**: lo sustituye la ficha.
  Hay que diseñar las consecuencias y recalibrar el tablón en T4.2.
- **(b) Tirada aparte y pelea aparte.** Las pruebas por un lado, la pelea por otro, y el resultado
  combina las dos. Más fácil de programar, pero las pruebas no se notan en la pelea y es menos
  legible.
- **(c) Todo pelea.** Los desafíos de oficio solo cambian cifras de la pelea, sin tirada. Ver U1 (c).

**Por qué la (a):** Mantiene a cada clase útil fuera de la pelea, hace que lo que se ve decida
(CB1) y da a las pruebas una consecuencia visible.

### U3 · Cómo cuentan los rasgos en la pelea

Con Beta, de los rasgos solo cuenta lo que suman a Combate; el afortunado, el gafe, el curtido o el
supersticioso no notan nada (problema 2).

- **(a) Por la tabla, y los de suerte y carácter con su efecto propio** (recomendada). Lo que un
  rasgo suma a una habilidad pasa a la pelea por la tabla (3.2): el curtido gana vida, el
  supersticioso pierde Mente. Afortunado, gafe, cobarde y valiente tienen su efecto en la pelea
  (3.4). Pocas cuentas nuevas en la ficha y el motor.
- **(b) Solo Combate, como hoy, y la frase lo dice.** Sin trabajo de reglas; los rasgos de suerte y
  de oficios no cuentan en la pelea y hay que avisarlo en cada uno.
- **(c) Sin rasgos en la pelea.** Lo más simple; los rasgos pasan a ser solo carácter y encargos.

**Por qué la (a):** Es lo que el usuario esperaba («los rasgos afectan a todo») y da carácter a cada
héroe también en la pelea, con muy pocas reglas nuevas.

### U4 · Qué hace cada efecto del equipo

Los cuatro efectos hacen cosas distintas en el encargo y en la pelea; el de emboscada, lo contrario
(problema 1).

- **(a) Un efecto en todas partes** (recomendada). Bloqueo: −15 % del daño y de las heridas, en todo.
  Suerte: lo mismo que el afortunado. Amparo: contra el gafe y los golpes fuertes (en F3, áreas,
  conjuros y veneno). Alerta: no le pillan desprevenido (emboscadas, pega primero, despierta en un
  asalto). En los encargos, el escudo pasa de quitar un 75 % de las heridas a un 15 %.
- **(b) Como la (a), pero la Suerte del equipo sigue dando crítico** hasta F3 y luego un
  contraataque más fuerte. El rasgo y el objeto serían cosas distintas (bien para la variedad), pero
  la Suerte de un objeto y la de un héroe no significarían lo mismo.
- **(c) Efectos distintos por sitio, con dos frases.** Sin cambiar reglas; cada pieza explica lo
  suyo en el encargo y en la pelea. Más texto y más que aprender.

**Por qué la (a):** El jugador sabe qué compra y qué se pone, y los cuatro efectos tienen sentido
también cuando lleguen las intenciones de F3.

### U5 · Nombres sin choques

«Guardia», «escudo», «emboscada» y «suerte» se usan para varias cosas (problema 3).

- **(a) Bloqueo, Suerte, Amparo y Alerta para los efectos; «Interponerse» para la respuesta del
  guerrero de F3; «Protector» para su don; «barrera» para la intención enemiga** (recomendada).
  «Guardia» queda solo para el puesto de noche y «escudo» para la pieza. Solo textos; los ids de
  dentro se quedan.
- **(b) Solo los efectos** (Bloqueo, Suerte, Amparo, Alerta). Lo urgente; «Guardia» seguiría siendo
  el puesto y la respuesta del guerrero.
- **(c) Otros nombres**: para el Bloqueo, Firmeza o Blindaje (también libres).

**Por qué la (a):** Cada palabra, una cosa. El puesto de guardia es lo que el jugador ya entiende; lo
nuevo se adapta a él y no al revés.

### U6 · El equipo en la pelea (notas de T2.3)

El arma pesa poco y da golpe por cualquier bono, un complemento con efecto pierde sus bonos y la
armadura rinde más en la maga que en el guerrero (problema 5).

- **(a) Arma con aptitud y más peso, complemento con efecto y bonos, armadura pesada que estorba**
  (recomendada). La varita es para la maga y el mandoble para el guerrero; las ganzúas de sombra
  valen más que las de latón; coraza y escudo restan algo de ritmo a pícaro, maga y explorador.
  Cuentas en la ficha y cifras en T2.2.
- **(b) Lo mismo, pero la armadura no estorba:** se acepta que rinda más en la maga y el consejo del
  arcón la reparte según el papel (la duda 4 de T2.3). Menos reglas, pero lo mejor seguiría siendo
  vestir de hierro a la maga.
- **(c) Solo subir el peso del arma.** Lo mínimo; los otros dos problemas siguen.

**Por qué la (a):** Hace que cada clase quiera su equipo, como en cualquier juego de rol, y la frase
de cada pieza se entiende sin cuentas.

### U7 · Lo que hoy solo vale en los encargos

El cobarde no huye en expediciones ni asaltos, el codicioso y el pícaro no tocan el botín de las
expediciones, el arrogante sale con cualquiera de expedición, el clérigo no salva en los asaltos, los
sucesos de las expediciones no usan habilidades ni equipo, y los ocultos solo se descubren de
encargo (problemas 4 y 6).

- **(a) Valen en todas las salidas** (recomendada). Cobarde, plegaria del clérigo y leal, en toda
  pelea donde se pueda caer (con `applyFight`, T4.1); codicioso y pícaro, en el botín de las
  expediciones; arrogante, también de expedición; sucesos por habilidad; ocultos que se descubren en
  cualquier salida. Pequeño cada uno; toca algo el oro de las expediciones (poco: son una parte pequeña del oro, ver [`economia.md`](economia.md)).
- **(b) Solo en los encargos, y la frase lo dice.** Sin trabajo; cada rasgo y don lleva su «solo en
  los encargos».

**Por qué la (a):** Son reglas pequeñas, y con ellas cada rasgo y cada clase significan lo mismo
estés donde estés.

### U8 · Cuándo lo ven los testers

Todo esto cambia reglas, salvo los nombres.

- **(a) Los nombres y frases nuevas, para todos ya; las reglas, tras Beta** (recomendada). Cambiar
  «Quien lo lleva se hiere la mitad» por «Bloqueo: …» no cambia ninguna regla si la frase dice lo de
  hoy en el encargo; las reglas nuevas se prueban con Beta y se encienden juntas al final.
- **(b) Todo tras Beta, también los nombres.** Más ordenado; los testers siguen viendo «guardia»
  hasta el final.

**Por qué la (a):** Quita la confusión de «guardia» desde ya, sin tocar el equilibrio de nadie.

## 5. Cuándo se hace cada cosa

| Fase | Qué entra de esta propuesta |
| --- | --- |
| **T2.2 · Recalibrar** (tras Beta) | La tabla de 3.2 en la ficha (rasgos, moral, armería, bonos); el arma con aptitud y más peso, el complemento con efecto y bonos, la armadura que estorba (U6); los efectos de 3.5 en el motor (Bloqueo también en las heridas de los encargos, Suerte como el afortunado, Amparo contra el gafe, Alerta en el asalto); el gafe y el afortunado en la pelea (U3). Recalibrar con `npm run combate` con todo dentro |
| **T2.3 · Interfaz de la ficha** | Los nombres (U5) y una frase por efecto y por rasgo, la misma en todas partes; «qué da cada habilidad en la pelea» junto a los atributos; el entreno con lo que sube en la pelea; los ocultos sin cifra. El consejo del arcón por la ficha (U6 decide si «por papel» hace falta) |
| **F3 · Intención y respuesta** | Amparo contra áreas, conjuros y veneno; Suerte y Trampas sin el rombo de crítico (CB7); el supersticioso contra los muertos (familias de enemigos); la respuesta del guerrero «Interponerse» y su don «Protector» como pasiva; la intención «barrera» (rompe el Arcano: encaja con la prueba de Arcano de 3.3); el valiente que no se cubre |
| **F4 · T4.1 `applyFight`** | Cobarde, plegaria del clérigo y leal en todas las peleas (U7) |
| **F4 · T4.2 Encargos con el motor** | Pruebas del camino + pelea (U2); Combate deja de ser habilidad; la pista de riesgo de la expedición, el tablón (`homePower`) y la hoja del grupo, con la ficha |
| **Fuera del combate** (cuando se quiera, tras Beta) | Sucesos de expedición por habilidad; codicioso y pícaro en el botín de las expediciones; arrogante en las expediciones; ocultos que se descubren en cualquier salida (U7) |

**Para los testers:** nada cambia mientras vaya tras Beta (como T2.1: sin Beta, `npm run sim` y
`npm run calib` idénticos). Si se aprueba U8 (a), solo verán los nombres y frases nuevos, que dicen lo
mismo que hoy. Lo de fuera del combate (U7) también se puede atar a Beta (`engineNuevo() >= 2`) para
encenderlo todo a la vez.
