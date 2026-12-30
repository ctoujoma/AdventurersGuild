// Pinta los datos de `datos.js` y guarda las respuestas (mismo sistema que `tools/palomar/visitas`).
import { ALARMA, BANDAS, DEFENSA, PUNTOS, SALAS } from './datos.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...hijos) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos);
  return e;
};
const DECS = PUNTOS.flatMap((p) => p.d);

// El plano: cada número señala su sala, en la foto y en la lista.
const señala = (n) => {
  for (const b of document.querySelectorAll('[data-sala]'))
    b.classList.toggle('esta', b.dataset.sala === String(n));
};
SALAS.forEach(([nombre, que, x, y, w, h], i) => {
  const zona = el(
    'button',
    { type: 'button', onclick: () => señala(i) },
    el('span', { textContent: i + 1 }),
  );
  zona.setAttribute('aria-label', `${i + 1}. ${nombre}`);
  zona.style.cssText = `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
  const fila = el(
    'button',
    {
      type: 'button',
      onclick: () => {
        señala(i);
        const m = $('#marco');
        m.scrollLeft = zona.offsetLeft + zona.offsetWidth / 2 - m.clientWidth / 2;
      },
    },
    el('i', { textContent: i + 1 }),
    el('div', {}, el('b', { textContent: nombre }), el('span', { textContent: que })),
  );
  zona.dataset.sala = fila.dataset.sala = i;
  $('#plano').append(zona);
  $('#salas').append(el('li', {}, fila));
});
señala(1);

const barras = (id, filas) =>
  $(id).append(
    ...filas.map(([t, n]) => {
      const s = el('s');
      s.style.setProperty('--n', `${n}%`);
      return el('div', {}, el('span', { textContent: t }), el('b', { textContent: n }), s);
    }),
  );
barras('#b-defensa', DEFENSA);
barras('#b-alarma', ALARMA);

const opcion = (id, rec, [v, t, d]) =>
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
  );
const decision = ([id, pregunta, rec, ops]) => {
  const nota = el('textarea', { id: `nota-${id}`, placeholder: 'Notas (opcional)', rows: 1 });
  nota.setAttribute('aria-label', `Notas: ${pregunta}`);
  return el(
    'div',
    { className: 'dec' },
    el(
      'fieldset',
      {},
      el('legend', { textContent: pregunta }),
      ...ops.map((o) => opcion(id, rec, o)),
    ),
    nota,
  );
};
$('#puntos').append(
  ...PUNTOS.map((p) => {
    const s = el('section', { className: 'ancho punto', id: p.id });
    s.append(el('h2', { textContent: p.t }), el('p', { textContent: p.p }));
    if (p.bandas)
      s.append(
        el(
          'div',
          { className: 'bandas' },
          ...BANDAS.map(([n, d], i) =>
            el(
              'figure',
              {},
              el('img', {
                src: `img/banda${i}.webp`,
                alt: '',
                width: 640,
                height: 368,
                loading: 'lazy',
              }),
              el('figcaption', {}, el('b', { textContent: `${n}. ` }), d),
            ),
          ),
        ),
      );
    s.append(el('div', { className: 'decs' }, ...p.d.map(decision)));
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
}
const elige = (id, opcion) => guarda(id, { opcion, t: Date.now() });
const tocadas = new Set();
for (const n of document.querySelectorAll('textarea')) {
  let espera = 0;
  const manda = () => {
    clearTimeout(espera);
    if (tocadas.delete(n.id)) guarda(n.id, { texto: n.value, t: Date.now() });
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
  const l = ['Asaltar nosotros: respuestas'];
  for (const p of PUNTOS) {
    l.push('', p.t);
    for (const [id, pregunta, , ops] of p.d) {
      l.push(`- ${pregunta} ${ops.find(([v]) => v === resp[id]?.opcion)?.[1] ?? 'sin decidir'}`);
      const nota = document.getElementById(`nota-${id}`).value.trim();
      if (nota) l.push(`  Nota: ${nota}`);
    }
  }
  const fin = $('#nota-final').value.trim();
  if (fin) l.push('', `Algo más: ${fin}`);
  navigator.clipboard.writeText(l.join('\n')).then(
    () => cuenta('Copiadas: pégalas en el chat.'),
    () => cuenta('No se han podido copiar.'),
  );
};
// Si la página se renueva mientras escribe, no se pierde lo que tenía a medias.
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({
  notas: [...tocadas].map((id) => [id, document.getElementById(id).value]),
  resp: db ? {} : { ...resp },
}));
hot?.ready?.((d) => {
  for (const [id, dato] of Object.entries(d?.resp ?? {})) if (!resp[id]) guarda(id, dato);
  for (const [id, texto] of d?.notas ?? []) guarda(id, { texto, t: Date.now() });
  pinta();
});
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
