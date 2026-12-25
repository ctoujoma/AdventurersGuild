/** Encontrarse por el puente: escribir las cinco letras, y la espera en la sala. */
import { useState } from 'preact/hooks';
import { LARGO } from '../../puente/codigo';
import type { PorPuente } from '../platform/puente';
import { t } from '../textos';
import { copia, enlaceDe } from './Codigo';

export function EntraSala({ onEntra }: { onEntra: (texto: string) => void }) {
  const [texto, setTexto] = useState('');
  return (
    <form
      class="duelo-codigo"
      onSubmit={(e) => {
        e.preventDefault();
        onEntra(texto);
      }}
    >
      <h2>{t('duelo.puente.escribe')}</h2>
      <input
        class="duelo-letras"
        value={texto}
        aria-label={t('duelo.puente.escribe')}
        autocomplete="off"
        autocapitalize="characters"
        spellcheck={false}
        ref={(x) => x?.focus()}
        onInput={(e) => setTexto(e.currentTarget.value)}
      />
      <div class="duelo-botones">
        <button class="btn btn-gold" type="submit" disabled={texto.trim().length < LARGO}>
          {t('duelo.puente.entra')}
        </button>
      </div>
    </form>
  );
}

export function EsperaSala({
  e,
  yo,
  onOtra,
  onLargos,
}: {
  e: PorPuente;
  yo: 'a' | 'b';
  onOtra: () => void;
  onLargos: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const enlace = e.codigo ? enlaceDe(e.codigo) : null;
  const roto = e.estado === 'roto';
  const a = e.aviso;
  const dice =
    a === 'espera' && !roto
      ? t(yo === 'a' ? 'duelo.puente.espera_a' : 'duelo.puente.espera_b')
      : roto && (a === 'espera' || a === 'juntando' || a === 'llamando')
        ? t('duelo.puente.se_fue')
        : t(`duelo.puente.${a as Exclude<typeof a, 'espera'>}`);
  return (
    <section class="duelo-codigo">
      {yo === 'a' && !roto && e.codigo && (
        <>
          <h2>{t('duelo.puente.di')}</h2>
          <output class="duelo-letras" aria-label={[...e.codigo].join(' ')}>
            {e.codigo}
          </output>
          <div class="duelo-botones">
            <button
              class="btn btn-gold"
              onClick={() =>
                void copia(enlace ?? e.codigo).then(() => {
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2000);
                })
              }
            >
              {copiado
                ? t('duelo.conecta.copiado')
                : t(enlace ? 'duelo.puente.enlace' : 'duelo.conecta.copia')}
            </button>
            {'share' in navigator && (
              <button
                class="btn btn-wood"
                onClick={() => void navigator.share({ text: enlace ?? e.codigo }).catch(() => {})}
              >
                {t('duelo.conecta.comparte')}
              </button>
            )}
          </div>
        </>
      )}
      <p class={roto ? 'duelo-mal' : 'duelo-lema'} role={roto ? 'alert' : 'status'}>
        {dice}
      </p>
      {roto && (
        <div class="duelo-botones">
          <button class="btn btn-gold" onClick={onOtra}>
            {t(yo === 'a' ? 'duelo.puente.otra' : 'duelo.puente.otro')}
          </button>
          {a === 'red' && (
            <button class="btn btn-wood" onClick={onLargos}>
              {t('duelo.puente.largos')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
