# Master Collections

Web de Master Collections (compraventa de relojes, Barcelona): una sola página que sigue el recorrido de un reloj en 3D, con escaparate, opiniones, venta y preguntas frecuentes.

Página estática, sin servidor. 3D en tiempo real con three.js; `public/` se puede subir tal cual a cualquier alojamiento.

## Uso

```bash
npm install
npm run dev     # compila y sirve en http://localhost:4173
npm run build   # genera public/app.js y public/index.html
npm run stock   # actualiza relojes, precios y opiniones desde mastercollectionsclub.com
npm test        # recorre la página: fluidez, errores y controles (con la web servida en el 4173 y Chrome instalado)
```

## Dónde está cada cosa

| Archivo | Qué contiene |
|---|---|
| `scripts/pagina.mjs` | Textos, SEO y HTML. Genera `public/index.html`: no editar ese archivo a mano |
| `datos.json` | Relojes y opiniones, copiados de la web actual con `npm run stock` |
| `src/scene.js` | Cámara, luces, fondos y coreografía por capítulo (T de 0 a 15) |
| `src/watch.js`, `src/boxes.js`, `src/textures.js` | Reloj, estuche, paquete y materiales |
| `src/focus.js` | Profundidad de campo |
| `src/main.js` | Scroll, escaparate y opiniones |
| `public/styles.css` | Estilos |
| `public/fotogramas/` | Imágenes de reserva sin WebGL. Se regeneran con `node scripts/fotogramas.mjs` |

Otras comprobaciones: `scripts/capturas.mjs`, `scripts/capturas-final.mjs`, `scripts/parpadeo.mjs`. La versión sin 3D se ve en `/?sin3d`.

## Despliegue

Cada push a `main` despliega en Netlify: https://mastercollections-demo.netlify.app

El dominio `mastercollectionsclub.com` sirve otra web desde otro alojamiento. Antes de pasar esta al dominio:

1. Traer a `public/` las fotos, el logotipo y las fichas: hoy se cargan de la web actual y dejarían de existir al sustituirla.
2. Hacer lo mismo con aviso legal, privacidad y cookies, y con el listado completo al que lleva "Ver los relojes".
3. En `scripts/pagina.mjs`, cambiar `URL_` al dominio y poner `INDEXAR = true`; quitar `X-Robots-Tag` de `netlify.toml`.

La web anterior (Next.js, con catálogo, panel de administración y ebook) está en el historial de git, commit `3a263aa`.
