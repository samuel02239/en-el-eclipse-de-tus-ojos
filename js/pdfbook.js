/* =====================================================================
   pdfbook.js — Lectura del PDF original con PDF.js
   ---------------------------------------------------------------------
   Conserva EXACTAMENTE la lógica original de extracción:
   · agrupa el texto en líneas y luego en párrafos
   · detecta «CAPÍTULO …», «Dedicatoria» y «Continuará…»
   · la portada del libro es la página 1 del PDF (sin modificarla)
   El contenido del libro nunca se altera.
   ===================================================================== */
(function (EC) {
  'use strict';
  const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  /* Pide SIEMPRE la versión más reciente del PDF: el navegador pregunta al
     servidor si el archivo cambió (si no cambió, no lo vuelve a descargar).
     Así, al reemplazar el PDF por uno con más capítulos, se ve al instante. */
  async function fuentePdf(url) {
    try {
      const r = await fetch(url, { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return { data: new Uint8Array(await r.arrayBuffer()) };
    } catch (e) {
      console.warn('[libro] lectura directa del PDF', e);
      return url + (url.includes('?') ? '&' : '?') + 'v=' + Date.now();
    }
  }

  /* Si el PDF trae capítulos nuevos, ajusta el progreso guardado:
     la antigua página «Continuará» ahora es un capítulo que aún no se ha
     leído, así que no debe aparecer como «En progreso». Devuelve cuántos
     capítulos nuevos hay desde la última visita. */
  function revisarCambios(caps) {
    const S = EC.store; if (!S) return 0;
    const d = S.datos, total = caps.filter((c) => !c.fin).length, antes = d.capsConocidos;
    let nuevos = 0;
    if (antes && total > antes) {
      nuevos = total - antes;
      const sinLeer = (i) => i >= antes && caps[i] && !caps[i].fin && !d.leidos.includes(i) && !(d.avance[i] > 0);
      d.visitados = d.visitados.filter((i) => !sinLeer(i));
    }
    if (total !== antes) S.set('capsConocidos', total);
    return nuevos;
  }

  async function leerPdf(url, alPortada) {
    const pdf = await window.pdfjsLib.getDocument(await fuentePdf(url)).promise, paginas = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const pg = await pdf.getPage(n);
      if (n === 1) {
        try {
          const escala = Math.min(2.4, Math.max(1.4, (window.devicePixelRatio || 1) * 1.15));
          const vp = pg.getViewport({ scale: escala }), cv = document.createElement('canvas');
          cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
          await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
          const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', .9));
          alPortada(blob ? URL.createObjectURL(blob) : cv.toDataURL('image/jpeg', .9));
        } catch (e) { console.warn('[libro] no se pudo dibujar la portada', e); }
      }
      const items = (await pg.getTextContent()).items.filter((i) => i.str.trim());
      const filas = [];
      items.forEach((i) => {
        const y = i.transform[5], f = filas.find((f) => Math.abs(f.y - y) < 3);
        f ? f.t.push(i) : filas.push({ y, t: [i] });
      });
      filas.sort((a, b) => b.y - a.y);
      paginas.push({
        n,
        lineas: filas.map((f) => f.t.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str).join(' ').replace(/\s+/g, ' ').trim())
      });
    }
    return paginas;
  }

  function armar(paginas) {
    const out = []; let c = null;
    paginas.forEach(({ n, lineas }) => {
      const l0 = lineas[0] || '';
      if (/^CAP[ÍI]TULO/i.test(l0)) {
        const ep = lineas.slice(2), ref = ep.pop() || '';
        c = { num: l0, titulo: lineas[1] || '', verso: ep.join(' '), ref, lineas: [], paginas: [n] }; out.push(c); return;
      }
      if (/^Dedicatoria/i.test(l0)) { c = { num: '', titulo: 'Dedicatoria', verso: '', ref: '', lineas: lineas.slice(1), ded: true, paginas: [n] }; out.push(c); c = null; return; }
      if (/^Continuar/i.test(l0)) { out.push({ fin: true, lineas, paginas: [n] }); c = null; return; }
      if (!c) return;
      lineas = lineas.filter((l) => !/^En el eclipse de tus ojos$/i.test(l) && !/^\d+$/.test(l));
      c.lineas.push(...lineas); c.paginas.push(n);
    });
    out.forEach((c) => {
      if (c.fin) return;
      const max = Math.max(...c.lineas.map((l) => l.length), 1), ps = [];
      c.lineas.forEach((l, i) => {
        const prev = c.lineas[i - 1], nuevo = !prev || /^[—«]/.test(l) || (/[.!?…»]$/.test(prev) && prev.length < max * .88);
        nuevo ? ps.push(l) : ps[ps.length - 1] += ' ' + l;
      });
      c.ps = ps;
      c.palabras = ps.join(' ').split(/\s+/).length;
      c.minutos = Math.max(1, Math.round(c.palabras / 200));
    });
    return out;
  }

  /* número visible de cada entrada (la dedicatoria lleva ♥) — igual que el original */
  function numero(caps, i) {
    const c = caps[i];
    if (c.ded) return '♥';
    return String(i - (caps[0].ded ? 0 : -1));
  }

  EC.libro = {
    caps: [],
    portadaURL: null,
    nuevos: 0,             // capítulos agregados al PDF desde la última visita
    estado: 'pendiente',   // pendiente | cargando | listo | error
    _promesa: null,
    numero(i) { return numero(this.caps, i); },
    /* nombre del capítulo en minúsculas elegantes: «Capítulo uno» */
    etiqueta(i) {
      const c = this.caps[i]; if (!c) return '';
      if (c.ded) return 'Dedicatoria';
      if (c.fin) return 'Continuará';
      return c.num.charAt(0) + c.num.slice(1).toLowerCase();
    },
    get legibles() { return this.caps.map((c, i) => i).filter((i) => !this.caps[i].fin); },
    get indiceFin() { return this.caps.findIndex((c) => c.fin); },

    cargar() {
      if (this._promesa) return this._promesa;
      this.estado = 'cargando';
      this._promesa = (async () => {
        if (!window.pdfjsLib) throw new Error('PDF.js no se pudo cargar (¿sin conexión?)');
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        const paginas = await leerPdf(EC.CONFIG.pdf, (url) => {
          this.portadaURL = url;
          dispatchEvent(new CustomEvent('ec:portada', { detail: url }));
        });
        this.caps = armar(paginas);
        if (!this.caps.filter((c) => !c.fin).length) throw new Error('vacío');
        this.nuevos = revisarCambios(this.caps);
        this.estado = 'listo';
        dispatchEvent(new CustomEvent('ec:libro'));
        return this.caps;
      })().catch((e) => {
        this.estado = 'error';
        console.error('[libro]', e);
        dispatchEvent(new CustomEvent('ec:libro-error', { detail: e }));
        throw e;
      });
      return this._promesa;
    }
  };
})(window.EC);
