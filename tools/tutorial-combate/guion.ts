/** Lo que dice Fausto en cada paso (borrador para el visto bueno del usuario). Entre asteriscos, en negrita. */
export type PasoId = 'blanco' | 'especial' | 'parar' | 'ficha' | 'arrastra' | 'libre';

export const GUION: Record<PasoId, { titulo: string; texto: string; toque?: string }> = {
  blanco: {
    titulo: 'Antes de empezar',
    texto:
      'Estos tres, amigos míos, te echan una mano. Toca a uno y luego a un muñeco, y *irá a por ese*. Cuando estéis, *¡Listo!*',
    toque: 'Toca a un héroe',
  },
  especial: {
    titulo: 'El especial',
    texto:
      'Pegan solos, no hace falta que les grites. Pero cuando su botón *brilla*, tiene lista su mejor maña. *Tócalo.*',
    toque: 'Toca el botón que brilla',
  },
  parar: {
    titulo: '¡Que gira el saco!',
    texto:
      '¿Ves el anillo que se cierra? Es el golpe que prepara. Quien puede pararlo tiene un *escudo de ese mismo color*. *¡Tócalo antes de que se cierre!*',
    toque: 'Toca el escudo',
  },
  ficha: {
    titulo: 'Lo que lleva cada uno',
    texto:
      '*Mantén pulsado* a uno de los tuyos y verás qué sabe hacer. Suelta cuando lo hayas leído.',
    toque: 'Mantén pulsado',
  },
  arrastra: {
    titulo: 'Cambiar de rival',
    texto:
      'A media pelea también mandas tú: *arrastra* a un héroe hasta el muñeco que quieras y se irá a por él.',
    toque: 'Arrástralo a un muñeco',
  },
  libre: {
    titulo: 'Acábala tú',
    texto:
      'Ya sabes lo que hay que saber. Y si un día no te apetece mandar, con *Auto* se apañan solos. Hala, a sacarles la paja.',
  },
};

/** Lo que suelta al acertar cada paso, sin parar la pelea. */
export const BRAVO: Partial<Record<PasoId, string>> = {
  especial: '¡Eso es! Menuda maña.',
  parar: '¡Parado! Así se hace.',
  arrastra: 'Eso es. Todos a una.',
};

export const FINAL = {
  gana: 'Ni en mis buenos tiempos. Si algún día se te olvida algo, lo tienes todo en la *Guía del gremio*.',
  pierde:
    'Tumbado por un muñeco de paja… No se lo cuento a nadie. Repítelo cuando quieras desde la *Guía del gremio*.',
};

/** Las tarjetas de la guía, para releer. */
export const TARJETAS: { id: string; titulo: string; texto: string }[] = [
  {
    id: 'blanco',
    titulo: 'Elige a quién atacar',
    texto:
      'Si hay varios enemigos, la pelea espera. Toca a un héroe y luego a un enemigo, y pulsa «¡Listo!». Si no eliges, se reparten solos.',
  },
  {
    id: 'tocar',
    titulo: 'El botón que brilla',
    texto:
      'Los héroes pegan solos. Su especial lo lanzas tú: el botón bajo sus pies está oscuro mientras recarga y brilla cuando está listo. Tócalo.',
  },
  {
    id: 'parar',
    titulo: 'Para los golpes',
    texto:
      'Cuando un enemigo prepara un ataque, un anillo se cierra sobre él. Si alguien puede pararlo, su botón se vuelve un escudo. Tócalo antes de que se cierre.',
  },
  {
    id: 'colores',
    titulo: 'Cada color, su reacción',
    texto:
      'Un ataque solo lo para una reacción de su mismo color. Lleva colores distintos en el grupo.',
  },
  {
    id: 'ficha',
    titulo: 'Mantén pulsado o arrastra',
    texto:
      'Mantén pulsado a un héroe para ver qué hace cada habilidad. Arrástralo hasta un enemigo para que vaya a por él.',
  },
  {
    id: 'lineas',
    titulo: 'Dos líneas',
    texto:
      'Los de cuerpo a cuerpo van delante y protegen a los de detrás. Si caen, los enemigos llegan a tus magos y arqueros. Algunos saltan por encima.',
  },
  {
    id: 'auto',
    titulo: 'Auto',
    texto:
      'Con «Auto» se mandan solos, según las tácticas de cada uno. Lo pones y lo quitas en plena pelea.',
  },
  {
    id: 'asaltos',
    titulo: 'Cuando asaltan la taberna',
    texto:
      'Se manda igual, sala por sala. Además, puedes arrastrar a un héroe a otra sala para que acuda.',
  },
];

export const COLORES: {
  c: 'rojo' | 'naranja' | 'azul' | 'verde' | 'morado' | 'amarillo';
  que: string;
}[] = [
  { c: 'rojo', que: 'Golpes de cerca' },
  { c: 'naranja', que: 'Tiros y proyectiles' },
  { c: 'azul', que: 'Golpes a varios' },
  { c: 'verde', que: 'Veneno, sangre y fuego' },
  { c: 'morado', que: 'Lo que ata o aturde' },
  { c: 'amarillo', que: 'Ayudas a los suyos' },
];
