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
      S.meta = j; $('#login').hidden = true; $('#app').hidden = false; load();
    }).catch(function () {});
  }
  function load() {
    $('#list').innerHTML = '<p class="empty">Cargando pedidos…</p>';
    return api('list').then(function (j) {
      if (!j.ok) { $('#list').innerHTML = '<p class="empty">' + esc(j.error || 'No se pudieron cargar los pedidos.') + '</p>'; return; }
      S.orders = j.orders || []; render();
      var m = /[?&]p=(LM-[A-Z0-9]+)/.exec(location.search); if (m && !S.cur) open(m[1]);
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


  boot();
})();
