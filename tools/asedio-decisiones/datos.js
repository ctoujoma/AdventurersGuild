// Lo que cambia de la página: el plano, las cifras y las decisiones. La recomendada va en `rec`.

/** Las salas del plano: [nombre, qué hay, x, y, ancho, alto] en % de la foto. */
export const SALAS = [
  ['Entrada', 'La puerta grande. Rápida, pero se oye.', 4.4, 52, 11.8, 20.7],
  ['Comedor', 'Dos de guardia, cenando.', 19.9, 52, 35.5, 20.7],
  ['Cocina', 'Vacía. Registrarla da comida y vendas.', 59.2, 52, 35.5, 20.7],
  ['Literas', 'Uno dormido. Con alarma, se despierta y baja.', 19.9, 27.6, 35.5, 20.7],
  ['Armería', 'Si llegan antes que tú, pelean mejor.', 59.2, 27.6, 35.5, 20.7],
  ['Trampilla', 'Bodega en ruinas. Se entra sin ruido con un pícaro.', 4.4, 76.3, 11.8, 20.7],
  ['Almacén', 'Uno vigilando lo robado. Aquí están tus cosas.', 19.9, 76.3, 35.5, 20.7],
  ['Guarida', 'El cabecilla, su escolta y el cofre.', 59.2, 76.3, 35.5, 20.7],
];

/** Qué mueve hoy la defensa: [qué, % de noches sin saqueo]. */
export const DEFENSA = [
  ['Nadie de guardia', 49],
  ['2 en la puerta', 67],
  ['Lo mismo, con el recibidor a 3 o la cámara a 4', 67],
  ['2 en la cámara', 73],
  ['2 en la puerta y empalizada 1', 74],
  ['Mandas tú: todos al recibidor', 79],
  ['4 en la puerta (piden recibidor 3)', 85],
  ['2 en la puerta y empalizada 3', 87],
];

/** Los mismos seis bandidos, atacando cuatro héroes: [cómo están, % que ganas]. */
export const ALARMA = [
  ['Los seis juntos', 7],
  ['Dos fuera y, con la alarma, los otros cuatro a la vez', 16],
  ['En tres salas, sin alarma', 41],
  ['En cinco salas, sin alarma', 63],
  ['En cinco salas, vendándote entre una y otra', 83],
];

export const BANDAS = [
  ['El Tuerto Garra', 'La base de aprender: un poco de todo y sin sorpresas.'],
  ['Hermanos Cuervo', 'Arqueros en los pisos altos. Subir deprisa o a cubierto.'],
  ['Ratas del Vado', 'Túneles, trampas y el botín repartido. Pelean mal y escapan bien.'],
  ['Compañía Sin Bandera', 'Un cuartel: guardias por parejas y una alarma que funciona.'],
  ['Lobos de Hondogrís', 'Sus lobos te huelen: el sigilo dura poco.'],
  ['Mano Negra', 'A oscuras, degolladores escondidos y un cofre falso.'],
];

