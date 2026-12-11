/* =====================================================================
   constellation.js — Constelación en forma de corazón
   ---------------------------------------------------------------------
   Cada capítulo leído enciende una estrella. Las estrellas encendidas
   consecutivas se unen con líneas doradas. Al completar todas, la
   constelación se transforma en un corazón luminoso.
   También gestiona la pantalla «Nuestro universo».
   ===================================================================== */
(function (EC) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (id) => document.getElementById(id);
  const el = (tag, attrs = {}, padre) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (padre) padre.append(e); return e;
  };

  /* puntos del corazón, repartidos por igual a lo largo del contorno */
  function puntosCorazon(n) {
    const muestras = [], M = 720;
    for (let k = 0; k <= M; k++) {
      const t = -(k / M) * Math.PI * 2;  // desde la hendidura superior, primero el lóbulo izquierdo
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      muestras.push([x, -y]);
    }
    const acum = [0];
    for (let k = 1; k < muestras.length; k++) acum.push(acum[k - 1] + Math.hypot(muestras[k][0] - muestras[k - 1][0], muestras[k][1] - muestras[k - 1][1]));
    const total = acum[acum.length - 1], out = [];
    for (let i = 0; i < n; i++) {
      const objetivo = (i + .5) / n * total;
      let k = acum.findIndex((a) => a >= objetivo); if (k < 1) k = 1;
      const f = (objetivo - acum[k - 1]) / (acum[k] - acum[k - 1] || 1);
      out.push([muestras[k - 1][0] + (muestras[k][0] - muestras[k - 1][0]) * f, muestras[k - 1][1] + (muestras[k][1] - muestras[k - 1][1]) * f]);
    }
    return { puntos: out, contorno: muestras };
  }

  /* Crea una constelación dentro de host.
     opciones: { interactiva, alElegir(i), secreto } */
  function Constelacion(host, opciones = {}) {
    host.innerHTML = '';
    const svg = el('svg', { viewBox: '-21 -16.5 42 36', class: 'constelacion', role: opciones.interactiva ? 'group' : 'img' });
    svg.setAttribute('aria-label', 'Constelación de capítulos en forma de corazón');
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
      <radialGradient id="cgBrillo${host.id}"><stop offset="0" stop-color="#fff6dc"/><stop offset=".25" stop-color="#ecc47e" stop-opacity=".9"/><stop offset="1" stop-color="#ecc47e" stop-opacity="0"/></radialGradient>
      <radialGradient id="cgCorazon${host.id}" cx="50%" cy="40%" r="65%"><stop offset="0" stop-color="#ffd1da" stop-opacity=".55"/><stop offset=".6" stop-color="#e8909f" stop-opacity=".25"/><stop offset="1" stop-color="#7d1832" stop-opacity="0"/></radialGradient>`;
    // estrellitas de fondo
    const fondo = el('g', { class: 'cg-fondo' }, svg);
    for (let i = 0; i < 46; i++) el('circle', { cx: (Math.random() * 42 - 21).toFixed(2), cy: (Math.random() * 36 - 16.5).toFixed(2), r: (Math.random() * .12 + .04).toFixed(2), style: `animation-delay:${(Math.random() * 4).toFixed(2)}s` }, fondo);

    const relleno = el('path', { class: 'cg-relleno', fill: `url(#cgCorazon${host.id})` }, svg);
    const contornoP = el('path', { class: 'cg-contorno' }, svg);
    const lineas = el('g', { class: 'cg-lineas' }, svg);
    const estrellasG = el('g', { class: 'cg-estrellas' }, svg);

    let n = 0, pts = [], nodos = [], segs = [];

    function construir(total) {
      n = total;
      const { puntos, contorno } = puntosCorazon(n);
      pts = puntos;
      const d = 'M' + contorno.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';
      relleno.setAttribute('d', d); contornoP.setAttribute('d', d);
      lineas.innerHTML = ''; estrellasG.innerHTML = ''; nodos = []; segs = [];
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n];
        const ln = el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, lineas);
        const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
        ln.style.setProperty('--largo', largo.toFixed(3));
        segs.push(ln);
      }
      for (let i = 0; i < n; i++) {
        const g = el('g', { class: 'cg-estrella', transform: `translate(${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)})` }, estrellasG);
        el('circle', { class: 'cg-halo', r: 1.9, fill: `url(#cgBrillo${host.id})` }, g);
        el('path', { class: 'cg-rayos', d: 'M0 -1.6 L.18 -.18 1.6 0 .18 .18 0 1.6 -.18 .18 -1.6 0 -.18 -.18Z' }, g);
        el('circle', { class: 'cg-nucleo', r: .42 }, g);
        el('circle', { class: 'cg-toque', r: 1.7, fill: 'transparent' }, g);
        g.style.animationDelay = (i * .17).toFixed(2) + 's';
        if (opciones.interactiva) {
          g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
          const elegir = () => opciones.alElegir && opciones.alElegir(i, g);
          g.addEventListener('click', elegir);
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); elegir(); } });
        }
        nodos.push(g);
      }
      if (opciones.secreto) {
        const s = el('g', { class: 'cg-secreto', tabindex: '0', role: 'button', 'aria-label': 'Una estrella especial en el centro del corazón', transform: 'translate(0 -1)' }, svg);
        el('circle', { r: 1.6, fill: 'transparent' }, s);
        el('path', { d: 'M0 -.9 L.12 -.12 .9 0 .12 .12 0 .9 -.12 .12 -.9 0 -.12 -.12Z' }, s);
        const ir = () => opciones.secreto();
        s.addEventListener('click', ir);
        s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
      }
    }

    host.append(svg);
    return {
      svg,
      /* indices: lista de capítulos legibles (en orden); animar: estrellas recién encendidas */
      actualizar(indices, { animar = [] } = {}) {
        if (indices.length !== n) construir(indices.length);
        const leidos = new Set(EC.store.datos.estrellas);
        const on = indices.map((i) => leidos.has(i));
        indices.forEach((cap, k) => {
          const g = nodos[k], c = EC.libro.caps[cap];
          g.classList.toggle('on', on[k]);
          g.classList.toggle('nueva', animar.includes(cap));
          if (opciones.interactiva && c) {
            g.setAttribute('aria-label', `${c.ded ? 'Dedicatoria' : 'Capítulo ' + EC.libro.numero(cap)}: ${c.titulo} — ${on[k] ? 'estrella encendida' : 'estrella por encender'}`);
          }
        });
        segs.forEach((ln, k) => {
          const completo = on.every(Boolean);
          const activo = on[k] && on[(k + 1) % n] && (k < n - 1 || completo);
          ln.classList.toggle('on', activo);
          ln.classList.toggle('nueva', activo && (animar.includes(indices[k]) || animar.includes(indices[(k + 1) % n])));
        });
        const completa = n > 0 && on.every(Boolean);
        svg.classList.toggle('completa', completa);
        return { encendidas: on.filter(Boolean).length, total: n, completa };
      },
      marcar(k) { nodos.forEach((g, j) => g.classList.toggle('elegida', j === k)); }
    };
  }

  /* ------------------------------------------------ pantalla «Nuestro universo» */
  let grande = null;
  function infoEstrella(k, cap) {
    const c = EC.libro.caps[cap], box = $('constInfo');
    if (!c) return;
    const on = EC.store.datos.estrellas.includes(cap);
    box.innerHTML = '';
    const t = document.createElement('p'); t.className = 'ci-tit';
    t.textContent = (c.ded ? 'Dedicatoria' : 'Capítulo ' + EC.libro.numero(cap)) + ' · ' + c.titulo;
    const s = document.createElement('p'); s.className = 'ci-sub';
    s.textContent = on ? (c.ref ? 'Estrella encendida · ' + c.ref : 'Estrella encendida') : 'Esta estrella se enciende al terminar el capítulo';
    const b = document.createElement('button'); b.className = 'btn-linea'; b.type = 'button';
    b.textContent = on ? 'Volver a leerlo' : 'Leer este capítulo';
    b.addEventListener('click', (e) => EC.lector.abrir(cap, { ev: e }));
    box.append(t, s, b);
    box.classList.remove('on'); void box.offsetWidth; box.classList.add('on');
    grande.marcar(k);
  }

  function pintarUniverso(celebrar) {
    const idx = EC.libro.legibles;
    if (!idx.length) return;
    if (!grande) {
      grande = Constelacion($('constHost'), {
        interactiva: true,
        alElegir: (k) => infoEstrella(k, EC.libro.legibles[k]),
        secreto: EC.CONFIG.funciones.secretos !== false ? () => EC.secretos.revelar('constelacion') : null
      });
    }
    const vistas = new Set(EC.store.datos.estrellasVistas);
    const nuevas = celebrar ? EC.store.datos.estrellas.filter((i) => !vistas.has(i)) : [];
    const r = grande.actualizar(idx, { animar: nuevas });
    $('uniEstrellas').textContent = `${r.encendidas} de ${r.total} estrellas encendidas`;
    const sec = EC.secretos ? EC.secretos.resumen() : null;
    $('uniSecretos').textContent = sec ? `${sec.encontrados} de ${sec.total} secretos descubiertos` : '';
    $('uniSub').textContent = r.completa ? 'La constelación está completa: se ha formado un corazón' : 'Cada capítulo que terminas enciende una estrella';
    if (nuevas.length) {
      setTimeout(() => { EC.audio.sfx('estrella'); EC.eclipse.pulso(); }, 500);
      EC.store.marcarEstrellasVistas();
      if (r.completa) setTimeout(() => EC.lunita.celebrar(EC.fmt(EC.CONFIG.lunita.constelacionCompleta)), 1400);
    }
    EC.especial.pintarBoton($('uniCarta'));
  }

  EC.constelacion = { crear: Constelacion, puntosCorazon };

  EC.universo = {
    iniciar() {
      $('uniVolver').addEventListener('click', (e) => EC.nav.ir('lib', { ev: e }));
      $('uniCine').addEventListener('click', () => EC.cine.abrir());
      $('uniCarta').addEventListener('click', () => EC.especial.abrir());
      $('uniGaleria').addEventListener('click', () => EC.galeria.abrir());
      if (EC.CONFIG.funciones.cine === false) $('uniCine').hidden = true;
      EC.nav.registrar('universo', {
        entrar() {
          $('uniGaleria').hidden = !EC.galeria.disponible;
          $('constInfo').innerHTML = '<p class="ci-sub">Toca una estrella para ver su capítulo</p>';
          EC.eclipse.montar($('eclUni'));
          if (EC.libro.estado === 'listo') pintarUniverso(true);
          else EC.libro.cargar().then(() => pintarUniverso(true)).catch(() => {});
          EC.lunita.mostrar(true);
        },
        salir() { EC.eclipse.desmontar($('eclUni')); }
      });
    },
    ir(ev) { EC.nav.ir('universo', { ev }); }
  };
})(window.EC);
