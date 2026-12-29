# Master Collections

Web de Master Collections (compraventa de relojes, Barcelona). La portada sigue el recorrido de un reloj en 3D, con escaparate, opiniones, venta y preguntas frecuentes. Detrás están el listado completo, una ficha por reloj y los textos legales.

Página estática, sin servidor. 3D en tiempo real con three.js; `public/` se puede subir tal cual a cualquier alojamiento.

## Uso

```bash
npm install
npm run dev     # compila y sirve en http://localhost:4173
npm run build   # genera public/app.js y public/index.html
npm run stock   # trae relojes, fichas, fotos y opiniones de mastercollectionsclub.com
npm test        # recorre la página: fluidez, errores y controles (con la web servida en el 4173 y Chrome instalado)
```

## Dónde está cada cosa

| Archivo | Qué contiene |
|---|---|
| `scripts/pagina.mjs` | Textos y HTML de la portada |
| `scripts/interiores.mjs` | Listado, fichas, 404 y mapa del sitio |
| `scripts/legales.mjs` | Aviso legal, privacidad y cookies |
| `scripts/comun.mjs` | Dirección de la web, indexación, cabecera, menú y pie |
| `datos.json`, `public/fotos/`, `public/img/` | Relojes, opiniones e imágenes, traídos con `npm run stock` |
| `src/scene.js` | Cámara, luces, fondos y coreografía por capítulo (T de 0 a 15) |
| `src/watch.js`, `src/boxes.js`, `src/textures.js` | Reloj, estuche, paquete y materiales |
| `src/focus.js` | Profundidad de campo |
| `src/app.js` | Scroll, escaparate y opiniones |
| `src/interior.js` | Filtros del listado y galería de las fichas |
| `public/styles.css`, `public/interior.css` | Estilos |
| `public/*.html`, `public/*.js` | Generados: no editarlos a mano |
| `public/fotogramas/` | Imágenes de reserva sin WebGL. Se regeneran con `node scripts/fotogramas.mjs` |

Otras comprobaciones: `scripts/prueba-interiores.mjs`, `scripts/capturas.mjs`, `scripts/capturas-final.mjs`, `scripts/parpadeo.mjs`. La versión sin 3D se ve en `/?sin3d`.

## Despliegue

Cada push a `main` despliega en Netlify: https://mastercollections-demo.netlify.app

El dominio `mastercollectionsclub.com` todavía sirve otra web desde otro alojamiento. Esta ya no depende de ella para funcionar, y las fichas conservan las mismas direcciones. Para pasarla al dominio:

1. En `scripts/comun.mjs`, poner el dominio en `WEB` e `INDEXAR = true`. Quitar `X-Robots-Tag` de `netlify.toml`. `npm run build`.
2. Si no se aloja en Netlify, corregir el proveedor de alojamiento en `scripts/legales.mjs` (privacidad).
3. Decidir cómo se actualiza el stock: `npm run stock` lee la web actual y dejará de servir cuando se sustituya. A partir de ahí, `datos.json` se edita aquí.
4. La web actual tiene además `comunidad.html`, con la guía gratuita, que no se ha traído.

La web anterior (Next.js, con catálogo, panel de administración y ebook) está en el historial de git, commit `3a263aa`.
