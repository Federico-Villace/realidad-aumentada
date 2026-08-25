/**
 * Componente `skin`: genera la textura del planeta en un <canvas> y la aplica.
 *
 * Por que procedural y no un .jpg de la NASA:
 *  - cero peticiones de red -> el libro funciona offline
 *  - cero problemas de CORS con la textura
 *  - cero kilobytes que bajar en el celular del pibe que lo esta usando
 */

/** PRNG con semilla: misma semilla, mismo planeta, siempre. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mezcla = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));

function pintarBandas(ctx, w, h, base, acento, rand) {
  const fases = Array.from({ length: 5 }, () => ({
    f: 2 + rand() * 9, p: rand() * Math.PI * 2, a: 0.16 + rand() * 0.3,
  }));
  for (let y = 0; y < h; y++) {
    const v = y / h;
    let t = 0.5;
    for (const { f, p, a } of fases) t += Math.sin(v * f * Math.PI + p) * a;
    t += (rand() - 0.5) * 0.06;
    ctx.fillStyle = '#' + mezcla(base, acento, t).getHexString();
    ctx.fillRect(0, y, w, 1);
  }
  // tormentas ovaladas al estilo de la Gran Mancha Roja
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.globalAlpha = 0.18 + rand() * 0.22;
    ctx.fillStyle = '#' + mezcla(acento, base, rand()).getHexString();
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 10 + rand() * 46, 5 + rand() * 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function pintarManchas(ctx, w, h, base, acento, rand) {
  ctx.fillStyle = '#' + base.getHexString();
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 190; i++) {
    ctx.save();
    ctx.globalAlpha = 0.1 + rand() * 0.5;
    ctx.fillStyle = '#' + mezcla(base, acento, 0.25 + rand() * 0.75).getHexString();
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, 3 + rand() * 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // casquetes polares
  const polo = mezcla(base, new THREE.Color('#ffffff'), 0.72);
  for (const [y, alto] of [[0, h * 0.07], [h * 0.93, h * 0.07]]) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#' + polo.getHexString();
    ctx.fillRect(0, y, w, alto);
    ctx.restore();
  }
}

function pintarSol(ctx, w, h, base, acento, rand) {
  ctx.fillStyle = '#' + base.getHexString();
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) {
    ctx.save();
    ctx.globalAlpha = 0.12 + rand() * 0.35;
    ctx.fillStyle = '#' + mezcla(base, acento, rand()).getHexString();
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 6 + rand() * 40, 4 + rand() * 16, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

const PINTORES = { bandas: pintarBandas, manchas: pintarManchas, sol: pintarSol };

AFRAME.registerComponent('skin', {
  schema: {
    base:   { type: 'color', default: '#8a8a8a' },
    acento: { type: 'color', default: '#3a3a3a' },
    estilo: { type: 'string', default: 'bandas' },
    seed:   { type: 'number', default: 7 },
  },

  init() {
    const { base, acento, estilo, seed } = this.data;
    const w = 512, h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');

    (PINTORES[estilo] || pintarBandas)(ctx, w, h, new THREE.Color(base), new THREE.Color(acento), rng(seed));

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    this.tex = tex;

    // La malla puede no existir todavia: esperamos a que la geometria se monte.
    this.aplicar();
    this.el.addEventListener('object3dset', () => this.aplicar());
  },

  aplicar() {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh || !mesh.material || mesh.material.map === this.tex) return;
    mesh.material.map = this.tex;
    mesh.material.needsUpdate = true;
  },

  remove() {
    if (this.tex) this.tex.dispose();
  },
});
