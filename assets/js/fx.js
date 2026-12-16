/* fx v7: interacciones. Slider Vida/Muerte, inclinación de tarjetas, ocasiones, ideas para la cerámica,
   carrusel del proceso, preguntas que se abren suave, manifiesto palabra por palabra y linterna. */
{
  const { $, $$, esc, calm } = window.LMU;
  const fine = matchMedia('(pointer:fine)').matches;

  /* luz que sigue al cursor y linterna */
  $$('[data-spot]').forEach((el) => el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--x', (e.clientX - r.left) + 'px'); el.style.setProperty('--y', (e.clientY - r.top) + 'px'); }));
  $$('.evym').forEach((ev) => ev.addEventListener('pointermove', (e) => { const r = ev.getBoundingClientRect(); ev.style.setProperty('--mx', (e.clientX - r.left) + 'px'); ev.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));

  /* slider Vida / Muerte */
  $$('[data-split]').forEach((st) => {
    const hd = $('.hd', st); let v = 50, drag = false, sx = 0, moved = false, touched = false;
    const setV = (n, anim) => { v = Math.max(0, Math.min(100, n)); st.classList.toggle('anim', !!anim); st.style.setProperty('--s', v + '%'); hd.setAttribute('aria-valuenow', Math.round(v)); hd.setAttribute('aria-valuetext', v < 35 ? 'Más muerte' : v > 65 ? 'Más vida' : 'Mitad y mitad'); };
    const fromX = (x) => { const r = st.getBoundingClientRect(); return ((x - r.left) / r.width) * 100; };
    st.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; drag = true; moved = false; touched = true; sx = e.clientX; st.classList.add('drag'); st.setPointerCapture(e.pointerId); setV(fromX(e.clientX), e.pointerType !== 'mouse'); });
    st.addEventListener('pointermove', (e) => {
      if (drag) { if (Math.abs(e.clientX - sx) > 3) moved = true; setV(fromX(e.clientX)); }
      if (fine && !calm) { const r = st.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; $$('[data-par]', st).forEach((b) => b.style.transform = `translateX(-50%) translate(${dx * -14}px,${dy * -10}px) rotate(${dx * 3}deg)`); }
    });
    const end = () => { drag = false; st.classList.remove('drag'); };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    st.addEventListener('pointerleave', () => $$('[data-par]', st).forEach((b) => b.style.transform = ''));
    hd.addEventListener('keydown', (e) => { touched = true; const k = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key]; if (k != null) { e.preventDefault(); setV(v + k, true); } });
    /* se mueve solo, de derecha a izquierda y de regreso; si lo tocas, se pausa 5 s */
    if (!calm) {
      let ph = 0, last = 0, vis = false, idleUntil = 0;
      const amp = 30, loop = (t) => {
        if (vis && !drag && t > idleUntil) {
          if (touched) { ph = Math.asin(Math.max(-1, Math.min(1, (50 - v) / amp))); touched = false; }
          ph += Math.min(50, t - last) / 1000 * .55; setV(50 - amp * Math.sin(ph));
        }
        last = t; requestAnimationFrame(loop);
      };
      st.addEventListener('pointerdown', () => { idleUntil = performance.now() + 5000; });
      hd.addEventListener('keydown', () => { idleUntil = performance.now() + 5000; });
      new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: .2 }).observe(st);
      requestAnimationFrame(loop);
    }
  });

  /* inclinación 3D en tarjetas */
  if (fine && !calm) $$('[data-tilt]').forEach((c) => {
    const t = $('.tl', c); if (!t) return;
    c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5; t.style.transform = `rotateY(${dx * 14}deg) rotateX(${dy * -10}deg) translateZ(0)`; });
    c.addEventListener('pointerleave', () => { t.style.transform = ''; });
  });

  /* ocasiones */
  $$('[data-occs]').forEach((tl) => {
    const tabs = $$('[data-occ]', tl), box = tl.nextElementSibling;
    const pick = (b, focus) => { tabs.forEach((x) => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#oc-' + x.dataset.occ, box).hidden = !on; }); if (focus) b.focus(); };
    tabs.forEach((b, i) => { b.tabIndex = i ? -1 : 0; b.addEventListener('click', () => pick(b)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); } }); });
  });


  /* carrusel del proceso */
  $$('[data-rail]').forEach((rail) => {
    const sec = rail.closest('section'), prev = $('[data-rail-prev]', sec), next = $('[data-rail-next]', sec), prog = $('[data-rail-prog]', sec);
    const step = () => ($('.sc', rail).getBoundingClientRect().width + 16);
    const upd = () => { const m = rail.scrollWidth - rail.clientWidth, p = m > 0 ? rail.scrollLeft / m : 1; prog.style.setProperty('--p', (16 + p * 84).toFixed(1) + '%'); if (prev) prev.disabled = rail.scrollLeft < 4; if (next) next.disabled = rail.scrollLeft > m - 4; };
    prev && prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
    next && next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
    rail.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
    if (fine) { let down = false, x0 = 0, s0 = 0;
      rail.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; x0 = e.clientX; s0 = rail.scrollLeft; });
      addEventListener('pointermove', (e) => { if (!down) return; if (Math.abs(e.clientX - x0) > 4) rail.classList.add('grab'); rail.scrollLeft = s0 - (e.clientX - x0); });
      addEventListener('pointerup', () => { if (!down) return; down = false; rail.classList.remove('grab'); });
    }
  });

  /* preguntas que abren suave */
  if (!calm) $$('.faq details, details.howto').forEach((d) => {
    const s = $('summary', d), a = $('.ans', d); if (!a) return;
    s.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.open) { const h = a.offsetHeight; a.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 280, easing: 'ease-out' }).onfinish = () => { d.open = false; }; }
      else { d.open = true; const h = a.offsetHeight; a.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' }); }
    });
  });

  /* el carrito brinca cuando agregas algo */
  document.addEventListener('click', (e) => { if (!e.target.closest('[data-add]')) return; $$('.cartbtn').forEach((c) => { c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }); });

  /* párrafos grandes: palabra por palabra, cayendo con blur, ligado al scroll (entra y sale) */
  const wbs = $$('[data-wbw]').map((el) => {
    const toks = [];
    let endSp = true;
    el.childNodes.forEach((nd) => {
      const it = nd.nodeType === 1, txt = nd.textContent; let first = true;
      txt.split(/(\s+)/).forEach((w) => { if (!w) return; if (!w.trim()) { first = false; return; } toks.push({ w, it, glue: first && !endSp && toks.length > 0 }); first = false; });
      if (txt.length) endSp = /\s$/.test(txt);
    });
    el.innerHTML = toks.map((t, i) => (i && !t.glue ? ' ' : '') + `<span class="wd${t.it ? ' it2' : ''}">${esc(t.w)}</span>`).join('');
    return { el, ws: $$('.wd', el) };
  });
  if (wbs.length) {
    const cl = (v) => Math.max(0, Math.min(1, v));
    const run = () => { const vh = innerHeight; wbs.forEach(({ el, ws }) => {
      const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
      const p = cl((vh * .92 - r.top) / (r.height + vh * .32)), out = cl(r.bottom / (vh * .2)), n = ws.length;
      ws.forEach((w, i) => { const v = Math.min(cl((p * (n + 3) - i) / 3), out); w.style.opacity = v.toFixed(3); w.style.filter = v > .99 ? 'none' : `blur(${((1 - v) * 8).toFixed(1)}px)`; w.style.transform = v > .99 ? 'none' : `translateY(${((v - 1) * .4).toFixed(3)}em)`; });
    }); };
    if (calm) wbs.forEach(({ ws }) => ws.forEach((w) => { w.style.opacity = 1; }));
    else { let q = false; addEventListener('scroll', () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; run(); }); }, { passive: true }); run(); }
  }

  /* historia: la foto fija cambia según el capítulo */
  const chs = $$('[data-ch]'), frs = $$('[data-fr]');
  if (chs.length) {
    const act = (i) => { chs.forEach((c) => c.classList.toggle('on', c.dataset.ch == i)); frs.forEach((f) => f.classList.toggle('on', f.dataset.fr == i)); };
    act(0);
    /* el capítulo se activa cuando su centro coincide con el centro de la foto fija */
    const pick = () => { const mid = innerHeight / 2 + 30; let best = 0, bd = 1e9; chs.forEach((c, i) => { const r = c.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - mid); if (d < bd) { bd = d; best = i; } }); act(best); };
    addEventListener('scroll', () => requestAnimationFrame(pick), { passive: true }); pick();
  }

  /* mapa del proceso: puntos + historias tipo video */
  $$('[data-tour]').forEach((t) => {
    const pins = $$('.pin', t), sls = $$('[data-sl]', t), bars = $$('.bars i', t), on = $('.route-on', t), n = pins.length;
    const P = pins.map((p) => [parseFloat(p.style.left), parseFloat(p.style.top) * .75]);
    const acc = [0]; for (let i = 1; i < n; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    let cur = 0, auto = !calm, timer = null, seen = false;
    const go = (i, user) => {
      cur = (i + n) % n; if (user) { auto = false; t.classList.add('manual'); }
      pins.forEach((p, k) => { p.classList.toggle('on', k === cur); p.classList.toggle('done', k < cur); });
      sls.forEach((s, k) => { s.hidden = k !== cur; });
      bars.forEach((b, k) => { b.className = k < cur ? 'done' : ''; });
      const b = bars[cur]; void b.offsetWidth; b.className = 'on';
      on.style.strokeDashoffset = String(100 - (acc[cur] / acc[n - 1]) * 100);
      clearTimeout(timer); if (auto && seen) timer = setTimeout(() => go(cur + 1), 5000);
    };
    pins.forEach((p, k) => p.addEventListener('click', () => go(k, true)));
    $('[data-tour-prev]', t).addEventListener('click', () => go(cur - 1, true));
    $('[data-tour-next]', t).addEventListener('click', () => go(cur + 1, true));
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) go(cur); else clearTimeout(timer); }, { threshold: .4 }).observe(t);
    go(0);
  });

  /* palabras que caen una tras otra cuando su capítulo se activa */
  $$('[data-wbs]').forEach((el) => {
    const toks = []; let endSp = true;
    el.childNodes.forEach((nd) => { const it = nd.nodeType === 1, txt = nd.textContent; let first = true;
      txt.split(/(\s+)/).forEach((w) => { if (!w) return; if (!w.trim()) { first = false; return; } toks.push({ w, it, glue: first && !endSp && toks.length > 0 }); first = false; });
      if (txt.length) endSp = /\s$/.test(txt); });
    el.innerHTML = toks.map((t, i) => (i && !t.glue ? ' ' : '') + `<span class="wd${t.it ? ' it2' : ''}" style="--i:${i}">${esc(t.w)}</span>`).join('');
  });

  /* tarjeta de cerámica: al pasar el mouse van pasando las piezas reales */
  $$('[data-cycle]').forEach((box) => {
    const ims = $$('.cy', box); let i = 0, tm = null; ims[0] && ims[0].classList.add('on');
    const card = box.closest('.pcard') || box;
    const next = () => { ims[i].classList.remove('on'); i = (i + 1) % ims.length; ims[i].classList.add('on'); };
    card.addEventListener('pointerenter', () => { if (calm) return; next(); tm = setInterval(next, 1100); });
    card.addEventListener('pointerleave', () => clearInterval(tm));
    if (!fine && !calm) new IntersectionObserver((es) => { clearInterval(tm); if (es[0].isIntersecting) tm = setInterval(next, 1800); }, { threshold: .5 }).observe(box);
  });

  /* videos: solo corren cuando se ven */
  /* la portada y el video se piden hasta que el video está por entrar a la pantalla (ahorra datos al cargar) */
  const arm = (v) => { if (v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; } if (v.dataset.src) { v.src = v.dataset.src; delete v.dataset.src; } };
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { arm(e.target); near.unobserve(e.target); } }), { rootMargin: '600px 600px' });
  const vio = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting && !calm) { arm(v); v.preload = 'auto'; v.play().catch(() => {}); } else v.pause(); }), { threshold: .25 });
  $$('video[data-autoplay]').forEach((v) => { near.observe(v); vio.observe(v); });

  /* tira "Así se brinda": avanza sola en bucle; se pausa al pasar el mouse, tocarla o arrastrarla */
  $$('[data-ugc]').forEach((r) => {
    [...r.children].forEach((c) => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); r.appendChild(k); });
    $$('video[data-autoplay]', r).forEach((v) => { near.observe(v); vio.observe(v); });
    let d = false, x0 = 0, s0 = 0, hold = 0, over = false, vis = false, pos = 0;
    new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(r);
    r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') over = true; });
    r.addEventListener('pointerleave', () => { over = false; });
    r.addEventListener('touchstart', () => { hold = performance.now() + 2500; }, { passive: true });
    r.addEventListener('scroll', () => { if (Math.abs(r.scrollLeft - pos) > 2) { pos = r.scrollLeft; hold = Math.max(hold, performance.now() + 1500); } }, { passive: true });
    if (fine) {
      r.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; d = true; x0 = e.clientX; s0 = r.scrollLeft; });
      addEventListener('pointermove', (e) => { if (!d) return; if (Math.abs(e.clientX - x0) > 4) r.classList.add('grab'); r.scrollLeft = s0 - (e.clientX - x0); });
      addEventListener('pointerup', () => { d = false; r.classList.remove('grab'); });
    }
    const loop = (t) => {
      requestAnimationFrame(loop);
      if (calm || !vis || d || over || t < hold) return;
      const half = r.scrollWidth / 2; pos += .6; if (pos >= half) pos -= half; r.scrollLeft = pos;
    };
    requestAnimationFrame(loop);
  });

  /* logo gigante del footer: cada letra se enfoca y se pone color vino cerca del cursor */
  $$('[data-giant]').forEach((g) => {
    const ls = $$('.crisp path', g);
    if (!fine || calm) { g.classList.add('idle'); ls.forEach((l, i) => l.style.animationDelay = (i * .15) + 's'); return; }
    g.addEventListener('pointermove', (e) => ls.forEach((l) => { const r = l.getBoundingClientRect(); const d = Math.hypot(e.clientX - (r.left + r.width / 2), (e.clientY - (r.top + r.height / 2)) * .6); l.style.setProperty('--k', Math.max(0, 1 - d / 260).toFixed(3)); }));
    g.addEventListener('pointerleave', () => ls.forEach((l) => l.style.setProperty('--k', 0)));
  });

  /* logo del footer: la ola de desenfoque solo corre mientras se ve (ahorra batería); con cursor, las letras cercanas se pintan color vino */
  $$('[data-gblur]').forEach((g) => {
    if (calm) return;
    new IntersectionObserver((es) => es.forEach((e) => g.classList.toggle('play', e.isIntersecting)), { threshold: 0.05 }).observe(g);
    if (!fine) return;
    const ls = $$('.gp', g);
    g.addEventListener('pointermove', (e) => ls.forEach((l) => { const r = l.getBoundingClientRect(); const d = Math.hypot(e.clientX - (r.left + r.width / 2), (e.clientY - (r.top + r.height / 2)) * .6); l.style.setProperty('--k', Math.max(0, 1 - d / 240).toFixed(3)); }));
    g.addEventListener('pointerleave', () => ls.forEach((l) => l.style.setProperty('--k', 0)));
  });

  /* redes del podcast: Spotify y YouTube se activan cuando se ponga su link en config.js */
  $$('[data-soc]').forEach((a) => {
    const u = window.LM && LM.links && LM.links[a.dataset.soc];
    if (u) { a.href = u; a.classList.remove('soon'); const sm = $('small', a); sm && sm.remove(); a.setAttribute('aria-label', a.textContent.trim()); }
    else a.addEventListener('click', (e) => e.preventDefault());
  });

  /* banner de cempasúchil: la foto se acomoda (zoom suave) mientras entra */
  $$('[data-zoom]').forEach((sec) => {
    if (calm) { sec.style.setProperty('--z', 1); return; }
    let q = false;
    const run = () => { q = false; const r = sec.getBoundingClientRect(), vh = innerHeight; if (r.bottom < 0 || r.top > vh) return; sec.style.setProperty('--z', Math.max(0, Math.min(1, (vh - r.top) / vh)).toFixed(3)); };
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(run); } }, { passive: true }); run();
  });


  /* máquina de escribir: letra por letra al entrar a la pantalla, sin mover el diseño (las letras ya ocupan su lugar) */
  $$('[data-tw]').forEach((el) => {
    if (calm) return;
    const chars = [];
    const walk = (n) => {
      [...n.childNodes].forEach((c) => {
        if (c.nodeType === 3) {
          const frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            const ws = document.createElement('span'); ws.className = 'tw-w';
            [...w].forEach((ch) => { const sp = document.createElement('span'); sp.className = 'tw-c'; sp.textContent = ch; ws.appendChild(sp); chars.push(sp); });
            frag.appendChild(ws);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1) walk(c);
      });
    };
    walk(el); el.classList.add('tw');
    const caret = document.createElement('span'); caret.className = 'tw-caret'; caret.setAttribute('aria-hidden', 'true');
    const per = Math.max(14, Math.min(55, 2400 / chars.length));
    const io = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return; io.disconnect();
      let k = 0; chars[0] && chars[0].after(caret);
      const tick = () => {
        if (k >= chars.length) { setTimeout(() => caret.classList.add('done'), 1600); return; }
        chars[k].classList.add('on'); chars[k].after(caret); k++;
        setTimeout(tick, per * (/[.,:;]/.test(chars[k - 1].textContent) ? 5 : 1));
      };
      setTimeout(tick, 250);
    }, { threshold: .5 });
    io.observe(el);
  });

  /* banner: alterna Etiqueta Negra (ofrenda) y Etiqueta Blanca (fiesta) */
  $$('[data-ofr]').forEach((sec) => {
    const bgs = $$('.ofr-bg', sec), ts = $$('.ofr-t', sec), dots = $$('[data-go]', sec);
    let cur = 0, t = 0, vis = false, over = false; const DUR = 7000;
    const go = (n) => {
      cur = n;
      bgs.forEach((b, i) => b.classList.toggle('on', i === n));
      ts.forEach((x, i) => { x.classList.toggle('on', i === n); x.toggleAttribute('aria-hidden', i !== n); $$('a,button', x).forEach((b) => b.tabIndex = i === n ? 0 : -1); });
      dots.forEach((d, i) => { d.toggleAttribute('aria-current', i === n); d.classList.remove('run'); if (i === n && !calm) { void d.offsetWidth; d.classList.add('run'); } });
      clearTimeout(t); t = setTimeout(() => { if (vis && !over) go((cur + 1) % bgs.length); else go(cur); }, DUR);
    };
    /* cambia sola cada 7 s aunque el cursor esté encima (antes se pausaba y parecía que no cambiaba);
       solo se detiene mientras alguien navega con teclado dentro del banner. Pasar el cursor por "Celebra la vida" / "Honra la muerte" cambia al instante. */
    dots.forEach((d) => { d.addEventListener('click', () => go(Number(d.dataset.go))); d.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && Number(d.dataset.go) !== cur) go(Number(d.dataset.go)); }); });
    sec.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) over = true; });
    sec.addEventListener('focusout', () => { over = false; });
    new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: .4 }).observe(sec);
    go(0);
  });

  /* Tienda: cada producto llena la sección; cambia solo cada 8 s hasta que alguien toca una pestaña */
  $$('[data-tnd]').forEach((sec) => {
    const bgs = $$('.tnd-bg', sec), ts = $$('.tnd-t', sec), tabs = $$('[role=tab]', sec), n = bgs.length, DUR = 8000;
    let cur = 0, t = 0, vis = false, auto = !calm, hold = false;
    const go = (k, focus) => {
      cur = (k + n) % n;
      bgs.forEach((b, i) => b.classList.toggle('on', i === cur));
      ts.forEach((x, i) => { const on = i === cur; x.classList.toggle('on', on); x.toggleAttribute('inert', !on); x.setAttribute('aria-hidden', String(!on)); });
      tabs.forEach((b, i) => { const on = i === cur; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; b.classList.remove('run'); if (on && auto) { void b.offsetWidth; b.classList.add('run'); } });
      if (focus) tabs[cur].focus();
      const tb = tabs[cur].parentElement; if (tb.scrollWidth > tb.clientWidth) tb.scrollTo({ left: tabs[cur].getBoundingClientRect().left - tb.getBoundingClientRect().left + tb.scrollLeft - 24, behavior: calm ? 'auto' : 'smooth' });
      clearTimeout(t); if (auto) t = setTimeout(() => (vis && !hold ? go(cur + 1) : go(cur)), DUR);
    };
    const stop = () => { auto = false; clearTimeout(t); tabs.forEach((b) => b.classList.remove('run')); };
    tabs.forEach((b) => b.addEventListener('click', () => { stop(); go(Number(b.dataset.go)); }));
    sec.querySelector('[role=tablist]').addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); stop(); go(cur + d, true);
    });
    /* en celular: desliza para cambiar de producto */
    let x0 = null, y0 = 0;
    sec.addEventListener('touchstart', (e) => { if (e.target.closest('.tnd-tabs')) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    sec.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { stop(); go(cur + (dx < 0 ? 1 : -1)); } }, { passive: true });
    sec.addEventListener('focusin', () => { hold = true; }); sec.addEventListener('focusout', () => { hold = false; });
    new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: .35 }).observe(sec);
    const fromHash = () => { const m = { '#kits': 3, '#tienda': -1 }[location.hash]; if (m > -1) { stop(); go(m); } };
    addEventListener('hashchange', fromHash); go(0); fromHash();
  });

  /* ¿Cómo se hace el mezcal?: índice editorial, la foto de fondo cambia con el scroll (o al tocar un paso) */
  $$('[data-pidx]').forEach((sec) => {
    const pics = $$('.pb', sec), ds = $$('.pd', sec), rows = $$('[data-pi]', sec), bar = $('.pidx-bar b', sec), n = pics.length;
    let cur = -1;
    const set = (i) => {
      if (i === cur) return; cur = i;
      pics.forEach((p, k) => p.classList.toggle('on', k === i));
      ds.forEach((p, k) => p.classList.toggle('on', k === i));
      rows.forEach((r, k) => r.toggleAttribute('aria-current', k === i));
    };
    const run = () => {
      const r = sec.getBoundingClientRect(), span = r.height - innerHeight;
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0;
      if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`;
      set(Math.min(n - 1, Math.floor(p * n * 0.999)));
    };
    /* con mouse: pasar el cursor por un paso cambia la foto al instante; al salir, vuelve a seguir el scroll */
    let hover = false, quiet = 0;
    let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; if (!hover) run(); }); } }, { passive: true });
    addEventListener('resize', run); run(); if (cur < 0) set(0);
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      rows.forEach((b) => b.addEventListener('pointerenter', () => { if (Date.now() < quiet) return; hover = true; set(Number(b.dataset.pi)); }));
      const list = $('.pidx-list', sec); if (list) list.addEventListener('pointerleave', () => { hover = false; run(); });
    }
    rows.forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.pi), r = sec.getBoundingClientRect(), span = r.height - innerHeight;
      hover = false; quiet = Date.now() + 1400; /* mientras se desliza, el cursor no debe cambiar el paso elegido */
      if (span > 0) scrollTo({ top: scrollY + r.top + span * (i + .5) / n, behavior: calm ? 'auto' : 'smooth' }); else set(i);
    }));
  });
}
