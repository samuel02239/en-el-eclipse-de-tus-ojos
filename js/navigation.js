/* =====================================================================
   navigation.js — Pantallas, historial y foco accesible
   ---------------------------------------------------------------------
   Pantallas: intro · carta · lib · rd · universo · final
   · Usa el historial del navegador: el botón «atrás» del celular
     regresa a la pantalla anterior en vez de cerrar la página.
   · Al cambiar de pantalla mueve el foco al título (lectores de pantalla).
   ===================================================================== */
(function (EC) {
  'use strict';
  const pantallas = {};
  let actual = 'intro';

  function mostrar(id) {
    document.querySelectorAll('.screen').forEach((s) => {
      const on = s.id === id;
      s.classList.toggle('on', on);
      s.hidden = !on;
    });
    document.body.dataset.screen = id;
    window.scrollTo(0, 0);
  }
  function enfocar(id) {
    const f = document.querySelector('#' + id + ' [data-foco]');
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } }
  }

  const N = {
    get actual() { return actual; },
    registrar(id, def) { pantallas[id] = def; },

    /* ir('lib', { ev, efecto: 'eclipse'|'fundido'|'ninguno', datos, push }) */
    ir(id, o = {}) {
      const previa = actual;
      const cambio = () => {
        if (pantallas[previa] && pantallas[previa].salir) { try { pantallas[previa].salir(id); } catch (e) { console.error(e); } }
        EC.ui && EC.ui.cerrarTodo();
        mostrar(id); actual = id;
        EC.cosmos.animo(id);
        if (o.push !== false) {
          const estado = { s: id, d: o.datos == null ? null : o.datos };
          if (o.reemplazar) history.replaceState(estado, ''); else history.pushState(estado, '');
        }
        if (pantallas[id] && pantallas[id].entrar) { try { pantallas[id].entrar(o.datos, previa); } catch (e) { console.error(e); } }
        if (o.foco !== false) enfocar(id);
        dispatchEvent(new CustomEvent('ec:pantalla', { detail: { id, previa } }));
      };
      const ef = o.efecto || 'eclipse';
      if (ef === 'ninguno') { cambio(); return Promise.resolve(); }
      return ef === 'fundido' ? EC.fx.fundido(cambio) : EC.fx.eclipse(cambio, o.ev);
    },

    iniciar() {
      history.replaceState({ s: 'intro', d: null }, '');
      addEventListener('popstate', (e) => {
        const st = e.state;
        if (EC.ui && EC.ui.hayModal()) { EC.ui.cerrarTodo(); }
        if (!st || !st.s || !document.getElementById(st.s)) { N.ir('intro', { push: false, efecto: 'fundido' }); return; }
        // el lector y el final necesitan el libro cargado
        if ((st.s === 'rd' || st.s === 'final') && !(EC.libro && EC.libro.caps.length)) { N.ir('lib', { push: false, efecto: 'fundido' }); return; }
        N.ir(st.s, { push: false, datos: st.d, efecto: 'fundido' });
      });
    }
  };
  EC.nav = N;
})(window.EC);
