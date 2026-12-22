// Datos de la maqueta. Lo de hoy sale del árbol del juego; la rama grande es de prueba.
Object.assign(ICONS, {
  aguanta: ['..####..', '.#....#.', '#..##..#', '#.####.#', '#.####.#', '#..##..#', '.#....#.', '..####..'],
  espada: ['.......##', '......###', '.....###.', '#...###..', '##.###...', '.####....', '..##.....', '.####....', '##..#....'],
  escudo_arma: ['#########', '#ww###ww#', '#w##w##w#', '###www###', '.###w###.', '..#####..', '...###...', '....#....'],
  maza: ['....###..', '...#w###.', '...#####.', '...#####.', '....###..', '...#.....', '..#......', '.#.......', '#........'],
  varita: ['......#..', '.....#w#.', '....#www#', '.....#w#.', '....#.#..', '...#.....', '..#......', '.#.......', '#........'],
  baston: ['..###..', '.#...#.', '.#.w.#.', '.#...#.', '..###..', '...#...', '...#...', '...#...', '...#...', '...#...'],
  candado: ['..###..', '.#...#.', '.#...#.', '#######', '###.###', '###.###', '#######'],
  matraz: ['.#####.', '..#.#..', '..#.#..', '.#...#.', '#.###.#', '#######', '.#####.'],
  rollo: ['######..', '#....##.', '#.##..#.', '#.....#.', '#.###.#.', '##....#.', '.######.'],
  hecho: ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'],
  mas: ['..#..', '..#..', '#####', '..#..', '..#..'],
  duda: ['.####.', '##..##', '....##', '...##.', '..##..', '......', '..##..'],
  equis: ['##...##', '.##.##.', '..###..', '..###..', '.##.##.', '##...##'],
  rama_ic: ['#.....#', '##...##', '.##.##.', '..###..', '...#...', '...#...', '...#...'],
});

const COLOR = {
  rojo: ['#e43b44', 'Rojo', 'a uno, cuerpo a cuerpo'],
  naranja: ['#f77622', 'Naranja', 'a uno, a distancia'],
  azul: ['#0099db', 'Azul', 'a varios'],
  verde: ['#63c74d', 'Verde', 'daño que dura'],
  morado: ['#9b5fc0', 'Morado', 'inmoviliza'],
  amarillo: ['#fee761', 'Amarillo', 'hacia los suyos'],
  gris: ['#8b9bb4', 'Gris', 'neutro'],
};
const TIPO = { E: 'Especial', R: 'Reacción', M: 'Mejora', A: 'Maestría de arma', P: 'Pasiva', S: 'Secreto', X: 'Próximamente' };
const QUIEN = { el: 'Solo por él', grupo: 'Por el grupo', contra: 'Contra el que prepara' };

// Atajos: E(nivel, id, nombre, color, icono, recarga, aviso, texto) y así con los demás.
const E = (lv, id, n, c, i, cd, av, tx) => ({ k: 'E', lv, id, n, c, i, cd, av, tx });
const R = (lv, id, n, c, i, cd, q, tx) => ({ k: 'R', lv, id, n, c, i, cd, q, tx });
const M = (lv, de, n, i) => ({ k: 'M', lv, id: `m_${de}`, de, n: `${n}\u00a0+`, c: 'gris', i, largo: `Mejora de ${n}`, tx: `${n} hace un 25 % más y recarga 1 s antes. Se tiene siempre: no ocupa ranura.` });
const A = (lv, id, n, i) => ({ k: 'A', lv, id, n, c: 'gris', i, largo: `Maestría: ${n.toLowerCase()}`, tx: 'Va en la ranura de maestría, y solo se lleva una. Lo que da cada una está por decidir.' });
const P = (id, n, i, tx) => ({ k: 'P', lv: 1, id, n, c: 'gris', i, tx });
const S = (lv, id) => ({ k: 'S', lv, id, n: '?', c: 'gris', i: 'duda', perg: 1, tx: 'Nadie en el gremio sabe qué es. Un pergamino lo descubre: búscalo en expediciones, historias y encargos.' });
const X = (lv, id) => ({ k: 'X', lv, id, n: 'Próximamente', c: 'gris', i: 'mas', tx: 'Aquí irá una habilidad que aún no existe.' });

