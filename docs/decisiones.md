# Decisiones

Registro de lo decidido con el usuario, por bloques y de lo troncal a lo menudo. El usuario
contesta en la página **«Decisiones del Jarro»** (https://claude.ai/artifact/5MgZx3bgd3pJQay91rDtjk;
sus respuestas se leen con la herramienta de datos del artefacto, colección `decisiones`; copia de
la página en `tools/decisiones.html`). Este fichero copia lo que contesta; lo aprobado está en el
[plan](plan.md), «Plan de ataque». De dónde sale cada punto: [`revision-critica.md`](revision-critica.md).
Última lectura: 12 de noviembre (todo contestado).

Estados: Aprobada; Aprobada con cambios (los cambios, en su nota, ya incorporados); Rechazada;
Pendiente.

## Por aclarar antes de empezar cada fase

- **A9 y los rangos (decidido, 12 de noviembre):** si se cae de rango, lo ya construido se
  queda; solo se bloquea construir lo nuevo de ese rango hasta recuperarlo.
- **A4 + A5 (decidido, 12 de noviembre):** la guardia no cuenta como «días sin salir» para el
  aburrimiento, pero la guardia sigue costando moral para que el jugador tenga que ir rotando
  (que no deje a alguien de guardia para siempre).
- **A2 y el patio (C8, más adelante):** si el patio acaba con un veterano que enseña, esa
  experiencia también respeta el tope de 99 (solo se sube de nivel peleando).
- **X4 (decidido, 22 de noviembre, EX1):** el tope de 1 a 4 lo da el nivel de la sala de mapas;
  su tamaño, cuántas expediciones a la vez.
- **C7, D1 y E1:** aprobados, pero el usuario pidió verlos antes: bocetos primero.

## 1 · El bucle del juego

Lo troncal: de esto depende casi todo lo demás.

### A1 · La fama se gana con encargos — Aprobada

Lo pasivo del salón (los nobles a diario, el cuervo, los tapices) pasa a ser casi nada. La fama sale de los encargos y las historias, y de algunos incidentes y decisiones. Los asaltos ganados la siguen dando. Después, comprobar a qué día se llega a cada rango.

Por qué: Tu partida: día 219 en Leyenda (638 de fama) con solo 12 encargos; los nobles daban de +1 a +5 al día. Dónde: plan.md, fase 1, punto 15.

Plan: Fase 1 · Arreglos y números. **Hecho** (12 de noviembre).

### A2 · Se sube de nivel peleando de verdad — Aprobada

Entrenar en el patio da poca o ninguna experiencia y nunca pasa de 99. Defender un asalto sí sube de nivel (se quita el tope de 99).

Por qué: Hoy es al revés: el patio sube de nivel y los asaltos se quedan en 99. Cinco de tus héroes llevan meses a un punto de subir. Dónde: plan.md, fase 1, punto 14.

Plan: Fase 1 · Arreglos y números. **Hecho** (12 de noviembre).

### A3 · Un tablón a la medida de los héroes — Aprobada

Cada tablón trae de todo, medido con los héroes que hay en casa: alguno fácil, alguno a su medida y alguno difícil. El rango sube el techo (lo más difícil que puede salir y lo que paga), no el suelo.

Por qué: La dificultad sale solo del rango. Con la fama pasiva, el tablón se puso en Leyenda con héroes de nivel 1 a 4. Depende de: A1. Dónde: core/generate.ts (generateQuest).

Plan: Fase 2 · El bucle. **Hecho** (12 de noviembre).

### A4 · Algo que empuje a mandar héroes — Aprobada

Que no se pueda llevar el gremio sin aventuras.

Elegida: (c) Las dos.

Por qué: La taberna saca unas 600 a la semana y paga los 399 de sueldos; todos tus héroes están a 100 de moral sin salir. Depende de: A1.

Nota del usuario: valorar perder fama.pensar que pasa si un jugador deja de jugar unos dias y vuelve, dejamos un cap por debajo?queno pueda caer de rango, se quede justo al inicio del rango en el que estaba? que caiga al de abajo como minimo?

Respuesta: Lo de perder fama va en A9 (nueva): con el juego cerrado no se pierde (como los pagos); jugando, baja poco a poco si no se mandan encargos. Elige allí hasta dónde puede bajar.

Plan: Fase 2 · El bucle. **Hecho** (12 de noviembre).

### A5 · La guardia tiene un coste — Aprobada

Que estar de guardia no sea gratis ni para siempre.

Elegida: (b) Cuenta como un trabajo: quien guarda no descansa (sin moral extra).

Por qué: En tu partida, 4 de 13 héroes llevan meses de guardia y nunca salen.

Nota del usuario: poner un indicador cuando un heroe tiene moral baja, y avisar que estar sin dormir no recupera moraly estar de guardia la va reduciendo.

Respuesta: Apuntado también: una marca de moral baja en el retrato y en la ficha, y el aviso de que quien está de guardia no duerme, no recupera moral y la va perdiendo.

Plan: Fase 2 · El bucle. **Hecho** (12 de noviembre).

### A6 · Un solo motor para las peleas — Aprobada

Jefes, asaltos y el ladrón pelean con el mismo motor: mismas unidades, golpes, habilidades, críticos, órdenes y registro para la escena. Los encargos sueltos siguen con tiradas, calibradas contra él. Los informes viejos se tienen que poder seguir viendo.

Por qué: Hoy hay tres bucles de pelea distintos más las tiradas. Las expediciones traerían el quinto. Depende de: A2. Dónde: revision-critica.md, punto 6.

Plan: Fase 4 · Un solo motor de pelea. **Hecho** (13 de noviembre): `core/fight.ts`; jefes, asaltos y ladrón dan lo mismo que antes (116 peleas de referencia).

Ampliación (usuario, 4 de diciembre): las peleas de los encargos sueltos se **escenifican** con el motor. La tirada sigue decidiendo, pero se sabe al empezar la pelea y se juega una pelea de verdad que acaba igual (`core/questFight.ts`); la tira la repite con sus cifras. A revisar más adelante: que el motor decida los encargos (habría que recalibrarlos).

### A7 · Las expediciones, después del tablón y del motor — Aprobada

Orden de trabajo: primero A3 y A6, luego las expediciones (bloque 7).

Por qué: Las expediciones son la versión larga de los encargos y traen peleas: mejor sobre lo nuevo que rehacerlas. Depende de: A3, A6.

Nota del usuario: como consideres,las expediciones se haran cuando terminemos este plan de pulido general.

Respuesta: De acuerdo: las expediciones, al acabar este plan de pulido.

Plan: Fase 8 · Expediciones (agente de expediciones).

### A8 · Bajas de verdad en lo difícil — Aprobada con cambios

