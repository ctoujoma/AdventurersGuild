/**
 * Lo que se decide sobre retar a un amigo que no está. Los ids no se cambian nunca: con ellos se guardan las
 * respuestas. Cada decisión: id, pregunta, recomendada y opciones [id, título, qué es].
 */
export const PUNTOS = [
  {
    t: 'Pelear hoy, aunque no esté',
    img: 'hoja',
    alt: 'La hoja de Bea, que no está, con los botones Retar a su grupo y Dejarle un reto',
    p: 'Ahora, si tu amigo no está, solo puedes dejarle un reto y esperar a coincidir. Con esto peleas en el momento: tú llevas a los tuyos y el juego lleva a los suyos. Como en los demás duelos, nadie vuelve herido ni pierde nada.',
    d: [
      [
        'boton',
        '¿Qué pasa con «Dejarle un reto»?',
        'dos',
        [
          [
            'dos',
            'Se quedan los dos',
            'Uno es para pelear ya. El otro, para jugar entre los dos cuando coincidáis.',
          ],
          [
            'solo',
            'Solo «Retar a su grupo»',
            'Una hoja más limpia, pero se pierde el reto en directo que ya funciona.',
          ],
        ],
      ],
      [
        'cuando',
        '¿Y si tu amigo sí está jugando?',
        'ausente',
        [
          [
            'ausente',
            'Entonces, en directo',
            'Como ahora. Su grupo solo pelea por él cuando no está o si no puede en ese momento.',
          ],
          [
            'siempre',
            'Se puede elegir',
            'Más libertad. A cambio, muchos retarían al grupo y habría menos duelos de verdad.',
          ],
        ],
      ],
      [
        'nivel',
        '¿Con qué nivel de la torre?',
        'tres',
        [
          [
            'tres',
            'Con el 3, el de la mesa',
            'Es donde se prepara el grupo. Dijiste que ahí irían las funciones avanzadas. A tu amigo le basta con tener la torre abierta.',
          ],
          ['uno', 'Con el 1, como los duelos', 'Llega antes a todos, y la mesa pierde un motivo.'],
        ],
      ],
    ],
  },
  {
    t: 'El grupo que te defiende',
    img: 'grupo',
    alt: 'La pestaña Grupo de El Palomar, con el aviso También pelea por ti y cuatro héroes elegidos',
    p: 'Tu grupo también puede ser retado cuando no estés. El puente guarda solo esos héroes, junto a la copia de tu taberna, y se borran al echar los postigos. Al decidir el combate quedó dicho que este tipo de duelo sería para todos, así que no se pregunta.',
    d: [
      [
        'grupo',
        '¿Quién pelea por ti?',
        'mismo',
        [
          [
            'mismo',
            'Tu grupo de duelo',
            'El que ya preparas en la mesa. Si no has preparado ninguno, tus cuatro de más nivel.',
          ],
          ['aparte', 'Un grupo solo para defender', 'Más estrategia, y otra lista que cuidar.'],
          ['mejores', 'Siempre los cuatro de más nivel', 'No hay que hacer nada, ni se puede.'],
        ],
      ],
    ],
  },
  {
    t: 'Cómo pelean sin ti',
    img: 'tacticas',
    alt: 'La ficha de Leonor Grajal, clériga, en la pestaña Tácticas, con sus reglas en orden',
    p: 'Cada héroe ya tiene sus tácticas en la ficha: qué hace cuando no le mandas tú. Hoy valen en los encargos y las expediciones, pero no en los duelos.',
    d: [
      [
        'mando',
        '¿Quién lleva a los suyos?',
        'tacticas',
        [
          [
            'tacticas',
            'Sus tácticas',
            'Lo que tu amigo haya puesto a cada héroe. Prepararlas bien se nota, y defender también es jugar. Es lo que más trabajo lleva: hay que enseñarlas a los duelos.',
          ],
          [
            'muneco',
            'La máquina del muñeco de paja',
            'Ya está hecha y da pelea: con equipos iguales gana la mitad de las veces a otra como ella. Pero todos los grupos juegan igual.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Que sea justo',
    img: 'modo',
    alt: 'La pantalla previa al duelo, con las opciones Con todo e Igualados y el equipo elegido',
    p: 'He medido 80 peleas de cada caso con el motor del juego. Duran un minuto. Con dos niveles de ventaja se gana el 85 % de las veces; con cinco, siempre.',
    d: [
      [
        'fuerza',
        '¿Con qué fuerza pelean?',
        'elige',
        [
          [
            'elige',
            'Lo eliges al retar',
            'Con todo o igualados, como en los duelos. El resultado dice cómo fue.',
          ],
          [
            'igualado',
            'Siempre igualados',
            'Lo más justo, pero tu equipo y tus niveles no cuentan.',
          ],
          [
            'todo',
            'Siempre con todo',
            'Cuenta lo que has conseguido. Entre amigos de nivel muy distinto, no hay pelea.',
          ],
        ],
      ],
      [
        'rondas',
        '¿Cuántas peleas por reto?',
        'una',
        [
          ['una', 'Una', 'Un minuto y listo. Para la revancha, se reta otra vez.'],
          ['tres', 'Al mejor de tres', 'Como en directo. Contra el juego se hace largo.'],
        ],
      ],
    ],
  },
  {
    t: 'Lo que se gana',
    img: 'pelea',
    alt: 'Un duelo contra el grupo de Bea, con dos especiales cargando y los botones de tus héroes',
    p: 'Aquí conviene ir con cuidado: es fácil repetirlo muchas veces contra el mismo grupo hasta aprendérselo.',
    d: [
      [
        'marcador',
        '¿Cuenta en el cara a cara?',
        'aparte',
        [
          [
            'aparte',
            'En un marcador aparte',
            '«Contra su grupo: 3 – 1», debajo del vuestro. Ganar al juego no vale lo mismo que ganarle jugando.',
          ],
          ['mismo', 'En el mismo', 'Un solo número, y nunca sabrás cuáles fueron de verdad.'],
          ['nada', 'No se apunta', 'Solo para practicar.'],
        ],
      ],
      [
        'veces',
        '¿Cuántas veces al día?',
        'primera',
        [
          [
            'primera',
            'Las que quieras, y cuenta la primera',
            'Una al día por amigo va al marcador. Las demás son de práctica y no le llegan.',
          ],
          ['una', 'Solo una por amigo', 'Cada pelea importa más, y te quedas con ganas.'],
          ['todas', 'Todas cuentan', 'El marcador lo gana quien más insista.'],
        ],
      ],
      [
        'premio',
        '¿Hay premio?',
        'nada',
        [
          [
            'nada',
            'Solo el marcador',
            'Sin premio no hay motivo para hacer trampas ni obligación de pelear cada día.',
          ],
          [
            'moral',
            'Moral para quien gane',
            '+5 a los cuatro, una vez al día, también si defienden. Un detalle, como en las visitas.',
          ],
          [
            'oro',
            'Una bolsa de oro',
            'Con cuarenta amigos sería una paga diaria. Las apuestas irán en la Arena, que será otra sala.',
          ],
        ],
      ],
    ],
  },
  {
    t: 'Lo que encuentra tu amigo',
    img: 'cesta',
    alt: 'La cesta de Bea en Envíos: su grupo ha ganado al de Ana, con Ver cómo fue y Devolver el reto',
    p: 'Al volver, sabe que su grupo peleó por él y puede verlo. Repetir una pelea ocupa menos que un mensaje, porque solo se guarda qué botón se pulsó y cuándo.',
    d: [
      [
        'aviso',
        '¿Cómo se entera?',
        'cesta',
        [
          [
            'cesta',
            'En la cesta de la polea',
            'Con las visitas y las propinas. Si su torre aún no tiene polea, en un aviso al entrar.',
          ],
          [
            'gaceta',
            'También en la gaceta',
            'Se entera el resto de amigos: «El grupo de Bea aguantó a Ana». Solo si los dos comparten sus noticias.',
          ],
          ['nada', 'No se entera', 'Sin avisos, y sin las ganas de devolverla.'],
        ],
      ],
      [
        'repite',
        '¿Puede ver la pelea?',
        'ver',
        [
          [
            'ver',
            'Sí, entera',
            'La ve igual que se jugó. Si uno de los dos ha actualizado el juego entre medias, solo el resultado.',
          ],
          ['texto', 'Solo el resultado', 'Quién ganó, cuántos quedaron en pie y quién destacó.'],
        ],
      ],
      [
        'devuelve',
        '¿Y devolverla?',
        'boton',
        [
          [
            'boton',
            'Con un botón ahí mismo',
            '«Devolver el reto»: contra el grupo de Ana o, si está jugando, en directo.',
          ],
          ['hoja', 'Desde su hoja', 'Un botón menos en la cesta y dos toques más.'],
        ],
      ],
    ],
  },
];

/** El recorrido: cada pantalla, lo que se cuenta y dónde se toca [x, y, ancho, alto en % de la imagen, a dónde, qué dice]. */
export const PASOS = {
  hoja: ['Bea no está', 'Toca «Retar a su grupo».', [[6, 62, 88, 5, 'modo', 'Retar a su grupo']]],
  modo: [
    'Eliges a los tuyos',
    'Como en cualquier duelo. Toca «¡Listo!».',
    [
      [3, 91, 22, 6, 'pelea', '¡Listo!'],
      [75, 3, 22, 6, 'hoja', 'Volver'],
    ],
  ],
  pelea: [
    'Un minuto de pelea',
    'Tú llevas a los de la izquierda; el juego, a los de Bea. Toca para ver lo que encuentra ella.',
    [[0, 0, 100, 100, 'cesta', 'Seguir']],
  ],
  cesta: [
    'Lo que encuentra Bea',
    'Su grupo ganó. Puede ver la pelea o devolver el reto.',
    [
      [6, 69, 43, 5, 'pelea', 'Ver cómo fue'],
      [51, 69, 43, 5, 'modo', 'Devolver el reto'],
      [45, 46, 10, 8, 'grupo', 'Pestaña Grupo'],
    ],
  ],
  grupo: [
    'El grupo que la defiende',
    'Lo prepara en la mesa. Toca a Leonor para ver sus tácticas.',
    [
      [51, 68, 44, 9, 'tacticas', 'Leonor Grajal'],
      [88, 24, 10, 6, 'hoja', 'Cerrar'],
    ],
  ],
  tacticas: [
    'Sus tácticas',
    'Lo que hará Leonor cuando Bea no esté. Ya están en el juego.',
    [[0, 0, 100, 100, 'grupo', 'Volver']],
  ],
};
