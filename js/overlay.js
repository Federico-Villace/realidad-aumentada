/**
 * EL PUNTO CLAVE DE TODO ESTE PROYECTO.
 *
 * El texto NO va dentro de la escena 3D. Un <a-text> es una textura pegada al
 * marcador: hereda su perspectiva, se inclina, se achica y se deforma. Ademas
 * desaparece apenas movés el papel.
 *
 * Aca el texto es HTML comun, en un panel fijo por encima del canvas:
 *   - nitido a cualquier distancia (no es una textura, es tipografia del sistema)
 *   - del tamaño que vos quieras, con CSS
 *   - siempre en la misma posicion de la pantalla
 *   - accesible y seleccionable
 *
 * Los eventos markerFound / markerLost de AR.js solo deciden QUE mostrar.
 */
import { GRUPOS, CURIOSIDADES } from './scene.js';

const MS_ROTACION = 5000;

/** Que panel corresponde a cada marcador. La clave es el id del <a-marker>. */
const PANELES = {
  portada: {
    kicker: 'Portada',
    titulo: 'Explorando el Sistema Solar',
    lineas: ['Apuntá la cámara a cada página del libro para ver los planetas en 3D.'],
  },
  sol: {
    kicker: 'Nuestra estrella',
    titulo: 'El Sol',
    lineas: [
      'Concentra el 99,86 % de la masa del sistema solar.',
      'En su núcleo la temperatura llega a 15 millones de grados.',
      'Su luz tarda 8 minutos y 20 segundos en llegar hasta acá.',
    ],
  },
  rocosos: grupoAPanel('rocosos', 'Grupo 1'),
  gaseosos: grupoAPanel('gaseosos', 'Grupo 2'),
  curiosidades: {
    kicker: 'Curiosidades',
    titulo: 'Datos para no creer',
    lineas: CURIOSIDADES.map((c) => `${c.titulo}: ${c.texto}`),
  },
};

function grupoAPanel(clave, kicker) {
  const g = GRUPOS[clave];
  return {
    kicker,
    titulo: g.titulo,
    lineas: [g.bajada, ...g.cuerpos.map((c) => `${c.nombre}: ${c.dato}`)],
    chips: g.cuerpos.map((c) => ({ nombre: c.nombre, color: c.base })),
  };
}

class Hud {
  constructor(raiz) {
    this.raiz = raiz;
    this.kicker = raiz.querySelector('.hud__kicker');
    this.titulo = raiz.querySelector('.hud__titulo');
    this.texto = raiz.querySelector('.hud__texto');
    this.chips = raiz.querySelector('.hud__chips');
    this.timer = null;
  }

  mostrar(panel) {
    clearInterval(this.timer);
    this.kicker.textContent = panel.kicker;
    this.titulo.textContent = panel.titulo;

    this.chips.replaceChildren(
      ...(panel.chips ?? []).map(({ nombre, color }) => {
        const li = document.createElement('li');
        li.className = 'hud__chip';
        li.style.setProperty('--punto', color);
        li.textContent = nombre;
        return li;
      }),
    );

    let i = 0;
    const pintar = () => {
      this.texto.textContent = panel.lineas[i % panel.lineas.length];
      this.texto.animate(
        [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, easing: 'ease-out' },
      );
      i++;
    };
    pintar();
    if (panel.lineas.length > 1) this.timer = setInterval(pintar, MS_ROTACION);

    this.raiz.hidden = false;
    this.raiz.dataset.visible = 'si';
  }

  ocultar() {
    clearInterval(this.timer);
    this.raiz.dataset.visible = 'no';
    this.raiz.hidden = true;
  }
}

function iniciar() {
  const hud = new Hud(document.getElementById('hud'));
  const pista = document.getElementById('pista');
  const cargando = document.getElementById('cargando');

  // Varios marcadores pueden estar a la vista: mandamos el ultimo encontrado.
  const visibles = [];
  const sincronizar = () => {
    const activo = visibles.at(-1);
    if (activo && PANELES[activo]) {
      hud.mostrar(PANELES[activo]);
      pista.dataset.visible = 'no';
    } else {
      hud.ocultar();
      pista.dataset.visible = 'si';
    }
  };

  document.querySelectorAll('a-marker').forEach((marcador) => {
    const id = marcador.id;
    marcador.addEventListener('markerFound', () => {
      if (!visibles.includes(id)) visibles.push(id);
      sincronizar();
    });
    marcador.addEventListener('markerLost', () => {
      const i = visibles.indexOf(id);
      if (i !== -1) visibles.splice(i, 1);
      sincronizar();
    });
  });

  const escena = document.querySelector('a-scene');
  const listo = () => { cargando.dataset.visible = 'no'; pista.dataset.visible = 'si'; };
  escena.hasLoaded ? listo() : escena.addEventListener('loaded', listo);
  sincronizar();
}

document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', iniciar)
  : iniciar();
