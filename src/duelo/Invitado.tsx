/** Quien abre el enlace de un duelo sin poder jugarlo: quién invita, qué es El Palomar y lo que le falta. */
import { useEffect } from 'preact/hooks';
import { escribeFijo } from '../../puente/codigo';
import type { GameState } from '../core/model';
import { palomarDe, palomarVeto } from '../core/palomar';
import { amigos } from '../platform/amigos';
import type { Invitacion } from '../platform/invitacion';
import { t } from '../textos';
import './duelo.css';

export function Invitado({ partida, de }: { partida: GameState | null; de: Invitacion | null }) {
  const reparado = !!partida && palomarDe(partida).nivel > 0;
  const falta = partida && !reparado ? palomarVeto(partida) : null;
  // Se guarda hasta que tenga la torre. (Que hace falta, ya lo lee aquí.)
  useEffect(() => {
    if (de) amigos.ponInvita({ ...de, vista: 1 });
  }, [de]);
  return (
    <main class="duelo">
      <header class="duelo-cab">
        <h1>
          {de?.nombre
            ? t('duelo.puente.invita', { nombre: de.nombre })
            : t('palomar.invitado.titulo')}
        </h1>
      </header>
      <p>
        {reparado
          ? t('palomar.invitado.cerrado')
          : de?.nombre
            ? t('palomar.invitado.guarda', { nombre: de.nombre, codigo: !!de.codigo })
            : t('palomar.invitado.que')}
      </p>
      {!partida && <p class="duelo-lema">{t('palomar.invitado.sin_partida')}</p>}
      {falta && <p class="duelo-lema">{falta}</p>}
      {!partida && de?.codigo && (
        <p class="duelo-lema">{t('palomar.invitado.codigo', { codigo: escribeFijo(de.codigo) })}</p>
      )}
      <div class="duelo-botones">
        <a class="btn btn-gold" href="../">
          {t('palomar.invitado.va')}
        </a>
      </div>
    </main>
  );
}
