/* Datos y piezas compartidas por todas las páginas */
import { readFileSync } from 'node:fs';
export const D = JSON.parse(readFileSync('datos.json'));
/* Dónde vive la web. Al pasar al dominio: cambiar WEB, poner INDEXAR a true y quitar X-Robots-Tag de netlify.toml */
export const WEB = 'https://mastercollections-demo.netlify.app/', INDEXAR = false;
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const wa = (t) => `https://wa.me/34625499443?text=${encodeURIComponent(t)}`;
export const euros = (w) => +w.price.replace(/[^\d]/g, '');
export const marca = (w) => w.name.match(/^(TAG Heuer|\S+)/)[0];
export const partes = (w) => { const [ref, ...rest] = w.ref.split(' · '); return [ref, rest.join(' · ')]; };
export const ld = (graph) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
export const ORG = { '@type': 'Organization', '@id': `${WEB}#org`, name: 'Master Collections', url: WEB, logo: `${WEB}img/icono.png`, email: 'info@mastercollectionsclub.com', telephone: '+34625499443', founder: { '@type': 'Person', name: 'Tony' }, address: { '@type': 'PostalAddress', addressLocality: 'Barcelona', addressCountry: 'ES' }, sameAs: ['https://www.youtube.com/@MasterCollectionsClub', 'https://www.instagram.com/mastercollections_', 'https://www.tiktok.com/@toniiabella', D.wallapop] };

export const head = ({ title, desc, ruta = '', imagen = 'og.jpg', og = title, extra = '', graph, noindex = false }) => `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${INDEXAR && !noindex ? 'index, follow, max-image-preview:large' : 'noindex'}">
<link rel="canonical" href="${WEB}${ruta}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="Master Collections">
<meta property="og:title" content="${esc(og)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${WEB}${ruta}">
<meta property="og:image" content="${WEB}${imagen}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#05070b">
<link rel="icon" href="/img/icono.png">
<link rel="preload" href="/fuentes/outfit-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">${extra}
${graph ? ld(graph) : ''}
</head>`;

export const nav = (inicio = '/') => `<header class="nav">
  <a href="${inicio === '/' ? '/' : '#inicio'}" class="logo"><img src="/img/logo-completo-claro.webp" alt="Master Collections, compraventa de relojes" width="104" height="66"></a>
  <nav aria-label="Secciones"><a href="${inicio}#viaje">Cómo los reviso</a><a href="${inicio === '/' ? '/relojes.html' : '#stock'}">Relojes en stock</a><a href="${inicio}#opiniones">Opiniones</a><a href="${inicio}#vender">Vender mi reloj</a></nav>
  <a class="talk" href="${wa('Hola Tony, vengo de la web y quería preguntarte por un reloj.')}" target="_blank" rel="noopener">WhatsApp</a>
</header>`;

export const footer = `<footer>
  <p>© 2026 Master Collections. Compraventa de relojes en Barcelona.</p>
  <p><a href="/relojes.html">Todos los relojes</a><a href="/aviso-legal.html">Aviso legal</a><a href="/privacidad.html">Privacidad</a><a href="/cookies.html">Cookies</a></p>
</footer>`;
