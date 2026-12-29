# Encargo: el combate nuevo (orquestador)

Para el agente que coordina el rework del combate. **Todo lo decidido está en
[`../propuesta-combate.md`](../propuesta-combate.md)** (auditoría con cifras, propuesta, decisiones
CB1–CB15 con su explicación y, en el §6, las respuestas del usuario y lo acordado; todas en la
opción (a)). Léelo entero antes de nada, junto con `CLAUDE.md`, [`../decisiones.md`](../decisiones.md)
y [`../agente-principal.md`](../agente-principal.md) (mapa del código). Si algo de aquí choca con la
propuesta, manda la propuesta.

## Tu papel

Eres el **orquestador**: no programas las tareas grandes, las repartes. Por cada fase y tarea
lanzas un agente con un encargo que se baste solo, revisas lo que entrega, llevas el estado y
hablas con el usuario. Programa tú solo lo pequeño (documentación, estado, retoques al integrar).

- **Agentes anidados:** un agente por fase (el **jefe de fase**) que a su vez lanza un agente por
  tarea y revisa sus PR antes de devolverte el resultado. Si tu entorno no deja que un agente lance
  otros, lanza tú uno por tarea y haz tú de jefe de fase. Si tienes sesiones en la nube
  (`create_session`), puedes usarlas para las tareas largas e independientes.
- **Encargo de cada agente** (escríbelo completo; no conoce esta conversación): qué hacer y por
  qué, los ficheros, las decisiones CB que aplican (cítalas), los criterios de «hecho» de abajo, las
  comprobaciones y que entregue un PR contra `main` con cifras de antes y después.
- **En paralelo solo lo independiente** (se indica en cada fase). Lo que toca `core/fight.ts`,
  `core/combat.ts` o `core/assault.ts` va en serie: son los mismos ficheros.
- **Estado:** crea y lleva [`../combate-estado.md`](../combate-estado.md) (tabla: tarea, agente,
  rama, PR, estado, notas). Ponlo al día al lanzar y al cerrar cada tarea. Al acabar cada fase, un
  resumen corto al usuario.

## Reglas para todos

- Español en código, comentarios, textos y PR; breve. Textos del juego en `src/textos/es/*.yaml`
  con `t()` (frases enteras, ICU). Ver [`../textos.md`](../textos.md).
- Una rama por tarea desde `main` actualizado y **un PR por tarea contra `main`**. **No se fusiona
  sin el usuario**: el PR se deja abierto y se le avisa.
