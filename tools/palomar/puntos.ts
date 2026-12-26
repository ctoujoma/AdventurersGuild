/** Lo que se decide en la página de El Palomar: puntos, opciones, y qué hay en cada estancia. */
export interface Opcion {
  id: string;
  t: string;
  d: string;
  img?: string;
}
export interface Decision {
  id: string;
  pregunta: string;
  opciones: Opcion[];
  /** La recomendada. */
  rec: string;
  porque: string;
}
export interface Punto {
  n: number;
  titulo: string;
  intro: string;
  /** Qué boceto lleva (lo monta `pagina.ts`). */
  boceto?: string;
  decisiones: Decision[];
}

export type Cuando = 'ya' | 'con' | 'luego';
export const CUANDO: Record<Cuando, string> = {
  ya: 'Ya funciona',
  con: 'Llega con el Palomar',
  luego: 'Más adelante',
};
export interface Estancia {
  id: 'nidos' | 'posta' | 'mesa' | 'polea';
  nombre: string;
  pestana: string;
  que: string;
  cosas: [string, string, Cuando][];
}
export const ESTANCIAS: Estancia[] = [
  {
    id: 'nidos',
    nombre: 'Los nidos',
    pestana: 'Amigos',
    que: 'Arriba del todo. Un nido por amigo, hasta 40, con su escudo. Encendido si está jugando.',
    cosas: [
      ['Quién está', 'De un vistazo, sin abrir nada.', 'ya'],
      ['Invitar y entrar con código', 'Las cinco letras de siempre.', 'ya'],
      ['Guardar y quitar amigos', 'Quitar hace también de bloquear.', 'ya'],
      ['La ficha de un amigo', 'Todo lo que puedes hacer con esa persona, junto.', 'con'],
      ['Vincular Steam o Google', 'Para no perder a nadie al cambiar de aparato.', 'luego'],
    ],
  },
  {
    id: 'posta',
    nombre: 'La posta',
    pestana: 'Noticias',
    que: 'El tablón grande en la pared y la imprenta de la gaceta, con sus pliegos a secar.',
    cosas: [
      ['Tablón de amigos', 'Fama, jefes, asaltos y encargos del mes.', 'ya'],
      ['Tablón de la Comarca', 'Con el podio del mes pasado y la copa.', 'ya'],
      ['La gaceta', 'Lo más sonado de cada amigo. La trae el cuervo.', 'con'],
      ['El jefe de la comarca', 'Lo anuncia la gaceta. Se juega en el mapa.', 'luego'],
    ],
  },
  {
    id: 'mesa',
    nombre: 'La mesa de la comarca',
    pestana: 'Retos',
    que: 'El mapa en relieve, las armas romas y el gong. Desde aquí se queda con la gente; se juega en la Arena o en el mapa.',
    cosas: [
      ['Retar a un duelo', 'A un amigo que esté, o con un código.', 'ya'],
      ['Practicar solo', 'Contra el muñeco de paja.', 'ya'],
      ['Expedición conjunta', 'Se invita aquí. Hasta 6 héroes, en el mapa.', 'luego'],
      ['Héroe prestado', 'Se pide o se ofrece aquí. Sale en el mapa.', 'luego'],
      ['Asaltar la taberna de un amigo', 'En espera del combate.', 'luego'],
      ['Duelos con apuestas y torneo', 'Son de la Arena: la mesa lleva hasta ella.', 'luego'],
    ],
  },
  {
    id: 'polea',
    nombre: 'La polea',
    pestana: 'Envíos',
    que: 'Por fuera, colgada del piso de los nidos: una cesta que sube y baja. Lo que va y viene entre tabernas.',
    cosas: [
      ['Regalos', 'Una ronda para la taberna de un amigo.', 'luego'],
      ['Visitar su taberna', 'En directo, y dejar propina.', 'luego'],
      ['Caravanas', 'Mandar materiales.', 'luego'],
    ],
  },
];

