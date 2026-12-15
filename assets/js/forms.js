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
    rf.addEventListener('submit', (e) => { e.preventDefault(); if (!rf.name.value.trim() || rf.text.value.trim().length < 10) { const o = $('[data-out]', rf); o.hidden = false; o.className = 'msg err'; o.textContent = 'Escribe tu nombre y al menos una frase.'; return; } send(rf, '/api/review', () => '¡Gracias! La revisamos y la publicamos pronto.', $('[data-out]', rf), (d) => `Hola, les dejo mi reseña de ${({ blanca: 'Etiqueta Blanca', negra: 'Etiqueta Negra', ceramica: 'la cerámica' })[d.pid] || 'Los Muertos Mezcal'} (${d.stars || 5} de 5).\n${d.title ? d.title + '\n' : ''}${d.text || ''}\n${d.name || ''}`); });
  }
  $$('[data-rf]').forEach((b, _, all) => b.addEventListener('click', () => {
    all.forEach((x) => x.setAttribute('aria-selected', x === b)); const v = b.dataset.rf;
    $$('.rcards .rc').forEach((c) => { c.hidden = v !== 'all' && c.dataset.rp !== v; });
  }));
  $$('[data-more]').forEach((b) => b.addEventListener('click', () => { const c = b.closest('.rc'); c.classList.toggle('open'); b.textContent = c.classList.contains('open') ? 'Ver menos' : 'Leer completa'; }));
}