- Antes de subir: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run
  build`.
- **Cifras:** todo cambio de reglas lleva en el PR la tabla de `npm run combate` de antes y de
  después (desde F0). Objetivos (principio 2): «a tu medida» 50–60 % sin tocar, «fácil» ≈ 85 %,
  «difícil» ≈ 20 %; jugando bien, 15–20 puntos más; ninguna clase ni trío que lo gane todo.
  Además `npm run sim` y `npm run calib` sin empeorar el resto del juego.
- **Determinismo:** el motor sigue siendo determinista con semilla y órdenes con su paso. Nada de
  `Math.random` ni tiempo real dentro del motor.
- **Peleas guardadas (CB10):** desde F0 cada pelea guardada lleva su versión del motor. **El motor
  de hoy (v1) no se toca nunca más**: todo cambio de reglas va al motor nuevo (v2). Las repeticiones
  viejas tienen que seguir viéndose igual (`core/peleas.test.ts` por versión).
- **Interfaz (CB7): es la mitad del trabajo.** Toda pieza que se ve empieza con maquetas (una página
  o capturas con `tools/shots/`) que aprueba el usuario antes de programarla, y acaba con capturas
  en el PR, en escritorio (1280 × 760) y móvil (420 × 860).
- **Arte:** no dibujes enemigos ni héroes; pide lo que haga falta con un encargo en
  `docs/encargos/arte-combate.md` para el agente de arte (ver [`../plan-arte.md`](../plan-arte.md)).
- **Online:** hay otro agente con el futuro online del juego. El combate solo le pide guardar copias
  de tabernas y grupos y pasar órdenes; coordina con él (por el usuario) antes de F6.
- Si guardas algo nuevo en la partida, conversión en `core/convert.ts` y `SAVE_VERSION`.

## Fases y tareas

Las dependencias mandan; dentro de cada fase, lo marcado «en paralelo» puede ir a la vez.

### F0 · Medir y versionar (antes que nada)

- **T0.1 · `npm run combate`.** A partir de `tools/medir-combate.ts`: curvas de victoria por modo
  (jefe, expedición, asalto, ladrón y, desde F4, encargo), por clase y trío, por nivel y con equipo;
  sin tocar y con un jugador «que sabe» (como `smart` en `tools/calib.ts`). Salida en tabla y en
  JSON (para comparar). Deja las cifras de hoy en `docs/combate-cifras.md`.
- **T0.2 · Versión del motor.** Campo de versión en todas las peleas guardadas (jefe, expedición,
  encargo, asalto); el motor de hoy congelado como v1 (copia aparte o selección por versión) y v2
  como el que cambia. `peleas.test.ts` por versión.
- En paralelo: T0.1 y T0.2.
- **Hecho:** las cifras de la auditoría (§1 de la propuesta) salen con `npm run combate`; una partida
  vieja repite sus peleas igual.

### F1 · Arreglos y cara (cambia resultados: avisar en el PR)

- **T1.1 · Arreglos de reglas (v2).** IA justa: la IA lleva cada héroe y cada mecánica que el
  jugador no ha tocado, y solo esa (hoy tocar un crítico apaga los de la IA: `heroCrit` y `special`
  en `fight.ts`). El escalón de los bandidos (`BANDIT_SPLIT`; que la curva de aguante baje poco a
  poco). Los guardias de la cámara (hoy caen más que en la puerta). Robo solo si llegan a la cámara
  y asalto por grados (repelido, se llevaron algo, saqueo). **Muerte por sobredaño (CB5):** solo
  puede morir quien cae; el motor apunta cuánto por debajo de 0 le deja el último golpe y la
  probabilidad es la del sitio por un factor que crece con ese sobredaño respecto a su vida;
  calibrado para que haya las mismas bajas que hoy.
- **T1.2 · Cara y golpe (interfaz, sin tocar reglas).** Maquetas primero. Pelea a pantalla
  completa; una barra común (enemigos arriba con vida; héroes abajo); pantalla de resultado (quién
  destacó, daño y curas, experiencia y niveles, heridas, botín, «Ver otra vez»); golpe con pausa
  (60–80 ms), temblor, destello y cámara lenta en el final; ×1/×2 y «Saltar». En el asalto, cámara
  que sigue la pelea y la tira de retratos que no tape.
- En paralelo: T1.1 y T1.2.

### F2 · Las cuentas (CB2)

- **T2.1 · Ficha de combate.** `combatStats(héroe, equipo, contexto)` para todos los modos (y las
  tiradas que queden). Fuerza, vida y golpe cuerpo a cuerpo; Destreza, ritmo, esquiva y crítico;
  Mente, habilidades y curas; vida base por clase menos atada a la Fuerza. Equipo por ranura (arma,
  golpe; cuerpo, defensa y vida; complemento, su ventaja) con las ventajas dentro del motor
  (guardia, suerte, amuleto, emboscada). Defensa que multiplica (`golpe × 20 / (20 + def)`), 5–10 %
  de fallos y esquivas, iniciativa.
- **T2.2 · Recalibrar** `FOE_TUNE`, bandidos y expediciones hasta los objetivos (va tras T2.1).
- **Hecho:** ningún trío por debajo del 25 % ni por encima del 85 % en la pelea de referencia; la
  curva por dificultad es una rampa (de 85 % a 20 % en un margen ancho).

### F3 · Intención y respuesta (CB3, CB4, CB6, CB7, CB9, CB11)

- **T3.1 · Enemigos en datos.** Repertorio de 10–12 movimientos en código (golpe, carga, barrido,
  conjuro, cura, invocar, escudo, veneno, agarre, huir con botín, furia) con parámetros (fuerza,
  recarga, aviso, a quién apunta). Cada enemigo, **solo datos** (`FoeDef`): cifras, 1–3 movimientos,
  preferencia de blanco y perfil de efectos; los jefes, con fases. Pasar todos los de hoy (jefes,
  esbirros, familias de las expediciones, bandidos con tipos: matón, arquero, ganzúa y cabecilla).
  `npm run combate` saca la dificultad de cada ficha: un enemigo nuevo se calibra solo.
- **T3.2 · Clases.** Pasiva, ataque y respuesta (tabla del §3.2). El ataque se lanza a mano y la IA
  solo lo lanza si no tocas a ese héroe. De salida 1 ataque y 1 respuesta por clase, pero con la
  estructura para un abanico por clase que se abre con el nivel y se elige por héroe (CB9). Cámara
  lenta (30 %) al tocar a un héroe (CB6). El crítico pasa a contraataque al responder bien y se
  quita el rombo (CB7).
- **T3.3 · Interfaz de intenciones.** Maquetas primero: icono de intención con cuenta atrás sobre
  cada enemigo, telegrafía en el suelo (zona de área, línea de carga, círculo de conjuro), dos
  botones por héroe. Encargo de arte para iconos, telegrafías y poses (guardia, esquiva).
- **T3.4 · El visor como arena de los jefes (CB11).** Los jefes pelean en el visor
  (`world/visor/`); `world/battle.ts` se jubila. Con el agente de arte para los efectos de cada jefe.
- En paralelo: T3.1 con las maquetas de T3.3 y con T3.4; T3.2 tras T3.1.

### F4 · Una regla para todo (CB1, CB5, CB8, CB9)

- **T4.1 · `applyFight(resultado, contexto)`** para todos los modos (heridas, muerte por sobredaño
  de T1.1, desgaste de las expediciones en el contexto) y el enemigo que escala igual en todos.
- **T4.2 · Encargos con el motor (CB1):** decide la pelea; adiós a la tirada y a `questFight`;
  recalibrar el tablón. Encargos siempre solos, con las tácticas.
- **T4.3 · Qué se juega:** expediciones solas salvo las peleas importantes (guardianes, emboscadas
  grandes, élites), que avisan con «Jugar» o «Que se las apañen»; un ajuste para que avisen todas.
  Jefes y asaltos, en directo si estás.
- **T4.4 · Dos filas (CB8):** delante, cuerpo a cuerpo y cargas; detrás, áreas y tiros. Un cuerpo a
  cuerpo detrás **sale, pega y vuelve**: golpes más espaciados y, mientras está delante, le alcanzan
  las cargas y el cuerpo a cuerpo. Se elige en la hoja del grupo y se cambia arrastrando.
- **T4.5 · Tácticas y habilidades por héroe (CB9):** reglas de una lista (condición y acción) con
  unas de serie por clase; elegir qué ataque y qué respuesta lleva cada héroe del abanico de su
  clase.

### F5 · Asedio y primera raid (CB12)

- **T5.1 · `Siege` a partir de `Assault`,** sin bandos fijos (atacantes y defensores). La taberna
  asaltada pasa a ser un caso, con las mismas cifras que antes (peleas de referencia).
- **T5.2 · El campamento de la banda que te asaltó:** sale tras un asalto (o por chivatazo);
  explorar (niebla en las zonas), grupo y entrada, papeles; tiendas, hoguera, cofre y empalizada;
  órdenes nuevas de retirada e ir en silencio; botín, fama y represalia.
- **Balcón del recibidor (idea del usuario, 19 dic; aprobado para esta fase):** el piso de arriba
  es un balcón, no una sala: ahí se ponen héroes de ataque a distancia que disparan a los
  asaltantes. **Obras y arte, hechos (20 dic, elegido por el usuario entre bocetos):** el recibidor
  crece a dos alturas (`maxH: 2`; la planta de arriba no encarece sus mejoras). Dentro sigue alto
  hasta el techo y lo cruza una pasarela con barandilla, de la puerta de la escalera (derecha) a
  la del balcón (izquierda); fuera, el balcón vuela sobre el patio delante de esa puerta. Todo en
  `world/rooms/pasarela.ts` (`hasWalk`, medidas `WALK_*` y `BALC_*`) y `RoomScene.walkway` /
  `RoomScene.balcony`. Nadie anda aún por la pasarela ni el balcón. Falta decidir con el usuario:
  cuántos caben, qué alcance tienen y si los atacantes pueden subir (por la escalera de siempre).
- **Después (no olvidar, nota del usuario):** los parajes de las expediciones (cueva, mina, torre,
  ruinas), la guarida y la taberna rival.

### F6 · Multijugador (CB13, CB14; con el agente del online)

- Fantasma por código con tácticas guardadas; marca **PvP o PvE** por jugador (PvE ni asalta ni
  puede ser asaltado; cambiarla tiene una espera de unos días); asaltos asíncronos con tope de botín
  y tregua; más tarde, el duelo en directo 3 contra 3 (solo viajan órdenes).

## Cómo empezar

1. Lee la propuesta, crea `docs/combate-estado.md` con todas las tareas en «pendiente».
2. Lanza el jefe de F0 (o T0.1 y T0.2 a la vez).
3. Al cerrar F0, enseña al usuario `docs/combate-cifras.md` y lanza F1 (T1.1 y T1.2 a la vez; las
   maquetas de T1.2, al usuario antes de programar).
4. Sigue fase a fase. Ante cualquier duda de diseño que no resuelva la propuesta, pregunta al
   usuario en vez de decidir.