En los encargos de peligro alto y letal se vuelve a perder gente de vez en cuando: más bajas al fracasar, alguna en un éxito parcial letal, y el clérigo salva solo a veces. Más desaparecidos que muertos: vuelven a los pocos días, y la capilla sube la probabilidad (así sirve de algo). Objetivo: en lo difícil, una baja cada 15 o 20 encargos; en lo fácil, casi nunca.

Elegida: (a) Más desaparecidos que muertos (7 de cada 10).

Por qué: En el simulador (estrategia normal) muere 0,38 héroes cada 100 encargos y solo sale mal el 3 %. Al salir mal, un clérigo en el grupo o un cobarde evitan casi siempre la baja. En tu partida, ninguna en 219 días. Depende de: A3. Dónde: core/resolve.ts (bajas), balance.ts (FAIL_CASUALTY).

Nota del usuario: apuntar para plan futuro que haya alguna forma de revivir a los caidos(Muertos), viendo un anuncio quizas, o con algun objeto/item legendario que pueda usarse para revivir a 1 caído.

Aclaración: Elegido (a). Lo de revivir caídos (anuncio u objeto legendario de un solo uso) queda en futuro.md.

Ajuste (12 de noviembre, el usuario): bajas del éxito parcial difícil al 35 % (antes 45 %). Revivir caídos: varias ideas en futuro.md, que no se olvide.

Plan: Fase 2 · El bucle. **Hecho** (12 de noviembre).

### A9 · Perder fama: hasta dónde — Aprobada

Si pasan días sin mandar encargos, la fama baja poco a poco. Con el juego cerrado no se pierde, igual que los pagos.

Elegida: (b) Puede caer al rango de abajo, pero no más.

Por qué: Tu nota en A4. Depende de: A4.

Aclaración: Por aclarar: al bajar de rango, lo ya construido se queda (plantas, niveles, salas); solo no se puede construir lo de ese rango hasta recuperarlo.

Plan: Fase 2 · El bucle. **Hecho** (12 de noviembre).

## 2 · Arreglos rápidos

Fallos y textos. No dependen de nada: se pueden hacer ya.

### B1 · «Sugerir» prueba todas las combinaciones — Aprobada

Con 13 héroes y 4 plazas son 1.092 grupos: se prueban todos y se queda el mejor. Con un test de un encargo de tres pruebas.

Por qué: En tu partida propone a un solo héroe con un 0 % donde hay un grupo con un 86 %. Dónde: core/suggest.ts.

Nota del usuario: siempre que no sea destructor para la performance..

Respuesta: Son 1.092 grupos como mucho y cada cuenta es rápida: en el móvil no se nota. Si hiciera falta, se dejan fuera los héroes que no aportan nada al encargo.

Plan: Fase 1 · Arreglos y números. **Hecho** (12 de noviembre).

### B2 · La sastrería no se queda bloqueada — Aprobada

Si el héroe al que cosen ya no está (despedido, desertor o caído), se cancela y se devuelve el oro. Aviso al mandar de encargo a alguien al que le están cosiendo.

Por qué: Hoy el trabajo se queda para siempre y ocupa el único hueco de la sastrería. Dónde: core/crafting.ts (stepCrafts).

Nota del usuario: que quede en pausa el trabajo del sastre si el heroe esta de mision (encargo o exploracion), desde la sastreria podemos cancelar para liberar spot o sino lo recupera cuando vuelva (y no este durmiendo, por si llega de noche y va a dormir, la sastreria espera a mañana)

Respuesta: Incorporado: el trabajo se pausa mientras está de misión (encargo o expedición); desde la sastrería se puede cancelar para liberar el hueco; si vuelve de noche, se sigue por la mañana. Si ya no está en el gremio, se cancela y se devuelve el oro.

Plan: Fase 1 · Arreglos y números. **Hecho** (12 de noviembre).

### B3 · Textos de los asaltos bien escritos — Aprobada

Cada banda con su número («llegaron los Hermanos Cuervo») y las faltas de los informes corregidas.

Por qué: Hoy sale «había llegado los Hermanos Cuervo» o «Era las Ratas del Vado». Dónde: data/raids.ts.

Plan: Fase 1 · Arreglos y números. **Hecho** (12 de noviembre).

### B4 · La forja dice lo que hace — Aprobada

«+N al arma de cada héroe» (no a cualquier objeto) y, además, lo que da como taller.

Por qué: Hoy dice «+2 al objeto que lleva puesto cada héroe» y solo suma al arma. Dónde: data/labels.ts.

Nota del usuario: esa pasiva esta desactualizada, la forja deberia tener otro efecto, aumentar el % de que salga de mejor calidad el cafteo por ejemplo, y el tamaño de la sala deberia poder meter mas herreros a trabajar, que tambien reduciria el tiempo de crafteo

Respuesta: De acuerdo: la forja deja de afilar armas y entra en el modelo nuevo de talleres (B8).

Plan: Fase 3 · Talleres. **Hecho** (12 de noviembre).

### B5 · El precio de venta sigue a la rareza — Aprobada

Legendario por encima de épico, raro, bueno y común, sin depender del rango ni de dónde salió.

Por qué: La Hoja de Vadoverde (legendaria) vale 120 y un escudo raro 150; el mismo objeto vale 50 o 150 según cuándo salió.

Respuesta: Propuesta: un tramo de precio por rareza (por ejemplo común 10–20, bueno 25–40, raro 50–90, épico 100–160, legendario 200–350) y, dentro del tramo, según lo que da el objeto y su tipo. Te lo traigo con números en la fase 3.

Plan: Fase 3 · Talleres. **Hecho** (12 de noviembre).

### B6 · Informes con tope y «Leído todo» — Aprobada

Se guardan los últimos 50 informes y el correo tiene un botón «Leído todo».

Por qué: Tu partida guarda 30 informes, 20 sin leer, y el guardado crece sin fin.

Plan: Fase 1 · Arreglos y números. **Hecho** (12 de noviembre).

### B7 · Talleres: «sale raro» en vez de «de las buenas» — Aprobada

Desde las cinco rarezas, «bueno» es otra rareza (la verde). Los talleres sacan raros y lo dirán así.

Por qué: La ficha dice «Sale de las buenas 8 %» y debajo «Raro». Dónde: ui/panels/WorkshopInfo.tsx.

Nota del usuario: ok! puede dar comun, buena y raro entonces? relacionar con el nivel de la sala (ver comentario en punto anterior sobre forja) y dejar tamaño de sala para poder meter a mas trabajadores = a mas velocidad de crafteo

Respuesta: Sí: según el nivel de la sala saldrá común, bueno o raro, y el tamaño da más puestos y más velocidad. Va en B8 (nueva).

Plan: Fase 3 · Talleres. **Hecho** (12 de noviembre).

## 3 · Navegación y fichas

Dónde está cada cosa y cómo se ordenan las fichas.

### C1 · Pestañas: Tablón · Mapa · Héroes · Gremio — Aprobada

El mapa pasa a tener pestaña (con los grupos fuera). La taberna es lo que se ve al cerrar los paneles; la pestaña «Taberna» desaparece.

