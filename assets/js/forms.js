/* forms: newsletter y concurso Expedientes. */
{
  const { $, $$, esc } = window.LMU;
  const send = async (form, url, ok, out, wa) => {
    const LM = window.LM || {};
    const btn = $('button[type=submit]', form); btn.disabled = true;
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
      const j = await res.json().catch(() => ({})); out.hidden = false;
      if (res.ok) { out.className = 'msg ok'; out.innerHTML = ok(j); form.reset(); }
      else if (res.status === 503 && wa && LM.whatsapp) {
        /* mientras la base de datos no esté conectada, lo mandamos por WhatsApp en lugar de mostrar un error */
        out.className = 'msg ok'; out.textContent = 'Por ahora esto lo recibimos por WhatsApp. ';
        const a = document.createElement('a'); a.href = `https://wa.me/${LM.whatsapp}?text=${encodeURIComponent(wa(Object.fromEntries(new FormData(form).entries())).slice(0, 1800))}`;
        a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Mandarlo por WhatsApp 👉'; a.style.fontWeight = '600'; a.style.textDecoration = 'underline'; out.appendChild(a);
      } else { out.className = 'msg err'; out.textContent = j.error || 'Algo falló. Inténtalo otra vez.'; }
    } catch (e) { out.hidden = false; out.className = 'msg err'; out.textContent = 'Se fue la conexión. Inténtalo otra vez.'; }
    btn.disabled = false;
  };
  $$('form[data-nl]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); send(f, '/api/subscribe', () => 'Listo, ya quedaste. Te avisamos cuando salga lote nuevo.', f.parentElement.querySelector('[data-out]'), (d) => `Hola, quiero que me avisen cuando salga lote nuevo de Los Muertos Mezcal. Mi correo: ${d.email || ''}`); }));
  const ex = $('#expediente');
  if (ex) {
    const ok = $('[name=adulto]', ex), b = $('button[type=submit]', ex);
    const chk = () => { b.disabled = !ok.checked; }; ok.addEventListener('change', chk); chk();
    ex.addEventListener('submit', (e) => { e.preventDefault(); send(ex, '/api/expediente', (j) => `Expediente recibido. Tu folio es <strong>${esc(j.folio || '')}</strong>. Si tu historia sale elegida, te escribimos.`, $('[data-out]', ex), (d) => `Hola, quiero mandar mi historia para Expedientes.\nSoy ${d.nombre || ''}, de ${d.ciudad || ''}.${d.anonimo === 'si' ? ' Quiero que sea anónima.' : ''}\n\n${d.historia || ''}`); });
  }

  /* reseñas: abrir formulario, enviar, filtrar y leer completa */
  const dlg = $('[data-rev-dialog]');
  if (dlg) {
    $$('[data-rev-open]').forEach((b) => b.addEventListener('click', () => { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); }));
    $$('[data-rev-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    const rf = $('[data-rev-form]', dlg);
    /* liga directa para pedir reseña por WhatsApp: losmuertosmezcal.mx/?resena=negra */
    const rq = new URLSearchParams(location.search).get('resena');
    if (rq !== null) { const sel = $('select[name=pid]', dlg); if (sel && ['blanca', 'negra', 'ceramica'].includes(rq)) sel.value = rq; setTimeout(() => { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); }, 900); }
    rf.addEventListener('submit', (e) => { e.preventDefault(); if (!rf.name.value.trim() || rf.text.value.trim().length < 10) { const o = $('[data-out]', rf); o.hidden = false; o.className = 'msg err'; o.textContent = 'Escribe tu nombre y al menos una frase.'; return; } send(rf, '/api/review', () => '¡Gracias! La revisamos y la publicamos pronto.', $('[data-out]', rf), (d) => `Hola, les dejo mi reseña de ${({ blanca: 'Etiqueta Blanca', negra: 'Etiqueta Negra', ceramica: 'la cerámica' })[d.pid] || 'Los Muertos Mezcal'} (${d.stars || 5} de 5).\n${d.title ? d.title + '\n' : ''}${d.text || ''}\n${d.name || ''}`); });
  }
  $$('[data-rf]').forEach((b, _, all) => b.addEventListener('click', () => {
    all.forEach((x) => x.setAttribute('aria-selected', x === b)); const v = b.dataset.rf;
    $$('.rcards .rc').forEach((c) => { c.hidden = v !== 'all' && c.dataset.rp !== v; });
  }));
  $$('[data-more]').forEach((b) => b.addEventListener('click', () => { const c = b.closest('.rc'); c.classList.toggle('open'); b.textContent = c.classList.contains('open') ? 'Ver menos' : 'Leer completa'; }));
}

