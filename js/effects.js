/* =====================================================================
   effects.js — Transiciones cinematográficas y microefectos
   ---------------------------------------------------------------------
   · eclipse(): un círculo de noche nace donde tocas y cubre la pantalla
   · fundido(): transición suave con desenfoque
   · estallido(): corazones, chispas doradas o estrellas
   · revelarPalabras(): texto que aparece palabra por palabra
   · estela dorada del cursor (solo ratón)
   Todo con Web Animations API: nativo, sin dependencias.
   ===================================================================== */
(function (EC) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
  const red = () => EC.perf.reducido;

  function puntoDe(ev) {
    if (ev && typeof ev.clientX === 'number' && (ev.clientX || ev.clientY)) return [ev.clientX, ev.clientY];
    if (ev && ev.currentTarget && ev.currentTarget.getBoundingClientRect) {
      const r = ev.currentTarget.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
    }
    if (ev && ev.getBoundingClientRect) { const r = ev.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
    return [innerWidth / 2, innerHeight / 2];
  }

  let enTransicion = false;
  const FX = {
    esperar,
    get ocupado() { return enTransicion; },

    /* Transición «eclipse» (la original, ahora con anillo dorado) */
    eclipse(cambio, ev) {
      if (red() || enTransicion) { cambio(); return Promise.resolve(); }
      enTransicion = true; EC.perf.gracia();
      const v = $('velo'), [x, y] = puntoDe(ev);
      v.style.setProperty('--vx', x + 'px'); v.style.setProperty('--vy', y + 'px');
      v.classList.add('on');
      return new Promise((res) => {
        const a = v.animate(
          [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(150vmax at ${x}px ${y}px)` }],
          { duration: 760, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards' });
        a.onfinish = () => {
          try { cambio(); } catch (e) { console.error(e); }
          res();
          const b = v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 720, easing: 'ease-out', fill: 'forwards' });
          b.onfinish = () => { v.getAnimations().forEach((k) => k.cancel()); v.classList.remove('on'); enTransicion = false; };
        };
      });
    },

    /* Fundido suave (para cambios menores) */
    fundido(cambio) {
      const m = $('main');
      if (red() || enTransicion) { cambio(); return Promise.resolve(); }
      enTransicion = true;
      return new Promise((res) => {
        m.animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(6px)' }], { duration: 260, easing: 'ease-in' }).onfinish = () => {
          try { cambio(); } catch (e) { console.error(e); }
          res();
          m.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 420, easing: 'ease-out' })
            .onfinish = () => { enTransicion = false; };
        };
      });
    },

    /* Estallido de partículas: 'corazones' | 'oro' | 'estrellas' */
    estallido(ev, tipo = 'corazones', cantidad) {
      if (red()) return;
      const [x, y] = Array.isArray(ev) ? ev : puntoDe(ev);
      const n = cantidad || EC.perf.conf.chispas;
      for (let i = 0; i < n; i++) {
        const e = document.createElement('span');
        e.className = 'chispa chispa-' + tipo;
        e.setAttribute('aria-hidden', 'true');
        if (tipo === 'corazones') e.textContent = '♥';
        if (tipo === 'estrellas') e.textContent = '✦';
        e.style.left = x + 'px'; e.style.top = y + 'px';
        document.body.append(e);
        const ang = (i / n) * Math.PI * 2 + Math.random() * .5, d = 40 + Math.random() * (tipo === 'oro' ? 90 : 55);
        const dx = Math.cos(ang) * d, dy = Math.sin(ang) * d - (tipo === 'oro' ? 10 : 30);
        const esc = tipo === 'oro' ? .6 + Math.random() : 1 + Math.random() * .4;
        e.animate([
          { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
          { transform: `translate(calc(-50% + ${dx * .7}px), calc(-50% + ${dy * .7}px)) scale(${esc})`, opacity: 1, offset: .55 },
          { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 18}px)) scale(${esc * .6})`, opacity: 0 }
        ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => e.remove();
      }
    },

    /* Divide un texto en palabras y lo revela progresivamente.
       Devuelve { listo: Promise, completar() } */
    revelarPalabras(el, texto, { retardo = 0, paso = 38, dur = 700 } = {}) {
      el.textContent = '';
      const palabras = String(texto).split(/(\s+)/);
      const spans = [];
      palabras.forEach((p) => {
        if (/^\s+$/.test(p)) { el.append(document.createTextNode(p)); return; }
        if (!p) return;
        const s = document.createElement('span'); s.className = 'palabra'; s.textContent = p; el.append(s); spans.push(s);
      });
      if (red()) return { listo: Promise.resolve(), completar() {} };
      const anims = spans.map((s, i) => s.animate(
        [{ opacity: 0, filter: 'blur(5px)', transform: 'translateY(6px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }],
        { duration: dur, delay: retardo + i * paso, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' }));
      const ultimo = anims[anims.length - 1];
      return {
        listo: ultimo ? ultimo.finished.catch(() => {}) : Promise.resolve(),
        completar() { anims.forEach((a) => { try { a.finish(); } catch (e) {} }); }
      };
    },

    /* Aparición estándar (blur + desplazamiento) */
    aparecer(el, { retardo = 0, dur = 900, y = 14, blur = 8, escala = 1 } = {}) {
      if (!el) return null;
      if (red()) { el.style.opacity = ''; return null; }
      return el.animate([
        { opacity: 0, transform: `translateY(${y}px) scale(${escala})`, filter: `blur(${blur}px)` },
        { opacity: 1, transform: 'none', filter: 'blur(0px)' }
      ], { duration: dur, delay: retardo, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    }
  };

  /* ---------- estela dorada del cursor */
  let ultimaChispa = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || red() || !EC.perf.conf.rastro || EC.CONFIG.animaciones.rastroDorado === false) return;
    if (document.body.dataset.screen === 'rd' || e.timeStamp - ultimaChispa < 45) return;
    ultimaChispa = e.timeStamp;
    const s = document.createElement('span'); s.className = 'rastro'; s.setAttribute('aria-hidden', 'true');
    s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; document.body.append(s);
    s.animate([{ opacity: .9, transform: 'scale(1)' }, { opacity: 0, transform: 'translateY(18px) scale(.2)' }], { duration: 700, easing: 'ease-out' })
      .onfinish = () => s.remove();
  }, { passive: true });

  EC.fx = FX;
})(window.EC);
