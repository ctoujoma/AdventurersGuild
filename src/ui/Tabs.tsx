import { help } from './HoldHelp';
import { Icon, type IconName } from './icons';
import { t } from '../textos';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: IconName;
  /** Cifra al lado (cuántos hay, «4/4»…). */
  count?: number | string;
  /** Cuántos hay de cuántos caben, debajo de la palabra y con su raya (sin `de`, solo cuántos). */
  tope?: { n: number; de?: number };
  /** Aviso rojo: algo pide atención en esa pestaña. */
  alert?: number;
  /** Explicación al mantener pulsado. */
  help?: string;
  /** Sin palabra, solo el icono (la palabra, para quien no lo ve). */
  mudo?: boolean;
}

interface Props<T extends string> {
  tabs: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
  label: string;
}

const sobra = (x: { n: number; de?: number }) => x.de !== undefined && x.n > x.de;

/** Pestañas de un panel: la misma forma en todos (icono, palabra y cifra). */
export function Tabs<T extends string>({ tabs, value, onChange, label }: Props<T>) {
  return (
    <div class="segs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          class={`seg ${tab.mudo ? 'is-mudo' : ''} ${tab.tope ? 'is-tope' : ''}`}
          {...(tab.mudo ? { 'aria-label': tab.label, title: tab.label } : {})}
          data-tut={`seg-${tab.id}`}
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          {...(tab.help ? help(tab.help) : {})}
        >
          {tab.icon && <Icon name={tab.icon} size={14} />}
          {!tab.mudo && <span>{tab.label}</span>}
          {tab.count !== undefined && <b class="seg-n">{tab.count}</b>}
          {tab.tope && (
            <>
              <b class={`seg-n ${sobra(tab.tope) ? 'is-over' : ''}`}>
                {tab.tope.n}
                {tab.tope.de !== undefined && `/${tab.tope.de}`}
              </b>
              {tab.tope.de !== undefined && (
                <span class="seg-bar" aria-hidden="true">
                  <i
                    style={{
                      width: `${Math.min(100, (100 * tab.tope.n) / Math.max(1, tab.tope.de))}%`,
                    }}
                  />
                </span>
              )}
            </>
          )}
          {!!tab.alert && (
            <span class="seg-alert" aria-label={t('barra.tabs.pendientes', { n: tab.alert })}>
              {tab.alert}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
