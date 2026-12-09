/* forms: newsletter y concurso Expedientes. */
{
  const { $, $$, esc } = window.LMU;
  const send = async (form, url, ok, out) => {
    const btn = $('button[type=submit]', form); btn.disabled = true;
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form).entries())) });
      const j = await res.json().catch(() => ({})); out.hidden = false;
      if (res.ok) { out.className = 'msg ok'; out.innerHTML = ok(j); form.reset(); } else { out.className = 'msg err'; out.textContent = j.error || 'Algo falló. Inténtalo otra vez.'; }
    } catch (e) { out.hidden = false; out.className = 'msg err'; out.textContent = 'Se fue la conexión. Inténtalo otra vez.'; }
    btn.disabled = false;
  };
  $$('form[data-nl]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); send(f, '/api/subscribe', () => 'Listo, ya quedaste. Te avisamos cuando salga lote nuevo.', f.parentElement.querySelector('[data-out]')); }));
  const ex = $('#expediente');
  if (ex) {
    const ok = $('[name=adulto]', ex), b = $('button[type=submit]', ex);
    const chk = () => { b.disabled = !ok.checked; }; ok.addEventListener('change', chk); chk();
    ex.addEventListener('submit', (e) => { e.preventDefault(); send(ex, '/api/expediente', (j) => `Expediente recibido. Tu folio es <strong>${esc(j.folio || '')}</strong>. Si tu historia sale elegida, te escribimos.`, $('[data-out]', ex)); });
  }

  /* reseñas: abrir formulario, enviar, filtrar y leer completa */
  const dlg = $('[data-rev-dialog]');
  if (dlg) {
    $$('[data-rev-open]').forEach((b) => b.addEventListener('click', () => { dlg.showModal ? dlg.showModal() : dlg.setAttribute('open', ''); }));
    $$('[data-rev-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    const rf = $('[data-rev-form]', dlg);
    rf.addEventListener('submit', (e) => { e.preventDefault(); if (!rf.name.value.trim() || rf.text.value.trim().length < 10) { const o = $('[data-out]', rf); o.hidden = false; o.className = 'msg err'; o.textContent = 'Escribe tu nombre y al menos una frase.'; return; } send(rf, '/api/review', () => '¡Gracias! La revisamos y la publicamos pronto.', $('[data-out]', rf)); });
  }
  $$('[data-rf]').forEach((b, _, all) => b.addEventListener('click', () => {
    all.forEach((x) => x.setAttribute('aria-selected', x === b)); const v = b.dataset.rf;
    $$('.rcards .rc').forEach((c) => { c.hidden = v !== 'all' && c.dataset.rp !== v; });
  }));
  $$('[data-more]').forEach((b) => b.addEventListener('click', () => { const c = b.closest('.rc'); c.classList.toggle('open'); b.textContent = c.classList.contains('open') ? 'Ver menos' : 'Leer completa'; }));
}
