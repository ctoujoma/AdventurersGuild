/**
 * Un bloque de las ventanas de El Palomar: una cosa que se puede hacer o mirar, con su icono y su nombre.
 * Dentro, lo suyo a la izquierda y su botón a la derecha (`palomar-lado`). Lo que se ajusta de vez en
 * cuando o se lee una vez, plegado (`Plegado`).
 */
import type { ComponentChildren } from 'preact';
import { Icon, type IconName } from './icons';

export function Bloque({
  icono,
  titulo,
  nota,
  aviso,
  children,
}: {
  icono: IconName;
  titulo: string;
  /** A la derecha del nombre: cómo está. */
  nota?: ComponentChildren;
  /** Espera algo de quien juega: con el filo dorado. */
  aviso?: boolean;
  children: ComponentChildren;
}) {
  return (
    <section class={`palomar-bloque ${aviso ? 'is-aviso' : ''}`}>
      <h3>
        <Icon name={icono} size={16} />
        <span>{titulo}</span>
        {nota && <small>{nota}</small>}
      </h3>
      {children}
    </section>
  );
}

export function Plegado({ titulo, children }: { titulo: string; children: ComponentChildren }) {
  return (
    <details class="palomar-mas set-fold">
      <summary>{titulo}</summary>
      <div>{children}</div>
    </details>
  );
}
