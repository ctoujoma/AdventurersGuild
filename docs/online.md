# Online con amigos y tablón de renombre

Estado: **decidido el 6 de diciembre; plan listo, sin empezar**. El usuario contesta en la página **«El Jarro en línea»**
(https://claude.ai/artifact/GBjEdEQKSU9AU5veZUpwoa; respuestas en su base de datos, colección
`respuestas`, un documento por decisión; copia de la página en `tools/decisiones-online.html`).
Lo contestado está abajo.

## Punto de partida

- El juego dejará la web y acabará en **Steam y Android** (motor por decidir).
- Todo gratis para nosotros. Probar el online antes de comprometerse.
- Combates, expediciones y asaltos salen de una semilla (`src/core/rng.ts`): con la misma semilla
  y los mismos toques, dos jugadores ven lo mismo. Basta con mandar los toques, no el estado.

## Servicios valorados (diciembre de 2026)

- **Epic Online Services (EOS):** gratis, une Steam y Android, no obliga a tener cuenta de Epic
  (por dispositivo, o entrando con Steam o Google). Trae tablones, estadísticas, salas, conexión
  directa y guardado. Sin kit para la web: solo nativo (C/C#, Android, iOS) y complementos para
  Godot y Unity. Depende del motor que se elija.
- **Steamworks + Google Play Juegos:** gratis, pero cada tienda por su lado.
- **Servidor propio** (Cloudflare Workers + Durable Objects, plan gratuito con tope diario):
  funciona ya en la web y en cualquier motor; lo mantenemos nosotros.

## Lo decidido (6 de diciembre)

- **N1 · Servicio:** Epic para cuentas, amigos y tablón; servidor propio solo si un modo lo pide.
  Los **logros** van aparte en cada tienda (Steamworks en Steam, Google Play Juegos en Android),
  definidos una vez en el juego a partir de las proezas (`core/feats.ts`).
- **N2 · Probar:** en la web de hoy, **sin servidor**. El duelo en directo se prueba con
  conexión directa entre los dos navegadores (WebRTC), pegando códigos. El tablón **espera a
  Epic**.
- **N3 · Identidad:** anónima al empezar; luego se ofrece vincularla a Steam o Google.
- **N4 · Amigos:** código de gremio de 5 letras (con Epic).
- **N5 · Encender el online (con cambios):** con una **sala**. Son dos: el **Palomar** (amigos,
  tablón y gaceta; construirlo enciende el online y pide aceptar la privacidad) y la **Arena**
  (duelos y torneos). Dónde va la Arena está por decidir, con bocetos y un prototipo: ¿una sala
  normal, un sitio concreto, el jardín (al tocarla lleva a otra escena) o el tejado al aire
  libre?
- **R1 · Qué mide (con cambios):** el renombre de la temporada y el rango de siempre, con
  pestañas para otras cifras (jefes caídos, asaltos aguantados…).
- **R2:** pestañas Amigos y Comarca. **R3 (con cambios):** temporadas por meses con trofeo; el
  trofeo se coloca libre en paredes o en sitios de la sala (eso pide antes rehacer los adornos:
  trabajo aparte para arte o interfaz). **R4:** nombre libre entre amigos y por piezas en la
  Comarca. **R5:** topes de lo posible y fuera quien los pase.
- **R6 · Dónde (con cambios):** en el Palomar y también en un menú. **Gaceta de la comarca:** la
  trae el cuervo, con lo más épico de cada amigo.
- **J1 · Primero:** el **duelo en directo**. Después, asaltar la taberna de un amigo (cuando esté
  el rework del combate). Más tarde, el jefe de la comarca y la expedición conjunta.
- **J2:** todo por turnos y en directo solo los duelos. **J3:** armas romas (heridas sí, muertes
  no), con **apuestas de oro o materiales** si los dos quieren. **J4:** el héroe prestado no
  muere. **J5:** en la expedición conjunta se reparte a partes iguales, con **hasta 6 héroes** en
  total. **J6 (para más adelante):** regalos (una ronda a un amigo), visitar su taberna en directo
  con propina, torneo mensual y caravanas de materiales. El gremio rival no se eligió.
- **El duelo espera al rework del combate.**

## Plan por pasos

**Dependen de otros:** el rework del combate (antes del duelo), el motor nuevo (antes de Epic) y
el rework de los adornos (antes del trofeo colocable).

0. **Lo que no necesita combate ni servidor** (se puede hacer ya, cuando el usuario diga):
   - (Hecha para el duelo.) Capa `src/platform/online.ts`: el juego le pide cosas (abrir duelo, mandar toques, subir
     tarjeta, leer tablón) y por dentro hoy hay WebRTC; con Epic cambia lo de dentro.
   - Contadores del tablón en `core/feats.ts` (renombre de la temporada, jefes, asaltos
     aguantados…) y **topes por día** contra trampas (R5).
   - Nombre del gremio por piezas (R4), con sus textos en `src/textos`.
   - Registro de «lo más épico» de la partida, para la gaceta.
1. **Dónde va la Arena** (decisión con bocetos y un prototipo): sala normal, jardín con escena
   propia o tejado. Encargo para el agente de arte o de interfaz. El Palomar es una sala normal.
2. **Duelo en directo** (prototipo hecho, abajo; en el menú con Beta; falta la Arena):
   - WebRTC con códigos: uno crea la invitación y se la pasa al otro por mensaje; el otro
     contesta con otro código. Servidores STUN públicos y sin TURN: en algunas redes no
     conectará, y hay que decirlo con un aviso claro.
   - Misma semilla, y solo viajan los toques (críticos, órdenes) en turnos marcados: los dos
     ven lo mismo. Comprobar al final que el resultado coincide.
   - 1 a 3 héroes por bando y armas romas. Apuesta opcional de oro o materiales, que tienen que
     aceptar los dos antes de empezar.
   - Se juega en la Arena (paso 1).
3. **Asalto a la taberna de un amigo** (por turnos, sin servidor): su código lleva una copia de
   la taberna y la guardia; tú atacas y le mandas la repetición en otro código.
4. **Epic, con el motor nuevo:**
   - Identidad (N3) y código de 5 letras (N4).
   - Palomar completo: tablón Amigos y Comarca con pestañas de cifras, temporadas por meses
     con trofeo, nombres (R4) y gaceta de amigos.
   - Duelo y asalto pasan a Epic (salas en vez de códigos).
   - Logros de Steam y de Google Play.
5. **Más tarde:** jefe de la comarca, expedición conjunta (hasta 6 héroes, partes iguales),
   regalos, visitas en directo con propina, torneo mensual y caravanas.

## El prototipo del duelo (25 de diciembre)

Hecho para saber qué es posible: **un duelo de verdad entre dos ordenadores**, sin tocar la partida.

- **Probarlo:** con Beta, «Pruebas multijugador» en el menú principal (`duelo/DueloApp.tsx`), los dos
  desde su juego. El enlace de la invitación abre la página suelta (`/duelo/`), que es la misma
  pantalla: si el amigo ya juega en ese navegador, sale con su taberna y sus héroes; si no, con
  héroes de prueba. `npm run duelo` la deja también en un fichero para mandar
  (`dist/duelo/index.html`). «Practicar solo» pelea contra la máquina.
- **Qué lleva:** hasta 4 contra 4 (se puede ir con menos). Cada uno elige entre **todos los héroes
  de su taberna** o uno de prueba por clase. Dos modos, que pone quien invita:
  - **Con todo** (de serie): nivel, atributos, rasgos, moral, equipo, armería, árbol y segundo especial
    de verdad. Los de prueba, al nivel de los suyos.
  - **Igualados:** todos a nivel 10 con la ficha de su clase; se eligen especial, reacción y arma (el
    árbol entero).
  La partida solo se lee; todos salen con la vida entera, sin heridas ni pérdidas. Pausa de 6 s para
  elegir blancos, sin «Auto», al mejor de tres.
- **Cómo va** (de dentro afuera):
  - `core/duelo.ts`: héroes contra héroes con el motor de siempre, sin tocarlo (el «espejo» y los
    avisos de héroe como intenciones). Perillas: `NIVEL_DUELO`, `VIDA_DUELO`, `PRIMERO`.
  - `core/duelo-ficha.ts`: la ficha de verdad. La calcula cada uno con `heroUnit` y la manda hecha; al
    llegar se mira campo a campo. Quien quiera trucarla, puede: es entre amigos. Si la ficha de pelea
    gana un campo nuevo, su test avisa de que falta aquí.
  - `core/duelo-sincro.ts`: los dos al mismo paso. Lo que pulsas vale 0,3 s después en los dos
    (`RETARDO`); cada segundo se comparan huellas de la pelea.
  - `platform/online.ts` (la capa del paso 0) y `online-codigo.ts`: WebRTC con códigos de unas 100
    a 200 letras. Con Epic solo cambia esto.
  - `duelo/`: la partida (`partida.ts`), la escena (`escena.ts`, con los gestos del visor) y la
    pantalla.
- **Medido** (dos máquinas, 4 contra 4): un duelo dura de 40 a 85 s; con el mismo equipo, el anfitrión
  gana el 48 % (de 500). Con todo, el nivel pesa mucho: nivel 14 contra 10 gana 114 de 120. Entre dos
  Chromium en la misma máquina, conecta en 0,1 s, también si el código se pega un minuto después.
- **En la misma wifi** (fallo visto entre un PC y un móvil): el navegador esconde la dirección de casa
  tras un nombre `.local` que muchas redes no encuentran, y muchos routers no dejan dar la vuelta por
  fuera. «Estamos en la misma wifi» pide permiso para el micrófono, lo único que hace que la enseñe
  (`aLaVista`); basta con uno de los dos. Reproducido y arreglado entre dos Chromium; falta confirmarlo
  en esa red. Una wifi de invitados que aísle los aparatos no tiene arreglo sin un servidor en medio.
  Si no conecta, el aviso de los 30 s enseña cuántas direcciones conoce cada uno.
- **De móvil a móvil, con datos** (medido con dos navegadores, cada uno tras un NAT de operadora
  simulado: una puerta por aparato, que se cierra a los 30 s sin tráfico y reabre en otro puerto):
  - Pasados 15 s el navegador deja de llamar y no hace caso a una dirección repetida: `busca` la da como
    nueva cada 12 s (`generation`). Quien invita sujeta su puerta con una respuesta provisional
    (`sujeta`). Con las dos cosas conecta tras 200 s de espera en los dos lados; antes, no.
  - Si el móvil **duerme la página** unos 30 s, el código muere y no hay forma de recuperarlo. Para que
    no se duerma, mientras hay un código a medias suena la lumbre (`platform/despierta.ts`): los
    navegadores dejan seguir a la página que suena. Si aun así se duerme, avisa y ofrece otro código.
    **Falta confirmarlo en móviles de verdad.**
  - La respuesta también es un enlace: al tocarlo, otra pestaña se la da a la que espera
    (`platform/entrega.ts`). Si quien invita lleva el juego instalado como app, se le manda el código.
  - Un código para dictar no cabe: solo la huella que asegura la conexión son 32 octetos (unas 77
    cifras), en cada sentido. Para uno corto hace falta un sitio donde encontrarse (puente o Epic).
- **Sin probar:** dos casas de verdad, Firefox y Safari. Sin TURN, en algunas redes no conectará
  (lo avisa a los 30 s).
- **Lo que no hace:** apuestas ni heridas. La Trampa no espera (nadie salta ni carga): actúa al momento. Desviar no para el segundo
  tiro y las inmunidades (Antídoto, Liberar) aún no valen contra especiales de héroe.

**Quién:** el paso 0 lo puede hacer un agente sin chocar con el rework de la interfaz (núcleo y
plataforma). El paso 1 es de arte o interfaz. El paso 2, el agente principal, tras el combate.

Relacionado: [`futuro.md`](futuro.md) apartados 7 y 8, y la fase 6 de [`plan.md`](plan.md).
