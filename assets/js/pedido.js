/* Seguimiento de pedido para el cliente: /pedido?t=TOKEN */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var day = function (d) { return d ? new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' }) : ''; };
  var t = new URLSearchParams(location.search).get('t') || '';
  var box = $('#trk');
  if (!/^[A-Za-z0-9_-]{20,40}$/.test(t)) { box.innerHTML = '<p class="dim">Esta liga no está completa. Revisa el mensaje que te mandamos o escríbenos por WhatsApp.</p>'; return; }
  fetch('/api/pedido', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: t }) })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!j.ok) { box.innerHTML = '<p class="dim">' + esc(j.error || 'No encontramos este pedido.') + '</p>'; return; }
      var steps = [['nuevo', 'Recibido', j.paid_at], ['preparando', 'Preparando', null], ['enviado', 'En camino', j.shipped_at], ['entregado', 'Entregado', j.delivered_at]];
      var order = ['nuevo', 'preparando', 'enviado', 'entregado'], idx = order.indexOf(j.status);
      var done = idx < 0 ? -1 : idx;
      var photos = (j.photos || []).map(function (p) {
        var src = '/api/foto?t=' + encodeURIComponent(t) + '&i=' + p.i;
        return '<a href="' + src + '" target="_blank" rel="noopener"><img src="' + src + '" alt="' + (p.kind === 'guia' ? 'Foto de la guía de envío' : 'Foto de tu paquete') + '" loading="lazy"></a>';
      }).join('');
      box.innerHTML =
        '<p class="kick">Pedido ' + esc(j.reference) + '</p>' +
        '<h1>' + (j.name ? esc(j.name) + ', ' : '') + '<em>' + esc(j.label.charAt(0).toLowerCase() + j.label.slice(1)) + '.</em></h1>' +
        '<p class="dim">' + esc((j.items || []).map(function (i) { return i.qty + ' ' + i.title; }).join(' · ')) + '</p>' +
        (idx > -1 ? '<ol class="tl">' + steps.map(function (s, k) {
          return '<li class="' + (k <= done ? 'on' : '') + (k === done ? ' cur' : '') + '"><b>' + s[1] + '</b>' + (s[2] && k <= done ? '<small>' + esc(day(s[2])) + '</small>' : '') + '</li>';
        }).join('') + '</ol>' : '') +
        (j.tracking_number ? '<div class="guia"><p class="kick">Tu guía</p><p class="g-n"><span>' + esc(j.carrier) + '</span> <b class="mono">' + esc(j.tracking_number) + '</b> <button type="button" data-cp>Copiar</button></p>' +
          (j.tracking_link ? '<a class="btn pri" href="' + esc(j.tracking_link) + '" target="_blank" rel="noopener">Rastrear mi paquete</a>' : '<p class="small dim">Busca este número en la página de ' + esc(j.carrier || 'la paquetería') + '.</p>') + '</div>' : '') +
        (photos ? '<div class="fotos"><p class="kick">Así salió tu pedido</p><div>' + photos + '</div></div>' : '') +
        '<p class="small dim">¿Algo no cuadra? <a href="https://wa.me/525522026291?text=' + encodeURIComponent('Hola, tengo una duda de mi pedido ' + j.reference) + '" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>.</p>';
      var cp = document.querySelector('[data-cp]');
      if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(j.tracking_number); cp.textContent = 'Copiado'; } catch (e) {} };
    })
    .catch(function () { box.innerHTML = '<p class="dim">No pudimos cargar tu pedido. Intenta de nuevo en un momento.</p>'; });
})();