const golpe = E(1, 'golpe', 'Golpe brutal', 'rojo', 'golpe', 14, 'lento', 'Más del triple de daño a uno.');
const interp = R(1, 'interp', 'Interponerse', 'rojo', 'interponerse', 8, 'grupo', 'Se pone delante del golpe y devuelve la mitad al que pegó.');
const G0 = [golpe, P('aguanta', 'Aguanta', 'aguanta', 'Se quita una parte de cada golpe que recibe.'), interp];

const ARBOL = {
  guerrero: {
    raiz: G0,
    ramas: {
      muralla: { n: 'Muralla', tx: 'Aguanta y cubre al grupo', nodos: [
        E(5, 'provocar', 'Provocar', 'amarillo', 'provocar', 12, 'rápido', 'Atrae los golpes hacia sí unos segundos y aguanta más.'),
        R(5, 'muro', 'Muro de escudos', 'azul', 'escudo', 10, 'grupo', 'Planta el escudo delante del grupo, y los golpes de ese enemigo van a él un rato.'),
        E(8, 'embestida', 'Embestida', 'rojo', 'interponerse', 12, 'rápido', 'Golpe y medio a su blanco, que queda aturdido 1 s (1,5 s si lleva escudo).'),
        M(10, 'interp', 'Interponerse', 'interponerse'),
        R(12, 'desviar', 'Desviar', 'naranja', 'interponerse', 9, 'grupo', 'Para el proyectil con el escudo, y también el siguiente tiro de ese enemigo.'),
        R(12, 'aguantar', 'Aguantar', 'verde', 'purificar', 12, 'el', 'Se lo sacude y pega más un rato. Sin aviso, quita lo verde.'),
        X(15, 'x1'),
      ] },
      rompedor: { n: 'Rompedor', tx: 'Abre las filas y hace sangrar', nodos: [
        E(5, 'tajo', 'Tajo amplio', 'azul', 'zarpazo', 14, 'medio', 'Algo menos que su golpe a todos los de la primera línea.'),
        R(5, 'romper', 'Romper ataduras', 'morado', 'certero', 10, 'el', 'Se suelta a la fuerza y aturde al que lo agarraba.'),
        E(8, 'desgarro', 'Desgarro', 'verde', 'zarpazo', 12, 'medio', 'Daño normal, y sangra el doble de su golpe.'),
        M(10, 'golpe', 'Golpe brutal', 'golpe'),
        R(12, 'arremeter', 'Arremeter', 'amarillo', 'certero', 9, 'contra', 'Carga contra el que se prepara y lo deja aturdido.'),
        X(15, 'x2'),
      ] },
    },
  },
  maga: {
    raiz: [
      E(1, 'bola', 'Bola de fuego', 'azul', 'fuego', 14, 'lento', 'Quema a todos los enemigos a la vez y rompe la barrera.'),
      P('area', 'Área', 'furia', 'Su golpe salpica a los demás enemigos que tiene delante.'),
      R(1, 'escudo', 'Escudo arcano', 'azul', 'escudo', 10, 'grupo', 'Una cúpula sobre el grupo; lo que para recarga su especial.'),
    ],
    ramas: {
      elementos: { n: 'Elementos', tx: 'Hace daño de todas las formas', nodos: [
        E(5, 'rayo', 'Rayo', 'naranja', 'conjuro', 12, 'rápido', 'Casi el triple de daño contra uno.'),
        R(5, 'parpadeo', 'Parpadeo', 'naranja', 'esquivar', 8, 'el', 'Desaparece un paso, y el tiro da a otro enemigo.'),
        A(5, 'varita', 'Varita', 'varita'),
        E(8, 'nube', 'Nube tóxica', 'verde', 'veneno', 16, 'lento', 'Envenena a todos los enemigos, sin golpe.'),
        M(10, 'bola', 'Bola de fuego', 'fuego'),
        R(12, 'llamas', 'Muro de llamas', 'rojo', 'fuego', 9, 'grupo', 'Para la carga, y el que cargaba se quema.'),
        X(15, 'x1'),
      ] },
      arcano: { n: 'Arcano', tx: 'Frena, protege y deshace', nodos: [
        E(5, 'escarcha', 'Escarcha', 'morado', 'conjuro', 14, 'medio', 'Poco daño y lo congela 3 s, hasta que le dan un crítico o un especial.'),
        R(5, 'contra', 'Contrahechizo', 'morado', 'certero', 10, 'grupo', 'Deshace el hechizo o el agarre y se lo devuelve.'),
        A(5, 'baston', 'Bastón', 'baston'),
        E(8, 'barrera', 'Barrera', 'amarillo', 'barrera', 16, 'medio', 'Al más tocado de los suyos, una barrera que se come una cuarta parte de su vida en daño (6 s).'),
        A(8, 'varita2', 'Varita', 'varita'),
        M(10, 'escudo', 'Escudo arcano', 'escudo'),
        R(12, 'disipar', 'Disipar', 'amarillo', 'certero', 10, 'contra', 'Deshace la cura o la mejora, y le quita la barrera que tenía.'),
        X(15, 'x2'),
      ] },
    },
  },
  cleriga: {
    raiz: [
      E(1, 'curar', 'Curar', 'amarillo', 'curar', 12, 'medio', 'Cura al que esté peor del grupo.'),
      P('cura', 'Cura con más peso', 'cura', 'Todas sus curas curan un poco más.'),
      R(1, 'purificar', 'Purificar', 'verde', 'purificar', 12, 'grupo', 'Lo para, quita lo verde y cura lo que había hecho.'),
    ],
    ramas: {
      sanador: { n: 'Sanador', tx: 'Cura y cubre a los suyos', nodos: [
        E(5, 'bendicion', 'Bendición', 'amarillo', 'cura', 16, 'lento', 'Cura un poco a todos los suyos a la vez.'),
        R(5, 'egida', 'Égida', 'azul', 'escudo', 10, 'grupo', 'Una luz que cubre a todos y les cura un poco.'),
        E(8, 'luz', 'Luz sagrada', 'azul', 'conjuro', 14, 'medio', 'Medio golpe a todos, y fallan más durante 5 s.'),
        M(10, 'curar', 'Curar', 'curar'),
        R(12, 'fe', 'Escudo de fe', 'rojo', 'interponerse', 8, 'grupo', 'Un escudo de luz para el golpe y cura un poco al protegido.'),
        E(15, 'levantar', 'Levantar', 'amarillo', 'invocar', 20, 'lento', 'Levanta al primer compañero caído con un cuarto de su vida.'),
      ] },
      inquisidor: { n: 'Inquisidor', tx: 'Castiga y ata', nodos: [
        E(5, 'castigo', 'Castigo', 'rojo', 'golpe', 12, 'medio', 'El doble de daño y lo deja aturdido un momento.'),
        R(5, 'liberar', 'Liberar', 'morado', 'purificar', 12, 'grupo', 'Lo suelta y lo protege de lo morado un rato.'),
        E(8, 'lanza', 'Lanza de luz', 'naranja', 'certero', 12, 'medio', 'El doble de daño a uno; a los no muertos, además, los ciega.'),
        E(8, 'atadura', 'Atadura sagrada', 'morado', 'agarre', 18, 'lento', 'Sin daño: inmóvil 5 s, también los jefes.'),
        M(10, 'castigo', 'Castigo', 'golpe'),
        R(12, 'silencio', 'Silencio', 'amarillo', 'certero', 12, 'contra', 'Corta su plegaria, y no puede usar nada amarillo un rato.'),
        X(15, 'x2'),
      ] },
    },
  },
};

