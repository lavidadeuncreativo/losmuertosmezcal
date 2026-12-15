/* shop: precios, fichas, carrito (con personalización de cerámica) y pago. */
{
  const { $, $$, get, set, esc, money, lock, LM, wa, track } = window.LMU;
  const P = LM.products || {};

  /* precios y fichas */
  $$('[data-price]').forEach((el) => { const p = P[el.dataset.price]; if (p) el.textContent = p.price == null ? 'Precio por WhatsApp' : (p.from ? 'Desde ' : '') + money(p.price); });
  $$('[data-specs]').forEach((el) => { const p = P[el.dataset.specs]; const rows = p ? p.specs.filter((s) => s[1]) : []; if (rows.length) el.innerHTML = rows.map((s) => `<div><span>${esc(s[0])}</span><span>${esc(s[1])}</span></div>`).join(''); else el.remove(); });
  $$('[data-note-cata]').forEach((el) => { const id = ($('[data-specs]') || {}).dataset?.specs || location.pathname.replace(/.*etiqueta-([a-z]+).*/, '$1'); const n = P[id] && P[id].notes; if (n) el.innerHTML = '<span class="it gold" style="font-size:22px">Notas de cata. </span>' + esc(n); else el.remove(); });
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => { const s = $(b.dataset.target); s.textContent = Math.max(1, Number(s.textContent) + Number(b.dataset.step)); }));

  /* carrito: cada línea es {key, id, qty, custom} */
  const drawer = $('#drawer'), scrim = $('#scrim');
  let lines = get('lm_cart2', []).filter((l) => P[l.id]);
  const save = () => { set('lm_cart2', lines); render(); };
  const keyOf = (id, c) => id + (c ? '|' + [c.mezcal, c.color, c.l1, c.l2, c.l3, c.nota].join('|') : '');
  const add = (id, qty = 1, custom = null) => { const k = keyOf(id, custom); const l = lines.find((x) => x.key === k); if (l) l.qty = Math.min(24, l.qty + qty); else lines.push({ key: k, id, qty, custom }); save(); track('Agregar al carrito', { producto: id, cantidad: qty }); };
  const count = () => lines.reduce((a, l) => a + l.qty, 0);
  const openCart = () => { drawer.classList.add('open'); scrim.classList.add('open'); lock(true); };
  /* si alguien regresa de la página de pago sin terminar, le abrimos su carrito tal como lo dejó */
  try { if (new URLSearchParams(location.search).get('carrito') === '1') { history.replaceState(null, '', location.pathname + location.hash); setTimeout(() => openCart(), 600); } } catch (e) {}
  window.LMU.cart = { add: (id, q = 1) => add(id, q), open: () => openCart(), count: () => lines.reduce((n, l) => n + l.qty, 0) };
  const closeCart = () => { drawer.classList.remove('open'); scrim.classList.remove('open'); lock(false); };
  const note = (m) => { const n = $('[data-note]', drawer); n.hidden = !m; n.textContent = m || ''; };
  const mini = (color) => `<svg viewBox="40 10 140 400" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4"><rect x="96" y="20" width="28" height="32" rx="4"/><path d="M96 60h28v52c0 12 38 24 38 66v214c0 10-8 18-18 18H76c-10 0-18-8-18-18V178c0-42 38-54 38-66Z"/></g><rect x="66" y="206" width="88" height="152" fill="${color === 'negra' ? '#0A0A0A' : '#EFEAE0'}" stroke="currentColor" stroke-width="2"/><path d="M110 236a22 22 0 0 1 0 44Z" fill="#D91E18"/></svg>`;
  /* la cerámica cuesta según el mezcal que lleva (Espadín o Cuishé) */
  const priceOf = (l) => (l.id === 'ceramica' && P.ceramica.variants ? P.ceramica.variants[(l.custom && l.custom.mezcal) === 'cuishe' ? 'cuishe' : 'espadin'] : P[l.id].price);
  const desc = (l) => l.custom ? `${l.custom.mezcal === 'cuishe' ? 'Cuishé' : 'Espadín'} · ${l.custom.color === 'negra' ? 'Negra con blanco' : 'Blanca con azul'} · “${esc(l.custom.l1)}”${l.custom.l2 ? ' · ' + esc(l.custom.l2) : ''}${l.custom.l3 ? ' · ' + esc(l.custom.l3) : ''}` : esc(P[l.id].sub || '');
  const render = () => {
    $$('[data-count]').forEach((el) => el.textContent = count());
    if (!drawer) return;
    const box = $('.items', drawer);
    box.innerHTML = lines.length ? lines.map((l, i) => `<div class="it">${mini(l.custom ? l.custom.color : P[l.id].color)}<div style="flex:1"><p class="serif" style="font-size:26px;margin:0;line-height:1.05">${esc(P[l.id].name)}</p><p class="dim" style="margin:6px 0 10px;font-size:14px">${desc(l)}</p><div class="qty"><button type="button" aria-label="Quitar una" data-i="${i}" data-d="-1">−</button><span>${l.qty}</span><button type="button" aria-label="Agregar una" data-i="${i}" data-d="1">+</button></div></div><span class="mono" style="color:var(--fg)">${priceOf(l) == null ? '' : money(priceOf(l) * l.qty)}</span></div>`).join('')
      : '<p class="empty-c">Tu carrito está vacío.</p><p class="dim">Agrega una botella o una cerámica para empezar.</p>';
    $$('[data-i]', box).forEach((b) => b.addEventListener('click', () => { const l = lines[Number(b.dataset.i)]; l.qty += Number(b.dataset.d); if (l.qty <= 0) lines.splice(Number(b.dataset.i), 1); save(); }));
    const priced = lines.length && lines.every((l) => priceOf(l) != null);
    const sub = priced ? lines.reduce((s, l) => s + priceOf(l) * l.qty, 0) : 0, code = get('lm_code', ''), pct = CODES[code] || 0, disc = Math.round(sub * pct) / 100;
    const dr = $('[data-disc-row]', drawer); dr.hidden = !(pct && sub); if (pct && sub) { $('[data-disc]', drawer).textContent = '−' + money(disc); $('[data-code-name]', drawer).textContent = code + ' (' + pct + '%)'; }
    $('[data-code-form]', drawer).hidden = !!pct || !lines.length;
    $('[data-sub]', drawer).textContent = !lines.length ? '$0' : priced ? money(sub - disc) : 'Por confirmar';
    /* barra de envío gratis: cuánto falta para llegar al mínimo */
    const ff = Number(LM.freeShipFrom || 0), fb = $('[data-free]', drawer);
    if (fb && ff && lines.length && priced) {
      const net = sub - disc, left = Math.max(0, ff - net);
      fb.hidden = false; fb.classList.toggle('ok', !left);
      $('[data-free-t]', fb).textContent = left ? `Te faltan ${money(left)} para tu envío gratis.` : 'Tu envío es gratis.';
      $('[data-free-b]', fb).style.width = Math.min(100, (net / ff) * 100) + '%';
    } else if (fb) fb.hidden = true;
    /* envío por código postal (tabla por estado en el servidor) */
    const cq = $('[data-cpq]', drawer); if (cq) cq.hidden = !lines.length;
    const sq = shipQ && shipQ.key === shipKey() ? shipQ : null, srow = $('[data-ship-row]', drawer);
    if (srow) {
      srow.hidden = !(lines.length && sq && sq.ok && !sq.blocked);
      if (!srow.hidden) $('[data-ship]', drawer).textContent = sq.free ? 'Gratis' : sq.cost > 0 ? money(sq.cost) : 'Por confirmar';
      if (lines.length && priced && sq && sq.cost > 0 && !sq.free) $('[data-sub]', drawer).textContent = money(sub - disc + sq.cost);
    }
    $('[data-pay]', drawer).disabled = !lines.length || !!(sq && sq.blocked); $('[data-wa]', drawer).hidden = !lines.length;
    if (lines.length && get('lm_cp', '') && !sq && shipTried !== shipKey()) quoteShip();
  };
  /* ---- envío: se cotiza con el CP y el contenido del carrito ---- */
  let shipQ = null, shipBusy = false, shipTried = '';
  const shipKey = () => get('lm_cp', '') + '|' + lines.map((l) => l.id + 'x' + l.qty).join(',') + '|' + get('lm_code', '');
  const quoteShip = async () => {
    const cp = String(get('lm_cp', '')).replace(/\D/g, ''), out = drawer && $('[data-cp-out]', drawer);
    if (!out || cp.length !== 5 || shipBusy) return;
    shipBusy = true; out.className = 'cpq-o'; out.textContent = 'Calculando…';
    const key = shipKey(); shipTried = key;
    try {
      const r = await fetch('/api/envio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cp, items: lines.map((l) => ({ id: l.id, qty: l.qty })), code: get('lm_code', '') }) });
      const j = await r.json().catch(() => ({}));
      shipQ = Object.assign({ key }, j);
      out.textContent = j.message || j.error || 'No pudimos calcular el envío.';
      out.className = 'cpq-o' + (j.blocked ? ' bad' : j.ok ? ' good' : ' bad');
    } catch (e) { shipQ = null; out.textContent = 'No pudimos calcular el envío. Puedes continuar y te lo confirmamos.'; }
    shipBusy = false; render();
  };
  $$('[data-cart]').forEach((b) => b.addEventListener('click', openCart));
  $$('[data-close-cart]').forEach((b) => b.addEventListener('click', closeCart));
  scrim && scrim.addEventListener('click', closeCart);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('open')) closeCart(); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (!b) return; const q = Number((b.dataset.qtyFrom && ($(b.dataset.qtyFrom) || {}).textContent) || 1); add(b.dataset.add, q); note(''); openCart(); });

  if (drawer) {
    const orderText = () => {
      const cpv = String(get('lm_cp', '') || '');
      const sub = lines.reduce((t, l) => t + (priceOf(l) || 0) * l.qty, 0);
      const ship = shipQ && shipQ.ok && !shipQ.blocked ? (shipQ.free ? 'gratis' : shipQ.cost > 0 ? money(shipQ.cost) : 'por confirmar') : 'por confirmar';
      return 'Quihubo, quiero pedir Los Muertos Mezcal:\n' + lines.map((l) => `- ${l.qty} × ${P[l.id].name}${l.custom ? ` (${l.custom.mezcal === 'cuishe' ? 'Cuishé' : 'Espadín'}, ${l.custom.color}, "${l.custom.l1}"${l.custom.l2 ? ', ' + l.custom.l2 : ''}${l.custom.l3 ? ', ' + l.custom.l3 : ''})` : ''} · ${money((priceOf(l) || 0) * l.qty)}`).join('\n')
        + `\nSubtotal: ${money(sub)}` + (cpv ? `\nCódigo postal: ${cpv} · Envío: ${ship}` : '') + (get('lm_code', '') ? `\nCódigo: ${get('lm_code', '')}` : '');
    };
    $('[data-wa]', drawer).addEventListener('click', (e) => {
      const u = wa(orderText());
      if (!u) { e.preventDefault(); note('Todavía no configuramos el WhatsApp de la tienda.'); } else e.currentTarget.href = u;
    });
    $('[data-pay]', drawer).addEventListener('click', async (e) => {
      const cpv = String(get('lm_cp', '')).replace(/\D/g, '');
      if (cpv.length !== 5) { const i = $('[data-cp]', drawer); note('Escribe tu código postal para calcular el envío.'); if (i) i.focus(); return; }
      if (shipQ && shipQ.blocked) { note(shipQ.message); return; }
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = 'Preparando tu pago…';
      try {
        const res = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: get('lm_code', ''), cp: get('lm_cp', ''), items: lines.map((l) => ({ id: l.id, qty: l.qty, custom: l.custom })) }) });
        const j = await res.json().catch(() => ({}));
        if (res.ok && j.url) { track('Ir a pagar', { piezas: lines.reduce((n, l) => n + l.qty, 0) }); location.href = j.url; return; }
        if (res.status === 409 && j.whatsapp) {
          const u = wa(orderText()); track('Pedido por WhatsApp', { piezas: lines.reduce((n, l) => n + l.qty, 0) });
          note(j.error); if (u) open(u, '_blank', 'noopener');
          btn.disabled = false; btn.textContent = 'Pedir por WhatsApp'; return;
        }
        note(j.error || 'No pudimos abrir el pago. Inténtalo otra vez o pídelo por WhatsApp.');
      } catch (err) { note('No pudimos conectar con el pago. Inténtalo otra vez o pídelo por WhatsApp.'); }
      btn.disabled = false; btn.textContent = 'Ir a pagar';
    });
  }
  if (drawer && $('[data-cp]', drawer)) {
    const inp = $('[data-cp]', drawer);
    inp.value = get('lm_cp', '');
    const go = () => { const v = inp.value.replace(/\D/g, '').slice(0, 5); if (v !== inp.value) inp.value = v; if (v.length !== 5) { $('[data-cp-out]', drawer).className = 'cpq-o bad'; $('[data-cp-out]', drawer).textContent = 'Escribe tu código postal de 5 dígitos.'; return; } set('lm_cp', v); shipQ = null; quoteShip(); };
    inp.addEventListener('input', () => { const c = inp.value.replace(/\D/g, '').slice(0, 5); if (c !== inp.value) inp.value = c; if (inp.value.length === 5 && inp.value !== get('lm_cp', '')) go(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    $('[data-cp-go]', drawer).addEventListener('click', go);
  }
  /* códigos de descuento (el servidor los vuelve a validar al cobrar) */
  const CODES = { BIENVENIDO10: 10 };
  if (drawer) {
    $('[data-code-form]', drawer).addEventListener('submit', (e) => { e.preventDefault(); const v = e.currentTarget.code.value.trim().toUpperCase(); if (CODES[v]) { set('lm_code', v); note(''); render(); } else note('Ese código no existe o ya no está activo.'); });
    $('[data-code-rm]', drawer).addEventListener('click', () => { set('lm_code', ''); render(); });
  }
  addEventListener('lm:code', render);
  render();
  /* armador de kits: precio estimado con los precios de referencia de config.js y pedido por WhatsApp */
  $$('[data-kit]').forEach((f) => {
    const K = LM.kit || {}, B = K.botellas || {}, name = { espadin: 'Espadín', cuishe: 'Cuishé' };
    const read = () => {
      const nb = f.nb.value === '2' ? 2 : 1, q = Math.max(1, Math.min(500, parseInt(f.qty.value, 10) || 1));
      const items = [[`Botella de ${name[f.b1.value]} 750 ml`, B[f.b1.value] || 0]];
      if (nb === 2) items.push([`Botella de ${name[f.b2.value]} 750 ml`, B[f.b2.value] || 0]);
      if (f.mezcaleros.checked) items.push(['Par de mezcaleros pintados a mano', K.mezcaleros || 0]);
      if (f.plato.checked) items.push(['Platito para naranja y sal', K.plato || 0]);
      items.push([f.grabado.value === 'texto' ? 'Caja de madera grabada con tu texto' : 'Caja de madera grabada con el logo', (K.caja || 0) + (f.grabado.value === 'texto' ? (K.grabado || 0) : 0)]);
      const each = items.reduce((t, i) => t + i[1], 0);
      return { nb, q, items, each, total: each * q, texto: f.texto.value.trim() };
    };
    const upd = () => {
      const k = read();
      $('[data-b2]', f).hidden = k.nb !== 2;
      $('[data-kit-txt]', f).hidden = f.grabado.value !== 'texto';
      $('[data-kit-cnt]', f).textContent = `${f.texto.value.length}/40`;
      $('[data-kit-lines]', f).innerHTML = k.items.map(([t, p]) => `<li><span>${esc(t)}</span><span>${money(p)}</span></li>`).join('');
      $('[data-kit-each]', f).textContent = money(k.each);
      $('[data-kit-allrow]', f).hidden = k.q < 2; $('[data-kit-all]', f).textContent = money(k.total);
      f.qty.value = k.q;
    };
    f.addEventListener('input', upd); f.addEventListener('change', upd);
    $$('[data-kq]', f).forEach((b) => b.addEventListener('click', () => { f.qty.value = (parseInt(f.qty.value, 10) || 1) + Number(b.dataset.kq); upd(); }));
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const k = read(), err = $('[data-kit-err]', f);
      if (f.grabado.value === 'texto' && !k.texto) { err.hidden = false; err.textContent = 'Escribe el texto que quieres grabar en la caja.'; f.texto.focus(); return; }
      err.hidden = true;
      const msg = `Quihubo, quiero ${k.q > 1 ? k.q + ' kits' : 'un kit'} de regalo de Los Muertos Mezcal:\n` + k.items.map(([t]) => '- ' + t).join('\n') + (f.grabado.value === 'texto' ? `\nTexto para grabar: "${k.texto}"` : '') + `\nEstimado: ${money(k.each)} por kit` + (k.q > 1 ? ` · ${money(k.total)} total` : '') + (get('lm_cp', '') ? `\nCódigo postal: ${get('lm_cp', '')}` : '');
      const u = wa(msg); track('Kit por WhatsApp', { kits: k.q, botellas: k.nb });
      if (u) open(u, '_blank', 'noopener'); else { err.hidden = false; err.textContent = 'Todavía no configuramos el WhatsApp de la tienda.'; }
    });
    upd();
  });
  /* simulador de envío en la página de envíos */
  $$('[data-ship-sim]').forEach((f) => f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = $('[data-ss-out]', f), cp = f.cp.value.replace(/\D/g, '').slice(0, 5), [id, qty] = f.p.value.split(':');
    if (cp.length !== 5) { out.className = 'ssim-o bad'; out.textContent = 'Escribe un código postal de 5 dígitos.'; f.cp.focus(); return; }
    out.className = 'ssim-o'; out.textContent = 'Calculando…';
    try {
      const r = await fetch('/api/envio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cp, items: [{ id, qty: Number(qty) }] }) });
      const j = await r.json().catch(() => ({}));
      out.className = 'ssim-o ' + (j.ok && !j.blocked ? 'good' : 'bad');
      out.textContent = (j.message || j.error || 'No pudimos calcularlo.') + (j.ok && !j.blocked && j.left > 0 ? ` Agrega ${money(j.left)} más y te sale gratis.` : '');
      if (j.ok) set('lm_cp', cp);
    } catch (er) { out.className = 'ssim-o bad'; out.textContent = 'No pudimos calcularlo en este momento. Escríbenos y te lo confirmamos.'; }
  }));

  /* personalizador de cerámica: vista previa en vivo, en 3D si el navegador puede */
  const BASE_URL = (document.currentScript && document.currentScript.src) || location.href;
  $$('[data-pz]').forEach((pz) => {
    const f = $('form', pz), err = $('[data-pz-err]', pz);
    const t = (k) => $(`[data-v="${k}"]`, pz);
    const def = { l1: 'Tu nombre', l2: 'Tu dedicatoria', l3: String(new Date().getFullYear()) };
    let api = null, mod = null, raw = null;
    const mode = () => (f.mode && f.mode.value) || 'texto';
    const upd = () => {
      const pp = $('[data-pz-price]', pz); if (pp && P.ceramica.variants) pp.textContent = money(P.ceramica.variants[f.mezcal && f.mezcal.value === 'cuishe' ? 'cuishe' : 'espadin']);
      const color = f.color.value, m = mode();
      pz.dataset.color = color; pz.dataset.mode = m; const cn = $('[data-pz-colorname]', pz); if (cn) cn.textContent = color === 'negra' ? 'Negra con blanco' : 'Blanca con azul';
      ['l1', 'l2', 'l3'].forEach((k) => { const v = f[k].value.trim(); t(k).textContent = v || def[k]; t(k).style.opacity = v ? 1 : .45; const c = $(`[data-cnt="${k}"]`, pz); if (c) c.textContent = `${f[k].value.length}/${f[k].maxLength}`; });
      const l1 = f.l1.value.trim().length; t('l1').setAttribute('font-size', l1 > 16 ? 19 : l1 > 11 ? 22 : 26);
      $$('[data-only]', pz).forEach((b) => { b.hidden = b.dataset.only !== m; });
      if (api) api.set({ color, mode: m, l1: f.l1.value.trim(), l2: f.l2.value.trim(), l3: f.l3.value.trim(), logo: m === 'logo' && raw && mod ? mod.inkify(raw, color === 'negra' ? '#ECE7DE' : '#16298A') : null });
    };
    f.addEventListener('input', upd); f.addEventListener('change', upd);
    const file = $('[data-logo-file]', pz);
    if (file) file.addEventListener('change', () => {
      const fl = file.files && file.files[0]; if (!fl) return;
      if (fl.size > 5e6) { err.hidden = false; err.textContent = 'Tu logo pesa mucho. Usa uno de menos de 5 MB.'; return; }
      const img = new Image(); img.onload = () => { raw = img; err.hidden = true; const nm = $('[data-logo-name]', pz); if (nm) nm.textContent = fl.name; upd(); api && api.face('front'); }; img.src = URL.createObjectURL(fl);
    });
    const box = $('[data-3d]', pz);
    /* El 3D pesa (librería de ~690 KB y mucho trabajo del procesador). Se carga solo cuando la sección se acerca
       a la pantalla, o cuando la persona toca la vista previa. Mientras, se ve la ilustración ligera. */
    let started = false;
    const load3d = () => {
      if (started || !box) return; started = true; pz.classList.add('loading3d');
      import(new URL('flask3d.js', BASE_URL).href).then((m) => { mod = m; return m.mount(box); }).then((a) => { api = a; pz.classList.add('has3d'); pz.classList.remove('loading3d'); upd(); })
        .catch(() => { pz.classList.add('no3d'); pz.classList.remove('loading3d'); });
    };
    const idle = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
    if (box) {
      const io3 = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io3.disconnect(); idle(load3d); } }, { rootMargin: '0px 0px 150px 0px', threshold: 0.12 });
      const arm = () => io3.observe(pz);
      /* no competir con el preloader ni el filtro de edad */
      const ready = () => !document.getElementById('ldr') && !(document.getElementById('gate') && !document.getElementById('gate').hidden);
      if (ready()) arm(); else { const t = setInterval(() => { if (ready()) { clearInterval(t); arm(); } }, 400); }
      ['pointerdown', 'focusin'].forEach((ev) => pz.addEventListener(ev, load3d, { once: true, passive: true }));
    }
    $$('[data-face]', pz).forEach((b) => b.addEventListener('click', () => api && api.face(b.dataset.face)));
    upd();
    /* pestañas: una botella / paquete para eventos */
    const tabs = $$('[data-pz-tab]', pz.parentElement), q = $('[data-quote]', pz), qok = $('[data-q-ok]', pz), qerr = $('[data-q-err]', pz);
    const setTab = (v) => { pz.dataset.tab = v; tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.pzTab === v))); f.hidden = v !== 'uno'; if (q) q.hidden = v !== 'evento'; if (qok) qok.hidden = true; };
    tabs.forEach((b) => b.addEventListener('click', () => setTab(b.dataset.pzTab)));
    if (location.hash === '#cotizar') setTab('evento');
    /* tipo de cotización: con "kit" se ocultan color y frente (son de la cerámica) y cambia la pregunta de cantidad */
    const setTipo = (t) => { if (!q) return; const kit = t === 'kit'; $$('[data-cer-only]', q).forEach((x) => { x.hidden = kit; }); const l = $('[data-qty-l]', q); if (l) l.textContent = kit ? '¿Cuántos kits?' : '¿Cuántas botellas?'; let n = 0; $$('fieldset', q).forEach((fs) => { const bb = $('legend b', fs); if (bb && !fs.hidden) bb.textContent = ++n; }); const r = q.querySelector(`input[name=qtipo][value=${kit ? 'kit' : 'ceramica'}]`); if (r) r.checked = true; };
    $$('[data-kit-link]').forEach((a) => a.addEventListener('click', (e) => { const kb = document.getElementById('kits'); e.preventDefault(); if (kb) return kb.scrollIntoView({ behavior: 'smooth', block: 'start' }); setTab('evento'); setTipo('kit'); document.getElementById('cotizar').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    if (q) {
      q.addEventListener('change', (e) => { if (e.target.name === 'qtipo') setTipo(e.target.value); if (e.target.name === 'qcolor') { f.color.value = e.target.value === 'negra' ? 'negra' : 'blanca'; upd(); } });
      q.addEventListener('submit', async (e) => {
        e.preventDefault(); qerr.hidden = true;
        const d = Object.fromEntries(new FormData(q).entries());
        if (!d.name.trim()) { qerr.hidden = false; qerr.textContent = 'Escribe tu nombre.'; q.elements['name'].focus(); return; }
        if ((d.phone || '').replace(/\D/g, '').length < 10) { qerr.hidden = false; qerr.textContent = 'Escribe tu WhatsApp a 10 dígitos para mandarte la cotización.'; q.elements['phone'].focus(); return; }
        const btn = $('button[type=submit]', q); btn.disabled = true;
        try {
          const r = await fetch('/api/cotizacion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.error || 'x');
          q.hidden = true; qok.hidden = false; q.reset();
        } catch (er) {
          const wa = window.LM && LM.whatsapp;
          qerr.hidden = false;
          qerr.textContent = wa ? 'No pudimos mandarla desde aquí. Te abrimos WhatsApp con tu solicitud lista.' : 'No pudimos mandar tu solicitud en este momento. Intenta de nuevo en unos minutos.';
          if (wa) open(`https://wa.me/${wa}?text=${encodeURIComponent(`Hola, quiero cotizar ${d.qtipo === 'kit' ? d.qty + ' kits personalizados' : d.qty + ' botellas de cerámica (' + d.qcolor + ', ' + d.qmode + ')'} para ${d.occ}${d.date ? ' el ' + d.date : ''}. Soy ${d.name}${d.company ? ' de ' + d.company : ''}. ${d.msg || ''}`)}`, '_blank', 'noopener');
        } finally { btn.disabled = false; }
      });
      if (qok) $('[data-q-again]', qok).addEventListener('click', () => setTab('evento'));
    }
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const m = mode();
      if (m === 'texto' && !f.l1.value.trim()) { err.hidden = false; err.textContent = 'Escribe al menos un nombre o una palabra principal.'; f.l1.focus(); return; }
      if (m === 'logo' && !raw) { err.hidden = false; err.textContent = 'Sube tu logo para verlo en la botella.'; return; }
      err.hidden = true;
      add('ceramica', 1, { mezcal: f.mezcal && f.mezcal.value === 'cuishe' ? 'cuishe' : 'espadin', color: f.color.value, l1: m === 'logo' ? 'Con tu logo (1 tinta)' : f.l1.value.trim(), l2: f.l2.value.trim(), l3: m === 'logo' ? '' : f.l3.value.trim(), nota: (m === 'logo' ? 'Logo: te lo pedimos en alta por WhatsApp. ' : '') + (f.nota ? f.nota.value.trim() : '') });
      openCart();
    });
  });
}
