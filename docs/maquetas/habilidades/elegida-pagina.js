const $ = (s) => document.querySelector(s);
const W = mundo();
HEROE.rosalia4 = { ...HEROE.rosalia };
HEROE.rosalia.lv = 5;
// La ficha lee lo que la sala tiene investigado.
const pasa = (w = W) => { for (const k of ['telmo', 'quiteria', 'rosalia', 'rosalia4']) { const h = HEROE[k]; h.inv = [...w.hecho].filter((x) => x.startsWith(`${h.arbol}:`)).map((x) => x.split(':')[1]); } };
Object.assign(HEROE.quiteria.ran, { r: 'contra' });
const st = { pan: 'ficha', hero: 'telmo', vista: 'movil', tema: 'c' };
const MANDOS = [
  ['pan', [['ficha', 'Ficha: elegir'], ['sala', 'Sala: investigar']]],
  ['hero', [['telmo', 'Guerrero 9'], ['quiteria', 'Maga 15'], ['rosalia', 'Clériga 5, sin rama']]],
  ['vista', [['movil', 'Móvil'], ['escritorio', 'Escritorio']]],
  ['tema', [['c', 'Cristal'], ['m', 'Madera']]],
];
const NOTA = {
  ficha: ['En la ficha: ¿qué lleva?', 'Primero la ranura; debajo, lo que cabe en ella. Un toque y lo lleva.', [
    ['Arriba, lo que ya puede llevar', 'Lo que falta va después, con lo que pide: investigarlo, su nivel o un pergamino.'],
    ['«Ver el árbol»', 'Abre la sala en su clase y su rama. Allí, la flecha con su cara vuelve al héroe, en la ranura donde estabas. En algo sin investigar, «Ver en la sala» abre su nodo.'],
    ['Elegir rama es un momento', 'Al tocar una rama que no es la suya, un telón tapa las habilidades y la presenta. Al elegirla, se abre.'],
    ['Por color', 'La tira de seis colores dice cuántas hay y filtra. Rellena, si ya puede llevar alguna.'],
  ]],
  sala: ['En la sala: ¿qué aprendemos?', 'El árbol de cada clase, que crece hacia arriba. La madera está viva donde ya hay algo investigado.', [
    ['Arriba, los puestos', 'Lo que se investiga ahora, con su barra, y la espera. Tocar un puesto lleva a su nodo.'],
    ['El héroe más alto, en el tronco', 'Marca hasta dónde ve la clase. Por encima, todo es «?».'],
    ['El precio, en el nodo', 'Solo en lo que se puede investigar ya; en rojo, si no llega. El detalle dice quién podrá llevarlo.'],
  ]],
};
let vivo;
const monta = (extra = {}) => {
  const viejo = $('#vivo'), el = document.createElement('div');
  el.id = 'vivo'; viejo.replaceWith(el); encaja(); pasa();
  vivo = st.pan === 'ficha'
    ? new Proto(el, { p: 'B', hero: st.hero, vista: st.vista, tema: st.tema, sala: aSala, ...extra })
    : new Sala(el, { w: W, cls: HEROE[st.hero].arbol, vista: st.vista, tema: st.tema, ...extra });
};
// De la ficha a la sala (al nodo, o a la rama que miraba) y vuelta al mismo héroe, tal como estaba.
function aSala(id) {
  const h = HEROE[st.hero], { ran, mira, sel, color } = vivo;
  Object.assign(h, { ran: { ...vivo.h.ran }, rama: vivo.h.rama });
  const fn = () => { st.pan = 'ficha'; mandos(); monta({ ran, mira, sel, color }); };
  st.pan = 'sala'; mandos(); monta({ mira, vuelve: { n: h.n, cara: h.cara, fn } });
  if (id) vivo.va(`${h.arbol}:${id}`);
}
function encaja() { $('#vivo').style.zoom = Math.min(1, ($('#escena .pg').clientWidth - 32) / (st.vista === 'movil' ? 390 : 1280)); }
function mandos() {
  $('#mandos').innerHTML = MANDOS.map(([k, os]) => `<div class="gr">${os.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${st[k] === v}">${t}</button>`).join('')}</div>`).join('') + '<div class="gr"><button id="dia">Pasar un día</button></div>';
  $('#escena').className = `escena ${st.vista}`;
  const [t, d, xs] = NOTA[st.pan];
  $('#nota').innerHTML = `<h2>${t}</h2><p>${d}</p><dl>${xs.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-k]');
  if (b) { st[b.dataset.k] = b.dataset.v; mandos(); monta(); $(`[data-k="${b.dataset.k}"][data-v="${b.dataset.v}"]`).focus({ preventScroll: true }); }
  if (ev.target.closest('#dia')) {
    const t = Sala.prototype.dia.call({ w: W });
    if (st.pan === 'sala') { vivo.di(t); vivo.pinta(); }
    else { pasa(); vivo.h.inv = new Set(HEROE[st.hero].inv); vivo.di(t); vivo.pinta(); }
  }
});
addEventListener('resize', encaja);
mandos(); monta();

