/* core: utilidades compartidas, ambiente Vida/Muerte, edad, avisos, header, menú y apariciones. */
window.LMU = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$' + Number(n).toLocaleString('es-MX') + ' MXN';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lock = (on) => { document.body.style.overflow = on ? 'hidden' : ''; };
  const LM = window.LM || { products: {}, links: {} };
  /* Medición sin cookies (Vercel Web Analytics). Solo corre en el dominio real, nunca en pruebas locales. */
  const PROD = /(^|\.)losmuertosmezcal\.mx$/.test(location.hostname) || /\.vercel\.app$/.test(location.hostname);
  if (PROD && !window.va) {
    window.va = function () { (window.vaq = window.vaq || []).push(arguments); };
    const sc = document.createElement('script'); sc.src = '/_vercel/insights/script.js'; sc.defer = true; document.head.appendChild(sc);
  }
  const track = (name, data) => { try { if (window.va) window.va('event', { name, data }); } catch (e) {} };
  const wa = (t) => LM.whatsapp ? `https://wa.me/${LM.whatsapp}?text=${encodeURIComponent(t)}` : null;
  return { $, $$, get, set, esc, money, calm, lock, LM, wa, track };
})();

{
  const { $, $$, get, set, calm, lock, LM, wa } = window.LMU;
  const root = document.documentElement;

  /* ambiente Vida / Muerte (no oculta nada de la tienda, solo cambia la luz) */
  $$('[data-theme-toggle]').forEach((tog) => tog.addEventListener('click', () => {
    const next = root.dataset.theme === 'vida' ? 'muerte' : 'vida';
    const apply = () => { root.dataset.theme = next; try { sessionStorage.setItem('lm_theme3', next); } catch (e) {} $('meta[name=theme-color]').content = next === 'vida' ? '#F4F1EC' : '#120E0B'; };
    if (!document.startViewTransition || calm) return apply();
    const r = tog.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] }, { duration: 1000, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' }));
  }));

  /* aviso flotante */
  const toast = (html) => { const t = document.createElement('div'); t.className = 'toast-m'; t.setAttribute('role', 'status'); t.innerHTML = html; document.body.appendChild(t); requestAnimationFrame(() => t.classList.add('on')); setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 600); }, 6000); };
  window.LMU.toast = toast;

  /* edad + entrada del hero */
  const enter = () => $$('[data-enter]').forEach((el) => requestAnimationFrame(() => el.classList.add('entered')));
  const gate = $('#gate');
  /* edad con fecha de nacimiento: se pregunta una vez por visita, o 30 días si eligen "Recordarme" */
  /* quien regresa de pagar ya confirmó su edad en la página de pago: en /gracias no se vuelve a preguntar */
  const ok = () => { try { if (/^\/gracias(\.html)?$/.test(location.pathname)) return true; if (sessionStorage.getItem('lm_age_s') === '1') return true; const t = Number(localStorage.getItem('lm_age_until') || 0); return t > Date.now(); } catch (e) { return false; } };
  /* cortinilla de entrada: una vez por visita */
  const ldr = $('#ldr');
  const afterLoader = (fn) => { if (!ldr || !document.body.contains(ldr)) return fn(); ldr.addEventListener('lm:done', fn, { once: true }); };
  if (ldr && document.body.contains(ldr)) {
    try { sessionStorage.setItem('lm_ldr', '1'); } catch (e) {}
    const n = $('[data-ldr-n]', ldr), t0 = performance.now(), dur = 1700;
    requestAnimationFrame(() => ldr.classList.add('go'));
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); n.textContent = String(Math.round(p * 100)).padStart(2, '0'); ldr.style.setProperty('--p', p); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    setTimeout(() => { ldr.classList.add('out'); ldr.dispatchEvent(new Event('lm:done')); setTimeout(() => ldr.remove(), 1000); }, dur + 500);
  }
  if (gate && !ok()) { gate.hidden = false; lock(true); requestAnimationFrame(() => gate.classList.add('show')); afterLoader(() => setTimeout(() => { const d = $('[name=d]', gate); d && d.focus(); }, 500)); } else afterLoader(() => setTimeout(enter, 250));
  const f = gate && $('[data-dob]', gate);
  if (f) {
    const ins = ['d', 'm', 'y'].map((n) => f[n]), err = $('[data-dob-err]', f);
    ins.forEach((el, i) => el.addEventListener('input', () => { el.value = el.value.replace(/\D/g, ''); if (el.value.length === el.maxLength && ins[i + 1]) ins[i + 1].focus(); err.hidden = true; }));
    const eb = $('[data-enter-btn]', f); f.email.addEventListener('input', () => { eb.textContent = /^\S+@\S+\.\S+$/.test(f.email.value.trim()) ? 'Entrar y recibir mi 10%' : 'Entrar'; });
    ins.forEach((el, i) => el.addEventListener('keydown', (e) => { if (e.key === 'Backspace' && !el.value && ins[i - 1]) ins[i - 1].focus(); }));
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = +f.d.value, m = +f.m.value, y = +f.y.value, now = new Date(), dt = new Date(y, m - 1, d);
      const bad = (msg) => { err.textContent = msg; err.hidden = false; };
      if (!d || !m || f.y.value.length !== 4) return bad('Escribe día, mes y año completos.');
      if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d || dt > now || y < 1900) return bad('Revisa la fecha, parece que no existe.');
      let age = now.getFullYear() - y; if (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d)) age--;
      if (age < 18) { f.innerHTML = '<p class="it" style="font-size:28px;margin:8px 0 0">Aquí te esperamos cuando cumplas 18.</p>'; return; }
      try { sessionStorage.setItem('lm_age_s', '1'); if (f.r.checked) localStorage.setItem('lm_age_until', String(Date.now() + 30 * 864e5)); } catch (e2) {}
      const em = (f.email.value || '').trim();
      if (/^\S+@\S+\.\S+$/.test(em)) {
        fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em, source: 'edad' }) }).catch(() => {});
        set('lm_code', 'BIENVENIDO10'); window.dispatchEvent(new Event('lm:code'));
        setTimeout(() => toast('Listo. Tu 10% de bienvenida (código <b>BIENVENIDO10</b>) ya está aplicado en tu carrito.'), 900);
      }
      gate.classList.remove('show'); gate.classList.add('bye'); lock(false); setTimeout(() => { gate.hidden = true; enter(); }, calm ? 0 : 550);
    });
  }

  /* barra de avisos que rota */
  const bar = $('#bar');
  if (bar) {
    if (get('lm_bar2', false)) bar.hidden = true;
    $('button', bar).addEventListener('click', () => { bar.hidden = true; set('lm_bar2', true); });
    const items = $$('.ann-i', bar); let i = 0; items[0] && items[0].classList.add('on');
    if (items.length > 1 && !calm) setInterval(() => { items[i].classList.replace('on', 'off'); const prev = items[i]; setTimeout(() => prev.classList.remove('off'), 700); i = (i + 1) % items.length; items[i].classList.add('on'); }, 4200);
  }

  /* header: sólido al bajar y se esconde al seguir bajando */
  const hdr = $('.hdr'); let last = 0;
  const onHdr = () => { const y = scrollY; hdr.classList.toggle('solid', y > 40); hdr.classList.toggle('hide', y > last && y > 600 && !document.body.style.overflow); last = y; };
  addEventListener('scroll', onHdr, { passive: true }); onHdr();

  /* apariciones: todo entra igual (blur + sube + aparece), una sola vez, con escalonado entre hermanos.
     Ya no se desvanece al salir por arriba: así el scroll se siente parejo. */
  const AUTO = '.head > .badge, .head > .kick, .rtabs, .score, .rc, .ugc-h, .ugc, .fq-l, .faq details, .cgal-h, .cgal, .pz-tabs, .pz-prev, form.pz-form:not(.pz-quote), .chs .ch, .quote, .mgrid, .more-l, .duo > .pcard, .wide, .trust > .tr, .bgrid > .bc, .close .wrap > *, .evb > *, .ftop > *, .foot .legal, .pg > *, .ph-h > *, .phero, .pbody > *, .feat, .legalp > *';
  $$(AUTO).forEach((el) => { if (!el.closest('.hero, .menu, .drawer, dialog, .gate')) el.classList.add('rv'); });
  /* dentro de carruseles horizontales no se anima cada pieza (quedarían escondidas fuera de pantalla) */
  $$('.rv').forEach((el) => { const p = el.parentElement; if (p && p.scrollWidth > p.clientWidth + 4 && getComputedStyle(p).overflowX !== 'visible') el.classList.remove('rv'); });
  const rvs = $$('.rv');
  const sib = new Map();
  rvs.forEach((el) => { const p = el.parentElement, n = sib.get(p) || 0; sib.set(p, n + 1); el.style.setProperty('--d', (Math.min(n, 5) * 0.08).toFixed(2) + 's'); });
  const show = (el) => {
    el.classList.add('in');
    const d = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
    setTimeout(() => { el.classList.remove('rv', 'in'); el.style.removeProperty('--d'); }, 1300 + d * 1000);
  };
  if (calm || !('IntersectionObserver' in window)) rvs.forEach((el) => el.classList.remove('rv'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    rvs.forEach((el) => io.observe(el));
  }
  window.LMU.repaint = () => {};
  const io2 = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('seen'); io2.unobserve(e.target); } }), { threshold: .35 });
  $$('.stn,.plan').forEach((el) => io2.observe(el));

  /* menú circular */
  const menu = $('#menu');
  const openMenu = () => { menu.classList.add('open'); lock(true); $$('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', 'true')); $$('nav a', menu).forEach((a, i) => a.style.transitionDelay = (0.3 + i * 0.07) + 's'); };
  const closeMenu = () => { const ls = $$('nav a', menu); ls.forEach((a, i) => a.style.transitionDelay = ((ls.length - 1 - i) * 0.04) + 's'); menu.classList.remove('open'); $$('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', 'false')); setTimeout(() => lock(false), 650); };
  $$('[data-menu]').forEach((b) => b.addEventListener('click', openMenu));
  $$('[data-menu-close], #menu nav a').forEach((b) => b.addEventListener('click', closeMenu));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* links que dependen de la configuración */
  $$('[data-cfg-link]').forEach((a) => { const u = (LM.links || {})[a.dataset.cfgLink]; if (u) { a.href = u; a.hidden = false; } });
  $$('[data-wa-help]').forEach((a) => a.addEventListener('click', (e) => { const u = wa('Quihubo, tengo una duda sobre Los Muertos Mezcal'); if (!u) { e.preventDefault(); a.textContent = 'WhatsApp muy pronto'; return; } a.href = u; }));
  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
}
