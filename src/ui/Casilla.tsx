/** PRUEBA: tres maneras de resumir una pieza en la ficha. */
import type { IconId } from '../art/intenciones';
import { ARMAS } from '../core/armas';
import { piezaDa, type Cifra } from '../core/fichaVista';
import type { Item } from '../core/model';
import { numero, t } from '../textos';
import { ArmaDibujo, TipoIcon, type armaVista } from './armaVista';
import { chapasPelea } from './fichaCombate';
import { Icon } from './icons';
import { ItemImage, itemProps } from './ItemImage';
import { PixIcon } from './PixIcon';

const IC: Partial<Record<Cifra, [IconId, string]>> = {
  atk: ['golpe', '#e43b44'],
  def: ['barrera', '#5a6988'],
  max: ['curar', '#3e8948'],
  crit: ['certero', '#be4a2f'],
  mind: ['conjuro', '#68386c'],
  dodge: ['esquivar', '#124e89'],
};
export function Casilla({
  it,
  av,
}: {
  it?: Item | undefined;
  av: ReturnType<typeof armaVista> | null;
}) {
  const v = ((globalThis as any).__v ?? 'a') as 'a' | 'b' | 'c';
  const tipo = av && ARMAS[av.arma].tipo;
  const da = it ? piezaDa(it) : {};
  return (
    <>
      {it?.perk && (
        <span class="item-perk">
          <Icon name="star" size={12} />
        </span>
      )}
      {it?.plus ? <b class="item-plus">+{it.plus}</b> : null}
      {tipo && <TipoIcon tipo={tipo} size={14} />}
      {it ? (
        <ItemImage {...itemProps(it)} scale={v === 'a' ? 2 : 3} />
      ) : (
        <ArmaDibujo arma={av!.arma} scale={v === 'a' ? 2 : 3} />
      )}
      {v === 'a' && (
        <span class="item-chips">
          {it ? (
            chapasPelea(it).map((c, i) => (
              <span key={c.k} class={`item-chip chapa-${c.k} ${i ? '' : 'is-main'}`}>
                {c.texto}
              </span>
            ))
          ) : (
            <span class="item-chip">{t('ficha.arma.serie').toUpperCase()}</span>
          )}
        </span>
      )}
      {v === 'b' && it && (
        <span class="gc-nums">
          {(Object.keys(IC) as Cifra[])
            .filter((k) => (da[k] ?? 0) > 0.05 || (k === 'mind' && da[k]))
            .slice(0, 2)
            .map((k) => (
              <span key={k}>
                <PixIcon id={IC[k]![0]} color={IC[k]![1]} size={14} />
                {numero(
                  k === 'mind' || k === 'crit' || k === 'dodge' ? da[k]! * 100 : da[k]!,
                  k === 'max' ? 0 : k === 'atk' || k === 'def' ? 1 : 0,
                )}
                {k === 'mind' || k === 'crit' || k === 'dodge' ? '%' : ''}
              </span>
            ))}
        </span>
      )}
    </>
  );
}
