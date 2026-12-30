// Dentro de la página: pinta una nota del cuaderno con las piezas del juego (la cara de Fausto y su papel), letra a letra.
import { render } from 'preact';
import { faustoLook, Speaker, type Mood } from '../../../../src/ui/Speaker';

const nota = (el: HTMLElement, o: { texto: string; cara: Mood; ancho: number }) => {
  render(
    <aside class="notebook has-speaker nota-t" style={{ width: `${o.ancho}px` }}>
      <Speaker look={faustoLook(o.cara)} name="Fausto" charcoal />
      <p class="nota-p">
        {[...o.texto].map((c, i) => (
          <i key={i}>{c === '\n' ? <br /> : c}</i>
        ))}
      </p>
    </aside>,
    el,
  );
};
Object.assign(window, { __nota: nota });
