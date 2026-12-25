import { Portrait } from './Portrait';
import { faustoLook, moodOf } from './Speaker';

/**
 * I8: una pantalla vacía con gracia: en vez del hueco, una línea de Fausto con su cara pequeña
 * (la que pone según lo que dice).
 */
export function EmptyNote({ text }: { text: string }) {
  return (
    <p class="panel-note empty-note">
      <span class="empty-note-face" aria-hidden="true">
        <Portrait look={faustoLook(moodOf(text))} scale={1} alive={false} />
      </span>
      <span>{text}</span>
    </p>
  );
}
