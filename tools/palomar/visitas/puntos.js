/**
 * Lo que se decide sobre visitar tabernas. Los ids no se cambian nunca: con ellos se guardan las respuestas.
 * Cada decisión: id, pregunta, recomendada y opciones [id, título, qué es].
 */
export const PUNTOS = [
  {
    t: 'Entrar de verdad en su casa',
    img: 'z03',
    alt: 'La taberna entera de Bea, en corte, vista al llegar',
    p: 'La taberna de tu amigo se ve con el mismo dibujo que la tuya: sus salas, sus colores, sus adornos y su gente. Lo he probado y el juego ya sabe hacerlo. Ocupa menos que una foto pequeña, así que se abre enseguida.',
    d: [
      [
        'que',
        '¿Qué es una visita?',
        'entrar',
        [
          [
            'entrar',
            'Entras en su taberna',
            'La recorres como la tuya: arrastras, acercas y tocas. No puedes cambiar nada.',
          ],
          [
            'postal',
            'Una postal',
            'Una imagen de su fachada en su hoja. Es rápido de hacer, pero no dan ganas de volver.',
          ],
        ],
      ],
      [
        'cuando',
        '¿Y si no está jugando?',
        'siempre',
        [
          [
            'siempre',
            'Se puede visitar siempre',
            'Si está, la ves como está ahora. Si no, como la dejó. El puente guarda esa última copia, solo una por persona.',
          ],
          [
            'directo',
            'Solo si está jugando',
            'No se guarda nada fuera, pero si no coincidís nunca, nunca la verás.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Va uno de tus héroes',
    img: 'dentro',
    alt: 'El salón de Bea con Lobo, tu héroe, sentado a la mesa con un letrero encima',
    p: 'Eliges a uno que esté libre, entra por la puerta y se sienta en el salón. Así la visita se ve en las dos tabernas. En casa no lo pierdes: vuelve contigo, sin heridas ni cansancio.',
    d: [
      [
        'quien',
        '¿Quién va?',
        'heroe',
        [
          ['heroe', 'Un héroe que elijas', 'El juego propone uno y puedes cambiarlo.'],
          ['camara', 'Nadie, solo miras', 'Más simple. A cambio, tu amigo no ve a nadie entrar.'],
          [
            'grupo',
            'Hasta cuatro',
            'Más vistoso, pero en una taberna llena habría que esconder a gente suya para hacer sitio.',
          ],
        ],
      ],
      [
        'reloj',
        '¿Qué pasa en tu taberna mientras tanto?',
        'para',
        [
          ['para', 'Se para', 'Como en los duelos: no te pierdes nada por ir de visita.'],
          ['sigue', 'Sigue sola', 'Más real, pero te puede pillar un asalto fuera de casa.'],
        ],
      ],
    ],
  },
  {
    t: 'Qué se puede mirar',
    img: 'sala',
    alt: 'La cocina de Bea, con una ficha que dice su nivel y el de la tuya',
    p: 'Al tocar una sala sale su nivel y el de la tuya. Al tocar a un héroe, su nombre, su clase y su nivel. De ahí salen las ideas para tu taberna.',
    d: [
      [
        've',
        '¿Qué enseña de su casa?',
        'sincifras',
        [
          [
            'sincifras',
            'Todo, menos las cuentas',
            'Salas, gente, equipo a la vista y trofeos. La cámara del tesoro sale cerrada: ni oro ni materiales.',
          ],
          [
            'todo',
            'Todo, también el oro',
            'Más cotilla. Cuando lleguen los asaltos entre amigos sería dar demasiadas pistas.',
          ],
          ['salon', 'Solo la fachada y el salón', 'Lo más reservado, y se pierde lo mejor.'],
        ],
      ],
      [
        'tocar',
        '¿Se pueden tocar salas y héroes?',
        'ficha',
        [
          ['ficha', 'Sí, con una ficha corta', 'Una o dos líneas y la comparación con lo tuyo.'],
          ['mirar', 'No, solo mirar', 'Más limpio, y te vas sin saber qué has visto.'],
        ],
      ],
      [
        'permiso',
        '¿Quién puede entrar?',
        'pregunta',
        [
          [
            'pregunta',
            'Se pregunta una vez',
            '«¿Abres tu taberna a tus amigos?» Sí o no, y se cambia cuando quieras. Al cerrarla se borra la copia del puente. Si no la abres, puedes seguir visitando a los demás.',
          ],
          [
            'todos',
            'Todos tus amigos, sin preguntar',
            'Más tabernas abiertas, pero se manda tu casa al puente sin haberte avisado.',
          ],
          ['uno', 'Amigo por amigo', 'El máximo control, y una lista más que cuidar.'],
        ],
      ],
    ],
  },
  {
    t: 'Dejar propina',
    img: 'propina',
    alt: 'Panel para dejar propina con tres cantidades: 10, 25 y 50 monedas',
    p: 'Una propina al día por amigo, de 10, 25 o 50 monedas. Es un detalle, no un sueldo: un salón grande gana unas 290 al día del juego.',
    d: [
      [
        'propina',
        '¿De dónde sale el dinero?',
        'bolsillo',
        [
          [
            'bolsillo',
            'De tu bolsillo',
            'Le llega entera. No crea oro de la nada, así que nadie se hace rico con dos cuentas.',
          ],
          [
            'casa',
            'La pone el juego',
            'A ti no te cuesta. Con cuarenta amigos sería una paga diaria, y habría que ponerle tope.',
          ],
          ['sin', 'Sin propinas', 'Solo la visita y el libro.'],
        ],
      ],
      [
        'premio',
        '¿Y tú qué te llevas?',
        'animo',
        [
          [
            'animo',
            'Tu héroe vuelve contento',
            '+5 de moral, una vez al día. Basta para tener un motivo y no obliga a nadie.',
          ],
          ['nada', 'Nada', 'Vas porque te apetece.'],
          [
            'receta',
            'Algo de su casa',
            'Un ingrediente o un rumor. Más goloso, pero acabarías visitando por obligación.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Firmar en su libro',
    img: 'libro',
    alt: 'Libro de visitas con tres frases para elegir y dos firmas de amigos',
    p: 'El libro de visitas guarda quién pasó y qué dijo. Las frases se eligen de una lista, así que no hay nada que vigilar y cada uno las lee en su idioma.',
    d: [
      [
        'libro',
        '¿Cómo se firma?',
        'frases',
        [
          [
            'frases',
            'Con una frase y tu escudo',
            'Unas veinte, y algunas dependen de lo que hayas visto: su cocina, su perro, sus trofeos.',
          ],
          [
            'gusta',
            'Con un «me gusta»',
            'Un contador, como los brindis de la gaceta. Se hace antes y dice menos.',
          ],
          ['nada', 'Sin libro', 'La visita no deja rastro.'],
        ],
      ],
    ],
  },
  {
    t: 'Lo que ve quien recibe la visita',
    img: 'aviso',
    alt: 'El juego de Bea: Lobo sentado en su salón y un aviso que dice Visita de Ana',
    p: 'Si está jugando, ve a tu héroe entrar por la puerta y un aviso que no le para la partida. Con «Invitar», los dos veis cómo le sirven una jarra.',
    d: [
      [
        'aviso',
        '¿Cómo se entera?',
        'ambos',
        [
          [
            'ambos',
            'En el momento, y si no está, al volver',
            'Al volver lo encuentra en la cesta: quién vino, qué dejó y qué escribió.',
          ],
          [
            'luego',
            'Siempre después',
            'No interrumpe nunca, pero se pierde la gracia de coincidir.',
          ],
        ],
      ],
      [
        'invitar',
        '¿Puede invitar a la visita?',
        'jarra',
        [
          [
            'jarra',
            'Sí, a una jarra',
            'Gasta una de su bodega. Solo es un gesto: brindan y lo veis los dos.',
          ],
          ['no', 'No', 'Se ve llegar y ya está.'],
        ],
      ],
    ],
  },
  {
    t: 'La polea y sus envíos',
    img: 'polea',
    ancha: 1,
    alt: 'La torre del Palomar con la polea y su cesta colgando a la izquierda',
    p: 'La polea se estrena con esto. Cuando alguien te visita, la cesta sube llena: se toca y se abre «Envíos», con las propinas y las firmas. Más adelante, ahí llegarán los regalos y las caravanas.',
    d: [
      [
        'polea',
        '¿Se estrena ya?',
        'ya',
        [
          [
            'ya',
            'Sí, con propinas y firmas',
            'La cesta, vacía o llena según haya algo. Trae su propia pestaña.',
          ],
          [
            'regalos',
            'Cuando lleguen los regalos',
            'Mientras, las visitas se leerían en «Noticias».',
          ],
        ],
      ],
      [
        'nivel',
        '¿Con qué nivel de la torre?',
        'reparto',
        [
          [
            'reparto',
            'Visitar, con el 1. Propina, libro y polea, con el 2',
            'Ver a tus amigos no espera a nada, y la segunda planta gana algo que se nota.',
          ],
          ['uno', 'Todo con el 1', 'Más sencillo de explicar.'],
          ['dos', 'Todo con el 2', 'Quien acaba de reparar la torre aún no podría visitar.'],
        ],
      ],
    ],
  },
  {
    t: 'Ir y volver',
    img: 'hoja',
    alt: 'La hoja de Bea con el botón Visitar su taberna',
    p: 'Se entra desde la hoja de tu amigo, encima de retarle a un duelo. Ya dentro, «Volver» está siempre arriba.',
    d: [
      [
        'puerta',
        '¿Desde dónde se visita?',
        'hoja',
        [
          ['hoja', 'Desde la hoja del amigo', 'Todo lo que haces con alguien, en el mismo sitio.'],
          [
            'ambas',
            'También desde «Envíos»',
            'Un «Devolver la visita» junto a cada uno que haya venido.',
          ],
        ],
      ],
      [
        'viaje',
        '¿Cómo es el viaje?',
        'paloma',
        [
          [
            'paloma',
            'Tu paloma va delante',
            'Sale por el arco, la imagen se funde y llegas a su fachada, que se abre hasta el salón. Unos tres segundos, y se salta tocando.',
          ],
          ['directo', 'Directo', 'Un fundido corto y ya estás dentro.'],
        ],
      ],
    ],
  },
  {
    t: 'Por dónde empezar',
    p: 'Quien siga con la versión anterior no podrá recibir visitas hasta que actualice; el botón lo dirá. Lo demás le funcionará igual.',
    d: [
      [
        'orden',
        '¿En cuántas partes lo hago?',
        'dos',
        [
          [
            'dos',
            'En dos',
            'Primero, entrar, mirar y que tu héroe se vea allí. Después, la polea con las propinas y el libro. Lo primero ya se puede probar solo.',
          ],
          ['una', 'Todo junto', 'Se estrena de golpe, pero tarda más en llegar a los testers.'],
        ],
      ],
    ],
  },
];

/** El recorrido: cada pantalla, lo que se cuenta y dónde se toca [x, y, ancho, alto en % de la imagen, a dónde, qué dice]. */
export const PASOS = {
  hoja: ['Su hoja', 'Toca «Visitar su taberna».', [[6, 66, 88, 6, 'llega', 'Visitar su taberna']]],
  llega: ['La llegada', 'Llegas a su casa y se abre hasta el salón.', []],
  dentro: [
    'El salón',
    'Ese es Lobo, tu héroe. Prueba la propina, el libro, la bodega o a alguien de la mesa.',
    [
      [69, 1, 29, 7, 'hoja', 'Volver a casa'],
      [4, 92, 29, 7, 'propina', 'Propina'],
      [35, 92, 30, 7, 'libro', 'Firmar'],
      [66, 92, 30, 7, 'aviso', 'Lobo, como lo ve Bea'],
      [2, 47, 26, 8, 'heroe', 'Un héroe de Bea'],
      [2, 56, 92, 17, 'sala', 'Una sala de Bea'],
    ],
  ],
  heroe: [
    'Un héroe',
    'Nombre, clase y nivel. Toca para seguir.',
    [[0, 0, 100, 100, 'dentro', 'Seguir']],
  ],
  sala: [
    'Una sala',
    'Su nivel y el de la tuya. Toca para seguir.',
    [[0, 0, 100, 100, 'dentro', 'Seguir']],
  ],
  propina: [
    'La propina',
    'Una al día por amigo. Al dejarla, verás lo que recibe Bea.',
    [
      [6, 83, 88, 6, 'aviso', 'Dejar 25 en la jarra'],
      [88, 50, 10, 6, 'dentro', 'Cerrar'],
    ],
  ],
  libro: [
    'El libro',
    'Frases hechas, sin nada escrito a mano.',
    [
      [6, 58, 88, 5, 'dentro', 'Firmar'],
      [88, 29, 10, 5, 'dentro', 'Cerrar'],
    ],
  ],
  aviso: [
    'Lo que ve Bea',
    'Así te ve llegar, sin que se le pare la partida.',
    [[0, 0, 100, 100, 'envios', 'Seguir']],
  ],
  envios: [
    'Tu cesta',
    'Y así queda cuando te visitan a ti.',
    [[0, 0, 100, 100, 'hoja', 'Volver a empezar']],
  ],
};
