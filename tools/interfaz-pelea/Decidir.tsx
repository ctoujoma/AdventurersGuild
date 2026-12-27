/** La hoja para decidir: una respuesta por pregunta, su nota y copiar. */
import { useState } from 'preact/hooks';

const CLAVE = 'ojos-pelea-v1';
const PREGUNTAS: { id: string; p: string; mia: string; ops: [string, string][] }[] = [
  {
    id: 'freno',
    p: 'Sin conexión, cuando un jefe prepara un golpe que podéis parar',
    mia: 'suave',
    ops: [
      ['suave', 'Se frena dos segundos y la cámara se acerca un poco, como aquí'],
      ['poco', 'Que frene menos'],
      ['mas', 'Que frene más'],
      ['no', 'Sin freno, igual que en línea'],
    ],
  },
  {
    id: 'fila',
    p: 'Los botones',
    mia: 'fila',
    ops: [
      ['fila', 'En fila, a la misma altura y siempre a la vista'],
      ['sobre', 'Sobre cada héroe, solo cuando toca'],
    ],
  },
  {
    id: 'estilo',
    p: 'Cómo son los botones',
    mia: 'oscuro',
    ops: [
      ['color', 'Relleno de su color'],
      ['oscuro', 'Oscuro, con icono y borde de su color'],
      ['cara', 'La cara del héroe'],
      ['suelto', 'Solo el icono'],
      ['otro', 'Ninguno: lo explico en la nota'],
    ],
  },
  {
    id: 'tarde',
    p: 'Si la reacción que lo pararía aún recarga',
    mia: 'marca',
    ops: [
      ['marca', 'Una marca pequeña en su botón, con su arco'],
      ['grande', 'Que se vea más: el botón entero en ese color, apagado'],
      ['nada', 'Nada: solo se encienden los que pueden'],
    ],
  },
  {
    id: 'dos',
    p: 'Con dos especiales listos (nivel 15)',
    mia: 'una',
    ops: [
      ['una', 'Un botón con un «2»: lanzas uno y aparece el otro'],
      ['elige', 'Quiero poder elegir cuál sale'],
    ],
  },
  {
    id: 'dejar',
    p: 'Al dejar el dedo sobre un héroe',
    mia: 'para',
    ops: [
      ['para', 'Sale su ficha y, sin conexión, la pelea espera'],
      ['sigue', 'Sale su ficha y la pelea sigue'],
      ['nada', 'Nada: lo que lleva se mira solo al pausar'],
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
      ['pausa', 'Solo al pausar'],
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
    'Los ojos en la pelea: tocar en la escena',
    ...PREGUNTAS.map(
      (q) => `${q.p}: ${q.ops.find((o) => o[0] === (st[q.id] ?? q.mia))![1]}${nota(q.id)}`,
    ),
    ...(st['n-mas']?.trim() ? [`Algo más: ${st['n-mas'].trim()}`] : []),
  ].join('\n');
  return (
    <main class="mq-hoja">
      <h1>Afinar «Tocar en la escena»</h1>
      <p>
        Pruébala antes con el dedo, en el móvil. Los dibujos, los avisos y las recargas son los del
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