Por qué: El mapa se abre con un banderín pequeño; la pestaña «Taberna» solo cierra paneles.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### C2 · El arcón dentro de Héroes — Aprobada

Héroes · Barra · Tareas · Equipo: el equipo es de los héroes.

Por qué: Hoy está en Gremio › Arcón. Depende de: C1.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### C3 · Un solo buzón — Aprobada con cambios

Avisos e informes en el mismo sitio, no en dos esquinas.

Elegida: (a) Todo en la campana.

Por qué: El correo está abajo a la izquierda y la campana arriba a la derecha.

Nota del usuario: todo en la campana pero necesitamos un sitio con la lista de misiones cumplidas tipo historico (capaz con las actuales en cursoen esa lista tambien? donde la meteriamos?

Respuesta: Todo en la campana. El historial de encargos (cumplidos y en curso) lo planteo en C9 (nueva): elige dónde va.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### C9 · Historial de encargos: dónde — Aprobada con cambios

Una lista con los encargos cumplidos (y los que están en curso), con su resultado y su informe.

Elegida: (a) En el Libro (junto a los objetivos y las hazañas).

Por qué: Tu nota en C3. Depende de: C3.

Nota del usuario: a) y c), dos sitios que llevan al mismo panel, te parece bien?

Aclaración: Sí: el Libro y el Tablón llevan al mismo panel del historial.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### C4 · El Gremio, para la casa — Aprobada

Salas, Adornos y Libro en el Gremio. Partidas, Ajustes y Menú principal, en el engranaje de arriba.

Por qué: Hoy el Gremio mezcla lo de jugar con lo del sistema, y Ajustes está dos veces. Depende de: C1, C2.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### C5 · Ficha de sala: «Mejorar» arriba y qué da cada nivel — Aprobada

El botón «Mejorar · coste» junto al nivel, y «Ahora: …» y «Mejora: …» en todas las salas, con un test que falle si una sala nueva no lo tiene.

Por qué: Tardaste 200 días en ver el botón del salón. Pintor, sastrería, alquimia, cocina, bodega, despensa, servicio y recibidor no dicen qué da mejorarlos. Dónde: revision-critica.md, punto 4.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### C6 · Botón «Personalizar» en las salas — Aprobada

Los colores de la sala y, en el salón, los adornos que se compran, en una hoja que se abre encima. Solo sale en las salas con algo que personalizar.

Por qué: Los colores salen en medio de la ficha y solo en 9 salas; los adornos del salón se compran en el Gremio. Depende de: C5.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### C7 · Talleres: recetas en pestañas — Aprobada

Crear · Mejorar · Vestir dentro de la ficha del taller.

Por qué: La ficha de la forja ocupa casi tres pantallas y la de la sastrería más de dos. Depende de: C5.

Nota del usuario: necesito ver un mockup de la idea para entenderte

Respuesta: Te preparo un boceto antes de decidir.

Aclaración: Aprobado a la espera del boceto: se hace antes de tocar nada.

Boceto (12 de noviembre): https://claude.ai/artifact/P4KEM694obLjsUmQA1FySd (copia en `docs/bocetos/c7-talleres.html`), dos variantes, A y B: falta que el usuario elija.

Elegida (12 de noviembre): **A, lista**. En la pestaña Vestir de la sastrería, a quién vestir con una rejilla de retratos (no botones con nombres). La pestaña de objetos se llamará «Templar».

**Hecho** con la fase 3 (12 de noviembre): la forja ocupa 1,3 pantallas (antes 2,4 con la misma partida).

Plan: Bocetos hechos; se hace en su fase (C7 con la fase 3, D1 en la 5, E1 en la 6).

### C8 · Patio, establo y empalizada a la vista — Aprobada con cambios

Que se vean: en la escena, delante de la taberna, o arriba en la lista de salas.

- (a) Los tres a la escena, delante de la taberna, con arte nuevo; y el patio con otro uso (por ejemplo, entrenar a la vez a varios con poca experiencia).
- (b) Quitarlos y pasar sus efectos a salas (el establo a la sala de mapas, la empalizada al recibidor).
- (c) Dejarlos como están y solo subirlos en la lista de salas.

Por qué: En 219 días no construiste ninguno: están al final de Gremio › Salas.

Nota del usuario: dejamos para mas adelante, como puntos de mejora, habrá que rehacer los grficos y encontrar nuevas utilidades, como dibujar caballos de verdad que puedan usar los heroes en las expediciones en el establo. patio podria ser para que un veterano entrene a uno de nivel bajo y le de EXP?

Respuesta: Lo que hace cada uno hoy: el establo, un día menos en viajes de 3 o más días (y a nivel 2, las escoltas pagan un 25 % más); el patio, +6 o +12 de experiencia por noche a quien descansa (con A2 se queda casi sin uso); la empalizada, más fuerza a quien pelea en el patio durante un asalto (+15 % por nivel). Se dibujan con el arte viejo, muy simple. Elige qué hacemos.

Aclaración: Para más adelante (futuro.md): rehacer su arte y darles uso nuevo (caballos de verdad en el establo para las expediciones; en el patio, un veterano que enseña a uno de nivel bajo).

Plan: Fase 6 · Salas.

## 4 · Encargos y equipo

Lo que más hace el jugador: elegir encargo, formar grupo, equipar, seguir el viaje.

### D1 · La tarjeta del tablón dice si se puede — Aprobada

Iconos de lo que pide (Combate, Arcano…) y una chapa con cómo saldría con el mejor grupo de casa. La caducidad, que no se confunda con los días de viaje.

Por qué: Hoy la tarjeta no dice qué pide ni si tienes grupo. Depende de: B1, A3.

Nota del usuario: necesito ver un mockup antes de decidir

Respuesta: Te preparo un boceto antes de decidir.

Aclaración: Aprobado a la espera del boceto: se hace antes de tocar nada.

Boceto (12 de noviembre): https://claude.ai/artifact/GzzfZM9VD6mj3XJqcMNvqp (copia en `docs/bocetos/d1-tarjeta.html`), dos variantes, A y B: falta que el usuario elija.

Elegida (12 de noviembre): **A, chapa**, de momento. Al usuario no le convence cargar tanto la nota: hacerla lo más ligera posible (iconos pequeños, chapa corta) y revisarla al verla en el juego.

**Hecho** con la fase 5 (14 de noviembre): opción A, ligera (iconos de 10 px, chapa corta).

Plan: Bocetos hechos; se hace en su fase (C7 con la fase 3, D1 en la 5, E1 en la 6).

### D2 · Hoja del encargo más cómoda — Aprobada

Los héroes ordenados por lo que aportan, y un toque «Quitar de guardia y llevar».

Por qué: Con 13 héroes hay que bajar, y los de guardia salen en gris sin forma de llevártelos. Depende de: B1.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### D3 · Que no se olvide el equipo — Aprobada con cambios

