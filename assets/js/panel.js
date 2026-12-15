/* La trastienda · panel de Los Muertos Mezcal
   Inicio (cómo va el negocio hoy), pedidos con guía y WhatsApp, ventas manuales, inventario con botellas y reseñas.
   Todo habla con /api/panel; la sesión es una cookie HttpOnly. */
(function () {
  'use strict';
  var SITE = 'https://losmuertosmezcal.mx';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return n == null ? '' : '$' + Number(n).toLocaleString('es-MX', { maximumFractionDigits: 0 }); };
  var when = function (d, long) { if (!d) return ''; var x = new Date(d.length === 10 ? d + 'T12:00:00' : d); return x.toLocaleDateString('es-MX', long ? { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }); };
  var ago = function (d) {
    var m = (Date.now() - new Date(d.length === 10 ? d + 'T12:00:00' : d)) / 6e4;
    if (m < 1) return 'ahora'; if (m < 60) return 'hace ' + Math.round(m) + ' min'; if (m < 1440) return 'hace ' + Math.round(m / 60) + ' h';
    if (m < 2880) return 'ayer'; return when(d);
  };
  var today = function () { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  var fold = function (t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var firma = function () { try { return localStorage.getItem('lm_firma') || 'Cava'; } catch (e) { return 'Cava'; } };

  var LABEL = { pendiente_pago: 'Sin pagar', nuevo: 'Nuevo', preparando: 'Preparando', enviado: 'Enviado', entregado: 'Entregado', cancelado: 'Cancelado', pago_rechazado: 'Pago rechazado', expirado: 'Pago vencido' };
  var PAID = ['nuevo', 'preparando', 'enviado', 'entregado', 'confirmado', 'programado'];
  var SKU_OF = { negra: 'negra', blanca: 'blanca', ceramica: 'ceramica' };
  var PAGO = { efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta', otro: 'Otro' };
  var TIPO = { entrada: 'Entrada', ajuste: 'Ajuste de conteo', venta_web: 'Venta en la página', venta_manual: 'Venta manual', cancelacion: 'Pedido cancelado', anulacion: 'Venta anulada' };
  var PROD = { blanca: 'Etiqueta Blanca', negra: 'Etiqueta Negra', ceramica: 'Cerámica' };
  var SHORT = { negra: 'Etiqueta Negra', blanca: 'Etiqueta Blanca', espadin_sin: 'Espadín sin marbete', ceramica: 'Cerámica' };
  var LOW = 5;
  var TABS = [['atender', 'Por atender', ['nuevo', 'preparando']], ['enviado', 'En camino', ['enviado']], ['entregado', 'Entregados', ['entregado']], ['sinpagar', 'Sin pagar', ['pendiente_pago']], ['cerrados', 'Cancelados', ['cancelado', 'pago_rechazado', 'expirado']], ['todos', 'Todos', null]];

  var S = { view: 'inicio', orders: [], sum: null, res: [], ventas: null, inv: null, skus: {}, meta: null, tab: 'atender', q: '', cur: null, tpl: 'libre', period: 'mes', resTab: 'pendiente', sheet: null, busy: false, loaded: false };

  function api(action, data) {
    return fetch('/api/panel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(Object.assign({ action: action }, data || {})) })
      .then(function (r) { return r.json().catch(function () { return { error: 'Respuesta inesperada del servidor.' }; }).then(function (j) { j.__s = r.status; return j; }); })
      .then(function (j) { if (j.__s === 401 && j.login) { showLogin('Tu sesión terminó. Vuelve a entrar.'); throw j; } return j; });
  }
  function toast(t, bad) { var el = $('#toast'); el.textContent = t; el.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(function () { el.className = 'toast'; }, 2800); }
  function copy(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Copiado.'); }).catch(function () { toast('No se pudo copiar.', true); }); }
  function countUp(el) {
    var to = Number(el.dataset.n) || 0, isMoney = el.dataset.f === 'm', put = function (v) { el.textContent = isMoney ? money(v) : Math.round(v).toLocaleString('es-MX'); };
    if (calm || !to) return put(to);
    var t0 = performance.now(), d = 1100; (function f(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(2, -10 * k); put(to * (k === 1 ? 1 : e)); if (k < 1) requestAnimationFrame(f); })(t0);
  }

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
      var m = /[?&]v=(inicio|pedidos|ventas|inv|res)/.exec(location.search), p = /[?&]p=(LM-[A-Z0-9]+)/.exec(location.search);
      show(p ? 'pedidos' : m ? m[1] : 'inicio', true);
      loadAll().then(function () { if (p) openOrder(p[1]); });
    }).catch(function () {});
  }
  function loadAll() {
    return Promise.all([api('list'), api('resumen'), api('resenas')]).then(function (r) {
      if (r[0].ok) S.orders = r[0].orders || [];
      if (r[1].ok) { S.sum = r[1]; S.skus = r[1].skus || S.skus; }
      if (r[2].ok) S.res = r[2].resenas || [];
      S.loaded = true; counts(); render();
    }).catch(function () {});
  }
  function counts() {
    var n = S.orders.filter(function (o) { return o.status === 'nuevo'; }).length, r = S.res.filter(function (x) { return x.status === 'pendiente'; }).length;
    $$('[data-cnt=pedidos]').forEach(function (e) { e.textContent = n || ''; });
    $$('[data-cnt=res]').forEach(function (e) { e.textContent = r || ''; });
  }

  /* ---------- navegación ---------- */
  function moveInd() {
    var b = $('#nav [aria-current]'), ind = $('#nav .ind'); if (!b) return;
    ind.style.width = b.offsetWidth + 'px'; ind.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  }
  function show(v, first) {
    S.view = v;
    ['inicio', 'pedidos', 'ventas', 'inv', 'res'].forEach(function (x) { var el = $('#v-' + x); el.hidden = x !== v; el.classList.remove('enter'); });
    var cur = $('#v-' + v); void cur.offsetWidth; cur.classList.add('enter');
    $$('[data-view]').forEach(function (b) { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    moveInd();
    try { if (!first) history.replaceState(null, '', v === 'inicio' ? '/panel' : '/panel?v=' + v); } catch (e) {}
    if (!first) window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    render();
    if (v === 'ventas') loadVentas(); if (v === 'inv') loadInv();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });
  addEventListener('resize', moveInd);
  function render() {
    if (S.view === 'inicio') rInicio(); else if (S.view === 'pedidos') rPedidos(); else if (S.view === 'ventas') rVentas(); else if (S.view === 'inv') rInv(); else rRes();
  }
  var skel = function (rows) { var h = ''; for (var i = 0; i < (rows || 4); i++) h += '<div class="sk" style="height:' + (i ? 58 : 120) + 'px;margin-bottom:12px"></div>'; return h; };

  /* ================= Inicio ================= */
  var PER = [['mes', 'Este mes'], ['pasado', 'Mes pasado'], ['30', '30 días'], ['anio', 'Este año']];
  function range(p, back) {
    var n = new Date(), y = n.getFullYear(), m = n.getMonth(), a, b;
    if (p === 'pasado') { a = new Date(y, m - 1, 1); b = new Date(y, m, 1); }
    else if (p === '30') { b = new Date(n.getTime() + 864e5); a = new Date(b.getTime() - 31 * 864e5); }
    else if (p === 'anio') { a = new Date(y, 0, 1); b = new Date(y + 1, 0, 1); }
    else { a = new Date(y, m, 1); b = new Date(y, m + 1, 1); }
    if (back) { var span = b - a; if (p === 'mes' || p === 'pasado') { a = new Date(a.getFullYear(), a.getMonth() - 1, 1); b = new Date(b.getFullYear(), b.getMonth() - 1, 1); } else if (p === 'anio') { a = new Date(y - 1, 0, 1); b = new Date(y, 0, 1); } else { b = a; a = new Date(a.getTime() - span); } }
    return [a, b];
  }
  var dt = function (d) { return new Date(d && d.length === 10 ? d + 'T12:00:00' : d); };
  function totals(a, b) {
    var j = S.sum, inR = function (d) { var t = dt(d); return t >= a && t < b; };
    var web = j.orders.filter(function (o) { return PAID.indexOf(o.status) > -1 && o.paid_at && inR(o.paid_at); });
    var man = j.ventas.filter(function (v) { return inR(v.fecha); });
    var u = 0; web.forEach(function (o) { (o.items || []).forEach(function (i) { if (SKU_OF[i.id]) u += Number(i.quantity) || 0; }); }); man.forEach(function (v) { u += Number(v.qty) || 0; });
    var wT = web.reduce(function (s, o) { return s + Number(o.total || 0); }, 0), mT = man.reduce(function (s, v) { return s + Number(v.total || 0); }, 0);
    return { web: web, man: man, wT: wT, mT: mT, all: wT + mT, n: web.length, avg: web.length ? wT / web.length : 0, u: u };
  }
  function delta(now, before) {
    if (!before) return '<p class="sd">Sin datos del periodo anterior</p>';
    var p = Math.round((now - before) / before * 100);
    return '<p class="sd ' + (p >= 0 ? 'up' : 'down') + '">' + (p >= 0 ? '+' : '') + p + '% vs. periodo anterior</p>';
  }
  function rInicio() {
    var el = $('#v-inicio');
    if (!S.loaded || !S.sum) { el.innerHTML = '<div class="sk" style="height:150px;max-width:780px;margin-bottom:34px"></div><div class="grid"><div>' + skel(3) + '</div><div>' + skel(3) + '</div></div>'; return; }
    var cur = totals.apply(null, range('mes')), nuevos = S.orders.filter(function (o) { return o.status === 'nuevo'; }), prep = S.orders.filter(function (o) { return o.status === 'preparando'; });
    var revs = S.res.filter(function (r) { return r.status === 'pendiente'; }), stock = S.sum.stock || {}, low = Object.keys(S.skus).filter(function (k) { return S.sum.inventario && (stock[k] || 0) <= LOW; });
    var d = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); d = d.charAt(0).toUpperCase() + d.slice(1);
    var hour = new Date().getHours(), hi = hour < 12 ? 'Buenos días' : hour < 19 ? 'Buenas tardes' : 'Buenas noches';
    var line = 'Este mes llevas <span class="v" data-n="' + cur.all + '" data-f="m">' + money(cur.all) + '</span> vendidos' +
      (nuevos.length ? ' y <span class="v hot" data-n="' + nuevos.length + '">' + nuevos.length + '</span> ' + (nuevos.length === 1 ? 'pedido espera que lo confirmes.' : 'pedidos esperan que los confirmes.') : prep.length ? ' y tienes <span class="v" data-n="' + prep.length + '">' + prep.length + '</span> por enviar.' : '. No hay pedidos esperando.');

    var q = [];
    if (nuevos.length) q.push(['hot', nuevos.length, nuevos.length === 1 ? 'Pedido por confirmar' : 'Pedidos por confirmar', 'Mándales el WhatsApp de confirmación.', 'pedidos', 'atender', 'Ver']);
    if (prep.length) q.push(['', prep.length, 'Por enviar', 'Captura la guía y la foto del paquete.', 'pedidos', 'atender', 'Ver']);
    if (revs.length) q.push(['', revs.length, revs.length === 1 ? 'Reseña por revisar' : 'Reseñas por revisar', 'Publícalas para que salgan en la página.', 'res', '', 'Revisar']);
    if (low.length) q.push(['hot', low.length, low.length === 1 ? 'Producto con pocas botellas' : 'Productos con pocas botellas', low.map(function (k) { return SHORT[k] + ' (' + (stock[k] || 0) + ')'; }).join(', '), 'inv', '', 'Inventario']);

    var t = totals.apply(null, range(S.period)), tb = totals.apply(null, range(S.period, true));
    var stats = [['Vendido', t.all, 'm', delta(t.all, tb.all)], ['En la página', t.wT, 'm', '<p class="sd">' + t.n + (t.n === 1 ? ' pedido pagado' : ' pedidos pagados') + '</p>'], ['Ventas manuales', t.mT, 'm', '<p class="sd">' + t.man.length + (t.man.length === 1 ? ' venta' : ' ventas') + '</p>'], ['Ticket promedio', t.avg, 'm', '<p class="sd">Por pedido en la página</p>'], ['Botellas', t.u, 'n', '<p class="sd">Página y manual</p>']];

    el.innerHTML =
      '<div class="hello"><p class="d">' + hi + '. ' + esc(d) + '.</p><h1>' + line + '</h1></div>' +
      '<div class="panel nums"><div class="ph"><h3>Números</h3><div class="pers" role="group" aria-label="Periodo">' + PER.map(function (p) { return '<button type="button" data-per="' + p[0] + '" aria-pressed="' + (S.period === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div></div>' +
          '<div class="stats">' + stats.map(function (s) { return '<div class="stat"><p class="sl">' + s[0] + '</p><p class="sv" data-n="' + s[1] + '" data-f="' + s[2] + '">' + (s[2] === 'm' ? money(s[1]) : s[1]) + '</p>' + s[3] + '</div>'; }).join('') + '</div></div>' +
      '<div class="grid"><div class="stack">' +
        '<div class="panel"><div class="ph"><h3>Lo vendido, últimos 30 días</h3><p class="small dim">Pesos por día</p></div>' + dayChart() + '</div>' +
        '<div class="panel"><div class="ph"><h3>Lo último que pasó</h3></div>' + feed() + '</div>' +
      '</div><div class="stack">' +
        '<div class="panel"><div class="ph"><h3>Para hoy</h3></div>' + (q.length ? '<ul class="queue">' + q.map(function (x) { return '<li class="' + x[0] + '"><span class="qn">' + x[1] + '</span><span class="qt"><b>' + esc(x[2]) + '</b><span>' + esc(x[3]) + '</span></span><button type="button" class="btn sec sm" data-go="' + x[4] + '" data-tab="' + x[5] + '">' + x[6] + '</button></li>'; }).join('') + '</ul>' : '<p class="done"><i></i>Nada pendiente por ahora.</p>') + '</div>' +
        '<div class="panel"><div class="ph"><h3>En bodega</h3><button type="button" class="lnk" data-go="inv">Mover inventario</button></div>' + (S.sum.inventario ? bottles(stock, false) : '<p class="dim small">Falta activar el inventario.</p>') + '</div>' +
        '<div class="panel"><div class="ph"><h3>Descargar para Excel</h3></div><div class="acts"><button type="button" class="btn sec sm" data-csv="pedidos">Pedidos</button><button type="button" class="btn sec sm" data-csv="clientes">Clientes</button><button type="button" class="btn sec sm" data-csv="ventas">Ventas manuales</button></div></div>' +
      '</div></div>';
    $$('[data-n]', el).forEach(countUp); fillBottles(el);
  }
  $('#v-inicio').addEventListener('click', function (e) {
    var p = e.target.closest('[data-per]'); if (p) { S.period = p.dataset.per; rInicio(); return; }
    var g = e.target.closest('[data-go]'); if (g) { if (g.dataset.tab) S.tab = g.dataset.tab; show(g.dataset.go); if (g.dataset.go === 'inv' && g.classList.contains('lnk')) setTimeout(openMov, 250); return; }
    var c = e.target.closest('[data-csv]'); if (c) csv(c.dataset.csv);
  });
  function dayChart() {
    var days = [], base = new Date(); base.setHours(12, 0, 0, 0);
    for (var i = 29; i >= 0; i--) { var d = new Date(base.getTime() - i * 864e5); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); days.push({ k: d.toISOString().slice(0, 10), w: 0, m: 0 }); }
    var idx = {}; days.forEach(function (d, i) { idx[d.k] = i; });
    var key = function (iso) { var t = new Date(iso); t.setMinutes(t.getMinutes() - t.getTimezoneOffset()); return t.toISOString().slice(0, 10); };
    S.sum.orders.forEach(function (o) { if (PAID.indexOf(o.status) > -1 && o.paid_at) { var i = idx[key(o.paid_at)]; if (i != null) days[i].w += Number(o.total || 0); } });
    S.sum.ventas.forEach(function (v) { var i = idx[v.fecha]; if (i != null) days[i].m += Number(v.total || 0); });
    var max = Math.max.apply(null, days.map(function (d) { return d.w + d.m; }).concat([1]));
    var W = 720, H = 210, L = 52, B = 26, bw = (W - L) / 30, step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step;
    var y = function (v) { return H - B - v / top * (H - B - 10); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="Lo vendido por día en los últimos 30 días">';
    [0, top / 2, top].forEach(function (t) { s += '<line class="gl" x1="' + L + '" x2="' + W + '" y1="' + y(t) + '" y2="' + y(t) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + money(t) + '</text>'; });
    days.forEach(function (d, i) {
      var x = L + i * bw + 2, w = bw - 4, yw = y(d.w), ym = y(d.w + d.m);
      if (d.w) s += '<rect class="b" style="--i:' + i + '" x="' + x + '" y="' + yw + '" width="' + w + '" height="' + (H - B - yw) + '" rx="2.5" fill="var(--fg)"><title>' + when(d.k) + ': ' + money(d.w) + ' en la página</title></rect>';
      if (d.m) s += '<rect class="b" style="--i:' + i + '" x="' + x + '" y="' + ym + '" width="' + w + '" height="' + (yw - ym) + '" rx="2.5" fill="var(--red)"><title>' + when(d.k) + ': ' + money(d.m) + ' en ventas manuales</title></rect>';
      if (i % 7 === 2 || i === 29) s += '<text class="ax" x="' + (x + w / 2) + '" y="' + (H - 7) + '" text-anchor="middle">' + (i === 29 ? 'Hoy' : when(d.k)) + '</text>';
    });
    var any = days.some(function (d) { return d.w || d.m; });
    return s + '</svg>' + (any ? '<p class="legend"><span><i style="background:var(--fg)"></i>Página</span><span><i style="background:var(--red)"></i>Ventas manuales</span></p>' : '<p class="small dim" style="margin:8px 0 0">Aquí vas a ver cada venta en cuanto entre.</p>');
  }
  function feed() {
    var ev = [];
    S.sum.orders.forEach(function (o) {
      if (o.paid_at) ev.push([o.paid_at, 'r', esc(o.customer_name || 'Alguien') + ' pagó ' + money(o.total) + ' en la página', o.reference]);
      if (o.shipped_at) ev.push([o.shipped_at, '', 'Salió el pedido de ' + esc(o.customer_name || 'un cliente'), o.reference]);
      if (o.delivered_at) ev.push([o.delivered_at, 'g', 'Se entregó el pedido de ' + esc(o.customer_name || 'un cliente'), o.reference]);
    });
    S.sum.ventas.forEach(function (v) { ev.push([v.created_at || v.fecha, '', 'Venta manual: ' + v.qty + ' ' + esc(SHORT[v.sku] || v.sku) + (v.cliente ? ' a ' + esc(v.cliente) : '') + ', ' + money(v.total)]); });
    S.res.forEach(function (r) { ev.push([r.created_at, '', 'Nueva reseña de ' + esc(r.name) + ' (' + r.stars + ' de 5)']); });
    ev.sort(function (a, b) { return dt(b[0]) - dt(a[0]); });
    if (!ev.length) return '<p class="small dim" style="margin:0">Cuando entren pedidos, ventas o reseñas, aparecen aquí.</p>';
    return '<ul class="feed">' + ev.slice(0, 8).map(function (e) { return '<li><i class="' + e[1] + '"></i><span>' + (e[3] ? '<a href="#" data-ref="' + e[3] + '">' + e[2] + '</a>' : e[2]) + '</span><small>' + ago(e[0]) + '</small></li>'; }).join('') + '</ul>';
  }
  $('#v-inicio').addEventListener('click', function (e) { var a = e.target.closest('[data-ref]'); if (a) { e.preventDefault(); openOrder(a.dataset.ref); } });

  /* botellas que se llenan según lo que hay en bodega */
  function bottles(stock, big) {
    var keys = Object.keys(S.skus), cap = Math.max.apply(null, [24].concat(keys.map(function (k) { return stock[k] || 0; })));
    return '<div class="' + (big ? 'shelf' : 'bottles') + '">' + keys.map(function (k, i) {
      var n = stock[k] || 0, lvl = Math.max(0, Math.min(1, n / cap)), low = n <= LOW;
      return '<div class="bt' + (low ? ' low' : '') + '"><svg viewBox="0 0 40 100" aria-hidden="true"><defs><clipPath id="bc' + (big ? 'b' : 's') + i + '"><path d="M16 2h8v18c0 4 10 8 10 18v54a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V38c0-10 10-14 10-18z"/></clipPath></defs>' +
        '<rect class="liq" clip-path="url(#bc' + (big ? 'b' : 's') + i + ')" x="0" y="0" width="40" height="100" style="transform:translateY(100%)" data-lvl="' + lvl + '"/><path class="glass" d="M16 2h8v18c0 4 10 8 10 18v54a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V38c0-10 10-14 10-18z"/></svg>' +
        '<p class="bn" data-n="' + n + '">' + n + '</p><p class="bl">' + esc(big ? S.skus[k].name : SHORT[k]) + '</p>' + (big ? '<p class="small dim" style="margin:2px 0 0">' + esc(S.skus[k].note) + '</p>' + (n < 0 ? '<span class="tag">Revisa el conteo</span>' : low ? '<span class="tag">Quedan pocas</span>' : '') : '') + '</div>';
    }).join('') + '</div>';
  }
  function fillBottles(el) { requestAnimationFrame(function () { requestAnimationFrame(function () { $$('.liq', el).forEach(function (r) { r.style.transform = 'translateY(' + ((1 - Number(r.dataset.lvl)) * 100) + '%)'; }); }); }); }

  /* ================= Pedidos ================= */
  function inTab(o, t) { var d = TABS.filter(function (x) { return x[0] === t; })[0]; return !d[2] || d[2].indexOf(o.status) > -1; }
  function itemsText(items) { return (items || []).map(function (i) { return (i.quantity || 1) + ' ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, ''); }).join(', '); }
  function rPedidos() {
    var el = $('#v-pedidos');
    if (!el.dataset.built) {
      el.dataset.built = '1';
      el.innerHTML = '<div class="head"><div><h1>Pedidos</h1><p id="p-hint"></p></div><button type="button" class="btn sec" id="reload">Actualizar</button></div>' +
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
    $('#list').innerHTML = rows.length ? rows.map(function (o) {
      return '<button type="button" class="row" data-ref="' + esc(o.reference) + '"><span class="dot s-' + esc(o.status) + '"></span><span class="r-who"><b>' + esc(o.customer_name || 'Sin nombre') + '</b><small>' + esc(itemsText(o.items)) + '</small></span>' +
        '<span class="r-ref mono">' + esc(o.reference) + '</span><span class="r-when">' + esc(when(o.paid_at || o.created_at)) + '</span><span class="r-tot">' + esc(money(o.total)) + '</span><span class="chip s-' + esc(o.status) + '">' + esc(LABEL[o.status] || o.status) + '</span></button>';
    }).join('') : '<p class="empty">' + (S.q ? 'Nada coincide con tu búsqueda.' : S.tab === 'atender' ? 'No hay pedidos por atender. Cuando alguien compre, aparece aquí.' : 'No hay pedidos aquí.') + '</p>';
  }
  $('#v-pedidos').addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]'); if (t) { S.tab = t.dataset.tab; rList(); return; }
    var r = e.target.closest('[data-ref]'); if (r) openOrder(r.dataset.ref);
  });

  /* ---------- ficha lateral (pedido, venta o inventario) ---------- */
  function openSheet(kind, title, html) {
    S.sheet = kind; $('#sh-title').textContent = title; $('#sh-body').innerHTML = html; $('#sh-body').scrollTop = 0;
    $('#sheet').classList.add('on'); $('#sheet').setAttribute('aria-hidden', 'false'); $('#scrim').classList.add('on'); document.body.classList.add('sheet-on');
    setTimeout(function () { var f = $('#sh-body [autofocus]'); if (f) f.focus(); }, 350);
  }
  function closeSheet() {
    $('#sheet').classList.remove('on'); $('#sheet').setAttribute('aria-hidden', 'true'); $('#scrim').classList.remove('on'); document.body.classList.remove('sheet-on');
    if (S.sheet === 'order') { S.cur = null; try { history.replaceState(null, '', '/panel?v=' + S.view); } catch (e) {} }
    S.sheet = null;
  }
  $('#sh-x').addEventListener('click', closeSheet); $('#scrim').addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (!$('#pal').hidden) return closePal(); if (S.sheet) closeSheet(); } });

  function openOrder(ref) {
    openSheet('order', ref, skel(5));
    try { history.replaceState(null, '', '/panel?p=' + encodeURIComponent(ref)); } catch (e) {}
    api('get', { ref: ref }).then(function (j) { if (!j.ok) { $('#sh-body').innerHTML = '<p class="empty">' + esc(j.error) + '</p>'; return; } S.cur = j.order; S.tpl = suggest(j.order); oSheet(); }).catch(function () {});
  }
  function updOrder(o) {
    S.cur = o; var i = S.orders.findIndex(function (x) { return x.reference === o.reference; });
    if (i > -1) S.orders[i] = Object.assign({}, S.orders[i], o); counts(); if (S.view === 'pedidos') rList(); oSheet();
  }
  var trackLink = function (o) { return o.track_token ? SITE + '/pedido?t=' + o.track_token : ''; };
  var addr = function (a) { return a ? [a.nombre, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state].filter(Boolean).join('\n') : ''; };
  var waPhone = function (p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 10) d = '52' + d; return d.length >= 11 ? d : ''; };
  var firstName = function (n) { var f = String(n || '').trim().split(/\s+/)[0] || ''; return f ? f.charAt(0).toUpperCase() + f.slice(1).toLowerCase() : ''; };
  var itemsNice = function (items) { var a = (items || []).map(function (i) { return (i.quantity || 1) + ' ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, ''); }); return a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : (a[0] || 'tu mezcal'); };

  /* mensajes de WhatsApp: naturales, cortos y editables */
  var TPL = {
    confirmar: { t: 'Confirmar pedido', f: function (o) {
      var cer = (o.items || []).some(function (i) { return i.id === 'ceramica' || i.custom; });
      return 'Hola ' + firstName(o.customer_name) + ', soy ' + firma() + ' de Los Muertos Mezcal.\n\nYa nos llegó tu pedido ' + o.reference + ': ' + itemsNice(o.items) + '. ' +
        (cer ? 'Como pediste cerámica, antes de pintarla te mando por aquí una prueba para que la apruebes.' : 'Ya lo estamos preparando y en cuanto salga te mando por aquí tu número de guía.') +
        (trackLink(o) ? '\n\nAquí puedes ver cómo va: ' + trackLink(o) : '') + '\n\nCualquier cosa, aquí ando.';
    } },
    camino: { t: 'Ya va en camino', f: function (o) {
      return 'Hola ' + firstName(o.customer_name) + ', tu mezcal ya va en camino.\n\n' + (o.tracking_number ? 'Salió por ' + (o.carrier || 'paquetería') + ' con la guía ' + o.tracking_number + '.' : 'Ya salió por paquetería.') +
        (trackLink(o) ? '\nAquí ves la foto del paquete y cómo rastrearlo: ' + trackLink(o) : '') + '\n\nSi algo llega golpeado, mándame foto en cuanto lo recibas y lo resolvemos.';
    } },
    llego: { t: '¿Ya llegó?', f: function (o) {
      return 'Hola ' + firstName(o.customer_name) + ', ¿ya te llegó tu mezcal? Ojalá el primer trago haya sido para alguien que valga la pena.\n\nSi te late, cuéntanos qué te pareció, nos ayuda muchísimo: ' + SITE + '/#resenas' +
        (o.next_coupon ? '\n\nY no se te olvide: con el código ' + o.next_coupon + ' tienes 10% en tu siguiente compra.' : '');
    } },
    libre: { t: 'Mensaje libre', f: function (o) { return 'Hola ' + firstName(o.customer_name) + ', '; } }
  };
  function suggest(o) { return o.status === 'nuevo' ? 'confirmar' : o.status === 'enviado' ? 'camino' : o.status === 'entregado' ? 'llego' : 'libre'; }

  var STEPS = [['nuevo', 'Nuevo'], ['preparando', 'Preparando'], ['enviado', 'Enviado'], ['entregado', 'Entregado']];
  function oSheet() {
    var o = S.cur; if (!o || S.sheet !== 'order') return;
    var paid = o.status !== 'pendiente_pago', closed = ['cancelado', 'pago_rechazado', 'expirado'].indexOf(o.status) > -1, idx = STEPS.findIndex(function (s) { return s[0] === o.status; });
    var carriers = (S.meta && S.meta.carriers) || [], ph = waPhone(o.customer_phone);
    var items = (o.items || []).map(function (i) {
      var c = i.custom ? [i.custom.mezcal, i.custom.color, i.custom.l1, i.custom.l2, i.custom.l3, i.custom.nota].filter(Boolean).join(', ') : '';
      return '<li><span>' + esc((i.quantity || 1) + ' × ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, '')) + (c ? '<small>Cerámica: ' + esc(c) + '</small>' : '') + '</span><b>' + esc(money((i.unit_price || 0) * (i.quantity || 1))) + '</b></li>';
    }).join('');
    var photos = (o.photos || []).map(function (p) { var src = '/api/foto?t=' + encodeURIComponent(o.track_token) + '&i=' + p.i; return '<figure><a href="' + src + '" target="_blank" rel="noopener"><img src="' + src + '" alt="Foto ' + (p.kind === 'guia' ? 'de la guía' : 'del paquete') + '" loading="lazy"></a><figcaption>' + (p.kind === 'guia' ? 'Guía' : 'Paquete') + ' <button type="button" class="lnk" data-delph="' + p.i + '">Quitar</button></figcaption></figure>'; }).join('');
    var hist = (o.history || []).slice().reverse().map(function (h) { var t = h.status ? 'Pasó a ' + (LABEL[h.status] || h.status) : h.guia ? 'Guía ' + h.guia : h.wa ? 'WhatsApp: ' + ((TPL[h.wa] || {}).t || h.wa) : ''; return t ? '<li><span>' + esc(t) + '</span><small>' + esc(when(h.at, true)) + '</small></li>' : ''; }).join('');
    $('#sh-body').innerHTML =
      '<header class="sh-h"><span class="chip s-' + esc(o.status) + '">' + esc(LABEL[o.status] || o.status) + '</span><h2>' + esc(o.customer_name || 'Sin nombre') + '</h2>' +
      '<p class="dim"><b class="ink">' + esc(money(o.total)) + '</b>, ' + esc(paid ? 'pagado ' + when(o.paid_at, true) : 'creado ' + when(o.created_at, true) + ' y todavía sin pagar') + '</p>' + (o.notes ? '<p class="alert">' + esc(o.notes) + '</p>' : '') + '</header>' +
      (paid && !closed ? '<section><h3>Estado</h3><div class="steps">' + STEPS.map(function (s, k) { return '<button type="button" data-st="' + s[0] + '" class="' + (k < idx ? 'done' : k === idx ? 'cur' : '') + '"' + (k === idx ? ' aria-current="step"' : '') + '>' + s[1] + '</button>'; }).join('') + '</div>' +
        (o.status === 'preparando' && !o.tracking_number ? '<p class="small dim">Cuando salga, captura la guía abajo y márcalo como Enviado.</p>' : '') + '</section>'
        : (!paid ? '<section><p class="small dim" style="margin:0">Stripe todavía no confirma el pago. Si el cliente dice que ya pagó, revisa en Stripe antes de enviar.</p></section>' : '')) +
      '<section><h3>Cliente</h3><dl class="kv">' + (o.customer_phone ? '<dt>WhatsApp</dt><dd><a href="tel:' + esc(o.customer_phone) + '">' + esc(o.customer_phone) + '</a></dd>' : '') +
        (o.customer_email ? '<dt>Correo</dt><dd><a href="mailto:' + esc(o.customer_email) + '">' + esc(o.customer_email) + '</a></dd>' : '') +
        (o.shipping_address ? '<dt>Entregar en</dt><dd><pre>' + esc(addr(o.shipping_address)) + '</pre><button type="button" class="lnk" data-copy="' + esc(addr(o.shipping_address)) + '">Copiar dirección</button></dd>' : '') + '</dl></section>' +
      '<section><h3>Productos</h3><ul class="its">' + items + '</ul><ul class="its sum">' + (o.shipping_cost != null ? '<li><span>Envío cobrado</span><b>' + esc(Number(o.shipping_cost) ? money(o.shipping_cost) : 'Gratis') + '</b></li>' : '') +
        (o.discount_code ? '<li><span>Usó el código ' + esc(o.discount_code) + '</span><b></b></li>' : '') + '<li class="tot"><span>Total cobrado</span><b>' + esc(money(o.total)) + '</b></li></ul>' +
        (o.next_coupon && paid ? '<p class="small dim">Su código para la próxima compra: <b class="mono ink">' + esc(o.next_coupon) + '</b></p>' : '') +
        (o.stripe_payment_intent ? '<p class="small"><a href="https://dashboard.stripe.com/payments/' + esc(o.stripe_payment_intent) + '" target="_blank" rel="noopener">Ver el pago en Stripe</a></p>' : '') + '</section>' +
      (paid ? '<section><h3>Envío</h3><form class="fgrid" data-ship><label class="f">Paquetería<select name="carrier"><option value="">Elige…</option>' + carriers.map(function (c) { return '<option' + (c === o.carrier ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
        '<label class="f">Número de guía<input name="tracking_number" value="' + esc(o.tracking_number) + '" autocomplete="off"></label>' +
        '<label class="f w">Liga de rastreo <small>(opcional)</small><input name="tracking_url" value="' + esc(o.tracking_url) + '" placeholder="https://" inputmode="url"></label>' +
        '<div class="w"><button class="btn" type="submit">Guardar guía</button></div></form>' + (o.tracking_link ? '<p class="small"><a href="' + esc(o.tracking_link) + '" target="_blank" rel="noopener">Rastrear en ' + esc(o.carrier) + '</a></p>' : '') +
        '<div class="phs">' + photos + '</div><div class="acts"><label class="btn sec sm">Foto de la guía<input type="file" accept="image/*" capture="environment" data-up="guia" hidden></label><label class="btn sec sm">Foto del paquete<input type="file" accept="image/*" capture="environment" data-up="paquete" hidden></label></div>' +
        '<p class="small dim">El cliente ve estas fotos en su liga de seguimiento.</p></section>' : '') +
      (paid ? '<section><h3>Mensaje por WhatsApp</h3>' + (ph ? '' : '<p class="alert">Este pedido no tiene un teléfono válido. Copia el mensaje y mándalo a mano.</p>') +
        '<div class="tpls">' + Object.keys(TPL).map(function (k) { return '<button type="button" data-tpl="' + k + '" aria-pressed="' + (S.tpl === k) + '">' + TPL[k].t + '</button>'; }).join('') + '</div>' +
        '<label class="sr" for="wa-t">Mensaje</label><textarea id="wa-t" rows="8">' + esc(TPL[S.tpl].f(o)) + '</textarea>' +
        '<div class="acts" style="margin-top:10px">' + (ph ? '<a class="btn wa" data-wa target="_blank" rel="noopener" href="#">Abrir WhatsApp</a>' : '') + '<button type="button" class="btn sec" data-copy-wa>Copiar mensaje</button>' + (trackLink(o) ? '<button type="button" class="btn sec" data-copy="' + esc(trackLink(o)) + '">Copiar liga de seguimiento</button>' : '') + '</div>' +
        '<label class="firma">Firmas como <input data-firma maxlength="24" value="' + esc(firma()) + '"></label></section>' : '') +
      '<section><h3>Nota interna</h3><textarea data-note rows="3" placeholder="Solo la ves tú. Ej. se le prometió entrega antes del viernes.">' + esc(o.internal_note) + '</textarea></section>' +
      (hist ? '<section><h3>Historial</h3><ul class="hist">' + hist + '</ul></section>' : '') +
      (paid && !closed ? '<section style="text-align:center"><button type="button" class="lnk red" data-cancel>Cancelar este pedido</button></section>' : '');
    setWa();
  }
  function setWa() { var a = $('[data-wa]', $('#sh-body')), t = $('#wa-t'); if (a && t && S.cur) a.href = 'https://wa.me/' + waPhone(S.cur.customer_phone) + '?text=' + encodeURIComponent(t.value); }

  $('#sh-body').addEventListener('click', function (e) {
    var b, o = S.cur;
    if ((b = e.target.closest('[data-copy]'))) return copy(b.dataset.copy);
    if (S.sheet !== 'order' || !o) return;
    if ((b = e.target.closest('[data-st]'))) {
      var st = b.dataset.st; if (st === o.status || S.busy) return;
      if (st === 'enviado' && !o.tracking_number && !S.noGuia) { toast('Captura la guía primero, o vuelve a tocar Enviado para marcarlo sin guía.'); S.noGuia = true; return; }
      S.noGuia = false; S.busy = true; b.classList.add('cur');
      api('status', { ref: o.reference, status: st }).then(function (j) { S.busy = false; if (!j.ok) { oSheet(); return toast(j.error, true); } S.tpl = suggest(j.order); updOrder(j.order); toast('Pedido en ' + LABEL[st] + '.' + (st !== 'preparando' ? ' Ya puedes mandarle el mensaje.' : '')); }).catch(function () { S.busy = false; });
    } else if ((b = e.target.closest('[data-tpl]'))) {
      S.tpl = b.dataset.tpl; $('#wa-t').value = TPL[S.tpl].f(o); setWa(); $$('[data-tpl]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    } else if (e.target.closest('[data-wa]')) { api('wa', { ref: o.reference, kind: S.tpl }).then(function () { o.history = (o.history || []).concat([{ at: new Date().toISOString(), wa: S.tpl }]); }).catch(function () {}); }
    else if (e.target.closest('[data-copy-wa]')) copy($('#wa-t').value);
    else if ((b = e.target.closest('[data-delph]'))) {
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
    if (S.sheet === 'sale' && inp.name === 'sku' && S.skus[inp.value]) { inp.form.precio.value = S.skus[inp.value].price; saleTotal(); return; }
    if (S.sheet !== 'order' || !o) return;
    if (inp.matches('[data-firma]')) { try { localStorage.setItem('lm_firma', inp.value.trim() || 'Cava'); } catch (x) {} $('#wa-t').value = TPL[S.tpl].f(o); setWa(); toast('Tus mensajes van firmados como ' + firma() + '.'); }
    else if (inp.matches('[data-note]')) api('nota', { ref: o.reference, note: inp.value }).then(function (j) { if (j.ok) { S.cur.internal_note = j.order.internal_note; toast('Nota guardada.'); } else toast(j.error, true); }).catch(function () {});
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
      api('venta', d).then(function (j) { btn.disabled = false; if (!j.ok) return toast(j.error, true); closeSheet(); toast('Venta registrada: ' + money(j.venta.total) + '.'); S.ventas = null; loadVentas(); refreshSum(); }).catch(function () { btn.disabled = false; });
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
  function refreshSum() { api('resumen').then(function (j) { if (j.ok) { S.sum = j; if (S.view === 'inicio') rInicio(); } }).catch(function () {}); }

  /* ================= Ventas manuales ================= */
  var opts = function (sel) { return Object.keys(S.skus).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(S.skus[k].name) + '</option>'; }).join(''); };
  function loadVentas() { if (!S.ventas) rVentas(); api('ventas').then(function (j) { if (!j.ok) { $('#v-ventas').innerHTML = '<p class="empty">' + esc(j.error) + '</p>'; return; } S.skus = j.skus; S.ventas = j.ventas; if (S.view === 'ventas') rVentas(); }).catch(function () {}); }
  function rVentas() {
    var el = $('#v-ventas'), m = today().slice(0, 7), list = S.ventas;
    var head = '<div class="head"><div><h1>Ventas manuales</h1><p>Conocidos, eventos y Espadín sin marbete. Nunca salen en la página.</p></div><button type="button" class="btn red" data-newsale>Registrar venta</button></div>';
    if (!list) { el.innerHTML = head + '<div class="list">' + skel(3) + '</div>'; return; }
    var mes = list.filter(function (v) { return !v.anulada && String(v.fecha).slice(0, 7) === m; }), tot = mes.reduce(function (a, v) { return a + Number(v.total); }, 0);
    el.innerHTML = head + (mes.length ? '<p class="dim" style="margin:-8px 0 16px">Este mes: <b class="ink">' + money(tot) + '</b> en ' + mes.length + (mes.length === 1 ? ' venta.' : ' ventas.') + '</p>' : '') +
      '<div class="list tbl">' + (list.length ? '<div class="th"><span>Fecha</span><span>Producto</span><span>Cliente</span><span>Pago</span><span class="r">Total</span><span></span></div>' + list.map(function (v) {
        return '<div class="tr' + (v.anulada ? ' off' : '') + '"><span>' + esc(when(v.fecha)) + '</span><span>' + esc(v.qty + ' × ' + (S.skus[v.sku] ? S.skus[v.sku].name : v.sku)) + '<small>' + esc(money(v.precio)) + ' cada una</small></span>' +
          '<span>' + esc(v.cliente || '') + (v.telefono ? '<small>' + esc(v.telefono) + '</small>' : '') + (v.nota ? '<small>' + esc(v.nota) + '</small>' : '') + '</span><span>' + esc(PAGO[v.pago] || v.pago) + '</span>' +
          '<span class="r"><b>' + esc(money(v.total)) + '</b></span><span class="r">' + (v.anulada ? '<small>Anulada</small>' : '<button type="button" class="lnk" data-anular="' + v.id + '">Anular</button>') + '</span></div>';
      }).join('') : '<p class="empty">Todavía no hay ventas manuales. Registra la primera con el botón de arriba.</p>') + '</div>';
  }
  function openSale() {
    openSheet('sale', 'Nueva venta manual', '<header class="sh-h"><h2>Registrar venta</h2><p class="dim">Se descuenta sola del inventario.</p></header><section><form id="sale-f" class="fgrid">' +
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
    var b = e.target.closest('[data-anular]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; }
    api('anular_venta', { id: Number(b.dataset.anular) }).then(function (j) { if (!j.ok) return toast(j.error, true); toast('Venta anulada. Las botellas regresaron al inventario.'); loadVentas(); refreshSum(); }).catch(function () {});
  });

  /* ================= Inventario ================= */
  function loadInv() { api('inv').then(function (j) { if (!j.ok) { $('#v-inv').innerHTML = '<p class="empty">' + esc(j.error) + '</p>'; return; } S.skus = j.skus; S.inv = j; if (S.view === 'inv') rInv(); }).catch(function () {}); }
  function rInv() {
    var el = $('#v-inv'), j = S.inv;
    var head = '<div class="head"><div><h1>Inventario</h1><p>' + (j && !j.movs.length ? 'Empieza capturando cuántas botellas tienes hoy de cada producto.' : 'Botellas en bodega. Las ventas se descuentan solas.') + '</p></div><button type="button" class="btn" data-mov>Mover inventario</button></div>';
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
      (!S.loaded ? skel(3) : list.length ? '<div class="revs">' + list.map(function (r) {
        return '<article class="rv"><p class="st" aria-label="' + r.stars + ' de 5 estrellas">' + '★★★★★'.slice(0, r.stars) + '<span>' + '★★★★★'.slice(r.stars) + '</span></p>' + (r.title ? '<h3>' + esc(r.title) + '</h3>' : '') + '<p>' + esc(r.body) + '</p>' +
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
      S.res = S.res.map(function (r) { return r.id === j.resena.id ? j.resena : r; }); counts(); rRes();
      toast(j.resena.status === 'publicada' ? 'Publicada. Ya aparece en la página.' : j.resena.status === 'rechazada' ? 'Listo, no se muestra en la página.' : 'Regresó a por revisar.');
    }).catch(function () { b.disabled = false; });
  });

  /* ================= Descargas CSV ================= */
  function csv(kind) {
    var j = S.sum; if (!j) return;
    var q = function (v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, rows;
    var paid = j.orders.filter(function (o) { return PAID.indexOf(o.status) > -1; });
    if (kind === 'pedidos') rows = [['Pedido', 'Pagado', 'Estado', 'Cliente', 'Correo', 'WhatsApp', 'Productos', 'Envío', 'Total', 'Código usado']].concat(paid.map(function (o) { return [o.reference, (o.paid_at || '').slice(0, 10), LABEL[o.status] || o.status, o.customer_name, o.customer_email, o.customer_phone, itemsText(o.items), o.shipping_cost, o.total, o.discount_code]; }));
    else if (kind === 'ventas') rows = [['Fecha', 'Producto', 'Botellas', 'Precio', 'Total', 'Pago', 'Cliente']].concat(j.ventas.map(function (v) { return [v.fecha, S.skus[v.sku] ? S.skus[v.sku].name : v.sku, v.qty, v.precio, v.total, PAGO[v.pago] || v.pago, v.cliente]; }));
    else {
      var by = {}; paid.forEach(function (o) { var k = (o.customer_email || o.customer_phone || o.customer_name || '').toLowerCase(); if (!k) return; var c = by[k] || (by[k] = { n: o.customer_name, e: o.customer_email, p: o.customer_phone, k: 0, t: 0, u: o.paid_at }); c.k++; c.t += Number(o.total || 0); if (o.paid_at > c.u) c.u = o.paid_at; });
      rows = [['Nombre', 'Correo', 'WhatsApp', 'Pedidos', 'Total comprado', 'Última compra']].concat(Object.keys(by).map(function (k) { var c = by[k]; return [c.n, c.e, c.p, c.k, c.t, (c.u || '').slice(0, 10)]; }));
    }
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
    var acts = [['Registrar venta manual', 'Acción', function () { show('ventas'); setTimeout(openSale, 200); }], ['Mover inventario', 'Acción', function () { show('inv'); setTimeout(openMov, 200); }],
      ['Ir a Inicio', 'Sección', function () { show('inicio'); }], ['Ir a Pedidos', 'Sección', function () { show('pedidos'); }], ['Ir a Ventas manuales', 'Sección', function () { show('ventas'); }], ['Ir a Inventario', 'Sección', function () { show('inv'); }], ['Ir a Reseñas', 'Sección', function () { show('res'); }],
      ['Descargar clientes', 'Descarga', function () { csv('clientes'); }], ['Cambiar a modo ' + (document.documentElement.dataset.theme === 'vida' ? 'Muerte' : 'Vida'), 'Vista', function () { $('#theme [data-t=' + (document.documentElement.dataset.theme === 'vida' ? 'muerte' : 'vida') + ']').click(); }]];
    var ords = S.orders.map(function (o) { return [(o.customer_name || 'Sin nombre') + ', ' + money(o.total), o.reference + ', ' + (LABEL[o.status] || o.status), function () { show('pedidos'); openOrder(o.reference); }, fold([o.reference, o.customer_name, o.customer_phone, o.customer_email, o.tracking_number].join(' '))]; });
    PI = (q ? ords.filter(function (x) { return x[3].indexOf(q) > -1; }).concat(acts.filter(function (x) { return fold(x[0]).indexOf(q) > -1; })) : acts.concat(ords.slice(0, 5))).slice(0, 12); PS = 0;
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
  document.addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !$('#app').hidden) { e.preventDefault(); $('#pal').hidden ? openPal() : closePal(); } });

  boot();
})();
