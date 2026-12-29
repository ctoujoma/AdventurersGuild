/** La hoja para decidir: una respuesta por pregunta, su nota y copiar. */
import { useState } from 'preact/hooks';

const CLAVE = 'tutorial-combate-v1';
const PREGUNTAS: { id: string; p: string; mia: string; ops: [string, string][] }[] = [
  {
    id: 'cuando',
    p: 'La primera vez, ¿cuándo sale?',
    mia: 'antes',
    ops: [
      ['antes', 'Justo antes de la primera pelea que te toque jugar'],
      ['jefe', 'Antes del primer jefe'],
      ['nunca', 'No sale sola: solo en «Repetir tutoriales»'],
    ],
  },
  {
    id: 'cuenta',
    p: '¿Cuenta de verdad?',
    mia: 'ensayo',
    ops: [
      ['ensayo', 'Es un ensayo aparte: nadie se hiere ni se gana nada, y luego juegas la tuya'],
      ['verdad', 'Es tu pelea de verdad, con las notas de Fausto encima'],
    ],
  },
  {
    id: 'quien',
    p: '¿Con quién se ensaya?',
    mia: 'prestado',
    ops: [
      ['prestado', 'Con un grupo prestado: siempre hay alguien que puede parar el golpe'],
      ['tuyo', 'Con tus héroes, aunque a veces nadie pueda pararlo'],
    ],
  },
  {
    id: 'rival',
    p: '¿Contra quién?',
    mia: 'lobos',
    ops: [
      ['lobos', 'Tres lobos en el bosque, como aquí'],
      ['bandidos', 'Unos bandidos'],
      ['paja', 'Muñecos de paja en el patio (habría que dibujarlos)'],
    ],
  },
  {
    id: 'pasos',
    p: 'Los seis pasos: blanco, especial, parar, ficha, arrastrar y acabarla tú',
    mia: 'bien',
    ops: [
      ['bien', 'Están bien'],
      ['menos', 'Son muchos: quita la ficha y arrastrar, que ya van en la guía'],
      ['mas', 'Falta algo (dilo en la nota)'],
    ],
  },
  {
    id: 'para',
    p: 'Mientras Fausto habla',
    mia: 'parada',
    ops: [
      ['parada', 'La pelea se para del todo hasta que lo haces'],
      ['lenta', 'Va muy lenta, pero sigue: si no paras el golpe, te lo comes'],
    ],
  },
  {
    id: 'textos',
    p: 'Lo que dice Fausto',
    mia: 'valen',
    ops: [
      ['valen', 'Vale'],
      ['cambia', 'Cambiaría algo (dilo en la nota)'],
    ],
  },
  {
    id: 'guia',
    p: 'La guía para releer, con ocho tarjetas',
    mia: 'bien',
    ops: [
      ['bien', 'Está bien'],
      ['corta', 'Más corta'],
      ['mas', 'Falta algo (dilo en la nota)'],
    ],
  },
  {
    id: 'veteranos',
    p: 'Quien ya está jugando',
    mia: 'invita',
    ops: [
      ['invita', 'Un aviso de novedades que le invita a probarlo'],
      ['nada', 'Nada: lo encuentra en «Repetir tutoriales»'],
    ],
  },
];

export function Decidir() {
  const [st, setSt] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Record<string, string>;
    } catch {
      return {};
    }
  });
  const [estado, setEstado] = useState('');
  const pon = (k: string, v: string) => {
    const n = { ...st, [k]: v };
    setSt(n);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(n));
    } catch {
      // Sin guardado en este navegador: se copia igual.
    }
  };
  const nota = (id: string) => {
    const n = (st[`n-${id}`] ?? '').trim();
    return n ? ` · nota: ${n}` : '';
  };
  const texto = [
    'El tutorial del combate',
    ...PREGUNTAS.map(
      (q) => `${q.p}: ${q.ops.find((o) => o[0] === (st[q.id] ?? q.mia))![1]}${nota(q.id)}`,
    ),
    ...(st['n-mas']?.trim() ? [`Algo más: ${st['n-mas'].trim()}`] : []),
  ].join('\n');
  return (
    <main class="mq-hoja">
      <h1>Decidir el tutorial</h1>
      <p>Juega antes el ensayo y pasa la guía. Viene marcada mi propuesta.</p>
      {PREGUNTAS.map((q) => (
        <fieldset key={q.id}>
          <legend>{q.p}</legend>
          {q.ops.map(([v, n]) => (
            <label key={v}>
              <input
                type="radio"
                id={`${q.id}-${v}`}
                name={q.id}
                checked={(st[q.id] ?? q.mia) === v}
                onChange={() => pon(q.id, v)}
              />
              <span>
                {n}
                {v === q.mia && <small> (mi propuesta)</small>}
              </span>
            </label>
          ))}
          <textarea
            id={`n-${q.id}`}
            rows={1}
            aria-label={`Nota: ${q.p}`}
            placeholder="Nota"
            value={st[`n-${q.id}`] ?? ''}
            onInput={(e) => pon(`n-${q.id}`, e.currentTarget.value)}
          />
        </fieldset>
      ))}
      <fieldset>
        <legend>Algo más</legend>
        <textarea
          id="n-mas"
          rows={3}
          aria-label="Algo más"
          placeholder="Nota"
          value={st['n-mas'] ?? ''}
          onInput={(e) => pon('n-mas', e.currentTarget.value)}
        />
      </fieldset>
      <button
        class="mq-ya"
        id="copiar"
        onClick={() =>
          navigator.clipboard.writeText(texto).then(
            () => setEstado('Copiado: pégalo en el chat.'),
            () => setEstado('No se pudo copiar: selecciona el texto de abajo.'),
          )
        }
      >
        Copiar respuestas
      </button>
      <p role="status">{estado}</p>
      <pre>{texto}</pre>
    </main>
  );
}