export const PUNTOS: Punto[] = [
  {
    n: 1,
    titulo: 'Lo que se hace en él',
    intro:
      'Todo el plan online, repartido por sitios. Cada sitio de la torre es también una pestaña de la ventana, así que solo hay que aprenderse cuatro.',
    boceto: 'estancias',
    decisiones: [
      {
        id: 'estancias',
        pregunta: '¿Lo repartimos así?',
        rec: 'cuatro',
        opciones: [
          {
            id: 'cuatro',
            t: 'Cuatro: nidos, posta, mesa y polea',
            d: 'Amigos, noticias, retos y envíos. Lo que venga después cae en una de ellas.',
          },
          {
            id: 'tres',
            t: 'Tres, sin polea',
            d: 'Regalar, visitar y mandar materiales, solo desde la ficha del amigo. La torre queda más recogida.',
          },
          {
            id: 'arena',
            t: 'Cinco: con la Arena al pie',
            d: 'Todo lo online en la torre. Reabre lo que ya decidiste (la Arena, sala aparte).',
          },
        ],
        porque:
          'Caben las 18 cosas del plan sin que ninguna estancia pase de seis, y cada una tiene un objeto que tocar en la escena.',
      },
      {
        id: 'donde',
        pregunta: 'Lo de más adelante, ¿vive donde dice cada lista?',
        rec: 'si',
        opciones: [
          {
            id: 'si',
            t: 'Sí, y el asalto se lanza desde la mesa',
            d: 'Regalos, visitas y caravanas, aquí. Expedición y héroe prestado se invitan aquí y se juegan en el mapa. Al jefe lo anuncia la gaceta.',
          },
          {
            id: 'asalto',
            t: 'Sí, pero el asalto va con la Arena',
            d: 'Todo lo que sea pelear contra un amigo, en el mismo sitio.',
          },
          { id: 'otro', t: 'Cambiaría algo', d: 'Dímelo en la nota.' },
        ],
        porque:
          'Asaltar es ir a casa de alguien, no pelear en un ruedo: se elige a quién en el mapa de la mesa. Se confirma cuando esté el combate.',
      },
      {
        id: 'futuro',
        pregunta:
          'En el juego no se enseña nada que aún no se pueda usar. ¿Y el sitio que le toca?',
        rec: 'crece',
        opciones: [
          {
            id: 'crece',
            t: 'Aparece cuando llega',
            d: 'La polea se cuelga el día que haya regalos, y con ella sale la pestaña «Envíos». (En los dibujos ya está, para que la veas.)',
          },
          {
            id: 'lona',
            t: 'Está desde el principio, bajo una lona',
            d: 'Despierta curiosidad, pero es enseñar algo que no se puede usar.',
          },
        ],
        porque:
          'Cada novedad se ve llegar a la taberna, que es el mejor aviso. Y nadie toca nada muerto.',
      },
    ],
  },
  {
    n: 2,
    titulo: 'Dónde va',
    intro:
      'Una torre que asoma por detrás de la taberna. No ocupa salas y no tapa la puerta. Esta es la tuya; debajo, los casos difíciles.',
    boceto: 'asoma',
    decisiones: [
      {
        id: 'crece',
        pregunta: '¿A qué altura se pone?',
        rec: 'encima',
        opciones: [
          {
            id: 'encima',
            t: 'Siempre por encima de toda la taberna',
            d: 'Sus plantas empiezan más arriba que el tejado más alto. Si construyes más, el fuste de piedra se estira solo y gratis.',
          },
          {
            id: 'delante',
            t: 'Apoyada en el tejado que tiene delante',
            d: 'Más recogida. Pero entre dos bloques altos se queda en un pozo, y al construir habría que recolocarla.',
          },
        ],
        porque:
          'Ninguna sala la puede tapar, se construya lo que se construya, y no hay que recolocarla nunca. Es una sola cuenta: el tejado más alto.',
      },
      {
        id: 'asoma',
        pregunta: '¿Y a lo ancho?',
        rec: 'mover',
        opciones: [
          {
            id: 'mover',
            t: 'Sale sola, y la puedes correr',
            d: 'Cerca del centro, sin ponerse detrás de la torre del vigía. Con «Mover» se corre a un lado o a otro, gratis. No es obligatorio nunca: vale en cualquier sitio.',
          },
          {
            id: 'fija',
            t: 'Siempre en el centro',
            d: 'Nada que elegir y lo más fácil de hacer. Si el vigía está en el centro, se ve delante de ella.',
          },
        ],
        porque: 'Moverla es solo por gusto, para que quede como más te guste.',
      },
    ],
  },
  {
    n: 3,
    titulo: 'Cuándo y cuánto cuesta',
    intro:
      'Es la puerta para jugar con amigos: cuanto antes, mejor, pero sin meterse en medio del cuaderno de Fausto.',
    boceto: 'calendario',
    decisiones: [
      {
        id: 'cuando',
        pregunta: '¿Cuándo se puede tener?',
        rec: 'ruina',
        opciones: [
          {
            id: 'ruina',
            t: 'Está en ruinas desde el día 1 y se arregla',
            d: 'Asoma rota por detrás desde el principio. Disponible al acabar el cuaderno. Arreglar sí se puede antes de pagar la deuda. En las partidas ya empezadas aparece solo.',
          },
          {
            id: 'deuda',
            t: 'Tras la deuda (día 28)',
            d: 'Como las demás salas nuevas. Son varias horas sin poder jugar con nadie desde la taberna.',
          },
          {
            id: 'rango',
            t: 'Con el rango de hierro',
            d: 'Un premio por crecer. Quien viene por un amigo se queda en la puerta.',
          },
        ],
        porque:
          'Igual que El Roble: ya estaba ahí, era del tío. Se ve desde el primer día y da ganas de arreglarlo.',
      },
      {
        id: 'precio',
        pregunta: '¿Cuánto cuesta arreglarlo?',
        rec: '60',
        opciones: [
          {
            id: '60',
            t: '60 de oro',
            d: 'Lo más barato del juego (un dormitorio son 80). Un par de encargos.',
          },
          {
            id: '150',
            t: '150 de oro',
            d: 'Se nota en la caja: compite con el primer pago a Merlo.',
          },
          { id: '0', t: 'Gratis', d: 'Solo hay que tocarlo. Se pierde la gracia de levantarlo.' },
        ],
        porque:
          'Que cueste algo, para que sea tuyo, y que nadie tenga que ahorrar para jugar con un amigo.',
      },
    ],
  },
  {
    n: 4,
    titulo: 'Qué da cada nivel',
    intro:
      'Con el nivel 1 funciona todo lo online. Cada nivel de más sube la torre una altura y trae comodidades: nunca ventaja, ni más amigos, ni nada que se cierre a quien no lo tenga.',
    boceto: 'niveles',
    decisiones: [
      {
        id: 'niveles',
        pregunta: '¿Cómo crece?',
        rec: 'alturas',
        opciones: [
          {
            id: 'alturas',
            t: 'Una altura por nivel: 60, 400 y 900 de oro',
            d: 'La planta nueva se mete por debajo y los nidos suben siempre arriba. Se nota desde lejos.',
          },
          {
            id: 'entera',
            t: 'Las tres alturas desde el nivel 1',
            d: 'Los niveles solo la adornan. Al empezar pesa mucho al lado de una taberna pequeña.',
          },
          {
            id: 'uno',
            t: 'Un solo nivel',
            d: 'Se arregla y ya está. Menos trabajo, y nada que mejorar.',
          },
        ],
        porque:
          'El mejor premio por subirla es verla crecer. Y la torre va a la medida de la taberna: baja al principio, imponente al final.',
      },
      {
        id: 'mejoras',
        pregunta: '¿Te valen las comodidades de cada nivel?',
        rec: 'si',
        opciones: [
          {
            id: 'si',
            t: 'Sí, las de la lista',
            d: 'Son para quien juega mucho con amigos. Ninguna hace falta para jugar.',
          },
          {
            id: 'aspecto',
            t: 'No, que solo cambie el aspecto',
            d: 'Más sencillo de hacer. La pregunta «¿para qué la subo?» se queda en «porque es bonita».',
          },
          { id: 'otras', t: 'Cambiaría alguna', d: 'Dime cuál en la nota.' },
        ],
        porque:
          'Todas se guardan en tu aparato, sin pedir nada nuevo al puente, y cada una pega con la planta que llega.',
      },
    ],
  },
  {
    n: 5,
    titulo: 'Quién sube y por dónde',
    intro:
      'La gente puede andar por la torre. Lo de los amigos no depende de nadie: funciona aunque no suba ni un alma.',
    boceto: 'gente',
    decisiones: [
      {
        id: 'subida',
        pregunta: '¿Por dónde se sube?',
        rec: 'escalera',
        opciones: [
          {
            id: 'escalera',
            t: 'La escalera de la última planta sube un tramo más',
            d: 'La que ya tienes, sin construir nada. Entran por el techo y salen dentro de la torre; entre sus plantas, escaleras de mano. Da igual dónde esté la torre.',
          },
          {
            id: 'puerta',
            t: 'Una puerta al fondo del último rellano',
            d: 'Más sencillo de hacer: entran por la puerta y aparecen arriba. Se entiende un poco peor.',
          },
          {
            id: 'obra',
            t: 'Que el jugador construya su escalera',
            d: 'Muy de obras, pero cada cambio en la taberna la podría cortar: justo el lío que no queremos.',
          },
        ],
        porque:
          'Se entiende sin explicarlo, y no se rompe al cambiar la taberna ni al mover la torre.',
      },
      {
        id: 'gente',
        pregunta: '¿Quién sube?',
        rec: 'visitas',
        opciones: [
          {
            id: 'visitas',
            t: 'Los héroes libres, de visita',
            d: 'Echan grano, miran el mapa o leen el tablón un rato, y bajan. Solo se ve.',
          },
          {
            id: 'nadie',
            t: 'Nadie',
            d: 'Solo palomas. Más barato de hacer (no hace falta la escalera), menos vida.',
          },
          {
            id: 'palomero',
            t: 'Un palomero opcional',
            d: 'Un trabajador con su sueldo. Habría que darle algo que hacer sin que sea ventaja.',
          },
        ],
        porque: 'Los héroes libres ya se pasean por las salas: son tres sitios más a los que ir.',
      },
    ],
  },
  {
    n: 6,
    titulo: 'Las palomas y el cuervo',
    intro:
      'Todo esto pasa en la escena, sin abrir nada. Y quien no quiera animaciones lo tiene igual en la ventana.',
    boceto: 'gestos',
    decisiones: [
      {
        id: 'nidos',
        pregunta: '¿Cómo se sabe quién está?',
        rec: 'luz',
        opciones: [
          {
            id: 'luz',
            t: 'Nido encendido y paloma despierta',
            d: 'Se distingue de lejos y sin fijarse en la paloma. Debajo, su escudo; al tocarlo, su nombre y «Retar».',
          },
          {
            id: 'ave',
            t: 'Solo la paloma',
            d: 'Despierta o dormida, sin luz. Más sobrio; en el móvil cuesta verlo.',
          },
          {
            id: 'nombres',
            t: 'Con luz y con el nombre escrito',
            d: 'Más claro, pero con 40 amigos no caben: se verían doce y el resto, pasando página.',
          },
        ],
        porque: 'De noche, un palomar con ventanitas encendidas dice «hay gente» sin una palabra.',
      },
      {
        id: 'cuervo',
        pregunta: '¿Cómo se reparten el trabajo las palomas y Carbón?',
        rec: 'reparto',
        opciones: [
          {
            id: 'reparto',
            t: 'Palomas, recados. Cuervo, chismes',
            d: 'Lo que va a una persona lo lleva una paloma. La gaceta, que es para todos, la trae el cuervo.',
          },
          {
            id: 'jefe',
            t: 'Carbón es el jefe de la posta',
            d: 'Vive en el Palomar y manda a las palomas. Hay que tenerlo comprado o regalarlo.',
          },
        ],
        porque: 'Se explica solo, y Carbón sigue siendo especial.',
      },
      {
        id: 'migas',
        pregunta: 'Una propuesta: Migas, la paloma del tío. Nunca se fue de la ruina. ¿Se queda?',
        rec: 'si',
        opciones: [
          {
            id: 'si',
            t: 'Sí, Migas vive ahí',
            d: 'Así el Palomar no está vacío con 0 amigos, y es quien te enseña a mandar el primer reto (al muñeco de paja).',
          },
          {
            id: 'no',
            t: 'No, solo las de los amigos',
            d: 'Con 0 amigos, nidos vacíos y un cartel para invitar.',
          },
        ],
        porque: 'Todo el mundo empieza con 0 amigos: ese es el Palomar que más se va a ver.',
      },
    ],
  },
  {
    n: 7,
    titulo: 'La ventana',
    intro:
      'Tocar la torre abre esto. Arriba se ve la estancia de verdad; debajo, lo que se hace en ella. Pruébala: las pestañas, un amigo, «Retar».',
    boceto: 'ventana',
    decisiones: [
      {
        id: 'ficha',
        pregunta: '¿Cómo se entra a cada cosa?',
        rec: 'pestanas',
        opciones: [
          {
            id: 'pestanas',
            t: 'Cuatro pestañas, una por estancia',
            d: 'Tocar una planta en la escena abre su pestaña. Al cambiar de pestaña, la vista se mueve a esa planta.',
          },
          {
            id: 'casa',
            t: 'La casa es el menú',
            d: 'Pantalla entera con la torre y un cartel en cada objeto. Muy vistoso, pero cada cosa queda a un toque más.',
          },
          {
            id: 'botones',
            t: 'Una portada con botones grandes',
            d: 'Los accesos en una rejilla y dentro cada pantalla. Fácil de ampliar y más corriente.',
          },
        ],
        porque:
          'Se tienen todas desde el nivel 1, aunque su planta aún no esté. Vale igual en móvil y escritorio y no esconde a los amigos.',
      },
      {
        id: 'poramigo',
        pregunta: 'Al tocar a un amigo, ¿sale todo lo que puedes hacer con esa persona?',
        rec: 'si',
        opciones: [
          {
            id: 'si',
            t: 'Sí, su ficha con todo',
            d: 'Retar, asaltar, visitar, regalar, prestar. Lo mismo que en las pestañas, pero empezando por la persona.',
          },
          {
            id: 'no',
            t: 'No, solo retar',
            d: 'Lo demás, cada cosa en su pestaña, y ahí eliges a quién.',
          },
        ],
        porque: 'Casi siempre se piensa primero «¿qué hago con Nerea?» y luego la actividad.',
      },
    ],
  },
  {
    n: 8,
    titulo: 'La gaceta',
    intro: 'Pocas líneas, con lo más sonado de cada amigo. Un número de muestra:',
    boceto: 'gaceta',
    decisiones: [
      {
        id: 'mensajero',
        pregunta: '¿Quién la trae si no has comprado a Carbón?',
        rec: 'paso',
        opciones: [
          {
            id: 'paso',
            t: 'Un cuervo de paso',
            d: 'La suelta y se va. Con Carbón, la trae él y se queda en la buhardilla. Sigue dando +1 de fama cada 15 días.',
          },
          {
            id: 'compra',
            t: 'Hay que tener a Carbón',
            d: '80 de oro. La gaceta sería un extra de pago.',
          },
          {
            id: 'regalo',
            t: 'Carbón viene con el Palomar',
            d: 'Se regala al arreglarlo. A quien ya lo compró, sus 80 de vuelta.',
          },
        ],
        porque:
          'Leer sobre tus amigos no debe depender de una mascota, y comprarla sigue teniendo gracia.',
      },
      {
        id: 'cada',
        pregunta: '¿Cada cuánto?',
        rec: 'dia',
        opciones: [
          {
            id: 'dia',
            t: 'Como mucho una por día de verdad',
            d: 'En el primer amanecer en que haya noticias: una línea en la carta del amanecer que lleva a la gaceta. Sin noticias, no viene.',
          },
          {
            id: 'amanecer',
            t: 'En cada amanecer del juego',
            d: 'Muchas por sesión: repetirá o irá vacía.',
          },
          { id: 'semana', t: 'Una por semana', d: 'Más gorda, y casi siempre atrasada.' },
        ],
        porque: 'Una pausa agradable al volver a jugar, y poco que mandar por el puente.',
      },
      {
        id: 'hechos',
        pregunta: '¿Te valen estos hechos? Son lo que tendría que viajar por el puente.',
        rec: 'todos',
        opciones: [
          {
            id: 'todos',
            t: 'Sí, estos nueve',
            d: 'De cada amigo, los tres más sonados de los últimos siete días. Si quieres quitar o añadir alguno, a la nota.',
          },
          {
            id: 'buenos',
            t: 'Solo los buenos',
            d: 'Sin héroes caídos: que nadie cuente tus desgracias.',
          },
        ],
        porque:
          'Las penas también unen, y va solo la clase del caído, nunca su nombre. Cada hecho son unos 50 bytes: ni 200 por amigo.',
      },
    ],
  },
  {
    n: 9,
    titulo: 'Encender y apagar',
    intro:
      'Arreglarlo enciende el online. Son dos preguntas seguidas: primero, lo de los amigos; después, si quieres salir en la Comarca. Decir que no a la segunda no quita nada de la primera.',
    boceto: 'encender',
    decisiones: [
      {
        id: 'privacidad',
        pregunta: '¿Cuándo se hacen las dos preguntas?',
        rec: 'antes',
        opciones: [
          {
            id: 'antes',
            t: 'Al tocar «Arreglar», antes de pagar',
            d: 'Si dices que no a la primera, no se gasta nada y se queda en ruinas. Se puede volver cuando quieras.',
          },
          {
            id: 'despues',
            t: 'Al abrirlo por primera vez',
            d: 'Se arregla sin preguntas. Quien diga que no, ya ha pagado por una torre apagada.',
          },
        ],
        porque: 'Nadie paga por algo que luego no quiere encender.',
      },
      {
        id: 'cerrar',
        pregunta: '¿Y si alguien quiere apagarlo?',
        rec: 'postigos',
        opciones: [
          {
            id: 'postigos',
            t: 'Se cierran los postigos',
            d: 'Un botón «Cerrar el Palomar»: se desconecta, conserva la lista y se vuelve a abrir gratis. No se puede destruir.',
          },
          {
            id: 'destruir',
            t: 'Se destruye, como cualquier sala',
            d: 'Conserva la lista de amigos, pero hay que volver a pagar para encenderlo.',
          },
        ],
        porque:
          'Apagar el online es un ajuste, no una obra. Sin internet se ve igual: postigos cerrados, y lo reintenta solo.',
      },
    ],
  },
  {
    n: 10,
    titulo: 'Salir en la Comarca',
    intro:
      'Nadie sale sin decir que sí. Pero la lista la ve todo el mundo, con el puesto en que iría: se calcula en su aparato, sin mandar nada. Tócalo:',
    boceto: 'comarca',
    decisiones: [
      {
        id: 'irias',
        pregunta: '¿Cómo se enseña el puesto a quien no ha entrado?',
        rec: 'fila',
        opciones: [
          {
            id: 'fila',
            t: 'Su fila, a trazos, en el puesto que le tocaría',
            d: 'Te ves entre los demás, y el botón «Salir» está en la propia fila.',
          },
          {
            id: 'frase',
            t: 'Una frase arriba',
            d: '«Irías el 12.º», con la copa del mes al lado. Más discreto, y más fácil de pasar por alto.',
          },
        ],
        porque: 'Verse a dos puestos de alguien da más ganas que cualquier explicación.',
      },
    ],
  },
  {
    n: 11,
    titulo: 'Los gremios del juego',
    intro:
      'Rellenan la Comarca mientras haya poca gente. Están en la lista de arriba, sin número: no quitan puesto ni copa a nadie.',
    decisiones: [
      {
        id: 'cuantos',
        pregunta: '¿Cuántos?',
        rec: 'doce',
        opciones: [
          {
            id: 'doce',
            t: 'Los que falten para doce filas',
            d: 'Con tres gremios de verdad, nueve del juego. Con doce, ninguno: se van solos.',
          },
          {
            id: 'seis',
            t: 'Siempre seis',
            d: 'Vecinos fijos, haya la gente que haya. Son parte del paisaje.',
          },
          {
            id: 'veinte',
            t: 'Hasta veinte',
            d: 'La lista parece llena desde el primer día. Y se nota más el relleno.',
          },
        ],
        porque: 'Doce llenan la pantalla del móvil y no hace falta acordarse de quitarlos.',
      },
      {
        id: 'quienes',
        pregunta: '¿Qué nombres y qué cifras?',
        rec: 'pueblos',
        opciones: [
          {
            id: 'pueblos',
            t: 'Gremios de los pueblos del juego, en escalera',
            d: '«Los Faroleros de Hondovado», «El Concejo de Carbonera»… Cada uno llega a una altura distinta y suma un poco cada día. Iguales para todos, sin servidor.',
          },
          {
            id: 'piezas',
            t: 'Nombres por piezas, como los demás',
            d: 'No desentonan, pero se confunden con gremios de verdad.',
          },
          {
            id: 'pique',
            t: 'Con cifras pegadas a las tuyas',
            d: 'Siempre hay uno un poco por delante. Pica, y se nota el truco.',
          },
        ],
        porque:
          'Con la escalera, quien empieza adelanta a alguien el primer día, y arriba queda uno que cuesta. El más alto, por debajo de lo que hace un buen mes de verdad.',
      },
      {
        id: 'marca',
        pregunta: '¿Cómo se distinguen?',
        rec: 'sinnumero',
        opciones: [
          {
            id: 'sinnumero',
            t: 'Sin número, escudo gris y «Del juego»',
            d: 'Mezclados por sus cifras, pero se ve quién es quién. Al tocarlos, dos líneas de su historia.',
          },
          {
            id: 'aparte',
            t: 'En una lista aparte, debajo',
            d: 'Clarísimo. A cambio, la de verdad queda corta al principio, que es lo que se quería evitar.',
          },
        ],
        porque: 'Honesto sin estropear la lista: nadie cree que ha ganado a una persona.',
      },
    ],
  },
  {
    n: 12,
    titulo: 'El menú principal',
    intro: 'El Palomar es la cara dentro de la taberna; el menú sigue siendo el atajo.',
    boceto: 'menu',
    decisiones: [
      {
        id: 'menu',
        pregunta: '¿Qué queda en el menú?',
        rec: 'siempre',
        opciones: [
          {
            id: 'siempre',
            t: '«Amigos y tablón», siempre',
            d: 'Sustituye a «Pruebas multijugador». Abre la misma ventana, tengas o no el Palomar.',
          },
          {
            id: 'arreglado',
            t: 'Solo con el Palomar arreglado',
            d: 'Todo pasa por la sala. Quien solo quiera un duelo rápido tiene que empezar partida.',
          },
        ],
        porque: 'Un amigo que recibe un código tiene que poder entrar en dos toques.',
      },
      {
        id: 'antiguos',
        pregunta: '¿Y quien ya tiene amigos guardados y aún no tiene el Palomar?',
        rec: 'esperan',
        opciones: [
          {
            id: 'esperan',
            t: 'Sus palomas esperan en la ruina',
            d: 'No pierde a nadie y sigue viéndolos y retándolos desde el menú. Las palomas, posadas en el alero roto, piden obra. Le cuesta lo mismo que a todos.',
          },
          {
            id: 'gratis',
            t: 'Se lo encuentra arreglado',
            d: 'Un regalo por haberlo probado. Se pierde el momento de levantarlo.',
          },
        ],
        porque: 'Es la mejor invitación a arreglarlo, y nadie pierde nada mientras tanto.',
      },
    ],
  },
  {
    n: 13,
    titulo: 'Mejoras que propongo',
    intro:
      'Repasando el plan veo un hueco: casi todo pide que dos personas estén a la vez, y eso pasa pocas veces. Estas cinco hacen que el Palomar sirva también cuando no hay nadie. Son para debatir.',
    boceto: 'mejoras',
    decisiones: [
      {
        id: 'guardarse',
        pregunta: 'Guardarse como amigos sin tener que jugar antes un duelo',
        rec: 'si',
        opciones: [
          {
            id: 'si',
            t: 'Sí, con el Palomar',
            d: 'Un código o un enlace de invitación: lo abre, dice que sí y ya tiene su nido. El duelo, después y si apetece.',
          },
          { id: 'no', t: 'Dejarlo como está', d: 'Primero se juega y luego se guarda.' },
        ],
        porque:
          'Hoy, para tener un amigo hay que coincidir y pelear. Es el escalón más alto de todos y el primero.',
      },
      {
        id: 'brindis',
        pregunta: '«¡Salud!»: brindar por una noticia de la gaceta con un toque',
        rec: 'si',
        opciones: [
          {
            id: 'si',
            t: 'Sí, con la gaceta',
            d: 'A tu amigo le llega: «Nerea ha brindado por lo de la bestia». Sin escribir nada, así que no hay nada que moderar.',
          },
          { id: 'luego', t: 'Más adelante', d: 'Primero, la gaceta sola.' },
          { id: 'no', t: 'No', d: 'La gaceta solo se lee.' },
        ],
        porque: 'Leer la gaceta pasa de mirar a contestar. Es un dato pequeñísimo por el puente.',
      },
      {
        id: 'entretodos',
        pregunta: 'Una meta del mes entre todos tus amigos',
        rec: 'si',
        opciones: [
          {
            id: 'si',
            t: 'Sí, en el tablón de amigos',
            d: '«Entre todos, 20 jefes este mes: lleváis 14.» Se suma con las cifras que ya llegan. Al lograrlo, un banderín para el Palomar.',
          },
          {
            id: 'luego',
            t: 'Más adelante',
            d: 'Cuando llegue el jefe de la comarca, que es lo mismo a lo grande.',
          },
          { id: 'no', t: 'No', d: 'El tablón, solo para competir.' },
        ],
        porque:
          'El tablón enfrenta y esto junta. No hace falta nada nuevo en el puente, y el que juega poco también suma.',
      },
      {
        id: 'dejareto',
        pregunta: 'Retar a quien no está: tu paloma se queda en su nido hasta que vuelva',
        rec: 'luego',
        opciones: [
          {
            id: 'luego',
            t: 'Sí, después del combate',
            d: 'Pelea contra tu grupo, llevado por el juego con tus tácticas, y te llega el resultado. Pide el «fantasma» que ya está en el plan del combate.',
          },
          {
            id: 'ya',
            t: 'Sí, cuanto antes',
            d: 'Aunque el grupo que deja uno pelee peor que en directo.',
          },
          { id: 'no', t: 'No, solo en directo', d: 'Un duelo es entre dos que están.' },
        ],
        porque:
          'Sería lo que más se usara: así «Retar» nunca está apagado. Pero el grupo tiene que saber pelear solo.',
      },
      {
        id: 'primero',
        pregunta: 'De lo de más adelante, ¿qué iría primero?',
        rec: 'ronda',
        opciones: [
          {
            id: 'ronda',
            t: 'La ronda: un regalo al día',
            d: 'Invitas a la taberna de un amigo; allí se nota esa noche y llega una paloma con el recado. No hay que coincidir.',
          },
          { id: 'visita', t: 'Visitar su taberna', d: 'Lo más vistoso, y bastante más trabajo.' },
          { id: 'asalto', t: 'Asaltar su taberna', d: 'Lo que decía el plan. Espera al combate.' },
        ],
        porque: 'Es lo más barato de hacer, da un motivo para entrar cada día y estrena la polea.',
      },
    ],
  },
];

