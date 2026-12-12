# Encargo (arte): los jefes en el visor

> **Estado:** aprobado (12 de diciembre). El usuario aprobó las maquetas y sus dudas, todas en
> la (a) ([`../maquetas/combate-jefes-visor/`](../maquetas/combate-jefes-visor/README.md)): sin
> poses nuevas, la dragona de hielo sin vuelo y con nombres nuevos (provisionales; su efecto tiene
> que dejar entender la fase) y los tres fondos que faltan. La programación de T3.4 va aparte (el
> orquestador del combate): pinta las piezas y déjalas listas para que ella las use.
>
> **Hecho (arte):** las piezas, en el PR de `claude/modest-keller-m9q4ah`. Cómo usarlas y qué falta:
> [`../jefes-visor.md`](../jefes-visor.md).

Para el agente de arte. Antes, lee [`../../CLAUDE.md`](../../CLAUDE.md),
[`../plan-arte.md`](../plan-arte.md), [`../enemigos.md`](../enemigos.md), CB8 y CB11 de
[`../propuesta-combate.md`](../propuesta-combate.md) y el encargo de T3.3
([`arte-combate.md`](arte-combate.md): iconos, telegrafías y efectos de respuesta, que valen
igual aquí). Las maquetas llevan efectos **provisionales** pintados a mano (`lamina.js`): son
medida e idea, no modelo.

Los seis jefes de las historias dejan la arena vieja (`world/battle.ts`, `art/arenas.ts`) y
pelean en el visor de las expediciones (`world/visor/`), con sus dibujos calcados de hoy
(`art/bossCalco.ts`: la bestia es el huargo, el jabalí `cenizaArt`, el Rey `reyArt`, la sierpe
`sierpeArt`, la Reina `reinaArt`, la dragona `dragonaArt`). **No hagas enemigos nuevos ni poses
sin hoja**: el usuario trae las hojas (como con los enemigos); si una pieza pide pose nueva,
apúntalo y sigue con lo demás. La dragona **no vuela** (no hay dibujos de vuelo).

Todo se pinta en la escena, al píxel del visor (sin transparencias: tramado Bayer), con la luz de
la escena (`tintColor`) salvo lo que brilla (`drawFxGlow`). Las piezas nuevas van en `vfx.ts`
(`Fx`) o, si son del paisaje, en las capas del bioma.

## 1. Efectos de los movimientos de cada jefe (prioridad alta)

Lo que hoy hace la arena a su manera, pasado a los movimientos de T3.1
(`data/enemigos.ts`). La telegrafía (zona, línea, círculo) es de T3.3; esto es **el golpe en sí**:

| Jefe | Movimiento (familia) | Efecto |
| --- | --- | --- |
| Bestia de Hondogrís | Zarpazo (área), Dentellada (carga) | ya hay `claw` y `rush`; polvo al frenar |
| Rey Ahogado | Ola negra (área), Agarre | **ola de agua negra** que barre al grupo (salpicadura y espuma); el agarre, mano o cadena de agua |
| Sierpe de Sierra Parda | Barrido (área), Veneno | coletazo con polvo; **gota o nube verde** sobre el envenenado |
| Jabalí de ceniza | Embestida (carga), Barrido | `rush` con **brasas** que saltan del lomo y del suelo |
| Reina de la Cripta | Lamento (área), Conjuro | **onda violeta** que hiela (escarcha en los héroes); el conjuro, rayo violeta |
| Dragona de la Corona Blanca | Aliento (área), Carga, el área de la fase 2 | **aliento de escarcha** (ya hay `breath`: falta la variante helada) y **granizo o ventisca** para la fase 2 |

Y los comunes: **furia** (vaho rojo, el contorno que late), **barrera** (la piel que se endurece;
al romperse, trozos que caen), **veneno** (burbujas verdes sobre el envenenado unos segundos).

## 2. Invocar (prioridad alta; usuario, 12 de diciembre)

Dos casos, los dos con un efecto claro, en violeta (la familia de invocar, la que se corta):

- **Hay un esbirro caído: se levanta ese mismo dibujo.** Su caída (`seq.down`) al revés, con una
  **columna de luz violeta** sobre él y chispas que suben (maqueta i, arriba).
- **No hay ninguno caído: sale uno nuevo**, hasta el tope, del suelo del bioma: del agua en las
  marismas (ondas y salpicadura violeta), de la tierra en las ruinas (grietas y polvo). Mientras
  sale, el dibujo asoma de abajo arriba (recortado por el suelo), con la misma columna (maqueta i,
  abajo).
- Quien invoca, con su pose de carga (`windup`) y el círculo de runas de T3.3 debajo.

## 3. Fases sin pose nueva (prioridad media)

Al cruzar la marca de media vida sale el rótulo y cambia el repertorio (lo hace el código). Para
que se vea en el jefe, un **efecto de fase** corto (1 s) y, si dura, uno leve mientras siga:

- bestia, «¡Se enfurece!»: vaho rojo y ojos encendidos (duradero: el contorno rojo que late);
- Rey Ahogado, «¡Llama a los del fondo!»: el agua a su alrededor burbujea en violeta;
- sierpe, «¡Muda la piel!»: trozos de piel que caen y un brillo azul (la barrera);
- jabalí, «¡Escarba la ceniza!»: nube de ceniza y brasas al pie (duradero: brasas en el lomo);
- Reina, «¡Despierta la cripta!»: luz violeta que sube del suelo;
- dragona (nombres provisionales «Aliento helado», «¡Ventisca!» y «Granizo»; el efecto tiene que leerse como lo que dice el nombre): escarcha que se extiende por el suelo.

**Poses nuevas** (solo si llegan hojas): escarbar (jabalí), alzar los brazos (Rey Ahogado),
rugido de entrada (todos). Apuntadas, no se dibujan sin hoja.

## 4. Fondos que faltan (prioridad media; duda 4 de las maquetas)

Por orden:

1. **Pinares quemados** (la loma de Ceniza): una variante del bosque o de la sierra con troncos
   negros, suelo gris de ceniza y brasas sueltas; un tiempo «ceniza» (como `polvo`, pero gris).
2. **Boca de cueva** (la cueva de la Sierpe): un suceso de fondo en la sierra (`sucesos-sierra.ts`),
   como los que ya hay, detrás del jefe.
3. **El vado** (la bestia): agua somera que cruza el camino del bosque, con piedras (la sierra ya
   tiene un arroyo con pasaderas: sirve de modelo).

La entrada de la cripta (ruinas) es opcional.

Son para la pelea de su jefe (encargos con historia), no para las expediciones: los paisajes de
los rumbos no cambian. Que solo salgan en la escena de ese jefe.

## 5. Dos líneas de enemigos (sin dibujo; para comprobar)

Los de lejos y los que lanzan conjuros se quedan detrás de la primera línea (CB8), cada uno con su
desplazamiento. No pide dibujo, pero revisa en las capturas que nadie tape a nadie (sobre todo con
jefes grandes en el móvil) y que las sombras se lean.

## Cómo se entrega

Como siempre ([`../enemigos.md`](../enemigos.md)): GIF de cada efecto y capturas del visor con
`tools/visor-pelea.ts`; el usuario los ve antes de fusionar. Pon al día
[`../plan-arte.md`](../plan-arte.md) al acabar cada pieza.
