# Maquetas · la cara y el golpe del combate (T1.2)

Para que el usuario las apruebe **antes de programar** (CB7). No cambian reglas. Encargo: tarea
T1.2 de `docs/encargos/combate.md` y §3.5 de `docs/propuesta-combate.md` (rama
`claude/intelligent-albattani-e1gw3v`).

- `index.html`: la página con todas las maquetas (autocontenida: fondos y letras dentro). Los
  fondos son fotogramas reales del juego de hoy (arena de los jefes, visor, taberna) con la
  interfaz nueva encima, en el estilo cristal (vidrio oscuro, filo dorado, Silkscreen en botones).
- Los PNG salen de esa página con Playwright, a 1280 × 760 (`-esc`) y 420 × 860 (`-mov`),
  `deviceScaleFactor` 1.
- Lo marcado **F3** es un hueco reservado para fases siguientes (intención del enemigo, segundo
  botón, «sin prisa»); no entra en T1.2.

## Cómo se ve hoy

| Imagen                                          | Qué enseña                                                                                                                 |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `hoy-jefe-escritorio.png`, `hoy-jefe-movil.png` | Jefe en directo: arena en un recuadro en el centro, barra del jefe arriba, tarjetas pequeñas y un párrafo de ayuda debajo. |
| `hoy-jefe-final-*.png`                          | Final del jefe: «¡La bestia ha caído!» y «Continuar»; no hay resultado.                                                    |
| `hoy-ver-pelea-*.png`                           | «Ver la pelea» de un encargo, con el visor (ventana de madera; pausa, ×1, «Al final»).                                     |
| `hoy-ver-pelea-final-*.png`                     | Su final: «¡Ganan la pelea!», quién queda en pie y el mejor golpe.                                                         |
| `hoy-asalto-*.png`, `hoy-asalto-bodega-*.png`   | Asalto: la tira tapa el tercio de abajo de la taberna; el cartel rojo arriba.                                              |

## Maquetas

| Imagen                                       | Qué enseña                                                                                                           |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `a-jefe-esc.png`, `a-jefe-mov.png`           | **(a)** Jefe a pantalla completa con la barra común.                                                                 |
| `a2-visor-esc.png`, `a2-visor-mov.png`       | La misma barra sobre el **visor** («Ver la pelea» de un encargo): vale igual cuando los jefes pasen al visor (CB11). |
| `b-golpe-esc.png`, `b-golpe-mov.png`         | **(b)** El golpe: pausa, destello, temblor y cámara lenta final, con los tiempos.                                    |
| `c-victoria-*.png`, `c-derrota-*.png`        | **(c)** Pantalla de resultado, ganando y perdiendo.                                                                  |
| `d-controles-esc.png`, `d-controles-mov.png` | **(d)** ×1 / ×2, «Saltar», «Que se las apañen» y dónde ponerlos.                                                     |
| `e-asalto-esc.png`, `e-asalto-mov.png`       | **(e)** Asalto: la cámara sigue la pelea y la tira se aparta.                                                        |

Los números blancos de las maquetas:

- **(a) jefe.** 1: barra de enemigos arriba (recorte del propio dibujo del enemigo, nombre, vida
  con el trozo recién perdido en blanco y hueco de intención F3). 2: ×1 / ×2. 3: barra fina sobre
  el enemigo en la escena. 4: tarjeta de héroe (retrato, vida con cifra, a por quién va). 5: la
  habilidad con su carga (dorada y con brillo cuando está lista) y el hueco del segundo botón
  (F3). 6: «Que se las apañen» y «?» (ayuda de gestos en vez del párrafo fijo). El héroe elegido
  (tocado) lleva el marco dorado. Sin el recuadro de hoy: la escena llena la pantalla y la
  cámara está más cerca (×2 en escritorio).
- **(a2) visor.** 1: varios enemigos en fichas pequeñas; el caído, apagado. 2: controles de
  repetición. 3: en la repetición las tarjetas no se tocan (las habilidades las lanzó su IA).
- **(c) resultado.** 1: quién destacó (más daño, más curas o el golpe final, con el motivo). 2:
  daño y curas de cada uno (salen del registro de la pelea, `FightEvent`). 3: experiencia con la
  barra y «¡Nivel N!». 4: botín (monedas, objetos, reputación, historia). 5: «Ver otra vez» y
  «Seguir». En escritorio el panel va a la derecha y deja ver al grupo en la escena.
