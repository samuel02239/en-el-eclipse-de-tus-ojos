/* =====================================================================
   performance.js — Calidad gráfica adaptativa (ALTA · MEDIA · BAJA)
   ---------------------------------------------------------------------
   · Detecta el equipo (núcleos, memoria, pantalla, ahorro de datos).
   · Vigila los FPS reales y baja la calidad sola si el equipo sufre.
   · Respeta prefers-reduced-motion y la preferencia guardada.
   ===================================================================== */
(function (EC) {
  'use strict';
  const html = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const tactil = matchMedia('(pointer: coarse)').matches;

  function detectar() {
    const nucleos = navigator.hardwareConcurrency || 4;
    const memoria = navigator.deviceMemory || 4;
    const ahorro = !!(navigator.connection && navigator.connection.saveData);
    const pequena = Math.min(screen.width, screen.height) < 500;
    if (ahorro || nucleos <= 2 || memoria <= 2) return 'baja';
    if (tactil || pequena) return (nucleos >= 6 && memoria >= 4) ? 'media' : 'baja';
    return nucleos >= 4 ? 'alta' : 'media';
  }

  function soportaWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }

  const NIVELES = {
    alta:  { estrellas: 280, polvo: 90, petalos: 14, destellos: true,  fugaces: true,  dpr: 2,    gl: true,  orbitas: 1600, glDpr: 1.75, rastro: true,  chispas: 14 },
    media: { estrellas: 160, polvo: 45, petalos: 9,  destellos: true,  fugaces: false, dpr: 1.5,  gl: true,  orbitas: 650,  glDpr: 1.25, rastro: true,  chispas: 10 },
    baja:  { estrellas: 80,  polvo: 16, petalos: 5,  destellos: false, fugaces: false, dpr: 1,    gl: false, orbitas: 0,    glDpr: 1,    rastro: false, chispas: 6 }
  };
  const ORDEN = ['baja', 'media', 'alta'];

  const P = {
    tactil,
    auto: detectar(),
    nivel: 'media',
    reducido: false,
    webgl: soportaWebGL(),
    get conf() { return NIVELES[this.nivel]; },

    aplicar() {
      const s = EC.store.datos;
      const antes = P.nivel + P.reducido;
      P.nivel = s.calidad === 'auto' ? P.auto : s.calidad;
      P.reducido = mqReduce.matches || s.movimiento === 'reducido';
      html.dataset.calidad = P.nivel;
      html.classList.toggle('reducido', P.reducido);
      if (antes !== P.nivel + P.reducido) dispatchEvent(new CustomEvent('ec:calidad', { detail: P.nivel }));
    },

    /* --- monitor de FPS: lo alimenta el bucle del fondo (particles.js) */
    _t: 0, _frames: 0, _malas: 0, _gracia: 0,
    frame(ahora) {
      if (EC.store.datos.calidad !== 'auto' || P.nivel === 'baja') return;
      if (ahora < P._gracia) { P._t = ahora; P._frames = 0; return; }
      if (!P._t) { P._t = ahora; return; }
      P._frames++;
      const dt = ahora - P._t;
      if (dt >= 2000) {
        const fps = P._frames * 1000 / dt;
        P._malas = fps < 34 ? P._malas + 1 : 0;
        P._t = ahora; P._frames = 0;
        if (P._malas >= 2) {
          P._malas = 0;
          P.auto = ORDEN[Math.max(0, ORDEN.indexOf(P.nivel) - 1)];
          P.aplicar();
          console.info('[eclipse] calidad ajustada automáticamente a', P.auto, '(' + fps.toFixed(0) + ' fps)');
        }
      }
    },
    /* durante transiciones pesadas no medimos (evita falsos negativos) */
    gracia(ms = 2500) { P._gracia = performance.now() + ms; }
  };

  mqReduce.addEventListener && mqReduce.addEventListener('change', () => P.aplicar());
  document.addEventListener('visibilitychange', () => P.gracia(3000));
  EC.perf = P;
})(window.EC);
