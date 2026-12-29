# Online con amigos y tablón de renombre

Estado: **en marcha**. Decidido el 6 de diciembre; el 25 se cambió Epic por **Cloudflare**. El usuario contesta en la página **«El Jarro en línea»**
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

- **N1 · Servicio (cambiada el 25 de diciembre):** **Cloudflare para todo** (emparejar, amigos y
  tablón); Steam y Google, solo para vincular la cuenta y los logros. Antes era Epic: el juego es web
  por dentro y saldrá empaquetado, así que Epic pedía dos integraciones nativas y no valía en la web.
  El servidor de casa del usuario se descartó para el juego público (tendría que estar siempre
  encendido, protegido y con internet).
  Los **logros** van aparte en cada tienda (Steamworks en Steam, Google Play Juegos en Android),
  definidos una vez en el juego a partir de las proezas (`core/feats.ts`).
- **N2 · Probar:** en la web de hoy, **sin servidor**. El duelo en directo se prueba con
  conexión directa entre los dos navegadores (WebRTC), pegando códigos. (Desde el 25 de
  diciembre, con el puente de Cloudflare; los códigos largos quedan de reserva.)
- **N3 · Identidad:** anónima al empezar; luego se ofrece vincularla a Steam o Google.
- **N4 · Amigos:** código de 5 letras la primera vez; después, de la lista.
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
  total. **J6 (para más adelante):** regalos (una ronda, materiales o equipo, **hecho**), visitar su taberna en directo
  con propina (**hecho**: [`palomar.md`](palomar.md)), torneo mensual y caravanas de materiales (**hechas**, como regalo). El gremio rival no se eligió.
- **El duelo espera al rework del combate.**

## Plan por fases

1. **Emparejar** (hecho y publicado el 25 de diciembre): código de 5 letras y el puente (`puente/`, con su
   `README.md`), que pasa los mensajes si no se puede conectar directamente.
2. **Amigos** (hecho y probado en móviles): abajo, «Los amigos». Con Beta, en El Palomar
   ([`palomar.md`](palomar.md)).
3. **Tablón de renombre** (hecho; falta probarlo en móviles): abajo, «El tablón (fase 3)». Está en El Palomar, con la
   **gaceta** encima ([`palomar.md`](palomar.md)).
4. **Steam y Play Store:** antes de publicar, resolver el **envío a Supabase**
   ([`telemetria.md`](telemetria.md)): hoy manda el nombre del gremio y la partida entera sin preguntar (se apaga
   en Ajustes). Pedir permiso o recortarlo, y contarlo en la página de privacidad y en la ficha de cada tienda.
   También, vincular la cuenta para no perder amigos ni puesto al cambiar de aparato,
   logros de cada tienda y `ORIGENES` del puente.

**Asaltar la taberna de un amigo** (en espera: el agente de combate puede retocar antes los asaltos). Si se prueba antes de tener
el asedio, cabe en «Pruebas multijugador» como los duelos: una copia de su taberna, tus héroes en el papel de
los bandidos y a mirar, sin perder nada. El motor de hoy (`core/assault.ts`) solo da órdenes y especiales a
quien defiende: mandar a los que atacan pide el asedio en los dos sentidos (F5 del combate).

**El juego que va encima**, sin orden cerrado: dónde va la Arena (sala normal, jardín o tejado: bocetos),
el Palomar, asaltar la taberna de un amigo (por turnos), apuestas y heridas en los duelos; y más
adelante, jefe de la comarca, expedición conjunta (hasta 6 héroes), regalos, torneo
mensual y caravanas. Los contadores del tablón y el registro de lo épico (`core/feats.ts`) se pueden
hacer ya, sin servidor.

## Los amigos (fase 2)

- **Código fijo y peticiones** (27 de diciembre): al ponerse apodo, cada jugador tiene un código de 8 letras
  (`BCDF-GHJK`), siempre el mismo, con su enlace (`#amigo=…`). Con él se le pide amistad aunque no esté: la petición
  espera en su buzón y contesta cuando entre; el que pidió se entera al volver. Se puede sacar otro o borrarlo.
  Pantallas: `ui/AmistadPalomar.tsx`. El código de 5 letras queda para los duelos sueltos.
