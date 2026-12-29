/* Fichas, listado, textos legales, 404 y mapa del sitio */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { D, WEB, INDEXAR, ORG, esc, wa, euros, marca, partes, head, nav, footer } from './comun.mjs';
import * as legales from './legales.mjs';

const extra = '\n<link rel="stylesheet" href="/interior.css">', n = D.watches.length, JS = '<script type="module" src="/interior.js"></script>';
const guarda = (ruta, html) => writeFileSync(`public/${ruta}`, html);
const pagina = (cab, clase, cuerpo, js = '') => `${head({ extra, ...cab })}
<body class="interior ${clase}">
${nav()}
<main>
${cuerpo}
</main>
${footer}${js ? `\n${js}` : ''}
</body>
</html>
`;
const pieza = (w, i) => { const [ref, resto] = partes(w); return `
    <a class="pieza" href="/${w.url}" data-i="${i}" data-p="${euros(w)}" data-m="${esc(marca(w))}">
      <figure><img loading="lazy" decoding="async" src="/${w.img}" alt="${esc(`${w.name}${w.used ? ' de segunda mano' : ''}`)}" width="480" height="600"></figure>
      <h3>${esc(w.name)}</h3><p>${esc(ref)}${resto ? `<br>${esc(resto)}` : ''}</p>
      <p class="importe">${esc(w.price)}${w.was ? ` <s>${esc(w.was)}</s>` : ''}</p>
    </a>`; };
const migas = (...r) => ({ '@type': 'BreadcrumbList', itemListElement: [['Inicio', ''], ...r].map(([name, ruta], i) => ({ '@type': 'ListItem', position: i + 1, name, item: WEB + ruta })) });

/* ---------- Listado ---------- */
const marcas = [...new Set(D.watches.map(marca))].sort((a, b) => a.localeCompare(b, 'es'));
const altas = [...new Set([...D.watches].sort((a, b) => euros(b) - euros(a)).map(marca))].slice(0, 5).join(', ');
const TL = 'Relojes de segunda mano en stock | Master Collections', DL = `${n} relojes revisados de ${marcas.length} marcas: ${altas} y más. Fotos reales, ficha completa y precio con impuestos incluidos.`;
guarda('relojes.html', pagina({ title: TL, desc: DL, ruta: 'relojes.html', graph: [ORG, migas(['Relojes en stock', 'relojes.html']), { '@type': 'CollectionPage', url: `${WEB}relojes.html`, name: TL, description: DL, inLanguage: 'es-ES', mainEntity: { '@type': 'ItemList', numberOfItems: n, itemListElement: D.watches.map((w, i) => ({ '@type': 'ListItem', position: i + 1, name: w.name, url: WEB + w.url })) } }] }, 'listado', `<section class="cabecera">
  <h1>Relojes de segunda mano en stock</h1>
  <p>Todos revisados y con su precio final, impuestos incluidos. Si te gusta uno, escríbeme y te confirmo que sigue disponible.</p>
</section>
<form class="filtros" aria-label="Filtrar relojes">
  <label>Marca<select name="marca"><option value="">Todas</option>${marcas.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>
  <label>Precio<select name="precio"><option value="">Cualquiera</option><option value="0-500">Hasta 500 €</option><option value="500-1000">De 500 a 1.000 €</option><option value="1000-3000">De 1.000 a 3.000 €</option><option value="3000-">Más de 3.000 €</option></select></label>
  <label>Orden<select name="orden"><option value="web">Destacados</option><option value="asc">Precio, de menor a mayor</option><option value="desc">Precio, de mayor a menor</option></select></label>
  <p class="cuenta" role="status">${n} relojes</p>
</form>
<section class="rejilla" aria-label="Relojes">${D.watches.map(pieza).join('')}
</section>
<div class="vacio" hidden><p>Ahora mismo no hay ninguno así. Dime qué buscas y lo busco yo.</p><a class="btn" href="${wa('Hola Tony, busco un reloj.\nMarca y modelo: \nPresupuesto: ')}" target="_blank" rel="noopener">Búscame este reloj</a><button type="button" class="link limpiar">Quitar filtros</button></div>`, JS));

