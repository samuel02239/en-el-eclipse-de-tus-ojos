/* =====================================================================
   gallery.js — Galería de recuerdos (opcional)
   ---------------------------------------------------------------------
   Álbum tipo scrapbook con marcos, cinta, pies de foto manuscritos,
   carga diferida (lazy loading) y visor con zoom, flechas, teclado y
   deslizamiento táctil. Las fotos se configuran en config.js.
   Si no hay fotos, la galería no se muestra.
   ===================================================================== */
(function (EC) {
  'use strict';
  const G = EC.CONFIG.galeria || {};
  const fotos = () => (G.activa === false || EC.CONFIG.funciones.galeria === false ? [] : (G.fotos || []).filter((f) => f && f.src));

  function visor(i) {
    const lista = fotos();
    const c = document.createElement('figure');
    c.className = 'visor';
    c.innerHTML = `<div class="visor-marco"><img alt=""></div><figcaption class="script"></figcaption>
      <div class="visor-nav"><button type="button" class="btn-icono" data-d="-1" aria-label="Recuerdo anterior">‹</button>
      <span class="visor-pos"></span><button type="button" class="btn-icono" data-d="1" aria-label="Recuerdo siguiente">›</button></div>`;
    const img = c.querySelector('img'), cap = c.querySelector('figcaption'), pos = c.querySelector('.visor-pos');
    let zoom = false;
    const pintar = () => {
      const f = lista[i];
      img.classList.remove('zoom'); zoom = false;
      img.animate && img.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: EC.perf.reducido ? 0 : 450, easing: 'ease-out' });
      img.src = f.src; img.alt = f.pie || 'Recuerdo ' + (i + 1);
      cap.textContent = f.pie || ''; pos.textContent = `${i + 1} / ${lista.length}`;
    };
    const mover = (d) => { i = (i + d + lista.length) % lista.length; pintar(); };
    c.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => mover(+b.dataset.d)));
    img.addEventListener('click', () => { zoom = !zoom; img.classList.toggle('zoom', zoom); });
    let x0 = null;
    img.addEventListener('touchstart', (e) => { x0 = e.changedTouches[0].clientX; }, { passive: true });
    img.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 60 && !zoom) mover(dx < 0 ? 1 : -1); x0 = null; }, { passive: true });
    const tecla = (e) => { if (e.key === 'ArrowRight') mover(1); if (e.key === 'ArrowLeft') mover(-1); };
    addEventListener('keydown', tecla);
    EC.ui.modal({ clase: 'modal-visor', etiqueta: 'Recuerdo ampliado', contenido: c, alCerrar: () => removeEventListener('keydown', tecla) });
    pintar();
  }

  EC.galeria = {
    get disponible() { return fotos().length > 0; },
    abrir() {
      const lista = fotos();
      if (!lista.length) return;
      const c = document.createElement('div');
      c.className = 'album';
      c.innerHTML = '<h2 class="script oro"></h2><div class="album-grid"></div>';
      c.querySelector('h2').textContent = G.titulo || 'Nuestros recuerdos';
      const grid = c.querySelector('.album-grid');
      lista.forEach((f, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'polaroid';
        b.style.setProperty('--rot', ((i * 37 % 9) - 4) + 'deg');
        b.setAttribute('aria-label', 'Ver recuerdo: ' + (f.pie || (i + 1)));
        b.innerHTML = '<span class="cinta" aria-hidden="true"></span><img loading="lazy" decoding="async" alt=""><span class="pie script"></span>';
        b.querySelector('img').src = f.src;
        b.querySelector('img').alt = f.pie || '';
        b.querySelector('.pie').textContent = f.pie || '';
        b.addEventListener('click', () => visor(i));
        grid.append(b);
        EC.fx.aparecer(b, { retardo: 120 + i * 70, dur: 700, y: 20, blur: 0 });
      });
      EC.ui.modal({ clase: 'modal-album', etiqueta: G.titulo || 'Nuestros recuerdos', contenido: c });
    }
  };
})(window.EC);
