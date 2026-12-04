import { t } from '../textos';

/**
 * Lo que le queda a un trabajo en marcha, de 5 en 5 minutos («2 h 35 min», «20 min»): así se ve
 * enseguida que cambia al poner o quitar a alguien.
 */
export function timeLeft(h: number): string {
  const all = Math.max(5, Math.ceil((h * 60) / 5) * 5);
  const hh = Math.floor(all / 60);
  const mm = all % 60;
  if (!hh) return t('paneles.workshopinfo.tiempo_min', { m: mm });
  if (!mm) return t('paneles.workshopinfo.tiempo_h', { h: hh });
  return t('paneles.workshopinfo.tiempo_h_min', { h: hh, m: mm });
}