/** Tabernas difíciles y cómo queda la torre (las imágenes, de `casos.mjs`). */
export const CASOS: { id: string; t: string; d: string; delante?: string; antes?: boolean }[] = [
  {
    id: 'tuya',
    t: 'La tuya',
    d: 'Pasa por encima de tus dos bloques.',
    delante: 'Sale del hueco del medio, con los bloques de los lados subiéndole por la piedra.',
  },
  {
    id: 'escalon',
    t: 'De un tester: en escalera',
    d: 'El bloque del medio es el más alto y ella sale por encima. Con las dos reglas queda igual.',
  },
  {
    id: 'siete',
    t: 'De un tester: al tope',
    d: 'Las siete plantas llenas y el vigía encima. Cabe, pero es la más alta que puede haber: hay que dejar alejar más la vista.',
  },
  {
    id: 'pozo',
    t: 'Inventada: el pozo',
    d: 'Dos bloques de seis plantas y un hueco en medio, con la torre a nivel 1. El fuste la saca de ahí.',
    delante: 'Hundida entre los dos bloques: se ve a medias y no destaca nada.',
  },
  {
    id: 'aguja',
    t: 'Inventada: la aguja',
    d: 'Una columna de siete plantas al lado de casas bajas. La torre la mira de tú a tú.',
    delante: 'A la sombra de la aguja: parece un anexo.',
  },
  {
    id: 'medias',
    t: 'Inventada: media sala delante',
    d: 'Un bloque alto le pilla solo la mitad del ancho. Tapa piedra del fuste, nunca una planta.',
  },
  {
    id: 'cambia',
    t: 'Si luego construyes',
    d: 'Dos plantas más: la torre ha subido sola con ellas. Tú no tocas nada.',
    antes: true,
  },
];