/* Reseñas aprobadas desde el panel: se suman a las de la tienda anterior, sin tocar el código */
(() => {
  const wrap = document.querySelector('.rcards[data-ugc]'); if (!wrap) return;
  const NAME = { blanca: 'Etiqueta Blanca · Cuishé', negra: 'Etiqueta Negra · Espadín', ceramica: 'Cerámica pintada a mano' };
  const starsEl = (v, cls) => { const s = document.createElement('span'); s.className = cls || 'stars'; s.setAttribute('role', 'img'); s.setAttribute('aria-label', `${v.toFixed(1)} de 5 estrellas`); for (let i = 0; i < 5; i++) { const x = document.createElement('i'); x.style.setProperty('--f', `${Math.round(Math.max(0, Math.min(1, v - i)) * 100)}%`); s.appendChild(x); } return s; };
  const card = (r) => {
    const a = document.createElement('article'); a.className = 'rc'; a.dataset.rp = r.product; a.appendChild(starsEl(r.stars));
    const h = document.createElement('h3'); h.textContent = r.title || ''; a.appendChild(h);
    const p = document.createElement('p'); p.className = 'rt'; p.textContent = r.body; a.appendChild(p);
    const w = document.createElement('p'); w.className = 'rw'; const b = document.createElement('b'); b.textContent = r.name; const s1 = document.createElement('span'); s1.textContent = NAME[r.product] || ''; const s2 = document.createElement('span'); s2.className = 'ver2'; s2.textContent = 'Reseña de cliente';
    w.append(b, s1, s2); a.appendChild(w); return a;
  };
  fetch('/api/resenas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.json()).then((j) => {
    const rs = (j && j.resenas) || []; if (!rs.length) return;
    const n0 = [...wrap.children].filter((c) => !c.hasAttribute('aria-hidden')).length;
    rs.slice().reverse().forEach((r) => {
      const c = card(r); wrap.insertBefore(c, wrap.firstChild);
      const k = card(r); k.setAttribute('aria-hidden', 'true'); const ref = wrap.children[n0 + 1] || null; wrap.insertBefore(k, ref);
    });
    /* recalcula la calificación con las nuevas reseñas */
    const sc = document.querySelector('.score'); if (!sc) return;
    const lis = [...sc.querySelectorAll('.dist li')], cnt = {}; lis.forEach((li, i) => { cnt[5 - i] = Number(li.lastElementChild.textContent) || 0; });
    rs.forEach((r) => { cnt[r.stars] = (cnt[r.stars] || 0) + 1; });
    const n = Object.values(cnt).reduce((a, b) => a + b, 0), avg = n ? Object.keys(cnt).reduce((a, k) => a + k * cnt[k], 0) / n : 0;
    const big = sc.querySelector('.big'); if (big) big.textContent = avg.toFixed(1);
    const st = sc.querySelector('.stars'); if (st) st.replaceWith(starsEl(avg, 'stars lg'));
    const lab = sc.querySelector('.dim.small'); if (lab) lab.textContent = `${n} reseñas`;
    lis.forEach((li, i) => { const k = 5 - i; li.querySelector('b').style.width = `${n ? Math.round(cnt[k] / n * 100) : 0}%`; li.lastElementChild.textContent = cnt[k]; });
  }).catch(() => {});
})();