/* ---------- Fichas ---------- */
/* Retira las fichas de relojes que ya no están en stock. La lista de lo generado vive en public/.fichas */
const LISTA = 'public/.fichas', antes = existsSync(LISTA) ? readFileSync(LISTA, 'utf8').split('\n').filter(Boolean) : [];
antes.filter((f) => !D.watches.some((w) => w.url === f) && existsSync(`public/${f}`)).forEach((f) => rmSync(`public/${f}`));
writeFileSync(LISTA, `${D.watches.map((w) => w.url).sort().join('\n')}\n`);
const flecha = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M20 12H4m6-6-6 6 6 6' : 'M4 12h16m-6-6 6 6-6 6'}"/></svg>`;
for (const w of D.watches) {
  const [ref, resto] = partes(w), base = `${w.name}${w.used ? ' de segunda mano' : ''}`, title = base.length < 42 ? `${base} | Master Collections` : base;
  const desc = `${w.name}${/^Ref/.test(ref) ? `, ${ref.replace('Ref.', 'ref.')}` : ''}, por ${w.price} con impuestos incluidos. ${w.fotos.length} fotos reales y ficha completa. Reloj original y revisado.`;
  const parecidos = D.watches.filter((x) => x !== w).sort((a, b) => (marca(b) === marca(w)) - (marca(a) === marca(w)) || Math.abs(euros(a) - euros(w)) - Math.abs(euros(b) - euros(w))).slice(0, 4);
  const producto = { '@type': 'Product', name: w.name, brand: { '@type': 'Brand', name: marca(w) }, ...(/^Ref/.test(ref) ? { mpn: ref.replace('Ref. ', '') } : {}), image: w.fotos.map((f) => WEB + f), description: desc, itemCondition: `https://schema.org/${w.used ? 'Used' : 'New'}Condition`, offers: { '@type': 'Offer', url: WEB + w.url, price: euros(w), priceCurrency: 'EUR', availability: 'https://schema.org/InStock', itemCondition: `https://schema.org/${w.used ? 'Used' : 'New'}Condition`, seller: { '@id': `${WEB}#org` } } };
  guarda(w.url, pagina({ title, desc, ruta: w.url, imagen: w.fotos[0], graph: [ORG, migas(['Relojes en stock', 'relojes.html'], [w.name, w.url]), producto] }, 'reloj', `<article class="hoja">
  <div class="galeria">
    <div class="marco">
      <div class="tira" tabindex="0" role="region" aria-label="Fotos del reloj">${w.fotos.map((f, i) => `<img ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" src="/${f}" alt="${esc(w.name)}, foto ${i + 1}" width="1200" height="1600">`).join('')}</div>
      <div class="pie"><span class="num" aria-live="polite"></span><button type="button" data-dir="-1" aria-label="Foto anterior">${flecha(-1)}</button><button type="button" data-dir="1" aria-label="Foto siguiente">${flecha(1)}</button></div>
    </div>
    <div class="minis">${w.fotos.map((f, i) => `<button type="button" aria-label="Ver foto ${i + 1}"><img loading="lazy" decoding="async" src="/${f}" alt="" width="120" height="160"></button>`).join('')}</div>
  </div>
  <div class="datos">
    <a class="volver" href="/relojes.html">Todos los relojes</a>
    <h1>${esc(w.name)}</h1>
    <p class="sub">${w.used ? 'Usado. ' : ''}${esc(ref)}${resto ? `<br>${esc(resto)}` : ''}</p>
    <p class="importe">${esc(w.price)}${w.was ? ` <s aria-label="Antes ${esc(w.was)}">${esc(w.was)}</s>` : ''}</p>
    <a class="btn" href="${wa(`Hola, Tony. Me interesa el ${w.name} de tu web. ¿Sigue disponible?`)}" target="_blank" rel="noopener">Consultar por WhatsApp</a>
    <p class="nota">Reloj original y revisado. Precio con impuestos incluidos. El envío y el pago los acordamos por WhatsApp.</p>
    <h2>Ficha completa</h2>
    <dl>${w.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${w.avisoSerie ? '\n    <p class="nota">El número de serie está tapado en las fotos.</p>' : ''}
  </div>
</article>
<section class="otros"><h2>También en stock</h2><div class="rejilla">${parecidos.map(pieza).join('')}
</div></section>`, JS));
}

/* ---------- Legales y 404 ---------- */
[['aviso-legal.html', 'Aviso legal', legales.aviso], ['privacidad.html', 'Política de privacidad', legales.privacidad], ['cookies.html', 'Política de cookies', legales.cookies]]
  .forEach(([ruta, t, html]) => guarda(ruta, pagina({ title: `${t} | Master Collections`, desc: `${t} de Master Collections, compraventa de relojes en Barcelona.`, ruta }, 'legal', `<article class="texto">${html}</article>`)));
guarda('404.html', pagina({ title: 'Página no encontrada | Master Collections', desc: 'Esta página no existe o el reloj ya se ha vendido.', ruta: '404.html', noindex: true }, 'perdida', `<section class="cabecera"><h1>Este reloj ya no está aquí</h1><p>Puede que se haya vendido o que la dirección no sea correcta.</p><a class="btn" href="/relojes.html">Ver los relojes en stock</a></section>`));

/* ---------- Buscadores ---------- */
const rutas = ['', 'relojes.html', ...D.watches.map((w) => w.url), 'aviso-legal.html', 'privacidad.html', 'cookies.html'];
guarda('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rutas.map((r) => `<url><loc>${WEB}${r}</loc><lastmod>${D.fecha}</lastmod></url>`).join('')}</urlset>\n`);
guarda('robots.txt', `User-agent: *\nAllow: /\n${INDEXAR ? `Sitemap: ${WEB}sitemap.xml\n` : ''}`);
console.log(`Interiores: ${n} fichas, listado, 3 legales y 404.`);
