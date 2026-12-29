/** Encontrarse por el puente: escribir las cinco letras, y la espera en la sala. */
import { useState } from 'preact/hooks';
import { LARGO } from '../../puente/codigo';
import type { PorNo } from '../../puente/buzon';
import type { Amigo } from '../platform/amigos';
import type { PorPuente } from '../platform/puente';
import { t } from '../textos';
import { escribeInvitacion, type Invitacion } from '../platform/invitacion';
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

/** Ha llegado tarde: la sala del enlace ya no está. */
export const tardia = (e: PorPuente): boolean =>
  e.estado === 'roto' && (e.aviso === 'vacia' || e.aviso === 'caduca');

export function EsperaSala({
  e,
  yo,
  soy = { nombre: '', codigo: '' },
  de,
  reta,
  no,
  vuelan,
  acepta,
  onOtra,
  onLargos,
  onRetira,
}: {
  e: PorPuente;
  yo: 'a' | 'b';
  /** Quien invita: su nombre y su código de amistad, que van en el enlace. */
  soy?: { nombre: string; codigo: string };
  /** De quién es el enlace con el que ha entrado. */
  de?: Invitacion | undefined;
  /** El amigo al que se ha retado (sin código que dictar), y por qué no viene. */
  reta?: Amigo | undefined;
  no?: PorNo | undefined;
  /** Viendo El Palomar: cuántas palomas han salido, quién ha aceptado y cómo dejarlo. */
  vuelan?: number;
  acepta?: string | undefined;
  onOtra: () => void;
  onLargos: () => void;
  onRetira?: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  const enlace = e.codigo ? enlaceDe(escribeInvitacion(e.codigo, soy.nombre, soy.codigo)) : null;
  const roto = e.estado === 'roto';
  const a = e.aviso;
  const tarde = !!de?.nombre && tardia(e);
  const nombre = reta?.nombre ?? '';
  const dice = acepta
    ? t('duelo.amigos.acepto', { nombre: acepta })
    : reta && no && !roto && a !== 'juntando'
      ? t(`duelo.amigos.${no}`, { nombre })
      : reta && a === 'espera' && !roto
        ? vuelan
          ? t('duelo.amigos.vuela', { nombre, n: vuelan })
          : t('duelo.amigos.retado', { nombre })
        : a === 'espera' && !roto
          ? t(yo === 'a' ? 'duelo.puente.espera_a' : 'duelo.puente.espera_b')
          : roto && (a === 'espera' || a === 'juntando' || a === 'llamando')
            ? t('duelo.puente.se_fue')
            : tarde
              ? t('duelo.puente.tarde', { nombre: de.nombre!, guarda: !!de.codigo })
              : t(`duelo.puente.${a as Exclude<typeof a, 'espera'>}`);
  return (
    <section class="duelo-codigo">
      {reta && <h2>{t('duelo.amigos.reto_a', { nombre })}</h2>}
      {yo === 'a' && !reta && !roto && e.codigo && (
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
                onClick={() =>
                  void navigator
                    .share({
                      text:
                        enlace && soy.nombre
                          ? t('duelo.puente.comparte', { nombre: soy.nombre, enlace })
                          : (enlace ?? e.codigo),
                    })
                    .catch(() => {})
                }
              >
                {t('duelo.conecta.comparte')}
              </button>
            )}
          </div>
          {enlace && soy.nombre && (
            <small>{t('duelo.puente.enlace_dice', { codigo: !!soy.codigo })}</small>
          )}
        </>
      )}
      {e.renovado && !reta && !roto && <p class="duelo-lema">{t('duelo.puente.renovado')}</p>}
      <p class={roto && !tarde ? 'duelo-mal' : 'duelo-lema'} role={roto ? 'alert' : 'status'}>
        {dice}
      </p>
      {(roto || no || onRetira) && !acepta && (
        <div class="duelo-botones">
          {onRetira && (
            <button class="btn btn-wood" onClick={onRetira}>
              {t(roto || no ? 'duelo.menu.volver' : 'duelo.amigos.retira')}
            </button>
          )}
          {(roto || no) && (
            <button class={`btn ${tarde ? 'btn-wood' : 'btn-gold'}`} onClick={onOtra}>
              {t(
                reta
                  ? 'duelo.amigos.otra_vez'
                  : yo === 'a'
                    ? 'duelo.puente.otra'
                    : 'duelo.puente.otro',
              )}
            </button>
          )}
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
