/* =====================================================================
   3d/book.js — Libro tridimensional (CSS 3D)
   ---------------------------------------------------------------------
   Tapa dura con la portada ORIGINAL del PDF, lomo con grabado dorado,
   cantos de página, contraportada, guardas y portadilla interior.
   Se inclina con el cursor, flota, y se abre / cierra con animación.
   Se usa CSS 3D (y no WebGL) para que la portada del PDF se vea nítida
   en cualquier pantalla, con muy poco consumo y accesible al teclado.
   ===================================================================== */
(function (EC) {
  'use strict';

  function Libro(host, opciones = {}) {
    const CFG = EC.CONFIG;
    const raiz = document.createElement('div');
    raiz.className = 'libro3d' + (opciones.clase ? ' ' + opciones.clase : '');
    raiz.innerHTML = `
      <div class="libro-flota">
        <div class="libro-cuerpo">
          <div class="l-cara l-contra"><span class="l-emblema" aria-hidden="true"></span></div>
          <div class="l-cara l-lomo"><span class="l-lomo-txt"></span></div>
          <div class="l-cara l-canto l-canto-d"></div>
          <div class="l-cara l-canto l-canto-a"></div>
          <div class="l-cara l-canto l-canto-b"></div>
          <div class="l-hoja"><div class="l-hoja-in">
            <small class="l-kick"></small><b class="l-tit script"></b><i class="l-orn" aria-hidden="true">♥</i><small class="l-para"></small>
          </div><span class="l-sombra-tapa"></span></div>
          <div class="l-tapa">
            <div class="l-tapa-frente">
              <div class="l-portada-gen"><small></small><b class="script"></b><i aria-hidden="true"></i></div>
              <img class="l-portada" alt="" decoding="async" hidden>
              <span class="l-marco" aria-hidden="true"></span><span class="l-brillo" aria-hidden="true"></span>
            </div>
            <div class="l-tapa-dorso"><span>Ex libris<br><b class="script"></b></span></div>
          </div>
        </div>
      </div>
      <div class="libro-sombra" aria-hidden="true"></div>`;
    const q = (s) => raiz.querySelector(s);
    q('.l-lomo-txt').textContent = CFG.titulo;
    q('.l-kick').textContent = CFG.subtitulo;
    q('.l-tit').textContent = CFG.titulo;
    q('.l-para').textContent = 'Para ' + CFG.para;
    q('.l-portada-gen small').textContent = CFG.subtitulo;
    q('.l-portada-gen b').textContent = CFG.titulo;
    q('.l-tapa-dorso b').textContent = CFG.para;
    host.append(raiz);

    const cuerpo = q('.libro-cuerpo');
    let abierto = false;

    /* inclinación con el cursor (solo ratón; en táctil flota solo) */
    if (opciones.interactivo !== false) {
      host.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || abierto || EC.perf.reducido) return;
        const r = host.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        raiz.style.setProperty('--ry', (-24 + nx * 26).toFixed(2) + 'deg');
        raiz.style.setProperty('--rx', (6 - ny * 14).toFixed(2) + 'deg');
        raiz.style.setProperty('--gx', (nx * 100 + 50).toFixed(1) + '%');
      });
      host.addEventListener('pointerleave', () => { raiz.style.removeProperty('--ry'); raiz.style.removeProperty('--rx'); raiz.style.removeProperty('--gx'); });
    }

    const espera = (ms) => new Promise((r) => setTimeout(r, EC.perf.reducido ? 0 : ms));
    return {
      el: raiz,
      get abierto() { return abierto; },
      portada(src) {
        if (!src) return;
        const img = q('.l-portada');
        img.onload = () => { img.hidden = false; raiz.classList.add('con-portada'); };
        img.src = src;
      },
      abrir() {
        if (abierto) return Promise.resolve();
        abierto = true; raiz.classList.add('abierto');
        raiz.style.removeProperty('--ry'); raiz.style.removeProperty('--rx');
        return espera(1250);
      },
      cerrar(lento) {
        if (!abierto) return Promise.resolve();
        abierto = false; raiz.classList.toggle('lento', !!lento); raiz.classList.remove('abierto');
        return espera(lento ? 2400 : 1200);
      },
      /* deja el libro abierto sin animación (para luego cerrarlo) */
      abiertoSinAnimar() {
        raiz.classList.add('sin-transicion', 'abierto'); abierto = true;
        void raiz.offsetWidth; raiz.classList.remove('sin-transicion');
      }
    };
  }
  EC.Libro = Libro;
})(window.EC);
