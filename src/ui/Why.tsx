/**
 * V3: un solo «apagado». Un botón que no se puede usar por algo lleva `{...apagado(why)}`: se
 * apaga, y con candado si hay motivo; el motivo va debajo, en una línea, con `<Why>`.
 */
export const apagado = (why: string | null | undefined | false) => ({
  disabled: !!why,
  'data-why': why ? '' : undefined,
});

/** El motivo de un botón apagado, en letra normal, debajo de él. */
export function Why({
  why,
  class: cls,
}: {
  why: string | null | undefined | false;
  class?: string;
}) {
  return why ? <small class={`why ${cls ?? ''}`}>{why}</small> : null;
}
