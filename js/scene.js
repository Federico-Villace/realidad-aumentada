/**
 * Construye el contenido 3D de cada marcador A PARTIR de js/data.js.
 * Nada de posiciones escritas a mano: se derivan del radio (ver layoutRow).
 */
import { GRUPOS, layoutRow, CURIOSIDADES } from './data.js';

/**
 * POR QUE GENERAMOS HTML Y NO createElement + setAttribute.
 *
 * `material` y `geometry` tienen SCHEMA DINAMICO: que `roughness` o `detail`
 * existan depende de `shader` y de `primitive`. A-Frame resuelve ese schema
 * cuando el componente se inicializa, y la inicializacion de una entidad es
 * ASINCRONA respecto de appendChild. Si seteas los atributos por JS antes de
 * eso, A-Frame te llena la consola de "Unknown property `roughness`".
 *
 * Escribiendo el marcado de una, A-Frame lo parsea igual que al HTML
 * declarativo del index: el schema se resuelve primero y despues se leen los
 * atributos. Cero warnings, y ademas es un solo reflow en vez de cuarenta.
 */
const attrs = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}="${String(v).replaceAll('"', '&quot;')}"`)
    .join(' ');

const tag = (nombre, o = {}, hijos = '') => `<${nombre} ${attrs(o)}>${hijos}</${nombre}>`;

const semilla = (id) => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

const giroY = (segundos, sentido = 1) =>
  `property: rotation; from: 0 0 0; to: 0 ${360 * sentido} 0; ` +
  `dur: ${Math.round(segundos * 1000)}; loop: true; easing: linear`;

const skin = (base, acento, estilo, seed) =>
  `base: ${base}; acento: ${acento}; estilo: ${estilo}; seed: ${seed}`;

/** Los anillos se dibujan como bandas concentricas: se lee mucho mejor que un aro plano. */
function anillos({ radio, anillo }) {
  const { interior, exterior, color } = anillo;
  const bandas = 3;
  return Array.from({ length: bandas }, (_, i) => {
    const t0 = interior + ((exterior - interior) * i) / bandas;
    const t1 = interior + ((exterior - interior) * (i + 1)) / bandas;
    return tag('a-ring', {
      'radius-inner': (radio * t0).toFixed(4),
      'radius-outer': (radio * (t1 - 0.02)).toFixed(4),
      'segments-theta': 64,
      rotation: '-90 0 0',
      material: `shader: flat; color: ${color}; side: double; transparent: true; opacity: ${(0.62 - i * 0.14).toFixed(2)}; depthWrite: false`,
    });
  }).join('');
}

function planeta(c, y) {
  // El eje concentra la inclinacion axial real: los anillos la heredan gratis.
  const eje = tag('a-entity', { rotation: `0 0 ${c.inclinacion}` },
    tag('a-sphere', {
      radius: c.radio.toFixed(4),
      'segments-width': 40,
      'segments-height': 26,
      material: 'roughness: 0.92; metalness: 0.02',
      skin: skin(c.base, c.acento, c.estilo, semilla(c.id)),
      // inclinacion > 90 grados == rotacion retrograda (Venus y Urano giran al reves)
      animation: giroY(c.giro, c.inclinacion > 90 ? -1 : 1),
    }) + (c.anillo ? anillos(c) : ''),
  );

  const luna = c.luna
    ? tag('a-entity', { animation: giroY(9) },
        tag('a-sphere', {
          position: `${(c.radio * 2.4).toFixed(4)} 0 0`,
          radius: (c.radio * 0.27).toFixed(4),
          material: 'roughness: 1; metalness: 0',
          skin: skin('#b9b4ad', '#5d5852', 'manchas', 101),
        }))
    : '';

  return tag('a-entity', {
    id: `cuerpo-${c.id}`,
    position: `${c.x.toFixed(4)} ${y.toFixed(4)} 0`,
  }, eje + luna);
}