const wl = mundo(); wl.curso = [['guerrero:muro', 0.4, 1]]; wl.cola = [];
const w3 = mundo(); w3.cola = ['picaro:antidoto', 'guerrero:embestida', 'maga:nube'];
const LAM = [
  ['Ficha, nivel 9: solo Provocar y Golpe brutal, y lo que viene.', { hero: 'telmo' }],
  ['Ficha: algo sin investigar, con su atajo a la sala.', { hero: 'telmo', sel: 'embestida' }],
  ['Ficha: el telón al tocar la otra rama.', { hero: 'telmo', mira: 'rompedor' }],
  ['Ficha, nivel 5: elegir su primera rama.', { hero: 'rosalia', mira: 'inquisidor' }],
  ['Ficha, nivel 4: ya puede verla, aún no elegirla.', { hero: 'rosalia4', mira: 'sanador' }],
  ['Ficha, nivel 15: la ranura tocada es la que cambia.', { hero: 'quiteria', ran: 'e2' }],
  ['Sala, abierta desde la ficha: la flecha con su cara vuelve al héroe.', { cls: 'guerrero', vuelve: { n: 'Telmo', cara: 'guerrero', fn() {} } }, 1],
  ['Sala: un nodo que se puede investigar, con puesto libre.', { cls: 'guerrero', sel: 'embestida', w: wl }, 1],
  ['Sala: lo que hay en espera.', { cls: 'picaro', verCola: true, w: w3 }, 1],
  ['Sala: un secreto, sin su pergamino.', { cls: 'maga', mira: 'arcano', sel: 'disipar' }, 1],
  ['Sala: una clase sin héroes. Lo visto sigue visto, y un pergamino descubre «Hierbas».', { cls: 'explorador', mira: 'trampero', sel: 'hierbas' }, 1],
  ['Sala, tema Madera.', { cls: 'maga', mira: 'arcano', tema: 'm' }, 1],
];
pasa(mundo());
$('#lams').innerHTML = LAM.map(([t], i) => `<div class="lam"><div id="l${i}" style="zoom:.64"></div><p>${t}</p></div>`).join('') + ['Ficha en escritorio.', 'Sala en escritorio: las dos ramas a la vez.', 'Lo mismo en Madera.'].map((t, i) => `<div class="lam gr2"><div id="e${i}"></div><p>${t}</p></div>`).join('');
LAM.forEach(([, o, s], i) => (s ? new Sala($(`#l${i}`), { w: mundo(), vista: 'movil', tema: 'c', ...o }) : new Proto($(`#l${i}`), { p: 'B', sala: () => {}, vista: 'movil', tema: 'c', ...o })));
const z = Math.min(1, $('#lams').clientWidth / 1280);
[0, 1, 2].forEach((i) => { $(`#e${i}`).style.zoom = z; });
new Proto($('#e0'), { p: 'B', hero: 'quiteria', vista: 'escritorio', ran: 'r', sala: () => {} });
new Sala($('#e1'), { w: wl, cls: 'guerrero', vista: 'escritorio', sel: 'embestida' });
new Sala($('#e2'), { w: mundo(), cls: 'maga', vista: 'escritorio', tema: 'm', sel: 'nube' });
pasa();

