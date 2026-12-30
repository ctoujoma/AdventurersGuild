# El puente

Un programa pequeño en Cloudflare que junta a dos jugadores con un código de cinco letras. Si pueden
hablarse directamente, lo hacen; si no, les pasa los mensajes. No calcula peleas. De un duelo guarda solo
el código de la sala y la llave de cada uno, y lo borra al acabar (o a los 10 minutos sin nadie dentro).
De quien se ha puesto apodo, su código de siempre y las peticiones de amistad sin contestar (30 días como mucho).
De los retos a quien no está, quién reta a quién y desde cuándo (siete días como mucho).
De la taberna, una sola copia para que la visiten sus amigos (cómo se ve, sin cuentas): 90 días como mucho, y se borra al
desconectar El Palomar. De las visitas a quien no está, quién vino, la propina y el número de la frase, hasta que lo recoge.
De los regalos, quién lo manda y qué es (en claves), o quién ha abierto el suyo, también hasta que se recoge.
De una expedición con amigos, los héroes que van y el viaje, comprimidos y sin abrirlos, en el buzón de quien invita: la
invitación dura dos días y el viaje se borra cuando todos lo han recogido (45 días como mucho).
A qué sala va una visita y sus gestos pasan de largo: no se guardan.
De su grupo de duelo, una copia comprimida para que practiquen contra él sus amigos (90 días, y se borra igual), y cómo
les ha ido, con la pelea, hasta que lo recoge.
Del tablón de renombre, lo que manda quien quiere salir en él, este mes y el siguiente. Y de la gaceta, si se acepta,
hasta tres noticias en claves cortas (qué, cuál y cuándo; nunca texto) y los brindis: a los siete días no se enseñan.

- `codigo.ts`: el código (también lo usa el juego). `sala.ts`: la sala, sin nada de Cloudflare (tests en
  `src/platform/puente.test.ts`). `buzon.ts`: el de cada jugador con
  amigos (quién está, los retos y las peticiones de amistad; tests en `src/platform/amigos.test.ts`). `visitas.ts`: la copia de la
  taberna, las propinas y las firmas (tests en `src/platform/visitas.test.ts`). `practicas.ts`: el grupo de duelo
  y las prácticas (tests en `src/platform/practicas.test.ts`). `compartidas.ts`: la
  expedición con amigos: la mesa donde se prepara, su reloj, los votos y a quién se le dice que llega tarde (tests en `src/platform/compartidas.test.ts`). `tablon.ts`:
  el tablón de renombre de cada mes (tests en `src/platform/tablon.test.ts`). `worker.ts`: lo que los une a
  Cloudflare.
- El lado del juego: `src/platform/puente.ts`.

## Dónde está

Publicado en <https://jarro-puente.placeholderapps.workers.dev>, en la cuenta de Cloudflare del usuario. Se
vuelve a publicar solo cuando llega un cambio a `main`. Si cambia de dirección, hay que ponerla en
`PUENTE` (`src/platform/puente.ts`).

## Cómo se publicó

1. Crea una cuenta gratuita en <https://dash.cloudflare.com/sign-up>.
2. En **Workers & Pages**, crea una aplicación importando un repositorio de GitHub y elige
   `AdventurersGuild`.
3. Nombre del proyecto: `jarro-puente`. Directorio (_Path_, en _Advanced settings_): `puente`. Orden de compilación: vacía. Orden de
   despliegue: `npx wrangler deploy`. Rama: `main` (la carpeta `puente/` tiene que estar ya fusionada).
   Si deja elegir qué cambios lo publican (_build watch paths_): `puente/*`.
4. Apaga _Enable Preview builds_ (si no, publica una prueba por cada rama) y publica. En _Domains_, el
   interruptor de _Production_ tiene que estar encendido. Al abrir la dirección que da (`https://jarro-puente.….workers.dev`) tiene que decir «El
   puente del Jarro, en pie».
5. Esa dirección, con `wss://` en vez de `https://`, va en `PUENTE` (`src/platform/puente.ts`). Sin
   ella, el juego sigue con los códigos largos.

Desde un ordenador, en vez de los pasos 2 y 3: `cd puente && npx wrangler deploy`.

`ORIGENES` (`wrangler.jsonc`) dice desde qué páginas se puede usar: al empaquetar para Steam y Android
hay que añadir los suyos.

## Probarlo en local

```sh
cd puente && npx wrangler dev --port 8787 --var ORIGENES:http://localhost:5173
VITE_PUENTE=ws://localhost:8787 npm run dev   # en otra terminal, desde la raíz
```
