const $ = (s) => document.querySelector(s);
const NOTA = {
  A: ['A. El árbol', 'Un tronco que crece hacia arriba. Especiales a la izquierda, reacciones a la derecha, y en el tronco mejoras, maestrías y secretos. La madera está viva hasta donde llega el héroe.', [
    ['Gana', 'Es un árbol de verdad: se ve el camino y lo que viene. En el móvil se ven unos 9 nodos a la vez, no 6. Tocar una ranura apaga lo que no va en ella.'],
    ['Pierde', 'Hay que subir para ver lo alto. La otra rama se mira en su pestaña, no a la vez.'],
    ['Si crece', 'El tronco sube: un piso más por nivel o escalón. No cambia nada más.'],
    ['En escritorio', 'Mismo ancho que la ventana de equipar. El detalle se abre al lado, sobre la escena.'],
  ]],
  B: ['B. El petate', 'Primero tocas la ranura y debajo sale lo que cabe en ella, ordenado: lo que puede llevar y luego lo que le falta. Un toque y lo lleva.', [
    ['Gana', 'Es la más rápida para cambiar antes de una pelea, y nunca pregunta qué especial cambia: ya lo has dicho al tocar la ranura. Se filtra por color.'],
    ['Pierde', 'No parece un árbol. El progreso se lee, no se ve.'],
    ['Si crece', 'La que mejor aguanta: con 40 nodos, cada ranura enseña menos de 10.'],
    ['En escritorio', 'Mismo ancho que la ventana de equipar.'],
  ]],
  C: ['C. El camino', 'Las dos ramas son dos caminos que salen del mismo sitio. El héroe está en el hito de su nivel, y lo de más adelante queda en la niebla.', [
    ['Gana', 'Se comparan las dos ramas de un vistazo. En escritorio, un árbol de hoy cabe entero sin moverse.'],
    ['Pierde', 'En el móvil va apretada: se arrastra de lado y el detalle tapa el camino de abajo.'],
    ['Si crece', 'El camino se alarga a la derecha. Con más de 3 nodos por hito, el hito se ensancha.'],
    ['En escritorio', 'Pide una ventana ancha (1066 px): las ranuras y el detalle, a la izquierda, fijos.'],
  ]],
};
const LAM = [
  ['Nivel 9, casi todo bloqueado. Lo que ya puede investigarse lleva el matraz.', { hero: 'telmo' }],
  ['Un nodo tocado: qué hace y qué le falta.', { hero: 'telmo', sel: 'desviar' }],
  ['Nivel 15 con todo: dos especiales y una maestría.', { hero: 'quiteria' }],
  ['¿Qué especial cambia? Dos botones que ya dicen a cuál quita.', { hero: 'quiteria', sel: 'bola', B: { ran: 'e2', sel: 'barrera', t: 'Aquí no se pregunta: la ranura tocada es la que cambia.' } }],
  ['Rama grande, con escalones más allá del 15.', { hero: 'grande' }],
  ['Un secreto «?» de la rama grande.', { hero: 'grande', sel: 's1' }],
  ['Nivel 4: mira las ramas antes de elegir.', { hero: 'rosalia' }],
  ['Mirar la otra rama y cambiarse, en el mismo sitio.', { hero: 'telmo', mira: 'rompedor' }],
  ['Tema Madera.', { hero: 'quiteria', tema: 'm' }],
  ['La línea de la ficha, con su botón.', { hero: 'quiteria', pant: 'ficha' }],
];
const MANDOS = [
  ['p', [['A', 'A. El árbol'], ['B', 'B. El petate'], ['C', 'C. El camino']]],
  ['hero', [['telmo', 'Guerrero 9'], ['quiteria', 'Maga 15'], ['rosalia', 'Clériga 4'], ['grande', 'Rama grande']]],
  ['vista', [['movil', 'Móvil'], ['escritorio', 'Escritorio']]],
  ['tema', [['c', 'Cristal'], ['m', 'Madera']]],
];
const st = { p: 'A', hero: 'telmo', vista: 'movil', tema: 'c' };
const vivo = new Proto($('#vivo'), st);
const ancho = { movil: 390, escritorio: 1280 };
function encaja() {
  const c = $('#escena .pg').clientWidth - 32;
  $('#vivo').style.zoom = Math.min(1, c / ancho[st.vista]);
}
function pinta(lams = true) {
  $('#mandos').innerHTML = MANDOS.map(([k, os]) => `<div class="gr">${os.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${st[k] === v}">${t}</button>`).join('')}</div>`).join('');
  $('#escena').className = `escena ${st.vista}`;
  const [t, d, xs] = NOTA[st.p];
  $('#nota').innerHTML = `<h2>${t}</h2><p>${d}</p><dl>${xs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
  encaja();
  if (!lams) return;
  $('#lt').textContent = `${t}, caso a caso`;
  $('#lams').innerHTML = LAM.map(([tx, o], i) => `<div class="lam"><div id="l${i}"></div><p>${(st.p === 'B' && o.B?.t) || tx}</p><button class="bt" data-lam="${i}">Probar arriba</button></div>`).join('') + '<div class="lam gr2"><div id="le1"></div><p>Escritorio, Cristal.</p></div><div class="lam gr2"><div id="le2"></div><p>Escritorio, Madera, con la rama grande.</p></div>';
  LAM.forEach((_, i) => { const e = $(`#l${i}`); e.style.zoom = 0.64; new Proto(e, opc(i)); });
  const z = Math.min(1, ($('#lams').clientWidth) / 1280);
  $('#le1').style.zoom = z; $('#le2').style.zoom = z;
  new Proto($('#le1'), { p: st.p, hero: 'telmo', vista: 'escritorio', sel: st.p === 'B' ? null : 'provocar' });
  new Proto($('#le2'), { p: st.p, hero: 'grande', vista: 'escritorio', tema: 'm', sel: st.p === 'B' ? null : 'pisoton' });
}
const opc = (i) => { const { B, ...o } = LAM[i][1]; const r = { p: st.p, tema: 'c', vista: 'movil', ...o, ...(st.p === 'B' && B ? B : {}) }; if (st.p === 'B' && o.sel === 'desviar') r.ran = 'r'; return r; };
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-k]'), l = ev.target.closest('[data-lam]');
  if (b) {
    const p = st.p; st[b.dataset.k] = b.dataset.v; pinta(p !== st.p); vivo.pon({ sel: null, mira: null, ran: null, ...st });
    $(`[data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`).focus({ preventScroll: true });
  }
  if (l) { const o = opc(+l.dataset.lam); Object.assign(st, { hero: o.hero, tema: o.tema, vista: 'movil' }); pinta(false); vivo.pon({ mira: null, ran: null, ...o }); $('#vivo').scrollIntoView({ block: 'center' }); }
});
addEventListener('resize', encaja);

