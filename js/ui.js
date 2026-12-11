/* =====================================================================
   ui.js — Controles flotantes, avisos y diálogos accesibles
   ---------------------------------------------------------------------
   · Botón de sonido siempre visible + panel de ajustes
     (sonido, volumen, calidad gráfica, movimiento reducido, progreso)
   · toast(): avisos breves y elegantes
   · modal(): diálogos con foco gestionado, Escape y clic fuera
   ===================================================================== */
(function (EC) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const abiertos = [];

  /* ------------------------------------------------ diálogos */
  function modal({ clase = '', etiqueta = '', contenido, alCerrar, cerrarTexto = 'Cerrar' }) {
    const previo = document.activeElement;
    const capa = document.createElement('div');
    capa.className = 'modal-capa ' + clase;
    capa.innerHTML = `<div class="modal" role="dialog" aria-modal="true" tabindex="-1"><button class="modal-x" type="button" aria-label="${cerrarTexto}">✕</button></div>`;
    const caja = capa.querySelector('.modal');
    if (etiqueta) caja.setAttribute('aria-label', etiqueta);
    if (contenido) caja.append(contenido);
    document.body.append(capa);
    document.body.classList.add('con-modal');
    requestAnimationFrame(() => capa.classList.add('on'));
    const obj = {
      capa, caja,
      cerrar() {
        const i = abiertos.indexOf(obj); if (i < 0) return;
        abiertos.splice(i, 1);
        capa.classList.remove('on'); capa.classList.add('fuera');
        setTimeout(() => capa.remove(), EC.perf.reducido ? 0 : 420);
        if (!abiertos.length) document.body.classList.remove('con-modal');
        if (alCerrar) alCerrar();
        if (previo && previo.focus && document.contains(previo)) { try { previo.focus({ preventScroll: true }); } catch (e) {} }
      }
    };
    capa.addEventListener('click', (e) => { if (e.target === capa) obj.cerrar(); });
    caja.querySelector('.modal-x').addEventListener('click', () => obj.cerrar());
    // foco atrapado dentro del diálogo
    caja.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = [...caja.querySelectorAll('button,[href],input,select,[tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    abiertos.push(obj);
    setTimeout(() => { const f = caja.querySelector('[data-autofoco]') || caja; try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }, 60);
    return obj;
  }

  /* ------------------------------------------------ avisos */
  let tt = 0;
  function toast(texto, { icono = '✦', ms = 3600 } = {}) {
    const t = $('toast');
    t.innerHTML = '<span class="toast-ico" aria-hidden="true"></span><span class="toast-txt"></span>';
    t.querySelector('.toast-ico').textContent = icono;
    t.querySelector('.toast-txt').textContent = texto;
    t.classList.add('on'); clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove('on'), ms);
  }

  /* ------------------------------------------------ sonido */
  function pintarSonido() {
    const b = $('btnSonido'), on = EC.store.datos.sonido;
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Silenciar sonido' : 'Activar sonido');
    b.title = on ? 'Sonido activado' : 'Sonido desactivado';
    b.classList.toggle('activo', on);
  }

  /* ------------------------------------------------ ajustes */
  function abrirAjustes() {
    const s = EC.store.datos;
    const c = document.createElement('div');
    c.className = 'ajustes';
    c.innerHTML = `
      <h2 class="script oro">Ajustes</h2>
      <div class="aj-fila">
        <span class="aj-et">Sonido</span>
        <button type="button" class="interruptor" id="ajSonido" role="switch" aria-checked="${s.sonido}"><i></i><span class="sr">Sonido</span></button>
      </div>
      <label class="aj-fila"><span class="aj-et">Volumen</span>
        <input type="range" id="ajVol" min="0" max="1" step="0.05" value="${EC.audio.nivel}" aria-label="Volumen"></label>
      <div class="aj-fila col"><span class="aj-et" id="ajCalEt">Calidad gráfica</span>
        <div class="segmentos" role="radiogroup" aria-labelledby="ajCalEt">
          ${['auto', 'alta', 'media', 'baja'].map((k) => `<button type="button" role="radio" data-cal="${k}" aria-checked="${s.calidad === k}">${k === 'auto' ? 'Automática' : k[0].toUpperCase() + k.slice(1)}</button>`).join('')}
        </div>
        <small class="aj-nota">Ahora: <b>${EC.perf.nivel}</b>${s.calidad === 'auto' ? ' (elegida según tu equipo)' : ''}</small>
      </div>
      <div class="aj-fila">
        <span class="aj-et">Reducir animaciones</span>
        <button type="button" class="interruptor" id="ajMov" role="switch" aria-checked="${s.movimiento === 'reducido'}"><i></i><span class="sr">Reducir animaciones</span></button>
      </div>
      <div class="aj-fila col">
        <span class="aj-et">Progreso de lectura</span>
        <small class="aj-nota">${EC.store.disponible ? 'Se guarda solo en este dispositivo.' : 'Este navegador no permite guardar: el progreso dura mientras la página esté abierta.'}</small>
        <button type="button" class="btn-linea peligro" id="ajReset">Reiniciar progreso</button>
      </div>`;
    const m = modal({ clase: 'modal-ajustes', etiqueta: 'Ajustes', contenido: c });
    const sw = (btn, fn) => btn.addEventListener('click', () => { const v = btn.getAttribute('aria-checked') !== 'true'; btn.setAttribute('aria-checked', String(v)); fn(v); });
    sw(c.querySelector('#ajSonido'), (v) => { v ? EC.audio.activar() : EC.audio.desactivar(); });
    c.querySelector('#ajVol').addEventListener('input', (e) => EC.audio.volumen(+e.target.value));
    c.querySelectorAll('[data-cal]').forEach((b) => b.addEventListener('click', () => {
      c.querySelectorAll('[data-cal]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      EC.store.set('calidad', b.dataset.cal);
      if (b.dataset.cal === 'auto') EC.perf.auto = EC.perf._detectada;
      EC.perf.aplicar();
      c.querySelector('.aj-nota b').textContent = EC.perf.nivel;
    }));
    sw(c.querySelector('#ajMov'), (v) => { EC.store.set('movimiento', v ? 'reducido' : 'auto'); EC.perf.aplicar(); });
    const reset = c.querySelector('#ajReset');
    reset.addEventListener('click', () => {
      if (reset.dataset.confirmar !== '1') { reset.dataset.confirmar = '1'; reset.textContent = '¿Seguro? Toca otra vez para borrar'; return; }
      EC.store.reiniciarLectura();
      m.cerrar(); toast('Progreso reiniciado. La historia vuelve a empezar 🌙');
      dispatchEvent(new CustomEvent('ec:progreso'));
    });
  }

  EC.ui = {
    modal, toast,
    hayModal: () => abiertos.length > 0,
    cerrarTodo() { [...abiertos].forEach((m) => m.cerrar()); },
    cerrarUltimo() { const m = abiertos[abiertos.length - 1]; if (m) { m.cerrar(); return true; } return false; },
    iniciar() {
      const bs = $('btnSonido');
      if (EC.CONFIG.funciones.sonido === false) bs.hidden = true;
      bs.addEventListener('click', () => { EC.audio.alternar(); if (EC.audio.activo) EC.ui.toast('Sonido activado · música instrumental original', { icono: '♪' }); });
      addEventListener('ec:sonido', pintarSonido);
      pintarSonido();
      $('btnAjustes').addEventListener('click', abrirAjustes);
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && abiertos.length) { e.stopImmediatePropagation(); EC.ui.cerrarUltimo(); } }, true);
    }
  };
})(window.EC);
