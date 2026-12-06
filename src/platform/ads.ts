/**
 * Anuncios con premio (el que cubre un pago a Merlo). Hoy no hay ninguno de verdad: la interfaz
 * enseña uno simulado (`ui/FakeAd.tsx`). La app de Android conectará aquí el suyo con
 * `setAdProvider` (que resuelva `true` si se ha visto entero) y la interfaz lo usará sin más.
 */
export type AdProvider = () => Promise<boolean>;

let provider: AdProvider | null = null;

/** Conecta los anuncios de verdad (la app); sin él, se simulan. */
export function setAdProvider(p: AdProvider | null): void {
  provider = p;
}

/** El anuncio de verdad, si lo hay; `null` = que la interfaz enseñe el simulado. */
export function realAd(): Promise<boolean> | null {
  return provider ? provider() : null;
}

/** Lo que dura el anuncio simulado (segundos). */
export const FAKE_AD_SECONDS = 5;