- **Apodo:** libre, 20 letras; se pide al reparar El Palomar y se cambia en la pestaña Amigos. Los amigos lo ven con la
  taberna debajo. Puede repetirse (quien distingue es el código). En la Comarca no sale. Es del navegador, no de la
  partida. Con Steam o Google (fase 4), se propondrá el de esa cuenta.
- **Contra pesados:** 20 peticiones pendientes como mucho, de cada lado. Al rechazado no se le dice y su petición no
  vuelve a salir en 30 días; las de quien se ha quitado se rechazan solas (`quitados`). Nadie entra en la lista de otro
  sin que se lo pida: el «sí» solo vale si había petición.
- **Guardarse tras un duelo** (también vale): ya juntos, uno lo pide y el otro acepta. Cada juego lleva su lista (`platform/amigos.ts`,
  en `localStorage`, hasta 40) y una llave al azar; quién eres sale de ella (su huella). Sin cuentas. Si se
  borran los datos del navegador, se pierde (fase 4).
- **Quién está y retar:** con Beta y algún amigo, el juego se conecta a su **buzón** en el puente
  (`puente/buzon.ts`), también desde la taberna. «Está» es tener el juego delante. El reto lleva el código de
  una sala; sale un aviso encima de la taberna (no a medio asalto) y dura 2 minutos. Con el duelo
  abierto, el reloj de la taberna se para.
- **Privacidad:** el puente no guarda las listas de amigos: las ve mientras se está conectado. De quien tiene apodo
  guarda su código y las peticiones (apodo y taberna de quien las manda) hasta que se contestan o pasan 30 días. Sin
  apodo no guarda nada. Solo se ven los
  que se tienen los dos.
- **Quitar** hace también de bloquear: el otro deja de verte y no puede retarte.
- **Volver si se corta** (`platform/puente.ts`, `hilo.ts`): la sala sigue abierta toda la partida. A los 6 s
  sin oír al otro se intenta volver, directo o por el puente, y se repite lo que faltara; se espera 2
  minutos. Si se cierra o se recarga la página, no se puede volver.

## El tablón (fase 3)

- **Dónde:** en El Palomar ([`palomar.md`](palomar.md)), planta de la posta (nivel 2). Amigos y Comarca, y cuatro cifras: fama, jefes,
  asaltos y encargos. Al lado, el rango de siempre; en la Comarca, el podio del mes pasado.
- **Copa de temporada** (26 de diciembre): los tres primeros en fama de la Comarca se llevan una de oro, plata
  o bronce. Es un trofeo como los demás: arcón, pared del salón, se vende y lo pueden robar. Se mira una vez al
  empezar el mes, con el juego abierto y nada delante (`miraPremio`, acción `copa`). Colocar trofeos donde uno
  quiera sigue pendiente de rehacer los adornos.
- **Qué cuenta** (`core/temporada.ts`, `temporada` en la partida): lo ganado en el mes, en hora universal.
  Perder fama no resta. Lo ganado antes de estrenarlo no se sabe, así que el primer mes empieza ese día. Lo
  sacado con el modo prueba no suma, y usarlo deja fuera de la Comarca ese mes. Al empezar otra partida se
  conserva en el puente la mejor cifra.
- **En el puente** (`puente/tablon.ts`): una base de datos por mes, que se borra sola al acabar el
  siguiente. Se manda al mirar el tablón, al dejar el juego y cada 10 minutos (`platform/tablon.ts`).
- **Trampas (R5):** `TOPES`, lo más que puede subir cada cifra por minuto. Lo que se pase se recorta; quien
  pase del triple, fuera de la Comarca ese mes. Un tramposo con paciencia cabe: antes de dar premios harán
  falta más controles.
- **Privacidad:** nada sale hasta aceptarlo, aparte para los amigos y para la Comarca. En la Comarca, nombre
  por piezas y nunca quién es. A un amigo se le ve solo si os tenéis los dos. «Borrar mis datos» quita este
  mes y el pasado. Falta la página de privacidad que pedirán las tiendas (fase 4).
- **Las piezas del nombre** se guardan por posición: en `textos/*/tablon.yaml` solo se añade al final.
- **Si crece mucho:** saber tu puesto cuenta filas; con miles de gremios habrá que guardarlo hecho para no
  pasar del plan gratuito.

## El prototipo del duelo (25 de diciembre)

