/* Genera public/index.html con todo el contenido en HTML (indexable sin JavaScript) */
import { readFileSync, writeFileSync } from 'node:fs';
const D = JSON.parse(readFileSync('datos.json')), HOME = 'https://www.mastercollectionsclub.com/', URL_ = 'https://mastercollections-demo.netlify.app/';
/* HOME: web actual (fotos, fichas y textos legales). URL_: dónde vive esta página; cambiarla al publicar en el dominio */
const INDEXAR = false; /* Pasar a true al publicar */
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wa = (t) => `https://wa.me/34625499443?text=${encodeURIComponent(t)}`;
const n = D.watches.length;
/* Escaparate: la pieza más alta de cada marca, de mayor a menor precio, hasta diez */
const MAX = 10, euros = (w) => +w.price.replace(/[^\d]/g, '');
const marca = (w) => w.name.split(' ')[0].toLowerCase();
const orden = [...D.watches].sort((a, b) => euros(b) - euros(a)), vistas = new Set();
const lista = [...orden.filter((w) => !vistas.has(marca(w)) && vistas.add(marca(w))), ...orden].filter((w, i, a) => a.indexOf(w) === i).slice(0, MAX).sort((a, b) => euros(b) - euros(a));
const otros = D.watches.filter((w) => !lista.includes(w)), desde = orden.at(-1).price, TODOS = `${HOME}#relojes`;
const fecha = new Date(`${D.fecha}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

const TITLE = 'Relojes de segunda mano revisados | Master Collections';
const DESC = 'Relojes de segunda mano originales, revisados uno a uno y con el precio a la vista. Sigue el recorrido de un reloj y mira los que hay en stock.';

const panel = ([chap, h, body, val, extra = '']) => `
      <article class="panel">
        <p class="chap">${chap}</p>
        <h2>${h}</h2>
        <p>${body}</p>${extra}
        <p class="value"><span>Para ti</span>${val}</p>
      </article>`;

const ida = [
  ['La compra', 'El precio se decide antes de pagar', 'Rebusco en ferias como Meeting Point y en mercadillos y tiendas de España, Japón y Tailandia. Cuando un reloj me interesa, miro a cuánto se vende de verdad ese modelo. Lo que pidan los anuncios me da igual.', 'El precio que ves sale del mercado real.'],
  ['La apertura', 'Abro el paquete y cuento', 'Reloj, caja, papeles, eslabones. Lo que falta importa tanto como lo que hay: un full set y un reloj suelto no valen lo mismo.', 'La ficha te dice con qué viene el tuyo, sin que tengas que preguntar.'],
  ['El estuche', 'Cada reloj, con su referencia', 'Marca, modelo, referencia y medidas. Con esos cuatro datos puedes buscarlo por tu cuenta y comparar antes de escribirme.', 'Sabes qué reloj compras, hasta la última cifra.'],
  ['Por dentro', 'Lo que hay detrás de una esfera', 'Decenas de piezas que tienen que entenderse entre ellas. Aquí lo ves abierto para que te hagas una idea. En la vida real no desarmo el reloj: lo reviso montado y, si algo no va bien, lo abre un relojero.', 'Sabes qué se mira y quién lo toca.'],
  ['La revisión', 'Aquí se caen los Frankenstein', 'Así se llama al reloj montado con piezas de otros. En un anuncio cuesta distinguirlo; con el reloj en la mano, mucho menos. Lo examino para descartar mezclas y recambios de mala calidad, y compruebo que esté en buenas condiciones.', 'Un reloj de segunda mano original y en buen estado.', `
        <ul class="checks"><li>Bisel y cristal</li><li>Agujas</li><li>Esfera</li><li>Caja y corona</li><li>Funcionamiento</li><li>Brazalete</li></ul>`],
  ['La puesta a punto', 'Si algo falla, va al relojero', 'Cuando la revisión saca algo que no está bien, llevo el reloj a un relojero de confianza para que lo deje en condiciones. Hasta entonces no sale a la venta.', 'Las sorpresas me las llevo yo, no tú.'],
];
const vuelta = [
  ['De vuelta al estuche', 'Elegido. Ya tiene dueño.', 'Acordamos el precio y el pago por WhatsApp. El reloj deja el escaparate y se guarda con todo lo que decía su ficha.', 'Te llega lo que viste anunciado.'],
  ['El paquete', 'Cerrado, precintado y a tu nombre', 'El estuche entra en la caja, bajan las solapas y se pone el precinto. Lo que cuesta el envío te lo digo antes de cerrar la compra.', 'Ningún gasto aparece al final.'],
  ['El envío', 'De Barcelona a tu puerta', 'Envío relojes a cualquier parte del mundo. Y si te surge una duda por el camino, al otro lado del WhatsApp sigo estando yo.', 'Hablas siempre con quien te lo ha vendido.'],
];
const faq = [
  ['¿Los relojes son originales?', 'Sí. Todos son originales y pasan una revisión antes de ponerse a la venta. En ella compruebo que el reloj no esté montado con piezas de otros ni modificado con recambios de baja calidad.'],
  ['¿Qué pasa si un reloj tiene algún problema?', 'Reviso todos los relojes para que estén en buenas condiciones. Si detecto algo que no está bien, lo llevo a un relojero de confianza para que lo deje en condiciones antes de ponerlo a la venta.'],
  ['¿Qué es un reloj Frankenstein?', 'Es un reloj armado con piezas de varios ejemplares: la caja de uno, la esfera de otro, un movimiento que no le corresponde. Puede funcionar bien y parecer correcto en una foto, pero no es el reloj que salió de fábrica y vale bastante menos.'],
  ['¿Qué significa full set?', 'Que el reloj conserva su caja y su documentación originales. En cada ficha indico qué incluye: full set, solo caja, solo papeles o el reloj suelto.'],
  ['¿Cómo compro un reloj?', 'Elige uno del stock y escríbeme por WhatsApp. Te confirmo que sigue disponible y acordamos el pago y el envío. En la web no se paga ni se reserva nada.'],
  ['¿El precio incluye impuestos y envío?', 'Los precios son finales, en euros y con impuestos incluidos. El envío va aparte y te digo cuánto cuesta antes de cerrar la compra.'],
  ['¿Y si busco un modelo que no está?', 'Dime marca, modelo y presupuesto y lo busco. Me muevo por ferias, mercadillos y tiendas de varios países.'],
];

const card = (w) => `
      <a class="card" href="${esc(w.url)}" tabindex="-1" draggable="false"><img loading="lazy" decoding="async" src="${esc(w.img)}" alt="${esc(`${w.name}${w.used ? ' de segunda mano' : ''}`)}" width="480" height="600" draggable="false"></a>`;
const ficha = (w, i) => { const [ref, ...rest] = w.ref.split(' · '); return `
      <article class="panel ficha">
        <p class="chap">${i + 1} de ${lista.length}</p>
        <h3>${esc(w.name)}</h3>
        <p>${esc(ref)}${rest.length ? `<br>${esc(rest.join(' · '))}` : ''}</p>
        <p class="price">${esc(w.price)}${w.was ? ` <s>${esc(w.was)}</s>` : ''}</p>
        <a class="link" href="${esc(w.url)}">Ver fotos y ficha</a>
      </article>`; };
const fotos = D.msgs.filter((m) => m.img), resto = D.msgs.filter((m) => !m.img);
const quote = (m) => `<blockquote>${m.lines.map((l) => `<p>${esc(l)}</p>`).join('')}</blockquote><figcaption>${m.name ? `<b>${esc(m.name)}</b> ` : ''}${esc(m.who)}</figcaption>`;

const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', '@id': `${HOME}#org`, name: 'Master Collections', url: HOME, logo: `${HOME}img/icono.png`, email: 'info@mastercollectionsclub.com', telephone: '+34625499443', founder: { '@type': 'Person', name: 'Tony' }, address: { '@type': 'PostalAddress', addressLocality: 'Barcelona', addressCountry: 'ES' }, sameAs: ['https://www.youtube.com/@MasterCollectionsClub', 'https://www.instagram.com/mastercollections_', D.wallapop] },
  { '@type': 'WebPage', '@id': URL_, url: URL_, name: TITLE, description: DESC, inLanguage: 'es-ES', publisher: { '@id': `${HOME}#org` }, dateModified: D.fecha, primaryImageOfPage: `${URL_}og.jpg` },
  { '@type': 'ItemList', name: 'Relojes en stock', numberOfItems: lista.length, itemListElement: lista.map((w, i) => ({ '@type': 'ListItem', position: i + 1, name: w.name, url: w.url })) },
  { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
] };

