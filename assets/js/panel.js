/* Panel de pedidos · Los Muertos Mezcal
   Lista de pedidos, ficha de cada uno, guía con foto y mensajes de WhatsApp listos para mandar. */
(function () {
  'use strict';
  var SITE = 'https://losmuertosmezcal.mx';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return n == null ? '' : '$' + Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 }); };
  var when = function (d, long) { if (!d) return ''; var x = new Date(d); return x.toLocaleDateString('es-MX', long ? { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' }); };
  var S = { orders: [], tab: 'atender', q: '', cur: null, meta: null, busy: false };
  var TABS = [
    ['atender', 'Por atender', ['nuevo', 'preparando']],
    ['enviado', 'En camino', ['enviado']],
    ['entregado', 'Entregados', ['entregado']],
    ['sinpagar', 'Sin pagar', ['pendiente_pago']],
    ['cerrados', 'Cancelados', ['cancelado', 'pago_rechazado', 'expirado']],
    ['todos', 'Todos', null]
  ];
  var LABEL = { pendiente_pago: 'Sin pagar', nuevo: 'Nuevo', preparando: 'Preparando', enviado: 'Enviado', entregado: 'Entregado', cancelado: 'Cancelado', pago_rechazado: 'Pago rechazado', expirado: 'Pago vencido' };
  var firma = function () { try { return localStorage.getItem('lm_firma') || 'Cava'; } catch (e) { return 'Cava'; } };

  function api(action, data) {
    return fetch('/api/panel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(Object.assign({ action: action }, data || {})) })
      .then(function (r) { return r.json().catch(function () { return { error: 'Respuesta inesperada del servidor.' }; }).then(function (j) { j.__s = r.status; return j; }); })
      .then(function (j) { if (j.__s === 401 && j.login) { showLogin('Tu sesión terminó. Vuelve a entrar.'); throw j; } return j; });
  }
  function toast(t, bad) { var el = $('#toast'); el.textContent = t; el.className = 'toast on' + (bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(function () { el.className = 'toast'; }, 2600); }

  /* ---------- entrar ---------- */
  function showLogin(msg) {
    $('#app').hidden = true; $('#login').hidden = false; $('#lg-msg').textContent = msg || '';
    setTimeout(function () { $('#lg-p').focus(); }, 50);
  }
  $('#lg-f').addEventListener('submit', function (e) {
    e.preventDefault(); var b = $('#lg-f button'); b.disabled = true; $('#lg-msg').textContent = '';
    api('login', { password: $('#lg-p').value }).then(function (j) {
      b.disabled = false;
      if (!j.ok) { $('#lg-msg').textContent = j.error || 'No se pudo entrar.'; return; }
      $('#lg-p').value = ''; boot();
    }).catch(function () { b.disabled = false; });
  });
  $('#out').addEventListener('click', function () { api('logout').then(function () { showLogin('Cerraste sesión.'); }); });

  /* ---------- lista ---------- */
  function boot() {
    api('me').then(function (j) {
      if (!j.ok) return;
      S.meta = j; if (j.skus) SK = j.skus; $('#login').hidden = true; $('#app').hidden = false; load(); bootV();
    }).catch(function () {});
  }
  function load() {
    $('#list').innerHTML = '<p class="empty">Cargando pedidos…</p>';
    return api('list').then(function (j) {
      if (!j.ok) { $('#list').innerHTML = '<p class="empty">' + esc(j.error || 'No se pudieron cargar los pedidos.') + '</p>'; return; }
      S.orders = j.orders || []; render();
      var m = /[?&]p=(LM-[A-Z0-9]+)/.exec(location.search); if (m && !S.cur) open(m[1]);
      if (V.view === 'tab' && V.tab) renderTab();
    }).catch(function () {});
  }
  function inTab(o, t) { var def = TABS.filter(function (x) { return x[0] === t; })[0]; return !def[2] || def[2].indexOf(o.status) > -1; }
  function itemsText(items) {
    return (items || []).map(function (i) { return (i.quantity || 1) + ' ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, ''); }).join(', ');
  }
  function render() {
    $('#tabs').innerHTML = TABS.map(function (t) {
      var n = S.orders.filter(function (o) { return inTab(o, t[0]); }).length;
      return '<button type="button" role="tab" aria-selected="' + (S.tab === t[0]) + '" data-tab="' + t[0] + '">' + esc(t[1]) + ' <span>' + n + '</span></button>';
    }).join('');
    var q = S.q.toLowerCase();
    var rows = S.orders.filter(function (o) { return inTab(o, S.tab); }).filter(function (o) {
      return !q || [o.reference, o.customer_name, o.customer_phone, o.tracking_number].join(' ').toLowerCase().indexOf(q) > -1;
    });
    var nuevos = S.orders.filter(function (o) { return o.status === 'nuevo'; }).length;
    $('#hint').textContent = nuevos ? (nuevos === 1 ? 'Tienes un pedido nuevo por confirmar.' : 'Tienes ' + nuevos + ' pedidos nuevos por confirmar.') : 'Todo al día.';
    if (!rows.length) { $('#list').innerHTML = '<p class="empty">' + (S.q ? 'Nada coincide con tu búsqueda.' : 'No hay pedidos aquí.') + '</p>'; return; }
    $('#list').innerHTML = rows.map(function (o) {
      return '<button type="button" class="row" data-ref="' + esc(o.reference) + '"><span class="r-ref mono">' + esc(o.reference) + '</span>' +
        '<span class="r-who"><b>' + esc(o.customer_name || 'Sin nombre') + '</b><small>' + esc(itemsText(o.items)) + '</small></span>' +
        '<span class="r-when">' + esc(when(o.paid_at || o.created_at)) + '</span><span class="r-tot">' + esc(money(o.total)) + '</span>' +
        '<span class="chip s-' + esc(o.status) + '">' + esc(LABEL[o.status] || o.status) + '</span>' + (o.notes ? '<span class="warn" title="' + esc(o.notes) + '">!</span>' : '') + '</button>';
    }).join('');
  }
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; S.tab = b.dataset.tab; render(); });
  $('#q').addEventListener('input', function () { S.q = this.value.trim(); render(); });
  $('#list').addEventListener('click', function (e) { var b = e.target.closest('[data-ref]'); if (b) open(b.dataset.ref); });
  $('#reload').addEventListener('click', load);

  /* ---------- ficha del pedido ---------- */
  function open(ref) {
    $('#sheet').hidden = false; document.body.classList.add('sheet-on'); $('#sh-body').innerHTML = '<p class="empty">Abriendo ' + esc(ref) + '…</p>';
    try { history.replaceState(null, '', '/panel?p=' + encodeURIComponent(ref)); } catch (e) {}
    api('get', { ref: ref }).then(function (j) {
      if (!j.ok) { $('#sh-body').innerHTML = '<p class="empty">' + esc(j.error) + '</p>'; return; }
      S.cur = j.order; S.tpl = suggest(j.order); sheet();
    }).catch(function () {});
  }
  function close() {
    $('#sheet').hidden = true; document.body.classList.remove('sheet-on'); S.cur = null;
    try { history.replaceState(null, '', '/panel'); } catch (e) {}
  }
  $('#sh-x').addEventListener('click', close);
  $('#scrim').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.cur) close(); });

  function update(o) {
    S.cur = o; var i = S.orders.findIndex(function (x) { return x.reference === o.reference; });
    if (i > -1) S.orders[i] = Object.assign({}, S.orders[i], o); render(); sheet();
  }
  function trackLink(o) { return o.track_token ? SITE + '/pedido?t=' + o.track_token : ''; }
  function addr(a) {
    if (!a) return '';
    return [a.nombre, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state].filter(Boolean).join('\n');
  }
  function waPhone(p) { var d = String(p || '').replace(/\D/g, ''); if (d.length === 10) d = '52' + d; return d.length >= 11 ? d : ''; }
  function firstName(n) { var f = String(n || '').trim().split(/\s+/)[0] || ''; return f ? f.charAt(0).toUpperCase() + f.slice(1).toLowerCase() : ''; }
  function itemsNice(items) {
    var a = (items || []).map(function (i) { var t = String(i.title || '').replace(/^Los Muertos Mezcal · /, ''); return (i.quantity || 1) + ' ' + t; });
    return a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : (a[0] || 'tu mezcal');
  }

  /* Mensajes de WhatsApp: naturales, cortos y editables antes de mandarlos */
  var TPL = {
    confirmar: { t: 'Confirmar pedido', f: function (o) {
      var cer = (o.items || []).some(function (i) { return i.id === 'ceramica' || i.custom; });
      return 'Hola ' + firstName(o.customer_name) + ', soy ' + firma() + ' de Los Muertos Mezcal.\n\nYa nos llegó tu pedido ' + o.reference + ': ' + itemsNice(o.items) + '. ' +
        (cer ? 'Como pediste cerámica, antes de pintarla te mando por aquí una prueba para que la apruebes.' : 'Ya lo estamos preparando y en cuanto salga te mando por aquí tu número de guía.') +
        (trackLink(o) ? '\n\nAquí puedes ver cómo va: ' + trackLink(o) : '') + '\n\nCualquier cosa, aquí ando.';
    } },
    camino: { t: 'Ya va en camino', f: function (o) {
      return 'Hola ' + firstName(o.customer_name) + ', tu mezcal ya va en camino.\n\n' +
        (o.tracking_number ? 'Salió por ' + (o.carrier || 'paquetería') + ' con la guía ' + o.tracking_number + '.' : 'Ya salió por paquetería.') +
        (trackLink(o) ? '\nAquí ves la foto del paquete y cómo rastrearlo: ' + trackLink(o) : '') +
        '\n\nSi algo llega golpeado, mándame foto en cuanto lo recibas y lo resolvemos.';
    } },
    llego: { t: '¿Ya llegó?', f: function (o) {
      return 'Hola ' + firstName(o.customer_name) + ', ¿ya te llegó tu mezcal? Ojalá el primer trago haya sido para alguien que valga la pena.\n\n' +
        'Si te late, cuéntanos qué te pareció, nos ayuda muchísimo: ' + SITE + '/#resenas' +
        (o.next_coupon ? '\n\nY no se te olvide: con el código ' + o.next_coupon + ' tienes 10% en tu siguiente compra.' : '');
    } },
    libre: { t: 'Mensaje libre', f: function (o) { return 'Hola ' + firstName(o.customer_name) + ', '; } }
  };
  function suggest(o) { return o.status === 'nuevo' ? 'confirmar' : o.status === 'enviado' ? 'camino' : o.status === 'entregado' ? 'llego' : 'libre'; }

  var STEPS = [['nuevo', 'Nuevo'], ['preparando', 'Preparando'], ['enviado', 'Enviado'], ['entregado', 'Entregado']];
  function sheet() {
    var o = S.cur; if (!o) return;
    var paid = o.status !== 'pendiente_pago', closed = ['cancelado', 'pago_rechazado', 'expirado'].indexOf(o.status) > -1;
    var idx = STEPS.findIndex(function (s) { return s[0] === o.status; });
    var carriers = (S.meta && S.meta.carriers) || [];
    var items = (o.items || []).map(function (i) {
      var c = i.custom ? [i.custom.mezcal, i.custom.color, i.custom.l1, i.custom.l2, i.custom.l3, i.custom.nota].filter(Boolean).join(' · ') : '';
      return '<li><span>' + esc((i.quantity || 1) + ' × ' + String(i.title || '').replace(/^Los Muertos Mezcal · /, '')) + (c ? '<small>Cerámica: ' + esc(c) + '</small>' : '') + '</span><b>' + esc(money((i.unit_price || 0) * (i.quantity || 1))) + '</b></li>';
    }).join('');
    var photos = (o.photos || []).map(function (p) {
      var src = '/api/foto?t=' + encodeURIComponent(o.track_token) + '&i=' + p.i;
      return '<figure><a href="' + src + '" target="_blank" rel="noopener"><img src="' + src + '" alt="Foto ' + esc(p.kind === 'guia' ? 'de la guía' : 'del paquete') + '" loading="lazy"></a><figcaption>' + (p.kind === 'guia' ? 'Guía' : 'Paquete') + ' <button type="button" class="lnk" data-delph="' + p.i + '">Quitar</button></figcaption></figure>';
    }).join('');
    var ph = waPhone(o.customer_phone);
    var hist = (o.history || []).slice().reverse().map(function (h) {
      var t = h.status ? 'Pasó a ' + (LABEL[h.status] || h.status) : h.guia ? 'Guía ' + h.guia : h.wa ? 'WhatsApp: ' + ((TPL[h.wa] || {}).t || h.wa) : '';
      return t ? '<li><span>' + esc(t) + '</span><small>' + esc(when(h.at, true)) + '</small></li>' : '';
    }).join('');

    $('#sh-body').innerHTML =
      '<header class="sh-h"><p class="mono dim">' + esc(o.reference) + '</p><h2>' + esc(o.customer_name || 'Sin nombre') + '</h2>' +
      '<p class="dim">' + esc(paid ? 'Pagado ' + when(o.paid_at, true) : 'Creado ' + when(o.created_at, true) + ' · todavía no se paga') + ' · <b class="ink">' + esc(money(o.total)) + '</b></p>' +
      (o.notes ? '<p class="alert">' + esc(o.notes) + '</p>' : '') + '</header>' +

      (paid && !closed ? '<section><h3>Estado</h3><div class="steps">' + STEPS.map(function (s, k) {
        return '<button type="button" data-st="' + s[0] + '" class="' + (k < idx ? 'done' : k === idx ? 'cur' : '') + '"' + (k === idx ? ' aria-current="step"' : '') + '>' + s[1] + '</button>';
      }).join('') + '</div>' + (o.status === 'preparando' && !o.tracking_number ? '<p class="small dim">Cuando salga, captura la guía abajo y marca "Enviado".</p>' : '') + '</section>'
        : '<section><p class="chip big s-' + esc(o.status) + '">' + esc(LABEL[o.status] || o.status) + '</p>' + (!paid ? '<p class="small dim">Stripe todavía no confirma el pago. Si el cliente dice que ya pagó, revisa en Stripe antes de enviar.</p>' : '') + '</section>') +

      '<section><h3>Cliente</h3><dl class="kv">' +
      (o.customer_phone ? '<dt>WhatsApp</dt><dd><a href="tel:' + esc(o.customer_phone) + '">' + esc(o.customer_phone) + '</a></dd>' : '') +
      (o.customer_email ? '<dt>Correo</dt><dd><a href="mailto:' + esc(o.customer_email) + '">' + esc(o.customer_email) + '</a></dd>' : '') +
      (o.shipping_address ? '<dt>Entregar en</dt><dd><pre>' + esc(addr(o.shipping_address)) + '</pre><button type="button" class="lnk" data-copy="' + esc(addr(o.shipping_address)) + '">Copiar dirección</button></dd>' : '') +
      '</dl></section>' +

      '<section><h3>Productos</h3><ul class="its">' + items + '</ul><ul class="its sum">' +
      (o.shipping_cost != null ? '<li><span>Envío cobrado</span><b>' + esc(Number(o.shipping_cost) ? money(o.shipping_cost) : 'Gratis') + '</b></li>' : '') +
      (o.discount_code ? '<li><span>Usó el código ' + esc(o.discount_code) + '</span><b></b></li>' : '') +
      '<li class="tot"><span>Total cobrado</span><b>' + esc(money(o.total)) + '</b></li></ul>' +
      (o.next_coupon && paid ? '<p class="small dim">Su código para la próxima compra: <b class="mono ink">' + esc(o.next_coupon) + '</b></p>' : '') +
      (o.stripe_payment_intent ? '<p class="small"><a href="https://dashboard.stripe.com/payments/' + esc(o.stripe_payment_intent) + '" target="_blank" rel="noopener">Ver el pago en Stripe</a></p>' : '') + '</section>' +

      (paid ? '<section><h3>Envío</h3><form class="ship" data-ship><label>Paquetería<select name="carrier"><option value="">Elige…</option>' +
        carriers.map(function (c) { return '<option' + (c === o.carrier ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
        '<label>Número de guía<input name="tracking_number" value="' + esc(o.tracking_number) + '" autocomplete="off" inputmode="text"></label>' +
        '<label class="w">Liga de rastreo <small>(opcional, si la paquetería te dio una)</small><input name="tracking_url" value="' + esc(o.tracking_url) + '" placeholder="https://" inputmode="url"></label>' +
        '<button class="btn" type="submit">Guardar guía</button></form>' +
        (o.tracking_link ? '<p class="small"><a href="' + esc(o.tracking_link) + '" target="_blank" rel="noopener">Rastrear en ' + esc(o.carrier) + '</a></p>' : '') +
        '<div class="phs">' + photos + '</div><div class="up"><label class="btn sec">Foto de la guía<input type="file" accept="image/*" capture="environment" data-up="guia" hidden></label>' +
        '<label class="btn sec">Foto del paquete<input type="file" accept="image/*" capture="environment" data-up="paquete" hidden></label></div>' +
        '<p class="small dim">El cliente ve estas fotos en su liga de seguimiento.</p></section>' : '') +

      (paid ? '<section><h3>Mensaje por WhatsApp</h3>' + (ph ? '' : '<p class="alert">Este pedido no tiene un teléfono válido. Copia el mensaje y mándalo a mano.</p>') +
        '<div class="tpls">' + Object.keys(TPL).map(function (k) { return '<button type="button" data-tpl="' + k + '" aria-pressed="' + (S.tpl === k) + '">' + esc(TPL[k].t) + '</button>'; }).join('') + '</div>' +
        '<label class="sr" for="wa-t">Mensaje</label><textarea id="wa-t" rows="8">' + esc(TPL[S.tpl].f(o)) + '</textarea>' +
        '<div class="wa-a">' + (ph ? '<a class="btn wa" data-wa target="_blank" rel="noopener" href="#">Abrir WhatsApp</a>' : '') + '<button type="button" class="btn sec" data-copy-wa>Copiar mensaje</button>' +
        (trackLink(o) ? '<button type="button" class="btn sec" data-copy="' + esc(trackLink(o)) + '">Copiar liga de seguimiento</button>' : '') + '</div>' +
        '<p class="small dim">Se abre tu WhatsApp con el mensaje escrito. Revísalo y dale enviar.</p>' +
        '<label class="firma">Firmas como <input data-firma maxlength="24" value="' + esc(firma()) + '"></label></section>' : '') +

      '<section><h3>Nota interna</h3><textarea data-note rows="3" placeholder="Solo la ves tú. Ej. se le prometió entrega antes del viernes.">' + esc(o.internal_note) + '</textarea></section>' +
      (hist ? '<section><h3>Historial</h3><ul class="hist">' + hist + '</ul></section>' : '') +
      (paid && !closed ? '<section class="danger"><button type="button" class="lnk red" data-cancel>Cancelar este pedido</button></section>' : '');

    setWa();
  }
  function setWa() {
    var a = $('[data-wa]', $('#sh-body')), t = $('#wa-t'); if (!a || !t || !S.cur) return;
    a.href = 'https://wa.me/' + waPhone(S.cur.customer_phone) + '?text=' + encodeURIComponent(t.value);
  }
  function copy(t) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Copiado.'); }).catch(function () { toast('No se pudo copiar.', true); }); }

  /* ---------- acciones dentro de la ficha ---------- */
  $('#sh-body').addEventListener('click', function (e) {
    var b, o = S.cur; if (!o) return;
    if ((b = e.target.closest('[data-st]'))) {
      var st = b.dataset.st; if (st === o.status || S.busy) return;
      if (st === 'enviado' && !o.tracking_number && !window.__noGuia) { toast('Captura la guía primero (o vuelve a tocar "Enviado" para marcarlo sin guía).'); window.__noGuia = true; return; }
      window.__noGuia = false; S.busy = true;
      api('status', { ref: o.reference, status: st }).then(function (j) { S.busy = false; if (!j.ok) return toast(j.error, true); S.tpl = suggest(j.order); update(j.order); toast('Pedido en "' + LABEL[st] + '".' + (st === 'enviado' || st === 'nuevo' || st === 'entregado' ? ' Ya puedes mandarle el mensaje.' : '')); }).catch(function () { S.busy = false; });
    } else if ((b = e.target.closest('[data-tpl]'))) {
      S.tpl = b.dataset.tpl; $('#wa-t').value = TPL[S.tpl].f(o); setWa();
      [].forEach.call(document.querySelectorAll('[data-tpl]'), function (x) { x.setAttribute('aria-pressed', x === b); });
    } else if (e.target.closest('[data-wa]')) {
      api('wa', { ref: o.reference, kind: S.tpl }).then(function () {
        o.history = (o.history || []).concat([{ at: new Date().toISOString(), wa: S.tpl }]);
      }).catch(function () {});
    } else if (e.target.closest('[data-copy-wa]')) { copy($('#wa-t').value); }
    else if ((b = e.target.closest('[data-copy]'))) { copy(b.dataset.copy); }
    else if ((b = e.target.closest('[data-delph]'))) {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro?'; return; }
      api('borrar_foto', { ref: o.reference, i: Number(b.dataset.delph) }).then(function (j) { if (!j.ok) return toast(j.error, true); update(j.order); toast('Foto quitada.'); }).catch(function () {});
    } else if ((b = e.target.closest('[data-cancel]'))) {
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Toca otra vez para cancelarlo. El reembolso se hace en Stripe.'; return; }
      api('status', { ref: o.reference, status: 'cancelado' }).then(function (j) { if (!j.ok) return toast(j.error, true); update(j.order); toast('Pedido cancelado. Si ya cobraste, reembólsalo en Stripe.'); }).catch(function () {});
    }
  });
  $('#sh-body').addEventListener('input', function (e) { if (e.target.id === 'wa-t') setWa(); });
  $('#sh-body').addEventListener('change', function (e) {
    var o = S.cur, inp = e.target;
    if (inp.matches('[data-firma]')) {
      try { localStorage.setItem('lm_firma', inp.value.trim() || 'Cava'); } catch (e) {}
      $('#wa-t').value = TPL[S.tpl].f(S.cur); setWa(); toast('Listo, tus mensajes van firmados como ' + firma() + '.');
    } else if (inp.matches('[data-note]')) {
      api('nota', { ref: o.reference, note: inp.value }).then(function (j) { if (j.ok) { S.cur.internal_note = j.order.internal_note; toast('Nota guardada.'); } else toast(j.error, true); }).catch(function () {});
    } else if (inp.matches('[data-up]') && inp.files && inp.files[0]) {
      var kind = inp.dataset.up, lab = inp.closest('label'); lab.classList.add('loading'); toast('Subiendo foto…');
      shrink(inp.files[0]).then(function (data) { return api('foto', { ref: o.reference, kind: kind, data: data }); })
        .then(function (j) { lab.classList.remove('loading'); if (!j.ok) return toast(j.error || 'No se pudo subir.', true); update(j.order); toast('Foto guardada.'); })
        .catch(function (err) { lab.classList.remove('loading'); if (err && err.message) toast(err.message, true); });
    }
  });
  $('#sh-body').addEventListener('submit', function (e) {
    var f = e.target.closest('[data-ship]'); if (!f) return; e.preventDefault();
    var d = { ref: S.cur.reference, carrier: f.carrier.value, tracking_number: f.tracking_number.value, tracking_url: f.tracking_url.value };
    api('envio', d).then(function (j) { if (!j.ok) return toast(j.error, true); update(j.order); toast(j.order.status === 'enviado' ? 'Guía guardada.' : 'Guía guardada. Cuando lo entregues a la paquetería, márcalo como "Enviado".'); }).catch(function () {});
  });

  /* fotos: se achican en el teléfono antes de subirlas (máx. 1600 px, JPG) */
  function shrink(file) {
    return new Promise(function (ok, bad) {
      if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|heic)$/i.test(file.name)) return bad(new Error('Ese archivo no es una foto.'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var m = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, m / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.74));
      };
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('No pude abrir esa foto. Intenta tomarla de nuevo.')); };
      img.src = url;
    });
  }


  /* ================= Fase 2: ventas manuales, inventario, tablero y reseñas ================= */
  var SK = {}; // productos del inventario (llegan del servidor)
  var V = { view: 'pedidos', ventas: [], inv: null, res: [], resTab: 'pendiente', period: 'mes' };
  var PAGO = { efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta', otro: 'Otro' };
  var TIPO = { entrada: 'Entrada', ajuste: 'Ajuste de conteo', venta_web: 'Venta en la página', venta_manual: 'Venta manual', cancelacion: 'Pedido cancelado', anulacion: 'Venta anulada' };
  var PROD = { blanca: 'Etiqueta Blanca', negra: 'Etiqueta Negra', ceramica: 'Cerámica' };
  var LOW = 5;
  var today = function () { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  var dayTxt = function (iso) { return iso ? new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var skuName = function (k) { return (SK[k] && SK[k].name) || k; };
  var opts = function (sel) { return Object.keys(SK).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(SK[k].name) + '</option>'; }).join(''); };

  function show(v) {
    V.view = v;
    ['pedidos', 'ventas', 'inv', 'tab', 'res'].forEach(function (x) { $('#v-' + x).hidden = x !== v; });
    [].forEach.call(document.querySelectorAll('[data-view]'), function (b) { if (b.dataset.view === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (v === 'ventas') loadVentas(); else if (v === 'inv') loadInv(); else if (v === 'tab') loadTab(); else if (v === 'res') loadRes();
    try { history.replaceState(null, '', v === 'pedidos' ? '/panel' : '/panel?v=' + v); } catch (e) {}
    window.scrollTo(0, 0);
  }
  $('#views').addEventListener('click', function (e) { var b = e.target.closest('[data-view]'); if (b) show(b.dataset.view); });
  var err = function (el, j) { el.innerHTML = '<p class="empty">' + esc((j && j.error) || 'No se pudo cargar.') + '</p>'; };

  /* ---------- ventas manuales ---------- */
  function loadVentas() {
    var el = $('#v-ventas'); if (!el.innerHTML) el.innerHTML = '<p class="empty">Cargando ventas…</p>';
    api('ventas').then(function (j) { if (!j.ok) return err(el, j); SK = j.skus; V.ventas = j.ventas; renderVentas(); }).catch(function () {});
  }
  function renderVentas() {
    var el = $('#v-ventas'), m = today().slice(0, 7);
    var mes = V.ventas.filter(function (v) { return !v.anulada && String(v.fecha).slice(0, 7) === m; });
    var tot = mes.reduce(function (a, v) { return a + Number(v.total); }, 0);
    el.innerHTML = '<p class="hint">' + (mes.length ? 'Este mes llevas ' + money(tot) + ' en ' + mes.length + (mes.length === 1 ? ' venta manual.' : ' ventas manuales.') : 'Registra aquí lo que vendes fuera de la página: conocidos, eventos y Espadín sin marbete.') + '</p>' +
      '<form class="card vform" id="vf"><h3>Nueva venta</h3><div class="g">' +
      '<label>Producto<select name="sku">' + opts('espadin_sin') + '</select></label>' +
      '<label>Botellas<input name="qty" type="number" min="1" max="500" value="1" inputmode="numeric" required></label>' +
      '<label>Precio por botella<input name="precio" type="number" min="0" step="1" value="' + (SK.espadin_sin ? SK.espadin_sin.price : 500) + '" inputmode="decimal" required></label>' +
      '<label>Fecha<input name="fecha" type="date" value="' + today() + '" max="' + today() + '"></label>' +
      '<label>Cliente <small>(opcional)</small><input name="cliente" maxlength="80" autocomplete="off"></label>' +
      '<label>WhatsApp <small>(opcional)</small><input name="telefono" maxlength="30" inputmode="tel" autocomplete="off"></label>' +
      '<label>Pago<select name="pago">' + Object.keys(PAGO).map(function (k) { return '<option value="' + k + '">' + PAGO[k] + '</option>'; }).join('') + '</select></label>' +
      '<label class="w">Nota <small>(opcional)</small><input name="nota" maxlength="300" placeholder="Ej. evento en Coyoacán"></label></div>' +
      '<div class="vrow"><p class="vtot">Total: <b id="vt"></b></p><button class="btn" type="submit">Registrar venta</button></div>' +
      '<p class="small dim">Se descuenta solo del inventario.</p></form>' +
      '<div class="list tbl">' + (V.ventas.length ? '<div class="th"><span>Fecha</span><span>Producto</span><span>Cliente</span><span>Pago</span><span class="r">Total</span><span></span></div>' + V.ventas.map(function (v) {
        return '<div class="tr' + (v.anulada ? ' off' : '') + '"><span>' + esc(dayTxt(v.fecha)) + '</span><span>' + esc(v.qty + ' × ' + skuName(v.sku)) + '<small>' + esc(money(v.precio)) + ' c/u</small></span>' +
          '<span>' + esc(v.cliente || '') + (v.telefono ? '<small>' + esc(v.telefono) + '</small>' : '') + (v.nota ? '<small>' + esc(v.nota) + '</small>' : '') + '</span><span>' + esc(PAGO[v.pago] || v.pago) + '</span>' +
          '<span class="r"><b>' + esc(money(v.total)) + '</b></span><span class="r">' + (v.anulada ? '<small>Anulada</small>' : '<button type="button" class="lnk" data-anular="' + v.id + '">Anular</button>') + '</span></div>';
      }).join('') : '<p class="empty">Todavía no hay ventas manuales.</p>') + '</div>';
    vtot();
  }
  function vtot() { var f = $('#vf'); if (f) $('#vt').textContent = money((Number(f.qty.value) || 0) * (Number(f.precio.value) || 0)); }
  $('#v-ventas').addEventListener('input', function (e) { if (e.target.form && e.target.form.id === 'vf') vtot(); });
  $('#v-ventas').addEventListener('change', function (e) { if (e.target.name === 'sku' && SK[e.target.value]) { e.target.form.precio.value = SK[e.target.value].price; vtot(); } });
  $('#v-ventas').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, b = f.querySelector('button[type=submit]'); b.disabled = true;
    var d = {}; ['sku', 'qty', 'precio', 'fecha', 'cliente', 'telefono', 'pago', 'nota'].forEach(function (k) { d[k] = f[k].value; });
    api('venta', d).then(function (j) { b.disabled = false; if (!j.ok) return toast(j.error, true); toast('Venta registrada: ' + money(j.venta.total) + '.'); loadVentas(); }).catch(function () { b.disabled = false; });
  });
  $('#v-ventas').addEventListener('click', function (e) {
    var b = e.target.closest('[data-anular]'); if (!b) return;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez'; return; }
    api('anular_venta', { id: Number(b.dataset.anular) }).then(function (j) { if (!j.ok) return toast(j.error, true); toast('Venta anulada. Las botellas regresaron al inventario.'); loadVentas(); }).catch(function () {});
  });

  /* ---------- inventario ---------- */
  function loadInv() {
    var el = $('#v-inv'); if (!el.innerHTML) el.innerHTML = '<p class="empty">Cargando inventario…</p>';
    api('inv').then(function (j) { if (!j.ok) return err(el, j); SK = j.skus; V.inv = j; renderInv(); }).catch(function () {});
  }
  function renderInv() {
    var j = V.inv, el = $('#v-inv');
    var cards = Object.keys(SK).map(function (k) {
      var n = j.stock[k] || 0, cls = n < 0 ? 'neg' : n <= LOW ? 'low' : '';
      return '<div class="card stk ' + cls + '"><p class="sn">' + esc(SK[k].name) + '</p><p class="sq">' + n + '</p><p class="small dim">' + esc(SK[k].note) + '</p>' +
        (n < 0 ? '<p class="chip s-nuevo">Revisa el conteo</p>' : n <= LOW ? '<p class="chip s-preparando">Quedan pocas</p>' : '') + '</div>';
    }).join('');
    el.innerHTML = '<p class="hint">' + (j.movs.length ? 'Botellas en bodega ahora.' : 'Empieza capturando cuántas botellas tienes hoy de cada producto (Entrada).') + '</p>' +
      '<div class="stks">' + cards + '</div>' +
      '<form class="card vform" id="if"><h3>Mover inventario</h3><div class="g">' +
      '<label>Producto<select name="sku">' + opts('negra') + '</select></label>' +
      '<label>Tipo<select name="tipo"><option value="entrada">Entrada (llegaron botellas)</option><option value="ajuste">Ajuste de conteo (+ o -)</option></select></label>' +
      '<label>Botellas<input name="qty" type="number" step="1" value="" inputmode="numeric" required placeholder="Ej. 24"></label>' +
      '<label class="w">Nota <small>(opcional)</small><input name="nota" maxlength="200" placeholder="Ej. lote de diciembre, se rompió una"></label></div>' +
      '<div class="vrow"><p class="small dim">Las ventas de la página y las manuales se descuentan solas.</p><button class="btn" type="submit">Guardar</button></div></form>' +
      '<div class="list tbl">' + (j.movs.length ? '<div class="th"><span>Fecha</span><span>Producto</span><span>Movimiento</span><span>Detalle</span><span class="r">Botellas</span><span></span></div>' + j.movs.map(function (m) {
        return '<div class="tr"><span>' + esc(when(m.created_at)) + '</span><span>' + esc(skuName(m.sku)) + '</span><span>' + esc(TIPO[m.tipo] || m.tipo) + '</span><span>' + esc([m.ref, m.nota].filter(Boolean).join(' · ')) + '</span><span class="r"><b class="' + (m.qty < 0 ? 'minus' : 'plus') + '">' + (m.qty > 0 ? '+' : '') + m.qty + '</b></span><span></span></div>';
      }).join('') : '<p class="empty">Sin movimientos todavía.</p>') + '</div>';
  }
  $('#v-inv').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, b = f.querySelector('button[type=submit]'); b.disabled = true;
    api('inv_mov', { sku: f.sku.value, tipo: f.tipo.value, qty: f.qty.value, nota: f.nota.value }).then(function (j) { b.disabled = false; if (!j.ok) return toast(j.error, true); V.inv = j; renderInv(); toast('Inventario actualizado.'); }).catch(function () { b.disabled = false; });
  });

  /* ---------- tablero ---------- */
  var PER = [['mes', 'Este mes'], ['pasado', 'Mes pasado'], ['30', 'Últimos 30 días'], ['anio', 'Este año']];
  function range(p) {
    var n = new Date(), y = n.getFullYear(), m = n.getMonth();
    if (p === 'pasado') return [new Date(y, m - 1, 1), new Date(y, m, 1)];
    if (p === '30') return [new Date(n.getTime() - 30 * 864e5), new Date(n.getTime() + 864e5)];
    if (p === 'anio') return [new Date(y, 0, 1), new Date(y + 1, 0, 1)];
    return [new Date(y, m, 1), new Date(y, m + 1, 1)];
  }
  function loadTab() {
    var el = $('#v-tab'); if (!el.innerHTML) el.innerHTML = '<p class="empty">Armando el tablero…</p>';
    api('resumen').then(function (j) { if (!j.ok) return err(el, j); SK = j.skus; V.tab = j; renderTab(); }).catch(function () {});
  }
  var SKU_OF = { negra: 'negra', blanca: 'blanca', ceramica: 'ceramica' };
  function renderTab() {
    var j = V.tab, r = range(V.period), a = r[0], b = r[1];
    var paid = j.orders.filter(function (o) { return j.paid.indexOf(o.status) > -1 && o.paid_at; });
    var inR = function (d) { var t = new Date(d.length === 10 ? d + 'T12:00:00' : d); return t >= a && t < b; };
    var web = paid.filter(function (o) { return inR(o.paid_at); }), man = j.ventas.filter(function (v) { return inR(v.fecha); });
    var webT = web.reduce(function (s, o) { return s + Number(o.total || 0); }, 0), manT = man.reduce(function (s, v) { return s + Number(v.total || 0); }, 0);
    var units = {}; Object.keys(SK).forEach(function (k) { units[k] = { web: 0, man: 0 }; });
    web.forEach(function (o) { (o.items || []).forEach(function (i) { var k = SKU_OF[i.id]; if (k) units[k].web += Number(i.quantity) || 0; }); });
    man.forEach(function (v) { if (units[v.sku]) units[v.sku].man += Number(v.qty) || 0; });
    var bottles = Object.keys(units).reduce(function (s, k) { return s + units[k].web + units[k].man; }, 0);
    var pend = S.orders.filter(function (o) { return o.status === 'nuevo' || o.status === 'preparando'; }).length;
    var tiles = [
      ['Vendido en total', money(webT + manT), 'Página + ventas manuales'],
      ['En la página', money(webT), web.length + (web.length === 1 ? ' pedido pagado' : ' pedidos pagados') + ' · incluye envío'],
      ['Ventas manuales', money(manT), man.length + (man.length === 1 ? ' venta' : ' ventas')],
      ['Ticket promedio web', web.length ? money(webT / web.length) : 'Sin pedidos', 'Por pedido pagado'],
      ['Botellas vendidas', String(bottles), 'Todas las vías'],
      ['Por atender', String(pend), 'Pedidos nuevos o preparando']
    ];
    var low = Object.keys(SK).filter(function (k) { return j.inventario && (j.stock[k] || 0) <= LOW; });
    $('#v-tab').innerHTML =
      '<div class="bar"><div class="tabs" role="tablist" aria-label="Periodo">' + PER.map(function (p) { return '<button type="button" role="tab" data-per="' + p[0] + '" aria-selected="' + (V.period === p[0]) + '">' + p[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="kpis">' + tiles.map(function (t) { return '<div class="card kpi"><p class="kl">' + esc(t[0]) + '</p><p class="kv">' + esc(t[1]) + '</p><p class="small dim">' + esc(t[2]) + '</p></div>'; }).join('') + '</div>' +
      (low.length ? '<p class="alert">Quedan pocas o ninguna: ' + esc(low.map(function (k) { return skuName(k) + ' (' + (j.stock[k] || 0) + ')'; }).join(', ')) + '. Revisa Inventario.</p>' : '') +
      '<div class="card"><h3>Lo vendido por semana</h3><p class="small dim">Últimas 12 semanas, en pesos.</p>' + weekChart(paid, j.ventas) + '</div>' +
      '<div class="card"><h3>Botellas por producto</h3><p class="small dim">' + esc(PER.filter(function (p) { return p[0] === V.period; })[0][1]) + '</p><div class="list tbl in"><div class="th"><span>Producto</span><span class="r">Página</span><span class="r">Manual</span><span class="r">Total</span><span class="r">En bodega</span><span></span></div>' +
      Object.keys(units).map(function (k) { return '<div class="tr"><span>' + esc(skuName(k)) + '</span><span class="r">' + units[k].web + '</span><span class="r">' + units[k].man + '</span><span class="r"><b>' + (units[k].web + units[k].man) + '</b></span><span class="r">' + (j.inventario ? (j.stock[k] || 0) : '—') + '</span><span></span></div>'; }).join('') + '</div></div>' +
      '<div class="card"><h3>Descargar</h3><p class="small dim">Archivos para Excel o Google Sheets.</p><div class="wa-a"><button type="button" class="btn sec" data-csv="pedidos">Pedidos pagados</button><button type="button" class="btn sec" data-csv="clientes">Clientes</button><button type="button" class="btn sec" data-csv="ventas">Ventas manuales</button></div></div>';
  }
  function weekChart(paid, ventas) {
    var now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - 7 * 11);
    var wk = []; for (var i = 0; i < 12; i++) wk.push({ a: new Date(d0.getTime() + i * 7 * 864e5), web: 0, man: 0 });
    var put = function (d, key, v) { var t = new Date(d.length === 10 ? d + 'T12:00:00' : d), i = Math.floor((t - d0) / (7 * 864e5)); if (i >= 0 && i < 12) wk[i][key] += v; };
    paid.forEach(function (o) { put(o.paid_at, 'web', Number(o.total || 0)); });
    ventas.forEach(function (v) { put(v.fecha, 'man', Number(v.total || 0)); });
    var max = Math.max.apply(null, wk.map(function (w) { return w.web + w.man; }).concat([1]));
    var W = 720, H = 220, L = 56, B = 30, bw = (W - L - 10) / 12;
    var step = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / step) * step, ticks = [0, top / 2, top];
    var y = function (v) { return H - B - (v / top) * (H - B - 14); };
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="chart" role="img" aria-label="Lo vendido por semana, últimas 12 semanas">';
    ticks.forEach(function (t) { svg += '<line x1="' + L + '" x2="' + (W - 6) + '" y1="' + y(t) + '" y2="' + y(t) + '" stroke="rgba(20,18,16,.09)"/><text x="' + (L - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end" font-size="11" fill="#6B675F">' + money(t) + '</text>'; });
    wk.forEach(function (w, i) {
      var x = L + i * bw + 6, bw2 = bw - 12, yW = y(w.web), yM = y(w.web + w.man);
      if (w.web) svg += '<rect x="' + x + '" y="' + yW + '" width="' + bw2 + '" height="' + (H - B - yW) + '" fill="#17161A" rx="2"><title>Página ' + money(w.web) + '</title></rect>';
      if (w.man) svg += '<rect x="' + x + '" y="' + yM + '" width="' + bw2 + '" height="' + (yW - yM) + '" fill="#D91E18" rx="2"><title>Manual ' + money(w.man) + '</title></rect>';
      if (i % 2 === 0 || i === 11) svg += '<text x="' + (x + bw2 / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#6B675F">' + w.a.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + '</text>';
    });
    svg += '</svg>';
    return svg + '<p class="lg"><i style="background:#17161A"></i>Página <i style="background:#D91E18"></i>Ventas manuales</p>';
  }
  $('#v-tab').addEventListener('click', function (e) {
    var b = e.target.closest('[data-per]'); if (b) { V.period = b.dataset.per; renderTab(); return; }
    var c = e.target.closest('[data-csv]'); if (c) csv(c.dataset.csv);
  });
  function csv(kind) {
    var j = V.tab, rows, q = function (v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var paid = j.orders.filter(function (o) { return j.paid.indexOf(o.status) > -1; });
    if (kind === 'pedidos') rows = [['Pedido', 'Pagado', 'Estado', 'Cliente', 'Correo', 'WhatsApp', 'Productos', 'Envío', 'Total', 'Código usado']].concat(paid.map(function (o) { return [o.reference, (o.paid_at || '').slice(0, 10), LABEL[o.status] || o.status, o.customer_name, o.customer_email, o.customer_phone, itemsText(o.items), o.shipping_cost, o.total, o.discount_code]; }));
    else if (kind === 'ventas') rows = [['Fecha', 'Producto', 'Botellas', 'Precio', 'Total', 'Pago', 'Cliente']].concat(j.ventas.map(function (v) { return [v.fecha, skuName(v.sku), v.qty, v.precio, v.total, PAGO[v.pago] || v.pago, v.cliente]; }));
    else {
      var by = {}; paid.forEach(function (o) { var key = (o.customer_email || o.customer_phone || o.customer_name || '').toLowerCase(); if (!key) return; var c = by[key] || (by[key] = { n: o.customer_name, e: o.customer_email, p: o.customer_phone, k: 0, t: 0, u: o.paid_at }); c.k++; c.t += Number(o.total || 0); if (o.paid_at > c.u) c.u = o.paid_at; });
      rows = [['Nombre', 'Correo', 'WhatsApp', 'Pedidos', 'Total comprado', 'Última compra']].concat(Object.keys(by).map(function (k) { var c = by[k]; return [c.n, c.e, c.p, c.k, c.t, (c.u || '').slice(0, 10)]; }));
    }
    var blob = new Blob(['﻿' + rows.map(function (r) { return r.map(q).join(','); }).join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'losmuertos-' + kind + '-' + today() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
    toast(rows.length > 1 ? 'Descargado.' : 'Todavía no hay datos para descargar.');
  }

  /* ---------- reseñas ---------- */
  var RT = [['pendiente', 'Por revisar'], ['publicada', 'Publicadas'], ['rechazada', 'Rechazadas']];
  function loadRes(silent) {
    var el = $('#v-res'); if (!silent && !el.innerHTML) el.innerHTML = '<p class="empty">Cargando reseñas…</p>';
    return api('resenas').then(function (j) { if (!j.ok) { if (!silent) err(el, j); return; } V.res = j.resenas; var n = V.res.filter(function (r) { return r.status === 'pendiente'; }).length; $('#res-n').textContent = n ? n : ''; if (!silent) renderRes(); }).catch(function () {});
  }
  function renderRes() {
    var list = V.res.filter(function (r) { return r.status === V.resTab; });
    $('#v-res').innerHTML = '<p class="hint">' + (V.res.some(function (r) { return r.status === 'pendiente'; }) ? 'Tienes reseñas por revisar. Las que publiques aparecen en la página.' : 'Las reseñas nuevas llegan aquí antes de salir en la página.') + '</p>' +
      '<div class="bar"><div class="tabs" role="tablist" aria-label="Estado de reseñas">' + RT.map(function (t) { return '<button type="button" role="tab" data-rt="' + t[0] + '" aria-selected="' + (V.resTab === t[0]) + '">' + t[1] + ' <span>' + V.res.filter(function (r) { return r.status === t[0]; }).length + '</span></button>'; }).join('') + '</div></div>' +
      (list.length ? '<div class="revs">' + list.map(function (r) {
        return '<article class="card rev"><p class="st" aria-label="' + r.stars + ' de 5 estrellas">' + '★★★★★'.slice(0, r.stars) + '<span>' + '★★★★★'.slice(r.stars) + '</span></p>' +
          (r.title ? '<h3>' + esc(r.title) + '</h3>' : '') + '<p>' + esc(r.body) + '</p><p class="small dim">' + esc(r.name) + ' · ' + esc(PROD[r.product] || r.product) + ' · ' + esc(when(r.created_at, true)) + '</p>' +
          '<div class="wa-a">' + (r.status !== 'publicada' ? '<button type="button" class="btn" data-rs="publicada" data-id="' + r.id + '">Publicar</button>' : '') +
          (r.status !== 'rechazada' ? '<button type="button" class="btn sec" data-rs="rechazada" data-id="' + r.id + '">' + (r.status === 'publicada' ? 'Quitar de la página' : 'No publicar') + '</button>' : '') +
          (r.status !== 'pendiente' ? '<button type="button" class="lnk" data-rs="pendiente" data-id="' + r.id + '">Regresar a por revisar</button>' : '') + '</div></article>';
      }).join('') + '</div>' : '<p class="empty card">Nada por aquí.</p>');
  }
  $('#v-res').addEventListener('click', function (e) {
    var t = e.target.closest('[data-rt]'); if (t) { V.resTab = t.dataset.rt; renderRes(); return; }
    var b = e.target.closest('[data-rs]'); if (!b) return; b.disabled = true;
    api('resena_estado', { id: Number(b.dataset.id), status: b.dataset.rs }).then(function (j) {
      if (!j.ok) { b.disabled = false; return toast(j.error, true); }
      V.res = V.res.map(function (r) { return r.id === j.resena.id ? j.resena : r; }); loadRes(true); renderRes();
      toast(j.resena.status === 'publicada' ? 'Publicada. Ya aparece en la página.' : j.resena.status === 'rechazada' ? 'Listo, no se muestra en la página.' : 'Regresó a por revisar.');
    }).catch(function () { b.disabled = false; });
  });

  var bootV = function () { loadRes(true); var m = /[?&]v=(ventas|inv|tab|res)/.exec(location.search); if (m) show(m[1]); };

  boot();
})();
