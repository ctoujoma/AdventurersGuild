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
  /** Sale de sus notas: aún por contestar. */
  nueva?: boolean;
}
export interface Punto {
  n: number;
  titulo: string;
  intro: string;
  /** Qué boceto lleva (lo monta `pagina.ts`). */
  boceto?: string;
  /** Lo que el usuario ya ha decidido en el chat. */
  decidido?: string[];
  /** Lo que contesto a su nota. */
  respuesta?: string[];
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
    que: 'Arriba del todo. Un nido por amigo, con su escudo: 8, y se amplían solos hasta 40. Encendido si está jugando.',
    cosas: [
      ['Quién está', 'De un vistazo, sin abrir nada.', 'ya'],
      ['Invitar y entrar con código', 'Las cinco letras de siempre.', 'ya'],
      ['Retar a un duelo', 'A un amigo que esté, o con un código.', 'ya'],
      ['Practicar solo', 'Contra el muñeco de paja.', 'ya'],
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
    que: 'El mapa en relieve, las armas romas y el gong. Para lo grande: aquí se queda, y se juega en el mapa o en la Arena.',
    cosas: [
      ['Cara a cara y revancha', 'Tus duelos con cada amigo, y tu grupo guardado.', 'con'],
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
    respuesta: [
      'Es solo la polea. El resto de la torre está desde que la reparas.',
      '«Cuando llega» es el día en que el juego se actualice con las visitas o los regalos. Ese día, quien tenga la posta se la encuentra colgada y ya la puede usar. **Nadie tiene que regalarte nada antes.**',
    ],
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
            d: 'Solo la polea y su pestaña «Envíos»: salen el día que el juego tenga visitas o regalos. (En los dibujos ya está, para que la veas.)',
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
    respuesta: [
      'Hecho: **una planta más baja**. Ahora empieza justo encima del tejado de su escalera.',
      'Sí, se mueve desde **Obras**, con «Mover» y gratis: salta de una escalera a otra.',
      'Y ya es **redonda de verdad, en 3D**: desde abajo se ve la panza de los pisos y del alero; desde arriba, los suelos.',
    ],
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
            d: 'Empieza justo encima del tejado que tiene delante. Si construyes más, el fuste de piedra se estira solo y gratis.',
          },
          {
            id: 'delante',
            t: 'Apoyada en el tejado que tiene delante',
            d: 'Más recogida. Pero entre dos bloques altos se queda en un pozo, y al construir habría que recolocarla.',
          },
        ],
        porque:
          'Ninguna sala la puede tapar, se construya lo que se construya, y no hay que recolocarla nunca.',
      },
      {
        id: 'asoma',
        pregunta: '¿Y a lo ancho?',
        rec: 'mover',
        opciones: [
          {
            id: 'mover',
            t: 'Sale sola, y la puedes correr',
            d: 'En la escalera más alta que no tenga al vigía al lado. Con «Mover», en Obras, pasa a otra escalera, gratis. No es obligatorio nunca.',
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
    respuesta: [
      'Hecho: la sala rota, **sin el piso de abajo**. Es la de aquí debajo, en tu taberna.',
      'Con «hacen falta dos torres», a quien le llega un código sin tener la suya se le dice quién le invita y cuánto le falta. La invitación le espera.',
    ],
    intro: 'Lo que ya has decidido:',
    decidido: [
      'Está en ruinas desde el día 1, y más baja que la torre reparada.',
      'Se puede reparar al tener cuatro héroes de nivel 15. Al tocarla dice cuántos llevas.',
      'Repararla cuesta 2500 de oro. Cada mejora, 1000.',
      'Lo online empieza al repararla.',
    ],
    boceto: 'calendario',
    decisiones: [
      {
        id: 'ruina',
        pregunta: '¿Qué ruina te gusta más?',
        rec: 'sala',
        opciones: [
          {
            id: 'sala',
            t: 'A · La sala rota, un piso más baja',
            d: 'La que te gustaba, sin el piso que sobraba: la sala de los nidos a oscuras y medio tejado en los cabios.',
          },
          {
            id: 'muro',
            t: 'B · El muro caído, un piso más alto',
            d: 'Sin tejado ni sala: piedra con hiedra y un trozo de la pared de los nidos. Más discreta.',
          },
        ],
        porque:
          'La A se reconoce al repararla: es la misma sala, con luz y con tejado. La B parece otra cosa hasta que se construye.',
      },
      {
        id: 'cuenta',
        pregunta: '¿Y si luego pierdes a uno de los cuatro?',
        rec: 'queda',
        opciones: [
          {
            id: 'queda',
            t: 'Una vez llegas, queda abierta para siempre',
            d: 'Da igual que después se vaya o caiga alguno.',
          },
          {
            id: 'ahora',
            t: 'Hay que tenerlos en el momento de pagar',
            d: 'Más estricto. Una mala expedición la vuelve a cerrar.',
          },
        ],
        porque: 'Lo que se ha ganado no se quita, y menos por mala suerte.',
      },
      {
        id: 'invitado',
        pregunta: '¿Y si un amigo te manda un código y tú aún no tienes la torre?',
        rec: 'invitado',
        opciones: [
          {
            id: 'invitado',
            t: 'Puedes jugar ese duelo, de invitado',
            d: 'Solo con el código que te mandan. No se guarda el amigo ni sales en ningún tablón: para eso, la torre. Se avisa de la privacidad antes de entrar.',
          },
          {
            id: 'no',
            t: 'No: hacen falta dos torres',
            d: 'Más impacto al repararla. Pero quien la repare primero no tendrá con quién jugar hasta que sus amigos lleguen, y son muchos días.',
          },
        ],
        porque:
          'Repararla sigue siendo lo que te abre lo online, y a quien ya la tiene le sirve desde el primer día.',
      },
    ],
  },
  {
    n: 4,
    titulo: 'Qué da cada nivel',
    intro:
      'Con tu idea, cada planta trae lo suyo: los nidos, amigos y duelos; la posta, las noticias; la mesa, lo avanzado.',
    decidido: [
      'Retar a duelo, desde el nivel 1.',
      'Las funciones avanzadas, con el nivel 3.',
      'Cada nivel sube la torre una altura.',
    ],
    boceto: 'niveles',
    decisiones: [
      {
        id: 'reparto',
        pregunta: '¿Qué trae el nivel 2?',
        rec: 'noticias',
        opciones: [
          {
            id: 'noticias',
            t: 'El tablón, la Comarca y la gaceta',
            d: 'Es justo lo que hay en esa planta. La pregunta de mostrarse al mundo se hace ahí, no antes.',
          },
          {
            id: 'gaceta',
            t: 'Solo la gaceta; el tablón, desde el nivel 1',
            d: 'Al repararla hay más que hacer. El nivel 2 se queda con menos.',
          },
        ],
        porque: 'Se entiende sin explicarlo: planta nueva, cosas nuevas.',
      },
      {
        id: 'nivel3',
        pregunta: 'Lo avanzado aún no existe. ¿Qué pasa con el nivel 3 mientras tanto?',
        rec: 'comodidades',
        opciones: [
          {
            id: 'comodidades',
            t: 'Se puede comprar, y trae ya algo',
            d: 'Tu cara a cara con cada amigo, la revancha de un toque, tu grupo de duelo guardado y la torre entera. Lo avanzado se suma solo cuando llegue.',
          },
          {
            id: 'espera',
            t: 'No se puede comprar hasta que haya algo avanzado',
            d: 'Nadie paga por una planta con poco dentro. La torre se queda en dos alturas una temporada.',
          },
        ],
        porque: 'La torre se puede terminar desde el principio, y nadie paga por una promesa.',
      },
    ],
  },
  {
    n: 5,
    titulo: 'Quién sube y por dónde',
    respuesta: [
      'La captura no me llegó (esta página solo guarda texto), pero lo he mirado en tu partida y tenías razón: con la torre en cualquier sitio, la escalera no cuadraba.',
      'Con tu idea se arregla: **la torre va siempre detrás de una escalera**. La escalera sube un tramo más y entra en ella. Aquí está en las dos tuyas.',
      'Corte **redondo**, y la torre rehecha: ahora es **una sola pieza**, con la misma forma para muros, pisos y tejado. Lo que rodeaste era la pared saliéndose por detrás del alero. Dale la vuelta abajo.',
      'Lo raro de la perspectiva: no es isométrica. Es de verdad, pero con la cámara **muy cerca**, como un gran angular, y a algo tan alto lo deforma mucho. La torre sigue el punto de fuga del edificio y le he quitado fondo para que se deforme menos.',
      'En las paredes de los lados ya **no hay nidos**: hay sacos de grano, cestas y espigas. Todos los nidos de la pared del fondo se pueden llenar.',
      'Y sube **media sala más**, para no chocar con el tejado de la escalera. Se entra por dentro del fuste y se sale por **una trampilla en el suelo de la planta de abajo**.',
    ],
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
        id: 'corte',
        pregunta: 'Por dentro, ¿cómo se corta la torre?',
        rec: 'recto',
        opciones: [
          {
            id: 'recto',
            t: 'En recto, por la mitad',
            d: 'Como si partieras el círculo. Los suelos acaban en línea recta, igual que en las demás salas, y las paredes de dentro siguen curvas.',
          },
          {
            id: 'redondo',
            t: 'Con el borde redondo',
            d: 'Se nota más que es una torre. A cambio, desde abajo la panza de cada piso tapa parte de la estancia de debajo.',
          },
        ],
        porque:
          'Encaja con el resto del edificio desde cualquier ángulo y se ve mejor lo de dentro. De lejos, cerrada, la torre es redonda en los dos casos.',
      },
      {
        id: 'acceso',
        pregunta: '¿La torre, siempre detrás de una escalera?',
        rec: 'siempre',
        opciones: [
          {
            id: 'siempre',
            t: 'Sí, siempre',
            d: 'Lo que propusiste. La escalera entra en la torre y se entiende sola. Si solo hay una escalera, no se puede mover a otro sitio.',
          },
          {
            id: 'libre',
            t: 'No: que se pueda poner donde sea',
            d: 'Más libertad. Fuera de una escalera, la gente no sube: solo palomas.',
          },
        ],
        porque:
          'Sale bien en tu partida, en las de los dos testers y en las inventadas, y no hay que construir nada.',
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
    respuesta: [
      'Hecho: **8 nidos, luego 16 y luego 40**. Se amplían solos y gratis al llenarse, y con 8 y 16 las palomas son bastante más grandes.',
      'El escudo es **el de su taberna**, el que cada uno ya hizo: color y símbolo. No hay que pintar otro.',
      'La paloma se pinta **por zonas**: pruébalo abajo. Píxel a píxel queda apuntado para más adelante.',
      'Si no tienes a Carbón, la opción de contratarlo sale en la gaceta (punto 8).',
    ],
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
        id: 'pintar',
        pregunta: '¿Pintamos así la paloma?',
        rec: 'zonas',
        opciones: [
          {
            id: 'zonas',
            t: 'Por zonas',
            d: 'Cuerpo, cuello, alas y lazo, con colores del juego. Gratis, y se cambia cuando quieras. Tus amigos la ven así en su Palomar.',
          },
          {
            id: 'hechas',
            t: 'Elegir entre unas cuantas hechas',
            d: 'Cinco plumajes y un lazo. Más corto, y se repetirán.',
          },
          {
            id: 'libre',
            t: 'Píxel a píxel',
            d: 'Libertad total. Pero la gente dibuja lo que no debe, y habría que vigilarlo.',
          },
        ],
        porque:
          'Salen cientos de palomas distintas, no hay nada que vigilar y pesa cuatro letras en el puente.',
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
      'Tocar la torre abre esto (aquí, con el nivel 3). Arriba se ve la estancia de verdad; debajo, lo que se hace en ella. Pruébala: las pestañas, un amigo, «Retar».',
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
          'Cada planta nueva trae su pestaña. Vale igual en móvil y escritorio y no esconde a los amigos.',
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
    respuesta: [
      'Sí: Carbón sigue en su cartel de la puerta y, a ratos, **vuela alrededor de la torre** con las demás. Míralo arriba, de lejos.',
      'Las que vuelan no son de adorno: son **las de tus amigos que están jugando**, más Migas. Sin conexión no vuela ninguna y se cierran los postigos.',
      'La gaceta llega **cada 24 horas de reloj, como mucho**. Sin noticias, no viene.',
    ],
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
            d: 'Se regala al repararla. A quien ya lo compró, sus 80 de vuelta.',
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
    respuesta: [
      'Hecho: la segunda pregunta explica los dos nombres, el que ven tus amigos y el que ve el mundo.',
    ],
    intro:
      'Repararla enciende lo online. Son dos preguntas, cada una en su momento: lo de los amigos, al repararla; mostrarse al mundo, al estrenar el tablón. Decir que no a la segunda no quita nada de la primera.',
    boceto: 'encender',
    decisiones: [
      {
        id: 'privacidad',
        pregunta: '¿Cuándo se hace la primera pregunta?',
        rec: 'antes',
        opciones: [
          {
            id: 'antes',
            t: 'Al tocar «Reparar», antes de pagar',
            d: 'Si dices que no a la primera, no se gasta nada y se queda en ruinas. Se puede volver cuando quieras.',
          },
          {
            id: 'despues',
            t: 'Al abrirlo por primera vez',
            d: 'Se repara sin preguntas. Quien diga que no, ya ha pagado 2500 por una torre apagada.',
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
    titulo: 'Mostrarse al mundo',
    respuesta: [
      'Cambiado en todas partes: ahora es **«Mostrarme al mundo»** y «Dejar de mostrarme».',
    ],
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
            d: 'Te ves entre los demás, y el botón «Mostrarme al mundo» está en la propia fila.',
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
    titulo: 'Los gremios BOT',
    respuesta: ['Cambiado: ahora pone **«BOT»**.'],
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
            t: 'Sin número, escudo gris y «BOT»',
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
    respuesta: [
      '**«Duelo rápido»** va con el primer amigo que acepte. Contra desconocidos que también busquen, apuntado para más adelante.',
    ],
    intro: 'La torre es la cara dentro de la taberna; el menú, el atajo.',
    decidido: [
      '«Amigos y tablón» y «Duelo rápido» salen en el menú cuando ya tienes la torre reparada.',
    ],
    boceto: 'menu',
    decisiones: [
      {
        id: 'rapido',
        pregunta: '«Duelo rápido»: ¿contra quién?',
        rec: 'amigos',
        opciones: [
          {
            id: 'amigos',
            t: 'El primer amigo que acepte',
            d: 'Avisa a la vez a todos los que están jugando, y te toca con el primero que diga que sí. Si no hay nadie, practicas con el muñeco.',
          },
          {
            id: 'mundo',
            t: 'Cualquiera que también lo esté buscando',
            d: 'Rivales desconocidos. Con poca gente se espera mucho, y hay que emparejar por nivel: mejor cuando haya bastantes jugadores.',
          },
        ],
        porque: 'Funciona con dos amigos conectados. Lo de los desconocidos se puede añadir luego.',
      },
      {
        id: 'antiguos',
        pregunta: '¿Y quien ya guardó amigos en las pruebas y aún no tiene la torre?',
        rec: 'esperan',
        opciones: [
          {
            id: 'esperan',
            t: 'Sus palomas esperan en la ruina',
            d: 'No pierde a nadie: su lista se guarda y vuelve al repararla. Mientras, cada amigo es una paloma posada en lo alto. «Pruebas multijugador» se quita al salir la torre.',
          },
          {
            id: 'gratis',
            t: 'Se la encuentra reparada',
            d: 'Un regalo por haberlo probado. Se pierde el momento de levantarla.',
          },
        ],
        porque:
          'Es la mejor invitación a repararla. Y las tres partidas que me has pasado ya cumplen: tienen de sobra cuatro héroes de nivel 15.',
      },
    ],
  },
  {
    n: 13,
    titulo: 'Mejoras que propongo',
    respuesta: [
      'Van las dos formas de retar a quien no está: **pelear ya contra su grupo**, que lleva el juego, o **dejarle un reto en directo**, que ve al conectarse y se juega cuando estéis los dos.',
      'La meta entre todos queda para más adelante, y lo primero después del Palomar será **visitar su taberna**: eso estrena la polea.',
    ],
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
export const CASOS: { id: string; t: string; d: string; antes?: boolean }[] = [
  { id: 'tuya', t: 'La tuya', d: 'Detrás de tu escalera de la derecha, la más alta.' },
  {
    id: 'escalon',
    t: 'De un tester: en escalera',
    d: 'En la escalera del bloque del medio, el más alto.',
  },
  {
    id: 'siete',
    t: 'De un tester: al tope',
    d: 'Las siete plantas llenas. Es la más alta que puede haber: hay que dejar alejar más la vista.',
  },
  {
    id: 'pozo',
    t: 'Inventada: el pozo',
    d: 'Dos bloques de seis plantas y un hueco en medio, con la torre a nivel 1. Nunca cae en el hueco.',
  },
  {
    id: 'aguja',
    t: 'Inventada: la aguja',
    d: 'Una columna de siete plantas al lado de casas bajas.',
  },
  {
    id: 'medias',
    t: 'Inventada: media sala delante',
    d: 'Un bloque alto le pilla solo la mitad del ancho. Tapa piedra, nunca una planta.',
  },
  {
    id: 'vigia',
    t: 'Inventada: con el vigía',
    d: 'El vigía está junto a una escalera: la torre se va sola a la otra.',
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
    precio: 'Desde el día 1',
    cosas: [
      'La sala de los nidos, rota y a oscuras. Solo queda Migas.',
      'Al tocarla: «Cuatro héroes de nivel 15: llevas 2».',
    ],
  },
  {
    t: '1 · Los nidos',
    precio: 'Repararla: 2500 de oro',
    cosas: [
      'Enciende lo online.',
      'Amigos: verlos, añadirlos y quitarlos.',
      'Retar a duelo, y practicar solo.',
    ],
  },
  {
    t: '2 · La posta',
    precio: '1000 de oro',
    cosas: [
      'El tablón de amigos y el de la Comarca, con sus podios.',
      'La gaceta, y los últimos 30 números.',
      'Pintas tu paloma: cuerpo, cuello, alas y lazo.',
      'Más adelante, por la polea: regalos, visitas y caravanas.',
    ],
  },
  {
    t: '3 · La mesa',
    precio: '1000 de oro',
    cosas: [
      'Cara a cara con cada amigo, revancha y grupo de duelo guardado.',
      'Oro, alfombras y gallardetes con tus colores.',
      'Más adelante: expedición conjunta, héroe prestado, asaltos y torneos.',
    ],
  },
];

/** La Comarca de muestra: puesto (0, un BOT), nombre, escudo y fama del mes. */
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
