/* =====================================================================
   intro.js — Portada cinematográfica y apertura del regalo
   ---------------------------------------------------------------------
   FASE 1 el universo aparece · FASE 2 el eclipse ilumina la escena ·
   FASE 3 el título se revela · FASE 4 el sobre aparece flotando ·
   FASE 5 tocas el sobre · FASE 6 el sello se rompe · FASE 7 la carta
   emerge · FASE 8 transición a la dedicatoria.
   Botón discreto para saltar. En visitas posteriores la intro es breve.
   ===================================================================== */
(function (EC) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const CFG = EC.CONFIG;
  let anims = [], terminado = false, abriendo = false, apurar = false, tFin = 0;

  function A(el, kf, o) {
    if (!el) return null;
    const a = el.animate(kf, Object.assign({ fill: 'both', easing: 'cubic-bezier(.16,1,.3,1)' }, o));
    anims.push(a); return a;
  }
  const revelar = (el, delay, dur, extra = {}) => A(el, [
    { opacity: 0, filter: `blur(${extra.blur ?? 10}px)`, transform: `translateY(${extra.y ?? 12}px) scale(${extra.s ?? 1})` },
    { opacity: 1, filter: 'blur(0px)', transform: 'none' }], { delay, duration: dur });

  /* título en dos líneas equilibradas */
  function dosLineas(el, texto) {
    const p = texto.split(/\s+/);
    let mejor = 1, dif = Infinity;
    for (let k = 1; k < p.length; k++) {
      const d = Math.abs(p.slice(0, k).join(' ').length - p.slice(k).join(' ').length);
      if (d < dif) { dif = d; mejor = k; }
    }
    el.textContent = '';
    el.append(document.createTextNode(p.slice(0, mejor).join(' ')), document.createElement('br'), document.createTextNode(p.slice(mejor).join(' ')));
  }

  function finalizar() {
    if (terminado) return;
    terminado = true; clearTimeout(tFin);
    $('intro').classList.add('lista');
    $('saltarIntro').hidden = true;
    $('irBiblioteca').hidden = !EC.store.datos.introVista;
    EC.lunita.mostrar(true);
  }

  /* FASES 1-4 */
  function secuencia() {
    const intro = $('intro');
    if (EC.perf.reducido) { intro.classList.add('sin-anim'); finalizar(); EC.eclipse.montar($('eclIntro')); return; }
    const breve = EC.store.datos.introVista && CFG.animaciones.introCompletaSoloPrimeraVez !== false;
    const k = breve ? .42 : 1;
    // FASE 1 — el universo aparece
    A($('cosmos'), [{ opacity: 0 }, { opacity: 1 }], { duration: 1800 * k, easing: 'ease-out' });
    // FASE 2 — el eclipse ilumina la escena
    EC.eclipse.montar($('eclIntro'), { revelar: true, dur: 2.8 * k });
    A($('eclIntro').querySelector('.eclipse-css'), [{ opacity: 0, transform: 'scale(.86)', filter: 'blur(12px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], { delay: 500 * k, duration: 2400 * k });
    // FASE 3 — el título se revela (desenfoque → nitidez, de izquierda a derecha)
    revelar($('introKicker'), 1300 * k, 1200 * k, { blur: 8 });
    const t = $('tituloIntro');
    t.style.animationDelay = (1700 * k) + 'ms, 0s';
    t.style.animationDuration = (2600 * k) + 'ms, 9s';
    t.classList.add('revela');
    A(t, [{ opacity: 0, filter: 'blur(16px)', transform: 'scale(1.06)', letterSpacing: '.06em' }, { opacity: 1, filter: 'blur(0px)', transform: 'none', letterSpacing: '0em' }], { delay: 1700 * k, duration: 2600 * k });
    A($('introOrn'), [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'none' }], { delay: 3300 * k, duration: 1100 * k });
    revelar($('para'), 3550 * k, 1100 * k, { blur: 6 });
    // FASE 4 — el sobre aparece flotando
    A($('sobre'), [{ opacity: 0, transform: 'translateY(60px) rotateX(25deg) scale(.9)', filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], { delay: 4050 * k, duration: 1400 * k });
    revelar($('introHint'), 4900 * k, 900 * k, { blur: 4, y: 6 });
    tFin = setTimeout(finalizar, 5000 * k);
  }

  function saltar() {
    anims.forEach((a) => { try { a.finish(); } catch (e) {} });
    $('intro').getAnimations({ subtree: true }).forEach((a) => {
      const it = a.effect && a.effect.getTiming ? a.effect.getTiming().iterations : 1;
      if (it !== Infinity) { try { a.finish(); } catch (e) {} }
    });
    finalizar();
  }

  /* inclinación 3D del sobre con el cursor */
  function inclinar(e) {
    if (abriendo || EC.perf.reducido || e.pointerType !== 'mouse') return;
    const r = $('sobre').getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
    const s = $('sobre3d').style;
    s.setProperty('--ry', (nx * 22).toFixed(2) + 'deg'); s.setProperty('--rx', (-ny * 16).toFixed(2) + 'deg');
    s.setProperty('--gx', (nx * 100 + 50).toFixed(1) + '%'); s.setProperty('--gy', (ny * 100 + 50).toFixed(1) + '%');
  }
  function enderezar() { const s = $('sobre3d').style; ['--ry', '--rx', '--gx', '--gy'].forEach((p) => s.removeProperty(p)); }

  /* FASES 5-8 */
  async function abrir(ev) {
    if (abriendo) { apurar = true; return; }
    if (!terminado) saltar();
    abriendo = true; apurar = false;
    enderezar();
    const sobre = $('sobre3d'), escena = $('sobre');
    escena.classList.add('abriendo');
    escena.setAttribute('aria-label', 'Abriendo el regalo…');
    const r = escena.getBoundingClientRect(), centro = [r.left + r.width / 2, r.top + r.height * .55];
    const esperar = (ms) => (apurar || EC.perf.reducido) ? Promise.resolve() : EC.fx.esperar(ms);
    const red = EC.perf.reducido;

    if (!red) {
      // FASE 6 — el sello brilla y se rompe
      EC.audio.sfx('sello');
      EC.fx.estallido(centro, 'corazones');
      sobre.querySelector('.sb-sello').animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.6) drop-shadow(0 0 12px #ecc47e)' }, { filter: 'brightness(1)' }], { duration: 420 });
      await esperar(320);
      sobre.querySelector('.sb-sello-izq').animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(-26%, 22%) rotate(-28deg)', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
      sobre.querySelector('.sb-sello-der').animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(26%, 24%) rotate(30deg)', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'forwards' });
      await esperar(380);
      // la solapa se abre (pasa detrás de la carta a mitad de camino)
      EC.audio.sfx('sobre');
      sobre.querySelector('.sb-solapa').animate([
        { transform: 'translateZ(8px) rotateX(0deg)' },
        { transform: 'translateZ(8px) rotateX(90deg)', offset: .5 },
        { transform: 'translateZ(0px) rotateX(180deg)' }], { duration: 850, easing: 'cubic-bezier(.6,.05,.3,1)', fill: 'forwards' });
      await esperar(650);
      // FASE 7 — la carta emerge con polvo dorado
      sobre.querySelector('.sb-carta').animate([{ transform: 'translateZ(3px) translateY(0)' }, { transform: 'translateZ(3px) translateY(-62%)' }],
        { duration: 1000, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      EC.audio.sfx('carta');
      setTimeout(() => { const rr = escena.getBoundingClientRect(); EC.fx.estallido([rr.left + rr.width / 2, rr.top], 'oro', EC.perf.conf.chispas + 8); }, 250);
      EC.eclipse.pulso();
      await esperar(900);
      escena.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(1.08) translateY(-10px)', opacity: .85 }], { duration: 500, fill: 'forwards', easing: 'ease-in' });
    }
    EC.store.set('introVista', true);
    // FASE 8 — transición cinematográfica a la carta
    await EC.nav.ir('carta', { ev: centro });
  }

  function reiniciarSobre() {
    abriendo = false; apurar = false;
    const escena = $('sobre'); escena.classList.remove('abriendo');
    escena.setAttribute('aria-label', 'Abrir el regalo de ' + CFG.de);
    escena.getAnimations({ subtree: true }).forEach((a) => {
      const it = a.effect && a.effect.getTiming ? a.effect.getTiming().iterations : 1;
      if (it !== Infinity && !anims.includes(a)) a.cancel();
    });
  }

  EC.intro = {
    iniciar() {
      dosLineas($('tituloIntro'), CFG.titulo);
      $('tituloIntro').setAttribute('aria-label', CFG.titulo);
      $('introKicker').textContent = CFG.subtitulo;
      $('para').textContent = `Un regalo de ${CFG.de} para ${CFG.para}`;
      document.querySelector('.sb-para').textContent = EC.fmt(CFG.cartaSaludo);
      document.querySelectorAll('.sb-sello-izq, .sb-sello-der').forEach((s) => { s.innerHTML = EC.SELLO_SVG; });

      const sobre = $('sobre');
      sobre.setAttribute('aria-label', 'Abrir el regalo de ' + CFG.de);
      sobre.addEventListener('click', abrir);
      sobre.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(e); } });
      sobre.addEventListener('pointermove', inclinar);
      sobre.addEventListener('pointerleave', enderezar);
      $('saltarIntro').addEventListener('click', saltar);
      $('irBiblioteca').addEventListener('click', (e) => EC.nav.ir('lib', { ev: e }));

      EC.nav.registrar('intro', {
        entrar() { reiniciarSobre(); finalizar(); EC.eclipse.montar($('eclIntro')); },
        salir() { EC.eclipse.desmontar($('eclIntro')); }
      });
    },
    comenzar() { secuencia(); }
  };
})(window.EC);