Aviso cuando hay en el arcón algo mejor que lo que lleva alguien, y «Lo mejor del arcón» en la hoja del encargo.

Por qué: En tu partida nadie lleva arma y la Hoja de Vadoverde (legendaria) está en el arcón.

Nota del usuario: solo el aviso de momento

Respuesta: Incorporado: de momento, solo el aviso.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### D4 · Mapa más legible — Aprobada

Nombres que se lean en el móvil, la leyenda a la vista, los grupos fuera con retratos (la fila entera abre el viaje) y la amenaza explicada.

Por qué: En el móvil los nombres se montan unos sobre otros y «Amenaza 59» no dice qué pasa si sube. Depende de: C1.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

### D5 · Quien está fuera se nota en la taberna — Aprobada

Camas hechas y vacías y una nota en el tablón con quién está fuera, para encargos y expediciones.

Por qué: Hoy en la escena no se nota quién falta.

Plan: Fase 5 · Interfaz. **Hecho** (14 de noviembre).

## 5 · Salas y equilibrio

Ajustes de salas concretas.

### B8 · Talleres: el nivel da calidad, el tamaño da manos — Aprobada

La forja deja de sumar a las armas. En todos los talleres, el nivel de la sala sube la probabilidad de que salga mejor (común, bueno o raro) y el tamaño da más puestos de trabajo: más trabajadores, más deprisa.

Por qué: Tus notas en B4 y B7. Dónde: core/crafting.ts, balance.ts (CRAFT_*).

Aclaración: Ojo: el tamaño ya da puestos (2 por hueco) y cada trabajador suma velocidad; lo nuevo es que el nivel dé la calidad (común, bueno o raro) y que la forja deje de sumar a las armas.

Plan: Fase 3 · Talleres. **Hecho** (12 de noviembre).

### E1 · Salón de doble altura — Aprobada

Que la segunda planta del salón compense lo que cuesta.

Elegida: (c) Las dos.

Por qué: Hoy da +2 de Atractivo y 6 puestos más (las mesas solo salen del ancho), pero cada mejora cuesta el doble: el nivel 2, 750 en vez de 375.

Nota del usuario: necesitaria un mock up del altillo este para ver si es viable o me parece feo. tenemos la profundidad de la sala tambien para jugar visualmente

Respuesta: Te preparo un boceto del altillo, jugando también con el fondo de la sala.

Aclaración: Aprobada la (c) a la espera del boceto del altillo: se hace antes de tocar nada.

Boceto nuevo (14 de noviembre, galería con escalera): https://claude.ai/artifact/PvUURLiq7EdsCw8f9D7iRU. Boceto anterior (12 de noviembre): https://claude.ai/artifact/Jnjqegd7qromZxRTekpgUQ (copia en `docs/bocetos/e1-altillo.html`), dos variantes, A y B: falta que el usuario elija.

Elegida (12 de noviembre): **B, galería al fondo**, pero con profundidad de verdad (que no sea un dibujo plano en la pared: suelo de la galería con fondo, barandilla delante, sombra) y con **escalera dentro del salón** por la que suban clientes y trabajadores del salón (en el boceto subían por la escalera de la casa). Con la (c): la altura deja de encarecer las mejoras.

Plan: **Hecho** (15 de noviembre): galería al fondo con escalera de caracol; la altura ya no encarece las mejoras.

### E2 · El salón cambia de verdad con cada nivel — Aprobada con cambios

Encargo al agente de arte: manteles, laúd, candelabros y barra dorada, como promete cada nivel.

Por qué: Me dijiste que casi no se nota la diferencia.

Nota del usuario: pensamos un posible nivel 4 y incluso 5

Respuesta: El salón ya llega al nivel 4 (el gran salón) en el juego: falta que cada nivel se note en el dibujo. El nivel 5 lo planteo en E4 (nueva).

Plan: **Hecho** (15 de noviembre): rampa de color con el pintor, muebles y pendones por nivel, textos nuevos.

### E4 · Nivel 5 del salón — Aprobada

Un nivel más para el salón, con su dibujo y algo que dé (más Atractivo, una plaza de adorno más…).

Elegida: (a) Sí, con su arte.

Por qué: Tu nota en E2. Depende de: E2.

Plan: **Hecho** (15 de noviembre): salón de banquetes, coste 1200, +12 de Atractivo.

### E3 · Alquimia y materiales raros hasta las expediciones — Aprobada con cambios

Hoy la alquimia no puede mejorar nada (pide hierbas y madera, que solo darán las expediciones) y los textos prometen pociones que no existen.

Elegida: (a) Esperar a las expediciones y corregir ya los textos.

Por qué: Es la sala más cara de construir y la que menos da. Depende de: A7.

Nota del usuario: anota las correcciones en comentarios para que el otro agnte de expediciones lo entienda, ahora esta pausado

Respuesta: Incorporado: corrijo los textos de los materiales ya (fase 1) y dejo la nota para el agente de las expediciones en su propuesta.

Plan: Fase 1 · Arreglos y números. **Hecho** (12 de noviembre).

## 6 · Sucesos nocturnos

De la propuesta de la noche, pendiente desde antes.

### N1 · Sucesos nocturnos: con cuáles empezar — Aprobada con cambios

Propuesta: el ladrón nocturno y el mensajero (con decisión), la pesadilla y el gato (ambiente). Quien está de guardia los resuelve si no se toca: le da sentido a la guardia.

Elegida: (a) Esos cuatro.

Por qué: La noche dura unos 108 s y, aparte del asalto, no pasa nada. Depende de: A5. Dónde: propuesta-noche-expedicion-equipo.md, punto 1.

Nota del usuario: que es la pesadilla? podriamos pensar mas para mas adelante, que sean minijuegos incluso para solcionar el incidente/suceso. pero pensar como balancear con la opcion que tiene el player de acelerar la noche

Respuesta: La pesadilla: un héroe herido o con la moral baja da vueltas en la cama; si le llevas un trago de la bodega (gasta jarras), sube su moral; si no, amanece con algo menos. Lo de los minijuegos queda apuntado en futuro.md. Con la noche acelerada, todo se resuelve solo según quién esté de guardia: así no hace falta quedarse mirando.

Plan: Fase 7 · La noche. **Hecho** (17 de noviembre, aprobado con capturas).

### N2 · Sucesos nocturnos: cuántos — Aprobada con cambios

Cuántas noches pasa algo.

Elegida: (a) Uno de cada dos noches, de media (propuesta).

Depende de: N1.

Nota del usuario: mas/menos en funcion de algo? noches de niebla o tormenta que den un poco mas?

Respuesta: Incorporado: uno de cada dos noches de media, y algo más en noches de niebla o tormenta.

Plan: Fase 7 · La noche. **Hecho** (17 de noviembre, aprobado con capturas).

## 7 · Expediciones

Las cinco preguntas de la propuesta. Van al final: se hacen sobre el tablón y el motor nuevos.

