/* eslint-disable no-undef, @typescript-eslint/no-unused-vars -- van sueltos, con <script>, en la página */
// Lo común de las páginas de decidir: las muestras, los botones y dónde se guardan las respuestas.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ancla = (id) => `h-${id.replaceAll('_', '-')}`;
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)');

// Las muestras: una foto fija hasta que se ven. Al tocarlas, en grande.
const foto = (id) => `background-position-y:${(FOTOS.indexOf(id) / (FOTOS.length - 1)) * 100}%`;
const muestra = (id, nombre) =>
  `<button class="ver foto" style="${foto(id)}" type="button" data-ver="${id}" data-nombre="${esc(nombre)}" aria-label="Ver ${esc(nombre)} en grande">` +
  `<img class="px" data-m="${id}" width="344" height="144" alt="" /></button>`;
const alVer = new IntersectionObserver(
  (es) => {
    for (const e of es)
      if (e.isIntersecting && !QUIETO.matches) e.target.src = `img/${e.target.dataset.m}.webp`;
      else e.target.removeAttribute('src');
  },
  { threshold: 0.2 },
);

// Las respuestas: id → { v: lo elegido, n: la nota, t: cuándo }.
const Resp = { datos: {}, orden: [], clave: '', db: null, pend: new Map() };
const contestada = (id) => !!(Resp.datos[id]?.v || Resp.datos[id]?.n);

// Los botones de una tarjeta. `grupo` y `nombre` son los del resumen.
function voto(id, grupo, nombre) {
  Resp.orden.push({ id, grupo, nombre });
  return (
    `<div class="voto" data-id="${id}"><div class="dos">` +
    `<button class="b" type="button" data-v="si" aria-pressed="false">Me vale</button>` +
    `<button class="b" type="button" data-v="cambiar" aria-pressed="false">Cambiar</button></div>` +
    `<textarea id="n-${id}" hidden placeholder="Qué cambiarías, o si la quitarías" aria-label="Nota sobre ${esc(nombre)}"></textarea></div>`
  );
}
function pregunta([id, q, nota, ops]) {
  Resp.orden.push({ id, grupo: 'Preguntas', nombre: q, ops: Object.fromEntries(ops) });
  return (
    `<div class="voto" data-id="${id}"><h3>${esc(q)}</h3><p>${esc(nota)}</p><div class="opciones">` +
    ops
      .map(
        ([v, t], i) =>
          `<button class="b" type="button" data-v="${v}" aria-pressed="false">${esc(t)}${i ? '' : '. Es lo que haría yo'}</button>`,
      )
      .join('') +
    `</div><textarea id="n-${id}" data-fija placeholder="Otra cosa" aria-label="Nota sobre: ${esc(q)}"></textarea></div>`
  );
}

function pinta(id) {
  const caja = document.querySelector(`.voto[data-id="${id}"]`);
  if (!caja) return;
  const r = Resp.datos[id] ?? {};
  for (const b of caja.querySelectorAll('button[data-v]'))
    b.setAttribute('aria-pressed', String(b.dataset.v === r.v));
  const n = caja.querySelector('textarea');
  if (!('fija' in n.dataset)) n.hidden = r.v !== 'cambiar' && !r.n;
  if (document.activeElement !== n && n.value !== (r.n ?? '')) n.value = r.n ?? '';
  const art = caja.closest('article');
  if (art) for (const v of ['si', 'cambiar']) art.classList.toggle(v, r.v === v);
}
function cuenta() {
  const todas = Resp.orden.filter((o) => o.id !== 'algo_mas');
  document.getElementById('van').textContent =
    `${todas.filter((o) => contestada(o.id)).length} de ${todas.length}`;
  document.getElementById('sal').value = resumen();
}
function pon(id, cambio) {
  Resp.datos[id] = { v: '', n: '', ...Resp.datos[id], ...cambio, t: Date.now() };
  try {
    localStorage.setItem(Resp.clave, JSON.stringify(Resp.datos));
  } catch {
    /* Sin sitio en el navegador: queda en la página y en la base de datos. */
  }
  pinta(id);
  cuenta();
  manda(id);
}
// A la base de datos, de una en una por respuesta y con un respiro mientras se escribe.
function manda(id) {
  if (!Resp.db) return;
  const p = Resp.pend.get(id) ?? { reloj: 0, yendo: false };
  Resp.pend.set(id, p);
  clearTimeout(p.reloj);
  p.reloj = setTimeout(async () => {
    if (p.yendo) return manda(id);
    p.yendo = true;
    try {
      await Resp.db.doc(`respuestas/${id}`).set({ ...Resp.datos[id] });
      avisa('Tus respuestas se guardan solas.');
    } catch {
      avisa('No se ha podido guardar. Copia las respuestas antes de cerrar.');
    }
    p.yendo = false;
  }, 500);
}
const avisa = (s) => (document.getElementById('ok').textContent = s);