- **(e) asalto.** 1: en escritorio la tira pasa a la columna de la izquierda (donde está el menú,
  que durante el asalto no hace falta); en el móvil, una fila baja en lugar de las pestañas. 2:
  barra de bandidos arriba (el que lleva saco, marcado) y el cartel «¡Asalto!» dentro de ella. 3:
  aviso de que la cámara sigue la pelea y «Mirar libre». 4 (opción): ventanita con otra pelea a la
  vez. 5: controles.

## Decisiones tomadas (dentro de lo que dice la propuesta)

- Una sola barra para todo: enemigos arriba, héroes abajo, controles arriba a la derecha. La
  misma en jefe, visor y asalto (en el asalto, la de héroes en vertical en escritorio).
- Estilo cristal, colores de estado de V1 (vida en verde lima, enemigos en rojo, aviso en ámbar,
  experiencia en azul info), letra mínima de 12 px y botones de 30–34 px de alto.
- Los enemigos de la barra son **recortes de su propio dibujo** (como `EventScene`): sin arte nuevo.
- Las tarjetas ya dejan sitio al segundo botón (F3) para no rehacerlas después.
- Golpe: pausa 70 ms y destello en todos los golpes; temblor (3 px, 150 ms) solo en críticos,
  golpe fuerte del jefe y golpe final; cámara lenta (×0,3, 0,8 s, zoom suave y bandas) solo en el
  golpe que acaba la pelea. Con «Menos movimiento en la interfaz» (Ajustes) o si lo pide el
  sistema: sin temblor ni zoom. A ×2 todo dura la mitad; «Saltar» se lo salta.
- En las repeticiones, «Al final» pasa a llamarse «Saltar» y va en la misma barra.
- Resultado con las cifras que ya hay (daño, curas, experiencia, heridas, botín); no se inventa
  nada que no calcule el juego.

## Dudas para el usuario

1. **«Saltar» en directo.** En la pelea que se juega, ¿«Saltar» = «Que se las apañen» y salta al
   resultado, o «Que se las apañen» deja ver el resto a ×2 (como en la maqueta) y no hay «Saltar»?
2. **×4.** Hoy las repeticiones tienen ×1 / ×2 / ×4 en un botón que va cambiando. ¿Solo ×1 / ×2
   (propuesta) o se queda el ×4 en las repeticiones?
3. **Dónde van los controles:** A (arriba a la derecha, la maqueta) o B (abajo, sobre las
   tarjetas: más a mano en el móvil; ver `d-controles-mov.png`).
4. **Barra fina sobre cada uno.** Con el grupo apiñado se montan unas sobre otras. ¿Sobre todos,
   o solo sobre el enemigo y el que acaba de recibir? (la maqueta: enemigo y el que recibe).
5. **Destello de pantalla en los críticos** (un 15 %): ¿sí, o solo el del que recibe?
6. **Quién destacó:** ¿el que más daño hizo, el del golpe final, el que más curó…? Propuesta: el de
   más daño, salvo que otro cure más que ese daño; con el motivo escrito.
7. **Al perder, una línea de «lo que pasó»** («tres golpes fuertes sin cubriros»): ¿sí o no?
8. **Asalto, escritorio:** ¿la tira en la columna de la izquierda (maqueta) o una fila fina abajo
   como en el móvil?
9. **Asalto, dos peleas a la vez:** ¿la cámara sigue la más reñida, la de la sala más importante
   (la cámara del tesoro) o la del héroe tocado? ¿Ventanita con la otra (opción 4) o nada?
10. **Asalto, cámara:** si el jugador arrastra la vista, deja de seguir hasta «Seguir la pelea»
    (propuesta) o vuelve sola a los pocos segundos.
11. **Teclado en escritorio** (Espacio pausa, 1 / 2 velocidad, S saltar): ¿sí?
12. **Fuera de T1.2** (para no olvidarlo): rutas de los bandidos marcadas en el asalto (§3.5) y
    telegrafía en el suelo van con F3/F5; el modo «sin prisa» es F3 (CB6).