// Los estados, los mismos nodos en las dos pantallas.
{
  const s = new Sala(document.createElement('div'), { w: mundo(), cls: 'guerrero' });
  const g = (id, r = 'muralla') => ({ ...ARBOL.guerrero.ramas[r].nodos.find((x) => x.id === id), rama: r });
  const F = [['lleva', G0[0]], ['abierto', g('provocar')], ['rama', g('tajo', 'rompedor')], ['inv', g('embestida')], ['nivel', g('desviar')], ['secreto', S(12, 'z')], ['pronto', X(15, 'z')]];
  s.w.cola = ['guerrero:tajo2']; s.w.hecho.delete('guerrero:tajo');
  const T = [['Investigado', 'Lo tiene toda la clase.', g('provocar')], ['Se puede investigar', 'Marco entero y su precio debajo.', g('embestida')], ['Investigando', 'Marco dorado y su barra.', g('muro')], ['En espera', 'Marco dorado y su turno.', g('romper', 'rompedor')], ['Falta nivel de sala', 'Apagado, con candado.', g('provocar')], ['Sin ver', 'Falta un héroe de ese nivel.', g('desviar')], ['Secreto', 'Falta su pergamino.', S(5, 'z')]];
  s.w.cola = ['guerrero:romper'];
  const dib = (x, i) => (i === 4 ? ficha(ARBOL.guerrero.ramas.muralla.nodos[4], 'nivel') : `<span class="fw">${s.dibujo(x)}</span>`);
  $('#ests').innerHTML = `<div class="t-c"><h3 class="q-t">En la ficha</h3>${F.map(([e, x]) => `<div class="r">${ficha(x, e)}<span></span><span><b>${ESTADO[e]}</b></span></div>`).join('')}</div><div class="t-c"><h3 class="q-t">En la sala</h3>${T.map(([t, d, x], i) => `<div class="r">${dib(x, i)}<span></span><span><b>${t}</b><small>${d}</small></span></div>`).join('')}</div>`;
}

const VCF = ['Vale', 'Cambiar', 'Fuera'];
const PREG = [
  ['ficha', 'La ficha, así', 'La B, con el atajo a la sala.', VCF],
  ['sala', 'La sala, así', 'La A, con puestos, clases y ramas arriba.', VCF],
  ['sinsala', 'Sin la sala, «Ver el árbol» también se abre', 'Solo para mirar, con «Construye la sala para investigar» donde van los puestos. Así se sabe lo que viene.', VCF],
  ['ancha', 'En escritorio, la sala a lo ancho', 'Las dos ramas a la vez y, a la izquierda, puestos y detalle. La ficha sigue en su ancho de siempre.', VCF],
  ['telon', 'El telón de la rama', 'Tapa ranuras y habilidades hasta que eliges. Enseña qué trae la rama y qué dejaría de llevar.', VCF],
];
let res = {};
try { res = JSON.parse(localStorage.getItem('habilidades-elegida-v1')) || {}; } catch { /* sin guardado */ }
const guarda = () => { try { localStorage.setItem('habilidades-elegida-v1', JSON.stringify(res)); } catch { /* sin guardado */ } };
$('#pregs').innerHTML = PREG.map(([id, t, d, os]) => `<div class="pq"><h3 class="q-t">${t}</h3><p>${d}</p><div class="ops">${os.map((o) => `<button class="bt" data-r="${id}" data-o="${o}">${o}</button>`).join('')}</div><textarea id="n-${id}" aria-label="Nota: ${t}" placeholder="Nota (opcional)"></textarea></div>`).join('');
const marca = () => document.querySelectorAll('.bt[data-r]').forEach((b) => { const s = res[b.dataset.r]?.o === b.dataset.o; b.classList.toggle('si', s); b.setAttribute('aria-pressed', s); });
PREG.forEach(([id]) => { const e = $(`#n-${id}`); e.value = res[id]?.n || ''; e.oninput = () => { res[id] = { ...res[id], n: e.value }; guarda(); }; });
$('#pregs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-r]'); if (!b) return; const k = b.dataset.r; res[k] = { ...res[k], o: res[k]?.o === b.dataset.o ? '' : b.dataset.o }; guarda(); marca(); });
$('#copia').onclick = async () => {
  const tx = 'Habilidades: ficha y sala\n' + PREG.map(([id, t]) => `- ${t}: ${res[id]?.o || 'sin marcar'}${res[id]?.n ? `. ${res[id].n}` : ''}`).join('\n');
  try { await navigator.clipboard.writeText(tx); $('#copia').textContent = 'Copiado'; } catch { const a = document.createElement('textarea'); a.value = tx; a.setAttribute('aria-label', 'Respuestas'); $('#copia').after(a); a.select(); }
  setTimeout(() => { $('#copia').textContent = 'Copiar respuestas'; }, 1800);
};
marca();