AFRAME.registerComponent('fila-planetas', {
  schema: { grupo: { type: 'string' } },
  init() {
    const g = GRUPOS[this.data.grupo];
    if (!g) return console.error(`[escena] grupo desconocido: ${this.data.grupo}`);
    const fila = layoutRow(g.cuerpos, g.gap);
    const y = Math.max(...fila.map((c) => c.radio)) + 0.12;
    this.el.innerHTML = fila.map((c) => planeta(c, y)).join('');
  },
});

AFRAME.registerComponent('estrella', {
  schema: { radio: { type: 'number', default: 0.45 } },
  init() {
    const r = this.data.radio;
    const nucleo = tag('a-sphere', {
      radius: r,
      'segments-width': 48,
      'segments-height': 32,
      material: 'shader: flat',
      skin: skin('#ffb43c', '#ff5e1a', 'sol', 42),
      animation: giroY(34),
    });
    // Dos capas de corona: la de afuera respira para dar sensacion de plasma.
    const coronas = [[1.32, 0.2], [1.72, 0.08]].map(([mult, op], i) =>
      tag('a-sphere', {
        radius: (r * mult).toFixed(3),
        material: `shader: flat; color: #ff8a1e; side: back; transparent: true; opacity: ${op}; depthWrite: false`,
        animation: i === 1
          ? 'property: scale; from: 1 1 1; to: 1.09 1.09 1.09; dir: alternate; dur: 2600; loop: true; easing: easeInOutSine'
          : undefined,
      })).join('');
    const luz = tag('a-entity', { light: 'type: point; color: #ffd39a; intensity: 1.1; distance: 8' });
    this.el.innerHTML = nucleo + coronas + luz;
  },
});

/** Portada: un sistema solar chiquito girando, puro gancho visual. */
AFRAME.registerComponent('mini-sistema', {
  init() {
    const orbitas = [
      { r: 0.36, dur: 7,  radio: 0.035, base: '#8c8279', acento: '#4a443f' },
      { r: 0.56, dur: 11, radio: 0.055, base: '#e0a95c', acento: '#b5762e' },
      { r: 0.80, dur: 16, radio: 0.058, base: '#1f6fb2', acento: '#3f9e56' },
      { r: 1.04, dur: 22, radio: 0.042, base: '#c1502e', acento: '#7d2f19' },
    ];
    const sol = tag('a-sphere', {
      radius: 0.14,
      material: 'shader: flat',
      skin: skin('#ffc24d', '#ff6a20', 'sol', 3),
    });
    const cuerpos = orbitas.map((o, i) =>
      tag('a-ring', {
        'radius-inner': (o.r - 0.004).toFixed(3),
        'radius-outer': (o.r + 0.004).toFixed(3),
        'segments-theta': 96,
        rotation: '-90 0 0',
        material: 'shader: flat; color: #9fd8ff; side: double; transparent: true; opacity: 0.3; depthWrite: false',
      }) +
      tag('a-entity', { animation: giroY(o.dur) },
        tag('a-sphere', {
          position: `${o.r} 0 0`,
          radius: o.radio,
          material: 'roughness: 0.9; metalness: 0',
          skin: skin(o.base, o.acento, 'manchas', 20 + i),
        })),
    ).join('');
    this.el.innerHTML = sol + cuerpos;
  },
});

AFRAME.registerComponent('asteroide', {
  init() {
    // a-icosahedron es un primitivo real de A-Frame: usarlo en vez de
    // <a-entity geometry="..."> evita los warnings de schema dinamico.
    this.el.innerHTML = tag('a-icosahedron', {
      radius: 0.26,
      detail: 1,
      material: 'roughness: 1; metalness: 0; flatShading: true',
      skin: skin('#9a9086', '#453f39', 'manchas', 77),
      animation: 'property: rotation; from: 0 0 0; to: 360 360 180; dur: 14000; loop: true; easing: linear',
    });
  },
});

export { GRUPOS, CURIOSIDADES };