/** Qué trae cada nivel (el 0 es la ruina). */
export const NIVELES: { t: string; precio: string; cosas: string[] }[] = [
  {
    t: 'En ruinas',
    precio: 'Del tío Fausto',
    cosas: ['Asoma rota por detrás.', 'Solo queda Migas.'],
  },
  {
    t: '1 · Los nidos',
    precio: '60 de oro',
    cosas: [
      'Amigos: verlos, retarlos y añadirlos.',
      'Tablón de amigos y de la Comarca.',
      'La gaceta del día.',
    ],
  },
  {
    t: '2 · La posta',
    precio: '400 de oro',
    cosas: [
      'La gaceta se guarda: los 30 últimos números.',
      'Eliges qué hazaña tuya sale en la de tus amigos.',
      'El podio de los meses pasados.',
      'Eliges tu paloma: plumaje y lazo.',
    ],
  },
  {
    t: '3 · La mesa',
    precio: '900 de oro',
    cosas: [
      'Tu cara a cara con cada amigo: ganados y perdidos.',
      'La revancha, con un toque.',
      'Tu grupo de duelo, guardado y listo.',
      'Oro, alfombras y gallardetes con tus colores.',
    ],
  },
];

/** La Comarca de muestra: puesto (0, del juego), nombre, escudo y fama del mes. */
export const COMARCA: [number, string, number, number][] = [
  [1, 'El Dragón Insomne del Norte', 0, 412],
  [0, 'La Hermandad de Sierra Parda', -1, 355],
  [2, 'La Bota Rampante', 2, 301],
  [0, 'Los Faroleros de Hondovado', -1, 248],
  [3, 'La Zorra Veloz del Molino', 3, 190],
  [-1, 'El Oso Tenaz del Norte', 1, 164],
  [0, 'El Concejo de Carbonera', -1, 121],
  [0, 'Las Barqueras del Vado', -1, 74],
  [4, 'El Ganso Audaz', 4, 52],
  [0, 'Los Pastores de Hondogrís', -1, 20],
];