### X1 · Expediciones: rumbos — Aprobada con cambios

Elegida: (a) Los cuatro (bosque, sierra, marismas y ruinas).

Depende de: A7. Dónde: propuesta-expediciones.md, «Para decidir».

Nota del usuario: podemos dejar WIP en algunos mientras vayamos creando

Respuesta: Incorporado: los cuatro rumbos, y los que no estén listos salen marcados como «en obras». Nota pasada al agente de las expediciones.

Plan: Fase 8 · Expediciones (agente de expediciones).

### X2 · Expediciones: decisiones por el camino — Aprobada con cambios

Elegida: (a) Sí, con aviso y un día de plazo.

Depende de: A7. Dónde: propuesta-expediciones.md, «Para decidir».

Nota del usuario: una opcion(icono) para silenciar notificaciones y resolver todo automatico para cada expedicion

Respuesta: Incorporado: un icono en cada expedición para silenciarla y que lo resuelva todo sola. Nota pasada al agente de las expediciones.

Plan: Fase 8 · Expediciones (agente de expediciones).

### X3 · Expediciones: si caen todos — Aprobada

Elegida: (b) Vuelve algo.

Depende de: A7. Dónde: propuesta-expediciones.md, «Para decidir».

Plan: Fase 8 · Expediciones (agente de expediciones).

### X4 · Expediciones: tamaño del grupo — Aprobada

Elegida: (a) De 1 a 4.

Depende de: A7. Dónde: propuesta-expediciones.md, «Para decidir».

Nota del usuario: en funcion de una sala nueva que sera la sala de los exploradores, por ejemplo, o que sea una mejora de la sala de mapas? (actualmente la sala de mapas hace/desbloquea algo?)

Respuesta: Hoy la sala de mapas da un encargo más por nivel en el tablón, el peligro real a nivel 2, el mapa a color y algo más de aviso de asaltos. Propuesta: que el tamaño del grupo de expedición lo dé la sala de mapas (nivel 1: 2 héroes, nivel 2: 3, nivel 3: 4) en vez de una sala nueva.

Aclaración: Por aclarar: aprobado «de 1 a 4»; falta decir si ese tope lo abre la sala de mapas (propuesta) o una sala nueva de exploradores.

Plan: Fase 8 · Expediciones (agente de expediciones).

### X5 · Expediciones: la vuelta — Aprobada

Elegida: (b) La mitad (ya conocen el camino).

Depende de: A7. Dónde: propuesta-expediciones.md, «Para decidir».

Plan: Fase 8 · Expediciones (agente de expediciones).

## 8 · Expediciones: la forma y el juice (22 de noviembre)

Del agente de expediciones, en su propia página: **«Expediciones del Jarro»**
(https://claude.ai/artifact/A4zHkyzm3eBMRn67PT6y6y; colecciones `respuestas`, `vuelta2`,
`vuelta3` y `vuelta4`; cuatro vueltas, con maquetas sobre capturas reales). Encargo:
[`encargos/expediciones.md`](encargos/expediciones.md); arte:
[`encargos/arte-expediciones.md`](encargos/arte-expediciones.md). Aquí, lo que quedó al final.

### La forma

- **EX1 · Sala de mapas (aprobada):** el nivel da cuántos van (sin sala 1; nivel 1, 2; nivel 2,
  3; nivel 3, 4) y el tamaño, cuántas expediciones a la vez (1, 2 o 3 huecos). Cierra X4.
- **EX2 · Ritmo (aprobada con cambios):** sucesos a horas al azar, unos dos al día de media, con
  días vacíos y rachas; de noche, a veces, algo en el campamento; más seguidos cuanto más lejos.
  Nota: «muy programado dos al día, se ve el truco».
- **EX3 · Sin tramos (aprobada con cambios):** como Fallout Shelter, sin zonas con nombre:
  peligro y botín suben poco a poco con los días y el paisaje se vuelve salvaje sin cortes. Avisos
  cuando el peligro sube un escalón («el bosque se pone feo»). Marcan el viaje los parajes y el
  récord.
- **EX4 · Raciones (aprobada con cambios):** el jugador elige cuántas raciones llevan (de la
  despensa, una por héroe y día); por el camino pueden encontrar más (caza, campamento
  abandonado, mercader).
- **EX5 · La vuelta (aprobada con cambios):** vuelven solos cuando les quedan solo las raciones
  de la vuelta (o, si se quedan sin, vuelven con hambre: moral y vida); botón «Volver a casa»
  siempre. La vuelta, la mitad (X5).
- **EX6 · Si caen todos (aprobada, b):** vuelve un tercio de la mochila con quien sobrevive o con
  el primer desaparecido que regresa, y el resto queda como **fardo perdido** en el mapa a esa
  distancia: otra expedición al mismo rumbo puede recuperarlo. Heridas que se acumulan fuera
  (solo curan clérigo, santuario o poción); bajas con la regla de A8.
- **EX7 · Juego cerrado (aprobada con cambios, b):** sigue igual que abierto, salvo los sitios
  donde se puede entrar (cueva, mina, torre, ruinas): esperan a la puerta hasta un día a que el
  jugador elija; si no, siguen de largo con prudencia y el sitio queda en el mapa. Con
  «silenciar», nunca esperan. **Además (para todo el juego, pasado al agente principal):** con
  el juego cerrado, un día cada 24 h reales (hoy, uno por hora).
- **EX8 · Peleas (aprobada con cambios, b):** se ven en directo en el visor y se resuelven solas.
  Los guardianes (raros, lejos) avisan y, con el juego abierto, esperan unos 3 minutos a que se
  abra el visor; si no, pelean solos. **Todas** las peleas se pueden ver en diferido («Ver la
  pelea», en el diario y en la crónica de «Mientras no estabas»), repitiéndose tal cual.
- **EX9 · Pista de riesgo y clases (aprobada con cambios, a):** la pista va en palabras (seguro,
  arriesgado, «depende de su Destreza»; los atributos son Fuerza, Destreza y Mente), más afinada
  con la sala de mapas o un explorador. Algunos sucesos tienen **opciones de clase** (explorador:
  rastrear, evitar emboscadas, parajes y raciones; pícaro: trampas y cofres; mago: runas y
  sellos; clérigo: santuarios, muertos y curar; guerrero: forzar y plantar cara). Las de las
  clases que no van salen **tachadas** («haría falta un pícaro»): premia los grupos variados sin
  castigar los iguales.
- **EX10 · Materiales (aprobada, a):** hierbas, madera buena y cristal salen por fin (y hierro y
  cuero extra según el rumbo): bosque, madera y hierbas; sierra, hierro y cristal; marismas,
  hierbas y cuero; ruinas, cristal y objetos. Usos: pociones con hierbas (curan en peleas y
  fuera), recetas con madera buena (arco, varita mejor) y cristal para «obra maestra». Cierra E3.