// La rama grande de prueba (6 especiales, 6 reacciones, 3 mejoras, 2 secretos, 3 maestrías).
// Los niveles 16, 17 y 18 son «escalones» sin nivel: solo piden investigación o pergamino.
const hip = 'Habilidad inventada para probar el tamaño del árbol.';
const de = (r, id) => ARBOL.guerrero.ramas[r].nodos.find((x) => x.id === id);
ARBOL.grande = {
  raiz: G0,
  ramas: {
    muralla: { n: 'Muralla', tx: 'Aguanta y cubre al grupo', nodos: [
      de('muralla', 'provocar'), de('muralla', 'muro'), A(5, 'a_espada', 'Espada', 'espada'),
      E(7, 'pisoton', 'Pisotón', 'azul', 'barrido', 14, 'medio', hip), R(7, 'zafarse', 'Zafarse', 'morado', 'agarre', 10, 'el', hip),
      de('muralla', 'embestida'), A(8, 'a_escudo', 'Escudo', 'escudo_arma'),
      E(10, 'cadena', 'Cadena al suelo', 'morado', 'agarre', 16, 'lento', hip), de('muralla', 'm_interp'), R(10, 'plantarse', 'Plantarse', 'rojo', 'interponerse', 8, 'el', hip),
      M(12, 'provocar', 'Provocar', 'provocar'), de('muralla', 'desviar'), de('muralla', 'aguantar'),
      E(15, 'lanzar', 'Lanzar el escudo', 'naranja', 'tiro', 12, 'rápido', hip), S(15, 's1'),
      A(16, 'a_maza', 'Maza', 'maza'), R(16, 'represalia', 'Represalia', 'amarillo', 'certero', 10, 'contra', hip),
      E(17, 'puas', 'Escudo de púas', 'verde', 'escudo_arma', 14, 'medio', hip), M(17, 'embestida', 'Embestida', 'interponerse'),
      S(18, 's2'),
    ] },
    rompedor: { n: 'Rompedor', tx: 'Abre las filas y hace sangrar', nodos: [
      de('rompedor', 'tajo'), de('rompedor', 'romper'), A(5, 'b_espada', 'Espada', 'espada'),
      E(7, 'derribo', 'Derribo', 'morado', 'carga', 12, 'medio', hip), R(7, 'choque', 'Chocar armas', 'rojo', 'golpe', 8, 'el', hip),
      de('rompedor', 'desgarro'), A(8, 'b_maza', 'Maza', 'maza'),
      E(10, 'hacha', 'Hacha arrojada', 'naranja', 'tiro', 10, 'rápido', hip), de('rompedor', 'm_golpe'), R(10, 'abrirse', 'Abrirse paso', 'azul', 'barrido', 10, 'grupo', hip),
      M(12, 'tajo', 'Tajo amplio', 'zarpazo'), de('rompedor', 'arremeter'), R(12, 'cauterizar', 'Cauterizar', 'verde', 'fuego', 12, 'el', hip),
      E(15, 'rugido', 'Rugido', 'amarillo', 'furia', 16, 'lento', hip), S(15, 's3'),
      A(16, 'b_escudo', 'Escudo', 'escudo_arma'), R(16, 'partir', 'Partir la flecha', 'naranja', 'esquivar', 9, 'el', hip),
      E(17, 'verdugo', 'Verdugo', 'rojo', 'punal', 14, 'lento', hip), M(17, 'desgarro', 'Desgarro', 'zarpazo'),
      S(18, 's4'),
    ] },
  },
};
const ESCALON = { 16: 'I', 17: 'II', 18: 'III' };