/** Los hechos de la gaceta: clave, lo que viaja, y una línea de muestra. */
export const HECHOS: [string, string, string][] = [
  [
    'jefe',
    'cuál',
    'En casa de **Nerea** han tumbado a la bestia de Hondogrís. La bestia no ha querido hacer declaraciones.',
  ],
  [
    'asalto',
    'qué banda',
    'Las Ratas del Vado entraron en la taberna de **Tomás** por la puerta. Salieron por la ventana.',
  ],
  [
    'rango',
    'cuál',
    'El gremio de **Lucía** ya es de plata. En la barra dicen que el brillo es de frotar.',
  ],
  [
    'caido',
    'la clase',
    'En casa de **Iván** se brinda por un mago que no volvió. Paga la casa, por una vez.',
  ],
  [
    'legendario',
    'qué tipo de pieza',
    'De la forja de **Aitana** ha salido un arma legendaria. Juran que fue a propósito.',
  ],
  [
    'expedicion',
    'cuántos días',
    'Los de **Tomás** han vuelto tras 12 días fuera. Nadie les había regado las plantas.',
  ],
  [
    'historia',
    'cuál',
    '**Lucía** ha cerrado la historia del Rey Ahogado. El rey sigue mojado, pero en paz.',
  ],
  [
    'duelos',
    'cuántos seguidos',
    '**Nerea** lleva 4 duelos seguidos sin perder. Sus rivales piden que se revise el suelo.',
  ],
  [
    'copa',
    'puesto y mes',
    '**Iván** se lleva la copa de plata de noviembre. Ya ha pedido clavo y martillo.',
  ],
];
