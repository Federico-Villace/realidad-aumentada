import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUPOS, layoutRow, extentX } from '../js/data.js';

const EPS = 1e-9;

for (const [nombre, grupo] of Object.entries(GRUPOS)) {
  test(`${nombre}: ningun par de cuerpos se superpone`, () => {
    const fila = layoutRow(grupo.cuerpos, grupo.gap);
    for (let i = 1; i < fila.length; i++) {
      const a = fila[i - 1], b = fila[i];
      const separacion = b.x - a.x;
      const minimo = extentX(a) + extentX(b);
      assert.ok(
        separacion + EPS >= minimo,
        `${a.nombre} y ${b.nombre} se pisan: separacion ${separacion.toFixed(3)} < minimo ${minimo.toFixed(3)}`,
      );
    }
  });

  test(`${nombre}: la fila queda centrada en x = 0`, () => {
    const fila = layoutRow(grupo.cuerpos, grupo.gap);
    const izq = fila[0].x - extentX(fila[0]);
    const der = fila.at(-1).x + extentX(fila.at(-1));
    assert.ok(Math.abs(izq + der) < 1e-6, `fila descentrada: ${izq.toFixed(3)} .. ${der.toFixed(3)}`);
  });

  test(`${nombre}: entra en el area util del marcador (2.6 unidades)`, () => {
    const fila = layoutRow(grupo.cuerpos, grupo.gap);
    const ancho = (fila.at(-1).x + extentX(fila.at(-1))) - (fila[0].x - extentX(fila[0]));
    assert.ok(ancho <= 2.6, `${nombre} mide ${ancho.toFixed(2)} unidades`);
  });
}

test('el layout original del usuario ERA invalido (regresion)', () => {
  // 4 esferas radio 0.3 en x = -0.6, -0.2, 0.2, 0.6 -> se atraviesan.
  const roto = [-0.6, -0.2, 0.2, 0.6].map((x, i) => ({ nombre: `p${i}`, x, radio: 0.3 }));
  const sePisa = roto.some((b, i) => i > 0 && (b.x - roto[i - 1].x) < extentX(b) + extentX(roto[i - 1]));
  assert.ok(sePisa, 'el caso de regresion deberia detectar superposicion');
});