- **EX11 · Encuentros (aprobada):** mercader, viajero que se une, santuario, campamento
  abandonado, cofre medio enterrado.
- **EX12 · Descubrimientos y récords (aprobada):** parajes que quedan en el mapa para siempre,
  récord de lejanía por rumbo y objetivos nuevos.

### Que se vea y se sienta

- **EX13 · La salida (aprobada):** escena de unos 4 s (se juntan, el tabernero les despide,
  cuerno, salen por el patio), saltable.
- **EX14 · La hoja de preparar (aprobada):** retratos, cuatro cartas de rumbo (las sin hacer, «En
  obras»), mochila que se llena tocando raciones y «Para 6 días: 4 de ida y 2 de vuelta».
- **EX15 · El visor (aprobada con cambios, b):** pantalla propia, tan detallada como la escena de
  la taberna y entretenida (capas, luz, animales, gestos, campamento, amanecer), con más
  protagonismo que la tira de los encargos. **Tiempo propio:** cerca de casa, el de la taberna;
  lejos, el del rumbo (sierra nieve y viento; marismas niebla y lluvia; bosque lluvia y niebla al
  alba; ruinas polvo y tormentas secas), y pesa un poco: la nieve gasta más raciones, la niebla
  trae más emboscadas y peor pista, la lluvia hace andar más despacio.
- **EX16 · Mapa (aprobada con cambios, a):** unas tres veces mayor y arrastrable, con la comarca
  de hoy en el centro y los cuatro rumbos alrededor bajo la niebla (sierra al norte, bosque al
  este, marismas al suroeste, ruinas al sureste; al oeste, el mar). La niebla se despeja por donde
  pasan; quedan parajes y fardos perdidos.
- **EX17 · Sucesos como cartas (aprobada):** carta ilustrada, pista de riesgo, barra del plazo y
  silenciar. Si no se elige, eligen ellos con prudencia.
- **EX18 · Hallazgos que brillan (aprobada)**, **EX19 · La tensión de cuándo volver (aprobada**,
  con el aviso de escalón en lugar de tramos), **EX20 · La vuelta (aprobada)** y **EX21 · Sonido
  (aprobada)**: como en la página.

### Cómo se hace

- **EX22 · Arte (aprobada, b):** lo hace el agente de arte ([`encargos/arte-expediciones.md`](encargos/arte-expediciones.md));
  mientras, marcadores sencillos.
- **EX23 · Orden (aprobada):** núcleo con hoja, visor básico y bosque; sucesos y decisiones;
  mapa grande con niebla; salida, vuelta, informe y sonido; los otros rumbos, pociones y cristal.
  Un PR por bloque, con vistas previas antes.
- **EX24 · Cuándo se abren (aprobada con cambios):** con el **primer veterano**, que pasa a ser
  el nivel 8 (unos días después de la deuda: día 32–36 en el simulador). Si hay otro tutorial en
  marcha (el de obras), el aviso espera. Al abrirse: aviso grande «¡Expediciones!», carta al
  amanecer, el borde del mapa que se despliega en niebla y un tutorial corto de tres páginas.

### Para el agente principal (todo el juego; pasado el 22 de noviembre)

- **Veteranía y niveles:** una sola cifra de veterano, el **nivel 8** (hoy `VET_LEVEL` = 4,
  `CACHE` en 5 y 8, `levelRaise` dobla desde el 6): veterano a 8 (primer caché, cuartos de
  veteranos, expediciones), maestro a 12 (segundo caché) y **nivel máximo 15 o 20** (hoy sin
  tope). Revisar textos (ficha del héroe, cuartos de veteranos, inicio) y medir con el simulador.
- **Caché sin pagar:** un −X de moral **permanente** mientras no se pague lo que pide, y poder
  pagarlo después (hoy: −25 de golpe y rencor durante 14 días).
- **Un día cada 24 h** con el juego cerrado (EX7).
- **Repetir tutoriales** desde Ajustes (obras, expediciones…). Ahora, la «Guía del gremio»: [`encargos/tutoriales.md`](encargos/tutoriales.md).

## Estilo de la interfaz (4 de diciembre)

De las cuatro pruebas pintadas sobre el juego (S1 cuero y latón, S2 libro de cuentas, S3 pizarra,
S4 vidrio ahumado), el usuario duda entre **S1 y S4** y elige probar **S4**:

- **S4 · Vidrio ahumado — Aprobada para probar:** paneles oscuros translúcidos con filo dorado,
  sin texturas, y letra Silkscreen en botones y títulos; el mapa sigue en pergamino. Va como
  estilo `cristal`, **por defecto** (para que lo vean los testers), con un selector en Ajustes ›
  Imagen › Estilo entre Cristal y Madera (el de siempre). Código: `applyUiStyle` en
  `ui/pixelui.ts` (marcos y botones) y lo que cuelga de `html[data-estilo='cristal']` al final
  de `styles.css`; el ajuste, `style` en `platform/settings.ts`.
- **S1 · Cuero y latón — Para más adelante:** añadirlo como tercer estilo del selector (ver
  [futuro](futuro.md), «Mejoras apuntadas»). Las pruebas siguen en la página de decisiones.

## Cómo se lleva

- La página lee las decisiones de su base de datos (colecciones `bloques` y `decisiones`, un
  documento por código). El usuario escribe `estado` (`aprobada`, `cambiar`, `rechazada` o
  `pendiente`), `opcion`, `nota` y `cuando`; nosotros, el texto, `respuesta` y `fase`.
- Para retomar: leer la colección `decisiones`, poner al día este fichero y el plan, y seguir
  con lo aprobado, de lo troncal a lo menudo.
- Para añadir o cambiar un punto: aquí y en la base de datos (`set` de uno nuevo, o `update` de
  los campos del texto con `if_version`, sin tocar los que escribe el usuario).

## Rumbos del visor (arte de expediciones, 25 de noviembre)

Página: https://claude.ai/artifact/WaQtdS7PyuAzdXRLPLxDR5 (agente «Arte de expediciones»).

**Bosque (B):**

- **B1–B7 — Aprobadas:** camino con vida y primer plano con cuerpo (B1); varias filas de árboles,
  sotobosque y sombras (B2); lo hondo con claros, rayos y copas por delante en vez de un muro
  (B3); más especies (B4); cosas que marcan el avance y hallazgos en el camino (B5); animales
  más grandes y cercanos (B6); cielo por semilla y día, sol con halo y rayos al alba (B7).
- **B8 — Rechazada por ahora:** la cámara más cerca en escritorio se queda como está (verlo más
  adelante).
- **B9 — Aprobada con cambios:** el campamento con lona, humo, luz de la hoguera y solo los ojos de
  los lobos, pero **sin tumbarlos**: se quedan sentados con la manta. La manta, del color de cada
  héroe (el que tenga por defecto o el de su ropa personalizada).
