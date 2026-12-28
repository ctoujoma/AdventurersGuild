/** La hoja para decidir: una respuesta por pregunta, su nota y copiar. */
import { useState } from 'preact/hooks';

/** El guardado de verdad del navegador (el del juego, aquí, va en memoria: ver `index.html`). */
const guarda = (window as unknown as { __guarda: Storage }).__guarda;
const CLAVE = 'asaltos-escena-v1';
const PREGUNTAS: { id: string; p: string; mia: string; ops: [string, string][] }[] = [
  {
    id: 'donde',
    p: 'Los botones de los héroes',
    mia: 'grupo',
    ops: [
      ['grupo', 'Bajo los pies, una fila por sala («Por salas»)'],
      ['abajo', 'Todos en una fila abajo, siempre en el mismo sitio («Abajo»)'],
      ['hoy', 'Como hoy, con las tarjetas'],
    ],
  },
  {
    id: 'fuera',
    p: 'Los que están en salas que no se ven',
    mia: 'borde',
    ops: [
      [
        'borde',
        'Al borde, con el nombre de su sala: puedes lanzar desde ahí o tocar el nombre para verla',
      ],
      ['nombre', 'Solo el nombre de la sala y si alguien está listo; para mandarles, hay que ir'],
      ['nada', 'Nada: solo mandas a los que ves'],
    ],
  },
  {
    id: 'bandidos',
    p: 'Las fichas de los bandidos de arriba',
    mia: 'cuenta',
    ops: [
      ['cuenta', 'Fuera: basta con cuántos quedan en pie, y la vida sobre su cabeza'],
      ['jefe', 'Solo la del cabecilla'],
      ['todas', 'Todas, como hoy'],
    ],
  },
  {
    id: 'freno',
    p: 'Cuando el cabecilla prepara un golpe que podéis parar',
    mia: 'si',
    ops: [
      ['si', 'Se frena dos segundos, como con los jefes'],
      ['todos', 'Que frene con cualquier bandido'],
      ['no', 'Sin freno'],
    ],
  },
  {
    id: 'camara',
    p: 'El cartel «La cámara sigue la pelea»',
    mia: 'suelta',
    ops: [
      ['suelta', 'Solo sale un botón para volver cuando has movido tú la vista'],
      ['hoy', 'Siempre a la vista, como hoy'],
    ],
  },
];

export function Decidir() {
  const [st, setSt] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(guarda.getItem(CLAVE) ?? '{}') as Record<string, string>;
    } catch {
      return {};
    }
  });
  const [estado, setEstado] = useState('');
  const pon = (k: string, v: string) => {
    const n = { ...st, [k]: v };
    setSt(n);
    try {
      guarda.setItem(CLAVE, JSON.stringify(n));
    } catch {
      // Sin guardado en este navegador: se copia igual.
    }
  };
  const nota = (id: string) => {
    const n = (st[`n-${id}`] ?? '').trim();
    return n ? ` · nota: ${n}` : '';
  };
  const texto = [
    'Los asaltos, en la escena',
    ...PREGUNTAS.map(
      (q) => `${q.p}: ${q.ops.find((o) => o[0] === (st[q.id] ?? q.mia))![1]}${nota(q.id)}`,
    ),
    ...(st['n-mas']?.trim() ? [`Algo más: ${st['n-mas'].trim()}`] : []),
  ].join('\n');
  return (
    <main class="mq-hoja">
      <h1>Decidir los mandos del asalto</h1>
      <p>Juega antes un asalto con cada versión. Viene marcada mi propuesta.</p>
      {PREGUNTAS.map((q) => (
        <fieldset key={q.id}>
          <legend>{q.p}</legend>
          {q.ops.map(([v, n]) => (
            <label key={v}>
              <input
                type="radio"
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
          rows={3}
          aria-label="Algo más"
          placeholder="Nota"
          value={st['n-mas'] ?? ''}
          onInput={(e) => pon('n-mas', e.currentTarget.value)}
        />
      </fieldset>
      <button
        class="mq-ya"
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
