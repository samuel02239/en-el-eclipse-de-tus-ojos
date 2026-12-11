/* =====================================================================
   lunita.js — Lunita, la mascota celestial
   ---------------------------------------------------------------------
   Un pequeño eclipse con gafas: ojos que siguen al cursor, parpadeo,
   inclinación, expresiones (normal · feliz · sorpresa · dormida),
   mensajes sin repetición, consejos, reacciones a cada capítulo y
   celebraciones. En el celular se encoge y se aparta al desplazarse
   para no tapar la lectura.
   ===================================================================== */
(function (EC) {
  'use strict';
  const L = EC.CONFIG.lunita;
  const $ = (id) => document.getElementById(id);
  let raiz, globo, svg, pupilas, tGlobo = 0, tCara = 0, tSueno = 0, toques = 0, tToques = 0, ultimoScroll = 0, tScroll = 0;

  /* bolsa barajada: nunca repite la misma frase seguida */
  const bolsas = {};
  function sacar(nombre, lista) {
    if (!lista || !lista.length) return '';
    let b = bolsas[nombre];
    if (!b || !b.length) {
      b = bolsas[nombre] = lista.map((_, i) => i).sort(() => Math.random() - .5);
      if (b.length > 1 && b[b.length - 1] === bolsas['_ult_' + nombre]) b.reverse();
    }
    const i = b.pop(); bolsas['_ult_' + nombre] = i;
    return EC.fmt(lista[i]);
  }

  const SVG = `
  <svg class="ln-svg" viewBox="0 0 160 168" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="lnCuerpo" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#3d3282"/><stop offset=".5" stop-color="#1f1857"/><stop offset="1" stop-color="#0a0824"/></radialGradient>
      <linearGradient id="lnOro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3cf"/><stop offset=".45" stop-color="#ecc47e"/><stop offset="1" stop-color="#b98a3e"/></linearGradient>
      <radialGradient id="lnHalo" cx="50%" cy="50%" r="50%"><stop offset=".62" stop-color="#ecc47e" stop-opacity="0"/><stop offset=".74" stop-color="#ecc47e" stop-opacity=".5"/><stop offset=".86" stop-color="#e8909f" stop-opacity=".16"/><stop offset="1" stop-color="#e8909f" stop-opacity="0"/></radialGradient>
      <radialGradient id="lnBrillo"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="lnMejilla"><stop offset="0" stop-color="#f4a0b2" stop-opacity=".95"/><stop offset="1" stop-color="#e8909f" stop-opacity="0"/></radialGradient>
      <linearGradient id="lnCorazon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8ea6"/><stop offset="1" stop-color="#b3204a"/></linearGradient>
      <linearGradient id="lnLente" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#b8a6ff" stop-opacity=".12"/></linearGradient>
    </defs>
    <circle class="ln-halo" cx="80" cy="90" r="74" fill="url(#lnHalo)"/>
    <ellipse class="ln-orbita" cx="80" cy="92" rx="70" ry="16" fill="none" stroke="url(#lnOro)" stroke-width="1.4" opacity=".55" transform="rotate(-14 80 92)"/>
    <g class="ln-cuerpo">
      <circle cx="80" cy="90" r="54" fill="url(#lnCuerpo)"/>
      <path class="ln-creciente" d="M80 36 A54 54 0 0 1 80 144 A54.8 54.8 0 0 0 80 36 Z" fill="url(#lnOro)"/>
      <circle cx="80" cy="90" r="54" fill="none" stroke="#ecc47e" stroke-opacity=".35" stroke-width="1.2"/>
      <ellipse cx="58" cy="62" rx="20" ry="11" fill="url(#lnBrillo)" transform="rotate(-32 58 62)" opacity=".6"/>
      <circle cx="104" cy="122" r="6" fill="#ffffff" opacity=".04"/><circle cx="52" cy="128" r="4" fill="#ffffff" opacity=".04"/><circle cx="112" cy="58" r="3.5" fill="#ffffff" opacity=".05"/>
      <g class="ln-cara">
        <ellipse class="ln-mej" cx="47" cy="110" rx="10" ry="6" fill="url(#lnMejilla)"/>
        <ellipse class="ln-mej" cx="113" cy="110" rx="10" ry="6" fill="url(#lnMejilla)"/>
        <g class="ln-ojos">
          <g class="ln-ojo-abierto">
            <ellipse cx="61" cy="91" rx="7.4" ry="9" fill="#fff6e6"/><ellipse cx="99" cy="91" rx="7.4" ry="9" fill="#fff6e6"/>
            <g class="ln-pupilas">
              <circle cx="61" cy="92" r="5" fill="#1a1238"/><circle cx="99" cy="92" r="5" fill="#1a1238"/>
              <circle cx="63.2" cy="89.4" r="1.9" fill="#fff"/><circle cx="101.2" cy="89.4" r="1.9" fill="#fff"/>
              <circle cx="59.4" cy="94.6" r=".9" fill="#fff" opacity=".7"/><circle cx="97.4" cy="94.6" r=".9" fill="#fff" opacity=".7"/>
            </g>
          </g>
          <g class="ln-ojo-feliz" fill="none" stroke="#fff6e6" stroke-width="3.4" stroke-linecap="round">
            <path d="M53 94 q8 -10 16 0"/><path d="M91 94 q8 -10 16 0"/>
          </g>
          <g class="ln-ojo-dormido" fill="none" stroke="#fff6e6" stroke-width="3" stroke-linecap="round">
            <path d="M54 91 q7 6 14 0"/><path d="M92 91 q7 6 14 0"/>
          </g>
        </g>
        <g class="ln-gafas">
          <circle cx="61" cy="91" r="15.5" fill="url(#lnLente)" stroke="url(#lnOro)" stroke-width="2.6"/>
          <circle cx="99" cy="91" r="15.5" fill="url(#lnLente)" stroke="url(#lnOro)" stroke-width="2.6"/>
          <path d="M75.6 88 q4.4 -4 8.8 0" fill="none" stroke="url(#lnOro)" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M45.6 88 L36 84 M114.4 88 L124 84" stroke="url(#lnOro)" stroke-width="2" stroke-linecap="round"/>
          <path d="M52 82 l7 -5" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
          <path d="M90 82 l7 -5" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
        </g>
        <g class="ln-bocas">
          <path class="b-normal" d="M72 114 q8 7 16 0" fill="none" stroke="#fff6e6" stroke-width="3.2" stroke-linecap="round"/>
          <path class="b-feliz" d="M70 112 q10 0 20 0 q-2 10 -10 10 q-8 0 -10 -10 z" fill="#fff6e6"/>
          <ellipse class="b-sorpresa" cx="80" cy="116" rx="4.6" ry="5.6" fill="#fff6e6"/>
          <path class="b-dormida" d="M75 115 q5 3 10 0" fill="none" stroke="#fff6e6" stroke-width="2.6" stroke-linecap="round"/>
        </g>
      </g>
    </g>
    <path class="ln-orbita-frente" d="M12 108 Q80 140 148 76" fill="none" stroke="url(#lnOro)" stroke-width="1.6" opacity=".75" transform="rotate(-2 80 92)"/>
    <g class="ln-corazon"><path d="M48 44c-9-7-10-14-5-16 3-1 5 1 5 3 0-2 3-4 5-3 5 2 4 9-5 16z" fill="url(#lnCorazon)"/><path d="M44.5 32.5q1.5-1.5 3 0" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>
    <path class="ln-destello" d="M136 44 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2z" fill="#fff3cf"/>
    <g class="ln-zzz" fill="#f8e2ae" font-family="Jost, sans-serif" font-weight="500"><text x="118" y="40" font-size="13">z</text><text x="128" y="28" font-size="10">z</text><text x="136" y="18" font-size="8">z</text></g>
  </svg>`;

  function cara(tipo, ms) {
    raiz.dataset.cara = tipo; clearTimeout(tCara);
    if (ms) tCara = setTimeout(() => { raiz.dataset.cara = 'normal'; }, ms);
  }
  function animar(clase) {
    raiz.classList.remove('salta', 'sorprende');
    void raiz.offsetWidth; raiz.classList.add(clase);
    setTimeout(() => raiz.classList.remove(clase), 1100);
  }

  /* globo de diálogo */
  function decir(texto, { ms, expresion = 'feliz', animacion } = {}) {
    if (!raiz || !texto) return;
    despertar(true);
    const t = globo.querySelector('.ln-texto');
    t.textContent = texto;
    globo.classList.add('on');
    raiz.classList.add('hablando');
    const dur = ms || Math.min(9000, 2600 + texto.length * 55);
    clearTimeout(tGlobo);
    tGlobo = setTimeout(() => { globo.classList.remove('on'); raiz.classList.remove('hablando'); }, dur);
    if (expresion) cara(expresion, Math.min(dur, 2400));
    if (animacion) animar(animacion);
    EC.audio.sfx('lunita');
  }

  /* descanso tras un rato sin actividad */
  function programarSueno() {
    clearTimeout(tSueno);
    tSueno = setTimeout(() => {
      if (globo.classList.contains('on')) return programarSueno();
      raiz.classList.add('durmiendo'); cara('dormida');
    }, 45000);
  }
  function despertar(silencioso) {
    if (raiz.classList.contains('durmiendo')) {
      raiz.classList.remove('durmiendo'); cara('sorpresa', 900);
      if (!silencioso) setTimeout(() => decir(EC.fmt(L.despertar), { expresion: 'feliz' }), 350);
    }
    programarSueno();
  }

  /* ojos que siguen al cursor + inclinación */
  let rafOjos = 0;
  function seguir() {
    rafOjos = 0;
    if (!pupilas || raiz.dataset.cara !== 'normal' && raiz.dataset.cara !== 'sorpresa') return;
    const r = svg.getBoundingClientRect();
    const px = (EC.puntero.x + .5) * innerWidth, py = (EC.puntero.y + .5) * innerHeight;
    const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / 260);
    pupilas.setAttribute('transform', `translate(${(dx / d * 2.6 * k).toFixed(2)} ${(dy / d * 2.8 * k).toFixed(2)})`);
    raiz.style.setProperty('--inc', (Math.max(-1, Math.min(1, dx / 600)) * 7).toFixed(2) + 'deg');
  }

  const Lunita = {
    decir,
    frase() { decir(sacar('frases', L.frases), { animacion: 'salta' }); },
    consejo() { decir(sacar('consejos', L.consejos), { expresion: 'normal' }); },
    celebrar(texto) { decir(texto || sacar('cel', L.celebracion), { expresion: 'feliz', animacion: 'salta', ms: 6000 }); EC.fx.estallido(raiz.querySelector('.ln-svg'), 'estrellas', 8); },
    capitulo(c, i) {
      const leidos = EC.store.datos.leidos.length;
      const esp = L.capitulos && L.capitulos[c.titulo];
      let t = esp || (leidos > 3 ? L.varios : L.capituloGenerico);
      const h = new Date().getHours();
      if (!esp && (h >= 23 || h < 5)) t = L.noche;
      decir(EC.fmt(t), { expresion: 'feliz' });
    },
    sorpresa() { cara('sorpresa', 1200); animar('sorprende'); },
    mostrar(on) { raiz.classList.toggle('visible', on); },
    biblioteca() { decir(sacar('lib', L.biblioteca), { expresion: 'normal' }); },

    iniciar() {
      raiz = $('lunita'); globo = $('dice');
      raiz.insertAdjacentHTML('beforeend', SVG);
      svg = raiz.querySelector('.ln-svg'); pupilas = raiz.querySelector('.ln-pupilas');
      raiz.dataset.cara = 'normal';
      globo.innerHTML = '<span class="ln-nombre script"></span><span class="ln-texto"></span>';
      globo.querySelector('.ln-nombre').textContent = L.nombre || 'Lunita';
      raiz.setAttribute('aria-label', (L.nombre || 'Lunita') + ', tu compañera de lectura. Toca para escuchar un mensaje.');

      const tocar = (e) => {
        if (e && e.target && e.target.closest && e.target.closest('#dice')) return;
        const dormida = raiz.classList.contains('durmiendo');
        EC.fx.estallido(e && e.clientX ? e : svg, 'corazones');
        if (dormida) { despertar(false); return; }
        // secreto: 7 toques seguidos
        toques++; clearTimeout(tToques); tToques = setTimeout(() => { toques = 0; }, 2600);
        if (toques >= 7 && EC.secretos) { toques = 0; cara('sorpresa', 1400); EC.secretos.revelar('lunita'); return; }
        // alterna frases y algún consejo cuando estás leyendo
        if (document.body.dataset.screen === 'rd' && Math.random() < .3) Lunita.consejo(); else Lunita.frase();
      };
      raiz.addEventListener('click', tocar);
      raiz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(null); } });

      addEventListener('pointermove', () => { if (!rafOjos) rafOjos = requestAnimationFrame(seguir); }, { passive: true });
      ['pointerdown', 'keydown', 'scroll'].forEach((ev) => addEventListener(ev, () => { if (raiz.classList.contains('durmiendo') && ev !== 'scroll') despertar(true); else programarSueno(); }, { passive: true }));
      programarSueno();

      // en el lector (celular) se aparta mientras te desplazas hacia abajo
      addEventListener('scroll', () => {
        if (document.body.dataset.screen !== 'rd') return;
        const y = scrollY, baja = y > ultimoScroll + 4; ultimoScroll = y;
        if (baja) raiz.classList.add('apartada');
        clearTimeout(tScroll); tScroll = setTimeout(() => raiz.classList.remove('apartada'), 900);
      }, { passive: true });
    }
  };
  EC.lunita = Lunita;
})(window.EC);
