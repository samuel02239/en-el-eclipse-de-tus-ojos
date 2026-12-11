/* =====================================================================
   secrets.js — Cartas secretas y carta especial
   ---------------------------------------------------------------------
   · Secretos escondidos (estrella del cielo, sello, corazón del índice,
     estrella central de la constelación, Lunita ×7, pie de página).
     Cada uno abre una pequeña carta con animación de revelado.
   · Carta especial: se desbloquea al terminar la historia
     (configurable en config.js → cartaEspecial.desbloqueo).
   ===================================================================== */
(function (EC) {
  'use strict';
  const CFG = EC.CONFIG;

  const SELLO = `<svg class="sello-svg" viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="selloG" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#b8334f"/><stop offset=".6" stop-color="#7d1832"/><stop offset="1" stop-color="#4a0d1e"/></radialGradient></defs>
    <path d="M50 4c8 0 10 5 17 7s13 1 17 8-1 12 2 18 8 9 6 16-8 8-10 15 1 13-6 17-12 0-18 4-8 9-16 9-10-5-16-9-13 0-18-4-3-11-6-17-9-9-9-16 5-10 6-16-4-12 0-18 10-6 17-8S42 4 50 4z" fill="url(#selloG)"/>
    <circle cx="50" cy="50" r="30" fill="none" stroke="#3d0816" stroke-opacity=".5" stroke-width="2"/>
    <circle cx="50" cy="50" r="27" fill="none" stroke="#e8909f" stroke-opacity=".25" stroke-width="1"/>
    <path d="M50 66c-15-11-17-22-9-26 5-2 8 1 9 4 1-3 4-6 9-4 8 4 6 15-9 26z" fill="#5e1024" stroke="#c4566f" stroke-opacity=".55" stroke-width="1"/>
    <ellipse cx="38" cy="30" rx="10" ry="5" fill="#fff" opacity=".16" transform="rotate(-30 38 30)"/></svg>`;
  EC.SELLO_SVG = SELLO;

  /* Carta pequeña reutilizable */
  function cartaModal({ titulo, parrafos, firma, clase = '', sello = true, sonido = 'secreto' }) {
    const c = document.createElement('div');
    c.className = 'carta-mini ' + clase;
    c.innerHTML = `${sello ? '<div class="cm-sello">' + SELLO + '</div>' : ''}<p class="cm-kick"></p><div class="cm-txt"></div><p class="cm-firma script"></p>`;
    c.querySelector('.cm-kick').textContent = titulo || '';
    const m = EC.ui.modal({ clase: 'modal-carta', etiqueta: titulo || 'Carta', contenido: c });
    const txt = c.querySelector('.cm-txt');
    let retardo = 650;
    (Array.isArray(parrafos) ? parrafos : [parrafos]).forEach((p) => {
      const e = document.createElement('p'); txt.append(e);
      const r = EC.fx.revelarPalabras(e, EC.fmt(p), { retardo, paso: 34 });
      retardo += String(p).split(/\s+/).length * 34 + 300;
      c.addEventListener('click', () => r.completar());
    });
    const f = c.querySelector('.cm-firma');
    if (firma) { f.textContent = EC.fmt(firma); EC.fx.aparecer(f, { retardo: retardo + 200, dur: 1200, blur: 4 }); } else f.remove();
    EC.audio.sfx(sonido);
    setTimeout(() => EC.fx.estallido(m.caja, 'oro', 16), 200);
    return m;
  }

  const lista = () => (EC.CONFIG.funciones.secretos === false ? [] : CFG.secretos || []);

  EC.secretos = {
    revelar(id) {
      const s = lista().find((x) => x.id === id);
      if (!s) return;
      const nuevo = EC.store.encontrarSecreto(id);
      cartaModal({ titulo: s.titulo || 'Un secreto', parrafos: s.texto, firma: s.firma || '', clase: 'secreta' });
      if (nuevo) {
        const r = EC.secretos.resumen();
        setTimeout(() => EC.ui.toast(`Secreto descubierto · ${r.encontrados} de ${r.total}`, { icono: '♥' }), 900);
      }
      document.querySelectorAll(`[data-secreto="${id}"]`).forEach((b) => b.classList.add('descubierto'));
    },
    resumen() {
      const ids = lista().map((s) => s.id);
      return { encontrados: EC.store.datos.secretos.filter((id) => ids.includes(id)).length, total: ids.length };
    },
    iniciar() {
      const ids = lista().map((s) => s.id);
      document.querySelectorAll('[data-secreto]').forEach((b) => {
        const id = b.dataset.secreto;
        if (!ids.includes(id)) { b.hidden = true; return; }
        if (EC.store.datos.secretos.includes(id)) b.classList.add('descubierto');
        b.addEventListener('click', (e) => { e.stopPropagation(); EC.fx.estallido(e, 'estrellas', 8); EC.secretos.revelar(id); });
      });
    }
  };

  /* ------------------------------------------------ carta especial */
  const CE = CFG.cartaEspecial || {};
  EC.especial = {
    get desbloqueada() {
      const d = EC.store.datos;
      if (d.cartaEspecial) return true;
      if (typeof CE.desbloqueo === 'number') return d.leidos.length >= CE.desbloqueo;
      return d.finalVisto;
    },
    comprobar() {
      if (this.desbloqueada && !EC.store.datos.cartaEspecial) { EC.store.set('cartaEspecial', true); return true; }
      return false;
    },
    pintarBoton(btn) {
      if (!btn) return;
      const ok = this.desbloqueada;
      btn.classList.toggle('bloqueada', !ok);
      btn.setAttribute('aria-label', ok ? 'Abrir la carta especial' : 'Carta especial: se desbloquea al terminar la historia');
      btn.querySelector('.cand') && (btn.querySelector('.cand').textContent = ok ? '' : '🔒');
    },
    abrir() {
      if (!this.desbloqueada) {
        EC.ui.toast(typeof CE.desbloqueo === 'number'
          ? `Esta carta se abre al leer ${CE.desbloqueo} capítulos`
          : 'Esta carta se abre al llegar al final de la historia', { icono: '🔒' });
        EC.lunita.decir('Paciencia… las cosas bonitas saben esperar 💌', { expresion: 'normal' });
        return;
      }
      this.comprobar();
      cartaModal({ titulo: CE.titulo || 'Carta especial', parrafos: CE.texto || [], firma: CE.firma, clase: 'especial', sonido: 'carta' });
    }
  };
})(window.EC);
