/* Asistente de compra.
   Dos motores que trabajan juntos:
   1) Guiado: botones con respuestas fijas para elegir, agregar y pagar. Siempre funciona, aunque no haya internet hacia la IA.
   2) Preguntas abiertas: se mandan a /api/asistente (Claude). Si la IA no está disponible, contesta el motor de reglas.
   Precios y nombres salen de config.js. La conversación se conserva al cambiar de página durante la visita. */
(() => {
  const { $, $$, LM, esc, money, track } = window.LMU;
  const root = $('[data-asst]'); if (!root) return;
  const panel = $('.asst-p', root), log = $('.asst-log', root), quick = $('.asst-q', root), form = $('.asst-in', root), fab = $('.asst-fab', root), input = $('input', form);
  const P = LM.products || {};
  const cart = () => window.LMU.cart;
  const KEY = 'lm_asst_v2';
  let state = { log: [], hist: [], ai: true };
  try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.log)) state = Object.assign(state, s); } catch (e) {}
  const save = () => { try { state.log = state.log.slice(-40); state.hist = state.hist.slice(-12); sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  let busy = false;

  /* ---------- pintar mensajes ---------- */
  const scroll = () => requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  const paint = (html, who, animate = true) => {
    const m = document.createElement('div'); m.className = 'am ' + who + (animate ? '' : ' in'); m.innerHTML = html; log.appendChild(m);
    if (animate) requestAnimationFrame(() => m.classList.add('in'));
    bindCard(m); scroll(); return m;
  };
  const say = (html, who = 'bot', plain) => {
    paint(html, who); state.log.push({ who, html });
    state.hist.push({ role: who === 'me' ? 'user' : 'assistant', content: plain || html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() });
    save();
  };
  const typing = () => { const t = document.createElement('div'); t.className = 'am bot dots'; t.setAttribute('aria-label', 'Escribiendo'); t.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(t); scroll(); return t; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const bot = async (lines, opts) => {
    busy = true; quick.innerHTML = '';
    for (const l of [].concat(lines)) { const t = typing(); await wait(Math.min(850, 260 + l.replace(/<[^>]+>/g, '').length * 5)); t.remove(); say(l); }
    busy = false; options(opts || base());
  };
  /* opciones: [texto, función] o texto suelto (se manda como pregunta) */
  const options = (opts) => {
    quick.innerHTML = '';
    opts.forEach((o) => {
      const [label, fn] = Array.isArray(o) ? o : [o, () => ask(o, true)];
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.addEventListener('click', () => { if (busy) return; say(esc(label), 'me', label); fn(); });
      quick.appendChild(b);
    });
    state.opts = opts.map((o) => (Array.isArray(o) ? o[0] : o)); save();
  };
  const base = () => {
    const n = cart() ? cart().count() : 0;
    return n ? [[`Pagar mi carrito (${n})`, pagar], ['Ayúdame a elegir', inicio], ['Tengo una duda', dudas]] : [['Ayúdame a elegir', inicio], ['Tengo una duda', dudas], ['Hablar con una persona', persona]];
  };

  /* tarjeta de producto con botón propio */
  const IMG = (() => { const s = $('script[src*="asst.js"]'); return s ? s.src.replace(/js\/asst\.js.*$/, 'img/ph/t/') : '/assets/img/ph/t/'; })();
  const pcard = (id) => {
    const p = P[id]; if (!p) return '';
    const img = { blanca: 'card-blanca', negra: 'card-negra', ceramica: 'card-cer' }[id];
    const cta = id === 'ceramica' ? `<button type="button" data-act="personalizar">Personalizar</button>` : `<button type="button" data-act="agregar" data-id="${id}">Agregar · ${money(p.price)}</button>`;
    const link = id === 'ceramica' ? '/ceramica' : `/etiqueta-${id}`;
    return `<div class="acard"><img src="${IMG + img}.webp" alt="" loading="lazy"><div><b>${esc(p.name)}</b><span>${esc(p.sub)}</span><span class="pr">${p.from ? 'Desde ' : ''}${money(p.price)}</span><span class="ac">${cta}<a href="${link}">Ver detalles</a></span></div></div>`;
  };
  const bindCard = (m) => $$('[data-act]', m).forEach((b) => b.addEventListener('click', () => {
    if (busy) return;
    if (b.dataset.act === 'agregar') { say(esc(`Agregar ${P[b.dataset.id].name}`), 'me'); addTo(b.dataset.id); }
    else { say('Quiero personalizarla', 'me'); personalizar(); }
  }));

  /* ---------- flujo guiado ---------- */
  const inicio = () => bot('¿Para qué lo quieres?', [
    ['Para regalar', regalo], ['Para mí', paraMi], ['Para la ofrenda', ofrenda], ['Evento o empresa', evento]]);
  const regalo = () => bot('Buen detalle. ¿Qué tipo de regalo?', [
    ['Un kit de regalo', kits],
    ['Que lleve su nombre', () => recomendar('ceramica', 'La botella de cerámica se pinta a mano con su nombre, una frase y una fecha. Antes de pintarla te mandamos una prueba para que la apruebes.')],
    ['Una botella especial', () => recomendar('blanca', 'La Etiqueta Blanca es Cuishé, un maguey que tarda más en madurar. Es la que elegimos para ocasiones especiales.')],
    ['Algo clásico que no falla', () => recomendar('negra', 'La Etiqueta Negra es Espadín: equilibrada y fácil de disfrutar, aunque no sepa mucho de mezcal.')]]);
  const paraMi = () => bot('¿Qué tanto conoces el mezcal?', [
    ['Apenas empiezo', () => recomendar('negra', 'Empieza con la Etiqueta Negra, de Espadín. Es la más fácil de disfrutar.')],
    ['Ya sé de mezcal', () => recomendar('blanca', 'Prueba la Etiqueta Blanca, de Cuishé: más herbal y mineral.')],
    ['Quiero probar las dos', () => { cart() && cart().add('negra', 1); addTo('blanca', 1, 'Listo, agregué una Etiqueta Negra y una Etiqueta Blanca.'); }]]);
  const ofrenda = () => bot('Recordarlos con un brindis es justo el origen de la marca. Hay dos formas:', [
    ['Una botella para el altar', () => recomendar('negra', 'La Etiqueta Negra es la que hicimos por los que se adelantaron.')],
    ['Una botella con su nombre', () => recomendar('ceramica', 'La cerámica con su nombre y sus fechas se queda en el altar año con año.')]]);
  const evento = () => bot(['Para eventos, bodas y regalos de empresa hacemos paquetes de botellas de cerámica con tu logo o con el nombre de cada invitado.', 'Llena la solicitud y te mandamos la cotización sin compromiso.'], [
    ['Ir a la cotización', cotizar], ['Mejor una sola botella', regalo]]);
  const dudas = () => bot('Claro. ¿Qué te gustaría saber?', [
    ['¿Es seguro pagar aquí?', () => respuesta('Sí. Pagas con tarjeta de crédito o débito en una página de pago segura. Nosotros nunca vemos los datos de tu tarjeta.')],
    ['¿Cuánto cuesta el envío?', () => respuesta(`Enviamos a todo México por paquetería. Es gratis en compras desde ${money(LM.freeShipFrom || 1250)}; abajo de eso, el costo depende de tu código postal.`)],
    ['¿Cuál es la diferencia?', () => respuesta(`Las dos son de 750 ml y 40% Alc. Vol. La Negra es Espadín (${money(P.negra.price)}): equilibrada y para compartir. La Blanca es Cuishé (${money(P.blanca.price)}): más escasa y herbal.`)],
    ['¿Y si llega roto?', () => respuesta('Mándanos una foto por WhatsApp en cuanto lo recibas y lo resolvemos contigo.')]]);
  const respuesta = (t) => bot(t, [['Otra duda', dudas], ['Ayúdame a elegir', inicio], ['Hablar con una persona', persona]]);
  const persona = () => {
    const n = LM.whatsapp;
    if (n) bot(`Te atiende una persona por WhatsApp: <a class="ul" href="https://wa.me/${n}?text=${encodeURIComponent('Hola, vengo de la tienda de Los Muertos Mezcal y tengo una pregunta.')}" target="_blank" rel="noopener">abrir WhatsApp</a>.`);
    else if (LM.links && LM.links.instagram) bot(`Escríbenos por <a class="ul" href="${LM.links.instagram}" target="_blank" rel="noopener">Instagram</a> y te contesta una persona. Mientras, aquí sigo.`);
    else bot('Muy pronto podrás escribirnos por WhatsApp. Mientras, revisa las <a class="ul" href="/#ayuda">preguntas frecuentes</a> o pregúntame aquí.');
  };
  const recomendar = (id, why) => bot(why ? [why, pcard(id)] : [pcard(id)], id === 'ceramica'
    ? [['Personalizarla ahora', personalizar], ['Ver otra opción', inicio]]
    : [['Ver otra opción', inicio], ['Tengo una duda', dudas]]);
  const addTo = (id, qty = 1, msg) => {
    if (!cart() || !P[id]) return persona();
    cart().add(id, qty);
    bot([msg || `Listo, agregué ${qty > 1 ? qty + ' botellas de ' : ''}${P[id].name} a tu carrito.`, '¿Pagamos o agregas algo más?'], [['Ir a pagar', pagar], ['Agregar otra botella', inicio], ['Seguir viendo', cerrar]]);
  };
  const pagar = async () => {
    await bot(['Te abro el carrito. Revisa tus botellas y toca <b>Pagar</b>.', 'En la página de pago pones tu dirección de entrega y pagas con tarjeta. Al terminar regresas aquí con tu número de pedido.']);
    cerrar(); cart() && cart().open();
  };
  const go = (id, url) => { cerrar(); const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); else location.href = url; };
  const personalizar = () => go('ceramica', '/ceramica#ceramica');
  const cotizar = (kit) => { cerrar(); const k = kit === true && $('[data-kit-link]'); if (k) return k.click(); const t = $('[data-pz-tab=evento]'); if (t) { t.click(); document.getElementById('cotizar').scrollIntoView({ behavior: 'smooth', block: 'start' }); } else location.href = kit === true ? '/#kits' : '/ceramica#cotizar'; };
  const kits = () => bot(['Armamos kits de regalo: caja de madera grabada con tu mezcal, mezcaleros de barro pintados a mano y platito para la naranja y la sal.', 'Se cotizan por WhatsApp porque cada uno varía: 1 o 2 botellas, con o sin mezcaleros. Uno con Espadín, mezcaleros y platito sale en unos $1,400.'], [['Cotizar mi kit', () => cotizar(true)], ['Mejor una botella', regalo]]);

  /* ---------- reglas para cuando no hay IA ---------- */
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const RULES = [
    [/menor|tengo 1[0-7]\b|soy menor/, () => respuesta('Solo vendemos a mayores de edad. Gracias por entenderlo.')],
    [/envio|llega|tarda|entrega|paqueteria|cp\b|codigo postal|domicilio/, () => respuesta(`Enviamos a todo México por paquetería. Es gratis en compras desde ${money(LM.freeShipFrom || 1250)}; abajo de eso, el costo depende de tu código postal. Las botellas salen cuando se confirma tu pago; la cerámica tarda más porque se pinta a mano.`)],
    [/precio|cuanto cuesta|cuanto sale|costo|vale|barat|caro/, () => respuesta(`La Etiqueta Negra cuesta ${money(P.negra.price)}, la Blanca ${money(P.blanca.price)} y la cerámica personalizada ${money(P.ceramica.variants ? P.ceramica.variants.espadin : P.ceramica.price)} con Espadín o ${money(P.ceramica.variants ? P.ceramica.variants.cuishe : P.ceramica.price)} con Cuishé.`)],
    [/roto|rompi|danad|quebr/, () => respuesta('Mándanos una foto por WhatsApp en cuanto lo recibas y lo resolvemos contigo.')],
    [/oxxo|efectivo|transfer|deposito/, () => respuesta('En línea se paga con tarjeta de crédito o débito. Si prefieres otra forma de pago, escríbenos por WhatsApp y lo vemos contigo.')],
    [/seguro|tarjeta|pago|pagar|mercado/, () => respuesta('Pagas con tarjeta de crédito o débito en una página de pago segura. Nosotros nunca vemos los datos de tu tarjeta.')],
    [/carrito|comprar ya|checkout/, pagar],
    [/ceramica|nombre|dedicatoria|personaliz|grabad|talavera/, () => recomendar('ceramica', 'La botella de cerámica se pinta a mano con su nombre, una frase y una fecha.')],
    [/kit|canasta|caja de regalo|arcon/, kits],
    [/empresa|evento|boda|logo|paquete|mayoreo|cotiza|invitad|xv|bautizo/, evento],
    [/regal|cumple|aniversario|papa|mama|jefe|amig/, regalo],
    [/ofrenda|altar|muert|recordar|difunt/, ofrenda],
    [/grado|alcohol|40|ml|tamano|litro/, () => respuesta('Las dos etiquetas tienen 40% Alc. Vol. y vienen en botella de 750 ml.')],
    [/diferencia|cual (es )?mejor|cual me|recomiend/, () => respuesta(`La Negra es Espadín (${money(P.negra.price)}): equilibrada, para empezar y compartir. La Blanca es Cuishé (${money(P.blanca.price)}): más herbal y escasa, para ocasiones especiales.`)],
    [/cuish|blanca|karwinski/, () => recomendar('blanca', 'La Etiqueta Blanca es Cuishé (Agave Karwinski).')],
    [/espad|negra|angustifolia/, () => recomendar('negra', 'La Etiqueta Negra es Espadín (Agave Angustifolia).')],
    [/tomar|toma|beber|naranja|sal de gusano|coctel/, () => respuesta('En copita, a temperatura ambiente y a sorbos cortos. Va muy bien con naranja y sal de gusano.')],
    [/persona|humano|whats|hablar|telefono|llamar/, persona],
    [/^(hola|buenas|buen dia|que tal|hey)/, inicio]];
  const rules = (v) => {
    const r = RULES.find(([re]) => re.test(norm(v)));
    if (r) r[1](); else bot('Esa prefiero que te la conteste una persona. O dime con qué te ayudo:', [['Ayúdame a elegir', inicio], ['Tengo una duda', dudas], ['Hablar con una persona', persona]]);
  };

  /* ---------- preguntas abiertas con IA ---------- */
  const run = (a) => {
    if (a.tipo === 'agregar' && a.producto) { cart() && cart().add(a.producto, a.cantidad || 1); track('Asistente agregó', { producto: a.producto }); }
    else if (a.tipo === 'carrito') setTimeout(() => { cerrar(); cart() && cart().open(); }, 900);
    else if (a.tipo === 'personalizar') setTimeout(personalizar, 900);
    else if (a.tipo === 'cotizar') setTimeout(() => cotizar(/kit/i.test(String(lastAsk || ''))), 900);
  };
  let lastAsk = '';
  const ask = async (v, fromChip) => {
    lastAsk = v;
    if (!fromChip) say(esc(v), 'me', v);
    if (!state.ai) return rules(v);
    busy = true; quick.innerHTML = ''; const t = typing();
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 15000);
    try {
      const items = []; try { (JSON.parse(localStorage.getItem('lm_cart2') || '[]') || []).forEach((l) => items.push({ id: l.id, qty: l.qty })); } catch (e) {}
      const res = await fetch('/api/asistente', { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: state.hist.slice(-10), cart: items, page: location.pathname }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.reply) { if ([404, 405, 501, 503].includes(res.status)) { state.ai = false; save(); } throw new Error('ia'); }
      t.remove(); busy = false;
      say(esc(j.reply));
      const acts = j.actions || [];
      acts.filter((a) => a.tipo === 'recomendar' && P[a.producto]).forEach((a) => say(pcard(a.producto)));
      acts.forEach(run);
      if (acts.some((a) => a.tipo === 'whatsapp')) return persona();
      const added = acts.find((a) => a.tipo === 'agregar' && P[a.producto]);
      options(added ? [['Ir a pagar', pagar], ...((j.options || []).slice(0, 2))] : ((j.options || []).length ? j.options : base()));
    } catch (e) {
      t.remove(); busy = false; rules(v);
    } finally { clearTimeout(timer); }
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value.trim(); if (!v || busy) return; input.value = ''; ask(v.slice(0, 300)); });

  /* ---------- abrir, cerrar, reiniciar ---------- */
  const restore = () => {
    if (!state.log.length) return false;
    log.innerHTML = ''; state.log.forEach((m) => paint(m.html, m.who, false));
    const map = { 'Ayúdame a elegir': inicio, 'Tengo una duda': dudas, 'Hablar con una persona': persona, 'Ir a pagar': pagar, 'Ir a la cotización': cotizar, 'Ver kits personalizados': kits, 'Cotizar un kit': () => cotizar(true), 'Armar mi kit': () => cotizar(true), 'Un kit de regalo': kits };
    options((state.opts || []).length ? state.opts.map((l) => (map[l] ? [l, map[l]] : /^Pagar mi carrito/.test(l) ? [l, pagar] : l)) : base());
    return true;
  };
  const hello = () => bot(['Hola. Te ayudo a elegir tu mezcal y a comprarlo en un minuto.', 'Toca una opción o pregúntame lo que quieras.'], [
    ['Para regalar', regalo], ['Para mí', paraMi], ['Para la ofrenda', ofrenda], ['Evento o empresa', evento], ['Tengo una duda', dudas]]);
  let opened = false;
  const abrir = () => {
    root.classList.add('open'); root.classList.remove('hello'); panel.hidden = false; fab.setAttribute('aria-expanded', 'true');
    try { sessionStorage.setItem('lm_asst', '1'); } catch (e) {}
    if (!opened) { opened = true; if (!restore()) hello(); track('Asistente abierto'); }
    if (matchMedia('(min-width:561px)').matches) setTimeout(() => input.focus({ preventScroll: true }), 350);
  };
  const cerrar = () => {
    root.classList.remove('open'); fab.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!root.classList.contains('open')) panel.hidden = true; }, 350);
    if (panel.contains(document.activeElement)) fab.focus({ preventScroll: true });
  };
  const reiniciar = () => { if (busy) return; state = { log: [], hist: [], ai: state.ai }; save(); log.innerHTML = ''; hello(); };
  $$('[data-asst-open]').forEach((b) => b.addEventListener('click', () => (root.classList.contains('open') && b === fab ? cerrar() : abrir())));
  $$('[data-asst-close]', root).forEach((b) => b.addEventListener('click', cerrar));
  $('[data-asst-reset]', root).addEventListener('click', reiniciar);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('open')) cerrar(); });
  /* aviso de bienvenida, una vez por visita, solo después de ver un poco la página */
  try {
    if (!sessionStorage.getItem('lm_asst')) setTimeout(() => {
      if (root.classList.contains('open') || document.body.style.overflow === 'hidden') return;
      root.classList.add('hello'); setTimeout(() => root.classList.remove('hello'), 9000);
    }, 12000);
  } catch (e) {}
  $('.asst-x', root).addEventListener('click', () => { root.classList.remove('hello'); try { sessionStorage.setItem('lm_asst', '1'); } catch (er) {} });
  window.LMU.asst = { abrir, cerrar };
})();
