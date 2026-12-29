# Capturas de T4.4 · Dos filas (CB8), motor y escena

La pelea en directo con Beta, desde el **campo de pruebas** (Ajustes), con el grupo de serie a nivel
5: Nela (guerrera) e Isolde (pícara) delante; Nuño (mago) y Greta (clériga) detrás. Lo aprobado está
en [`../combate-distribucion/README.md`](../combate-distribucion/README.md) (rama de las maquetas).

- `reina-*`: la Reina de la Cripta con sus tres esqueletos (jefe con esbirros): los esqueletos
  delante, la Reina detrás.
- `exp-bosque-manada-*`: una manada de tres lobos (expedición al bosque, a 6 días; opción nueva del
  campo: una manada por rumbo).
- `-0` … `-4`: cinco momentos seguidos (la entrada y la pelea); `-esc`, 1280 × 760; `-mov`, 420 × 860.

Qué se ve: las dos líneas de cada bando con el hueco de 2 pasos; el cuerpo a cuerpo sale, cruza,
pega y vuelve (de espaldas, andando); los de lejos tiran desde su sitio; la cámara elige el mayor
aumento con el que caben todos (en el móvil, la Reina con esbirros a ×2).

Cómo se rehacen (con `npm run build` y `npx vite preview --port <puerto>` en marcha; Playwright, el
instalado a mano):

```sh
NODE_PATH=/opt/node-tools/node_modules node docs/maquetas/combate-t44/captura.mjs docs/maquetas/combate-t44 1280 760 <puerto>
NODE_PATH=/opt/node-tools/node_modules node docs/maquetas/combate-t44/captura.mjs docs/maquetas/combate-t44 420 860 <puerto>
```

Los momentos salen de esperas en tiempo real (`TIEMPOS`, en ms): con la máquina cargada, la pelea
va más despacio y se ven otros.
