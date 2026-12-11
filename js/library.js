/* =====================================================================
   library.js — Biblioteca digital
   ---------------------------------------------------------------------
   Libro 3D sobre un pedestal de luz, progreso (porcentaje, capítulos
   leídos, último visitado), botón «Continuar donde lo dejaste» e índice
   editorial con estados: No leído · En progreso · Leído (estrella).
   Mantiene el orden original del PDF.
   ===================================================================== */
(function (EC) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const CFG = EC.CONFIG;
  let libro = null, abriendo = false;

  const ESTADOS = { nuevo: ['', 'No leído'], progreso: ['◐', 'En progreso'], leido: ['★', 'Leído'] };

  function continuarIndice() {
    const u = EC.store.datos.ultimo, caps = EC.libro.caps;
    return u >= 0 && caps[u] ? u : (EC.libro.legibles[0] ?? 0);
  }

  function pintarStats() {
    const caps = EC.libro.caps, d = EC.store.datos;
    const leg = EC.libro.legibles, tot = leg.length;
    const ok = d.leidos.filter((i) => caps[i] && !caps[i].fin).length;
    // porcentaje del libro: suma del avance de cada capítulo
    const pct = tot ? Math.round(leg.reduce((s, i) => s + (d.leidos.includes(i) ? 1 : (d.avance[i] || 0)), 0) / tot * 100) : 0;
    $('pr').style.width = pct + '%';
    $('libPct').textContent = pct + '%';
    $('prt').textContent = ok ? `Has leído ${ok} de ${tot}` : 'Tu historia te espera';
    const u = d.ultimo;
    if (u >= 0 && caps[u]) {
      $('libUltimo').textContent = caps[u].fin ? 'Último: el final de la historia' : `Último: ${EC.libro.etiqueta(u)} · ${caps[u].titulo}`;
      $('libUltimo').hidden = false;
    } else $('libUltimo').hidden = true;
    $('seguir').textContent = u >= 0 ? 'Continuar donde lo dejaste' : 'Empezar a leer';
    $('seguir').disabled = false;
  }

  /* índice de capítulos (mismo contenido que el original, más estados) */
  function pintaLista() {
    const lista = $('lista'), caps = EC.libro.caps;
    lista.innerHTML = '';
    caps.forEach((c, i) => {
      if (c.fin) return;
      const est = EC.store.estado(i), [ico, txt] = ESTADOS[est];
      const avance = est === 'leido' ? 1 : (EC.store.datos.avance[i] || 0);
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cap estado-' + est + (est === 'leido' ? ' leido' : '');
      b.innerHTML = `<span class="cap-n" aria-hidden="true"></span>
        <span class="cap-cuerpo"><span class="cap-et"></span><b class="cap-tit"></b><i class="cap-ref"></i></span>
        <span class="cap-meta"><span class="cap-estado"><span class="cap-ico" aria-hidden="true"></span><span class="cap-txt"></span></span>
        <span class="cap-min"></span><span class="cap-barra" aria-hidden="true"><i></i></span></span>`;
      b.querySelector('.cap-n').textContent = EC.libro.numero(i);
      b.querySelector('.cap-et').textContent = c.ded ? '' : EC.libro.etiqueta(i);
      b.querySelector('.cap-tit').textContent = c.titulo;
      b.querySelector('.cap-ref').textContent = c.ref || (c.ded ? 'Para empezar' : '');
      b.querySelector('.cap-ico').textContent = ico;
      b.querySelector('.cap-txt').textContent = txt;
      b.querySelector('.cap-min').textContent = c.minutos + ' min';
      b.querySelector('.cap-barra i').style.width = Math.round(avance * 100) + '%';
      b.setAttribute('aria-label', `${c.ded ? 'Dedicatoria' : EC.libro.etiqueta(i)}: ${c.titulo}. ${c.ref ? c.ref + '. ' : ''}${txt}. ${c.minutos} minutos de lectura.`);
      if (i === EC.store.datos.ultimo) b.classList.add('ultimo');
      li.style.setProperty('--i', lista.children.length);
      b.addEventListener('click', (e) => elegir(i, b, e));
      li.append(b); lista.append(li);
    });
    pintarStats();
  }

  /* al elegir: el elemento se ilumina, el libro se abre y entramos al lector */
  async function elegir(i, boton, ev) {
    if (abriendo) return;
    abriendo = true;
    try {
      if (boton) boton.classList.add('elegido');
      EC.audio.sfx('toque');
      const r = libro && libro.el.getBoundingClientRect();
      const visible = r && r.bottom > 60 && r.top < innerHeight - 60;
      if (visible && !EC.perf.reducido) { EC.audio.sfx('pagina'); await libro.abrir(); }
      else await EC.fx.esperar(EC.perf.reducido ? 0 : 280);
      await EC.lector.abrir(i, { ev, continuar: i === EC.store.datos.ultimo });
    } finally { abriendo = false; }
  }

  function error() {
    $('cargando').hidden = true;
    const er = $('err'); er.hidden = false;
    er.textContent = `No pude abrir "${CFG.pdf}". Revisa que el PDF esté en esa ruta (carpeta pdf/, con el mismo nombre) y que abras la página desde su enlace de GitHub Pages o un servidor local (no haciendo doble clic en el archivo).`;
    $('seguir').disabled = true;
  }

  /* aviso único cuando el PDF trae capítulos nuevos */
  let anunciado = false;
  function anunciarNuevos() {
    const n = EC.libro.nuevos;
    if (anunciado || !n || EC.nav.actual !== 'lib') return;
    anunciado = true;
    const txt = n === 1 ? '1 capítulo nuevo' : `${n} capítulos nuevos`;
    setTimeout(() => EC.ui.toast(`¡Hay ${txt} esperándote!`, { icono: '✦', ms: 5000 }), 900);
    const frase = CFG.lunita && CFG.lunita.nuevosCapitulos;
    if (frase) setTimeout(() => EC.lunita.decir(EC.fmt(frase.replace(/\{n\}/g, txt)), { expresion: 'feliz', animacion: 'salta', ms: 6000 }), 2200);
  }

  EC.biblioteca = {
    pintar: () => { if (EC.libro.estado === 'listo') pintaLista(); },
    elegir,
    iniciar() {
      libro = EC.Libro($('libroHost'));
      const host = $('libroHost');
      host.setAttribute('role', 'button'); host.tabIndex = 0;
      host.setAttribute('aria-label', 'Abrir el libro «' + CFG.titulo + '»');
      const abrirLibro = (e) => { if (EC.libro.estado === 'listo') elegir(continuarIndice(), null, e); };
      host.addEventListener('click', abrirLibro);
      host.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirLibro(e); } });
      if (EC.libro.portadaURL) libro.portada(EC.libro.portadaURL);
      addEventListener('ec:portada', (e) => libro.portada(e.detail));
      addEventListener('ec:libro', () => { $('cargando').hidden = true; pintaLista(); anunciarNuevos(); });
      addEventListener('ec:libro-error', error);
      addEventListener('ec:progreso', () => EC.biblioteca.pintar());

      $('seguir').disabled = true;
      $('seguir').addEventListener('click', (e) => { if (EC.libro.estado === 'listo') elegir(continuarIndice(), null, e); });
      $('libUniverso').addEventListener('click', (e) => EC.universo.ir(e));
      $('libGaleria').addEventListener('click', () => EC.galeria.abrir());
      $('libCine').addEventListener('click', () => EC.cine.abrir());
      if (EC.CONFIG.funciones.cine === false) $('libCine').hidden = true;
      if (EC.CONFIG.funciones.constelacion === false) $('libUniverso').hidden = true;
      $('firma').textContent = EC.fmt(CFG.firmaBiblioteca);
      $('libLema').prepend(document.createTextNode(CFG.lema + ' '));

      EC.nav.registrar('lib', {
        entrar(_, previa) {
          $('libGaleria').hidden = !EC.galeria.disponible;
          EC.lunita.mostrar(true);
          if (EC.libro.estado === 'listo') { pintaLista(); anunciarNuevos(); }
          else if (EC.libro.estado === 'error') error();
          // al volver del lector, el libro se cierra suavemente
          if (previa === 'rd' || previa === 'final') {
            libro.abiertoSinAnimar();
            setTimeout(() => libro.cerrar(true), EC.perf.reducido ? 0 : 500);
          } else if (libro.abierto) libro.cerrar();
          if (previa === 'carta' || Math.random() < .25) setTimeout(() => EC.lunita.biblioteca(), 1400);
        }
      });
    }
  };
})(window.EC);
