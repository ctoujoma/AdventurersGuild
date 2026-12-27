/** Los amigos en pantalla: la lista con quién está, el reto que llega y guardarse tras juntarse. */
import { useEffect, useReducer, useState } from 'preact/hooks';
import { MAX_AMIGOS } from '../../puente/buzon';
import { amigos, type Amigo, type Reto } from '../platform/amigos';
import { t } from '../textos';
import type { Partida } from './partida';

/** Se repinta cuando cambian. */
export function useAmigos(): void {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  useEffect(() => amigos.oye(() => pinta(0)), []);
}

export function ListaAmigos({ onReta }: { onReta: (a: Amigo) => void }) {
  useAmigos();
  const [quita, setQuita] = useState('');
  // Quien no puede tener amigos (un navegador sin lo necesario), que no los vea.
  if (!amigos.id) return null;
  const esta = (a: Amigo) => amigos.aqui.has(a.id);
  const lista = [...amigos.lista].sort(
    (a, b) => Number(esta(b)) - Number(esta(a)) || a.nombre.localeCompare(b.nombre),
  );
  return (
    <section class="duelo-amigos">
      <h2>{t('duelo.amigos.titulo')}</h2>
      {!lista.length && <p class="duelo-lema">{t('duelo.amigos.ninguno')}</p>}
      <ul>
        {lista.map((a) => (
          <li key={a.id} class={esta(a) ? 'is-aqui' : ''}>
            <span>
              <b>{a.nombre}</b>
              {a.casa && <small>{a.casa}</small>}
              <small>
                {!amigos.dentro
                  ? t('duelo.amigos.mirando')
                  : t(esta(a) ? 'duelo.amigos.esta' : 'duelo.amigos.no_esta')}
              </small>
            </span>
            <button
              class="btn btn-wood"
              aria-label={t('duelo.amigos.quita_de', { nombre: a.nombre })}
              onBlur={() => setQuita('')}
              onClick={() => (quita === a.id ? amigos.quita(a.id) : setQuita(a.id))}
            >
              {t(quita === a.id ? 'duelo.amigos.quita_seguro' : 'duelo.amigos.quita')}
            </button>
            <button
              class="btn btn-gold"
              aria-label={t('duelo.amigos.reta_a', { nombre: a.nombre })}
              disabled={!esta(a)}
              onClick={() => onReta(a)}
            >
              {t('duelo.amigos.reta')}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Un amigo te reta. `flota`: encima de la taberna. */
export function RetoLlega({ onAcepta, flota }: { onAcepta: (r: Reto) => void; flota?: boolean }) {
  useAmigos();
  const r = amigos.reto;
  if (!r) return null;
  return (
    <div class={`duelo-reto ${flota ? 'is-flota' : ''}`} role="alert">
      <b>{t('duelo.amigos.llega', { nombre: r.nombre })}</b>
      <button class="btn btn-wood" onClick={() => amigos.rechaza()}>
        {t('duelo.amigos.rechaza')}
      </button>
      <button
        class="btn btn-gold"
        onClick={() => {
          const x = amigos.coge();
          if (x) onAcepta(x);
        }}
      >
        {t('duelo.amigos.acepta')}
      </button>
    </div>
  );
}

/** Guardarse como amigos: hace falta que quieran los dos. */
export function OfreceAmistad({ partida: p }: { partida: Partida }) {
  useAmigos();
  const id = p.otroId;
  const nombre = p.otro;
  const [nuevo, setNuevo] = useState(false);
  const { yo, el } = p.amigar;
  const ya = amigos.esAmigo(id);
  useEffect(() => {
    if (!id) return;
    // Si ya estaba en la lista (y él no te tiene), basta con que él quiera.
    if (ya && el) p.amiga();
    if (yo && el && !ya) setNuevo(true);
    if (ya || (yo && el)) amigos.guarda({ id, nombre });
  }, [p, id, nombre, yo, el, ya]);
  if (!id || !amigos.id || (ya && !nuevo)) return null;
  if (ya)
    return (
      <p class="duelo-fin is-bien" role="status">
        {t('duelo.amigos.hecho', { nombre })}
      </p>
    );
  if (amigos.lleno) return <p class="duelo-lema">{t('duelo.amigos.llena', { max: MAX_AMIGOS })}</p>;
  return (
    <div class="duelo-reto">
      <b>
        {t(yo ? 'duelo.amigos.pedido' : el ? 'duelo.amigos.quiere' : 'duelo.amigos.guarda', {
          nombre,
        })}
      </b>
      {!yo && (
        <>
          <button class="btn btn-gold" onClick={() => p.amiga()}>
            {t(el ? 'duelo.amigos.acepta' : 'duelo.amigos.guarda_boton')}
          </button>
          <small>{t('duelo.amigos.guarda_que')}</small>
        </>
      )}
    </div>
  );
}
