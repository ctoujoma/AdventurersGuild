/** La hoja para decidir: una respuesta por pregunta, su nota y copiar. */
import { useState } from 'preact/hooks';

const CLAVE = 'tutorial-combate-v2';
const PREGUNTAS: { id: string; p: string; mia: string; ops: [string, string][] }[] = [
  {
    id: 'muneco',
    p: 'El rival: muñecos de paja con ruedas, que giran y pegan con un saco',
    mia: 'si',
    ops: [
      ['si', 'Me gustan: que se dibujen bien para el juego'],
      ['asi', 'Valen tal como están aquí'],
      ['otro', 'Otro rival (dilo en la nota)'],
    ],
  },
  {
    id: 'sitio',
    p: 'El sitio',
    mia: 'prado',
    ops: [
      ['prado', 'El prado de detrás de la taberna, como aquí'],
      ['taberna', 'Con la taberna a la vista al fondo (hay que dibujarla)'],
    ],
  },
  {
    id: 'grupo',
    p: 'Quién entrena',
    mia: 'amigos',
    ops: [
      ['amigos', 'Tres amigos de Fausto, y él lo dice al empezar'],
      ['tuyos', 'Los tuyos si pueden parar el golpe; si no, los amigos de Fausto'],
    ],
  },
  {
    id: 'fausto',
    p: 'Lo que dice Fausto',
    mia: 'valen',
    ops: [
      ['valen', 'Vale'],
      ['cambia', 'Cambiaría algo (di qué en la nota)'],
    ],
  },
  {
    id: 'avisos',
    p: 'A quien ya juega, cuando salga la Beta para todos',
    mia: 'uno',
    ops: [
      [
        'uno',
        'Un solo aviso del combate nuevo que invita a entrenar; el resto, en la Guía del gremio',
      ],
      ['todos', 'Todos los avisos del combate, uno a uno, como hasta ahora'],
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
    'El entrenamiento',
    ...PREGUNTAS.map(
      (q) => `${q.p}: ${q.ops.find((o) => o[0] === (st[q.id] ?? q.mia))![1]}${nota(q.id)}`,
    ),
    ...(st['n-mas']?.trim() ? [`Algo más: ${st['n-mas'].trim()}`] : []),
  ].join('\n');
  return (
    <main class="mq-hoja">
      <h1>Decidir el entrenamiento</h1>
      <p>Juega antes el entrenamiento. Viene marcada mi propuesta.</p>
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
