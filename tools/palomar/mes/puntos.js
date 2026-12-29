/**
 * Lo que se decide sobre la meta del mes entre amigos: el jefe del mes. Los ids no se cambian nunca: con ellos se
 * guardan las respuestas. Cada decisión: id, pregunta, recomendada y opciones [id, título, qué es].
 */
export const PUNTOS = [
  {
    t: 'Quién pelea junto',
    img: 'dos',
    ancha: true,
    alt: 'Comparación: en una cuadrilla, Ana, Bea y Leo ven la misma barra de vida; con la lista de cada uno, cada barra es distinta',
    p: 'Es la decisión que más cambia lo demás. Hoy cada uno tiene su lista de amigos, y dos amigos tuyos pueden no conocerse entre sí. Para tumbar algo entre todos, hay que saber quiénes son «todos».',
    d: [
      [
        'grupo',
        '¿Cómo se forma el equipo?',
        'cuadrilla',
        [
          [
            'cuadrilla',
            'Una cuadrilla',
            'La creas, invitas a tus amigos y todos veis el mismo jefe con la misma vida. Cada uno está en una sola y puede irse cuando quiera.',
          ],
          [
            'lista',
            'Cada uno con su lista de amigos',
            'No hay que montar nada. A cambio, cada uno ve una vida distinta: puede caer para ti y no para tu amigo.',
          ],
        ],
      ],
      [
        'tamano',
        '¿Cuántos caben?',
        'doce',
        [
          [
            'doce',
            'De 2 a 12',
            'Os conocéis todos y se nota quién ayuda. Se puede entrar a mitad de mes.',
          ],
          ['seis', 'De 2 a 6', 'Más unido, pero deja fuera a parte de un grupo grande.'],
          [
            'todos',
            'Hasta 40, como la lista de amigos',
            'Nadie se queda fuera. Lo de cada uno pesa muy poco.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Qué jefe es',
    img: 'jefes',
    alt: 'Un jefe para cada mes: la bestia, la dragona, el Rey Ahogado, el jabalí, la sierpe y la Reina',
    p: 'El juego ya tiene siete jefes, con sus golpes, su sitio y su trofeo. Aquí vuelven en versión gigante. Puede tocarte uno que aún no has conocido en tus historias.',
    d: [
      [
        'jefe',
        '¿Quién viene cada mes?',
        'fijo',
        [
          [
            'fijo',
            'Uno distinto, el mismo para todo el mundo',
            'Da tema de conversación también con quien no está en tu cuadrilla, y el trofeo dice en qué mes jugabas.',
          ],
          [
            'vota',
            'Lo elige la cuadrilla',
            'Más vuestro. Hay que votar antes de empezar, y siempre habrá quien no vote.',
          ],
          [
            'nuevo',
            'Uno nuevo, hecho para esto',
            'Lo más especial, pero hay que dibujarlo y animarlo antes de empezar. También puede llegar más adelante.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Que se vea desde casa',
    img: 'semanas',
    ancha: true,
    alt: 'La taberna al atardecer en tres semanas distintas: la dragona, pequeña junto a los montes, luego en el valle y al final enorme detrás de la casa',
    p: 'Mi idea favorita: el jefe asoma de verdad en el paisaje, detrás de la taberna. Es solo para verlo, no ataca la casa. Al tocarlo se abre su cartel en la torre.',
    d: [
      [
        'visto',
        '¿Dónde se ve?',
        'acerca',
        [
          [
            'acerca',
            'En el valle, y cada semana más cerca',
            'De un vistazo sabes cuánto mes queda. Al caer, desaparece.',
          ],
          [
            'quieto',
            'En el valle, siempre igual',
            'Impresiona el primer día y luego se vuelve parte del paisaje.',
          ],
          [
            'torre',
            'Solo en la torre y en el mapa',
            'La taberna se queda como está. Es más fácil olvidarse de él.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Cómo se ataca',
    img: 'pelea',
    alt: 'Cuatro héroes pelean contra la dragona en la nieve; arriba, su vida: 5.712 de 10.000',
    p: 'Mandas a tu grupo de duelo y peleáis tres minutos, como en cualquier pelea del juego, contigo al mando o en automático. No hay que ganar: lo que le quitéis se resta de la vida que veis todos. No hace falta coincidir con nadie.',
    d: [
      [
        'ritmo',
        '¿Cada cuánto?',
        'guarda',
        [
          [
            'guarda',
            'Un ataque al día, y se guardan hasta tres',
            'Quien entra cada dos o tres días no pierde nada. Días de verdad, no los del juego.',
          ],
          [
            'dia',
            'Uno al día; si no lo usas, se pierde',
            'Más costumbre diaria, y castiga a quien un día no puede.',
          ],
          ['libre', 'Cuando quieras', 'Sin esperas. Quien tenga más tiempo lo tumbaría casi solo.'],
        ],
      ],
      [
        'cuenta',
        '¿Cuánto cuenta tu ataque?',
        'nivel',
        [
          [
            'nivel',
            'Según lo bien que peleéis para vuestro nivel',
            'Quien acaba de empezar ayuda tanto como quien lleva cien días. El jefe se ajusta a cada grupo.',
          ],
          [
            'tal',
            'El daño tal cual',
            'Se entiende a la primera, pero lo de los nuevos casi no se notaría.',
          ],
        ],
      ],
      [
        'heridas',
        '¿Los héroes pueden volver heridos?',
        'nada',
        [
          [
            'nada',
            'No, vuelven como se fueron',
            'Como en los duelos de ahora. Nadie deja de ayudar por miedo a quedarse sin gente para los encargos.',
          ],
          [
            'heridas',
            'Heridos sí, muertos no',
            'Más emoción, y mandar a los mejores pasa a ser una decisión. Frena a quien tiene pocos héroes.',
          ],
        ],
      ],
      [
        'encargos',
        '¿Ayuda también jugar normal?',
        'si',
        [
          [
            'si',
            'Sí, cada encargo cumplido le quita un poco',
            'Diez encargos valen más o menos como un ataque, con un tope al día. Todo lo que haces suma.',
          ],
          ['no', 'No, solo los ataques', 'Más claro de dónde sale cada golpe.'],
        ],
      ],
    ],
  },
  {
    t: 'Cuánto aguanta',
    img: 'golpe',
    alt: 'El cartel tras atacar: el grupo le ha quitado 118, le quedan 5.682 de 10.000 y se va en 17 días',
    p: 'Su vida depende de cuántos lo atacáis: crece cuando alguien da su primer golpe del mes. Así, quien no juega no os lo pone más difícil, y quien entra a mitad de mes solo añade lo de los días que quedan.',
    d: [
      [
        'vida',
        '¿Cómo de difícil es tumbarlo?',
        'mitad',
        [
          [
            'mitad',
            'Atacando uno de cada dos días',
            'Se consigue si la mayoría participa. Con algún despiste, por los pelos.',
          ],
          [
            'facil',
            'Atacando uno de cada tres',
            'Cae casi siempre, y muchas veces antes de fin de mes.',
          ],
          [
            'dura',
            'Atacando casi todos los días',
            'Un logro de verdad. Muchos meses se iría vivo.',
          ],
        ],
      ],
      [
        'falla',
        '¿Y si llega fin de mes y sigue en pie?',
        'va',
        [
          [
            'va',
            'Se va, y os quedáis lo ganado',
            'Mes nuevo, jefe nuevo. Volverá más adelante y tendréis otra oportunidad.',
          ],
          [
            'sigue',
            'Se queda, con las heridas que tenga',
            'Acaba cayendo siempre. Quien se retrasa ya no va a la vez que los demás.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Lo que se gana',
    img: 'cae',
    alt: 'La dragona ha caído: su trofeo, los cuatro premios ganados y el botón Colgar el trofeo',
    p: 'Hay premio cada vez que pierde un cuarto de su vida, así que ganáis algo aunque no caiga. Es el mismo para todos los que hayan atacado al menos una vez. Las cantidades las ajusto luego con las cuentas de la economía.',
    d: [
      [
        'premio',
        '¿Qué premios?',
        'oro',
        [
          [
            'oro',
            'Oro, materiales y, si cae, su trofeo',
            'Ayuda sin dejar atrás a quien juega solo. El trofeo, para la pared, solo se consigue ese mes.',
          ],
          [
            'leyenda',
            'Lo mismo, y además una pieza legendaria',
            'Muchas más ganas de tumbarlo, y una ventaja clara sobre quien no tiene amigos que jueguen.',
          ],
          [
            'lucir',
            'Solo cosas para lucir',
            'Trofeo, estandarte, algo para la paloma. No toca la economía; a algunos les sabrá a poco.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Quién ha hecho qué',
    img: 'quien',
    alt: 'La lista de la cuadrilla por orden alfabético, con lo que ha quitado cada uno y cuándo atacó',
    p: 'Debajo del jefe, en la torre, se ve a la cuadrilla con sus palomas. Sirve para saber si alguien ha atacado hoy y para dar las gracias, no para señalar a nadie.',
    d: [
      [
        'quien',
        '¿Qué se ve de cada uno?',
        'suma',
        [
          [
            'suma',
            'Lo que ha quitado, por orden alfabético',
            'Se reconoce lo de cada uno, sin primeros ni últimos.',
          ],
          ['tabla', 'Lo mismo, de más a menos', 'Más pique. Siempre hay alguien el último.'],
          [
            'total',
            'Solo el total y cuándo atacó cada uno',
            'Ninguna comparación. Se pierde parte de la gracia.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'La torre y el nombre',
    img: 'monta',
    alt: 'Crear la cuadrilla: la lista de amigos para invitar, con cuatro elegidos',
    p: 'La cuadrilla vive en la mesa, la planta que llega con el nivel 3 de la torre, en la misma pestaña que tu grupo de duelo. Si solo se pudiera entrar con el nivel 3, casi todos los nuevos se quedarían fuera.',
    d: [
      [
        'nivel',
        '¿Con qué nivel de la torre?',
        'mezcla',
        [
          [
            'mezcla',
            'Con el 1 te unes y atacas; con el 3 la creas',
            'Basta con que uno del grupo tenga la torre al máximo. Quien aún no tiene la mesa lo ve en Amigos.',
          ],
          [
            'tres',
            'Todo con el 3',
            'Un motivo más para mejorar la torre. A cambio, tardaríais en juntaros.',
          ],
          ['uno', 'Todo con el 1', 'Lo más rápido, y el nivel 3 pierde parte de su premio.'],
        ],
      ],
      [
        'nombre',
        '¿Cómo se llama?',
        'mes',
        [
          [
            'mes',
            'El jefe del mes',
            'Se entiende sin explicar nada. En inglés, «Boss of the month».',
          ],
          [
            'comarca',
            'El jefe de la Comarca',
            'Como lo apuntamos al principio. Pero la Comarca ya es la tabla de todos los jugadores, y parecería que lo ataca todo el mundo.',
          ],
          ['otro', 'Otro', 'Ponlo en las notas de aquí debajo.'],
        ],
      ],
    ],
  },
];

/** El recorrido: cada pantalla, lo que se cuenta y dónde se toca [x, y, ancho, alto en % de la imagen, a dónde, qué dice]. */
export const PASOS = {
  aparece: [
    'Llega',
    'Un día asoma en el valle, detrás de la taberna. Toca «Verla».',
    [
      [56, 78, 23, 7, 'monta', 'Verla'],
      [0, 45, 56, 25, 'monta', 'La dragona'],
    ],
  ],
  monta: [
    'Juntáis la cuadrilla',
    'Solo la primera vez: invitas a tus amigos. Toca «Invitar a los 4».',
    [
      [5, 75, 90, 6, 'cartel', 'Invitar a los 4'],
      [88, 10, 10, 6, 'aparece', 'Cerrar'],
    ],
  ],
  cartel: [
    'A mitad de mes',
    'Lo que le queda, lo que habéis ganado y tus ataques. Toca «Atacar».',
    [
      [66, 66, 28, 5, 'pelea', 'Atacar'],
      [6, 88, 88, 5, 'quien', 'Vuestra cuadrilla'],
      [88, 10, 10, 6, 'aparece', 'Cerrar'],
    ],
  ],
  quien: [
    'Quién ha hecho qué',
    'Más abajo, cada amigo con lo suyo. Toca «Atacar».',
    [
      [66, 25, 28, 5, 'pelea', 'Atacar'],
      [88, 10, 10, 6, 'cartel', 'Volver arriba'],
    ],
  ],
  pelea: [
    'Tres minutos de pelea',
    'No hay que ganar: cuenta lo que le quitéis. Toca para seguir.',
    [[0, 0, 100, 100, 'golpe', 'Seguir']],
  ],
  golpe: [
    'Tu golpe, sumado',
    'Le habéis quitado 118, y todos ven la misma vida. Cierra para ver qué pasa a fin de mes.',
    [
      [88, 10, 10, 6, 'cerca', 'Cerrar'],
      [66, 75, 28, 5, 'pelea', 'Atacar'],
    ],
  ],
  cerca: [
    'La última semana',
    'Ya está encima de la casa. Toca a la dragona para dar el último golpe.',
    [[0, 38, 56, 28, 'cae', 'La dragona']],
  ],
  cae: [
    'Entre todos, cae',
    'El mismo premio para los seis, y su trofeo para la pared.',
    [
      [5, 79, 90, 5, 'aparece', 'Colgar el trofeo'],
      [88, 10, 10, 6, 'aparece', 'Cerrar'],
    ],
  ],
};
