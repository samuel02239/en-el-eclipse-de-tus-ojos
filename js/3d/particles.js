/* =====================================================================
   3d/particles.js — Universo vivo de fondo (canvas 2D por capas)
   ---------------------------------------------------------------------
   Nebulosas · estrellas con profundidad · polvo cósmico · destellos
   dorados · estrellas fugaces · pétalos de rosa. Parallax con el ratón
   y con la inclinación del dispositivo. Se adapta a la calidad gráfica
   y se pausa cuando la pestaña no está visible.
   ===================================================================== */
(function (EC) {
  'use strict';
  const cv = document.getElementById('cosmos');
  const ctx = cv.getContext('2d', { alpha: false });
  const TAU = Math.PI * 2;

  // Intensidad de cada capa según la pantalla
  const ANIMOS = {
    intro:      { estrellas: 1,    polvo: 1,   petalos: 1,    neb: 1,    destellos: 1 },
    carta:      { estrellas: .9,   polvo: .8,  petalos: .7,   neb: .9,   destellos: .8 },
    lib:        { estrellas: .9,   polvo: .7,  petalos: .45,  neb: .85,  destellos: .7 },
    rd:         { estrellas: .45,  polvo: .25, petalos: .12,  neb: .55,  destellos: .2 },
    universo:   { estrellas: 1.15, polvo: .9,  petalos: .25,  neb: 1.05, destellos: 1 },
    final:      { estrellas: 1.1,  polvo: 1,   petalos: 1.5,  neb: 1.05, destellos: 1.2 }
  };
  const ani = Object.assign({}, ANIMOS.intro);
  let objetivo = ANIMOS.intro, animo = 'intro';

  let W = 0, H = 0, dpr = 1, raf = 0, ultimo = 0, corriendo = false, salto = false;
  let estrellas = [], polvo = [], petalos = [], destellos = [], fugaz = null;
  let neb1 = null, neb2 = null, spriteE = null, spriteO = null, spriteP = [];
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* ------------------------------------------------ sprites pre-renderizados */
  function sprite(r, color) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2;
    const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.18, color); gr.addColorStop(0.45, color.replace(/[\d.]+\)$/, '0.25)')); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c;
  }
  function spritePetalo(c1, c2) {
    const c = document.createElement('canvas'); c.width = 36; c.height = 36;
    const g = c.getContext('2d'); g.translate(18, 18);
    const gr = g.createLinearGradient(-10, -14, 10, 14); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.beginPath();
    g.moveTo(0, -15); g.bezierCurveTo(12, -12, 13, 6, 0, 15); g.bezierCurveTo(-13, 6, -12, -12, 0, -15); g.fill();
    g.globalAlpha = .35; g.strokeStyle = '#fff'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(2, 0, 0, 12); g.stroke();
    return c;
  }
  function nebulosa(w, h, semilla) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (semilla === 0) {
      const lin = g.createLinearGradient(0, 0, 0, h);
      lin.addColorStop(0, '#080A22'); lin.addColorStop(.55, '#0d1230'); lin.addColorStop(1, '#1a1038');
      g.fillStyle = lin; g.fillRect(0, 0, w, h);
    }
    const blobs = semilla === 0 ? [
      [.86, .02, .75, 'rgba(68,37,107,.85)'], [.02, .98, .7, 'rgba(92,26,61,.75)'],
      [.3, .42, .55, 'rgba(27,38,94,.45)'], [.72, .7, .5, 'rgba(125,24,50,.28)'], [.5, .15, .4, 'rgba(40,21,67,.5)']
    ] : [
      [.2, .25, .35, 'rgba(232,144,159,.10)'], [.78, .45, .42, 'rgba(120,80,200,.13)'],
      [.55, .85, .38, 'rgba(236,196,126,.07)'], [.1, .62, .3, 'rgba(70,90,200,.10)']
    ];
    g.globalCompositeOperation = semilla === 0 ? 'source-over' : 'lighter';
    blobs.forEach(([x, y, r, col]) => {
      const R = r * Math.max(w, h), gr = g.createRadialGradient(x * w, y * h, 0, x * w, y * h, R);
      gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    // filamentos suaves en la capa 2
    if (semilla === 1) {
      for (let i = 0; i < 26; i++) {
        const x = rnd(0, w), y = rnd(0, h), r = rnd(.06, .16) * w;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${Math.random() > .5 ? '180,140,255' : '255,170,190'},${rnd(.02, .05)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
    return c;
  }

  /* ------------------------------------------------ población */
  function poblar() {
    const c = EC.perf.conf;
    estrellas = Array.from({ length: c.estrellas }, () => {
      const z = Math.pow(Math.random(), 1.6) * .85 + .15, tinte = Math.random();
      return { x: Math.random(), y: Math.random(), z, r: (.35 + Math.random() * 1.1) * z * 1.4,
        f: rnd(.4, 1.6), fase: rnd(0, TAU), base: rnd(.35, 1), tinte: tinte > .92 ? 1 : tinte > .84 ? 2 : 0 };
    });
    polvo = Array.from({ length: c.polvo }, () => ({ x: Math.random(), y: Math.random(), z: rnd(.3, 1), v: rnd(.004, .012), fase: rnd(0, TAU), a: rnd(.12, .4) }));
    petalos = Array.from({ length: c.petalos }, () => nuevoPetalo(true));
    destellos = [];
  }
  function nuevoPetalo(inicio) {
    return { x: Math.random(), y: inicio ? rnd(-.1, 1) : -.06, z: rnd(.45, 1), v: rnd(.018, .04), giro: rnd(-1.2, 1.2), rot: rnd(0, TAU),
      vuelta: rnd(0, TAU), vv: rnd(.8, 2), osc: rnd(.6, 1.6), amp: rnd(.015, .05), s: Math.floor(Math.random() * spriteP.length) };
  }

  function medir() {
    const c = EC.perf.conf;
    dpr = Math.min(window.devicePixelRatio || 1, c.dpr);
    const w = innerWidth, h = Math.max(innerHeight, document.documentElement.clientHeight);
    const cambioFuerte = Math.abs(w - W) > 2 || Math.abs(h - H) > 140 || !neb1;
    W = w; H = h;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    if (cambioFuerte) {
      const esc = EC.perf.nivel === 'alta' ? .5 : .33;
      neb1 = nebulosa(Math.ceil(W * 1.12 * esc), Math.ceil(H * 1.12 * esc), 0);
      neb2 = nebulosa(Math.ceil(W * 1.2 * esc), Math.ceil(H * 1.2 * esc), 1);
    }
    if (!EC.perf.reducido) dibujar(performance.now()); else dibujarEstatico();
  }

  /* ------------------------------------------------ dibujo */
  function dibujar(t) {
    const s = t / 1000;
    // suavizado del parallax y del ánimo
    ptr.x += (ptr.tx - ptr.x) * .045; ptr.y += (ptr.ty - ptr.y) * .045;
    for (const k in ani) ani[k] += (objetivo[k] - ani[k]) * .03;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // capa 1: nebulosa base (cubre todo)
    const ox = -W * .06 - ptr.x * 14, oy = -H * .06 - ptr.y * 10;
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(neb1, ox, oy, W * 1.12, H * 1.12);
    // capa 2: velos de nebulosa que derivan lentamente
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = .9 * ani.neb;
    ctx.drawImage(neb2, -W * .1 + Math.sin(s * .02) * 26 - ptr.x * 32, -H * .1 + Math.cos(s * .017) * 18 - ptr.y * 22, W * 1.2, H * 1.2);

    // estrellas
    const aE = ani.estrellas;
    for (const e of estrellas) {
      const x = ((e.x * W + ptr.x * e.z * -46 + s * e.z * 1.4) % W + W) % W;
      const y = e.y * H + ptr.y * e.z * -30;
      const brillo = e.base * (.55 + .45 * Math.sin(s * e.f + e.fase)) * aE;
      if (brillo < .03) continue;
      if (e.r > 1.05) {
        const sp = e.tinte === 1 ? spriteO : spriteE, tam = e.r * 7;
        ctx.globalAlpha = Math.min(1, brillo);
        ctx.drawImage(sp, x - tam / 2, y - tam / 2, tam, tam);
      } else {
        ctx.globalAlpha = Math.min(1, brillo * .9);
        ctx.fillStyle = e.tinte === 2 ? '#ffd6de' : e.tinte === 1 ? '#ffe6b0' : '#ffffff';
        ctx.fillRect(x, y, e.r * 1.3, e.r * 1.3);
      }
    }
    // polvo cósmico dorado
    ctx.fillStyle = '#f3d9a4';
    for (const p of polvo) {
      p.y -= p.v * .016 * p.z; if (p.y < -.02) { p.y = 1.02; p.x = Math.random(); }
      const x = p.x * W + Math.sin(s * .3 + p.fase) * 14 * p.z - ptr.x * p.z * 60;
      const y = p.y * H - ptr.y * p.z * 40;
      ctx.globalAlpha = p.a * ani.polvo * (.6 + .4 * Math.sin(s * 1.3 + p.fase));
      ctx.beginPath(); ctx.arc(x, y, p.z * 1.1, 0, TAU); ctx.fill();
    }
    // destellos (cruces de luz)
    if (EC.perf.conf.destellos && Math.random() < .012 * ani.destellos && destellos.length < 4) {
      const e = estrellas[(Math.random() * estrellas.length) | 0];
      if (e) destellos.push({ e, t0: s, dur: rnd(1, 1.8), tam: rnd(10, 22) });
    }
    destellos = destellos.filter((d) => s - d.t0 < d.dur);
    for (const d of destellos) {
      const k = (s - d.t0) / d.dur, a = Math.sin(k * Math.PI), e = d.e;
      const x = ((e.x * W + ptr.x * e.z * -46 + s * e.z * 1.4) % W + W) % W, y = e.y * H + ptr.y * e.z * -30;
      ctx.globalAlpha = a * .9 * ani.destellos; const L = d.tam * a;
      const gx = ctx.createLinearGradient(x - L, y, x + L, y); gx.addColorStop(0, 'rgba(255,230,180,0)'); gx.addColorStop(.5, 'rgba(255,240,210,1)'); gx.addColorStop(1, 'rgba(255,230,180,0)');
      ctx.fillStyle = gx; ctx.fillRect(x - L, y - .6, L * 2, 1.2);
      const gy = ctx.createLinearGradient(x, y - L, x, y + L); gy.addColorStop(0, 'rgba(255,230,180,0)'); gy.addColorStop(.5, 'rgba(255,240,210,1)'); gy.addColorStop(1, 'rgba(255,230,180,0)');
      ctx.fillStyle = gy; ctx.fillRect(x - .6, y - L, 1.2, L * 2);
      ctx.drawImage(spriteO, x - 6, y - 6, 12, 12);
    }
    // estrella fugaz
    if (EC.perf.conf.fugaces && !fugaz && Math.random() < .0016 * ani.destellos) {
      fugaz = { x: rnd(.1, .7) * W, y: rnd(.02, .35) * H, t0: s, ang: rnd(.25, .55), v: rnd(380, 560) };
    }
    if (fugaz) {
      const k = s - fugaz.t0, d = k * fugaz.v, L = 110;
      const x = fugaz.x + Math.cos(fugaz.ang) * d, y = fugaz.y + Math.sin(fugaz.ang) * d;
      const a = Math.max(0, 1 - k / 1.1);
      ctx.globalAlpha = a; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      const g = ctx.createLinearGradient(x, y, x - Math.cos(fugaz.ang) * L, y - Math.sin(fugaz.ang) * L);
      g.addColorStop(0, 'rgba(255,245,220,1)'); g.addColorStop(1, 'rgba(255,245,220,0)');
      ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(fugaz.ang) * L, y - Math.sin(fugaz.ang) * L); ctx.stroke();
      if (a <= 0) fugaz = null;
    }
    // pétalos
    ctx.globalCompositeOperation = 'source-over';
    const nP = Math.round(petalos.length * Math.min(1, ani.petalos)) + (ani.petalos > 1 ? 0 : 0);
    for (let i = 0; i < petalos.length; i++) {
      const p = petalos[i];
      p.y += p.v * .016 * (0.6 + p.z * .6); p.rot += p.giro * .016; p.vuelta += p.vv * .016;
      if (p.y > 1.08) Object.assign(p, nuevoPetalo(false));
      if (i >= nP) continue;
      const x = (p.x + Math.sin(s * p.osc + p.vuelta) * p.amp) * W - ptr.x * p.z * 70;
      const y = p.y * H - ptr.y * p.z * 40;
      const tam = 15 * p.z * (EC.perf.tactil ? .85 : 1);
      ctx.globalAlpha = .75 * Math.min(1, ani.petalos * 1.4) * (.55 + p.z * .45);
      ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot); ctx.scale(Math.cos(p.vuelta) * .9 + .1, 1);
      ctx.drawImage(spriteP[p.s], -tam / 2, -tam / 2, tam, tam); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function dibujarEstatico() {
    ptr.x = ptr.y = 0; Object.assign(ani, objetivo);
    const pet = petalos; petalos = []; destellos = []; fugaz = null;
    dibujar(0); petalos = pet;
  }

  /* ------------------------------------------------ bucle */
  function bucle(t) {
    raf = requestAnimationFrame(bucle);
    EC.perf.frame(t);
    // en el lector con calidad no-alta, 30 fps bastan (ahorra batería)
    if (animo === 'rd' && EC.perf.nivel !== 'alta') { salto = !salto; if (salto) return; }
    if (t - ultimo > 250) ultimo = t; // tras pausas largas evitamos saltos
    ultimo = t;
    dibujar(t);
  }
  function iniciar() {
    if (corriendo) return;
    if (EC.perf.reducido) { dibujarEstatico(); return; }
    corriendo = true; raf = requestAnimationFrame(bucle);
  }
  function detener() { corriendo = false; cancelAnimationFrame(raf); }

  /* ------------------------------------------------ entrada: puntero y giroscopio */
  addEventListener('pointermove', (e) => {
    ptr.tx = e.clientX / innerWidth - .5; ptr.ty = e.clientY / innerHeight - .5;
    EC.puntero.x = ptr.tx; EC.puntero.y = ptr.ty; EC.puntero.tipo = e.pointerType;
  }, { passive: true });
  function orientacion(e) {
    if (e.gamma == null) return;
    ptr.tx = Math.max(-.5, Math.min(.5, e.gamma / 50));
    ptr.ty = Math.max(-.5, Math.min(.5, (e.beta - 45) / 60));
    EC.puntero.x = ptr.tx; EC.puntero.y = ptr.ty;
  }
  // En Android funciona sin permiso; en iOS 13+ requiere permiso explícito, así que no lo pedimos.
  if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== 'function' && EC.perf.tactil) {
    addEventListener('deviceorientation', orientacion, { passive: true });
  }

  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(medir, 120); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) detener(); else iniciar(); });
  addEventListener('ec:calidad', () => { if (!spriteE) return; detener(); poblar(); neb1 = null; medir(); iniciar(); });

  EC.puntero = { x: 0, y: 0, tipo: 'mouse' };
  EC.cosmos = {
    iniciar() {
      spriteE = sprite(16, 'rgba(210,225,255,.9)');
      spriteO = sprite(16, 'rgba(255,214,150,.95)');
      spriteP = [spritePetalo('#f9c3cd', '#c2475f'), spritePetalo('#f4b0bd', '#9e2a47'), spritePetalo('#fde0e5', '#d9667f')];
      poblar(); medir(); iniciar();
    },
    animo(nombre) {
      animo = nombre; objetivo = ANIMOS[nombre] || ANIMOS.intro;
      if (EC.perf.reducido) dibujarEstatico();
    }
  };
})(window.EC);
