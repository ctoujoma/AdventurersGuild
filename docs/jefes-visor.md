# Los jefes en el visor: piezas de arte para T3.4

Lo que ha pintado el agente de arte para el encargo
[`encargos/arte-jefes-visor.md`](encargos/arte-jefes-visor.md). Las piezas están listas; **llamarlas en la
pelea es de T3.4** (el orquestador del combate). Todo se ve en
[`../capturas/jefes-visor/`](../capturas/jefes-visor/): un GIF por efecto, una foto y la foto del móvil
(`-movil.png`), de noche; en `dia/`, las fotos a mediodía (J5: la pelea va a la hora en que ocurre).
Se rehacen con (`HORA=12` delante para verlas de día):

```bash
node tools/textos/esbuild.mjs tools/visor-jefes.ts jefes /tmp/jefes
```

```bash
tools/visor-jefes-gif.sh /tmp/jefes capturas/jefes-visor
```

`tools/visor-jefes.ts` es también **el ejemplo de uso**: cada demo dice qué efectos lanza, con qué
números y en qué momento de la pose. Copiar de ahí.

## Cómo se usan

- Los efectos nuevos son más `Fx` (`world/visor/vfx-jefes.ts`, tipo `FxJefe`) y salen por
  `drawFxScene` y `drawFxGlow` como los de siempre: basta con meterlos en la lista de efectos.
- **Los de un golpe** llevan `a` (0–1, lo que lleva; fuera de 0–1 no se pintan), como `claw` o `rush`.
- **Los que duran** (una fase, la barrera puesta) llevan `t` (segundos, para que se muevan) y `f`
  (fuerza, 0–1): `f = 1` el primer segundo al entrar en la fase y luego `≈ 0,35` mientras siga.
- `Spr` (`vfx-util.ts`) es un dibujo tal como se pegó (`img`, `x`, `feet`, `fx`, `fy`, `left`, lo
  mismo que se pasa a `put`): con él, furia, barrera, muda y escarcha siguen la silueta. Hay que
  pasarle el fotograma de ahora, ya teñido (`tinted`).
- `cabeza(spr, min = 4)` da la cabeza del dibujo en la pantalla (de dónde sale el rugido o el
  Lamento); con la Reina, `cabeza(spr, 7)` (si no, coge la punta del cetro).
- `asoma(b, img, x, feet, fx, fy, left, u)` pega un dibujo recortado por el suelo, asomado `u`
  (0–1): para el esbirro nuevo que sale y para el Rey que se hunde (`1 − u`).

## Qué va con cada jefe

| Jefe | Momento | Efectos (`k`) | Notas |
| --- | --- | --- | --- |
| Bestia | Zarpazo | `claw` + `dust` por héroe | ya existían |
| | Dentellada | `rush` + `dust` al frenar + `mordisco` + `impact` | `mordisco` en el blanco |
| | «¡Se enfurece!» | `furia` (duradero) | ojos encendidos, contorno que late, vaho rojo |
| Rey Ahogado | Ola negra | `ola` de su pie (`x0`) al último héroe (`x1`) | `floor` = pies + 1 |
| | Agarre | `agarre` en el blanco | mano de agua negra que sale del suelo |
| | «¡Llama a los del fondo!» | `burbujeo` (duradero) a sus pies | |
| | Final | `hunde` + el Rey con `asoma` bajando | tumbado (`down`), luego se hunde |
| Sierpe | Barrido | `coletazo` de su pie al último héroe | |
| | Veneno | `veneno` sobre el blanco | gota, nube y burbujas ~2 s |
| | «¡Muda la piel!» | `muda` (un golpe) + `barrera` (duradero, aparte) | `cols = furOf(sierpeArt.poses.idle)` |
| | La barrera se rompe | `impact` + `rota` | |
| Jabalí | Embestida | `rush` + `brasas` del lomo y del suelo + `dust` + `impact` | |
| | Barrido | `coletazo` + `brasas` por el suelo | |
| | «¡Escarba la ceniza!» | `ceniza` (un golpe) + `ascuas` (duradero, del lomo) | sin pose de escarbar (no hay hoja) |
| Reina | Lamento | `lamento` desde `cabeza(spr, 7)` + `escarcha` en cada héroe | ver abajo |
| | Conjuro | `rayo` de la punta del cetro al blanco | ver abajo |
| | «¡Despierta la cripta!» | `cripta` (duradero) | |
| Dragona | Aliento helado | `breath` con `kind: 'hielo'` + `escarcha` en los alcanzados | ya existía el aliento helado |
| | «¡Ventisca!» | `helada` (se extiende y se queda) + `ventisca` (duradero, todo el cuadro) | |
| | Granizo | `granizo` sobre la zona del grupo | piedras que caen, rebotan y se rompen |
| Todos | Invocar a un caído | `invocar` sobre él + su `down` al revés | columna violeta y chispas |
| | Invocar uno nuevo | `invocar` + `brota` (`suelo: 'agua'` en marismas, `'tierra'` en ruinas) + `asoma` | |
| | Entrada | `rugido` desde `cabeza(spr)` hacia el grupo (`dir: -1`) | sin pose nueva: con `windup` |

