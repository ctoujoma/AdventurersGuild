// (La misma para todas las páginas de decisiones de El Palomar: solo cambian `puntos.js` y `index.html`.)
import { PASOS, PUNTOS } from './puntos.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...hijos) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos);
  return e;
};
const DECS = PUNTOS.flatMap((p) => p.d);

// El recorrido.
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FOTOS = Array.from(
  { length: PASOS.llega ? 13 : 0 },
  (_, i) => `img/z${String(i).padStart(2, '0')}.webp`,
);
const pantalla = el('img', { alt: '' });
$('#movil').append(pantalla);
let reloj = 0;
function ve(id) {
  clearInterval(reloj);
  const [titulo, que, toques] = PASOS[id];
  $('#que').replaceChildren(el('b', { textContent: titulo }), que);
  for (const b of $('#saltos').children) b.setAttribute('aria-current', b.dataset.id === id);
  $('#movil').replaceChildren(
    pantalla,
    ...toques.map(([x, y, w, h, a, dice]) => {
      const b = el('button', { onclick: () => ve(a), title: dice });
      b.setAttribute('aria-label', dice);
      b.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
      return b;
    }),
  );
  pantalla.alt = `${titulo}. ${que}`;
  if (id !== 'llega') return void (pantalla.src = `img/${id}.webp`);
  let i = 0;
  pantalla.src = FOTOS[quieto ? 3 : 0];
  // Un momento quieta en la fachada, y se acerca.
  reloj = setInterval(
    () => {
      i++;
      if (quieto || i > FOTOS.length + 9) return ve('dentro');
      pantalla.src = FOTOS[Math.min(FOTOS.length - 1, Math.max(0, i - 5))];
    },
    quieto ? 1500 : 110,
  );
}
for (const [id, [titulo]] of Object.entries(PASOS)) {
  const b = el('button', { textContent: titulo, onclick: () => ve(id) });
  b.dataset.id = id;
  $('#saltos').append(b);
}
ve(PASOS.hoja ? 'hoja' : Object.keys(PASOS)[0]);
for (const src of FOTOS) new Image().src = src;

// Los puntos.
$('#puntos').append(
  ...PUNTOS.map((p, i) => {
    const cuerpo = el('div', {}, el('h2', { textContent: p.t }), el('p', { textContent: p.p }));
    for (const [id, pregunta, rec, ops] of p.d)
      cuerpo.append(
        el(
          'fieldset',
          {},
          el('legend', { textContent: pregunta }),
          ...ops.map(([v, t, d]) =>
            el(
              'label',
              { className: 'op' },
              el('input', {
                type: 'radio',
                name: id,
                value: v,
                id: `${id}-${v}`,
                onchange: () => elige(id, v),
              }),
              el('b', {}, t, ...(v === rec ? [el('em', { textContent: 'Recomendada' })] : [])),
              el('span', { textContent: d }),
            ),
          ),
        ),
      );
    const nota = el('textarea', { id: `nota-p${i + 1}`, placeholder: 'Notas (opcional)' });
    nota.setAttribute('aria-label', `Notas: ${p.t}`);
    cuerpo.append(nota);
    const s = el('section', { className: `punto${p.img ? '' : ' solo'}` });
    if (p.img)
      s.append(
        el('img', {
          src: `img/${p.img}.webp`,
          alt: p.alt,
          className: p.ancha ? 'ancha' : '',
          loading: 'lazy',
        }),
      );
    s.append(cuerpo);
    return s;
  }),
);

// Las respuestas: un documento por decisión y otro por nota, en `respuestas`.
let db = null;
// Lo contestado antes de poder guardar: se manda en cuanto se ha leído lo de antes.
let conecta = true;
const esperan = new Set();
let leido = false;
const resp = {};
let aviso = 'Leyendo tus respuestas…';
const cuenta = (t) => {
  if (t !== undefined) aviso = t;
  const n = DECS.filter(([id]) => resp[id]?.opcion).length;
  $('#cuenta').textContent = `${n} de ${DECS.length} decididas. ${aviso}`;
};
const cola = {};
function guarda(id, dato) {
  resp[id] = dato;
  if (conecta) {
    esperan.add(id);
    return cuenta('Conectando para guardar…');
  }
  if (!db) return cuenta('Aquí no se guardan: usa «Copiar».');
  cuenta('Guardando…');
  cola[id] = (cola[id] ?? Promise.resolve())
    .then(() => db.doc(`respuestas/${id}`).set(dato))
    .then(
      () => cuenta('Guardado.'),
      () => cuenta('No se ha podido guardar: usa «Copiar».'),
    );
  return cola[id];
}
const elige = (id, opcion) => guarda(id, { opcion, t: Date.now() });
const tocadas = new Set();
for (const n of document.querySelectorAll('textarea')) {
  let espera = 0;
  const manda = () => {
    clearTimeout(espera);
    if (!tocadas.delete(n.id)) return;
    guarda(n.id, { texto: n.value, t: Date.now() });
  };
  n.oninput = () => {
    tocadas.add(n.id);
    clearTimeout(espera);
    espera = setTimeout(manda, 800);
  };
  n.onblur = manda;
}
const pinta = () => {
  for (const [id, d] of Object.entries(resp)) {
    const n = document.getElementById(d.opcion ? `${id}-${d.opcion}` : id);
    if (!n) continue;
    if (d.opcion) n.checked = true;
    else if (typeof d.texto === 'string' && !tocadas.has(id) && n !== document.activeElement)
      n.value = d.texto;
  }
};
$('#acepta').onclick = () => {
  if (conecta) return cuenta('Un momento, aún las estoy leyendo.');
  for (const [id, , rec] of DECS) if (!resp[id]?.opcion) elige(id, rec);
  pinta();
};
$('#copia').onclick = () => {
  const l = [document.title.replace('decisiones', 'respuestas')];
  PUNTOS.forEach((p, i) => {
    l.push('', p.t);
    for (const [id, pregunta, , ops] of p.d)
      l.push(`- ${pregunta} ${ops.find(([v]) => v === resp[id]?.opcion)?.[1] ?? 'sin decidir'}`);
    const nota = document.getElementById(`nota-p${i + 1}`).value.trim();
    if (nota) l.push(`  Nota: ${nota}`);
  });
  const fin = $('#nota-final').value.trim();
  if (fin) l.push('', `Algo más: ${fin}`);
  navigator.clipboard.writeText(l.join('\n')).then(
    () => cuenta('Copiadas: pégalas en el chat.'),
    () => cuenta('No se han podido copiar.'),
  );
};
cuenta();
const tarda = setTimeout(() => !leido && cuenta('Aún no puedo leer lo guardado.'), 10_000);
db = (await window.claude?.use('db').catch(() => null)) ?? null;
if (!db) {
  clearTimeout(tarda);
  conecta = false;
  cuenta('Aquí no se guardan: usa «Copiar».');
} else
  db.collection('respuestas').onSnapshot(
    (s) => {
      clearTimeout(tarda);
      for (const d of s.docs) if (!esperan.has(d.id)) resp[d.id] = { ...d.data() };
      pinta();
      if (leido) return cuenta();
      leido = true;
      conecta = false;
      cuenta('Se guardan solas.');
      for (const id of esperan) guarda(id, resp[id]);
      esperan.clear();
    },
    () => cuenta('No he podido leer lo guardado.'),
  );
