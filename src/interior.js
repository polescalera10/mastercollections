/* Listado: filtros en el navegador. Ficha: miniaturas y flechas sobre una galería que ya funciona deslizando */
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

const filtros = $('.filtros');
if (filtros) {
  const rejilla = $('.rejilla'), piezas = $$('.pieza', rejilla), cuenta = $('.cuenta'), vacio = $('.vacio');
  const orden = { web: (a, b) => a.dataset.i - b.dataset.i, asc: (a, b) => a.dataset.p - b.dataset.p, desc: (a, b) => b.dataset.p - a.dataset.p };
  const q = new URLSearchParams(location.search);
  ['marca', 'precio', 'orden'].forEach((k) => { if (q.has(k) && [...filtros[k].options].some((o) => o.value === q.get(k))) filtros[k].value = q.get(k); });
  const aplicar = () => {
    const [min, max] = (filtros.precio.value || '0-').split('-').map(Number);
    let n = 0;
    piezas.sort(orden[filtros.orden.value]).forEach((p) => {
      const v = (!filtros.marca.value || p.dataset.m === filtros.marca.value) && +p.dataset.p >= min && (!max || +p.dataset.p < max);
      p.hidden = !v; if (v) n++; rejilla.append(p);
    });
    cuenta.textContent = n === 1 ? '1 reloj' : `${n} relojes`; vacio.hidden = n > 0;
    const s = new URLSearchParams([...new FormData(filtros)].filter(([k, v]) => v && !(k === 'orden' && v === 'web')));
    history.replaceState(null, '', s.size ? `?${s}` : location.pathname);
  };
  filtros.addEventListener('change', aplicar); filtros.addEventListener('submit', (e) => e.preventDefault());
  $('.limpiar').addEventListener('click', () => { filtros.reset(); aplicar(); });
  aplicar();
}

const galeria = $('.galeria');
if (galeria) {
  const tira = $('.tira', galeria), minis = $$('.minis button', galeria), num = $('.num', galeria), n = minis.length;
  let i = 0;
  const ir = (k) => tira.scrollTo({ left: Math.min(n - 1, Math.max(0, k)) * tira.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  const pinta = () => {
    const k = Math.round(tira.scrollLeft / tira.clientWidth); if (k === i && num.textContent) return; i = k;
    num.textContent = `${i + 1} de ${n}`; minis.forEach((m, j) => m.setAttribute('aria-current', j === i));
    const m = minis[i].parentElement; m.scrollTo({ left: minis[i].offsetLeft - m.clientWidth / 2 + 40, behavior: 'smooth' });
  };
  tira.addEventListener('scroll', pinta, { passive: true }); pinta();
  minis.forEach((m, j) => m.addEventListener('click', () => ir(j)));
  $$('[data-dir]', galeria).forEach((b) => b.addEventListener('click', () => ir((i + +b.dataset.dir + n) % n)));
  addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') ir(i + 1); if (e.key === 'ArrowLeft') ir(i - 1); });
}
