# Explorando el Sistema Solar — Realidad Aumentada

Libro de RA con A-Frame + AR.js. Apuntás la cámara a cada página y aparecen los
planetas en 3D, con el texto en un panel HTML fijo por encima de la cámara.

```
index.html          escena AR (declarativa)
css/ui.css          el panel de texto (HUD)
js/data.js          datos: radios, colores, inclinaciones, textos.  SIN dependencias
js/scene.js         arma el 3D a partir de data.js
js/skin.js          texturas procedurales en <canvas>
js/overlay.js       markerFound / markerLost -> panel HTML
assets/markers/     los .patt que lee AR.js
assets/print/       los PNG para imprimir
test/               invariantes de layout (node --test, cero dependencias)
```

## Probarlo

```bash
npm test          # invariantes de geometria
npm run dev       # http://127.0.0.1:8080
```

Imprimí `assets/print/*.png` y apuntá la cámara. Andá a `http://127.0.0.1:8080`,
no abras el `index.html` con doble clic: los módulos ES y la cámara necesitan
`http://`, con `file://` no funciona.

### En el celular

```bash
npm run celu      # servidor + tunel HTTPS + te imprime la URL
```

Un solo comando: levanta el servidor estático, abre el túnel de ngrok, le
pregunta la URL pública a la API local de ngrok (`127.0.0.1:4040`) y te la
imprime lista para abrir. `Ctrl-C` corta los dos procesos.

La primera vez ngrok te muestra una pantalla de advertencia: tocás
"Visit Site" y seguís. La URL cambia en cada reinicio.

**Por qué hace falta el túnel:** `getUserMedia` solo funciona en un *secure
context* — HTTPS o `localhost`. Tu IP de LAN (`http://192.168.x.x`) no es
ninguna de las dos, así que el navegador te niega la cámara sin decirte por qué.
La regla existe porque, sobre HTTP plano, cualquiera en el mismo WiFi podría
inyectar JavaScript en la respuesta y prender la cámara del que está usando el
libro.

Para compartirlo con alguien más (URL permanente, anda con tu compu apagada):

```bash
vercel            # deploy estático, sin configuración. Lo corrés vos
```

## Cambiar los marcadores por los tuyos

Los cinco `.patt` que están acá son patrones oficiales de AR.js, puestos para que
puedas probar hoy. Para usar los dibujos de tu libro:

1. Entrá al generador oficial:
   <https://ar-js-org.github.io/AR.js/three.js/examples/marker-training/examples/generator.html>
2. Subí tu imagen, bajate el `.patt` **y** el `.png`.
3. Reemplazá `assets/markers/<nombre>.patt` y `assets/print/<nombre>.png`.

No hace falta tocar nada más: los nombres de archivo ya están cableados en
`index.html`.

### Cómo se diseña un marcador que TRACKEA bien

Esto no es decoración, es cómo funciona el algoritmo. AR.js reduce el interior
del marcador a **16 × 16 píxeles** y compara. Todo lo que sea más chico que eso,
directamente no existe.

- **Marco negro grueso y obligatorio.** No es un adorno: es lo que el detector
  busca primero. Con `patternRatio: 0.5` el marco ocupa la mitad del ancho.
- **Contraste alto y formas grandes.** Negro sobre blanco. Dos o tres formas
  gruesas, nada más.
- **Asimétrico bajo rotación.** Si tu dibujo se ve igual girado 90°, AR.js no va
  a poder decidir la orientación y el modelo va a saltar entre las cuatro.
- **Nada de texto.** La palabra "Curiosidades" a 16 × 16 es una mancha gris. Si
  querés que diga algo, poné un ícono; el texto va en el panel HTML.
- **Imprimí grande y en papel mate.** Mínimo 8 cm de lado. El papel brillante
  refleja la luz y te arruina el umbral de detección.

### Alternativa: marcadores de código de barras

Si el tracking con tus dibujos sigue flojo, los marcadores *barcode* detectan
mucho mejor porque son binarios: cero archivos `.patt`, cero entrenamiento.
El precio es que son feos, cuadrados de blanco y negro.

En `index.html`:

```html
<a-scene arjs="... detectionMode: mono_and_matrix; matrixCodeType: 3x3;">
  <a-marker type="barcode" value="0" ...>
```

## Decisiones que vale la pena entender

**El texto NO va adentro de la escena 3D.** Un `<a-text>` es una textura pegada
al marcador: hereda su perspectiva, se inclina, se achica y se deforma. Acá el
texto es HTML común en un panel fijo (`css/ui.css`), y los eventos
`markerFound` / `markerLost` solo deciden *qué* mostrar. Nítido, grande, siempre
en el mismo lugar, y encima accesible.

**Las versiones están clavadas.** A-Frame `1.6.0` (la que usan los ejemplos
oficiales de AR.js) y AR.js `3.4.8` desde jsDelivr. Nada de `raw.githack.com`
apuntando a `master`: eso es cargar código sin versión desde un proxy, y se te
rompe solo el día que alguien mergea algo.

**`smooth-count`, no `smoothCount`.** Los atributos de suavizado del `<a-marker>`
van en kebab-case. Medio internet los escribe camelCase y AR.js los ignora en
silencio — por eso a todo el mundo le tiembla el modelo.

**Las posiciones se derivan del radio.** `layoutRow()` en `js/data.js` reparte
los cuerpos sobre el eje X a partir de su tamaño real, anillos incluidos. Poner
cuatro esferas de radio `0.3` cada `0.4` las deja incrustadas una en la otra;
`test/layout.test.mjs` no deja que eso vuelva a pasar.

**Las texturas son procedurales.** Se dibujan en un `<canvas>` con un PRNG con
semilla (`js/skin.js`): cero peticiones de red, cero CORS, cero kilobytes que
bajar en el celular.

**El 3D se genera como marcado, no con `setAttribute`.** `material` y `geometry`
tienen schema dinámico y A-Frame lo resuelve recién al inicializar la entidad,
que es asíncrono respecto de `appendChild`. Construir el HTML de una vez evita
cuarenta warnings de "Unknown property" en la consola.
