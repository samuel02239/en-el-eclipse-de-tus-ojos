/* =====================================================================
   reader.js — Lector inmersivo
   ---------------------------------------------------------------------
   · Página de papel con cabecera, letra capital, versículo, ornamentos
     y numeración de las páginas originales del PDF.
   · Paso de página 3D (curvatura, sombra dinámica); en dispositivos
     con movimiento reducido, transición suave alternativa.
   · Controles: índice, progreso, modo nocturno, tamaño de letra y tema
     (marfil · pergamino · noche), modo inmersivo, anterior/siguiente.
   · Teclado (← → Esc) y gestos táctiles (deslizar).
   · Progreso por capítulo: «En progreso» al abrir, «Leído» al llegar al
     final; cada capítulo terminado enciende una estrella.
   ===================================================================== */
(function (EC) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const raiz = document.documentElement;
  const TEMAS = { marfil: 'Marfil', pergamino: 'Pergamino', noche: 'Noche' };
  let actual = -1, abiertoEn = 0, terminado = false, rafScroll = 0, avanceActual = 0, girando = false;

  const caps = () => EC.libro.caps;
  const st = () => EC.store.datos;

  /* ------------------------------------------------ página */
  function render(i) {
    const c = caps()[i], p = $('pagina');
    p.innerHTML = '';
    p.className = 'pagina' + (c.ded ? ' es-ded' : '');
    p.setAttribute('aria-labelledby', 'pgTitulo');

    const cab = document.createElement('div'); cab.className = 'pg-cabeza'; cab.setAttribute('aria-hidden', 'true');
    cab.textContent = EC.CONFIG.titulo; p.append(cab);

    if (c.num) { const n = document.createElement('div'); n.className = 'num'; n.textContent = EC.libro.etiqueta(i); p.append(n); }
    const h = document.createElement('h2'); h.id = 'pgTitulo'; h.tabIndex = -1; h.textContent = c.titulo; p.append(h);
    p.insertAdjacentHTML('beforeend', `<div class="num pg-min">${c.minutos} min de lectura</div><div class="orn" aria-hidden="true">♥</div>`);
    if (c.verso) {
      const q = document.createElement('blockquote'); q.textContent = c.verso;
      const s = document.createElement('span'); s.textContent = c.ref; q.append(s); p.append(q);
    }
    const cuerpo = document.createElement('div'); cuerpo.className = 'pg-texto';
    c.ps.forEach((t) => { const e = document.createElement('p'); e.textContent = t; if (/^—/.test(t)) e.className = 'dl'; cuerpo.append(e); });
    p.append(cuerpo);

    // pie: fin de capítulo + páginas originales del PDF
    const pie = document.createElement('div'); pie.className = 'pg-pie';
    const pags = c.paginas || [];
    pie.innerHTML = `<div class="pg-fin"><span class="pg-linea"></span><button type="button" class="pg-corazon" data-secreto="pagina" aria-label="Un corazón al pie de la página">♥</button><span class="pg-linea"></span></div><div class="pg-num"></div>`;
    pie.querySelector('.pg-num').textContent = pags.length > 1 ? `— páginas ${pags[0]} a ${pags[pags.length - 1]} —` : (pags.length ? `— página ${pags[0]} —` : '');
    p.append(pie);
    const sec = pie.querySelector('[data-secreto]');
    if (EC.CONFIG.funciones.secretos === false || !(EC.CONFIG.secretos || []).some((s) => s.id === 'pagina')) sec.remove();
    else {
      if (st().secretos.includes('pagina')) sec.classList.add('descubierto');
      sec.addEventListener('click', (e) => { e.stopPropagation(); EC.fx.estallido(e, 'corazones', 8); EC.secretos.revelar('pagina'); });
    }

    // invitación al siguiente capítulo
    const sig = i + 1 < caps().length ? caps()[i + 1] : null;
    const box = $('rdSiguiente');
    if (sig) {
      box.hidden = false;
      box.querySelector('.rs-et').textContent = sig.fin ? 'Has llegado al final' : 'Siguiente · ' + EC.libro.etiqueta(i + 1);
      box.querySelector('.rs-tit').textContent = sig.fin ? 'Ver el cierre de la historia' : sig.titulo;
    } else box.hidden = true;
  }

  function aplicarTam() {
    $('pagina').style.fontSize = st().tam + 'px';
    $('tamVal').textContent = st().tam;
  }
  function aplicarTema() {
    const t = st().tema;
    raiz.dataset.tema = t;
    const b = $('tema'), noche = t === 'noche';
    b.setAttribute('aria-pressed', String(noche));
    b.setAttribute('aria-label', noche ? 'Desactivar modo nocturno' : 'Activar modo nocturno');
    b.title = noche ? 'Modo nocturno activado' : 'Modo nocturno';
    document.querySelectorAll('#popTexto [data-tema]').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.tema === t)));
    document.querySelector('meta[name="theme-color"]').content = '#080a22';
  }
  function setTema(t, avisar) {
    if (t !== 'noche') EC.store.set('temaDia', t);
    EC.store.set('tema', t); aplicarTema();
    if (avisar) EC.lunita.decir(t === 'noche' ? EC.fmt(EC.CONFIG.lunita.temaNoche) : 'Tema ' + TEMAS[t].toLowerCase(), { ms: 3500, expresion: 'normal' });
  }

  function actualizarNav() {
    const n = caps().length;
    $('ant').disabled = actual <= 0;
    $('sig').disabled = actual >= n - 1;
    const sig = caps()[actual + 1];
    $('sig').innerHTML = sig && sig.fin ? 'Final <span aria-hidden="true">›</span>' : 'Siguiente <span aria-hidden="true">›</span>';
    const leg = EC.libro.legibles, pos = leg.indexOf(actual);
    $('navPos').textContent = pos >= 0 ? `${pos + 1} / ${leg.length}` : '';
    $('rdCap').textContent = caps()[actual].ded ? 'Dedicatoria' : EC.libro.etiqueta(actual);
  }

  /* ------------------------------------------------ progreso */
  function medir() {
    rafScroll = 0;
    if (document.body.dataset.screen !== 'rd' || actual < 0) { $('barra').style.setProperty('--p', 0); return; }
    const r = $('pagina').getBoundingClientRect();
    // fracción del capítulo ya recorrida: 0 al empezar, 1 cuando su final entra en pantalla
    const recorrido = r.height - innerHeight * .92;
    const visible = recorrido > 0 ? Math.min(1, Math.max(0, -r.top / recorrido)) : 1;
    avanceActual = visible;
    const docMax = document.documentElement.scrollHeight - innerHeight;
    $('barra').style.setProperty('--p', visible.toFixed(4));
    $('rdPct').textContent = Math.round(visible * 100) + '%';
    EC.store.setAvance(actual, visible);
    if (docMax > 0) EC.store.setScroll(actual, scrollY / docMax);
    if (!terminado && visible >= .985 && performance.now() - abiertoEn > 3500) completar(actual);
  }
  function completar(i) {
    terminado = true;
    const nuevo = EC.store.marcarLeido(i);
    if (!nuevo) return;
    EC.audio.sfx('estrella');
    EC.ui.toast('Una estrella más para nuestra constelación', { icono: '★' });
    setTimeout(() => EC.lunita.celebrar(), 600);
    const leg = EC.libro.legibles;
    if (leg.every((k) => st().leidos.includes(k))) setTimeout(() => EC.lunita.celebrar(EC.fmt(EC.CONFIG.lunita.constelacionCompleta)), 7000);
    if (EC.especial.comprobar()) setTimeout(() => EC.ui.toast('Se desbloqueó una carta especial 💌', { icono: '✉', ms: 5000 }), 4200);
  }

  /* ------------------------------------------------ paso de página 3D */
  function pasarPagina(dir, pintar) {
    const art = $('pagina');
    if (EC.perf.reducido || girando) { pintar(); return Promise.resolve(); }
    girando = true; EC.perf.gracia(1500);
    const r = art.getBoundingClientRect();
    const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, innerHeight);
    const hoja = document.createElement('div');
    hoja.className = 'hoja-giro ' + (dir > 0 ? 'adelante' : 'atras');
    hoja.setAttribute('aria-hidden', 'true');
    Object.assign(hoja.style, { left: r.left + 'px', top: top + 'px', width: r.width + 'px', height: Math.max(0, bottom - top) + 'px' });
    const frente = document.createElement('div'); frente.className = 'hoja-frente';
    const clon = art.cloneNode(true);
    clon.removeAttribute('id'); clon.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    Object.assign(clon.style, { position: 'absolute', top: (r.top - top) + 'px', left: '0', width: r.width + 'px', margin: '0', animation: 'none' });
    frente.append(clon);
    const luz = document.createElement('div'); luz.className = 'hoja-luz';
    const dorso = document.createElement('div'); dorso.className = 'hoja-dorso';
    hoja.append(frente, luz, dorso);
    document.body.append(hoja);
    pintar();
    const ang = dir > 0 ? -180 : 180;
    const anim = hoja.animate([
      { transform: 'perspective(2200px) rotateY(0deg)' },
      { transform: `perspective(2200px) rotateY(${ang * .35}deg) skewY(${dir > 0 ? -2 : 2}deg)`, offset: .35 },
      { transform: `perspective(2200px) rotateY(${ang * .75}deg) skewY(${dir > 0 ? -1 : 1}deg)`, offset: .7 },
      { transform: `perspective(2200px) rotateY(${ang}deg)` }], { duration: 950, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
    luz.animate([{ opacity: 0 }, { opacity: .9, offset: .45 }, { opacity: 0 }], { duration: 950, fill: 'forwards' });
    const sombra = document.createElement('div'); sombra.className = 'sombra-giro ' + (dir > 0 ? 'adelante' : 'atras');
    sombra.setAttribute('aria-hidden', 'true');
    Object.assign(sombra.style, { left: r.left + 'px', top: top + 'px', width: r.width + 'px', height: Math.max(0, bottom - top) + 'px' });
    document.body.append(sombra);
    sombra.animate([{ opacity: .55 }, { opacity: 0 }], { duration: 950, easing: 'ease-in', fill: 'forwards' });
    return anim.finished.catch(() => {}).then(() => { hoja.remove(); sombra.remove(); girando = false; });
  }

  /* ------------------------------------------------ abrir capítulo */
  function preparar(i, { continuar } = {}) {
    actual = i; terminado = st().leidos.includes(i); abiertoEn = performance.now(); avanceActual = 0;
    EC.store.visitar(i);
    render(i); aplicarTam(); actualizarNav();
    const s = st().scroll[i];
    requestAnimationFrame(() => {
      if (continuar && s > .02 && s < .98) {
        const max = document.documentElement.scrollHeight - innerHeight;
        window.scrollTo(0, s * max);
        EC.ui.toast('Continuamos donde lo dejaste', { icono: '☾', ms: 2600 });
      } else window.scrollTo(0, 0);
      medir();
    });
    // capítulos cortos que caben en pantalla: se completan tras unos segundos
    setTimeout(() => { if (actual === i) medir(); }, 3800);
    setTimeout(() => { if (actual === i && EC.nav.actual === 'rd') EC.lunita.capitulo(caps()[i], i); }, 1200);
  }

  function abrir(i, o = {}) {
    const c = caps()[i];
    if (!c) return Promise.resolve();
    if (c.fin) { EC.store.visitar(i); return EC.final.ir(o.ev); }
    if (EC.nav.actual === 'rd') {
      EC.audio.sfx('pagina');
      const dir = o.dir || (i > actual ? 1 : -1);
      history.replaceState({ s: 'rd', d: i }, '');
      return pasarPagina(dir, () => { preparar(i, o); window.scrollTo(0, 0); });
    }
    return EC.nav.ir('rd', { ev: o.ev, datos: { i, continuar: !!o.continuar } });
  }

  function moverse(d) {
    const n = actual + d;
    if (n < 0 || n >= caps().length) return;
    // quien pasa al siguiente tras leer buena parte, termina el capítulo
    if (d > 0 && !terminado && avanceActual >= .6) completar(actual);
    abrir(n, { dir: d });
  }

  /* ------------------------------------------------ paneles */
  function alternarPop(id, btn) {
    const pop = $(id), abrirlo = pop.hidden;
    document.querySelectorAll('.rd-bar .pop').forEach((p) => { p.hidden = true; });
    document.querySelectorAll('.rd-bar [aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (abrirlo) {
      if (id === 'popProg') pintarProgreso();
      pop.hidden = false; btn.setAttribute('aria-expanded', 'true');
      const f = pop.querySelector('button'); if (f) f.focus({ preventScroll: true });
    }
  }
  function cerrarPops() {
    let habia = false;
    document.querySelectorAll('.rd-bar .pop').forEach((p) => { if (!p.hidden) habia = true; p.hidden = true; });
    document.querySelectorAll('.rd-bar [aria-expanded]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    return habia;
  }
  function pintarProgreso() {
    const d = st(), leg = EC.libro.legibles;
    const ok = leg.filter((i) => d.leidos.includes(i)).length;
    const pct = Math.round(leg.reduce((s, i) => s + (d.leidos.includes(i) ? 1 : (d.avance[i] || 0)), 0) / leg.length * 100);
    $('ppCap').textContent = Math.round(avanceActual * 100) + '%';
    $('ppLibro').textContent = pct + '%';
    $('ppLeidos').textContent = `${ok} de ${leg.length}`;
    $('ppEstrellas').textContent = `${d.estrellas.filter((i) => leg.includes(i)).length} ★`;
    $('ppBarra').style.width = pct + '%';
  }

  function inmersivo(on) {
    document.body.classList.toggle('inmersivo', on);
    $('btnInmersivo').setAttribute('aria-pressed', String(on));
    if (on) { cerrarPops(); EC.ui.toast('Modo inmersivo · toca ✕ o pulsa Esc para salir', { icono: '⛶', ms: 2800 }); }
  }

  /* ------------------------------------------------ API */
  EC.lector = {
    abrir,
    get actual() { return actual; },
    iniciar() {
      aplicarTema(); aplicarTam();
      $('atras').addEventListener('click', (e) => EC.nav.ir('lib', { ev: e }));
      $('ant').addEventListener('click', () => moverse(-1));
      $('sig').addEventListener('click', () => moverse(1));
      $('rdSiguienteBtn').addEventListener('click', () => moverse(1));
      $('tema').addEventListener('click', () => setTema(st().tema === 'noche' ? (st().temaDia || 'marfil') : 'noche', true));
      $('btnTexto').addEventListener('click', (e) => { e.stopPropagation(); alternarPop('popTexto', $('btnTexto')); });
      $('rdInfo').addEventListener('click', (e) => { e.stopPropagation(); alternarPop('popProg', $('rdInfo')); });
      $('mas').addEventListener('click', () => { EC.store.set('tam', Math.min(30, st().tam + 2)); aplicarTam(); });
      $('menos').addEventListener('click', () => { EC.store.set('tam', Math.max(15, st().tam - 2)); aplicarTam(); });
      document.querySelectorAll('#popTexto [data-tema]').forEach((b) => b.addEventListener('click', () => setTema(b.dataset.tema, true)));
      const pSon = $('popSonido');
      const pintarSon = () => pSon.setAttribute('aria-checked', String(st().sonido));
      pSon.addEventListener('click', () => { EC.audio.alternar(); });
      addEventListener('ec:sonido', pintarSon); pintarSon();
      if (EC.CONFIG.funciones.sonido === false) pSon.parentElement.hidden = true;
      $('ppConst').addEventListener('click', (e) => EC.universo.ir(e));
      $('ppIndice').addEventListener('click', (e) => EC.nav.ir('lib', { ev: e }));
      $('btnInmersivo').addEventListener('click', () => inmersivo(!document.body.classList.contains('inmersivo')));
      $('salirInmersivo').addEventListener('click', () => inmersivo(false));
      document.addEventListener('click', (e) => { if (!e.target.closest('.pop')) cerrarPops(); });

      addEventListener('scroll', () => { if (!rafScroll) rafScroll = requestAnimationFrame(medir); }, { passive: true });
      addEventListener('resize', () => { if (!rafScroll) rafScroll = requestAnimationFrame(medir); });

      // teclado (como el original: ← → y Escape)
      addEventListener('keydown', (e) => {
        if (EC.nav.actual !== 'rd' || EC.ui.hayModal() || document.body.classList.contains('en-cine')) return;
        if (e.target.closest && e.target.closest('input, textarea, select')) return;
        if (e.key === 'ArrowRight' && !$('sig').disabled) { e.preventDefault(); moverse(1); }
        else if (e.key === 'ArrowLeft' && !$('ant').disabled) { e.preventDefault(); moverse(-1); }
        else if (e.key === 'Escape') {
          if (cerrarPops()) return;
          if (document.body.classList.contains('inmersivo')) { inmersivo(false); return; }
          EC.nav.ir('lib');
        }
      });
      // gestos táctiles (como el original: deslizar a los lados)
      let t0 = null;
      $('rd').addEventListener('touchstart', (e) => { t0 = e.changedTouches[0]; }, { passive: true });
      $('rd').addEventListener('touchend', (e) => {
        if (!t0) return;
        const t = e.changedTouches[0], dx = t.clientX - t0.clientX, dy = t.clientY - t0.clientY; t0 = null;
        if (Math.abs(dx) > 80 && Math.abs(dy) < 50) moverse(dx < 0 ? 1 : -1);
      }, { passive: true });

      EC.nav.registrar('rd', {
        entrar(datos) {
          const i = datos && typeof datos === 'object' ? datos.i : datos;
          if (!Number.isInteger(i) || !caps()[i]) { EC.nav.ir('lib', { efecto: 'ninguno', reemplazar: true }); return; }
          EC.lunita.mostrar(true);
          preparar(i, { continuar: datos && datos.continuar });
          setTimeout(() => { const h = $('pgTitulo'); if (h) h.focus({ preventScroll: true }); }, 50);
        },
        salir() { cerrarPops(); inmersivo(false); $('barra').style.setProperty('--p', 0); EC.store.guardar(true); }
      });
    }
  };
})(window.EC);
