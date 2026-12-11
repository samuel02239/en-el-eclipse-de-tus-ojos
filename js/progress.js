/* =====================================================================
   progress.js — Guardado local (LocalStorage) con validación y migración
   ---------------------------------------------------------------------
   Estructura única bajo la clave 'eclipse:v2'. Si el almacenamiento no
   está disponible (modo privado, bloqueado…) todo funciona en memoria.
   Migra automáticamente el progreso de la versión anterior
   (claves 'leidos', 'ultimo', 'tam', 'tema').
   ===================================================================== */
(function (EC) {
  'use strict';
  const CLAVE = 'eclipse:v2';
  const TEMAS = ['marfil', 'pergamino', 'noche'];

  const base = () => ({
    v: 2,
    leidos: [],          // capítulos terminados (índices)
    visitados: [],       // capítulos abiertos alguna vez
    avance: {},          // % leído de cada capítulo  {indice: 0..1}
    scroll: {},          // posición guardada          {indice: 0..1}
    ultimo: -1,          // último capítulo visitado
    tam: 20,             // tamaño de letra del lector
    tema: 'marfil',      // marfil | pergamino | noche
    temaDia: 'marfil',   // tema al que vuelve el botón de modo noche
    sonido: false,
    volumen: null,
    movimiento: 'auto',  // auto | reducido
    calidad: 'auto',     // auto | alta | media | baja
    estrellas: [],       // estrellas desbloqueadas
    estrellasVistas: [], // estrellas ya celebradas en el universo
    secretos: [],        // ids de secretos encontrados
    finalVisto: false,
    cartaEspecial: false,
    introVista: false,
    visitas: 0,
    capsConocidos: 0     // capítulos que tenía el PDF la última vez (para detectar nuevos)
  });

  /* ---------- acceso seguro a localStorage */
  const disponible = (() => {
    try { const k = '__ec_test'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; }
    catch (e) { return false; }
  })();
  const leer = (k) => { if (!disponible) return null; try { return localStorage.getItem(k); } catch (e) { return null; } };
  const parse = (s) => { if (s == null) return null; try { return JSON.parse(s); } catch (e) { return null; } };

  /* ---------- validadores */
  const enteros = (a) => Array.isArray(a)
    ? [...new Set(a.filter((n) => Number.isInteger(n) && n >= 0 && n < 1000))] : [];
  const textos = (a) => Array.isArray(a)
    ? [...new Set(a.filter((s) => typeof s === 'string' && s.length > 0 && s.length < 60))] : [];
  const numero = (n, min, max, d) => (typeof n === 'number' && isFinite(n)) ? Math.min(max, Math.max(min, n)) : d;
  const mapa = (o) => {
    const r = {};
    if (o && typeof o === 'object' && !Array.isArray(o)) {
      for (const k of Object.keys(o)) {
        if (/^\d{1,3}$/.test(k)) { const v = numero(o[k], 0, 1, null); if (v !== null) r[k] = v; }
      }
    }
    return r;
  };

  function validar(o) {
    const d = base();
    if (!o || typeof o !== 'object') return d;
    d.leidos = enteros(o.leidos);
    d.visitados = enteros(o.visitados);
    d.avance = mapa(o.avance);
    d.scroll = mapa(o.scroll);
    d.ultimo = Number.isInteger(o.ultimo) && o.ultimo >= -1 && o.ultimo < 1000 ? o.ultimo : -1;
    d.tam = Math.round(numero(o.tam, 15, 30, 20));
    d.tema = TEMAS.includes(o.tema) ? o.tema : 'marfil';
    d.temaDia = TEMAS.includes(o.temaDia) && o.temaDia !== 'noche' ? o.temaDia : 'marfil';
    d.sonido = o.sonido === true;
    d.volumen = o.volumen === null ? null : numero(o.volumen, 0, 1, null);
    d.movimiento = o.movimiento === 'reducido' ? 'reducido' : 'auto';
    d.calidad = ['auto', 'alta', 'media', 'baja'].includes(o.calidad) ? o.calidad : 'auto';
    d.estrellas = enteros(o.estrellas);
    d.estrellasVistas = enteros(o.estrellasVistas);
    d.secretos = textos(o.secretos);
    d.finalVisto = o.finalVisto === true;
    d.cartaEspecial = o.cartaEspecial === true;
    d.introVista = o.introVista === true;
    d.visitas = Math.round(numero(o.visitas, 0, 1e7, 0));
    d.capsConocidos = Math.round(numero(o.capsConocidos, 0, 999, 0));
    // coherencia: todo capítulo leído también está visitado y tiene su estrella
    d.leidos.forEach((i) => {
      if (!d.visitados.includes(i)) d.visitados.push(i);
      if (!d.estrellas.includes(i)) d.estrellas.push(i);
      d.avance[i] = 1;
    });
    return d;
  }

  /* ---------- migración desde la versión original */
  function migrar() {
    let hay = false;
    const d = base();
    const l = parse(leer('leidos'));
    if (Array.isArray(l)) {
      d.leidos = enteros(l); d.visitados = [...d.leidos];
      d.estrellas = [...d.leidos]; d.estrellasVistas = [...d.leidos]; hay = true;
    }
    const u = parse(leer('ultimo'));
    if (Number.isInteger(u)) { d.ultimo = u; hay = true; }
    const t = parse(leer('tam'));
    if (typeof t === 'number') { d.tam = t; hay = true; }
    const te = parse(leer('tema'));
    if (typeof te === 'string') { d.tema = te === 'sepia' ? 'pergamino' : (te === 'noche' ? 'noche' : 'marfil'); hay = true; }
    if (hay) d.introVista = true;
    return hay ? validar(d) : null;
  }

  let datos = validar(parse(leer(CLAVE))) ;
  if (leer(CLAVE) == null) { const m = migrar(); if (m) datos = m; }

  /* ---------- escritura (agrupada) */
  let pendiente = 0;
  function escribir() {
    pendiente = 0;
    if (!disponible) return;
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* cuota llena: seguimos en memoria */ }
  }
  function guardar(inmediato) {
    if (inmediato) { clearTimeout(pendiente); escribir(); return; }
    clearTimeout(pendiente); pendiente = setTimeout(escribir, 250);
  }
  addEventListener('pagehide', () => escribir());
  document.addEventListener('visibilitychange', () => { if (document.hidden) escribir(); });

  const anadir = (arr, v) => { if (!arr.includes(v)) { arr.push(v); return true; } return false; };

  EC.store = {
    disponible,
    get datos() { return datos; },
    set(clave, valor) { datos[clave] = valor; datos = validar(datos); guardar(); },
    guardar,

    visitar(i) { anadir(datos.visitados, i); datos.ultimo = i; guardar(); },
    /* Marca un capítulo como leído. Devuelve true si es la primera vez. */
    marcarLeido(i) {
      datos.avance[i] = 1;
      const nuevo = anadir(datos.leidos, i);
      anadir(datos.estrellas, i);
      guardar(true);
      return nuevo;
    },
    setAvance(i, r) {
      const prev = datos.avance[i] || 0;
      if (r > prev) datos.avance[i] = Math.min(1, r);
      guardar();
    },
    setScroll(i, r) { datos.scroll[i] = Math.min(1, Math.max(0, r)); guardar(); },
    estado(i) {
      if (datos.leidos.includes(i)) return 'leido';
      if (datos.visitados.includes(i)) return 'progreso';
      return 'nuevo';
    },
    encontrarSecreto(id) { const n = anadir(datos.secretos, id); guardar(true); return n; },
    marcarEstrellasVistas() { datos.estrellasVistas = [...datos.estrellas]; guardar(); },
    reiniciarLectura() {
      const keep = { tam: datos.tam, tema: datos.tema, temaDia: datos.temaDia, sonido: datos.sonido, volumen: datos.volumen,
        movimiento: datos.movimiento, calidad: datos.calidad, introVista: true, visitas: datos.visitas,
        capsConocidos: datos.capsConocidos };
      datos = validar(Object.assign(base(), keep));
      guardar(true);
    }
  };
})(window.EC);