/** Los puntos: título, entradilla y decisiones [id, pregunta, recomendada, opciones]. */
export const PUNTOS = [
  {
    id: 'antes',
    t: 'Antes de salir',
    p: 'Te asaltan una noche. Al día siguiente hay un rastro, y tú decides si vas, con quién y cuánto quieres saber antes.',
    d: [
      [
        'encontrar',
        '¿Cómo encuentras la base?',
        'rastro',
        [
          [
            'rastro',
            'Rastro en el mapa',
            'Tras cada asalto, ganes o pierdas, sale una marca que dura unos 6 días.',
          ],
          [
            'explorador',
            'La busca un explorador',
            'Hay que mandar a alguien un día a seguir las huellas. Más pasos y más espera.',
          ],
          [
            'preso',
            'Solo si capturas a uno',
            'Premia defender bien, pero quien pierde no puede ir a por lo suyo.',
          ],
        ],
      ],
      [
        'saber',
        '¿Qué sabes de la base al llegar?',
        'oscuras',
        [
          [
            'oscuras',
            'El plano, a oscuras',
            'Ves las salas y no quién hay. Un explorador, la torre o la sala de mapas destapan algunas.',
          ],
          ['todo', 'Todo a la vista', 'Más claro y más táctico, sin sorpresas.'],
          ['nada', 'Nada', 'Cada puerta, una sorpresa. Más tensión y más mala suerte.'],
        ],
      ],
      [
        'cuando',
        '¿Cuándo se juega?',
        'viaje',
        [
          [
            'viaje',
            'Un día de camino',
            'Al llegar te espera para jugarlo, o les dices que se apañen. Quien va no defiende tu casa esa noche.',
          ],
          ['noche', 'Esa misma noche', 'Inmediato, pero choca con los asaltos a tu casa.'],
          [
            'expedicion',
            'Como una expedición',
            'Varios días y campamentos. Más épico y más lento.',
          ],
        ],
      ],
      [
        'cuantos',
        '¿Cuántos van?',
        'cuatro',
        [
          [
            'cuatro',
            'Cuatro',
            'Caben en las dos líneas y en el móvil, y la casa no se queda vacía.',
          ],
          [
            'seis',
            'Hasta seis, en dos grupos',
            'Dos puertas a la vez. Más mando y más lío en pantalla.',
          ],
          ['tres', 'Tres', 'Como un encargo. Se queda corto contra seis.'],
        ],
      ],
    ],
  },
  {
    id: 'durante',
    t: 'Dentro, sala a sala',
    p: 'La pelea es la de siempre, con sus dos líneas y sus botones bajo los pies. Lo nuevo es qué puerta abres, cuánto ruido haces y cuándo te vas.',
    d: [
      [
        'entrada',
        '¿Por dónde se entra?',
        'varias',
        [
          [
            'varias',
            'Puerta o entrada callada',
            'La puerta siempre vale, con ruido. La trampilla o la ventana piden un pícaro o un explorador.',
          ],
          ['puerta', 'Siempre por la puerta', 'Más simple. El grupo que lleves importa menos.'],
        ],
      ],
      [
        'mover',
        '¿Cómo te mueves?',
        'grupo',
        [
          [
            'grupo',
            'El grupo entero, tocando la puerta',
            'Un toque y van los cuatro. Si quieres separar a uno, lo arrastras.',
          ],
          ['sueltos', 'Cada uno por su lado', 'Máximo control, y en el móvil, muchos toques.'],
          ['solos', 'Avanzan solos', 'Tú solo mandas en la pelea. Se parece al asalto de hoy.'],
        ],
      ],
      [
        'alarma',
        '¿Qué hace la alarma?',
        'grados',
        [
          [
            'grados',
            'Ruido en tres grados',
            'Suben la puerta, las peleas largas y el tiempo. Al tercero acuden todos los que quedan, juntos.',
          ],
          ['reloj', 'Un reloj', 'A los dos minutos, todos encima. Claro, pero da prisa siempre.'],
          [
            'sin',
            'Sin alarma',
            'Cada sala es una pelea aparte. Más fácil y sin tensión entre salas.',
          ],
        ],
      ],
      [
        'respiro',
        '¿Qué pasa al tomar una sala?',
        'elegir',
        [
          [
            'elegir',
            'Un respiro con tres opciones',
            'Vendarse, registrar o seguir ya. Quedarse sube el ruido; seguir los pilla sin preparar.',
          ],
          ['auto', 'Se curan y registran solos', 'Más fluido, sin decisión.'],
          ['nada', 'Nada, se sigue', 'Todo seguido. La vida perdida pesa mucho.'],
        ],
      ],
      [
        'cabecilla',
        '¿Qué hace el cabecilla?',
        'huye',
        [
          [
            'huye',
            'Si suena la alarma, intenta huir',
            'Con parte del cofre. Puedes cortarle el paso o dejarlo ir y registrar.',
          ],
          ['guarda', 'Defiende el cofre hasta el final', 'Un jefe clásico en la última sala.'],
        ],
      ],
      [
        'caidos',
        '¿Y si te retiras con alguien en el suelo?',
        'cargar',
        [
          [
            'cargar',
            'Hay que cargarlo',
            'Quien lo lleva no lleva saco. Si se queda, cae prisionero y luego se le rescata.',
          ],
          ['vuelven', 'Vuelven todos, heridos', 'Sin drama. Retirarse casi no cuesta.'],
          [
            'mueren',
            'El que se queda, muere',
            'Duro. Una mala noche se lleva a un héroe de meses.',
          ],
        ],
      ],
    ],
  },
  {
    id: 'despues',
    t: 'Al volver a casa',
    p: 'Recuperas lo que te robaron y una parte del cofre, según las salas que hayas registrado. Las heridas y la experiencia, como en las demás peleas.',
    d: [
      [
        'botin',
        '¿Qué te traes?',
        'sacos',
        [
          [
            'sacos',
            'Lo que puedas cargar',
            'Un saco por héroe en pie. Lo tuyo sale primero; lo demás es oro, comida o material.',
          ],
          ['todo', 'Todo, si ganas', 'Más sencillo. Registrar pierde gracia.'],
        ],
      ],
      [
        'represalia',
        '¿Qué hace la banda después?',
        'vuelve',
        [
          [
            'vuelve',
            'Depende del cabecilla',
            'Si cae, esa banda no vuelve en un tiempo. Si escapa, vuelve antes y más fuerte.',
          ],
          ['calma', 'Solo calma', 'Esa banda no vuelve en un tiempo, pase lo que pase.'],
          ['nada', 'Nada', 'La base da botín y ya está.'],
        ],
      ],
    ],
  },
  {
    id: 'bases',
    t: 'Las bases y sus bandas',
    p: 'Un caserón abandonado con las salas del juego, gastadas o en ruinas. Cada banda le pone una regla propia.',
    bandas: true,
    d: [
      [
        'seis',
        'Seis bandidos como mucho: ¿en total o a la vez?',
        'total',
        [
          [
            'total',
            'Seis en toda la base',
            'Así he entendido lo que ya decidiste. Una base grande tiene más salas vacías, trampas y botín, no más gente.',
          ],
          [
            'vez',
            'Seis a la vez',
            'Una base grande podría tener nueve o diez por turnos. Asaltos más largos.',
          ],
        ],
      ],
      [
        'rasgo',
        '¿En qué se nota cada banda?',
        'regla',
        [
          [
            'regla',
            'Una regla propia y su decorado',
            'Lo de las seis fotos de arriba. Cada una pide un grupo distinto.',
          ],
          [
            'decorado',
            'Solo el decorado y su gente',
            'Mucho menos trabajo, y se parecen más entre sí.',
          ],
        ],
      ],
      [
        'crecer',
        '¿Cómo crecen?',
        'roban',
        [
          [
            'roban',
            'Con lo que te roban y tu categoría',
            'De 3 salas a 5 y a 7. Si las dejas en paz, se hacen fuertes.',
          ],
          ['categoria', 'Solo con tu categoría', 'Más previsible: no castiga a quien perdió.'],
          ['fijas', 'No crecen', 'Tres tamaños fijos, según la banda.'],
        ],
      ],
    ],
  },
  {
    id: 'defensa',
    t: 'Tu defensa de hoy',
    p: 'Lo que más falta es que la casa importe. Todo esto cambia la dificultad, así que iría en su propio paso, con las cifras de antes y después.',
    d: [
      [
        'donde',
        '¿Cómo hacer que no se decida todo en una sala?',
        'dos',
        [
          [
            'dos',
            'Entran por dos sitios',
            'Un grupo por la puerta y otro por la cocina o el sótano. Hay que repartir a los tuyos.',
          ],
          [
            'puertas',
            'Las puertas aguantan',
            'Cerrarlas da tiempo a despertar a la gente y a recolocarse.',
          ],
          ['igual', 'Dejarlo como está', 'Una pelea corta, de unos 20 segundos.'],
        ],
      ],
      [
        'sacos',
        '¿Se les puede quitar el botín?',
        'uno',
        [
          [
            'uno',
            'Sí: salen de uno en uno, con su saco',
            'Puedes perder la cámara y salvar la mitad en el patio.',
          ],
          ['igual', 'Como hoy', 'En la práctica, o los echas o se lo llevan todo.'],
        ],
      ],
      [
        'preparar',
        '¿Qué preparas antes de dormir?',
        'puestos',
        [
          [
            'puestos',
            'Puestos y trampas',
            'Dices quién vigila cada sala y dónde van las trampas. Lo mismo serviría contra amigos cuando no estés.',
          ],
          [
            'guardias',
            'Solo los guardias de hoy',
            'Puerta, cámara o balcón. Nada nuevo que aprender.',
          ],
        ],
      ],
    ],
  },
  {
    id: 'amigos',
    t: 'La taberna de un amigo',
    p: 'Es lo último, pero el motor se prepara desde el principio. Siguen en pie la marca PvP o PvE, el tope de botín y la tregua.',
    d: [
      [
        'ausente',
        '¿Quién defiende?',
        'copia',
        [
          [
            'copia',
            'Primero, una copia de su casa',
            'Pelea sola con los puestos que dejó. El directo, más adelante, y sin freno.',
          ],
          [
            'directo',
            'Solo en directo',
            'Los dos conectados. Más emoción y muchas menos partidas.',
          ],
        ],
      ],
      [
        'perder',
        '¿Qué se pierde?',
        'poco',
        [
          [
            'poco',
            'Oro con tope y heridas del que ataca',
            'El de casa pierde una parte pequeña de la cámara. Sus héroes no quedan heridos y no muere nadie.',
          ],
          ['nada', 'Nada, solo renombre', 'Sin disgustos, y sin mucho que ganar.'],
          [
            'todo',
            'Como con los bandidos',
            'Heridas para los dos. Volver y encontrar a los tuyos en cama duele.',
          ],
        ],
      ],
      [
        'trampas',
        '¿Cómo se evitan las trampas?',
        'repetir',
        [
          [
            'repetir',
            'El juego del dueño repite el asalto',
            'La semilla la pone el puente y hay un intento por copia. Si no sale igual, no cuenta.',
          ],
          [
            'confiar',
            'Fiarse, que son amigos',
            'Más rápido de hacer. Vale mientras no haya nada en juego.',
          ],
        ],
      ],
    ],
  },
  {
    id: 'orden',
    t: 'Por dónde empezar',
    p: 'El primer paso no se nota: separar en el motor «quién ataca» de «quién es de casa». Se comprueba repitiendo cientos de asaltos y exigiendo que salgan idénticos. Luego, cada paso se puede jugar por sí solo.',
    d: [
      [
        'orden',
        '¿Qué va primero?',
        'bases',
        [
          [
            'bases',
            'Las bases',
            'Una de tres salas en el Campo de pruebas, luego el rastro y el botín, la alarma, las seis bandas y, después, tu defensa.',
          ],
          [
            'defensa',
            'Tu defensa',
            'Se nota en todas las partidas desde el primer día. Lo nuevo tarda más.',
          ],
          [
            'alternar',
            'Alternar',
            'Una mejora de cada lado por turnos. Variado, y más difícil de medir.',
          ],
        ],
      ],
    ],
  },
];
