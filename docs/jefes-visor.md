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
| Sierpe | Barrido (coletazo) | se da la vuelta (`left: false`), se adelanta ~18 px y barre con la cola: `coletazo` desde la cola + `dust`; luego vuelve a mirar al grupo | ver `sierpe-coletazo` |
| | Veneno | `veneno` con la boca (`x0`, `y0`, de `cabeza(spr)`) y el blanco | salivazo en parábola, nube y burbujas ~2 s |
| | «Muda» (desde la fase «¡Muda la piel!») | `muda` (un golpe) + `barrera` con `tono: 'rojo'` (duradero, aparte) | `cols = furOf(sierpeArt.poses.idle)`; la barrera dura lo que `barrierLeft` |
| | La barrera se rompe (Bola de fuego) | `impact` + `rota` con `tono: 'rojo'` | |
| Jabalí | Embestida | `rush` + `brasas` del lomo y del suelo + `dust` + `impact` | fotogramas y paso: ver abajo |
| | Barrido | `coletazo` + `brasas` por el suelo | sin el paso pintado (`centroX`) |
| | «¡Escarba la ceniza!» | `ceniza` (un golpe, `w: 60`, a los pies de las patas de delante, ~24 px por delante de los pies) + `ascuas` (duradero, del lomo) | sin pose de escarbar (no hay hoja) |
| Reina | Lamento | `lamento` desde `cabeza(spr, 7)` + `escarcha` con `tono: 'violeta'` en cada héroe | ver abajo |
| | Conjuro | `rayo` de la punta del cetro al blanco | ver abajo |
| | «¡Despierta la cripta!» | `cripta` (duradero) | |
| Dragona | Aliento helado | `breath` con `kind: 'hielo'` + `escarcha` en los alcanzados | ya existía el aliento helado |
| | «¡Ventisca!» | `helada` (se extiende y se queda) + `ventisca` (duradero, todo el cuadro) | |
| | Granizo | `granizo` sobre la zona del grupo | piedras que caen, rebotan y se rompen |
| Todos | Invocar a un caído | `invocar` sobre él + su `down` al revés | columna violeta y chispas; ya de pie, vuelve a `idle` |
| | Invocar uno nuevo | `invocar` + `brota` (`suelo: 'agua'` en marismas, `'tierra'` en ruinas) + `asoma` | |
| | Entrada | `rugido` desde `cabeza(spr)` hacia el grupo (`dir: -1`) | sin pose nueva: con `windup` |

**El jabalí (embestida y barrido).** El calco trae el paso pintado: el 2.º fotograma del ataque va
unos 14 px adelantado y el 5.º, unos 19 atrasado, y por eso salta. Hay que quitarlo y moverlo a mano:
`x += centroX(img) − centroX(quieto)` (mira a la izquierda), y luego el desplazamiento propio.
Fotogramas del ataque (usuario): 1 se agacha; **2** (el morro arriba) y **3**, la carga (avanza de 0
a ~24 px); **4**, el golpe; **5**, toca el suelo; **5–6**, vuelve a su sitio. Tiempos de ejemplo en
`jabali-embestida` (`fotogramas` y `tramos` en la herramienta). El barrido, igual, sin avanzar.

**La Reina** no tiene pose de conjurar: su `strike` trae el rayo magenta pintado. Para el Lamento
y el Conjuro, mejor su `windup` (alza el cetro) y el efecto aparte; el rayo sale de la punta del
cetro (lo más alto del dibujo, como `RX`/`RY` en la herramienta).

**La dragona** (nombres provisionales): «Aliento helado» es el `barrido` con nombre propio,
la fase es «¡Ventisca!» y su área nueva, «Granizo» (`data/enemigos.ts`, solo fichas v2, Beta).

## Los fondos de los jefes

`MarchNow.lugar` (`'quemado' | 'cueva' | 'vado' | 'gruta'`, en `marcha.ts`) cambia el fondo. **Solo lo pone
una pelea con Beta** (la del jefe o la de la cueva): sin él, el visor no cambia nada.

| Lugar | Jefe | Qué es |
| --- | --- | --- |
| `quemado` | jabalí (la loma de Ceniza), terreno `monte` | pinares quemados: la sierra con troncos negros, copas con huecos, pinos muertos, suelo de ceniza, tiempo de ceniza (aire gris, copos y brasas que suben) |
| `cueva` | sierpe, terreno `monte` | una boca de cueva grande detrás del jefe (la de los sucesos de la sierra, a otra escala) |
| `vado` | bestia, terreno `bosque` | agua somera que cruza el camino, con orillas y cuatro pasaderas con espuma |

`lugares.ts` lo pinta todo; `escena.ts` solo lo llama.

Son **solo para la escena de su jefe** (usuario, 12 de diciembre): los paisajes de los rumbos de las
expediciones no cambian.

### Dentro de una cueva (`gruta`)

Si en una expedición sale una pelea por entrar en una cueva (`cueva.entrar` en `core/expedition.ts`,
al fallar), esa pelea es **dentro de la cueva** (usuario): con `lugar: 'gruta'`, el visor cambia el
cielo y el paisaje por el interior (`gruta.ts`). Lleva el techo con estalactitas, la pared con su
relieve, la galería que sigue a oscuras, dos columnas y el suelo con losas y un charco. La luz de
fuera entra por la boca (detrás del grupo, por donde han entrado) en un haz, del color de la hora;
caen gotas y flota polvo en el haz. La cueva tiene su propia luz, oscura y fría a cualquier hora
(`grutaLuz`: los muñecos y los efectos se tiñen con ella). Es igual en todos los biomas.

Falta que el núcleo diga que la pelea viene de la cueva y que quien arma `MarchNow` ponga
`lugar: 'gruta'` (fotos en `capturas/jefes-visor/gruta/`, de día y de noche, y un GIF).

**Apuntado, por si hay caso de uso:** `lugar: 'cueva'` (pelear **delante** de la boca) vale en
cualquier bioma: en la sierra, la boca grande; en el bosque, las marismas y las ruinas, la cueva de
los sucesos (`cuevaPieza`). Fotos en `capturas/jefes-visor/cueva-delante/`.

## Lo que falta o hay que mirar

- **Poses sin hoja** (apuntadas, no dibujadas): escarbar (jabalí), alzar los brazos (Rey
  Ahogado), rugido de entrada (todos), conjurar (Reina).
- **En el móvil, la sierpe y la dragona se salen por la derecha** (ver `sierpe-*-movil.png` y
  `dragona-*-movil.png`): el grupo va a la mitad menos 8 y los jefes grandes no caben. Es de
  colocación (`gente.ts`), no de dibujo: para los jefes grandes en el móvil, correr el grupo a la
  izquierda o acercar el jefe. Los demás se leen y nadie tapa a nadie.
- La entrada de la cripta (opcional) no está hecha.
