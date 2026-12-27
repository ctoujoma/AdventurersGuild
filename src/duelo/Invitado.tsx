/** Quien abre el enlace de un duelo sin poder jugarlo: qué es El Palomar y lo que le falta. */
import type { GameState } from '../core/model';
import { palomarDe, palomarVeto } from '../core/palomar';
import { t } from '../textos';
import './duelo.css';

export function Invitado({ partida }: { partida: GameState | null }) {
  const reparado = !!partida && palomarDe(partida).nivel > 0;
  const falta = partida && !reparado ? palomarVeto(partida) : null;
  return (
    <main class="duelo">
      <header class="duelo-cab">
        <h1>{t('palomar.invitado.titulo')}</h1>
      </header>
      <p>{t(reparado ? 'palomar.invitado.cerrado' : 'palomar.invitado.que')}</p>
      {!partida && <p class="duelo-lema">{t('palomar.invitado.sin_partida')}</p>}
      {falta && <p class="duelo-lema">{falta}</p>}
      <div class="duelo-botones">
        <a class="btn btn-gold" href="../">
          {t('palomar.invitado.va')}
        </a>
      </div>
    </main>
  );
}
