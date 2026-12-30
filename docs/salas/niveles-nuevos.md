# Niveles nuevos de las salas (activados con los rangos)

**Los niveles extra que aún no se pueden construir están en pausa** (30 dic, lo pidió el usuario) hasta avanzar con los colores y «Decorar»; ver el apartado 11
de [`decisiones.md`](../decisiones.md).

Estos niveles ya **están en el juego** y los abre el rango del gremio (`LEVEL_RANK` en
`src/core/balance.ts`; ver también `core/ranks.ts`):

- **Hierro:** nivel 3 de capilla, sala de mapas, armería y forja.
- **Plata:** nivel 3 de veteranos y torre del vigía, y la planta 5.
- **Oro:** nivel 4 de cámara del tesoro, dormitorio, cocina y bodega, y la planta 6.
- **Leyenda:** nivel 4 de sala de armas, galería de tiro y biblioteca.

Lo que se decidió al activarlos (las tablas de abajo eran la propuesta):

- **Precios y cifras:** los de la propuesta.
- **Capilla:** la vuelta de los desaparecidos va por tabla (`RETURN_CHANCE`: 0,5 / 0,7 / 0,85 /
  0,95).
- **Dormitorio y veteranos:** las camas se quedan en 4 por hueco, que es lo que enseña el arte.
  El dormitorio 4 da +2 de moral por noche a los de casa (`DORM_REST`).
- **Torre 3:** con la almenara, los asaltos son menos probables (`TOWER_DETER`).

Los niveles de antes no piden rango, para no quitarle nada a nadie.

## Nivel 3 en las salas que hoy acaban en el 2

| Sala | Qué se ve en el 3 | Qué haría falta (propuesta) |
| --- | --- | --- |
| Capilla | Más velas en el altar, otra fila en el candelabro de los caídos, damasco morado. | Precio ~600. `chapelRest` (2 × nivel) da 6 de moral por noche. Ojo: `returnChance` (0,5 + 0,2 × nivel) pasaría del 100 %: mejor una tabla (0,5 / 0,7 / 0,85 / 0,95). |
| Sala de mapas | Mapa con rosa de los vientos, catalejo, damasco verde. | Precio ~620. `BOARD_SIZE` suma el nivel: un contrato más en el tablón. |
| Armería | Tres filas de estante para el equipo, paredes de arenisca. | Precio ~650. Una entrada más en `ARMORY` (p. ej. Combate +2, Trampas +1, Supervivencia +1). |
| Forja | Una pieza al rojo en la fragua, paredes de arenisca. | Precio ~640. La forja suma su nivel a la primera habilidad del equipo: +3. |
| Cuartos de veteranos | Armadura bajo la ventana, damasco granate. | Precio ~700. `VET_REST` y `VET_CAP` con un valor más (p. ej. 12 y 20). `beds` da 2 camas por nivel y hueco (6); el arte enseña 4 por hueco: habría que ajustarlo. |
| Torre del vigía | Almenara encendida, pendón y bandera. | Precio ~600. Falta decidir el efecto (hoy: el 1 avisa de los asaltos y el 2 suma un contrato). Por ejemplo, avisar antes o sumar defensa. |

## Nivel 4

Lo común a todas en el 4: acabados de lujo (encalado con azulejo, pilastras doradas y friso
pintado, mármol o bóveda de ladrillo; suelo en espiga, ajedrezado, rombos de mármol o
ladrillo) y una araña de latón con seis velas que alumbra más.

| Sala | Qué se ve en el 4 | Qué haría falta (propuesta) |
| --- | --- | --- |
| Cámara del tesoro | Mármol con cornisa dorada, puerta de latón de cámara acorazada, corona en la repisa, vitrina con el cetro. | Precio ~900. `VAULT_STORE` y `LOCK_TIME` con un valor más (p. ej. 20000 y 20 s). |
| Dormitorio | Literas con dosel, mantas moradas con oro, candelabro, alfombras con flecos. | Precio ~750. `beds` da nivel + 1 camas por hueco: 5. El arte enseña 4 por hueco (dos literas): habría que poner una de tres pisos o dejar 4 camas y dar otro efecto (más moral al dormir). |
| Cocina | Encalada con azulejo, cordero en el asador, batería de cobre, loza con filo de oro. | Precio ~750. El almacén crece con el nivel, cada vez más, y con los huecos (`KITCHEN_STORE[nivel]` × huecos). |
| Bodega | Bóveda de ladrillo, cubas con el medallón de la casa, mesa de cata. | Precio ~750. El almacén crece con el nivel, cada vez más, y con los huecos (`CELLAR_STORE[nivel]` × huecos). |
| Sala de armas | Armadura de gala, espadas de acero, círculo de combate dorado. | Precio ~850. `TRAIN_CAP` con un valor más (p. ej. 11); `trainRate` ya sube con el nivel. |
| Galería de tiro | Dianas de concurso, tablón de honor con medallas, raya dorada. | Igual que la sala de armas. |
| Biblioteca | Estanterías con copete dorado, esfera armilar, alfombras con cenefa. | Igual que la sala de armas. |

