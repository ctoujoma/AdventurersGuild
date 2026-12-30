/**
 * Lo que se decide sobre la expedición con un amigo. Los ids no se cambian nunca: con ellos se guardan las respuestas.
 * Cada decisión: id, pregunta, recomendada y opciones [id, título, qué es].
 */
export const PUNTOS = [
  {
    t: 'Quién juega en cada momento',
    img: 'ritmo',
    ancha: true,
    alt: 'Las tres formas: una etapa cada uno, uno elige y el otro pelea, y los dos en directo',
    p: 'Ya decidimos que va por turnos. Falta cómo se reparten. Empieza quien acepta la invitación, porque está jugando en ese momento, y la última etapa, contra el guardián, es de quien invitó. Si coincidís, los turnos van seguidos.',
    d: [
      [
        'ritmo',
        '¿Cómo os turnáis?',
        'etapas',
        [
          [
            'etapas',
            'Una etapa cada uno',
            'En la tuya eliges el camino y peleas: unos tres minutos. Luego le toca a tu amigo, que puede ver tu pelea antes de seguir.',
          ],
          [
            'mitad',
            'Uno elige el camino y el otro pelea',
            'Participáis los dos en cada etapa. A cambio hay el doble de esperas.',
          ],
          [
            'directo',
            'Los dos a la vez, en directo',
            'Lo más emocionante. Hay que coincidir, y es lo que más cuesta de hacer.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'La pelea',
    img: 'pelea',
    alt: 'Seis héroes contra la Sierpe Blanca en la nieve, con un botón para cada uno',
    p: 'Seis héroes ya caben en las peleas del juego, con un botón para cada uno: esta captura es del juego de verdad. La vida que pierden sigue perdida en la etapa siguiente, así que conviene cuidar también a los de tu amigo.',
    d: [
      [
        'mando',
        'En tu etapa, ¿a quién mandas?',
        'seis',
        [
          [
            'seis',
            'A los seis',
            'Usas también a los héroes de tu amigo, con su equipo y sus habilidades. Sabes en todo momento quién hace qué.',
          ],
          [
            'tres',
            'Solo a los tuyos',
            'Los de tu amigo pelean solos. Hay menos que atender, y a veces harán lo que no quieres.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Tus héroes, mientras tanto',
    img: 'casa',
    ancha: true,
    alt: 'Comparación: los tres héroes siguen en casa y libres para encargos, o se van de verdad y no se pueden usar',
    p: 'El viaje espera a dos personas, así que puede durar días de los de verdad. En la taberna el tiempo va mucho más deprisa: es la decisión que más se nota en tu partida.',
    d: [
      [
        'heroes',
        '¿Se van de verdad?',
        'casa',
        [
          [
            'casa',
            'Siguen en casa',
            'Al viaje va una copia, como en los duelos. Nadie muere ni vuelve herido, y la experiencia les llega al acabar. Si tu amigo tarda, no pierdes nada.',
          ],
          [
            'fuera',
            'Se van, y no puedes usarlos hasta volver',
            'Más de verdad: pueden volver heridos, pero no morir. Un amigo que tarda te deja sin tres héroes durante muchos días de juego.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Lo que dura',
    img: 'espera',
    alt: 'De noche, los seis alrededor del fuego: le toca a Bea, etapa 3 de 6',
    p: 'Mientras uno espera, los seis acampan juntos. Cuando te toca, tu amigo te manda su paloma, y al entrar en el juego te sale un aviso que te lleva al viaje.',
    d: [
      [
        'largo',
        '¿Cuántas etapas?',
        'seis',
        [
          [
            'seis',
            'Seis: tres cada uno',
            'Unos veinte minutos de juego entre los dos. Con un par de turnos al día, dos o tres días.',
          ],
          ['cuatro', 'Cuatro: dos cada uno', 'Se acaba casi siempre. Sabe a poco si coincidís.'],
          [
            'libre',
            'Las que queráis',
            'Tras cada etapa, seguir o volver: cada vez hay más peligro y mejor botín. Lo decide quien acaba de jugar, y puede que el otro quisiera lo contrario.',
          ],
        ],
      ],
      [
        'tarda',
        '¿Y si tu amigo no juega su etapa?',
        'sigue',
        [
          [
            'sigue',
            'Pasado un día, puedes jugarla tú',
            'Nadie se queda parado. Si vuelve, se engancha en la siguiente.',
          ],
          [
            'sola',
            'Pasado un día, se juega sola',
            'Avanza aunque no entréis ninguno. Pelean sin nadie al mando, y podéis perder.',
          ],
          [
            'espera',
            'Se espera hasta una semana',
            'Nadie juega por nadie. Muchos viajes se quedarían a medias.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Lo que se gana y lo que se pierde',
    img: 'reparto',
    alt: 'El final: 260 de oro, 8 de hierro, 5 de cristal y una pieza de equipo para cada uno',
    p: 'El oro y los materiales van a partes iguales, como ya decidimos. Las cifras de los bocetos son de muestra: las ajusto luego con las cuentas de la economía.',
    d: [
      [
        'pieza',
        'Una espada no se parte en dos. ¿Qué hacemos con el equipo?',
        'dos',
        [
          [
            'dos',
            'Una pieza para cada uno, al vencer al guardián',
            'Distintas y de la misma calidad. Nadie se queda mirando.',
          ],
          ['suerte', 'Una sola, a suertes', 'Más emoción. Uno de los dos se va con menos.'],
          ['nada', 'Sin equipo', 'Solo oro, materiales y experiencia.'],
        ],
      ],
      [
        'caer',
        '¿Y si perdéis una pelea?',
        'otro',
        [
          [
            'otro',
            'Lo intenta el otro, una vez',
            'Se levantan con media vida y tu amigo prueba. Si también pierde, volvéis con la mitad de lo ganado.',
          ],
          [
            'mitad',
            'Volvéis con la mitad de lo ganado',
            'Más tensión. Un fallo acaba el viaje de los dos.',
          ],
          ['todo', 'Volvéis con todo lo ganado', 'Sin castigo. Casi da igual ganar o perder.'],
        ],
      ],
    ],
  },
  {
    t: 'Dónde está y quién puede',
    img: 'invita',
    alt: 'La pestaña Grupo de El Palomar: elegir amigo, tres héroes y el rumbo, y el botón Invitar a Bea',
    p: 'Se elige con quién, qué tres héroes van y hacia dónde. Tu amigo, al aceptar, elige a los suyos. Vale también si no está conectado: la invitación le espera, como los retos.',
    d: [
      [
        'sitio',
        '¿Desde dónde se empieza y se sigue?',
        'grupo',
        [
          [
            'grupo',
            'En El Palomar, pestaña Grupo',
            'La mesa con el mapa, en la tercera planta. La hoja de cada amigo se queda como está, sin otro bloque más.',
          ],
          [
            'hoja',
            'En la hoja de cada amigo',
            'Junto a visitar, regalar y retar. Se ve antes, y la hoja se alarga.',
          ],
          [
            'mapa',
            'En el mapa, con tus otras expediciones',
            'Es donde ya se mandan. Pero funcionan distinto, y se podrían confundir.',
          ],
        ],
      ],
      [
        'nivel',
        '¿Con qué nivel de la torre?',
        'mezcla',
        [
          [
            'mezcla',
            'Con el 3 invitas; con el 1 puedes unirte',
            'Basta con que uno de los dos tenga la torre al máximo.',
          ],
          [
            'tres',
            'Los dos con el 3',
            'Un motivo más para mejorarla. Tardaríais más en poder jugar.',
          ],
        ],
      ],
      [
        'veces',
        '¿Cuántas a la vez?',
        'varias',
        [
          [
            'varias',
            'Hasta tres, cada una con un amigo distinto',
            'Si uno tarda, sigues con otro. El premio completo, en una al día; las demás dan la mitad.',
          ],
          ['una', 'Una sola', 'Más sencillo de seguir. Si tu amigo tarda, te quedas esperando.'],
        ],
      ],
    ],
  },
];

/** El recorrido: cada pantalla, lo que se cuenta y dónde se toca [x, y, ancho, alto en % de la imagen, a dónde, qué dice]. */
export const PASOS = {
  invita: [
    'Invitas a un amigo',
    'En El Palomar eliges con quién, a tus tres héroes y el rumbo. Toca «Invitar a Bea».',
    [[7, 88, 86, 5, 'turno', 'Invitar a Bea']],
  ],
  turno: [
    'Te toca',
    'Bea ha aceptado y ya ha jugado la primera etapa. Elige el camino para la segunda.',
    [
      [10, 74, 39, 12, 'espera', 'Por el desfiladero'],
      [51, 74, 39, 12, 'espera', 'Por el pinar'],
      [88, 8, 11, 6, 'invita', 'Cerrar'],
    ],
  ],
  espera: [
    'Le toca a Bea',
    'Has ganado y los seis acampan. Bea jugará cuando pueda. Toca la hoguera para ir a la última etapa.',
    [
      [12, 16, 76, 32, 'pelea', 'La hoguera'],
      [88, 8, 11, 6, 'invita', 'Cerrar'],
    ],
  ],
  pelea: [
    'El guardián',
    'La sexta etapa es tuya, y mandas a los seis. Toca para acabar la pelea.',
    [[0, 0, 100, 100, 'reparto', 'Acabar la pelea']],
  ],
  reparto: [
    'A partes iguales',
    'Lo mismo para los dos, y experiencia para los seis.',
    [
      [7, 86, 86, 5, 'invita', 'Guardar lo tuyo'],
      [88, 10, 11, 6, 'invita', 'Cerrar'],
    ],
  ],
};