- **B10 — Aprobada:** la lluvia moja (charcos con anillos, suelo oscuro, goterones de las copas).
- **B11 — Aprobada:** cada enemigo con su dibujo, destello al empezar, polvo al embestir y el que
  cae se queda en el suelo. **Además (mecánica):** en ciertos encuentros con jefes, verlos de lejos
  y pararse a esperar al jugador: pelear en directo (con el juego abierto), que se resuelva solo o
  **intentar escapar** sin pelear (con riesgo de caer si sale mal la tirada); sin respuesta, se
  resuelve solo al día siguiente. Agente de expediciones (el guardián ya espera con «Ver la
  pelea»: se amplía).

**Áreas:**

- **S1 — Sierra, aprobada:** la nieve baja hasta el camino desde media lejanía.
- **M1 — Marismas, aprobada con barracas:** antes de meterlas, enseñar cómo serían; que no sean
  repetitivas ni un recurso del que se abuse.
- **R1 — Ruinas, aprobada (clásicas, para empezar):** primera pasada y el usuario guía. La idea:
  las ruinas de una gran civilización que, al adentrarse, se vuelven el interior de una ciudad o
  complejo antiguo colosal, cada vez más denso de ruina. Valorar mezclar con lo de fortaleza para
  no repetir.
- **T1 — Aprobada:** el tiempo de cada rumbo como en las animaciones.
- **F1 — Aprobada:** la fauna de cada rumbo, con el cuidado de los ciervos. **Idea apuntada**
  (`futuro.md`): algunas cosas que salen en el visor se pueden tocar antes de que desaparezcan y dan
  algo a los exploradores (una poción, raciones…).

**Enemigos:**

- **E1 — Aprobada:** enemigos y guardianes con dibujo propio por rumbo, como en la tabla. Sienta
  el precedente para una **pasada de calidad a los jefes de los encargos** más adelante.

**Pociones (nota del usuario):** que se usen solas (como ahora: de noche, al que está peor) pero
que se pueda tocar una para dársela a un héroe cuando se quiera. Agente de expediciones.

## 9 · Combate (6 de diciembre)