El salón ya llega al 5 en el juego. El nivel 4 de las demás, abajo («Obras maestras»).

## Obras maestras (26 de diciembre, solo arte: propuesta)

Un nivel más en todas las salas (menos el salón, que ya llega al 5, y El Roble): el **5** en las siete
que acababan en el 4 y el **4** en las demás y en la torre. **Pintados, pero sin activar**: el juego
aún no deja construirlos. Se ven en Ajustes › modo prueba › «Ver las salas en su último nivel
pintado», que cambia lo que se ve y no toca la partida. Código: `salas/maestras*.ts`,
`salas/cuatro-muebles.ts` y `salas/lamparas.ts`; capturas en `capturas/niveles/maestras/`.
Página para verlas y comparar: https://claude.ai/artifact/X6ixTDFUWMKwVmL4VkGLWP.

Lo común: cada una con **paredes, suelo, costados, marcos de ventana y lámpara propios** (no el
acabado de lujo repetido del nivel 4) y uno o dos muebles que no hay en ninguna otra.

Las cifras son una propuesta para decidir: siguen la tabla de cada sala. Las salas que ya piden
rango suben uno; precio, algo más del doble del nivel de antes.

### Nivel 5

| Sala | Precio | Rango | Efecto propuesto |
| --- | --- | --- | --- |
| Cámara del tesoro | 2800 | Mitril | `VAULT_STORE` 80000 y `LOCK_TIME` 26 s. |
| Dormitorio | 2300 | Platino | 6 camas por hueco (4 en el nivel 4), en literas de tres pisos; la moral, como en el 4 (pedido del usuario, 30 dic). |
| Cocina | 2300 | Platino | `KITCHEN_STORE` 160 y `COOK_QUEUE` 36. |
| Bodega | 2300 | Platino | `CELLAR_STORE` 240 y `BREW_QUEUE` 18. |
| Sala de armas | 2700 | Mitril | `TRAIN_CAP` 13. |
| Galería de tiro | 2700 | Mitril | Igual que la sala de armas. |
| Biblioteca | 2700 | Mitril | Igual que la sala de armas. |

### Nivel 4

| Sala | Precio | Rango | Efecto propuesto |
| --- | --- | --- | --- |
| Recibidor | 800 | Oro | `DOOR_TIME` 16 s (los puestos de guardia ya tienen cifra para el 4). |
| Enfermería | 1000 | Oro | Un escalón más en lo que cura por noche. |
| Capilla | 1300 | Oro | 8 de moral por noche. `RETURN_CHANCE` se queda en 0,95. |
| Sala de mapas | 1350 | Oro | Un contrato más en el tablón. El tope de expedición sigue en 4. |
| Armería | 1400 | Oro | `ARCON_STORE` 25 piezas y 18 tesoros por hueco (ya en la tabla). |
| Forja | 1400 | Oro | Un sitio más (`CRAFT_PLACES` ya lo tiene) y mejor calidad. |
| Cuartos de veteranos | 1500 | Platino | `VET_REST` 16 y `VET_CAP` 25. |
| Torre del vigía | 1300 | Platino | Avisa del asalto un día antes. |
| Cuarto de servicio | 850 | Oro | Un escalón más de camas, si caben en el dibujo. |
| Despensa | 850 | Oro | Un escalón más de lo que guarda (`PANTRY_STORE`). |
| Sastrería | 1350 | Oro | Igual que la forja. |
| Alquimia | 1500 | Platino | Igual que la forja, y `POTION_CAP` 10 (ya en la tabla). |
| Taller del pintor | 1150 | Oro | `PAINT_SLOTS` 3 (y lo que se decida en la propuesta de decoración). |
| Almacén | 900 | Oro | `STORE_CAP` 80. |

Para activar una: su precio en `ROOM_COST` (o `UPGRADE_COST`), su rango en `LEVEL_RANK`, un valor más
en su tabla y su texto en `data/roomInfo.ts`. Antes de fijar los precios, pasar `npm run auditoria`:
no están medidos.