const EX = {
  lleva: [G0[0], 'Está en una ranura, o es su pasiva o una mejora que tiene.'],
  abierto: [ARBOL.maga.ramas.arcano.nodos[0], 'Marco entero. Se toca y va a su ranura.'],
  rama: [ARBOL.guerrero.ramas.rompedor.nodos[0], 'Fondo rayado, sin marco.'],
  inv: [ARBOL.guerrero.ramas.muralla.nodos[0], 'Marco a trozos y un matraz.'],
  nivel: [ARBOL.guerrero.ramas.muralla.nodos[4], 'Marco entero, apagado, y un candado. Su nivel está en el piso.'],
  secreto: [S(15, 'z'), 'Trama y un pergamino. No enseña color ni nombre.'],
  pronto: [X(15, 'z'), 'Hueco de puntos, vacío.'],
};
const EX2 = { lleva: ARBOL.maga.raiz[2], abierto: ARBOL.maga.ramas.arcano.nodos[1], rama: ARBOL.guerrero.ramas.rompedor.nodos[4], inv: ARBOL.guerrero.ramas.muralla.nodos[1], nivel: ARBOL.maga.ramas.arcano.nodos[2] };
$('#ests').innerHTML = ['c', 'm'].map((t) => `<div class="t-${t}">${Object.entries(EX).map(([e, [x, d]]) => `<div class="r">${ficha(x, e)}${EX2[e] ? ficha(EX2[e], e) : '<span></span>'}<span><b>${ESTADO[e]}</b><small>${d}</small></span></div>`).join('')}</div>`).join('');

