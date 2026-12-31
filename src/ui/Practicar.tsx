/**
 * Practicar contra el grupo de un amigo que no está (`docs/palomar.md`; el puente, en `platform/practicas.ts`): su
 * bloque en la hoja del amigo, con cómo le fue a él contra el tuyo, y el aviso al entrar en el juego.
 */
import { useEffect, useReducer, useState } from 'preact/hooks';
import type { GameState } from '../core/model';
import type { Pide } from '../duelo/DueloApp';
import { retrato } from '../duelo/EligeEquipo';
import { grupoDe, leeGrupoDuelo, quienesSon } from '../duelo/grupo';
import { leePelea, repasa, type Pelea } from '../duelo/pelea-guardada';
import { amigos, type Amigo } from '../platform/amigos';
import { practicas, type Recibida } from '../platform/practicas';
import { list, t } from '../textos';
import { Bloque } from './Bloque';
import { Portrait } from './Portrait';
import { cuandoFue } from './Visita';

/** Vuelve a pintar cuando cambia algo de las prácticas. */
export function usePracticas(): void {
  const [, pinta] = useReducer((n: number) => n + 1, 0);
  useEffect(() => practicas.oye(() => pinta(0)), []);
}

/** Con El Palomar conectado, deja en el puente su grupo de duelo, como esté. */
export function useGrupoFuera(online: boolean, game: { current: GameState }) {
  useEffect(() => {
    if (!online) return;
    const deja = (ya = false) => {
      if (!practicas.toca(ya) || !amigos.id) return;
      void practicas.deja(JSON.stringify(grupoDe(game.current, amigos.id)));
    };
    const seVa = () => document.hidden && deja(true);
    const id = setInterval(deja, 2000);
    document.addEventListener('visibilitychange', seVa);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', seVa);
    };
  }, [online]);
}

/** La pelea de esa práctica, si se puede volver a ver: solo si sale y acaba igual que entonces. */
function useRepeticion(x: Recibida | undefined): Pelea | null {
  const [pelea, setPelea] = useState<Pelea | null>(null);
  useEffect(() => {
    setPelea(null);
    if (!x) return;
    let vale = true;
    void practicas.pelea(x.id).then((texto) => {
      const p = texto ? leePelea(texto) : null;
      const d = vale && p && repasa(p);
      if (d && (d.fin!.gana === 'a') === x.gano) setPelea(p);
    });
    return () => void (vale = false);
  }, [x?.id, x?.t]);
  return pelea;
}

/** «Ayer. Ganó tu grupo, con dos en pie.» */
function comoFue({ t: ms, gano, vivos }: Recibida, nombre: string): string {
  const dia = cuandoFue(ms);
  return t('palomar.practica.fue', {
    cuando: dia[0]!.toUpperCase() + dia.slice(1),
    gana: !vivos ? 'nadie' : gano ? 'el' : 'tuyo',
    nombre,
    vivos,
  });
}

/** En la hoja del amigo: su grupo y «Practicar», si no está; y la última suya contra el tuyo. */
export function Practicar({
  amigo: a,
  puede,
  onDuelo,
}: {
  amigo: Amigo;
  /** Con la torre a nivel 3 y sin que esté. */
  puede: boolean;
  onDuelo: (p: Pide) => void;
}) {
  usePracticas();
  const con = amigos.conPracticas;
  useEffect(() => {
    if (puede && con) practicas.pide(a.id);
  }, [a.id, puede, con]);
  const x = practicas.recibida(a.id);
  useEffect(() => practicas.vista(a.id), [x?.t]);
  const pelea = useRepeticion(x);
  if (!puede && !x) return null;
  return (
    <Bloque icono="diana" titulo={t(puede ? 'palomar.practica.titulo' : 'palomar.practica.boton')}>
      {x && (
        <div class="palomar-lado palomar-nov">
          <span class="palomar-que">
            <b>{t('palomar.practica.aviso', { nombre: a.nombre })}</b>
            <small>{comoFue(x, a.nombre)}</small>
          </span>
          {pelea && (
            <button
              class="btn btn-wood"
              onClick={() => onDuelo({ que: 'repite', amigo: a, pelea })}
            >
              {t('palomar.practica.ver')}
            </button>
          )}
        </div>
      )}
      {puede && <SuGrupo amigo={a} onDuelo={onDuelo} />}
    </Bloque>
  );
}

function SuGrupo({ amigo: a, onDuelo }: { amigo: Amigo; onDuelo: (p: Pide) => void }) {
  const p = practicas.de(a.id);
  const grupo = p?.fase === 'hay' ? leeGrupoDuelo(p.texto) : null;
  const n = grupo ? practicas.vencido(a.id, quienesSon(grupo)) : 0;
  const why = grupo
    ? ''
    : !amigos.dentro || (p?.fase === 'no' && p.por === 'fallo')
      ? t('palomar.hoja.sin_red')
      : p?.fase === 'pide'
        ? t('palomar.practica.buscando')
        : t('palomar.practica.nada');
  return (
    <>
      <div class="palomar-lado">
        {grupo ? (
          <span class="palomar-que palomar-caras">
            {grupo.equipo.heroes.map((h, i) => (
              <Portrait key={i} {...retrato(h)} scale={1} alive={false} />
            ))}
          </span>
        ) : (
          <small role="status">{why}</small>
        )}
        <button
          class="btn btn-gold"
          disabled={!grupo}
          onClick={() => grupo && onDuelo({ que: 'grupo', amigo: a, grupo })}
        >
          {t('palomar.practica.boton')}
        </button>
      </div>
      {grupo && (
        <small>
          {t('palomar.practica.que')}{' '}
          {n > 0 && <b class="palomar-de">{t('duelo.practica.vencido', { n })}</b>}
        </small>
      )}
    </>
  );
}

/** Al entrar en el juego: quién ha practicado contra el suyo mientras no estaba; null si nadie. */
export function useAvisoPractica(onDuelo: (p: Pide) => void) {
  usePracticas();
  const hay = practicas.porVer;
  const uno = hay.length === 1 ? hay[0] : undefined;
  const pelea = useRepeticion(uno);
  if (!hay.length) return null;
  const nombre = (id: string) => amigos.lista.find((x) => x.id === id)!.nombre;
  const vale = () => practicas.vista();
  return (
    <div class="duelo-reto is-flota" role="status">
      <b>
        {uno
          ? t('palomar.practica.aviso', { nombre: nombre(uno.id) })
          : t('palomar.practica.varios')}
      </b>
      <span>
        {uno
          ? comoFue(uno, nombre(uno.id))
          : t('palomar.practica.varios_que', { quienes: list(hay.map((x) => nombre(x.id))) })}
      </span>
      <button class={`btn ${pelea ? 'btn-wood' : 'btn-gold'}`} onClick={vale}>
        {t('palomar.amistad.vale')}
      </button>
      {uno && pelea && (
        <button
          class="btn btn-gold"
          onClick={() => {
            const amigo = amigos.lista.find((x) => x.id === uno.id)!;
            vale();
            onDuelo({ que: 'repite', amigo, pelea });
          }}
        >
          {t('palomar.practica.ver_la')}
        </button>
      )}
    </div>
  );
}
