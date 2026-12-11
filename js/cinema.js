/* =====================================================================
   cinema.js — Modo cine
   ---------------------------------------------------------------------
   Presentación de la historia como un tráiler: título, y para cada
   capítulo su número, nombre y versículo (tal como aparecen en el PDF,
   sin cambiar nada), con transiciones lentas y música si está activa.
   Controles: pausa, anterior, siguiente, cerrar (teclado y táctil).
   ===================================================================== */
(function (EC) {
  'use strict';
  const DUR = 6500;
  let capa = null, i = 0, diapos = [], t = 0, pausa = false, inicio = 0, restante = DUR;

  function construirDiapos() {
    const C = EC.CONFIG, L = EC.libro;
    const d = [{ kick: C.subtitulo, titulo: C.titulo, sub: `Un regalo de ${C.de} para ${C.para}` }];
    L.legibles.forEach((i) => {
      const c = L.caps[i];
      if (c.ded) d.push({ kick: 'Dedicatoria', titulo: '♥', sub: (c.ps || []).join(' '), cap: i });
      else d.push({ kick: L.etiqueta(i), titulo: c.titulo, sub: c.verso, ref: c.ref, cap: i });
    });
    const fin = L.caps[L.indiceFin];
    d.push({ kick: fin ? fin.lineas[0] : 'Continuará…', titulo: C.titulo, sub: fin ? fin.lineas.slice(1).join(' ') : C.lema, final: true });
    return d;
  }

  function pintar(dir = 1) {
    const s = diapos[i], box = capa.querySelector('.cine-diapo');
    const nueva = document.createElement('div');
    nueva.className = 'cine-contenido';
    nueva.innerHTML = '<p class="cine-kick"></p><h2 class="cine-tit script oro"></h2><p class="cine-sub"></p><p class="cine-ref"></p>';
    nueva.querySelector('.cine-kick').textContent = s.kick || '';
    nueva.querySelector('.cine-tit').textContent = s.titulo || '';
    nueva.querySelector('.cine-sub').textContent = s.sub || '';
    nueva.querySelector('.cine-ref').textContent = s.ref || '';
    const vieja = box.firstElementChild;
    box.append(nueva);
    if (!EC.perf.reducido) {
      [...nueva.children].forEach((e, k) => EC.fx.aparecer(e, { retardo: 250 + k * 380, dur: 1300, y: 10 * dir, blur: 10 }));
      nueva.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.045)' }], { duration: DUR + 1500, easing: 'linear', fill: 'forwards' });
      if (vieja) vieja.animate([{ opacity: 1 }, { opacity: 0, filter: 'blur(8px)' }], { duration: 600, fill: 'forwards' }).onfinish = () => vieja.remove();
    } else if (vieja) vieja.remove();
    capa.querySelector('.cine-pos').textContent = `${i + 1} / ${diapos.length}`;
    capa.querySelector('.cine-barra i').style.width = ((i + 1) / diapos.length * 100) + '%';
    const btnLeer = capa.querySelector('.cine-leer');
    btnLeer.hidden = s.cap == null;
    programar(DUR);
  }
  function programar(ms) {
    clearTimeout(t); restante = ms; inicio = performance.now();
    if (!pausa) t = setTimeout(() => { if (i < diapos.length - 1) { i++; pintar(1); } else pausar(true); }, ms);
  }
  function pausar(v) {
    pausa = v;
    const b = capa.querySelector('.cine-pausa');
    b.textContent = v ? '▶' : '❚❚'; b.setAttribute('aria-label', v ? 'Reproducir' : 'Pausar');
    if (v) { clearTimeout(t); restante = Math.max(600, restante - (performance.now() - inicio)); }
    else programar(restante);
  }
  function mover(d) { const n = i + d; if (n < 0 || n >= diapos.length) return; i = n; pintar(d); }
  function cerrar() {
    if (!capa) return;
    clearTimeout(t); removeEventListener('keydown', teclas, true);
    const c = capa; capa = null;
    c.classList.remove('on'); setTimeout(() => c.remove(), EC.perf.reducido ? 0 : 700);
    document.body.classList.remove('en-cine');
  }
  function teclas(e) {
    if (!capa) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); cerrar(); }
    else if (e.key === 'ArrowRight') mover(1);
    else if (e.key === 'ArrowLeft') mover(-1);
    else if (e.key === ' ') { e.preventDefault(); pausar(!pausa); }
  }

  EC.cine = {
    async abrir() {
      if (capa) return;
      if (EC.libro.estado !== 'listo') { try { await EC.libro.cargar(); } catch (e) { EC.ui.toast('El libro todavía no está disponible'); return; } }
      diapos = construirDiapos(); i = 0; pausa = false;
      capa = document.createElement('div');
      capa.className = 'cine'; capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-label', 'Modo cine');
      capa.innerHTML = `<div class="cine-franja arriba"></div><div class="cine-diapo" aria-live="polite"></div><div class="cine-franja abajo"></div>
        <div class="cine-controles">
          <button type="button" class="btn-icono" data-a="ant" aria-label="Anterior">‹</button>
          <button type="button" class="btn-icono cine-pausa" aria-label="Pausar">❚❚</button>
          <button type="button" class="btn-icono" data-a="sig" aria-label="Siguiente">›</button>
          <span class="cine-pos"></span>
          <button type="button" class="btn-linea cine-leer" hidden>Leer este capítulo</button>
          <button type="button" class="btn-icono cine-x" aria-label="Salir del modo cine">✕</button>
        </div><div class="cine-barra" aria-hidden="true"><i></i></div>`;
      document.body.append(capa); document.body.classList.add('en-cine');
      capa.querySelector('[data-a="ant"]').addEventListener('click', () => mover(-1));
      capa.querySelector('[data-a="sig"]').addEventListener('click', () => mover(1));
      capa.querySelector('.cine-pausa').addEventListener('click', () => pausar(!pausa));
      capa.querySelector('.cine-x').addEventListener('click', cerrar);
      capa.querySelector('.cine-leer').addEventListener('click', (e) => { const c = diapos[i].cap; cerrar(); EC.lector.abrir(c, { ev: e }); });
      let x0 = null;
      capa.addEventListener('touchstart', (e) => { x0 = e.changedTouches[0].clientX; }, { passive: true });
      capa.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60) mover(dx < 0 ? 1 : -1); x0 = null; }, { passive: true });
      addEventListener('keydown', teclas, true);
      requestAnimationFrame(() => capa.classList.add('on'));
      pintar(1);
      setTimeout(() => capa && capa.querySelector('.cine-pausa').focus(), 100);
    },
    cerrar
  };
})(window.EC);
