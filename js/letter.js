/* =====================================================================
   letter.js — La carta de bienvenida
   ---------------------------------------------------------------------
   El papel se despliega, el saludo aparece, el texto ORIGINAL se revela
   palabra por palabra y al final se escribe la firma. Tocar la carta
   completa la animación al instante. Botón: «Entrar a nuestro universo».
   ===================================================================== */
(function (EC) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const CFG = EC.CONFIG;
  let vista = false, revelado = null, anims = [];

  function completar() {
    if (revelado) revelado.completar();
    anims.forEach((a) => { try { a.finish(); } catch (e) {} });
    $('cartaFirma').classList.add('escrita');
  }

  function animar() {
    const doc = $('cartaDoc');
    anims = [];
    $('cartaFirma').classList.remove('escrita');
    if (EC.perf.reducido || vista) {
      $('cartaTxt').textContent = EC.fmt(CFG.carta);
      $('cartaFirma').classList.add('escrita');
      return;
    }
    const A = (el, kf, o) => { const a = el.animate(kf, Object.assign({ fill: 'both', easing: 'cubic-bezier(.16,1,.3,1)' }, o)); anims.push(a); return a; };
    // el papel se despliega desde sus pliegues
    A(doc, [
      { opacity: 0, transform: 'perspective(1400px) rotateX(62deg) translateY(50px) scale(.86)', clipPath: 'inset(42% 0px 42% 0px round 3px)' },
      { opacity: 1, transform: 'perspective(1400px) rotateX(18deg) translateY(16px) scale(.95)', clipPath: 'inset(18% 0px 18% 0px round 3px)', offset: .45 },
      { opacity: 1, transform: 'none', clipPath: 'inset(-90px -60px -90px -60px round 3px)' }], { duration: 1500 });
    setTimeout(() => { const r = doc.getBoundingClientRect(); EC.fx.estallido([r.left + r.width / 2, r.top + 40], 'oro', EC.perf.conf.chispas); }, 500);
    A($('cartaPara'), [{ opacity: 0, filter: 'blur(8px)', transform: 'translateY(8px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { delay: 800, duration: 1100 });
    A(doc.querySelector('.carta-orn'), [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { delay: 1150, duration: 900 });
    revelado = EC.fx.revelarPalabras($('cartaTxt'), EC.fmt(CFG.carta), { retardo: 1350, paso: 46, dur: 800 });
    const palabras = EC.fmt(CFG.carta).split(/\s+/).length;
    const tFirma = 1350 + palabras * 46 + 500;
    setTimeout(() => { if (EC.nav.actual === 'carta') $('cartaFirma').classList.add('escrita'); }, tFirma);
    A($('entrar'), [{ opacity: 0, transform: 'translateY(12px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { delay: tFirma + 900, duration: 900 });
  }

  EC.carta = {
    iniciar() {
      $('cartaPara').textContent = EC.fmt(CFG.cartaSaludo);
      $('cartaTxt').textContent = EC.fmt(CFG.carta);
      $('cartaFirma').textContent = EC.fmt(CFG.cartaFirma);
      $('entrar').textContent = CFG.botonCarta || 'Entrar a nuestro universo';
      $('cartaDoc').addEventListener('click', (e) => { if (!e.target.closest('[data-secreto]')) completar(); });
      $('entrar').addEventListener('click', (e) => { completar(); EC.nav.ir('lib', { ev: e }); });
      EC.nav.registrar('carta', {
        entrar() {
          animar(); vista = true;
          // saludo original de Lunita al abrir el regalo
          setTimeout(() => { EC.lunita.mostrar(true); EC.lunita.decir(EC.fmt(CFG.lunita.saludo), { ms: 6000, animacion: 'salta' }); }, EC.perf.reducido ? 300 : 1900);
        },
        salir() { completar(); }
      });
    }
  };
})(window.EC);
