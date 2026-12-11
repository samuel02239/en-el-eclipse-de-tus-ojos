/* =====================================================================
   audio.js — Música y efectos con Web Audio API (100 % opcional)
   ---------------------------------------------------------------------
   · Música instrumental ORIGINAL generada en tiempo real: piano suave,
     colchón celestial y campanitas. Sin archivos, sin licencias.
   · Si config.audio.musica apunta a un archivo propio, se usa ese.
   · Nunca suena sin una acción del usuario (política de autoplay).
   ===================================================================== */
(function (EC) {
  'use strict';
  const CFG = EC.CONFIG.audio || {};
  let ctx = null, master, bus, sfxBus, wet, comp;
  let sonando = false, timer = 0, proxima = 0, paso = 0, acorde = 0, elemento = null, usandoArchivo = false;

  const st = () => EC.store.datos;
  const volumen = () => (st().volumen == null ? (CFG.volumen ?? 0.55) : st().volumen);

  /* ------------------------------------------------ motor */
  function crear() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain(); master.gain.value = volumen();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
    comp.connect(master); master.connect(ctx.destination);
    const rev = ctx.createConvolver(); rev.buffer = impulso(3.4);
    wet = ctx.createGain(); wet.gain.value = 0.42; rev.connect(wet); wet.connect(comp);
    bus = ctx.createGain(); bus.gain.value = 0; bus.connect(comp); bus.connect(rev);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(comp); sfxBus.connect(rev);
    return true;
  }
  function impulso(seg) {
    const n = Math.floor(ctx.sampleRate * seg), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8);
    }
    return b;
  }
  let ruidoBuf = null;
  function ruido() {
    if (ruidoBuf) return ruidoBuf;
    const n = ctx.sampleRate * 1.5; ruidoBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return ruidoBuf;
  }
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  /* Nota de "piano" suave: triángulo + armónico, filtro que se cierra */
  function piano(midi, t, dur, vel, destino) {
    const f = hz(midi);
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    const lp = ctx.createBiquadFilter(), g = ctx.createGain();
    o1.type = 'triangle'; o2.type = 'sine';
    o1.frequency.value = f; o2.frequency.value = f * 2.003; g2.gain.value = 0.22;
    lp.type = 'lowpass'; lp.Q.value = 0.4;
    lp.frequency.setValueAtTime(Math.min(9000, f * 7), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(260, f * 1.4), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.014);
    g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(destino || bus);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  /* Campanita: parciales inarmónicos */
  function campana(midi, t, vel, destino) {
    const f = hz(midi);
    [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * m;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vel * a, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2 / m + 0.4);
      o.connect(g); g.connect(destino || bus); o.start(t); o.stop(t + 3);
    });
  }
  /* Colchón (pad) celestial */
  function pad(notas, t, dur) {
    notas.forEach((m, i) => {
      [-6, 6].forEach((det) => {
        const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
        o.type = i === 0 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = det;
        lp.type = 'lowpass'; lp.frequency.value = 900;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.012, t + dur * 0.4);
        g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.05);
        o.connect(lp); lp.connect(g); g.connect(bus); o.start(t); o.stop(t + dur * 1.1);
      });
    });
  }

  /* ------------------------------------------------ composición */
  // Re mayor romántico: Dmaj9 · Bm(add9) · Gmaj7 · Asus2
  const ACORDES = [
    { bajo: 38, pad: [50, 57, 61, 64], arp: [62, 66, 69, 73, 76, 73, 69, 66] },
    { bajo: 35, pad: [47, 54, 57, 61], arp: [59, 62, 66, 69, 73, 69, 66, 62] },
    { bajo: 31, pad: [43, 50, 54, 57], arp: [59, 62, 66, 67, 71, 67, 66, 62] },
    { bajo: 33, pad: [45, 52, 57, 59], arp: [57, 61, 64, 69, 71, 69, 64, 61] }
  ];
  const MELODIA = [78, 76, 74, 73, 74, 76, 81, 78, 76, 74, 73, 71];
  const PASO = 60 / 64 / 2; // corcheas a 64 bpm

  function programar() {
    while (proxima < ctx.currentTime + 0.5) {
      const a = ACORDES[acorde % 4], i = paso % 8, t = proxima;
      if (i === 0) {
        piano(a.bajo, t, 4.2, 0.09);
        pad(a.pad, t, PASO * 8);
        if (acorde % 2 === 0) piano(MELODIA[(acorde / 2) % MELODIA.length], t + PASO * 2, 3, 0.05);
      }
      if (Math.random() > 0.16) piano(a.arp[i], t + (Math.random() * 0.02), 2.6, 0.035 + Math.random() * 0.02);
      if (i === 5 && acorde % 4 === 3 && Math.random() > 0.3) campana(a.arp[2] + 24, t, 0.018);
      paso++; if (paso % 8 === 0) acorde++;
      proxima += PASO;
    }
  }

  function iniciarMusica() {
    if (!crear() || sonando) return;
    if (ctx.state === 'suspended') ctx.resume();
    sonando = true;
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setValueAtTime(bus.gain.value, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(0.85, ctx.currentTime + 3);
    if (CFG.musica && !usandoArchivo && elemento !== false) {
      try {
        elemento = new Audio(CFG.musica); elemento.loop = true; elemento.preload = 'auto';
        const src = ctx.createMediaElementSource(elemento); src.connect(bus);
        usandoArchivo = true;
        elemento.addEventListener('error', () => { usandoArchivo = false; elemento = false; if (sonando) generativa(); }, { once: true });
      } catch (e) { usandoArchivo = false; elemento = false; }
    }
    if (usandoArchivo && elemento) { elemento.play().catch(() => { usandoArchivo = false; generativa(); }); }
    else generativa();
  }
  function generativa() {
    clearInterval(timer);
    proxima = ctx.currentTime + 0.12;
    timer = setInterval(() => { if (sonando) programar(); }, 150);
    programar();
  }
  function detenerMusica() {
    if (!ctx || !sonando) return;
    sonando = false;
    const t = ctx.currentTime;
    bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(bus.gain.value, t); bus.gain.linearRampToValueAtTime(0, t + 1.2);
    setTimeout(() => { if (!sonando) { clearInterval(timer); if (elemento) elemento.pause(); } }, 1300);
  }

  /* ------------------------------------------------ efectos */
  function ruidoFiltrado(t, dur, f1, f2, vel, q = 0.8) {
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = ruido(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f1, t); bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  const SFX = {
    sello(t) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.18);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.3);
      ruidoFiltrado(t + 0.02, 0.09, 3500, 2500, 0.12, 1.5);
    },
    sobre(t) { ruidoFiltrado(t, 0.55, 900, 2600, 0.07, 0.6); ruidoFiltrado(t + 0.25, 0.5, 2200, 700, 0.05, 0.6); },
    pagina(t) { ruidoFiltrado(t, 0.42, 500, 3200, 0.09, 0.7); ruidoFiltrado(t + 0.18, 0.3, 3000, 1200, 0.04, 0.9); },
    estrella(t) { [81, 85, 88, 93].forEach((m, i) => campana(m, t + i * 0.09, 0.05, sfxBus)); },
    carta(t) { [74, 78, 81, 86, 90].forEach((m, i) => campana(m, t + i * 0.06 + Math.random() * 0.02, 0.025, sfxBus)); },
    secreto(t) { campana(86, t, 0.05, sfxBus); campana(93, t + 0.14, 0.04, sfxBus); },
    celebracion(t) {
      [62, 66, 69, 74, 78, 81, 86].forEach((m, i) => piano(m, t + i * 0.08, 2.4, 0.07, sfxBus));
      [90, 93, 98].forEach((m, i) => campana(m, t + 0.6 + i * 0.12, 0.04, sfxBus));
    },
    toque(t) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 1320;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.1);
    },
    lunita(t) { campana(88, t, 0.035, sfxBus); campana(95, t + 0.08, 0.02, sfxBus); }
  };

  /* ------------------------------------------------ API pública */
  const A = {
    get activo() { return st().sonido; },
    activar() {
      if (!crear()) { EC.ui && EC.ui.toast('Tu navegador no permite reproducir audio aquí.'); return; }
      EC.store.set('sonido', true); iniciarMusica();
      dispatchEvent(new CustomEvent('ec:sonido', { detail: true }));
    },
    desactivar() {
      EC.store.set('sonido', false); detenerMusica();
      dispatchEvent(new CustomEvent('ec:sonido', { detail: false }));
    },
    alternar() { A.activo ? A.desactivar() : A.activar(); },
    volumen(v) {
      EC.store.set('volumen', v);
      if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    },
    get nivel() { return volumen(); },
    sfx(nombre) {
      if (!st().sonido || CFG.efectos === false || !ctx || !SFX[nombre]) return;
      try { if (ctx.state === 'suspended') ctx.resume(); SFX[nombre](ctx.currentTime + 0.01); } catch (e) { /* nunca romper la UI por audio */ }
    },
    /* Si la persona dejó el sonido activado, arrancamos con su primer gesto */
    prepararReanudacion() {
      if (!st().sonido) return;
      const go = () => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); if (st().sonido) iniciarMusica(); };
      addEventListener('pointerdown', go, true); addEventListener('keydown', go, true);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { ctx.suspend && ctx.suspend(); if (elemento) elemento.pause(); }
    else if (sonando) { ctx.resume && ctx.resume(); if (usandoArchivo && elemento) elemento.play().catch(() => {}); }
  });
  EC.audio = A;
})(window.EC);