const VCF = ['Vale', 'Cambiar', 'Fuera'];
const PREG = [
  ['cual', '¿Cuál hacemos?', 'Mi consejo es la A: arregla lo que más molestaba (no parecía un árbol) y ya coge lo mejor de la B, porque tocar una ranura apaga lo que no va en ella.', ['A', 'B', 'C', 'Mezcla']],
  ['sube', 'El árbol crece hacia arriba (A)', 'El nodo inicial está abajo y lo alto, arriba. Se abre en el nivel del héroe.', VCF],
  ['estado', 'Lo que lleva se da la vuelta', 'Claro sobre oscuro, en vez del borde dorado, que se confundía con el amarillo y el naranja.', VCF],
  ['mejora', '«Interponerse +» en vez de «Mejora de Interponerse»', 'En el nodo, el nombre corto con +. El largo, en el detalle.', VCF],
  ['mirar', 'Mirar una rama no es cambiarse', 'La pestaña solo la enseña. Para cambiar hay un botón. Si llevaba algo de la rama de antes, vuelve a lo del nodo inicial.', VCF],
  ['colores', 'Los colores de cada rama, en su pestaña', 'Rayitas con los colores que tiene esa rama, para decidir de un vistazo.', VCF],
];
let res = {};
try { res = JSON.parse(localStorage.getItem('habilidades-v1')) || {}; } catch { /* sin guardado */ }
const guarda = () => { try { localStorage.setItem('habilidades-v1', JSON.stringify(res)); } catch { /* sin guardado */ } };
$('#pregs').innerHTML = PREG.map(([id, t, d, os]) => `<div class="pq"><h3 class="q-t">${t}</h3><p>${d}</p><div class="ops">${os.map((o) => `<button class="bt" data-r="${id}" data-o="${o}">${o}</button>`).join('')}</div><textarea id="n-${id}" aria-label="Nota: ${t}" placeholder="Nota (opcional)"></textarea></div>`).join('');
const marca = () => document.querySelectorAll('[data-r]').forEach((b) => { const s = res[b.dataset.r]?.o === b.dataset.o; b.classList.toggle('si', s); b.setAttribute('aria-pressed', s); });
PREG.forEach(([id]) => { const e = $(`#n-${id}`); e.value = res[id]?.n || ''; e.oninput = () => { res[id] = { ...res[id], n: e.value }; guarda(); }; });
$('#pregs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-r]'); if (!b) return; const k = b.dataset.r; res[k] = { ...res[k], o: res[k]?.o === b.dataset.o ? '' : b.dataset.o }; guarda(); marca(); });
$('#copia').onclick = async () => {
  const tx = 'Panel Habilidades\n' + PREG.map(([id, t]) => `- ${t}: ${res[id]?.o || 'sin marcar'}${res[id]?.n ? `. ${res[id].n}` : ''}`).join('\n');
  try { await navigator.clipboard.writeText(tx); $('#copia').textContent = 'Copiado'; } catch { const a = document.createElement('textarea'); a.value = tx; a.setAttribute('aria-label', 'Respuestas'); $('#copia').after(a); a.select(); }
  setTimeout(() => { $('#copia').textContent = 'Copiar respuestas'; }, 1800);
};
marca();
pinta();
