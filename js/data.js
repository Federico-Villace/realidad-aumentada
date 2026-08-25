/**
 * Fuente unica de verdad del contenido.
 * Sin dependencias y sin DOM: se importa igual desde el browser y desde node --test.
 */

/** Radios relativos a la Tierra (Tierra = 1). Datos reales. */
const R = {
  mercurio: 0.383, venus: 0.949, tierra: 1, marte: 0.532,
  jupiter: 11.21, saturno: 9.45, urano: 4.01, neptuno: 3.88,
};

/**
 * Escala de dibujo por grupo. Es COMPRIMIDA a proposito:
 * a escala real Jupiter mide 29x Mercurio y no entran juntos en un marcador.
 */
const ESCALA = { rocosos: 0.18, gaseosos: 0.021 };

export const GRUPOS = {
  rocosos: {
    titulo: 'Planetas rocosos',
    bajada: 'Mercurio, Venus, Tierra y Marte. Superficie solida, pocos satelites.',
    gap: 0.16,
    cuerpos: [
      { id: 'mercurio', nombre: 'Mercurio', radio: R.mercurio * ESCALA.rocosos, base: '#8c8279', acento: '#4a443f', estilo: 'manchas', giro: 40, inclinacion: 0.03, dato: 'Un dia dura 59 dias terrestres.' },
      { id: 'venus',    nombre: 'Venus',    radio: R.venus    * ESCALA.rocosos, base: '#e0a95c', acento: '#b5762e', estilo: 'bandas',  giro: 55, inclinacion: 177.4, dato: 'Gira al reves que el resto.' },
      { id: 'tierra',   nombre: 'Tierra',   radio: R.tierra   * ESCALA.rocosos, base: '#1f6fb2', acento: '#3f9e56', estilo: 'manchas', giro: 18, inclinacion: 23.4, dato: 'El unico con agua liquida en superficie.', luna: true },
      { id: 'marte',    nombre: 'Marte',    radio: R.marte    * ESCALA.rocosos, base: '#c1502e', acento: '#7d2f19', estilo: 'manchas', giro: 19, inclinacion: 25.2, dato: 'Tiene el volcan mas alto: el Monte Olimpo.' },
    ],
  },
  gaseosos: {
    titulo: 'Gigantes gaseosos',
    bajada: 'Jupiter, Saturno, Urano y Neptuno. Sin superficie solida, con anillos.',
    gap: 0.16,
    cuerpos: [
      { id: 'jupiter',  nombre: 'Jupiter',  radio: R.jupiter * ESCALA.gaseosos, base: '#c9975b', acento: '#8a5a2b', estilo: 'bandas', giro: 10, inclinacion: 3.1, dato: 'Su Gran Mancha Roja es una tormenta mas grande que la Tierra.' },
      { id: 'saturno',  nombre: 'Saturno',  radio: R.saturno * ESCALA.gaseosos, base: '#e3c98f', acento: '#a8874a', estilo: 'bandas', giro: 11, inclinacion: 26.7, dato: 'Flotaria en agua: es menos denso que ella.', anillo: { interior: 1.25, exterior: 2.3, color: '#f0d9a8' } },
      { id: 'urano',    nombre: 'Urano',    radio: R.urano   * ESCALA.gaseosos, base: '#8fd3d8', acento: '#4e969c', estilo: 'bandas', giro: 17, inclinacion: 97.8, dato: 'Rota acostado: su eje esta inclinado 98 grados.', anillo: { interior: 1.6, exterior: 2.0, color: '#bfe6e9' } },
      { id: 'neptuno',  nombre: 'Neptuno',  radio: R.neptuno * ESCALA.gaseosos, base: '#3b5fc0', acento: '#1d3480', estilo: 'bandas', giro: 16, inclinacion: 28.3, dato: 'Tiene los vientos mas rapidos: 2100 km/h.' },
    ],
  },
};

/** Cuanto ocupa un cuerpo sobre el eje X, anillos incluidos. */
export function extentX(cuerpo) {
  const anillo = cuerpo.anillo ? cuerpo.radio * cuerpo.anillo.exterior : 0;
  return Math.max(cuerpo.radio, anillo);
}

/**
 * Reparte los cuerpos sobre X, centrados en 0, con `gap` de aire entre bordes.
 * Devuelve una copia con `x` asignado. Este es el fix del bug de las esferas
 * incrustadas: la posicion se DERIVA del radio, no se escribe a mano.
 */
export function layoutRow(cuerpos, gap = 0.16) {
  const anchos = cuerpos.map(extentX);
  const total = anchos.reduce((s, e) => s + e * 2, 0) + gap * (cuerpos.length - 1);
  let cursor = -total / 2;
  return cuerpos.map((c, i) => {
    const x = cursor + anchos[i];
    cursor += anchos[i] * 2 + gap;
    return { ...c, x };
  });
}

export const CURIOSIDADES = [
  { titulo: 'El Sol se lleva casi todo', texto: 'Concentra el 99,86 % de la masa de todo el sistema solar.' },
  { titulo: 'Un dia mas largo que un año', texto: 'En Venus un dia dura 243 dias terrestres y su año, 225.' },
  { titulo: 'Llueve diamante', texto: 'En Neptuno y Urano la presion convierte el carbono en diamante solido.' },
  { titulo: 'Saturno flota', texto: 'Su densidad es menor que la del agua: en un oceano gigante, flotaria.' },
  { titulo: 'La luz tarda', texto: 'La luz del Sol tarda 8 minutos y 20 segundos en llegar a la Tierra.' },
];
