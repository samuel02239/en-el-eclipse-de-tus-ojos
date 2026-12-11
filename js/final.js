/* =====================================================================
   final.js — Escena final cinematográfica
   ---------------------------------------------------------------------
   Eclipse iluminado, la página «Continuará…» del PDF (sin cambios),
   la constelación del corazón, el libro cerrándose lentamente, pétalos,
   Lunita celebrando y el texto final configurable.
   Botones: Volver a leer · Regresar a los capítulos ·
            Ver la constelación · Abrir una carta especial.
   ===================================================================== */
(function (EC) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const CFG = EC.CONFIG;
  let libro = null, constel = null, anims = [];

  function pintarPdf() {
    const fin = EC.libro.caps[EC.libro.indiceFin];
    const t = $('finPdfTit'), l = $('finPdfLema');
    t.textContent = fin && fin.lineas[0] ? fin.lineas[0] : 'Continuará…';
    l.textContent = '';
    const resto = fin ? fin.lineas.slice(1) : CFG.lema.split('… ');
    resto.forEach((linea, k) => { if (k) l.append(document.createElement('br')); l.append(document.createTextNode(linea)); });
  }

  function secuencia() {
    anims.forEach((a) => a.cancel()); anims = [];
    if (EC.perf.reducido) return;
    const orden = ['finPdfTit', 'finPdfLema', 'finEscena', 'finTexto', 'finTitulo', 'finFirma', 'finAcciones'];
    orden.forEach((id, k) => {
      const a = EC.fx.aparecer($(id), { retardo: 500 + k * 650, dur: 1400, blur: 10, y: 16 });
      if (a) anims.push(a);
    });
  }

  EC.final = {
    ir(ev) { return EC.nav.ir('final', { ev }); },
    iniciar() {
      $('finTexto').textContent = EC.fmt(CFG.final.texto);
      $('finTitulo').textContent = EC.fmt(CFG.final.titulo);
      $('finFirma').textContent = EC.fmt(CFG.final.firma);
      libro = EC.Libro($('finLibro'), { clase: 'libro-final', interactivo: true });
      if (EC.libro.portadaURL) libro.portada(EC.libro.portadaURL);
      addEventListener('ec:portada', (e) => libro.portada(e.detail));

      $('finReleer').addEventListener('click', (e) => EC.lector.abrir(EC.libro.legibles[0] ?? 0, { ev: e }));
      $('finCaps').addEventListener('click', (e) => EC.nav.ir('lib', { ev: e }));
      $('finConst').addEventListener('click', (e) => EC.universo.ir(e));
      $('finCarta').addEventListener('click', () => EC.especial.abrir());
      if (EC.CONFIG.funciones.constelacion === false) $('finConst').hidden = true;

      EC.nav.registrar('final', {
        entrar() {
          EC.store.set('finalVisto', true);
          const nueva = EC.especial.comprobar();
          pintarPdf();
          EC.eclipse.montar($('eclFin'), { revelar: true, dur: 3 });
          if (!constel) constel = EC.constelacion.crear($('finConst2'), {});
          constel.actualizar(EC.libro.legibles);
          // el libro empieza abierto y se cierra lentamente
          libro.abiertoSinAnimar();
          setTimeout(() => libro.cerrar(true), EC.perf.reducido ? 0 : 2600);
          secuencia();
          EC.especial.pintarBoton($('finCarta'));
          EC.lunita.mostrar(true);
          setTimeout(() => {
            EC.audio.sfx('celebracion');
            EC.lunita.celebrar(EC.fmt(CFG.lunita.finalLibro));
            const r = $('eclFin').getBoundingClientRect();
            EC.fx.estallido([r.left + r.width / 2, r.top + r.height / 2], 'oro', EC.perf.conf.chispas + 10);
            EC.eclipse.pulso();
          }, 1500);
          if (nueva) setTimeout(() => EC.ui.toast('Se desbloqueó una carta especial 💌', { icono: '✉', ms: 5000 }), 5200);
        },
        salir() { EC.eclipse.desmontar($('eclFin')); }
      });
    }
  };
})(window.EC);