function resumen() {
  const out = [document.title];
  let g = '';
  let faltan = 0;
  for (const o of Resp.orden) {
    if (!contestada(o.id)) {
      if (o.id !== 'algo_mas') faltan++;
      continue;
    }
    const r = Resp.datos[o.id];
    if (o.grupo !== g) out.push('', (g = o.grupo));
    const v = o.ops
      ? (o.ops[r.v] ?? '')
      : r.v === 'si'
        ? 'me vale'
        : r.v === 'cambiar'
          ? 'cambiar'
          : '';
    out.push(
      `- ${o.nombre}${/[?:]$/.test(o.nombre) ? '' : ':'} ${[v, r.n?.trim()].filter(Boolean).join('. ')}`,
    );
  }
  if (faltan) out.push('', `Sin contestar: ${faltan}`);
  return out.join('\n');
}

// Se llama al acabar de pintar la página.
async function arranca(clave) {
  Resp.clave = clave;
  const junta = (otros) => {
    for (const [id, r] of Object.entries(otros ?? {}))
      if (r && Resp.orden.some((o) => o.id === id) && !((Resp.datos[id]?.t ?? 0) >= (r.t ?? 0))) {
        Resp.datos[id] = { v: String(r.v ?? ''), n: String(r.n ?? ''), t: Number(r.t) || 0 };
        pinta(id);
      }
    cuenta();
  };
  try {
    junta(JSON.parse(localStorage.getItem(clave) ?? '{}'));
  } catch {
    cuenta();
  }
  document.querySelectorAll('img[data-m]').forEach((i) => alVer.observe(i));
  const grande = document.getElementById('grande');
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ver) {
      grande.querySelector('img').src = `img/${b.dataset.ver}.webp`;
      grande.querySelector('strong').textContent = b.dataset.nombre;
      grande.showModal();
    } else if (b.dataset.v) {
      const id = b.closest('.voto').dataset.id;
      pon(id, { v: Resp.datos[id]?.v === b.dataset.v ? '' : b.dataset.v });
      if (b.dataset.v === 'cambiar' && Resp.datos[id].v) document.getElementById(`n-${id}`).focus();
    } else if (b.dataset.todas !== undefined) {
      for (const o of Resp.orden)
        if (!o.ops && !contestada(o.id) && (!b.dataset.todas || o.grupo === b.dataset.todas))
          pon(o.id, { v: 'si' });
    }
  });
  grande.addEventListener(
    'click',
    (e) => (e.target === grande || e.target.closest('button')) && grande.close(),
  );
  document.addEventListener('input', (e) => {
    if (e.target.id?.startsWith('n-')) pon(e.target.id.slice(2), { n: e.target.value });
  });
  document.getElementById('copiar').addEventListener('click', async () => {
    const sal = document.getElementById('sal');
    try {
      await navigator.clipboard.writeText(sal.value);
      avisa('Copiadas. Pégalas en el chat.');
    } catch {
      sal.select();
      avisa('Selecciona el texto de abajo y cópialo.');
    }
  });
  window.claude?.hot?.snapshot?.(() => ({ resp: Resp.datos }));
  window.claude?.hot?.ready?.((d) => junta(d?.resp));

  const db = await window.claude?.use?.('db').catch(() => null);
  if (!db) return avisa('Las respuestas se quedan en este navegador. Cópialas al acabar.');
  let primera = true;
  db.collection('respuestas').onSnapshot(
    (s) => {
      junta(Object.fromEntries(s.docs.map((d) => [d.id, d.data()])));
      if (!primera || s.metadata?.fromCache) return;
      primera = false;
      Resp.db = db;
      const alli = Object.fromEntries(s.docs.map((d) => [d.id, d.data().t ?? 0]));
      for (const id of Object.keys(Resp.datos)) if (Resp.datos[id].t > (alli[id] ?? 0)) manda(id);
      avisa('Tus respuestas se guardan solas.');
    },
    () => avisa('Las respuestas se quedan en este navegador. Cópialas al acabar.'),
  );
}
