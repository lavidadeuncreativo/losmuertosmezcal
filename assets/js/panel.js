/* La trastienda · panel de Los Muertos Mezcal (v27)
   Inicio: todo el negocio en una vista. Pedidos con guía y WhatsApp. Clientes: a quién escribirle hoy, con qué mensaje y con qué cupón.
   Ventas manuales, inventario y reseñas. Todo habla con /api/panel; la sesión es una cookie HttpOnly. */
(function () {
  'use strict';
  var SITE = 'https://losmuertosmezcal.mx';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return n == null ? '' : '$' + Number(n).toLocaleString('es-MX', { maximumFractionDigits: 0 }); };
  var dt = function (d) { return d instanceof Date ? d : new Date(d && d.length === 10 ? d + 'T12:00:00' : d); };
  var when = function (d, long) { if (!d) return ''; return dt(d).toLocaleDateString('es-MX', long ? { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }); };
  var DAY = 864e5;
  var daysAgo = function (d) { return d ? (Date.now() - dt(d)) / DAY : Infinity; };
  var ago = function (d) {
    var m = (Date.now() - dt(d)) / 6e4;
    if (m < 1) return 'ahora'; if (m < 60) return 'hace ' + Math.round(m) + ' min'; if (m < 1440) return 'hace ' + Math.round(m / 60) + ' h';
    if (m < 2880) return 'ayer'; if (m < 60 * 24 * 45) return 'hace ' + Math.round(m / 1440) + ' días'; return when(d);
  };
  var key = function (d) { var t = dt(d); t = new Date(t.getTime() - t.getTimezoneOffset() * 6e4); return t.toISOString().slice(0, 10); };
  var today = function () { return key(new Date()); };
  var plus = function (n) { return key(new Date(Date.now() + n * DAY)); };
  var fold = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var firma = function () { try { return localStorage.getItem('lm_firma') || 'Cava'; } catch (e) { return 'Cava'; } };
  var plural = function (n, a, b) { return n === 1 ? a : b; };

  var LABEL = { pendiente_pago: 'Sin pagar', nuevo: 'Nuevo', preparando: 'Preparando', enviado: 'Enviado', entregado: 'Entregado', cancelado: 'Cancelado', pago_rechazado: 'Pago rechazado', expirado: 'Pago vencido' };
  var PAID = ['nuevo', 'preparando', 'enviado', 'entregado', 'confirmado', 'programado'];
  var SKU_OF = { negra: 'negra', blanca: 'blanca', ceramica: 'ceramica' };
  var PAGO = { efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta', otro: 'Otro' };
  var TIPO = { entrada: 'Entrada', ajuste: 'Ajuste de conteo', venta_web: 'Venta en la página', venta_manual: 'Venta manual', cancelacion: 'Pedido cancelado', anulacion: 'Venta anulada' };
  var PROD = { blanca: 'Etiqueta Blanca', negra: 'Etiqueta Negra', ceramica: 'Cerámica' };
  var SHORT = { negra: 'Etiqueta Negra', blanca: 'Etiqueta Blanca', espadin_sin: 'Espadín sin marbete', ceramica: 'Cerámica' };
  var SKC = { negra: 'var(--c1)', blanca: 'var(--c2)', ceramica: 'var(--c3)', espadin_sin: 'var(--c4)' };
  var LOW = 5;
  var TABS = [['atender', 'Por atender', ['nuevo', 'preparando']], ['enviado', 'En camino', ['enviado']], ['entregado', 'Entregados', ['entregado']], ['sinpagar', 'Sin pagar', ['pendiente_pago']], ['cerrados', 'Cancelados', ['cancelado', 'pago_rechazado', 'expirado']], ['todos', 'Todos', null]];
  var VIEWS = ['inicio', 'pedidos', 'clientes', 'ventas', 'inv', 'res'];
  var TITLE = { inicio: 'Inicio', pedidos: 'Pedidos', clientes: 'Clientes', ventas: 'Ventas', inv: 'Bodega', res: 'Reseñas' };

  var S = { view: 'inicio', orders: [], sum: null, res: [], crm: null, ventas: null, inv: null, skus: {}, meta: null, tab: 'atender', q: '', cq: '', seg: 'hoy', cur: null, cc: null, period: 'mes', chart: 'dia', resTab: 'pendiente', vtab: 'todas', sheet: null, busy: false, loaded: false, C: null, comp: null };

  function api(action, data) {
    return fetch('/api/panel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(Object.assign({ action: action }, data || {})) })
      .then(function (r) { return r.json().catch(function () { return { error: 'Respuesta inesperada del servidor.' }; }).then(function (j) { j.__s = r.status; return j; }); })
      .then(function (j) { if (j.__s === 401 && j.login) { showLogin('Tu sesión terminó. Vuelve a entrar.'); throw j; } return j; });
  }
  function toast(t, bad) { var el = $('#toast'); el.textContent = t; el.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(function () { el.className = 'toast'; }, 2800); }
  function copy(t, msg) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast(msg || 'Copiado.'); }).catch(function () { toast('No se pudo copiar.', true); }); }
  function countUp(el) {
    var to = Number(el.dataset.n) || 0, f = el.dataset.f, put = function (v) { el.textContent = f === 'm' ? money(v) : f === 'p' ? Math.round(v) + '%' : Math.round(v).toLocaleString('es-MX'); };
    if (calm || !to) return put(to);
    var t0 = performance.now(), d = 1100; (function s(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(2, -10 * k); put(to * (k === 1 ? 1 : e)); if (k < 1) requestAnimationFrame(s); })(t0);
  }
  var haptic = function () { try { if (navigator.vibrate) navigator.vibrate(6); } catch (e) {} };

  /* ---------- modo Muerte / Vida ---------- */
  $('#theme').addEventListener('click', function (e) {
    var b = e.target.closest('[data-t]'); if (!b) return;
    document.documentElement.dataset.theme = b.dataset.t; try { localStorage.setItem('lm_panel_t', b.dataset.t); } catch (x) {}
  });

  /* ---------- entrar y salir ---------- */
  function showLogin(msg) { $('#app').hidden = true; $('#login').hidden = false; $('#lg-msg').textContent = msg || ''; setTimeout(function () { $('#lg-p').focus(); }, 50); }
  $('#lg-f').addEventListener('submit', function (e) {
    e.preventDefault(); var b = $('#lg-f button'); b.disabled = true; $('#lg-msg').textContent = '';
    api('login', { password: $('#lg-p').value }).then(function (j) { b.disabled = false; if (!j.ok) { $('#lg-msg').textContent = j.error || 'No se pudo entrar.'; return; } $('#lg-p').value = ''; boot(); }).catch(function () { b.disabled = false; });
  });
  $('#out').addEventListener('click', function () { api('logout').then(function () { showLogin('Cerraste sesión.'); }); });

  function boot() {
    api('me').then(function (j) {
      if (!j.ok) return; S.meta = j; S.skus = j.skus || {};
      $('#login').hidden = true; $('#app').hidden = false;
      var m = /[?&]v=(\w+)/.exec(location.search), p = /[?&]p=(LM-[A-Z0-9]+)/.exec(location.search);
      show(p ? 'pedidos' : m && VIEWS.indexOf(m[1]) > -1 ? m[1] : 'inicio', true);
      loadAll().then(function () { if (p) openOrder(p[1]); });
    }).catch(function () {});
  }
  function loadAll() {
    return Promise.all([api('list'), api('resumen'), api('resenas'), api('clientes'), api('cotizaciones')]).then(function (r) {
      if (r[4] && r[4].ok) S.cot = (r[4].cotizaciones || []).map(function (c) { c.status = c.status || 'nueva'; return c; });
      if (r[0].ok) S.orders = r[0].orders || [];
      if (r[1].ok) { S.sum = r[1]; S.skus = r[1].skus || S.skus; }
      if (r[2].ok) S.res = r[2].resenas || [];
      if (r[3].ok) S.crm = r[3];
      S.C = null; S.loaded = true; counts(); render();
    }).catch(function () {});
  }
  function refreshSum() { return Promise.all([api('resumen'), api('clientes')]).then(function (r) { if (r[0].ok) S.sum = r[0]; if (r[1].ok) S.crm = r[1]; S.C = null; counts(); if (S.view === 'inicio' || S.view === 'clientes') render(); }).catch(function () {}); }
  function counts() {
    var n = S.orders.filter(function (o) { return o.status === 'nuevo'; }).length, r = S.res.filter(function (x) { return x.status === 'pendiente'; }).length, c = S.sum ? custs().todo.length : 0;
    $$('[data-cnt=pedidos]').forEach(function (e) { e.textContent = n || ''; });
    $$('[data-cnt=res]').forEach(function (e) { e.textContent = r || ''; });
    $$('[data-cnt=clientes]').forEach(function (e) { e.textContent = c || ''; });
  }

  /* =========================================================
     Navegación estilo iOS: barra flotante de vidrio con lente que se desliza (y se arrastra),
     título grande que se encoge al bajar y cambio de pantalla con desenfoque.
     ========================================================= */
  var dock = $('#dock'), lens = $('#dock .lens');
  function moveLens(b, instant) {
    b = b || $('#dock [aria-current]'); if (!b) return;
    if (instant) lens.style.transition = 'none';
    lens.style.width = b.offsetWidth + 'px'; lens.style.transform = 'translateX(' + b.offsetLeft + 'px)';
    if (instant) { void lens.offsetWidth; lens.style.transition = ''; }
  }
  var swapT = 0;
  function show(v, first) {
    if (VIEWS.indexOf(v) < 0) v = 'inicio';
    var prev = S.view !== v && !first ? $('#v-' + S.view) : null; S.view = v;
    $$('[data-view]').forEach(function (b) { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    moveLens(null, first); $('#ttl').textContent = TITLE[v];
    try { if (!first) history.replaceState(null, '', v === 'inicio' ? '/panel' : '/panel?v=' + v); } catch (e) {}
    var swap = function () {
      VIEWS.forEach(function (x) { var el = $('#v-' + x); el.hidden = x !== v; el.classList.remove('v-out', 'v-in'); });
      var cur = $('#v-' + v); void cur.offsetWidth; if (!calm) cur.classList.add('v-in');
      if (!first) window.scrollTo(0, 0);
      render();
      if (v === 'ventas') loadVentas(); if (v === 'inv') loadInv();
    };
    clearTimeout(swapT);
    if (prev && !calm) { prev.classList.remove('v-in'); prev.classList.add('v-out'); swapT = setTimeout(swap, 190); } else swap();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (b && !dock.dataset.drag) { haptic(); show(b.dataset.view); } });
  addEventListener('resize', function () { moveLens(null, true); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (!dock.dataset.drag) moveLens(null, true); }).observe($('#dock [data-view]'));
  /* arrastrar el dedo sobre la barra mueve la lente; al soltar, entra a esa sección */
  (function () {
    var down = false, sx = 0, moved = false, btns = function () { return $$('#dock [data-view]'); };
    dock.addEventListener('pointerdown', function (e) { if (e.button) return; down = true; moved = false; sx = e.clientX; dock.classList.add('press'); });
    dock.addEventListener('pointermove', function (e) {
      if (!down) return; if (!moved && Math.abs(e.clientX - sx) < 8) return;
      if (!moved) { moved = true; dock.dataset.drag = '1'; try { dock.setPointerCapture(e.pointerId); } catch (x) {} }
      var r = dock.getBoundingClientRect(), x = e.clientX - r.left, bs = btns(), hit = bs.reduce(function (a, b) { return Math.abs(b.offsetLeft + b.offsetWidth / 2 - x) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - x) ? b : a; });
      lens.style.transform = 'translateX(' + Math.max(4, Math.min(r.width - lens.offsetWidth - 4, x - lens.offsetWidth / 2)) + 'px)';
      bs.forEach(function (b) { b.classList.toggle('hov', b === hit); });
    });
    var end = function (e) {
      if (!down) return; down = false; dock.classList.remove('press');
      if (moved) { var h = $('#dock .hov'); $$('#dock .hov').forEach(function (b) { b.classList.remove('hov'); }); if (h && h.dataset.view !== S.view) { haptic(); show(h.dataset.view); } else moveLens(); setTimeout(function () { delete dock.dataset.drag; }, 0); }
    };
    dock.addEventListener('pointerup', end); dock.addEventListener('pointercancel', end);
  })();
  /* al bajar, la barra se hace chiquita (como en iOS); al subir, regresa. El título grande pasa a la barra de arriba. */
  (function () {
    var y0 = scrollY, tk = false;
    addEventListener('scroll', function () {
      if (tk) return; tk = true;
      requestAnimationFrame(function () { tk = false; var y = scrollY, d = y - y0; if (Math.abs(d) > 6) { dock.classList.toggle('mini', d > 0 && y > 140); y0 = y; } $('#top').classList.toggle('scrolled', y > 8); });
    }, { passive: true });
  })();
  var tio = null;
  function watchTitle() {
    if (tio) tio.disconnect(); if (!('IntersectionObserver' in window)) return;
    var h = $('#v-' + S.view + ' h1'); if (!h) { $('#top').classList.remove('tt'); return; }
    tio = new IntersectionObserver(function (es) { $('#top').classList.toggle('tt', !es[0].isIntersecting && es[0].boundingClientRect.top < 80); }, { rootMargin: '-64px 0px 0px 0px' });
    tio.observe(h);
  }

  function render() {
    var f = { inicio: rInicio, pedidos: rPedidos, clientes: rClientes, ventas: rVentas, inv: rInv, res: rRes }[S.view]; f(); watchTitle();
  }
  var skel = function (rows) { var h = ''; for (var i = 0; i < (rows || 4); i++) h += '<div class="sk" style="height:' + (i ? 58 : 120) + 'px;margin-bottom:12px"></div>'; return h; };

  /* =========================================================
     Clientes: se arman juntando pedidos de la página y ventas manuales por teléfono, correo o nombre
     ========================================================= */
  var digits = function (p) { var d = String(p || '').replace(/\D/g, ''); return d.length >= 10 ? d.slice(-10) : ''; };
  var waPhone = function (p) { var d = digits(p); return d ? '52' + d : ''; };
  var firstName = function (n) { var f = String(n || '').trim().split(/\s+/)[0] || ''; return f ? f.charAt(0).toUpperCase() + f.slice(1).toLowerCase() : ''; };
  var SMALL = { de: 1, del: 1, la: 1, las: 1, los: 1, y: 1 };
  var niceName = function (n) { return String(n || '').trim().split(/\s+/).map(function (w, i) { w = w.toLowerCase(); return i && SMALL[w] ? w : w.charAt(0).toUpperCase() + w.slice(1); }).join(' '); };
  function custs() {
    if (S.C) return S.C;
    var by = {}, alias = {}, ev = [], crm = S.crm || { cupones: [], toques: [], notas: [] };
    var kOf = function (phone, email, name) {
      var d = digits(phone), m = String(email || '').trim().toLowerCase(), n = fold(name).trim();
      if (d) { if (m) alias['mail:' + m] = 'tel:' + d; return 'tel:' + d; }
      if (m) return alias['mail:' + m] || 'mail:' + m;
      return n ? 'nom:' + n : '';
    };
    /* primera vuelta: ligar correos con teléfonos */
    (S.sum ? S.sum.orders : []).forEach(function (o) { kOf(o.customer_phone, o.customer_email, o.customer_name); });
    var get = function (k, name, phone, email) {
      var c = by[k] || (by[k] = { key: k, name: '', phone: '', email: '', ev: [], total: 0, n: 0, first: null, last: null, skus: {}, coupons: [], toques: [], nota: '', reviews: [] });
      if (name && (!c.name || c.name === c.name.toUpperCase())) c.name = niceName(name); if (phone && !c.phone) c.phone = phone; if (email && !c.email) c.email = String(email).toLowerCase();
      return c;
    };
    (S.sum ? S.sum.orders : []).forEach(function (o) {
      if (PAID.indexOf(o.status) < 0 || !o.paid_at) return;
      var k = kOf(o.customer_phone, o.customer_email, o.customer_name), u = {};
      (o.items || []).forEach(function (i) { var s = SKU_OF[i.id]; if (s) u[s] = (u[s] || 0) + (Number(i.quantity) || 1); });
      var e = { at: dt(o.paid_at), ch: 'web', total: Number(o.total || 0), u: u, key: k, ref: o.reference, o: o, estado: o.estado };
      ev.push(e); if (k) get(k, o.customer_name, o.customer_phone, o.customer_email).ev.push(e);
    });
    (S.sum ? S.sum.ventas : []).forEach(function (v) {
      var k = kOf(v.telefono, '', v.cliente), u = {}; u[v.sku] = Number(v.qty) || 0;
      var e = { at: dt(v.fecha), ch: 'man', total: Number(v.total || 0), u: u, key: k, ref: 'VM-' + v.id, v: v };
      ev.push(e); if (k) get(k, v.cliente, v.telefono, '').ev.push(e);
    });
    crm.cupones.forEach(function (c) { var k = kOf(c.customer_phone, c.customer_email, c.customer_name); if (k && by[k]) by[k].coupons.push(c); else if (k && c.status === 'activo') get(k, c.customer_name, c.customer_phone, c.customer_email).coupons.push(c); });
    crm.toques.forEach(function (t) { var k = by[t.cliente] ? t.cliente : alias[t.cliente]; if (k && by[k]) by[k].toques.push(t); });
    crm.notas.forEach(function (n) { if (by[n.cliente]) by[n.cliente].nota = n.nota || ''; });
    var list = Object.keys(by).map(function (k) {
      var c = by[k]; c.ev.sort(function (a, b) { return a.at - b.at; });
      c.n = c.ev.length; c.total = c.ev.reduce(function (s, e) { return s + e.total; }, 0);
      c.first = c.ev[0] ? c.ev[0].at : null; c.last = c.ev.length ? c.ev[c.ev.length - 1].at : null;
      c.ev.forEach(function (e) { Object.keys(e.u).forEach(function (s) { c.skus[s] = (c.skus[s] || 0) + e.u[s]; }); });
      c.fav = Object.keys(c.skus).sort(function (a, b) { return c.skus[b] - c.skus[a]; })[0] || 'negra';
      c.active = c.coupons.filter(function (x) { return x.status === 'activo'; })[0] || null;
      var fn = fold(firstName(c.name));
      c.reviews = fn ? S.res.filter(function (r) { return fold(r.name).split(/\s+/)[0] === fn && (!c.first || dt(r.created_at) >= c.first); }) : [];
      c.tags = tags(c); c.todo = sugg(c);
      return c;
    }).sort(function (a, b) { return (b.last || 0) - (a.last || 0); });
    var todo = []; list.forEach(function (c) { c.todo.forEach(function (s) { todo.push({ c: c, s: s }); }); });
    todo.sort(function (a, b) { return a.s.p - b.s.p || (b.c.last || 0) - (a.c.last || 0); });
    S.C = { by: by, alias: alias, list: list, ev: ev, todo: todo };
    return S.C;
  }
  function tags(c) {
    var t = [];
    if (c.n >= 2) t.push(['rep', 'Repite']);
    if (c.total >= 3000) t.push(['top', 'Consentido']);
    if (c.n === 1 && daysAgo(c.last) < 30) t.push(['new', 'Nuevo']);
    if (daysAgo(c.last) > 150) t.push(['zz', 'Dormido']);
    if (c.active) t.push(['cup', 'Cupón sin usar']);
    return t;
  }
  /* reglas de estrategia: qué hacer con cada cliente hoy */
  var RULE = {
    experiencia: { t: '¿Cómo llegó?', why: 'Le llegó hace unos días. Pregúntale cómo le fue.', p: 1 },
    resena: { t: 'Pedir reseña', why: 'Ya lo probó. Es buen momento para pedirle su reseña.', p: 2 },
    cupon: { t: 'Recordar su cupón', why: 'Tiene un cupón sin usar.', p: 3 },
    recompra: { t: 'Volver a escribirle', why: 'Hace tiempo que no compra.', p: 4 }
  };
  function touched(c, tipo, ref, within) {
    return c.toques.some(function (t) {
      if (t.estado === 'saltado') return t.tipo === tipo && t.hasta && t.hasta > today();
      var same = t.tipo === tipo || (tipo === 'experiencia' && t.tipo === 'llego');
      return same && (ref ? t.ref === ref : true) && (within ? daysAgo(t.created_at) < within : true);
    });
  }
  function sugg(c) {
    var out = [], last = c.ev[c.ev.length - 1]; if (!last || !digits(c.phone)) return out;
    var o = last.o, got = o ? (o.delivered_at || (o.shipped_at && daysAgo(o.shipped_at) > 4 ? o.shipped_at : null)) : last.at;
    if (o && got && daysAgo(got) >= 2 && daysAgo(got) <= 8 && !touched(c, 'experiencia', last.ref)) out.push({ tipo: 'experiencia', ref: last.ref, p: 1, d: got });
    var since = got ? daysAgo(got) : Infinity;
    if (since >= (o ? 7 : 5) && since <= 30 && !c.reviews.length && !touched(c, 'resena', last.ref)) out.push({ tipo: 'resena', ref: last.ref, p: 2, d: got });
    if (c.active && daysAgo(c.active.activated_at || c.active.created_at) >= 20 && daysAgo(c.active.activated_at || c.active.created_at) <= 90 && !touched(c, 'cupon', null, 30)) out.push({ tipo: 'cupon', ref: c.active.code, p: 3 });
    if (daysAgo(c.last) >= 75 && daysAgo(c.last) <= 240 && !touched(c, 'recompra', null, 60)) out.push({ tipo: 'recompra', ref: '', p: 4 });
    return out.slice(0, 1);
  }
  /* fechas que mueven ventas: campañas de temporada */
  function occasions() {
    var y = new Date().getFullYear(), t = dt(today());
    var thirdSunJune = function (yy) { var d = new Date(yy, 5, 1); d.setDate(1 + ((7 - d.getDay()) % 7) + 14); return d; };
    var mk = function (yy) { return [['sanvalentin', 'San Valentín', new Date(yy, 1, 14), 21], ['madres', 'Día de las Madres', new Date(yy, 4, 10), 21], ['padre', 'Día del Padre', thirdSunJune(yy), 21], ['muertos', 'Día de Muertos', new Date(yy, 10, 2), 28], ['navidad', 'Navidad', new Date(yy, 11, 24), 28], ['anio', 'Año Nuevo', new Date(yy, 11, 31), 6]]; };
    return mk(y).concat(mk(y + 1)).map(function (o) { return { k: o[0], name: o[1], date: o[2], win: o[3], tag: 'temporada-' + o[0] + '-' + o[2].getFullYear(), days: Math.ceil((o[2] - t) / DAY) }; })
      .filter(function (o) { return o.days >= 0; }).sort(function (a, b) { return a.days - b.days; });
  }

  /* =========================================================
     Mensajes de WhatsApp: naturales, con versiones, y se guardan en el historial del cliente
     ========================================================= */
  var cupLine = function (d) { return d.cupon ? '\n\nY no se te olvide: con el código ' + d.cupon + ' tienes ' + d.pct + '% en tu siguiente compra.' : ''; };
  var OCC_MSG = {
    muertos: function (d) { return 'Hola ' + d.n + ', ya se viene Día de Muertos. Si este año quieres poner un mezcal en la ofrenda para los que se adelantaron, la Etiqueta Negra está hecha para eso: ' + SITE + '/etiqueta-negra' + cupLine(d); },
    navidad: function (d) { return 'Hola ' + d.n + ', soy ' + d.f + ' de Los Muertos Mezcal. ¿Ya tienes los regalos? Este año armamos kits en caja de madera grabada y botellas de cerámica pintadas con el nombre que quieras. Si te late, te mando opciones.' + cupLine(d); },
    anio: function (d) { return 'Hola ' + d.n + ', para brindar por el año que se va y por el que llega, aquí andamos. Si quieres una botella antes del 31, dime y te digo cuándo te llega.' + cupLine(d); },
    padre: function (d) { return 'Hola ' + d.n + ', se viene el Día del Padre. Una botella con su nombre pintado a mano es de esos regalos que se quedan en la vitrina. ¿Te mando cómo queda? ' + SITE + '/ceramica' + cupLine(d); },
    madres: function (d) { return 'Hola ' + d.n + ', se viene el 10 de mayo. Si tu mamá es de las que brindan, tenemos cerámica pintada a mano con dedicatoria: ' + SITE + '/ceramica' + cupLine(d); },
    sanvalentin: function (d) { return 'Hola ' + d.n + ', para el 14 de febrero: una botella con su nombre y una fecha que solo ustedes entienden. Te ayudo a armarla: ' + SITE + '/ceramica' + cupLine(d); }
  };
  var TPL = {
    confirmar: { t: 'Confirmar pedido', for: 'o', v: [
      function (d) { return 'Hola ' + d.n + ', soy ' + d.f + ' de Los Muertos Mezcal.\n\nYa nos llegó tu pedido ' + d.ref + ': ' + d.items + '. ' + (d.cer ? 'Como pediste cerámica, antes de pintarla te mando por aquí una prueba para que la apruebes.' : 'Ya lo estamos preparando y en cuanto salga te mando por aquí tu número de guía.') + (d.track ? '\n\nAquí puedes ver cómo va: ' + d.track : '') + '\n\nCualquier cosa, aquí ando.'; },
      function (d) { return '¡Quihubo ' + d.n + '! Aquí ' + d.f + ', de Los Muertos. Gracias por tu pedido (' + d.ref + '). ' + (d.cer ? 'Antes de pintar tu cerámica te mando una prueba por aquí.' : 'Lo empacamos con cariño y te aviso en cuanto salga.') + (d.track ? '\nSeguimiento: ' + d.track : ''); }] },
    camino: { t: 'Ya va en camino', for: 'o', v: [
      function (d) { return 'Hola ' + d.n + ', tu mezcal ya va en camino.\n\n' + (d.guia ? 'Salió por ' + d.carrier + ' con la guía ' + d.guia + '.' : 'Ya salió por paquetería.') + (d.track ? '\nAquí ves la foto del paquete y cómo rastrearlo: ' + d.track : '') + '\n\nSi algo llega golpeado, mándame foto en cuanto lo recibas y lo resolvemos.'; },
      function (d) { return d.n + ', ¡ya salió! ' + (d.guia ? d.carrier + ', guía ' + d.guia + '.' : '') + (d.track ? '\nLo puedes seguir aquí: ' + d.track : '') + '\nCualquier detalle con el paquete, me avisas.'; }] },
    experiencia: { t: '¿Cómo llegó?', for: 'oc', v: [
      function (d) { return 'Hola ' + d.n + ', soy ' + d.f + ' de Los Muertos Mezcal. ¿Cómo llegó tu mezcal? Quería asegurarme de que todo bien con el paquete. Cualquier cosa aquí ando.'; },
      function (d) { return '¡Quihubo ' + d.n + '! ¿Ya le diste el primer trago? Cuéntame qué tal llegó todo, que me quedo con el pendiente.'; }] },
    resena: { t: 'Pedir reseña', for: 'oc', v: [
      function (d) { return 'Hola ' + d.n + ', ¿qué tal te pareció el mezcal? Si te gustó, nos ayudas muchísimo dejando tu reseña aquí, toma un minuto:\n' + d.resena + '\n\nGracias por brindar con nosotros.'; },
      function (d) { return d.n + ', pregunta rápida: ¿con quién lo brindaste? Si nos lo cuentas en una reseña, la publicamos en la página:\n' + d.resena + cupLine(d); }] },
    cupon: { t: 'Recordar su cupón', for: 'oc', need: 'cupon', v: [
      function (d) { return 'Hola ' + d.n + ', te escribe ' + d.f + ' de Los Muertos. Nomás para recordarte que tienes ' + d.pct + '% de descuento en tu siguiente botella con el código ' + d.cupon + '. Lo pones al pagar en losmuertosmezcal.mx'; },
      function (d) { return d.n + ', tu código ' + d.cupon + ' sigue vivo: ' + d.pct + '% en tu siguiente compra. Por si se te antoja otra o quieres regalar una.\n' + SITE; }] },
    recompra: { t: 'Volver a escribirle', for: 'c', v: [
      function (d) { return 'Hola ' + d.n + ', ¿cómo has estado? Soy ' + d.f + ' de Los Muertos Mezcal. ¿Ya se acabó la ' + d.prod + '? Si quieres otra, te la mando.' + cupLine(d); },
      function (d) { return 'Hola ' + d.n + ', hace rato que no brindamos. Acaba de salir tanda nueva de ' + d.prod + '. Aquí está por si se te antoja: ' + SITE + cupLine(d); }] },
    temporada: { t: 'Temporada', for: 'c', v: [function (d) { var o = occasions()[0]; return (OCC_MSG[o.k] || OCC_MSG.navidad)(d); }] },
    gracias: { t: 'Gracias por tu compra', for: 'c', v: [
      function (d) { return 'Gracias por tu compra, ' + d.n + '. Que el primer trago sea para alguien que valga la pena. Cuando quieras otra, aquí estoy.' + cupLine(d); }] },
    llego: { t: '¿Ya llegó?', for: 'o', v: [
      function (d) { return 'Hola ' + d.n + ', ¿ya te llegó tu mezcal? Ojalá el primer trago haya sido para alguien que valga la pena.\n\nSi te late, cuéntanos qué te pareció, nos ayuda muchísimo:\n' + d.resena + cupLine(d); }] },
    libre: { t: 'Mensaje libre', for: 'oc', v: [function (d) { return 'Hola ' + d.n + ', '; }] }
  };
  var itemsNice = function (items) { var a = (items || []).map(function (i) { return (i.quantity || 1) + ' ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, ''); }); return a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : (a[0] || 'tu mezcal'); };
  var trackLink = function (o) { return o && o.track_token ? SITE + '/pedido?t=' + o.track_token : ''; };
  function msgData(c, o) {
    var cup = c && c.active ? c.active : null, prodKey = o ? ((o.items || []).map(function (i) { return SKU_OF[i.id]; }).filter(Boolean)[0] || 'negra') : (c ? c.fav : 'negra');
    return {
      n: firstName(c ? c.name : o && o.customer_name) || 'qué tal', f: firma(), ref: o ? o.reference : '', items: o ? itemsNice(o.items) : '',
      cer: o ? (o.items || []).some(function (i) { return i.id === 'ceramica' || i.custom; }) : false, track: trackLink(o), guia: o ? o.tracking_number : '', carrier: o ? (o.carrier || 'paquetería') : '',
      cupon: cup ? cup.code : (o && o.next_coupon) || '', pct: cup ? cup.pct : 10,
      resena: SITE + '/?resena=' + (prodKey === 'espadin_sin' ? 'negra' : prodKey), prod: prodKey === 'blanca' ? 'Etiqueta Blanca' : prodKey === 'ceramica' ? 'cerámica' : 'Etiqueta Negra'
    };
  }
  /* compositor: plantillas, otra versión, insertar datos, vista tipo burbuja de WhatsApp */
  function composer(ctx) {
    S.comp = ctx; var list = Object.keys(TPL).filter(function (k) { var f = TPL[k].for; return (ctx.o ? f.indexOf('o') > -1 : f.indexOf('c') > -1) && (TPL[k].need !== 'cupon' || ctx.d.cupon); });
    if (list.indexOf(ctx.tpl) < 0) ctx.tpl = list[0]; ctx.ver = ctx.ver || 0;
    var ph = waPhone(ctx.phone), t = TPL[ctx.tpl], text = t.v[ctx.ver % t.v.length](ctx.d);
    var ins = [['n', 'Nombre'], ['cupon', 'Cupón'], ['resena', 'Liga de reseña'], ['track', 'Seguimiento']].filter(function (x) { return ctx.d[x[0]]; });
    return '<div class="comp">' + (ph ? '' : '<p class="alert">No hay un WhatsApp válido. Copia el mensaje y mándalo a mano.</p>') +
      '<div class="tpls" role="group" aria-label="Plantillas">' + list.map(function (k) { return '<button type="button" data-tpl="' + k + '" aria-pressed="' + (ctx.tpl === k) + '">' + TPL[k].t + '</button>'; }).join('') + '</div>' +
      '<div class="wa-bg"><div class="bub"><label class="sr" for="wa-t">Mensaje</label><textarea id="wa-t" rows="7">' + esc(text) + '</textarea><span class="bt-meta">' + new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) + ' ✓✓</span></div></div>' +
      '<div class="ins">' + (t.v.length > 1 ? '<button type="button" class="lnk" data-ver>Otra versión</button>' : '') + (ins.length ? '<span>Insertar:</span>' + ins.map(function (x) { return '<button type="button" data-ins="' + x[0] + '">' + x[1] + '</button>'; }).join('') : '') + '</div>' +
      '<div class="acts" style="margin-top:12px">' + (ph ? '<a class="btn wa" data-wa target="_blank" rel="noopener" href="#"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg>Abrir WhatsApp</a>' : '') + '<button type="button" class="btn sec" data-copy-wa>Copiar</button>' + (ph ? '' : '<button type="button" class="btn sec" data-sent>Ya lo mandé</button>') + '</div>' +
      '<label class="firma">Firmas como <input data-firma maxlength="24" value="' + esc(firma()) + '"></label></div>';
  }
  function setWa() { var a = $('#sh-body [data-wa]'), t = $('#wa-t'); if (a && t && S.comp) a.href = 'https://wa.me/' + waPhone(S.comp.phone) + '?text=' + encodeURIComponent(t.value); }
  function logSent() {
    var c = S.comp; if (!c) return; var txt = ($('#wa-t') || {}).value || '';
    if (c.o) api('wa', { ref: c.o.reference, kind: c.tpl }).then(function () { c.o.history = (c.o.history || []).concat([{ at: new Date().toISOString(), wa: c.tpl }]); }).catch(function () {});
    var tipo = c.tpl === 'temporada' ? occasions()[0].tag : c.tpl === 'llego' ? 'experiencia' : c.tpl;
    if (c.ckey) api('toque', { cliente: c.ckey, tipo: tipo, ref: c.ref || (c.o ? c.o.reference : ''), texto: txt }).then(function (j) { if (j.ok) { S.crm && S.crm.toques.unshift(j.toque); S.C = null; counts(); if (S.sheet === 'cust') setTimeout(function () { var cc = custs().by[c.ckey]; if (cc) { S.cc = cc; } }, 0); } else if (j.__s === 503) toast(j.error, true); }).catch(function () {});
  }
  function insertAt(t, s) { var a = t.selectionStart, b = t.selectionEnd; t.value = t.value.slice(0, a) + s + t.value.slice(b); t.selectionStart = t.selectionEnd = a + s.length; t.focus(); }

  /* =========================================================
     Gráficas (SVG a mano): columnas apiladas, línea chiquita, barra por partes, medidores
     ========================================================= */
  function range(p, back) {
    var n = new Date(), y = n.getFullYear(), m = n.getMonth(), a, b;
    if (p === 'pasado') { a = new Date(y, m - 1, 1); b = new Date(y, m, 1); }
    else if (p === '30') { b = new Date(n.getTime() + DAY); b.setHours(0, 0, 0, 0); a = new Date(b.getTime() - 30 * DAY); }
    else if (p === 'anio') { a = new Date(y, 0, 1); b = new Date(y + 1, 0, 1); }
    else { a = new Date(y, m, 1); b = new Date(y, m + 1, 1); }
    if (back) { if (p === 'mes' || p === 'pasado') { a = new Date(a.getFullYear(), a.getMonth() - 1, 1); b = new Date(b.getFullYear(), b.getMonth() - 1, 1); } else if (p === 'anio') { a = new Date(y - 1, 0, 1); b = new Date(y, 0, 1); } else { var sp = b - a; b = a; a = new Date(a.getTime() - sp); } }
    return [a, b];
  }
  function inR(ev, a, b) { return ev.filter(function (e) { return e.at >= a && e.at < b; }); }
  function bucketize(a, b, unit) {
    var out = [], d = new Date(a); d.setHours(0, 0, 0, 0); var end = Math.min(b, Date.now() + DAY);
    if (unit === 'sem') { var w = (d.getDay() + 6) % 7; d = new Date(d.getTime() - w * DAY); }
    while (d < end) { var nx = unit === 'sem' ? new Date(d.getTime() + 7 * DAY) : unit === 'mes' ? new Date(d.getFullYear(), d.getMonth() + 1, 1) : new Date(d.getTime() + DAY); out.push({ a: d, b: nx }); d = nx; }
    return out;
  }
  var uSum = function (es) { var u = 0; es.forEach(function (e) { Object.keys(e.u).forEach(function (s) { u += e.u[s]; }); }); return u; };
  var tSum = function (es) { return es.reduce(function (s, e) { return s + e.total; }, 0); };
  function spark(vals) {
    var W = 120, H = 34, mx = Math.max.apply(null, vals.concat([1])), n = vals.length;
    if (n < 2) return '';
    var pts = vals.map(function (v, i) { return [i / (n - 1) * (W - 6) + 3, H - 4 - v / mx * (H - 10)]; });
    var d = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L'), l = pts[n - 1];
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path class="sa" d="' + d + 'L' + l[0] + ' ' + H + 'L3 ' + H + 'Z"/><path class="sl" d="' + d + '"/></svg>';
  }
  var nice = function (max) { if (max <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
  var axisM = function (v) { return v >= 10000 ? '$' + Math.round(v / 1000) + 'K' : money(v); };
  var topR = function (x, y, w, h, r) { r = Math.min(r, h, w / 2); if (h <= 0) return ''; return 'M' + x + ' ' + (y + h) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h) + 'Z'; };
  /* columnas apiladas con tooltip; series: [[nombre, color, fn(bucket)->valor]] */
  function columns(bks, series, o) {
    o = o || {}; var W = o.w || 720, H = o.h || 230, L = 48, B = 26, T = 12, n = bks.length;
    var tot = bks.map(function (k) { return series.reduce(function (s, se) { return s + se[2](k); }, 0); });
    var top = nice(Math.max.apply(null, tot.concat([0]))), slot = (W - L) / n, bw = Math.min(24, slot * .62);
    var y = function (v) { return H - B - v / top * (H - B - T); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="' + esc(o.label || '') + '">';
    [0, top / 2, top].forEach(function (t) { s += '<line class="gl" x1="' + L + '" x2="' + W + '" y1="' + y(t) + '" y2="' + y(t) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + (o.money ? axisM(t) : t) + '</text>'; });
    var every = Math.ceil(n / (W < 500 ? 7 : 6));
    bks.forEach(function (k, i) {
      var x = L + i * slot + (slot - bw) / 2, base = H - B, tip = [k.label];
      var segs = series.map(function (se) { return [se, se[2](k)]; }).filter(function (p) { return p[1] > 0; });
      segs.forEach(function (p, j) {
        var h = p[1] / top * (H - B - T), yy = base - h, last = j === segs.length - 1, gap = j ? 2 : 0;
        s += '<path class="b" style="--i:' + i + '" d="' + (last ? topR(x, yy, bw, h - gap, 4) : 'M' + x + ' ' + yy + 'h' + bw + 'v' + (h - gap) + 'h' + (-bw) + 'Z') + '" fill="' + p[0][1] + '"/>';
        base = yy;
      });
      series.forEach(function (se) { var v = se[2](k); if (v || series.length === 1) tip.push(se[0] + ': ' + (o.money ? money(v) : v)); });
      if (series.length > 1 && tot[i]) tip.push('Total: ' + (o.money ? money(tot[i]) : tot[i]));
      s += '<rect class="hit" x="' + (L + i * slot) + '" y="' + T + '" width="' + slot + '" height="' + (H - B - T) + '" data-tip="' + esc(tip.join('\n')) + '"/>';
      if (i % every === 0 || i === n - 1) s += '<text class="ax" x="' + (x + bw / 2) + '" y="' + (H - 7) + '" text-anchor="middle">' + esc(k.short) + '</text>';
    });
    s += '</svg>';
    var leg = series.length > 1 ? '<p class="legend">' + series.map(function (se) { return '<span><i style="background:' + se[1] + '"></i>' + se[0] + '</span>'; }).join('') + '</p>' : '';
    var tbl = '<table class="sr"><caption>' + esc(o.label || '') + '</caption><tr><th>Periodo</th>' + series.map(function (se) { return '<th>' + se[0] + '</th>'; }).join('') + '</tr>' + bks.map(function (k) { return '<tr><td>' + esc(k.label) + '</td>' + series.map(function (se) { return '<td>' + se[2](k) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
    return s + leg + tbl;
  }
  function segbar(parts) {
    var tot = parts.reduce(function (s, p) { return s + p[2]; }, 0); if (!tot) return '<p class="empty-s">Todavía no hay ventas en este periodo.</p>';
    var vis = parts.filter(function (p) { return p[2] > 0; });
    return '<div class="segb" role="img" aria-label="' + esc(vis.map(function (p) { return p[0] + ' ' + p[2]; }).join(', ')) + '">' + vis.map(function (p, i) { return '<span style="--w:' + (p[2] / tot * 100).toFixed(2) + '%;background:' + p[1] + ';--i:' + i + '" data-tip="' + esc(p[0] + ': ' + p[2] + ' ' + plural(p[2], 'botella', 'botellas') + ' (' + Math.round(p[2] / tot * 100) + '%)') + '"></span>'; }).join('') + '</div>' +
      '<ul class="segl">' + parts.map(function (p) { return '<li><i style="background:' + p[1] + '"></i><span>' + esc(p[0]) + '</span><b>' + p[2] + '</b><small>' + (tot ? Math.round(p[2] / tot * 100) : 0) + '%</small></li>'; }).join('') + '</ul>';
  }
  function meters(rows, fmt) {
    if (!rows.length) return '';
    var mx = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
    return '<ul class="meters">' + rows.map(function (r, i) { return '<li' + (r[2] ? ' data-ck="' + esc(r[2]) + '" class="go"' : '') + '><span class="mn">' + esc(r[0]) + '</span><span class="mb"><b style="--w:' + (r[1] / mx * 100).toFixed(1) + '%;--i:' + i + '"></b></span><span class="mv">' + (fmt ? fmt(r[1]) : r[1]) + '</span></li>'; }).join('') + '</ul>';
  }
  /* tooltip único para todas las gráficas */
  var tip = $('#tip');
  document.addEventListener('pointerover', function (e) { var t = e.target.closest('[data-tip]'); if (!t) return; tip.textContent = t.dataset.tip; tip.classList.add('on'); t.classList.add('hl'); });
  document.addEventListener('pointerout', function (e) { var t = e.target.closest('[data-tip]'); if (!t) return; tip.classList.remove('on'); t.classList.remove('hl'); });
  document.addEventListener('pointermove', function (e) { if (!tip.classList.contains('on')) return; var x = Math.min(innerWidth - tip.offsetWidth - 10, e.clientX + 14), y = e.clientY - tip.offsetHeight - 12; tip.style.transform = 'translate(' + Math.max(8, x) + 'px,' + (y < 8 ? e.clientY + 18 : y) + 'px)'; });

  /* ================= Inicio: todo el negocio en una vista ================= */
  var PER = [['mes', 'Este mes'], ['pasado', 'Mes pasado'], ['30', '30 días'], ['anio', 'Este año']];
  function delta(now, before, f) {
    if (!before) return '<span class="sd">' + (now ? 'Primer periodo con ventas' : 'Sin ventas aún') + '</span>';
    var p = Math.round((now - before) / before * 100);
    return '<span class="sd ' + (p >= 0 ? 'up' : 'down') + '">' + (p >= 0 ? '↑ ' : '↓ ') + Math.abs(p) + '% vs. periodo anterior</span>';
  }
  function rInicio() {
    var el = $('#v-inicio');
    if (!S.loaded || !S.sum) { el.innerHTML = '<div class="sk" style="height:150px;max-width:780px;margin-bottom:28px"></div><div class="dash">' + [8, 4, 4, 4, 4].map(function (s) { return '<div class="sk s' + s + '" style="height:260px"></div>'; }).join('') + '</div>'; return; }
    var C = custs(), r = range(S.period), rb = range(S.period, true), now = inR(C.ev, r[0], r[1]), bef = inR(C.ev, rb[0], rb[1]);
    var mesE = inR(C.ev, range('mes')[0], range('mes')[1]), nuevos = S.orders.filter(function (o) { return o.status === 'nuevo'; }), prep = S.orders.filter(function (o) { return o.status === 'preparando'; }), env = S.orders.filter(function (o) { return o.status === 'enviado'; });
    var cotN = (S.cot || []).filter(function (x) { return x.status === 'nueva'; }).length, revs = S.res.filter(function (x) { return x.status === 'pendiente'; }), stock = S.sum.stock || {}, low = Object.keys(S.skus).filter(function (k) { return S.sum.inventario && (stock[k] || 0) <= LOW; });
    var d = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); d = d.charAt(0).toUpperCase() + d.slice(1);
    var hour = new Date().getHours(), hi = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches', mesT = tSum(mesE);
    var line = 'Este mes llevas <span class="v" data-n="' + mesT + '" data-f="m">' + money(mesT) + '</span> vendidos' +
      (nuevos.length ? ' y ' + (nuevos.length === 1 ? '<span class="v hot">un pedido</span> espera que lo confirmes.' : '<span class="v hot" data-n="' + nuevos.length + '">' + nuevos.length + '</span> pedidos esperan que los confirmes.') : prep.length ? ' y tienes <span class="v" data-n="' + prep.length + '">' + prep.length + '</span> por enviar.' : C.todo.length ? ' y hay ' + (C.todo.length === 1 ? '<span class="v">un cliente</span> a quien escribirle hoy.' : '<span class="v" data-n="' + C.todo.length + '">' + C.todo.length + '</span> clientes a quienes escribirles hoy.') : '. Todo al día.');

    /* KPIs con línea chiquita */
    var unit = (r[1] - r[0]) / DAY > 62 ? 'sem' : 'dia', bk = bucketize(r[0], r[1], unit), per = function (fn) { return bk.map(function (k) { return fn(inR(now, k.a, k.b)); }); };
    var cNow = {}, cNew = 0; now.forEach(function (e) { if (e.key && !cNow[e.key]) { cNow[e.key] = 1; var c = C.by[e.key]; if (c && c.first >= r[0]) cNew++; } });
    var cBef = {}; bef.forEach(function (e) { if (e.key) cBef[e.key] = 1; });
    var web = now.filter(function (e) { return e.ch === 'web'; }), webB = bef.filter(function (e) { return e.ch === 'web'; });
    var avg = web.length ? tSum(web) / web.length : 0, avgB = webB.length ? tSum(webB) / webB.length : 0;
    var kpis = [
      ['Vendido', tSum(now), 'm', delta(tSum(now), tSum(bef)), per(tSum)],
      ['Ventas', now.length, 'n', delta(now.length, bef.length), per(function (e) { return e.length; })],
      ['Ticket promedio', avg, 'm', delta(avg, avgB), per(function (e) { var w = e.filter(function (x) { return x.ch === 'web'; }); return w.length ? tSum(w) / w.length : 0; })],
      ['Botellas', uSum(now), 'n', delta(uSum(now), uSum(bef)), per(uSum)],
      ['Clientes', Object.keys(cNow).length, 'n', '<span class="sd">' + cNew + plural(cNew, ' nuevo', ' nuevos') + '</span>', per(function (e) { var u = {}; e.forEach(function (x) { if (x.key) u[x.key] = 1; }); return Object.keys(u).length; })]
    ];
    /* gráfica principal */
    var cu = S.chart === 'sem' ? 'sem' : S.chart === 'mes' ? 'mes' : 'dia', span = cu === 'sem' ? 12 * 7 : cu === 'mes' ? 365 : 30;
    var ca = new Date(Date.now() - (span - 1) * DAY); if (cu === 'mes') ca = new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1);
    var cb = bucketize(ca, Date.now() + DAY, cu).map(function (k) { var es = inR(C.ev, k.a, k.b); k.w = tSum(es.filter(function (e) { return e.ch === 'web'; })); k.m = tSum(es.filter(function (e) { return e.ch === 'man'; })); k.label = cu === 'mes' ? k.a.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }) : cu === 'sem' ? 'Semana del ' + when(k.a) : when(k.a, false) + (key(k.a) === today() ? ' (hoy)' : ''); k.short = cu === 'mes' ? k.a.toLocaleDateString('es-MX', { month: 'short' }) : key(k.a) === today() ? 'Hoy' : when(k.a); return k; });
    var chart = columns(cb, [['Página', 'var(--c3)', function (k) { return k.w; }], ['Ventas manuales', 'var(--c4)', function (k) { return k.m; }]], { money: true, label: 'Lo vendido por ' + (cu === 'mes' ? 'mes' : cu === 'sem' ? 'semana' : 'día') });
    /* qué se vende, dónde y cuándo */
    var bySku = {}; now.forEach(function (e) { Object.keys(e.u).forEach(function (s) { bySku[s] = (bySku[s] || 0) + e.u[s]; }); });
    var parts = ['negra', 'blanca', 'ceramica', 'espadin_sin'].map(function (s) { return [SHORT[s], SKC[s], bySku[s] || 0]; });
    var est = {}; web.forEach(function (e) { var s = e.estado ? niceName(e.estado) : ''; if (s) est[s] = (est[s] || 0) + 1; });
    var estR = Object.keys(est).map(function (k) { return [k, est[k]]; }).sort(function (a, b) { return b[1] - a[1]; }), estTop = estR.slice(0, 5);
    if (estR.length > 5) estTop.push(['Otros', estR.slice(5).reduce(function (s, x) { return s + x[1]; }, 0)]);
    var WD = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], WL = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], wdc = [0, 0, 0, 0, 0, 0, 0];
    var wdE = now.length >= 6 ? now : C.ev; wdE.forEach(function (e) { wdc[(e.at.getDay() + 6) % 7]++; });
    var best = wdc.indexOf(Math.max.apply(null, wdc));
    var wdB = WD.map(function (w, i) { return { label: WL[i], short: w, v: wdc[i] }; });
    /* para hoy */
    var q = [];
    if (nuevos.length) q.push(['hot', nuevos.length, plural(nuevos.length, 'Pedido por confirmar', 'Pedidos por confirmar'), 'Mándales el WhatsApp de confirmación.', 'pedidos', 'atender']);
    if (prep.length) q.push(['', prep.length, 'Por enviar', 'Captura la guía y la foto del paquete.', 'pedidos', 'atender']);
    if (cotN) q.push(['hot', cotN, plural(cotN, 'Cotización sin contestar', 'Cotizaciones sin contestar'), 'Contéstalas por WhatsApp el mismo día.', 'clientes', '']);
    if (C.todo.length) q.push(['', C.todo.length, plural(C.todo.length, 'Cliente para escribirle', 'Clientes para escribirles'), 'Reseñas, cupones y cómo les llegó.', 'clientes', '']);
    if (revs.length) q.push(['', revs.length, plural(revs.length, 'Reseña por revisar', 'Reseñas por revisar'), 'Publícalas para que salgan en la página.', 'res', '']);
    if (low.length) q.push(['hot', low.length, plural(low.length, 'Producto con pocas botellas', 'Productos con pocas botellas'), low.map(function (k) { return SHORT[k] + ' (' + (stock[k] || 0) + ')'; }).join(', '), 'inv', '']);
    var occ = occasions()[0];
    var top5 = C.list.slice().sort(function (a, b) { return b.total - a.total; }).slice(0, 5).map(function (c) { return [c.name || 'Sin nombre', c.total, c.key]; });
    var rep = C.list.filter(function (c) { return c.n >= 2; }).length;
    var lane = function (t, arr, st) { return '<div class="lane"><p class="lh"><i class="dot s-' + st + '"></i>' + t + '<b>' + arr.length + '</b></p>' + (arr.length ? arr.slice(0, 4).map(function (o) { return '<button type="button" class="lc" data-ref="' + esc(o.reference) + '"><b>' + esc(niceName(o.customer_name) || 'Sin nombre') + '</b><small>' + esc(money(o.total)) + ' · ' + esc(ago(o.paid_at || o.created_at)) + '</small></button>'; }).join('') + (arr.length > 4 ? '<button type="button" class="lnk" data-go="pedidos" data-tab="' + (st === 'enviado' ? 'enviado' : 'atender') + '">Ver ' + (arr.length - 4) + ' más</button>' : '') : '<p class="empty-s">Nada aquí.</p>') + '</div>'; };
    var pub = S.res.filter(function (x) { return x.status === 'publicada'; }), avgS = pub.length ? pub.reduce(function (s, x) { return s + x.stars; }, 0) / pub.length : 0;

    el.innerHTML =
      '<div class="hello"><p class="d">' + hi + '. ' + esc(d) + '.</p><h1>' + line + '</h1></div>' +
      '<div class="ph2"><div class="pers" role="group" aria-label="Periodo">' + PER.map(function (p) { return '<button type="button" data-per="' + p[0] + '" aria-pressed="' + (S.period === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="kpis">' + kpis.map(function (k, i) { return '<div class="kpi" style="--i:' + i + '"><p class="sl">' + k[0] + '</p><p class="sv" data-n="' + k[1] + '" data-f="' + k[2] + '">' + (k[2] === 'm' ? money(k[1]) : k[1]) + '</p>' + k[3] + spark(k[4]) + '</div>'; }).join('') + '</div>' +
      '<div class="dash">' +
        '<section class="panel s8"><div class="ph"><h3>Lo vendido</h3><div class="pers sm" role="group" aria-label="Agrupar">' + [['dia', '30 días'], ['sem', '12 semanas'], ['mes', '12 meses']].map(function (p) { return '<button type="button" data-chart="' + p[0] + '" aria-pressed="' + (cu === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div></div>' + chart + '</section>' +
        '<section class="panel s4 today"><div class="ph"><h3>Para hoy</h3></div>' + (q.length ? '<ul class="queue">' + q.map(function (x) { return '<li class="' + x[0] + '"><button type="button" data-go="' + x[4] + '" data-tab="' + x[5] + '"><span class="qn">' + x[1] + '</span><span class="qt"><b>' + esc(x[2]) + '</b><span>' + esc(x[3]) + '</span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></li>'; }).join('') + '</ul>' : '<p class="done"><i></i>Nada pendiente por ahora.</p>') +
          (occ ? '<div class="occ"><p><b>' + esc(occ.name) + '</b> ' + (occ.days === 0 ? 'es hoy' : 'en ' + occ.days + plural(occ.days, ' día', ' días')) + '.</p><button type="button" class="btn sec sm" data-camp>Preparar mensajes</button></div>' : '') + '</section>' +
        '<section class="panel s4"><div class="ph"><h3>Qué se vende</h3><p class="small dim">Botellas</p></div>' + segbar(parts) + '</section>' +
        '<section class="panel s4"><div class="ph"><h3>Dónde compran</h3><p class="small dim">Pedidos de la página</p></div>' + (estTop.length ? meters(estTop) : '<p class="empty-s">Cuando entren pedidos con dirección, aquí ves de qué estados te compran.</p>') + '</section>' +
        '<section class="panel s4"><div class="ph"><h3>Cuándo compran</h3>' + (wdE.length ? '<p class="small dim">Más ventas en ' + WL[best] + '</p>' : '') + '</div>' + (wdE.length ? columns(wdB, [['Ventas', 'var(--fg)', function (k) { return k.v; }]], { w: 380, h: 200, label: 'Ventas por día de la semana' }) : '<p class="empty-s">Sin ventas todavía.</p>') + '</section>' +
        '<section class="panel s8"><div class="ph"><h3>Pedidos en curso</h3><button type="button" class="lnk" data-go="pedidos" data-tab="atender">Ver todos</button></div><div class="lanes">' + lane('Nuevos', nuevos, 'nuevo') + lane('Preparando', prep, 'preparando') + lane('En camino', env, 'enviado') + '</div></section>' +
        '<section class="panel s4"><div class="ph"><h3>En bodega</h3><button type="button" class="lnk" data-go="inv" data-mov>Mover inventario</button></div>' + (S.sum.inventario ? bottles(stock, false) : '<p class="empty-s">Falta activar el inventario.</p>') + '</section>' +
        '<section class="panel s5"><div class="ph"><h3>Mejores clientes</h3><button type="button" class="lnk" data-go="clientes">Ver clientes</button></div>' + (top5.length ? meters(top5, money) + '<p class="small dim" style="margin:12px 0 0">' + C.list.length + plural(C.list.length, ' cliente', ' clientes') + ' en total. ' + (C.list.length ? Math.round(rep / C.list.length * 100) + '% ya te compró más de una vez.' : '') + '</p>' : '<p class="empty-s">Aquí aparecen en cuanto alguien compre.</p>') + '</section>' +
        '<section class="panel s3 rvs"><div class="ph"><h3>Reseñas</h3><button type="button" class="lnk" data-go="res">Revisar</button></div><p class="big">' + (pub.length ? avgS.toFixed(1) : '–') + '</p><p class="st" aria-hidden="true">' + '★★★★★'.slice(0, Math.round(avgS)) + '<span>' + '★★★★★'.slice(Math.round(avgS)) + '</span></p><p class="small dim">' + pub.length + plural(pub.length, ' publicada', ' publicadas') + (revs.length ? ', <b class="ink">' + revs.length + ' por revisar</b>' : '') + '</p>' + (S.res[0] ? '<blockquote class="lastr"><p>“' + esc(String(S.res[0].body || '').slice(0, 140)) + (String(S.res[0].body || '').length > 140 ? '…' : '') + '”</p><footer>' + esc(S.res[0].name) + ', ' + esc(ago(S.res[0].created_at)) + (S.res[0].status === 'pendiente' ? '. Por revisar' : '') + '</footer></blockquote>' : '') + '</section>' +
        '<section class="panel s4"><div class="ph"><h3>Lo último que pasó</h3></div>' + feed() + '</section>' +
      '</div>' +
      '<p class="dl"><button type="button" class="lnk" data-rep>Mandarme el reporte semanal ahora</button><span>Descargar para Excel:</span><button type="button" class="lnk" data-csv="pedidos">Pedidos</button><button type="button" class="lnk" data-csv="clientes">Clientes</button><button type="button" class="lnk" data-csv="ventas">Ventas manuales</button></p>';
    $$('[data-n]', el).forEach(countUp); fillBottles(el);
  }
  $('#v-inicio').addEventListener('click', function (e) {
    var p = e.target.closest('[data-per]'); if (p) { S.period = p.dataset.per; rInicio(); return; }
    var ch = e.target.closest('[data-chart]'); if (ch) { S.chart = ch.dataset.chart; rInicio(); return; }
    if (e.target.closest('[data-camp]')) return openCamp();
    var a = e.target.closest('[data-ref]'); if (a) { e.preventDefault(); return openOrder(a.dataset.ref); }
    var ck = e.target.closest('[data-ck]'); if (ck) return openCust(ck.dataset.ck);
    var g = e.target.closest('[data-go]'); if (g) { if (g.dataset.tab) S.tab = g.dataset.tab; var mv = g.hasAttribute('data-mov'); show(g.dataset.go); if (mv) setTimeout(openMov, 320); return; }
    var c = e.target.closest('[data-csv]'); if (c) csv(c.dataset.csv);
    var rp = e.target.closest('[data-rep]'); if (rp) { rp.disabled = true; rp.textContent = 'Armando el reporte…'; api('reporte').then(function (j) { rp.disabled = false; rp.textContent = 'Mandarme el reporte semanal ahora'; toast(j.ok ? 'Reporte mandado a tus correos.' : j.error || 'No se pudo mandar.', !j.ok); }).catch(function () { rp.disabled = false; }); }
  });
  function feed() {
    var ev = [];
    S.sum.orders.forEach(function (o) {
      if (o.paid_at) ev.push([o.paid_at, 'r', esc(niceName(o.customer_name) || 'Alguien') + ' pagó ' + money(o.total) + ' en la página', o.reference]);
      if (o.shipped_at) ev.push([o.shipped_at, '', 'Salió el pedido de ' + esc(niceName(o.customer_name) || 'un cliente'), o.reference]);
      if (o.delivered_at) ev.push([o.delivered_at, 'g', 'Se entregó el pedido de ' + esc(niceName(o.customer_name) || 'un cliente'), o.reference]);
    });
    S.sum.ventas.forEach(function (v) { ev.push([v.created_at || v.fecha, '', 'Venta manual: ' + v.qty + ' ' + esc(SHORT[v.sku] || v.sku) + (v.cliente ? ' a ' + esc(v.cliente) : '') + ', ' + money(v.total)]); });
    S.res.forEach(function (r) { ev.push([r.created_at, '', 'Nueva reseña de ' + esc(r.name) + ' (' + r.stars + ' de 5)']); });
    ((S.crm && S.crm.toques) || []).slice(0, 30).forEach(function (t) { if (t.estado === 'hecho' && t.tipo !== 'reporte') ev.push([t.created_at, 'b', 'Le escribiste a un cliente: ' + esc((TPL[t.tipo] || {}).t || (/^temporada/.test(t.tipo) ? 'campaña de temporada' : t.tipo))]); });
    ev.sort(function (a, b) { return dt(b[0]) - dt(a[0]); });
    if (!ev.length) return '<p class="empty-s">Cuando entren pedidos, ventas o reseñas, aparecen aquí.</p>';
    return '<ul class="feed">' + ev.slice(0, 7).map(function (e) { return '<li><i class="' + e[1] + '"></i><span>' + (e[3] ? '<a href="#" data-ref="' + e[3] + '">' + e[2] + '</a>' : e[2]) + '</span><small>' + ago(e[0]) + '</small></li>'; }).join('') + '</ul>';
  }
  /* botellas que se llenan según lo que hay en bodega */
  function bottles(stock, big) {
    var keys = Object.keys(S.skus), cap = Math.max.apply(null, [24].concat(keys.map(function (k) { return stock[k] || 0; })));
    return '<div class="' + (big ? 'shelf' : 'bottles') + '">' + keys.map(function (k, i) {
      var n = stock[k] || 0, lvl = Math.max(0, Math.min(1, n / cap)), low = n <= LOW;
      return '<div class="bt' + (low ? ' low' : '') + '"><svg viewBox="0 0 40 100" aria-hidden="true"><defs><clipPath id="bc' + (big ? 'b' : 's') + i + '"><path d="M16 2h8v18c0 4 10 8 10 18v54a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V38c0-10 10-14 10-18z"/></clipPath></defs>' +
        '<rect class="liq" clip-path="url(#bc' + (big ? 'b' : 's') + i + ')" x="0" y="0" width="40" height="100" style="transform:translateY(100%);fill:' + (low ? 'var(--red)' : SKC[k]) + '" data-lvl="' + lvl + '"/><path class="glass" d="M16 2h8v18c0 4 10 8 10 18v54a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V38c0-10 10-14 10-18z"/></svg>' +
        '<p class="bn" data-n="' + n + '">' + n + '</p><p class="bl">' + esc(big ? S.skus[k].name : SHORT[k]) + '</p>' + (big ? '<p class="small dim" style="margin:2px 0 0">' + esc(S.skus[k].note) + '</p>' + (n < 0 ? '<span class="tag">Revisa el conteo</span>' : low ? '<span class="tag">Quedan pocas</span>' : '') : '') + '</div>';
    }).join('') + '</div>';
  }
  function fillBottles(el) { requestAnimationFrame(function () { requestAnimationFrame(function () { $$('.liq', el).forEach(function (r) { r.style.transform = 'translateY(' + ((1 - Number(r.dataset.lvl)) * 100) + '%)'; }); }); }); }

  /* ================= Clientes y estrategia ================= */
  var SEG = [['hoy', 'Para hoy'], ['todos', 'Todos'], ['rep', 'Repiten'], ['cup', 'Con cupón'], ['zz', 'Dormidos']];
  function rClientes() {
    var el = $('#v-clientes');
    var head = '<div class="head"><div><h1>Clientes</h1><p>Quién te compra, cuándo volver a escribirle y con qué mensaje.</p></div><div class="acts"><button type="button" class="btn sec" data-csv="clientes">Descargar</button><button type="button" class="btn" data-camp>Campaña de temporada</button></div></div>';
    if (!S.loaded || !S.sum) { el.innerHTML = head + skel(4); return; }
    var C = custs(), list = C.list, rep = list.filter(function (c) { return c.n >= 2; }).length, cups = list.filter(function (c) { return c.active; }).length, avg = list.length ? list.reduce(function (s, c) { return s + c.total; }, 0) / list.length : 0;
    var occ = occasions()[0], done = occ ? list.filter(function (c) { return c.toques.some(function (t) { return t.tipo === occ.tag; }); }).length : 0;
    var q = fold(S.cq), rows = list.filter(function (c) {
      if (q && fold([c.name, c.phone, c.email].join(' ')).indexOf(q) < 0) return false;
      if (S.seg === 'hoy') return c.todo.length; if (S.seg === 'todos') return true; return c.tags.some(function (t) { return t[0] === S.seg; });
    });
    el.innerHTML = head + (S.crm && S.crm.crm === false ? '<p class="alert" style="margin:0 0 18px">Para guardar los mensajes que mandas y las notas, falta crear las tablas de clientes (migración v27). Lo demás ya funciona.</p>' : '') +
      '<div class="kpis k4">' + [['Clientes', list.length, 'n', 'Página y ventas manuales'], ['Te compran otra vez', list.length ? rep / list.length * 100 : 0, 'p', rep + plural(rep, ' cliente', ' clientes')], ['Cupones sin usar', cups, 'n', 'Dinero esperando a volver'], ['Gasto por cliente', avg, 'm', 'En promedio']].map(function (k, i) { return '<div class="kpi" style="--i:' + i + '"><p class="sl">' + k[0] + '</p><p class="sv" data-n="' + k[1] + '" data-f="' + k[2] + '">' + (k[2] === 'm' ? money(k[1]) : k[2] === 'p' ? Math.round(k[1]) + '%' : k[1]) + '</p><span class="sd">' + k[3] + '</span></div>'; }).join('') + '</div>' +
      '<div class="dash">' +
        '<section class="panel s8"><div class="ph"><h3>A quién escribirle hoy</h3><p class="small dim">Se arma solo con las fechas de compra y entrega</p></div>' + (C.todo.length ? '<ul class="todo">' + C.todo.slice(0, 8).map(function (x, i) { var R = RULE[x.s.tipo]; return '<li style="--i:' + i + '"><span class="av">' + esc(initials(x.c.name)) + '</span><span class="tt"><b>' + esc(x.c.name || 'Sin nombre') + '</b><span>' + esc(R.why) + (x.s.d ? ' ' + esc(cap(ago(x.s.d))) + '.' : x.s.tipo === 'recompra' ? ' Última compra ' + esc(ago(x.c.last)) + '.' : x.s.tipo === 'cupon' ? ' ' + esc(x.c.active.code) + ', ' + x.c.active.pct + '%.' : '') + '</span></span><span class="chip r-' + x.s.tipo + '">' + R.t + '</span><span class="ta"><button type="button" class="btn sm" data-write="' + esc(x.c.key) + '" data-tp="' + x.s.tipo + '" data-rf="' + esc(x.s.ref) + '">Escribir</button><button type="button" class="lnk" data-skip="' + esc(x.c.key) + '" data-tp="' + x.s.tipo + '" data-rf="' + esc(x.s.ref) + '">Saltar</button></span></li>'; }).join('') + '</ul>' + (C.todo.length > 8 ? '<p class="small dim" style="margin:12px 0 0">Y ' + (C.todo.length - 8) + ' más abajo, en la lista.</p>' : '') : '<p class="done"><i></i>Nadie pendiente hoy. Cuando un pedido se entregue, aquí te aviso a quién preguntarle cómo le fue.</p>') + '</section>' +
        '<section class="panel s4"><div class="ph"><h3>Cómo funciona</h3></div><ul class="rules">' +
          '<li><b>2 a 8 días después de entregar</b>Pregúntale cómo llegó.</li><li><b>1 a 4 semanas después</b>Pídele su reseña con liga directa.</li><li><b>Cupón sin usar</b>Recuérdale su descuento, una vez al mes como máximo.</li><li><b>2 a 8 meses sin comprar</b>Vuelve a escribirle.</li>' +
          (occ ? '<li class="occ2"><b>' + esc(occ.name) + ' en ' + occ.days + plural(occ.days, ' día', ' días') + '</b>' + done + ' de ' + list.filter(function (c) { return waPhone(c.phone); }).length + ' clientes con WhatsApp ya tienen su mensaje. <button type="button" class="lnk" data-camp>Preparar</button></li>' : '') + '</ul></section>' +
      '</div>' +
      cotList() +
      '<div class="bar"><div class="chips" role="group" aria-label="Filtrar clientes">' + SEG.map(function (t) { var n = t[0] === 'hoy' ? list.filter(function (c) { return c.todo.length; }).length : t[0] === 'todos' ? list.length : list.filter(function (c) { return c.tags.some(function (g) { return g[0] === t[0]; }); }).length; return '<button type="button" data-seg="' + t[0] + '" aria-pressed="' + (S.seg === t[0]) + '">' + t[1] + '<span>' + n + '</span></button>'; }).join('') + '</div><input type="search" id="cq" value="' + esc(S.cq) + '" placeholder="Buscar nombre, teléfono o correo" aria-label="Buscar clientes"></div>' +
      '<div class="list">' + (rows.length ? rows.map(function (c) {
        return '<button type="button" class="crow" data-ck="' + esc(c.key) + '"><span class="av">' + esc(initials(c.name)) + '</span><span class="r-who"><b>' + esc(c.name || 'Sin nombre') + '</b><small>' + esc(c.phone || c.email || 'Sin contacto') + '</small></span>' +
          '<span class="r-n">' + c.n + plural(c.n, ' compra', ' compras') + '</span><span class="r-tot">' + money(c.total) + '</span><span class="r-when">' + esc(ago(c.last)) + '</span><span class="tags">' + c.tags.map(function (t) { return '<i class="tg t-' + t[0] + '">' + t[1] + '</i>'; }).join('') + '</span></button>';
      }).join('') : '<p class="empty">' + (S.cq ? 'Nadie coincide con tu búsqueda.' : S.seg === 'hoy' ? 'Nadie para hoy.' : 'Nadie en este grupo todavía.') + '</p>') + '</div>';
    $$('[data-n]', el).forEach(countUp);
    var cq = $('#cq'); cq.addEventListener('input', function () { S.cq = this.value; var pos = this.selectionStart; rClientes(); var n = $('#cq'); n.focus(); n.setSelectionRange(pos, pos); });
  }
  var CST = { nueva: 'Sin contestar', cotizada: 'Cotizada', ganada: 'Ganada', perdida: 'Perdida' };
  function cotList() {
    var L = S.cot || []; if (!L.length) return '';
    var open = L.filter(function (x) { return x.status === 'nueva' || x.status === 'cotizada'; }), show = open.length ? open : L.slice(0, 3);
    return '<section class="panel" style="margin-bottom:16px"><div class="ph"><h3>Cotizaciones</h3><p class="small dim">Kits y cerámica para eventos. ' + L.length + ' en los últimos 6 meses.</p></div><ul class="cots">' + show.map(function (c) {
      var msg = 'Hola ' + firstName(c.name) + ', soy ' + firma() + ' de Los Muertos Mezcal. Recibimos tu solicitud de ' + (c.tipo === 'kit' ? 'kits de regalo' : 'botellas de cerámica') + (c.qty ? ' (' + c.qty + ')' : '') + '. ';
      var ph = waPhone(c.phone);
      return '<li><div class="ct"><b>' + esc(c.name) + (c.company ? ' · ' + esc(c.company) : '') + '</b><span class="chip s-' + (c.status === 'nueva' ? 'nuevo' : c.status === 'ganada' ? 'entregado' : c.status === 'cotizada' ? 'enviado' : 'cancelado') + '">' + CST[c.status] + '</span></div>' +
        '<p class="small">' + esc([c.tipo === 'kit' ? 'Kits de regalo' : 'Cerámica', c.qty ? c.qty + ' piezas' : '', c.occasion, c.event_date ? 'para el ' + when(c.event_date) : ''].filter(Boolean).join(' · ')) + '</p>' + (c.message ? '<p class="small dim">“' + esc(c.message) + '”</p>' : '') +
        '<div class="acts">' + (ph ? '<a class="btn wa sm" target="_blank" rel="noopener" href="https://wa.me/' + ph + '?text=' + encodeURIComponent(msg) + '">Contestar por WhatsApp</a>' : '') + (c.email ? '<a class="btn sec sm" href="mailto:' + esc(c.email) + '">Correo</a>' : '') +
        ['cotizada', 'ganada', 'perdida'].filter(function (x) { return x !== c.status; }).map(function (x) { return '<button type="button" class="lnk" data-cst="' + x + '" data-cid="' + c.id + '">' + CST[x] + '</button>'; }).join('') + '<small class="dim">' + esc(ago(c.created_at)) + '</small></div></li>';
    }).join('') + '</ul></section>';
  }
  var initials = function (n) { var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase(); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  $('#v-clientes').addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-seg]'))) { S.seg = b.dataset.seg; return rClientes(); }
    if ((b = e.target.closest('[data-write]'))) return openCust(b.dataset.write, b.dataset.tp, b.dataset.rf);
    if ((b = e.target.closest('[data-skip]'))) {
      b.disabled = true;
      return api('toque', { cliente: b.dataset.skip, tipo: b.dataset.tp, ref: b.dataset.rf, estado: 'saltado', hasta: plus(b.dataset.tp === 'recompra' ? 45 : 14) }).then(function (j) {
        if (!j.ok) { b.disabled = false; return toast(j.error || 'No se guardó.', true); }
        S.crm.toques.unshift(j.toque); S.C = null; counts(); rClientes(); toast('Listo, te lo vuelvo a sugerir más adelante.');
      }).catch(function () { b.disabled = false; });
    }
    if ((b = e.target.closest('[data-cst]'))) { b.disabled = true; return api('cotizacion_estado', { id: Number(b.dataset.cid), status: b.dataset.cst }).then(function (j) { if (!j.ok) { b.disabled = false; return toast(j.error, true); } S.cot = S.cot.map(function (x) { return x.id === j.cotizacion.id ? j.cotizacion : x; }); rClientes(); toast('Cotización marcada como ' + CST[j.cotizacion.status].toLowerCase() + '.'); }).catch(function () { b.disabled = false; }); }
    if (e.target.closest('[data-camp]')) return openCamp();
    if ((b = e.target.closest('[data-csv]'))) return csv(b.dataset.csv);
    if ((b = e.target.closest('[data-ck]'))) return openCust(b.dataset.ck);
  });

  /* ficha del cliente: mensaje, cupón, historial y nota */
  function openCust(k, tpl, ref) {
    var C = custs(), c = C.by[k] || C.by[C.alias[k]]; if (!c) return toast('No encontré a ese cliente.', true);
    S.cc = c; openSheet('cust', c.name || 'Cliente', ''); cSheet(tpl || (c.todo[0] && c.todo[0].tipo) || (c.active ? 'cupon' : 'libre'), ref || (c.todo[0] && c.todo[0].ref) || '');
  }
  function cSheet(tpl, ref) {
    var c = S.cc; if (!c || S.sheet !== 'cust') return;
    var lastO = c.ev.filter(function (e) { return e.o; }).pop();
    var tl = [];
    c.ev.forEach(function (e) { tl.push([e.at, e.ch === 'web' ? 'r' : '', e.ch === 'web' ? 'Compró ' + money(e.total) + ' en la página (' + e.ref + ')' : 'Venta manual: ' + money(e.total), e.ch === 'web' ? e.ref : '']); });
    c.coupons.forEach(function (x) { tl.push([x.activated_at || x.created_at, 'y', 'Cupón ' + x.code + ' de ' + x.pct + '%' + (x.status === 'usado' ? ', ya lo usó' : x.status === 'anulado' ? ', anulado' : ', activo')]); });
    c.toques.forEach(function (t) { tl.push([t.created_at, 'b', (t.estado === 'saltado' ? 'Saltaste: ' : 'Le escribiste: ') + ((TPL[t.tipo] || {}).t || (/^temporada/.test(t.tipo) ? 'campaña de temporada' : t.tipo))]); });
    c.reviews.forEach(function (r) { tl.push([r.created_at, 'g', 'Dejó una reseña de ' + r.stars + ' estrellas']); });
    tl.sort(function (a, b) { return dt(b[0]) - dt(a[0]); });
    var d = msgData(c, lastO ? lastO.o : null); d.track = '';
    $('#sh-body').innerHTML =
      '<header class="sh-h"><div class="tags">' + c.tags.map(function (t) { return '<i class="tg t-' + t[0] + '">' + t[1] + '</i>'; }).join('') + '</div><h2>' + esc(c.name || 'Sin nombre') + '</h2>' +
        '<p class="dim">' + c.n + plural(c.n, ' compra', ' compras') + ' por <b class="ink">' + money(c.total) + '</b>. Cliente desde ' + esc(when(c.first)) + '.</p></header>' +
      '<section><dl class="kv">' + (c.phone ? '<dt>WhatsApp</dt><dd><a href="tel:' + esc(c.phone) + '">' + esc(c.phone) + '</a></dd>' : '') + (c.email ? '<dt>Correo</dt><dd><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a></dd>' : '') +
        '<dt>Le gusta</dt><dd>' + Object.keys(c.skus).map(function (s) { return c.skus[s] + ' ' + SHORT[s]; }).join(', ') + '</dd></dl></section>' +
      '<section><h3>Mandar mensaje</h3>' + composer({ d: d, tpl: tpl, phone: c.phone, ckey: c.key, ref: ref, o: null }) + '</section>' +
      '<section><h3>Cupón</h3>' + (c.active ? '<div class="cup"><p class="code mono">' + esc(c.active.code) + '</p><p class="small dim">' + c.active.pct + '% en su siguiente compra en la página. Un solo uso.</p><div class="acts"><button type="button" class="btn sec sm" data-copy="' + esc(c.active.code) + '">Copiar código</button><button type="button" class="lnk" data-cup-x="' + esc(c.active.code) + '">Anular</button></div></div>' :
        '<p class="small dim" style="margin:0 0 10px">No tiene cupón activo. Crea uno y mándaselo: funciona al pagar en la página.</p>') +
        '<div class="mkcup"><div class="pers sm" role="group" aria-label="Descuento">' + [5, 10, 15, 20].map(function (p) { return '<button type="button" data-pct="' + p + '" aria-pressed="' + (p === 10) + '">' + p + '%</button>'; }).join('') + '</div><button type="button" class="btn sm" data-mkcup>' + (c.active ? 'Crear otro' : 'Crear cupón') + '</button></div></section>' +
      '<section><h3>Nota del cliente</h3><textarea data-cnote rows="3" placeholder="Solo la ves tú. Ej. le gusta la Negra, compra para su papá en junio.">' + esc(c.nota) + '</textarea></section>' +
      '<section><h3>Historial</h3><ul class="feed">' + tl.map(function (t) { return '<li><i class="' + t[1] + '"></i><span>' + (t[3] ? '<a href="#" data-oref="' + esc(t[3]) + '">' + esc(t[2]) + '</a>' : esc(t[2])) + '</span><small>' + esc(when(t[0])) + '</small></li>'; }).join('') + '</ul></section>';
    setWa();
  }

  /* campaña de temporada: lista de clientes con su mensaje listo */
  function openCamp() {
    var occ = occasions()[0], C = custs(); if (!occ) return;
    var list = C.list.filter(function (c) { return waPhone(c.phone); });
    openSheet('camp', 'Campaña de temporada', '<header class="sh-h"><h2>' + esc(occ.name) + '</h2><p class="dim">' + (occ.days === 0 ? 'Es hoy.' : 'Faltan ' + occ.days + plural(occ.days, ' día.', ' días.')) + ' Cada mensaje sale con su nombre y, si tiene, su cupón. Toca uno, se abre WhatsApp y queda marcado.</p></header>' +
      '<section>' + (list.length ? '<ul class="camp">' + list.map(function (c) {
        var sent = c.toques.some(function (t) { return t.tipo === occ.tag; });
        return '<li class="' + (sent ? 'sent' : '') + '"><span class="av">' + esc(initials(c.name)) + '</span><span class="tt"><b>' + esc(c.name) + '</b><small>' + esc(c.active ? 'Con cupón ' + c.active.code : 'Última compra ' + ago(c.last)) + '</small></span>' + (sent ? '<span class="chip s-entregado">Mandado</span>' : '<a class="btn wa sm" target="_blank" rel="noopener" data-cwa="' + esc(c.key) + '" href="https://wa.me/' + waPhone(c.phone) + '?text=' + encodeURIComponent((OCC_MSG[occ.k] || OCC_MSG.navidad)(msgData(c, null))) + '">WhatsApp</a>') + '</li>';
      }).join('') + '</ul>' : '<p class="empty-s">Todavía no hay clientes con WhatsApp.</p>') + '</section>' +
      '<section><h3>El mensaje</h3><div class="wa-bg"><div class="bub ro">' + esc((OCC_MSG[occ.k] || OCC_MSG.navidad)(msgData({ name: 'Ana', active: { code: 'LM-XXXXXX', pct: 10 } }, null))).replace(/\n/g, '<br>') + '</div></div><p class="small dim">Así le llega a cada quien, con su nombre. Si no tiene cupón, no se menciona.</p></section>');
  }

  /* ================= Pedidos ================= */
  function inTab(o, t) { var d = TABS.filter(function (x) { return x[0] === t; })[0]; return !d[2] || d[2].indexOf(o.status) > -1; }
  function itemsText(items) { return (items || []).map(function (i) { return (i.quantity || 1) + ' ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, ''); }).join(', '); }
  function rPedidos() {
    var el = $('#v-pedidos');
    if (!el.dataset.built) {
      el.dataset.built = '1';
      el.innerHTML = '<div class="head"><div><h1>Pedidos</h1><p id="p-hint"></p></div><div class="acts"><button type="button" class="btn sec" data-csv="pedidos">Descargar</button><button type="button" class="btn sec" id="reload">Actualizar</button></div></div>' +
        '<div class="bar"><div class="chips" id="tabs" role="group" aria-label="Filtrar pedidos"></div><input type="search" id="q" placeholder="Buscar nombre, pedido, teléfono o guía" aria-label="Buscar pedidos"></div><div class="list" id="list"></div>';
      $('#q').addEventListener('input', function () { S.q = this.value.trim(); rList(); });
      $('#reload').addEventListener('click', function () { var b = this; b.classList.add('loading'); loadAll().then(function () { b.classList.remove('loading'); toast('Al día.'); }); });
    }
    rList();
  }
  function rList() {
    if (!S.loaded) { $('#list').innerHTML = skel(4); return; }
    $('#tabs').innerHTML = TABS.map(function (t) { var n = S.orders.filter(function (o) { return inTab(o, t[0]); }).length; return '<button type="button" data-tab="' + t[0] + '" aria-pressed="' + (S.tab === t[0]) + '">' + t[1] + '<span>' + n + '</span></button>'; }).join('');
    var nuevos = S.orders.filter(function (o) { return o.status === 'nuevo'; }).length;
    $('#p-hint').textContent = nuevos ? (nuevos === 1 ? 'Un pedido nuevo espera confirmación.' : nuevos + ' pedidos nuevos esperan confirmación.') : 'Todo al día.';
    var q = fold(S.q), rows = S.orders.filter(function (o) { return inTab(o, S.tab) && (!q || fold([o.reference, o.customer_name, o.customer_phone, o.tracking_number].join(' ')).indexOf(q) > -1); });
    $('#list').innerHTML = rows.length ? rows.map(function (o, i) {
      return '<button type="button" class="row" style="--i:' + Math.min(i, 12) + '" data-ref="' + esc(o.reference) + '"><span class="dot s-' + esc(o.status) + '"></span><span class="r-who"><b>' + esc(niceName(o.customer_name) || 'Sin nombre') + '</b><small>' + esc(itemsText(o.items)) + '</small></span>' +
        '<span class="r-ref mono">' + esc(o.reference) + '</span><span class="r-when">' + esc(when(o.paid_at || o.created_at)) + '</span><span class="r-tot">' + esc(money(o.total)) + '</span><span class="chip s-' + esc(o.status) + '">' + esc(LABEL[o.status] || o.status) + '</span></button>';
    }).join('') : '<p class="empty">' + (S.q ? 'Nada coincide con tu búsqueda.' : S.tab === 'atender' ? 'No hay pedidos por atender. Cuando alguien compre, aparece aquí.' : 'No hay pedidos aquí.') + '</p>';
  }
  $('#v-pedidos').addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (t) { S.tab = t.dataset.tab; rList(); return; }
    var c = e.target.closest('[data-csv]'); if (c) return csv(c.dataset.csv);
    var r = e.target.closest('[data-ref]'); if (r) openOrder(r.dataset.ref);
  });

  /* ---------- ficha lateral ---------- */
  function openSheet(kind, title, html) {
    if (!S.sheet) { try { history.pushState({ lmSheet: 1 }, ''); } catch (e) {} }
    S.sheet = kind; $('#sh-title').textContent = title; $('#sh-body').innerHTML = html; $('#sh-body').scrollTop = 0;
    $('#sheet').classList.add('on'); $('#sheet').setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('on'); document.body.classList.add('sheet-on');
    setTimeout(function () { var f = $('#sh-body [autofocus]'); if (f) f.focus(); }, 350);
  }
  function closeSheet(fromPop) {
    if (!S.sheet) return;
    if (fromPop !== true && history.state && history.state.lmSheet) { try { history.back(); } catch (e) {} return; }
    $('#sheet').classList.remove('on'); $('#sheet').setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('on'); document.body.classList.remove('sheet-on');
    if (S.sheet === 'order') { S.cur = null; try { history.replaceState(history.state, '', S.view === 'inicio' ? '/panel' : '/panel?v=' + S.view); } catch (e) {} }
    var was = S.sheet; S.sheet = null; S.comp = null;
    if ((was === 'cust' || was === 'camp') && (S.view === 'clientes' || S.view === 'inicio')) render();
  }
  $('#sh-x').addEventListener('click', closeSheet); $('#scrim').addEventListener('click', closeSheet);
  addEventListener('popstate', function () { if (S.sheet) closeSheet(true); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('#pal').hidden) return closePal(); if (S.sheet) closeSheet(); } });
  /* en celular, la ficha se cierra jalándola hacia abajo */
  (function () {
    var sh = $('#sheet'), y0 = null, dy = 0;
    $('.sh-t').addEventListener('touchstart', function (e) { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
    $('.sh-t').addEventListener('touchmove', function (e) { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (innerWidth <= 900) sh.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    $('.sh-t').addEventListener('touchend', function () { sh.style.transition = ''; sh.style.transform = ''; if (y0 != null && dy > 110 && innerWidth <= 900) closeSheet(); y0 = null; });
  })();

  function openOrder(ref) {
    openSheet('order', ref, skel(5));
    try { history.replaceState(history.state, '', '/panel?p=' + encodeURIComponent(ref)); } catch (e) {}
    api('get', { ref: ref }).then(function (j) { if (!j.ok) { $('#sh-body').innerHTML = '<p class="empty">' + esc(j.error) + '</p>'; return; } S.cur = j.order; S.tpl = suggest(j.order); oSheet(); }).catch(function () {});
  }
  function updOrder(o) {
    S.cur = o; var i = S.orders.findIndex(function (x) { return x.reference === o.reference; });
    if (i > -1) S.orders[i] = Object.assign({}, S.orders[i], o); counts(); if (S.view === 'pedidos') rList(); oSheet();
  }
  var addr = function (a) { return a ? [a.nombre, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state].filter(Boolean).join('\n') : ''; };
  function suggest(o) { return o.status === 'nuevo' ? 'confirmar' : o.status === 'enviado' ? 'camino' : o.status === 'entregado' ? 'llego' : 'libre'; }
  function custOfOrder(o) { var C = custs(), d = digits(o.customer_phone), m = String(o.customer_email || '').toLowerCase(); return C.by['tel:' + d] || C.by[C.alias['mail:' + m]] || C.by['mail:' + m] || C.by['nom:' + fold(o.customer_name).trim()] || null; }

  var STEPS = [['nuevo', 'Nuevo'], ['preparando', 'Preparando'], ['enviado', 'Enviado'], ['entregado', 'Entregado']];
  function oSheet() {
    var o = S.cur; if (!o || S.sheet !== 'order') return;
    var paid = o.status !== 'pendiente_pago', closed = ['cancelado', 'pago_rechazado', 'expirado'].indexOf(o.status) > -1, idx = STEPS.findIndex(function (s) { return s[0] === o.status; });
    var carriers = (S.meta && S.meta.carriers) || [], cu = S.sum ? custOfOrder(o) : null;
    var items = (o.items || []).map(function (i) {
      var c = i.custom ? [i.custom.mezcal, i.custom.color, i.custom.l1, i.custom.l2, i.custom.l3, i.custom.nota].filter(Boolean).join(', ') : '';
      return '<li><span>' + esc((i.quantity || 1) + ' × ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, '')) + (c ? '<small>Cerámica: ' + esc(c) + '</small>' : '') + '</span><b>' + esc(money((i.unit_price || 0) * (i.quantity || 1))) + '</b></li>';
    }).join('');
    var photos = (o.photos || []).map(function (p) { var src = '/api/foto?t=' + encodeURIComponent(o.track_token) + '&i=' + p.i; return '<figure><a href="' + src + '" target="_blank" rel="noopener"><img src="' + src + '" alt="Foto ' + (p.kind === 'guia' ? 'de la guía' : 'del paquete') + '" loading="lazy"></a><figcaption>' + (p.kind === 'guia' ? 'Guía' : 'Paquete') + ' <button type="button" class="lnk" data-delph="' + p.i + '">Quitar</button></figcaption></figure>'; }).join('');
    var hist = (o.history || []).slice().reverse().map(function (h) { var t = h.status ? 'Pasó a ' + (LABEL[h.status] || h.status) : h.guia ? 'Guía ' + h.guia : h.wa ? 'WhatsApp: ' + ((TPL[h.wa] || {}).t || h.wa) : h.mail ? 'Correo: ' + ({ pedido: 'confirmación de pedido', envio: 'ya va en camino', admin: 'aviso a ti' }[h.mail] || h.mail) : ''; return t ? '<li><span>' + esc(t) + '</span><small>' + esc(when(h.at, true)) + '</small></li>' : ''; }).join('');
    var d = msgData(cu, o); if (!cu || !cu.active) { d.cupon = o.next_coupon || ''; d.pct = 10; }
    $('#sh-body').innerHTML =
      '<header class="sh-h"><span class="chip s-' + esc(o.status) + '">' + esc(LABEL[o.status] || o.status) + '</span><h2>' + esc(niceName(o.customer_name) || 'Sin nombre') + '</h2>' +
      '<p class="dim"><b class="ink">' + esc(money(o.total)) + '</b>, ' + esc(paid ? 'pagado ' + when(o.paid_at, true) : 'creado ' + when(o.created_at, true) + ' y todavía sin pagar') + '</p>' + (o.notes ? '<p class="alert">' + esc(o.notes) + '</p>' : '') +
      (cu && cu.n > 1 ? '<p class="small" style="margin-top:8px"><button type="button" class="lnk" data-ck="' + esc(cu.key) + '">Ya te ha comprado ' + cu.n + ' veces. Ver cliente</button></p>' : cu ? '<p class="small" style="margin-top:8px"><button type="button" class="lnk" data-ck="' + esc(cu.key) + '">Ver cliente</button></p>' : '') + '</header>' +
      (paid && !closed ? '<section><h3>Estado</h3><div class="steps">' + STEPS.map(function (s, k) { return '<button type="button" data-st="' + s[0] + '" class="' + (k < idx ? 'done' : k === idx ? 'cur' : '') + '"' + (k === idx ? ' aria-current="step"' : '') + '>' + s[1] + '</button>'; }).join('') + '</div>' +
        (o.status === 'preparando' && !o.tracking_number ? '<p class="small dim">Cuando salga, captura la guía abajo y márcalo como Enviado.</p>' : '') + '</section>'
        : (!paid ? '<section><p class="small dim" style="margin:0">Stripe todavía no confirma el pago. Si el cliente dice que ya pagó, revisa en Stripe antes de enviar.</p></section>' : '')) +
      (paid ? '<section><h3>Mensaje por WhatsApp</h3>' + composer({ d: d, tpl: S.tpl, phone: o.customer_phone, ckey: cu ? cu.key : '', ref: o.reference, o: o }) + '</section>' : '') +
      '<section><h3>Cliente</h3><dl class="kv">' + (o.customer_phone ? '<dt>WhatsApp</dt><dd><a href="tel:' + esc(o.customer_phone) + '">' + esc(o.customer_phone) + '</a></dd>' : '') +
        (o.customer_email ? '<dt>Correo</dt><dd><a href="mailto:' + esc(o.customer_email) + '">' + esc(o.customer_email) + '</a></dd>' : '') +
        (o.shipping_address ? '<dt>Entregar en</dt><dd><pre>' + esc(addr(o.shipping_address)) + '</pre><button type="button" class="lnk" data-copy="' + esc(addr(o.shipping_address)) + '">Copiar dirección</button></dd>' : '') + '</dl></section>' +
      '<section><h3>Productos</h3><ul class="its">' + items + '</ul><ul class="its sum">' + (o.shipping_cost != null ? '<li><span>Envío cobrado</span><b>' + esc(Number(o.shipping_cost) ? money(o.shipping_cost) : 'Gratis') + '</b></li>' : '') +
        (o.discount_code ? '<li><span>Usó el código ' + esc(o.discount_code) + '</span><b></b></li>' : '') + '<li class="tot"><span>Total cobrado</span><b>' + esc(money(o.total)) + '</b></li></ul>' +
        (o.next_coupon && paid ? '<p class="small dim">Su código para la próxima compra: <b class="mono ink">' + esc(o.next_coupon) + '</b> <button type="button" class="lnk" data-copy="' + esc(o.next_coupon) + '">Copiar</button></p>' : '') +
        (o.stripe_payment_intent ? '<p class="small"><a href="https://dashboard.stripe.com/payments/' + esc(o.stripe_payment_intent) + '" target="_blank" rel="noopener">Ver el pago en Stripe</a></p>' : '') + '</section>' +
      (paid ? '<section><h3>Envío</h3><form class="fgrid" data-ship><label class="f">Paquetería<select name="carrier"><option value="">Elige…</option>' + carriers.map(function (c) { return '<option' + (c === o.carrier ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
        '<label class="f">Número de guía<input name="tracking_number" value="' + esc(o.tracking_number) + '" autocomplete="off"></label>' +
        '<label class="f w">Liga de rastreo <small>(opcional)</small><input name="tracking_url" value="' + esc(o.tracking_url) + '" placeholder="https://" inputmode="url"></label>' +
        '<div class="w"><button class="btn" type="submit">Guardar guía</button></div></form>' + (o.tracking_link ? '<p class="small"><a href="' + esc(o.tracking_link) + '" target="_blank" rel="noopener">Rastrear en ' + esc(o.carrier) + '</a></p>' : '') +
        '<div class="phs">' + photos + '</div><div class="acts"><label class="btn sec sm">Foto de la guía<input type="file" accept="image/*" capture="environment" data-up="guia" hidden></label><label class="btn sec sm">Foto del paquete<input type="file" accept="image/*" capture="environment" data-up="paquete" hidden></label>' + (trackLink(o) ? '<button type="button" class="btn sec sm" data-copy="' + esc(trackLink(o)) + '">Copiar liga de seguimiento</button>' : '') + '</div>' +
        '<p class="small dim">El cliente ve estas fotos en su liga de seguimiento.</p></section>' : '') +
      (paid && !closed ? '<section><h3>Correo al cliente</h3>' + (o.customer_email ? '<p class="small dim" style="margin:0 0 10px">Se manda a ' + esc(o.customer_email) + ' desde hola@losmuertosmezcal.mx.</p><div class="acts"><button type="button" class="btn sec sm" data-mail="pedido">' + ((o.history || []).some(function (h) { return h.mail === 'pedido'; }) ? 'Volver a mandar confirmación' : 'Mandar confirmación de pedido') + '</button>' + (o.tracking_number ? '<button type="button" class="btn sec sm" data-mail="envio">Mandar aviso de envío con guía</button>' : '') + '<button type="button" class="lnk" data-mail="admin">Mandarme el aviso a mí</button></div>' : '<p class="small dim" style="margin:0">Este pedido no tiene correo.</p>') + '</section>' : '') +
      '<section><h3>Nota interna</h3><textarea data-note rows="3" placeholder="Solo la ves tú. Ej. se le prometió entrega antes del viernes.">' + esc(o.internal_note) + '</textarea></section>' +
      (hist ? '<section><h3>Historial</h3><ul class="hist">' + hist + '</ul></section>' : '') +
      (paid && !closed ? '<section style="text-align:center"><button type="button" class="lnk red" data-cancel>Cancelar este pedido</button></section>' : '');
    setWa();
  }

  /* ---------- clics dentro de cualquier ficha ---------- */
  $('#sh-body').addEventListener('click', function (e) {
    var b, o = S.cur, c = S.cc;
    if ((b = e.target.closest('[data-copy]'))) return copy(b.dataset.copy);
    /* compositor (pedido y cliente) */
    if ((b = e.target.closest('[data-tpl]')) && S.comp) { S.comp.tpl = b.dataset.tpl; S.comp.ver = 0; S.tpl = S.comp.tpl; $('#wa-t').value = TPL[S.comp.tpl].v[0](S.comp.d); setWa(); $$('[data-tpl]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); var vb = $('#sh-body [data-ver]'); if (vb) vb.hidden = TPL[S.comp.tpl].v.length < 2; return; }
    if (e.target.closest('[data-ver]') && S.comp) { var t = TPL[S.comp.tpl]; S.comp.ver = (S.comp.ver + 1) % t.v.length; var ta = $('#wa-t'); ta.classList.remove('swap'); void ta.offsetWidth; ta.classList.add('swap'); ta.value = t.v[S.comp.ver](S.comp.d); setWa(); return; }
    if ((b = e.target.closest('[data-ins]')) && S.comp) { insertAt($('#wa-t'), S.comp.d[b.dataset.ins]); setWa(); return; }
    if (e.target.closest('[data-wa]')) { logSent(); return; }
    if (e.target.closest('[data-copy-wa]')) return copy($('#wa-t').value, 'Mensaje copiado.');
    if ((b = e.target.closest('[data-sent]'))) { logSent(); b.disabled = true; return toast('Quedó en su historial.'); }
    if ((b = e.target.closest('[data-cwa]'))) { var occ = occasions()[0]; api('toque', { cliente: b.dataset.cwa, tipo: occ.tag, ref: occ.tag }).then(function (j) { if (j.ok) { S.crm.toques.unshift(j.toque); S.C = null; b.outerHTML = '<span class="chip s-entregado">Mandado</span>'; b.closest && 0; } }).catch(function () {}); var li = b.closest('li'); if (li) li.classList.add('sent'); return; }
    if ((b = e.target.closest('[data-ck]'))) return openCust(b.dataset.ck);
    if ((b = e.target.closest('[data-oref]'))) { e.preventDefault(); return openOrder(b.dataset.oref); }
    /* cupones */
    if ((b = e.target.closest('[data-pct]'))) { $$('#sh-body [data-pct]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); return; }
    if ((b = e.target.closest('[data-mkcup]')) && c) {
      var pct = Number(($('#sh-body [data-pct][aria-pressed=true]') || {}).dataset ? $('#sh-body [data-pct][aria-pressed=true]').dataset.pct : 10); b.disabled = true;
      return api('cupon_nuevo', { pct: pct, name: c.name, phone: c.phone, email: c.email }).then(function (j) {
        b.disabled = false; if (!j.ok) return toast(j.error, true);
        S.crm.cupones.unshift(j.cupon); S.C = null; var nc = custs().by[c.key]; if (nc) S.cc = nc; cSheet('cupon', j.cupon.code); toast('Cupón ' + j.cupon.code + ' creado. Ya puedes mandárselo.');
      }).catch(function () { b.disabled = false; });
    }
    if ((b = e.target.closest('[data-cup-x]')) && c) {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; }
      return api('cupon_anular', { code: b.dataset.cupX }).then(function (j) { if (!j.ok) return toast(j.error, true); S.crm.cupones = S.crm.cupones.map(function (x) { return x.code === j.cupon.code ? j.cupon : x; }); S.C = null; S.cc = custs().by[c.key] || c; cSheet('libre'); toast('Cupón anulado.'); }).catch(function () {});
    }
    if (S.sheet !== 'order' || !o) return;
    if ((b = e.target.closest('[data-st]'))) {
      var st = b.dataset.st; if (st === o.status || S.busy) return;
      if (st === 'enviado' && !o.tracking_number && !S.noGuia) { toast('Captura la guía primero, o vuelve a tocar Enviado para marcarlo sin guía.'); S.noGuia = true; return; }
      S.noGuia = false; S.busy = true; b.classList.add('cur');
      api('status', { ref: o.reference, status: st }).then(function (j) { S.busy = false; if (!j.ok) { oSheet(); return toast(j.error, true); } S.tpl = suggest(j.order); updOrder(j.order); toast('Pedido en ' + LABEL[st] + '.' + (j.mailed ? ' Le llegó el correo con su guía.' : st !== 'preparando' ? ' Ya puedes mandarle el mensaje.' : '')); refreshSum(); }).catch(function () { S.busy = false; });
    } else if ((b = e.target.closest('[data-mail]'))) {
      var sent = (o.history || []).filter(function (h) { return h.mail === b.dataset.mail; }).pop();
      if (sent && b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Ya se mandó ' + (ago(sent.at) === 'ahora' ? 'hace un momento' : ago(sent.at)) + '. Toca otra vez para mandarlo de nuevo'; b.classList.add('warn'); return; }
      b.disabled = true; b.classList.add('loading');
      api('correo', { ref: o.reference, kind: b.dataset.mail }).then(function (j) { b.disabled = false; b.classList.remove('loading'); if (!j.ok) return toast(j.error, true); updOrder(j.order); toast('Correo mandado a ' + j.to + '.'); }).catch(function () { b.disabled = false; b.classList.remove('loading'); });
    } else if ((b = e.target.closest('[data-delph]'))) {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro?'; return; }
      api('borrar_foto', { ref: o.reference, i: Number(b.dataset.delph) }).then(function (j) { if (!j.ok) return toast(j.error, true); updOrder(j.order); toast('Foto quitada.'); }).catch(function () {});
    } else if ((b = e.target.closest('[data-cancel]'))) {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Toca otra vez para cancelarlo. El reembolso se hace en Stripe.'; return; }
      api('status', { ref: o.reference, status: 'cancelado' }).then(function (j) { if (!j.ok) return toast(j.error, true); updOrder(j.order); toast('Pedido cancelado. Si ya cobraste, reembólsalo en Stripe.'); refreshSum(); }).catch(function () {});
    }
  });
  $('#sh-body').addEventListener('input', function (e) { if (e.target.id === 'wa-t') setWa(); if (S.sheet === 'sale') saleTotal(); });
  $('#sh-body').addEventListener('change', function (e) {
    var inp = e.target, o = S.cur;
    if (inp.matches('[data-firma]')) { try { localStorage.setItem('lm_firma', inp.value.trim() || 'Cava'); } catch (x) {} if (S.comp) { S.comp.d.f = firma(); $('#wa-t').value = TPL[S.comp.tpl].v[S.comp.ver % TPL[S.comp.tpl].v.length](S.comp.d); setWa(); } toast('Tus mensajes van firmados como ' + firma() + '.'); return; }
    if (inp.matches('[data-cnote]') && S.cc) { var k = S.cc.key; api('nota_cliente', { cliente: k, nota: inp.value }).then(function (j) { if (!j.ok) return toast(j.error, true); var n = S.crm.notas.filter(function (x) { return x.cliente === k; })[0]; if (n) n.nota = inp.value; else S.crm.notas.push({ cliente: k, nota: inp.value }); S.C = null; toast('Nota guardada.'); }).catch(function () {}); return; }
    if (S.sheet === 'sale' && inp.name === 'sku' && S.skus[inp.value]) { inp.form.precio.value = S.skus[inp.value].price; saleTotal(); return; }
    if (S.sheet !== 'order' || !o) return;
    if (inp.matches('[data-note]')) api('nota', { ref: o.reference, note: inp.value }).then(function (j) { if (j.ok) { S.cur.internal_note = j.order.internal_note; toast('Nota guardada.'); } else toast(j.error, true); }).catch(function () {});
    else if (inp.matches('[data-up]') && inp.files && inp.files[0]) {
      var lab = inp.closest('label'); lab.classList.add('loading'); toast('Subiendo foto…');
      shrink(inp.files[0]).then(function (data) { return api('foto', { ref: o.reference, kind: inp.dataset.up, data: data }); })
        .then(function (j) { lab.classList.remove('loading'); if (!j.ok) return toast(j.error || 'No se pudo subir.', true); updOrder(j.order); toast('Foto guardada.'); })
        .catch(function (err) { lab.classList.remove('loading'); if (err && err.message) toast(err.message, true); });
    }
  });
  $('#sh-body').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, btn = f.querySelector('[type=submit]');
    if (f.matches('[data-ship]')) {
      api('envio', { ref: S.cur.reference, carrier: f.carrier.value, tracking_number: f.tracking_number.value, tracking_url: f.tracking_url.value }).then(function (j) { if (!j.ok) return toast(j.error, true); updOrder(j.order); toast(j.order.status === 'enviado' ? 'Guía guardada.' : 'Guía guardada. Cuando lo entregues a la paquetería, márcalo como Enviado.'); }).catch(function () {});
    } else if (f.id === 'sale-f') {
      btn.disabled = true; var d = {}; ['sku', 'qty', 'precio', 'fecha', 'cliente', 'telefono', 'pago', 'nota'].forEach(function (k) { d[k] = f[k].value; });
      api('venta', d).then(function (j) {
        btn.disabled = false; if (!j.ok) return toast(j.error, true); toast('Venta registrada: ' + money(j.venta.total) + '.'); S.ventas = null; loadVentas();
        refreshSum().then(function () { if (j.venta.telefono || j.venta.cliente) { var C = custs(), k = digits(j.venta.telefono) ? 'tel:' + digits(j.venta.telefono) : 'nom:' + fold(j.venta.cliente).trim(); if (C.by[k]) return openCust(k, 'gracias'); } closeSheet(); });
      }).catch(function () { btn.disabled = false; });
    } else if (f.id === 'mov-f') {
      btn.disabled = true;
      api('inv_mov', { sku: f.sku.value, tipo: f.tipo.value, qty: f.qty.value, nota: f.nota.value }).then(function (j) { btn.disabled = false; if (!j.ok) return toast(j.error, true); closeSheet(); S.inv = j; if (S.view === 'inv') rInv(); toast('Inventario actualizado.'); refreshSum(); }).catch(function () { btn.disabled = false; });
    }
  });
  function shrink(file) {
    return new Promise(function (ok, bad) {
      if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic)$/i.test(file.name)) return bad(new Error('Ese archivo no es una foto.'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () { var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.74)); };
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('No pude abrir esa foto. Intenta tomarla de nuevo.')); };
      img.src = url;
    });
  }

  /* ================= Ventas manuales ================= */
  var opts = function (sel) { return Object.keys(S.skus).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(S.skus[k].name) + '</option>'; }).join(''); };
  function loadVentas() { if (!S.ventas) rVentas(); api('ventas').then(function (j) { if (!j.ok) { $('#v-ventas').innerHTML = '<p class="empty">' + esc(j.error) + '</p>'; return; } S.skus = j.skus; S.ventas = j.ventas; if (S.view === 'ventas') rVentas(); }).catch(function () {}); }
  /* Ventas: todo lo que se vende. Pedidos pagados de la página + ventas manuales (conocidos, eventos, sin marbete) */
  var VT = [['todas', 'Todas'], ['web', 'Página'], ['man', 'Manuales']];
  function rVentas() {
    var el = $('#v-ventas'), m = today().slice(0, 7), list = S.ventas;
    var head = '<div class="head"><div><h1>Ventas</h1><p>Todo lo que se vende: pedidos pagados en la página y ventas manuales.</p></div><div class="acts"><button type="button" class="btn sec" data-csv="ventas">Descargar manuales</button><button type="button" class="btn red" data-newsale>Registrar venta manual</button></div></div>';
    if (!list || !S.sum) { el.innerHTML = head + '<div class="list">' + skel(3) + '</div>'; return; }
    var web = S.sum.orders.filter(function (o) { return PAID.indexOf(o.status) > -1 && o.paid_at; }).map(function (o) { return { k: 'web', at: dt(o.paid_at), total: Number(o.total || 0), what: itemsText(o.items), who: niceName(o.customer_name), sub: o.estado ? niceName(o.estado) : '', how: 'Página · tarjeta', ref: o.reference, o: o }; });
    var man = list.map(function (v) { return { k: 'man', at: dt(v.fecha), total: Number(v.total || 0), what: v.qty + ' × ' + (S.skus[v.sku] ? S.skus[v.sku].name : v.sku), sub2: money(v.precio) + ' cada una', who: v.cliente || '', sub: [v.telefono, v.nota].filter(Boolean).join(' · '), how: 'Manual · ' + (PAGO[v.pago] || v.pago), v: v, off: v.anulada }; });
    var all = web.concat(man).sort(function (a, b) { return b.at - a.at; });
    var live = all.filter(function (x) { return !x.off; }), mes = live.filter(function (x) { return key(x.at).slice(0, 7) === m; });
    var mW = tSum(mes.filter(function (x) { return x.k === 'web'; })), mM = tSum(mes.filter(function (x) { return x.k === 'man'; }));
    var bk = bucketize(new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1), Date.now() + DAY, 'mes').map(function (k) { var ks = key(k.a).slice(0, 7), mm = live.filter(function (x) { return key(x.at).slice(0, 7) === ks; }); k.w = tSum(mm.filter(function (x) { return x.k === 'web'; })); k.m = tSum(mm.filter(function (x) { return x.k === 'man'; })); k.label = k.a.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }); k.short = k.a.toLocaleDateString('es-MX', { month: 'short' }); return k; });
    var rows = all.filter(function (x) { return S.vtab === 'todas' || x.k === S.vtab; });
    el.innerHTML = head +
      '<div class="dash"><section class="panel s4"><p class="dim small" style="margin:0">Este mes</p><p class="big" data-n="' + (mW + mM) + '" data-f="m">' + money(mW + mM) + '</p><ul class="segl" style="margin-top:12px"><li><i style="background:var(--c3)"></i><span>Página</span><b>' + money(mW) + '</b><small></small></li><li><i style="background:var(--c4)"></i><span>Manuales</span><b>' + money(mM) + '</b><small></small></li></ul><p class="small dim" style="margin:12px 0 0">' + mes.length + plural(mes.length, ' venta', ' ventas') + ' en el mes.</p></section>' +
      '<section class="panel s8"><div class="ph"><h3>Últimos 6 meses</h3></div>' + columns(bk, [['Página', 'var(--c3)', function (k) { return k.w; }], ['Manuales', 'var(--c4)', function (k) { return k.m; }]], { money: true, h: 170, label: 'Ventas por mes' }) + '</section></div>' +
      '<div class="bar"><div class="chips" role="group" aria-label="Filtrar ventas">' + VT.map(function (t) { return '<button type="button" data-vt="' + t[0] + '" aria-pressed="' + (S.vtab === t[0]) + '">' + t[1] + '<span>' + all.filter(function (x) { return !x.off && (t[0] === 'todas' || x.k === t[0]); }).length + '</span></button>'; }).join('') + '</div></div>' +
      '<div class="list tbl">' + (rows.length ? '<div class="th"><span>Fecha</span><span>Producto</span><span>Cliente</span><span>Canal</span><span class="r">Total</span><span></span></div>' + rows.map(function (x) {
        return '<div class="tr' + (x.off ? ' off' : '') + '"><span>' + esc(when(x.at)) + '</span><span>' + esc(x.what) + (x.sub2 ? '<small>' + esc(x.sub2) + '</small>' : '') + '</span>' +
          '<span>' + esc(x.who) + (x.sub ? '<small>' + esc(x.sub) + '</small>' : '') + '</span><span><i class="ch ' + x.k + '"></i>' + esc(x.how) + '</span>' +
          '<span class="r"><b>' + esc(money(x.total)) + '</b></span><span class="r">' + (x.k === 'web' ? '<button type="button" class="lnk" data-ref="' + esc(x.ref) + '">Ver pedido</button>' : x.off ? '<small>Anulada</small>' : '<button type="button" class="lnk" data-anular="' + x.v.id + '">Anular</button>') + '</span></div>';
      }).join('') : '<p class="empty">' + (S.vtab === 'man' ? 'Todavía no hay ventas manuales. Registra la primera con el botón de arriba.' : 'Todavía no hay ventas.') + '</p>') + '</div>';
    $$('[data-n]', el).forEach(countUp);
  }
  function openSale() {
    openSheet('sale', 'Nueva venta manual', '<header class="sh-h"><h2>Registrar venta</h2><p class="dim">Se descuenta sola del inventario. Si pones su WhatsApp, queda en Clientes.</p></header><section><form id="sale-f" class="fgrid">' +
      '<label class="f w">Producto<select name="sku">' + opts('espadin_sin') + '</select></label>' +
      '<label class="f">Botellas<input name="qty" type="number" min="1" max="500" value="1" inputmode="numeric" required autofocus></label>' +
      '<label class="f">Precio por botella<input name="precio" type="number" min="0" step="1" value="' + (S.skus.espadin_sin ? S.skus.espadin_sin.price : 500) + '" inputmode="decimal" required></label>' +
      '<label class="f">Fecha<input name="fecha" type="date" value="' + today() + '" max="' + today() + '"></label>' +
      '<label class="f">Pago<select name="pago">' + Object.keys(PAGO).map(function (k) { return '<option value="' + k + '">' + PAGO[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="f">Cliente <small>(opcional)</small><input name="cliente" maxlength="80" autocomplete="off"></label>' +
      '<label class="f">WhatsApp <small>(opcional)</small><input name="telefono" maxlength="30" inputmode="tel" autocomplete="off"></label>' +
      '<label class="f w">Nota <small>(opcional)</small><input name="nota" maxlength="300" placeholder="Ej. evento en Coyoacán"></label>' +
      '<div class="w"><p class="small dim" style="margin:0">Total</p><p class="vtot" id="vt"></p></div><div class="w"><button class="btn red" type="submit" style="width:100%">Registrar venta</button></div></form></section>');
    saleTotal();
  }
  function saleTotal() { var f = $('#sale-f'); if (f) $('#vt').textContent = money((Number(f.qty.value) || 0) * (Number(f.precio.value) || 0)); }
  $('#v-ventas').addEventListener('click', function (e) {
    if (e.target.closest('[data-newsale]')) return openSale();
    var c = e.target.closest('[data-csv]'); if (c) return csv(c.dataset.csv);
    var t = e.target.closest('[data-vt]'); if (t) { S.vtab = t.dataset.vt; return rVentas(); }
    var r = e.target.closest('[data-ref]'); if (r) return openOrder(r.dataset.ref);
    var b = e.target.closest('[data-anular]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; }
    api('anular_venta', { id: Number(b.dataset.anular) }).then(function (j) { if (!j.ok) return toast(j.error, true); toast('Venta anulada. Las botellas regresaron al inventario.'); loadVentas(); refreshSum(); }).catch(function () {});
  });

  /* ================= Inventario ================= */
  function loadInv() { api('inv').then(function (j) { if (!j.ok) { $('#v-inv').innerHTML = '<p class="empty">' + esc(j.error) + '</p>'; return; } S.skus = j.skus; S.inv = j; if (S.view === 'inv') rInv(); }).catch(function () {}); }
  function rInv() {
    var el = $('#v-inv'), j = S.inv;
    var head = '<div class="head"><div><h1>Bodega</h1><p>' + (j && !j.movs.length ? 'Empieza capturando cuántas botellas tienes hoy de cada producto.' : 'Botellas en bodega. Las ventas se descuentan solas.') + '</p></div><button type="button" class="btn" data-mov>Mover inventario</button></div>';
    if (!j) { el.innerHTML = head + '<div class="shelf">' + [0, 1, 2, 3].map(function () { return '<div class="sk" style="height:250px"></div>'; }).join('') + '</div>'; return; }
    el.innerHTML = head + bottles(j.stock, true) +
      '<div class="list tbl">' + (j.movs.length ? '<div class="th"><span>Fecha</span><span>Producto</span><span>Movimiento</span><span>Detalle</span><span class="r">Botellas</span><span></span></div>' + j.movs.map(function (m) {
        return '<div class="tr"><span>' + esc(when(m.created_at)) + '</span><span>' + esc(S.skus[m.sku] ? S.skus[m.sku].name : m.sku) + '</span><span>' + esc(TIPO[m.tipo] || m.tipo) + '</span><span>' + esc([m.ref, m.nota].filter(Boolean).join(', ')) + '</span><span class="r"><b class="' + (m.qty < 0 ? 'minus' : 'plus') + '">' + (m.qty > 0 ? '+' : '') + m.qty + '</b></span><span></span></div>';
      }).join('') : '<p class="empty">Sin movimientos todavía.</p>') + '</div>';
    $$('.bn', el).forEach(countUp); fillBottles(el);
  }
  function openMov() {
    openSheet('mov', 'Mover inventario', '<header class="sh-h"><h2>Mover inventario</h2><p class="dim">Para botellas que llegan o para corregir el conteo.</p></header><section><form id="mov-f" class="fgrid">' +
      '<label class="f w">Producto<select name="sku">' + opts('negra') + '</select></label>' +
      '<label class="f">Tipo<select name="tipo"><option value="entrada">Entrada (llegaron botellas)</option><option value="ajuste">Ajuste de conteo (+ o -)</option></select></label>' +
      '<label class="f">Botellas<input name="qty" type="number" step="1" inputmode="numeric" required placeholder="Ej. 24" autofocus></label>' +
      '<label class="f w">Nota <small>(opcional)</small><input name="nota" maxlength="200" placeholder="Ej. lote de diciembre, se rompió una"></label>' +
      '<div class="w"><button class="btn" type="submit" style="width:100%">Guardar</button></div></form></section>');
  }
  $('#v-inv').addEventListener('click', function (e) { if (e.target.closest('[data-mov]')) openMov(); });

  /* ================= Reseñas ================= */
  var RT = [['pendiente', 'Por revisar'], ['publicada', 'Publicadas'], ['rechazada', 'No publicadas']];
  function rRes() {
    var el = $('#v-res'), list = S.res.filter(function (r) { return r.status === S.resTab; });
    el.innerHTML = '<div class="head"><div><h1>Reseñas</h1><p>Las nuevas llegan aquí. Las que publiques aparecen en la página y cuentan en la calificación.</p></div></div>' +
      '<div class="bar"><div class="chips" role="group" aria-label="Estado de reseñas">' + RT.map(function (t) { return '<button type="button" data-rt="' + t[0] + '" aria-pressed="' + (S.resTab === t[0]) + '">' + t[1] + '<span>' + S.res.filter(function (r) { return r.status === t[0]; }).length + '</span></button>'; }).join('') + '</div></div>' +
      (!S.loaded ? skel(3) : list.length ? '<div class="revs">' + list.map(function (r, i) {
        return '<article class="rv" style="--i:' + i + '"><p class="st" aria-label="' + r.stars + ' de 5 estrellas">' + '★★★★★'.slice(0, r.stars) + '<span>' + '★★★★★'.slice(r.stars) + '</span></p>' + (r.title ? '<h3>' + esc(r.title) + '</h3>' : '') + '<p>' + esc(r.body) + '</p>' +
          '<p class="who">' + esc(r.name) + ', sobre ' + esc(PROD[r.product] || r.product) + '. ' + esc(ago(r.created_at)) + '.</p><div class="acts">' +
          (r.status !== 'publicada' ? '<button type="button" class="btn sm" data-rs="publicada" data-id="' + r.id + '">Publicar</button>' : '') +
          (r.status !== 'rechazada' ? '<button type="button" class="btn sec sm" data-rs="rechazada" data-id="' + r.id + '">' + (r.status === 'publicada' ? 'Quitar de la página' : 'No publicar') + '</button>' : '') +
          (r.status !== 'pendiente' ? '<button type="button" class="lnk" data-rs="pendiente" data-id="' + r.id + '">Regresar a por revisar</button>' : '') + '</div></article>';
      }).join('') + '</div>' : '<div class="list"><p class="empty">' + (S.resTab === 'pendiente' ? 'No hay reseñas por revisar.' : 'Nada por aquí.') + '</p></div>');
  }
  $('#v-res').addEventListener('click', function (e) {
    var t = e.target.closest('[data-rt]'); if (t) { S.resTab = t.dataset.rt; rRes(); return; }
    var b = e.target.closest('[data-rs]'); if (!b) return; b.disabled = true;
    api('resena_estado', { id: Number(b.dataset.id), status: b.dataset.rs }).then(function (j) {
      if (!j.ok) { b.disabled = false; return toast(j.error, true); }
      S.res = S.res.map(function (r) { return r.id === j.resena.id ? j.resena : r; }); S.C = null; counts(); rRes();
      toast(j.resena.status === 'publicada' ? 'Publicada. Ya aparece en la página.' : j.resena.status === 'rechazada' ? 'Listo, no se muestra en la página.' : 'Regresó a por revisar.');
    }).catch(function () { b.disabled = false; });
  });

  /* ================= Descargas CSV ================= */
  function csv(kind) {
    var j = S.sum; if (!j) return;
    var q = function (v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, rows;
    var paid = j.orders.filter(function (o) { return PAID.indexOf(o.status) > -1; });
    if (kind === 'pedidos') rows = [['Pedido', 'Pagado', 'Estado', 'Cliente', 'Correo', 'WhatsApp', 'Productos', 'Envío', 'Total', 'Código usado', 'Estado de entrega']].concat(paid.map(function (o) { return [o.reference, (o.paid_at || '').slice(0, 10), LABEL[o.status] || o.status, o.customer_name, o.customer_email, o.customer_phone, itemsText(o.items), o.shipping_cost, o.total, o.discount_code, o.estado]; }));
    else if (kind === 'ventas') rows = [['Fecha', 'Producto', 'Botellas', 'Precio', 'Total', 'Pago', 'Cliente', 'WhatsApp']].concat(j.ventas.map(function (v) { return [v.fecha, S.skus[v.sku] ? S.skus[v.sku].name : v.sku, v.qty, v.precio, v.total, PAGO[v.pago] || v.pago, v.cliente, v.telefono]; }));
    else rows = [['Nombre', 'Correo', 'WhatsApp', 'Compras', 'Total comprado', 'Primera compra', 'Última compra', 'Cupón activo', 'Etiquetas', 'Nota']].concat(custs().list.map(function (c) { return [c.name, c.email, c.phone, c.n, c.total, c.first ? key(c.first) : '', c.last ? key(c.last) : '', c.active ? c.active.code : '', c.tags.map(function (t) { return t[1]; }).join(' / '), c.nota]; }));
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.map(q).join(','); }).join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'losmuertos-' + kind + '-' + today() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
    toast(rows.length > 1 ? 'Descargado.' : 'Todavía no hay datos para descargar.');
  }

  /* ================= Buscador ⌘K ================= */
  var PI = [], PS = 0;
  function openPal() { $('#pal').hidden = false; $('#pal-q').value = ''; palList(); $('#pal-q').focus(); }
  function closePal() { $('#pal').hidden = true; }
  function palList() {
    var q = fold($('#pal-q').value.trim());
    var acts = [['Registrar venta manual', 'Acción', function () { show('ventas'); setTimeout(openSale, 260); }], ['Mover inventario', 'Acción', function () { show('inv'); setTimeout(openMov, 260); }], ['Campaña de temporada', 'Acción', function () { openCamp(); }]]
      .concat(VIEWS.map(function (v) { return ['Ir a ' + TITLE[v], 'Sección', function () { show(v); }]; }))
      .concat([['Descargar clientes', 'Descarga', function () { csv('clientes'); }], ['Cambiar a modo ' + (document.documentElement.dataset.theme === 'vida' ? 'Muerte' : 'Vida'), 'Vista', function () { $('#theme [data-t=' + (document.documentElement.dataset.theme === 'vida' ? 'muerte' : 'vida') + ']').click(); }]]);
    var ords = S.orders.map(function (o) { return [(niceName(o.customer_name) || 'Sin nombre') + ', ' + money(o.total), o.reference + ', ' + (LABEL[o.status] || o.status), function () { show('pedidos'); openOrder(o.reference); }, fold([o.reference, o.customer_name, o.customer_phone, o.customer_email, o.tracking_number].join(' '))]; });
    var cs = S.sum ? custs().list.map(function (c) { return [c.name || 'Sin nombre', 'Cliente, ' + c.n + plural(c.n, ' compra', ' compras'), function () { openCust(c.key); }, fold([c.name, c.phone, c.email].join(' '))]; }) : [];
    PI = (q ? cs.filter(function (x) { return x[3].indexOf(q) > -1; }).concat(ords.filter(function (x) { return x[3].indexOf(q) > -1; }), acts.filter(function (x) { return fold(x[0]).indexOf(q) > -1; })) : acts.slice(0, 3).concat(ords.slice(0, 5))).slice(0, 12); PS = 0;
    $('#pal-l').innerHTML = PI.length ? PI.map(function (x, i) { return '<li role="option" data-i="' + i + '" aria-selected="' + (i === 0) + '"><span>' + esc(x[0]) + '</span><small>' + esc(x[1]) + '</small></li>'; }).join('') : '<li aria-disabled="true"><span class="dim">Sin resultados</span></li>';
  }
  function palGo(i) { var x = PI[i]; if (!x) return; closePal(); x[2](); }
  $('#kopen').addEventListener('click', openPal);
  $('#pal').addEventListener('click', function (e) { if (e.target.id === 'pal') return closePal(); var li = e.target.closest('[data-i]'); if (li) palGo(Number(li.dataset.i)); });
  $('#pal-q').addEventListener('input', palList);
  $('#pal-q').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); PS = Math.max(0, Math.min(PI.length - 1, PS + (e.key === 'ArrowDown' ? 1 : -1))); $$('#pal-l [data-i]').forEach(function (li, i) { li.setAttribute('aria-selected', i === PS); if (i === PS) li.scrollIntoView({ block: 'nearest' }); }); }
    else if (e.key === 'Enter') { e.preventDefault(); palGo(PS); }
  });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !$('#app').hidden) { e.preventDefault(); $('#pal').hidden ? openPal() : closePal(); }
    /* 1 a 6 cambian de sección cuando no estás escribiendo */
    if (!e.metaKey && !e.ctrlKey && !e.altKey && /^[1-6]$/.test(e.key) && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && $('#pal').hidden && !S.sheet && !$('#app').hidden) show(VIEWS[Number(e.key) - 1]);
  });

  boot();
})();