Hecho para saber qué es posible: **un duelo de verdad entre dos ordenadores**, sin tocar la partida.

- **Probarlo:** con Beta, en El Palomar reparado o, en modo prueba, «Pruebas multijugador» en el menú principal (`duelo/DueloApp.tsx`), los dos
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
  La partida solo se lee; todos salen con la vida entera, sin heridas ni pérdidas. Pausa de 15 s para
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
    a 200 letras.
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
- **Con el puente** (`platform/puente.ts`): un código de 5 letras y nada que devolver. Al juntarse prueban
  a ir directos hasta 7 s; si no pueden, siguen por el puente. Mientras no han empezado, a quien se le
  corta vuelve solo a su sitio, así que se puede cambiar de app. Probado con el puente de verdad en local
  (`wrangler dev`) y dos Chromium: directo, 0,3–0,8 s; con la conexión directa cerrada, 7 s y la pelea va
  igual. Repetido con el puente publicado: 0,8 s directo, y 8 s y unos 50 ms por el puente. Los códigos largos quedan de reserva («¿No conecta?») si no se llega al puente. El
  código no caduca mientras alguien espera (3 h como mucho); si la sala se pierde, se saca otro solo.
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
    cifras), en cada sentido. Para uno corto hace falta un sitio donde encontrarse (el puente).
- **Sin probar:** dos casas de verdad, Firefox y Safari. Sin TURN, en algunas redes no conectará
  (lo avisa a los 30 s).
- **Lo que no hace:** apuestas ni heridas. La Trampa no espera: actúa al momento. Desviar no para el segundo
  tiro y las inmunidades (Antídoto, Liberar) aún no valen contra especiales de héroe.

## Una sola escena de pelea (aprobado por el usuario, 25 dic)

Para que lo que se mejore en las peleas salga también en el duelo sin copiarlo. Solo cambia lo que se ve y se
oye: ni reglas ni motor. Los asaltos a la taberna (otra escena, en 3D) quedan fuera.

| Parte | Qué | Estado |
| --- | --- | --- |
| 0 | Fotogramas de referencia: `npm run escena -- grabar <fichero>` antes de tocar la escena y `comparar` después (un minuto; con un filtro, menos). | hecho |
| A | La escena del visor (`Gente`, `Guion`) admite héroes en los dos bandos: cada uno se cuenta y se pinta desde su lado (`Gente.lado`), el otro en espejo. `Vivo.contra` lleva al otro bando y `enPareja` junta los dos guiones. Las peleas de hoy, idénticas (`npm run escena`). | hecho |
| B | Lo que suena y lo que pesa cada golpe, fuera de `ui/BossFight.tsx`: `sonidoPelea` (`ui/sonPelea.ts`). Las peleas de hoy, iguales (comprobado con 360). | hecho |
| D | El equipo de cada héroe (armadura, modelo y calidad del arma, legendaria, parche y cicatriz) viaja al otro jugador, solo para dibujarlo (`core/duelo-aspecto.ts`; `peleadorDe` lo da como las demás peleas). Lo que no se conozca de lo que llega se quita, sin rechazar el equipo. | hecho |
| C | El duelo usa todo eso (`duelo/enVisor.ts`) y se ha borrado `duelo/escena.ts`: lo que se mejore en las peleas sale también aquí. | hecho; falta probarlo entre dos móviles |

**Decidido:** en el duelo los golpes se ven 0,25 s después de ocurrir, pero los avisos y la reacción salen al
momento; en «Igualados» se ve la armadura de cada uno y el arma elegida (con su aspecto, si es la que lleva
puesta); y el final va con cámara lenta y cartel, como en los jefes. El instante quieto y la cámara lenta son
solo del dibujo: `Partida.mueve` y `core/duelo-sincro.ts` no se tocan. Sin cámara lenta al
avisar de algo que puedes parar: cambiaría el ritmo de los dos. (Las maestrías de arma cuentan desde el 29 dic.)

**Quién:** el paso 0 lo puede hacer un agente sin chocar con el rework de la interfaz (núcleo y
plataforma). El paso 1 es de arte o interfaz. El paso 2, el agente principal, tras el combate.

Relacionado: [`futuro.md`](futuro.md) apartados 7 y 8, y la fase 6 de [`plan.md`](plan.md).