writeFileSync('public/index.html', `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${TITLE}</title>
<meta name="description" content="${DESC}">
<meta name="robots" content="${INDEXAR ? 'index, follow, max-image-preview:large' : 'noindex'}">
<link rel="canonical" href="${URL_}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="Master Collections">
<meta property="og:title" content="Relojes de segunda mano, revisados uno a uno">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${URL_}">
<meta property="og:image" content="${URL_}og.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#05070b">
<link rel="icon" href="${HOME}img/icono.png">
<link rel="preload" href="fuentes/outfit-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<canvas id="gl" aria-hidden="true"></canvas>
<div id="poster" aria-hidden="true"></div>
<div class="note3d" aria-hidden="true"><i></i><b></b></div>
<div class="progress" aria-hidden="true"><i></i></div>

<header class="nav">
  <a href="#inicio" class="logo"><img src="${HOME}img/logo-completo-claro.webp" alt="Master Collections, compraventa de relojes" width="104" height="66"></a>
  <nav aria-label="Secciones"><a href="#viaje">Cómo los reviso</a><a href="#stock">Relojes en stock</a><a href="#opiniones">Opiniones</a><a href="#vender">Vender mi reloj</a></nav>
  <a class="talk" href="${wa('Hola Tony, vengo de la web y quería preguntarte por un reloj.')}" target="_blank" rel="noopener">WhatsApp</a>
</header>

<main>
<section id="inicio" class="hero" data-t0="0" data-t1="1">
  <div class="hero-in">
    <h1>Relojes de segunda mano, revisados uno a uno</h1>
    <p>Antes de llegar a tu muñeca, cada reloj pasa por mis manos. Baja y acompaña a uno desde el paquete en el que llega hasta el paquete en el que sale.</p>
    <div class="ctas"><a class="btn" href="#stock">Ver relojes en stock</a><a class="link" href="#viaje">Seguir el recorrido</a></div>
  </div>
</section>

<section id="viaje" class="act" data-t0="1" data-t1="7" style="--steps:6" aria-label="Cómo reviso cada reloj">
  <div class="pin"><div class="panels">${ida.map(panel).join('')}
  </div></div>
</section>

<section id="stock" class="act carril" data-t0="7" data-t1="8" style="--steps:${((lista.length + 2) * 0.3).toFixed(2)}" aria-label="Relojes en stock">
  <div class="pin">
    <div class="cards">${lista.map(card).join('')}
      <a class="card mas" href="${TODOS}" tabindex="-1" draggable="false" aria-hidden="true">${otros.slice(0, 9).map((w) => `<img loading="lazy" decoding="async" src="${esc(w.img)}" alt="" width="160" height="200" draggable="false">`).join('')}<b>+${otros.length}</b></a>
    </div>
    <div class="panels">
      <article class="panel">
        <p class="chap">A la venta</p>
        <h2>Relojes revisados, listos para cambiar de muñeca</h2>
        <p>Aquí van ${lista.length} de los ${n} que hay en stock. Precio final, con impuestos incluidos, y trato directo por WhatsApp.</p>
        <p class="value"><span>Para ti</span>Te digo también si el modelo que te gusta se revende bien o le cuesta.</p>
      </article>${lista.map(ficha).join('')}
      <article class="panel ficha">
        <p class="chap">Y hay más</p>
        <h3>Otros ${otros.length} relojes te esperan en la web</h3>
        <p>Desde ${desde}, con filtros por marca y precio. Cada uno, con sus fotos y su ficha.</p>
        <a class="btn" href="${TODOS}">Ver los ${n} relojes</a>
      </article>
    </div>
    <div class="mando">
      <a class="skip" href="#envio">Saltar al envío</a>
      <button type="button" data-dir="-1" aria-label="Reloj anterior"><svg viewBox="0 0 24 24"><path d="M20 12H4m6-6-6 6 6 6"/></svg></button><button type="button" data-dir="1" aria-label="Reloj siguiente"><svg viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button>
    </div>
  </div>
</section>

<section id="envio" class="act" data-t0="8" data-t1="12" style="--steps:3.7" aria-label="Cómo te llega el reloj">
  <div class="pin"><div class="panels">${vuelta.map(panel).join('')}
      <article class="panel" aria-hidden="true"></article>
  </div></div>
</section>

<section id="opiniones" class="act carril" data-t0="12" data-t1="13" style="--steps:${(fotos.length * 0.42).toFixed(2)}" aria-label="Opiniones de clientes">
  <div class="pin">
    <div class="cards">${fotos.map((m) => `
      <div class="card"><img loading="lazy" decoding="async" src="${esc(m.img)}" alt="${esc(m.who.replace(/^Compró un/, 'Reloj recibido por un cliente:'))}" width="480" height="600" draggable="false"></div>`).join('')}
    </div>
    <div class="panels">
      <header class="fijo"><p class="chap">Mensajes de clientes al recibir su reloj</p><h2>Ahora hablan ellos</h2></header>${fotos.map((m) => `
      <figure class="panel cita">${quote(m)}</figure>`).join('')}
    </div>
  </div>
</section>

<section class="act muro" data-t0="13" data-t1="13.5" style="--steps:1.5" aria-label="Más valoraciones">
  <div class="pin">
    <div class="panels">
      <article class="panel">
        <p class="chap">Más valoraciones</p>
        <h2>También en Wallapop</h2>
        <p>${esc(D.note)}</p>
        <a class="link" href="${esc(D.wallapop)}" target="_blank" rel="noopener">Ver el perfil</a>
      </article>
    </div>
    <div class="columna"><div>${resto.map((m) => `
      <figure>${m.name ? '<span role="img" aria-label="5 estrellas de 5">★★★★★</span>' : ''}${quote(m)}</figure>`).join('')}
    </div></div>
  </div>
</section>

<div class="cover" data-t0="14" data-t1="14">
<section id="vender" class="sell">
  <div class="sell-in">
    <h2>También compro relojes</h2>
    <div>
      <p>¿Tienes uno en el cajón? Mándame la marca, el modelo, el estado y si conservas la caja y los papeles. Lo miro y te contesto personalmente con una valoración. Si te encaja el precio, acordamos la entrega y el pago.</p>
      <a class="link" href="${wa('Hola Tony, quiero vender un reloj.\nMarca y modelo: \nEstado: \nCaja y papeles: ')}" target="_blank" rel="noopener">Pedir una valoración de mi reloj</a>
    </div>
  </div>
</section>

<section id="preguntas" class="faq">
  <h2>Antes de comprar un reloj de segunda mano</h2>
  <div class="qs">${faq.map(([q, a]) => `
    <details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}
  </div>
</section>

</div>

<section class="final" data-t0="14" data-t1="15">
  <div class="hero-in"><h2>¿Qué reloj buscas?</h2>
  <p>Dime cuál te gusta, cuánto quieres gastar y qué dudas tienes. Te contesto yo.</p>
  <a class="btn" href="${wa('Hola Tony, busco un reloj.\nModelo o estilo: \nPresupuesto: ')}" target="_blank" rel="noopener">Escribir a Tony por WhatsApp</a>
    <p class="fine">Stock y precios a ${fecha}. Confirmo la disponibilidad por WhatsApp.</p></div>
</section>
</main>

<footer>
  <p>© 2026 Master Collections. Compraventa de relojes en Barcelona.</p>
  <p><a href="${HOME}">Todos los relojes</a><a href="${HOME}aviso-legal.html">Aviso legal</a><a href="${HOME}privacidad.html">Privacidad</a><a href="${HOME}cookies.html">Cookies</a></p>
</footer>
<script type="module" src="app.js"></script>
</body>
</html>
`);
console.log('index.html:', n, 'relojes. Título', TITLE.length, 'car., descripción', DESC.length, 'car.');