**La Reina** no tiene pose de conjurar: su `strike` trae el rayo magenta pintado. Para el Lamento
y el Conjuro, mejor su `windup` (alza el cetro) y el efecto aparte; el rayo sale de la punta del
cetro (lo más alto del dibujo, como `RX`/`RY` en la herramienta).

**La dragona** (nombres provisionales): «Aliento helado» es el `barrido` con nombre propio,
la fase es «¡Ventisca!» y su área nueva, «Granizo» (`data/enemigos.ts`, solo fichas v2, Beta).

## Los fondos de los jefes

`MarchNow.lugar` (`'quemado' | 'cueva' | 'vado'`, en `marcha.ts`) cambia el fondo. **Solo lo pone
la pelea del jefe con Beta**: sin él, el visor no cambia nada.

| Lugar | Jefe | Qué es |
| --- | --- | --- |
| `quemado` | jabalí (la loma de Ceniza), terreno `monte` | pinares quemados: la sierra con troncos negros, copas con huecos, pinos muertos, suelo de ceniza, tiempo de ceniza (aire gris, copos y brasas que suben) |
| `cueva` | sierpe, terreno `monte` | una boca de cueva grande detrás del jefe (la de los sucesos de la sierra, a otra escala) |
| `vado` | bestia, terreno `bosque` | agua somera que cruza el camino, con orillas y cuatro pasaderas con espuma |

`lugares.ts` lo pinta todo; `escena.ts` solo lo llama.

Son **solo para la escena de su jefe** (usuario, 12 de diciembre): los paisajes de los rumbos de las
expediciones no cambian. **Excepción, la cueva:** si en una expedición sale una pelea por entrar en
una cueva (`cueva.entrar` en `core/expedition.ts`, al fallar), esa pelea va delante de la cueva.
El dibujo ya está: con `lugar: 'cueva'`, en la sierra sale la boca grande y en el bosque, las
marismas y las ruinas, la cueva de los sucesos de su bioma (`cuevaPieza`). Falta que el núcleo
diga que la pelea viene de la cueva y que quien arma `MarchNow` ponga `lugar: 'cueva'` (fotos en
`capturas/jefes-visor/cueva-expedicion/`).

## Lo que falta o hay que mirar

- **Poses sin hoja** (apuntadas, no dibujadas): escarbar (jabalí), alzar los brazos (Rey
  Ahogado), rugido de entrada (todos), conjurar (Reina).
- **En el móvil, la sierpe y la dragona se salen por la derecha** (ver `sierpe-*-movil.png` y
  `dragona-*-movil.png`): el grupo va a la mitad menos 8 y los jefes grandes no caben. Es de
  colocación (`gente.ts`), no de dibujo: para los jefes grandes en el móvil, correr el grupo a la
  izquierda o acercar el jefe. Los demás se leen y nadie tapa a nadie.
- La entrada de la cripta (opcional) no está hecha.
