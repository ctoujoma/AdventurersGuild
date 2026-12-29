/** La guía para releer: con el aspecto de «Repetir tutoriales» (`ui/GuideCards.tsx`). */
import { useState } from 'preact/hooks';
import { FAMILY_HEX } from '../../src/art/intenciones';
import lineas from '../../src/assets/novedades/acechadores-manada.jpg';
import asaltos from '../../src/assets/novedades/bandas-salto.jpg';
import ficha from '../../src/assets/novedades/escena-ficha.jpg';
import parar from '../../src/assets/novedades/escena-parar.jpg';
import tocar from '../../src/assets/novedades/escena-tocar.jpg';
import auto from './fotos/auto.jpg';
import blanco from './fotos/blanco.jpg';
import { COLORES, TARJETAS } from './guion';

const FOTOS: Record<string, string> = { blanco, tocar, parar, ficha, lineas, auto, asaltos };

export function Guia({ onEnsaya }: { onEnsaya: () => void }) {
  const [i, setI] = useState(0);
  const c = TARJETAS[i]!;
  const ultima = i === TARJETAS.length - 1;
  return (
    <div class="tu-guia">
      <article class="guide" aria-label="Guía: el combate">
        <header class="guide-head">
          <b>Guía: el combate</b>
        </header>
        {FOTOS[c.id] ? (
          <img class="tu-foto" src={FOTOS[c.id]} alt={c.titulo} />
        ) : (
          <ul class="tu-colores">
            {COLORES.map((x) => (
              <li key={x.c}>
                <i style={{ background: FAMILY_HEX[x.c] }} />
                <span>
                  <b>{x.c[0]!.toUpperCase() + x.c.slice(1)}</b>
                  {x.que}
                </span>
              </li>
            ))}
          </ul>
        )}
        <h4 class="guide-title">
          <small>{`Paso ${i + 1} de ${TARJETAS.length}`}</small> {c.titulo}
        </h4>
        <p class="guide-text">{c.texto}</p>
        <footer class="guide-foot">
          <button class="btn btn-wood" disabled={i === 0} onClick={() => setI(i - 1)}>
            Atrás
          </button>
          <span class="guide-dots" aria-hidden="true">
            {TARJETAS.map((x, k) => (
              <i key={x.id} class={k === i ? 'on' : ''} />
            ))}
          </span>
          <button class="btn btn-gold" onClick={() => (ultima ? onEnsaya() : setI(i + 1))}>
            {ultima ? 'Entrenar' : 'Sigue'}
          </button>
        </footer>
      </article>
    </div>
  );
}