const todo = (a, r) => ARBOL[a].ramas[r].nodos.map((x) => x.id);
const HEROE = {
  telmo: { n: 'Telmo', clase: 'Guerrero', cara: 'guerrero', arbol: 'guerrero', lv: 9, rama: 'muralla', inv: [], ran: { e1: 'golpe', r: 'interp' } },
  quiteria: { n: 'Quiteria', clase: 'Maga', cara: 'maga', arbol: 'maga', lv: 15, rama: 'arcano', inv: [...todo('maga', 'arcano'), ...todo('maga', 'elementos')], ran: { e1: 'escarcha', e2: 'barrera', r: 'escudo', a: 'baston' } },
  rosalia: { n: 'Rosalía', clase: 'Clériga', cara: 'cleriga', arbol: 'cleriga', lv: 4, rama: null, inv: ['bendicion'], ran: { e1: 'curar', r: 'purificar' } },
  grande: { n: 'Telmo', clase: 'Guerrero', cara: 'guerrero', arbol: 'grande', lv: 15, rama: 'muralla', inv: ['provocar', 'muro', 'a_espada', 'pisoton', 'embestida', 'a_escudo', 'm_interp', 'plantarse', 'desviar', 'zafarse', 'tajo', 'romper', 'desgarro'], ran: { e1: 'provocar', e2: 'embestida', r: 'muro', a: 'a_escudo' } },
};
