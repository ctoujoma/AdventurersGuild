/** La hoja para decidir: una respuesta por pregunta, su nota y copiar. */
import { useState } from 'preact/hooks';

const CLAVE = 'ojos-pelea-v1';
const PREGUNTAS: { id: string; p: string; mia: string; ops: [string, string][] }[] = [
  {
    id: 'camino',
    p: '¿Con cuál seguimos?',
    mia: 'mezcla',
    ops: [
      ['mezcla', 'La 1, con el freno de la 3 solo en los golpes más fuertes'],
      ['tocar', '1. Tocar en la escena, sin más'],
      ['pulgares', '2. Dos botones para los pulgares'],
      ['momentos', '3. Momentos clave'],
      ['hoy', 'Ninguna: como hoy'],
    ],
  },
  {
    id: 'especiales',
    p: 'Los especiales, ¿quién los lanza?',
    mia: 'mano',
    ops: [
      ['mano', 'Tú, tocando al héroe'],
      ['solos', 'Salen solos: tú solo reaccionas'],
      ['ajuste', 'Lo elige cada jugador'],
    ],
  },
  {
    id: 'vidas',
    p: 'Las vidas del grupo',
    mia: 'escena',
    ops: [
      ['escena', 'Bajo cada héroe, en la escena'],
      ['tira', 'En una tira fina abajo'],
    ],
  },
  {
    id: 'nadie',
    p: 'Si nadie puede parar un ataque, su aviso',
    mia: 'apagado',
    ops: [
      ['apagado', 'Sale más pequeño y apagado'],
      ['igual', 'Sale igual que los demás'],
      ['nada', 'No sale'],
    ],
  },
  {
    id: 'nombre',
    p: 'El nombre del ataque bajo el aviso',
    mia: 'si',
    ops: [
      ['si', 'Siempre'],
      ['nuevos', 'Solo las primeras veces que lo ves'],
      ['no', 'Nunca: basta el icono y el color'],
    ],
  },
  {
    id: 'tarjetas',
    p: 'Las tarjetas de hoy, con todos los detalles',
    mia: 'pausa',
    ops: [
      ['pausa', 'Al pausar o al dejar el dedo sobre un héroe'],
      ['fuera', 'Fuera del todo'],
      ['ajuste', 'Quien las quiera, en Ajustes'],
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
    'Los ojos en la pelea',
    ...PREGUNTAS.map(
      (q) => `${q.p}: ${q.ops.find((o) => o[0] === (st[q.id] ?? q.mia))![1]}${nota(q.id)}`,
    ),
    ...(st['n-mas']?.trim() ? [`Algo más: ${st['n-mas'].trim()}`] : []),
  ].join('\n');
  return (
    <main class="mq-hoja">
      <h1>¿Qué te ha parecido?</h1>
      <p>
        Pruébalas antes con el dedo, en el móvil. Los dibujos, los avisos y las recargas son los del
        juego; lo nuevo es solo cómo se manda. Viene marcada mi propuesta.
      </p>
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
