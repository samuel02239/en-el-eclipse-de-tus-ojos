/* =====================================================================
   main.js — Arranque de la experiencia
   ---------------------------------------------------------------------
   Orden: configuración → calidad gráfica → fondo → interfaz → pantallas
   → intro. El PDF y Three.js se cargan en segundo plano para que la
   portada aparezca al instante.
   ===================================================================== */
(function (EC) {
  'use strict';
  const CFG = EC.CONFIG;
  const $ = (id) => document.getElementById(id);

  function aplicarColores() {
    const c = CFG.colores || {}, s = document.documentElement.style;
    const mapa = { noche: '--noche', cosmos: '--cosmos', galaxia: '--galaxia', vino: '--vino', oro: '--oro', oroMetalico: '--oro-m', rosa: '--rosa', marfil: '--marfil', blanco: '--blanco' };
    for (const k in mapa) if (c[k]) s.setProperty(mapa[k], c[k]);
  }

  function arrancar() {
    try {
      document.title = CFG.titulo;
      aplicarColores();
      EC.perf._detectada = EC.perf.auto;
      EC.store.set('visitas', EC.store.datos.visitas + 1);
      EC.perf.aplicar();
      document.documentElement.classList.add('js');

      EC.cosmos.iniciar();
      EC.ui.iniciar();
      EC.lunita.iniciar();
      EC.secretos.iniciar();
      EC.universo.iniciar();
      EC.intro.iniciar();
      EC.carta.iniciar();
      EC.biblioteca.iniciar();
      EC.lector.iniciar();
      EC.final.iniciar();
      EC.nav.iniciar();
      EC.audio.prepararReanudacion();

      EC.intro.comenzar();
      // recursos pesados en segundo plano
      setTimeout(() => { EC.libro.cargar().catch(() => {}); }, 350);
    } catch (e) {
      console.error('[eclipse] error al iniciar', e);
      // Plan B: que el regalo siempre se pueda abrir
      document.documentElement.classList.add('reducido');
      const intro = $('intro'); if (intro) { intro.hidden = false; intro.classList.add('on', 'lista', 'sin-anim'); }
    }
    console.log('%c♥ ' + CFG.titulo + ' — hecho a mano por ' + CFG.de, 'color:#ecc47e;font:italic 18px Georgia');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})(window.EC);