Auditoría y rework del combate, decisiones **CB1–CB15**, todas **aprobadas en la opción (a)**, con
las notas del usuario y lo acordado en [`propuesta-combate.md`](propuesta-combate.md) (§5 y §6;
página «Combate del Jarro», https://claude.ai/artifact/LoeKt3gFnYZWtgXrBZhEXT). En corto: el motor
decide también los encargos; cuentas nuevas (ficha común, defensa que multiplica, equipo que
protege); intención y respuesta con clases de pasiva, ataque y respuesta; muerte solo de quien cae,
según el sobredaño; cámara lenta al tocar; crítico como contraataque; dos filas; tácticas y
habilidades elegidas por héroe; el motor de hoy congelado para las peleas guardadas; el visor como
arena; motor de asedio con el campamento de bandidos como primera raid; asaltos entre jugadores con
marca PvP o PvE; duelo en directo a medio plazo. Empezar por F0 y F1. Encargo:
[`encargos/combate.md`](encargos/combate.md).

### Qué peleas de expedición se juegan (28 de diciembre) — Aprobada

Con Beta. Lo que se elige en el visor nunca acaba en una repetición:

- **Buscada** (plantarle cara al oso): «Jugar», con la pausa para colocarse, o «Auto-resolver».
- **Por sorpresa con el visor delante** (tirada mala en la cueva, el campamento o al rodear al oso;
  forzar las ruinas; una emboscada): se juega al momento, sin colocarse. A medias, la acaban solos.
- **Emboscada sin el visor delante:** avisa en la taberna y espera, como los guardianes y los jefes.
- **Las normales del camino:** solas, y quedan en el diario.

## 10 · Pulido (8 de diciembre)

### AR1 · Armería: que su tamaño cuente — Aprobada con cambios (el arcón); (a) en espera

Hoy solo cuenta su nivel (`ARMORY`: +1 Combate a nivel 1; +Trampas y +Supervivencia a nivel 2;
+2 Combate a nivel 3, a todos los que salen). Ampliarla a 2 o 3 huecos solo añade estantes al
dibujo. Opciones:

- **(a) Como la sala de mapas (X4): el nivel dice cuánto da; el tamaño, a cuántos llega.** Cada
  hueco equipa a 4 de los que están fuera a la vez (4, 8, 12): con un grupo basta una; con
  encargos y expediciones a la vez hace falta ampliarla. Recomendada: regla que ya se conoce, y
  pide ampliar justo cuando el gremio crece. Ojo: a quien hoy tenga más de 4 fuera con una armería
  de un hueco le quita algo (se avisaría en la ficha, «equipa a 4 de 6»).
- **(b) El tamaño defiende la casa:** en los asaltos, los de casa cogen armas de la armería
  (+1 de Combate en el asalto por hueco). Solo suma; no toca los encargos.
- **(c) El tamaño suma más de lo mismo:** cada hueco de más, +1 a una habilidad (2 huecos:
  +1 Supervivencia; 3: +1 Trampas). Lo más simple, pero la armería pasaría a ser casi obligatoria.

**Hecho (PR #336), a propuesta del usuario: el arcón tiene tope y la armería lo amplía.** Dos baldas,
equipo (lo que no lleva puesto nadie) y tesoros: 10 y 8 sin armería, y cada hueco suma según su
nivel (`ARCON_STORE`: 10/15/20/25 piezas y 6/10/14/18 tesoros). Lo que no cabe se vende al
anochecer, lo que menos vale primero (aviso en la campanita durante el día y en la carta del alba).
Mover o ampliar la armería no le quita sitio. Contadores «Equipo 14/40 · Tesoros 12/30» en la
ficha de la armería y en el arcón. Ojo: una partida vieja con más de lo que cabe vende lo que sobra
la primera noche. La opción (a) (cuántos equipa) queda en espera: toca el motor de combate, que
se está rehaciendo.

**29 dic, con el usuario (maquetas: A1, B1, C1, D1 y E): la armería crece hasta 6 huecos** (`maxW: 6`;
las demás, hasta 3). A nivel 3, de 70 piezas y 50 tesoros con 3 huecos a 130 y 92 con 6. Los bonos a
los que salen siguen dependiendo solo del nivel. No cruza escaleras: para los 6 huecos hacen falta
en los extremos de la planta. Con 4 o más, varias lámparas; con 5 y 6, una vitrina con la mejor
pieza y otra armadura. Paneles, en [`rework-ui.md`](rework-ui.md), «El arcón y la armería».

## 11 · Decoración y obras maestras (26 de diciembre)

- **Jardín — Sin aprobar (31 dic):** lo pasé todo a Obras por mi cuenta y el usuario no lo había dicho. Está en esta rama,
  pero no va a `main`. Lo propuesto es que jardín y fachada vayan enteros a «Decorar» (DE11, por decidir).
- **Colores y temas — A `main` aparte (31 dic):** en `claude/colores-y-temas`, sin nada más de esta rama.
- **Niveles extra — En pausa (30 dic):** lo pidió el usuario: no se dibujan ni se activan más hasta avanzar con las otras
  partes (colores, «Decorar»…). El arte hecho se queda como está, sin poderse construir. Al retomarlo falta decidir
  precio, rango y efecto ([`salas/niveles-nuevos.md`](salas/niveles-nuevos.md)) y repasar lo que quede con la regla de
  «cada nivel conserva lo del anterior».
- **Dormitorio 5 — Seis camas por hueco (30 dic):** en vez de 4, con literas de tres pisos y colores apagados (`restful`):
  el usuario lo vio sobrecargado y muy vivo para dormir. El dibujo, en el punto siguiente.
- **Dormitorio 4 y 5 — Aprobado (30 dic):** el usuario: «hemos mezclado el lujo con el confort», y al quitar el dorado, «el
  4 parece una involución del 3». Regla: **cada nivel conserva lo del anterior y suma comodidad, sin más dorado que el 3**.
  El 4 guarda la pared con dibujo del 3 y suma dosel de lana, respaldo y farolillo en cada cama, colcha de retales,
  cortinas, seis velas y alfombra tejida, con madera tallada en vez de oro. El 5 es el 4 de noche (estrellas y luna), con
  la misma litera y un piso más. Quien duerme queda dentro del marco y con su manta.
- **Veteranos, servicio y enfermería 4 — Aprobado (30 dic):** con la regla del dormitorio (pedido del usuario). Los tres
  guardan la pared del 3 con madera tallada. Veteranos: roble, mantas de lana con pieles, respaldo, farolillo y armadura
  de gala. Servicio: pino con un corazón, colcha y jarapa de retales, visillos y guirnalda. Enfermería: blanca y limpia,
  catres con cabecero y un solo jardín pintado.
- **Alquimia 4 — Rehecha (30 dic):** «demasiado estridente, duele a la vista». Fuera el azulejo morado, los tubos
  encendidos, los círculos de neón y el oro: la piedra y la madera del 3 con cañería de cobre, serpentín, atril con el
  dragón tallado y un círculo a tiza. El color vivo se queda en los frascos.
- **Panel de colores — Decidido (30 dic) y hecho:** entre el de antes y la A: seis por fila (cuatro filas), con
  aire y sin nombres; primero los que se tienen; los que faltan, a todo color con un candado. Al tocar uno se ve en la
  sala y debajo sale qué hay que hacer y cuánto se lleva (`unlockProgress`).
- **Colores que no se parezcan — Hecho (30 dic):** crepúsculo era casi igual que morado (al final, fuera). En
  las salas manda el segundo tono (la pared) y ninguno lo repite (`tintes.test.ts`).
- **Colores nuevos, repasados (30 dic) — Lista y requisitos, aprobados con sus cambios (31 dic):** el usuario pidió que no repitan los de antes, que algunos
  pinten más que la pared y que los requisitos tiren también de lo que se hace con amigos. Quedan 19: los siete de
  siempre, cinco nuevos y siete **temas**, que pintan además madera, suelo, techo y luz (`salas/temas.ts`). Fuera cacao
  (era ocre), brasa (lino), crepúsculo (oro) y veneno (verde de neón sobre negro). Requisitos:

  | Color | Se gana con |
  | --- | --- |
  | Vino, bosque, lino | De serie |
  | Mar | Dormitorio a 2 |
  | Ocre, oro | 1500 y 20 000 monedas con encargos |
  | Morado, rosa, nieve | 25 encargos; 25 curados; 20 días sin bajas |
  | Primavera, hielo | 20 días de lejanía por el bosque; por la sierra (récord del gremio; no las de varios) |
  | Ceniza | Rango de Plata |
  | Tema Noche | 10 grandes encargos |
  | Tema Dragón | 5 jefes que han vuelto más fuertes (Beta) |
  | Tema Mitril, tema Marfil | Rango de Mitril; rango de Leyenda |
  | Tema Cielo | 10 visitas a tabernas de amigos (Beta) |
  | Tema Fiesta | 10 visitas de amigos a la propia (Beta) |
  | Tema Blasón | 5 expediciones con un amigo (Beta) |

- **Temas aparte de los colores — Aprobado (31 dic):** «me gusta mucho la idea». Las cifras de la tabla son las suyas.
- **Los temas claros, con contraste — Aprobado (31 dic: «está mucho mejor»):** mitril, marfil, cielo y fiesta dejaban la sala
  lavada y los muebles despegados. Ahora la pared baja un punto y va entre vigas, suelo y techo oscuros, con un friso y
  un ribete propios (`zocalo` y `ribete` en `salas/temas.ts`): acero y azul, marfil y nogal con oro, cielo y azul
  hondo, lona y granate con oro.
  El mismo criterio en los otros tres (usuario): noche, dragón y blasón también llevan el friso de abajo más oscuro que
  la pared, con su ribete (gris luna, brasa y granate); las vigas de noche, oscuras.
- **Lo ya hecho cuenta — Hecho (30 dic):** al amanecer se apuntan las piezas ya ganadas (`guardaGanadas`); el rango
  que se pisó vale aunque baje la fama; y las visitas recibidas y los regalos de antes salen del libro de visitas del
  navegador (`consta`). Las idas cuentan una al día por amigo, como las que hacen ellos. Lo que no dejó rastro: las idas
  de antes (consta una, como mucho), las expediciones con amigos y los grandes encargos.
- **Dónde va el color — Sin decidir:** toda la pared, pared oscura o solo telas (se prueba en el prototipo,
  https://claude.ai/artifact/6tJkrYVhRypWdHYAh2CejT, código en `tools/decorar`). Los temas no dependen de esto.
- **Decorar no va aún en el juego (30 dic):** primero, el prototipo en su página aparte.
- **Documento para validar todo lo de salas, colores y decoración:** https://claude.ai/artifact/3oVy91JzErZqzosJchA2A3.
- **Decorar, sala a sala — Decidido (31 dic):** el botón va en Personalizar de cada sala y solo se decora esa; sin modo general
  (abruma en el móvil). Nada pasa al juego hasta decidir el resto.
- **DE17, catálogo doble — Decidido (2 ene):** uno común y «De esta sala». **DE20, carpintería — Pendiente:** propuesto que
  la haga el taller del pintor, sin sala nueva. DE18 y DE19 (mover lo que
  trae, paredes de los lados) están en el prototipo, a falta de que lo pruebe.
- **DE1–DE19, menos DE10 — Pendiente:** un solo sistema «Decorar» (salas, fachada y jardín) que sustituye a Personalizar, a Gremio ›
  Adornos y al jardín de Obras, con el sistema antiguo convertido y borrado; objetos que se ponen y se mueven; y más
  fachada (pedido el 30 dic). Fases y preguntas, en
  [`propuesta-decoracion.md`](propuesta-decoracion.md).
