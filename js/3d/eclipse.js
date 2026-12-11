/* =====================================================================
   3d/eclipse.js — Eclipse celestial en WebGL (Three.js)
   ---------------------------------------------------------------------
   · Esfera oscura con borde de luz y reflejo que sigue al cursor
   · Corona solar dorada procedural (shader con ruido fractal)
   · «Anillo de diamante»: destello que apunta hacia el cursor
   · Anillos celestiales y partículas en órbita (profundidad real)
   · Movimiento respiratorio y revelado progresivo
   El eclipse se dibuja en un canvas a pantalla completa y se coloca
   sobre un «ancla» del HTML, así el diseño responsive lo controla CSS.
   Si WebGL no está disponible (o la calidad es BAJA) se usa la versión
   CSS que ya está dentro de cada ancla: la experiencia nunca se rompe.
   ===================================================================== */
(function (EC) {
  'use strict';
  const URL_THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
  const html = document.documentElement;
  let T = null, renderer = null, scene, camera, grupo, inclinado, esfera, corona, orbitas = null, U;
  let ancla = null, raf = 0, cargando = null, fallo = false, oculto = false, ultW = 0, ultH = 0;
  let revelado = 1, velRev = .4, pulso = 0, bead = .7;
  const raton = { x: 0, y: 0 };
  const canvas = document.createElement('canvas');
  canvas.id = 'gl'; canvas.setAttribute('aria-hidden', 'true');

  /* ------------------------------------------------ shaders */
  const VS_UV = `varying vec2 vUv; varying vec3 vPos;
    void main(){ vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;

  const VS_ESFERA = `varying vec3 vN; varying vec3 vV; varying vec3 vP;
    void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0);
      vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position;
      gl_Position = projectionMatrix * mv; }`;

  const FS_ESFERA = `uniform float uTime; uniform float uReveal; uniform vec2 uMouse;
    varying vec3 vN; varying vec3 vV; varying vec3 vP;
    float h(vec3 p){ p = fract(p*.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
      return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
    void main(){
      float fr = 1.0 - max(dot(vN, vV), 0.0);
      float n = n3(vP*3.2 + vec3(uTime*.02)) * .6 + n3(vP*9.0) * .4;
      vec3 base = vec3(.010,.010,.030) + vec3(.020,.013,.040) * n;
      vec3 L = normalize(vec3(uMouse.x*1.4, -uMouse.y*1.4, .85));
      float dif = max(dot(vN, L), 0.0) * .04;
      float spec = pow(max(dot(reflect(-L, vN), vV), 0.0), 28.0) * .13;
      vec3 rim = vec3(1.0,.80,.50) * pow(fr, 4.0) * 1.15 * uReveal;
      gl_FragColor = vec4(base + dif*vec3(.6,.5,.95) + spec*vec3(1.0,.92,.8)*uReveal + rim, 1.0);
    }`;

  const FS_CORONA = `varying vec2 vUv;
    uniform float uTime; uniform float uReveal; uniform float uPulse; uniform float uBead; uniform vec2 uMouse;
    float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
    float fbm(vec2 p){ float v=0.0, a=.5; for(int i=0;i<5;i++){ v+=a*n2(p); p=p*2.02+vec2(1.7,9.2); a*=.5; } return v; }
    void main(){
      vec2 p = (vUv - .5) * 7.0;
      float r = length(p);
      if (r < .975) discard;
      float d = r - 1.0;
      vec2 dir = p / r;
      float t = uTime;
      float rayos = fbm(dir*2.2 + vec2(t*.045, -t*.035) + vec2(d*.6, 0.0));
      float fino  = fbm(dir*7.0 + vec2(-t*.07, t*.05) - d*1.2);
      float ray = pow(clamp(rayos*.7 + fino*.5, 0.0, 1.4), 2.2);
      vec2 m = vec2(uMouse.x, -uMouse.y);
      float lado = 1.0 + .5 * dot(dir, normalize(m + 1e-4)) * min(length(m)*2.2, 1.0);
      float aro   = exp(-max(d,0.0)*26.0);
      float medio = exp(-d*(2.8 - ray*1.6)) * (.35 + ray*1.1);
      float lejos = exp(-d*.85) * .16;
      float alcance = uReveal * 3.4;
      float mask = smoothstep(alcance, alcance - .9, d) * smoothstep(3.5, 2.3, r);
      vec3 blanco = vec3(1.0,.97,.88), oro = vec3(.93,.77,.49), rosa = vec3(.91,.56,.62), viol = vec3(.42,.24,.62);
      vec3 col = blanco*aro*1.3 + mix(oro, rosa, smoothstep(.15,1.3,d))*medio + mix(rosa, viol, smoothstep(.4,2.2,d))*lejos;
      vec2 q = p - vec2(cos(uBead), sin(uBead));
      float db = length(q);
      float perla = exp(-db*11.0)*1.3 + exp(-db*3.5)*.25;
      float cruz = exp(-abs(q.y)*55.0)*exp(-abs(q.x)*2.6) + exp(-abs(q.x)*55.0)*exp(-abs(q.y)*2.6);
      col += blanco * (perla + cruz*.35) * uReveal * (.72 + .28*sin(t*1.3));
      col *= lado * (.92 + .08*sin(t*.9)) * (1.0 + uPulse*.8);
      gl_FragColor = vec4(col * mask, 1.0);
    }`;

  const FS_ANILLO = `varying vec3 vPos;
    uniform float uR; uniform float uW; uniform float uA; uniform float uDash; uniform float uTime; uniform float uReveal;
    void main(){
      float r = length(vPos.xy), d = abs(r - uR);
      float a = smoothstep(uW, 0.0, d) + exp(-d*38.0)*.3;
      float ang = atan(vPos.y, vPos.x);
      float dash = uDash > 0.0 ? smoothstep(.25, .6, sin(ang*uDash + uTime*.25)*.5 + .5) : 1.0;
      vec3 col = mix(vec3(.93,.77,.49), vec3(.91,.56,.62), .5 + .5*sin(ang + uTime*.12));
      gl_FragColor = vec4(col * a * uA * dash * uReveal, 1.0);
    }`;

  const VS_ORBITA = `attribute float aR; attribute float aA; attribute float aV; attribute float aY; attribute float aS; attribute float aC; attribute float aF;
    uniform float uTime; uniform float uPx; uniform float uReveal;
    varying float vC; varying float vA;
    void main(){
      float a = aA + uTime * aV;
      vec3 p = vec3(cos(a)*aR, sin(a)*aR, aY);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float tw = .6 + .4*sin(uTime*1.7 + aF);
      gl_PointSize = clamp(aS * uPx * .034 * (20.0 / -mv.z) * tw, 1.0, 26.0);
      vC = aC; vA = uReveal * smoothstep(5.6, 1.5, aR) * tw * smoothstep(0.0, .15, uReveal);
    }`;
  const FS_ORBITA = `varying float vC; varying float vA;
    void main(){
      vec2 c = gl_PointCoord - .5; float d = length(c);
      float a = smoothstep(.5, 0.0, d); a *= a;
      vec3 col = mix(vec3(1.0,.86,.58), vec3(.98,.62,.70), step(.8, vC));
      col = mix(col, vec3(1.0), step(.94, vC) * .6);
      gl_FragColor = vec4(col * a * vA, 1.0);
    }`;

  /* ------------------------------------------------ construcción */
  // Suma luz al color sin escribir opacidad: el brillo se funde con el fondo de la página
  function aditivo(mat) {
    mat.blending = T.CustomBlending; mat.blendEquation = T.AddEquation;
    mat.blendSrc = T.OneFactor; mat.blendDst = T.OneFactor;
    mat.blendSrcAlpha = T.ZeroFactor; mat.blendDstAlpha = T.OneFactor;
    return mat;
  }
  function anillo(R, W, A, dash) {
    const s = (R + W) * 2.3;
    const mat = new T.ShaderMaterial({
      uniforms: { uR: { value: R }, uW: { value: W }, uA: { value: A }, uDash: { value: dash }, uTime: U.uTime, uReveal: U.uReveal },
      vertexShader: VS_UV, fragmentShader: FS_ANILLO, transparent: true, depthWrite: false, side: T.DoubleSide
    });
    aditivo(mat);
    const m = new T.Mesh(new T.PlaneGeometry(s, s), mat); m.renderOrder = 3; return m;
  }
  function crearOrbitas(n) {
    const g = new T.BufferGeometry();
    const f = () => new Float32Array(n);
    const aR = f(), aA = f(), aV = f(), aY = f(), aS = f(), aC = f(), aF = f();
    for (let i = 0; i < n; i++) {
      const lejano = Math.random() < .12;
      const r = lejano ? 3.2 + Math.random() * 2.2 : 1.3 + Math.pow(Math.random(), 1.6) * 2.1;
      aR[i] = r; aA[i] = Math.random() * Math.PI * 2;
      aV[i] = (.1 + Math.random() * .09) / Math.sqrt(r) * (Math.random() < .07 ? -1 : 1);
      aY[i] = (Math.random() - .5) * .16 * r * Math.random();
      aS[i] = .5 + Math.pow(Math.random(), 3) * 2.4; aC[i] = Math.random(); aF[i] = Math.random() * 6.283;
    }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    [['aR', aR], ['aA', aA], ['aV', aV], ['aY', aY], ['aS', aS], ['aC', aC], ['aF', aF]].forEach(([k, v]) => g.setAttribute(k, new T.BufferAttribute(v, 1)));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 6);
    const mat = new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uReveal: U.uReveal, uPx: { value: 100 } },
      vertexShader: VS_ORBITA, fragmentShader: FS_ORBITA, transparent: true, depthWrite: false
    });
    aditivo(mat);
    const p = new T.Points(g, mat); p.renderOrder = 4; return p;
  }

  function construir() {
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: EC.perf.nivel === 'alta', alpha: true, powerPreference: 'high-performance' });
    } catch (e) { fallo = true; return false; }
    renderer.setClearColor(0x000000, 0);
    renderer.setClearAlpha(0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, EC.perf.conf.glDpr));
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(30, innerWidth / innerHeight, .1, 100);
    camera.position.z = 20;
    U = { uTime: { value: 0 }, uReveal: { value: 0 }, uMouse: { value: new T.Vector2() }, uPulse: { value: 0 }, uBead: { value: bead } };

    grupo = new T.Group(); scene.add(grupo);
    esfera = new T.Mesh(new T.SphereGeometry(1, 64, 48), new T.ShaderMaterial({ uniforms: U, vertexShader: VS_ESFERA, fragmentShader: FS_ESFERA }));
    esfera.renderOrder = 1;
    corona = new T.Mesh(new T.PlaneGeometry(7, 7), aditivo(new T.ShaderMaterial({
      uniforms: U, vertexShader: VS_UV, fragmentShader: FS_CORONA, transparent: true, depthWrite: false })));
    corona.renderOrder = 2;
    grupo.add(esfera, corona);

    inclinado = new T.Group(); inclinado.rotation.set(1.2, 0, -.34); grupo.add(inclinado);
    inclinado.add(anillo(1.62, .012, .55, 0), anillo(2.06, .009, .34, 46), anillo(2.62, .006, .2, 0));
    if (EC.perf.conf.orbitas) { orbitas = crearOrbitas(EC.perf.conf.orbitas); inclinado.add(orbitas); }

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); fallo = true; detener();
      if (ancla) ancla.classList.remove('gl-activo'); canvas.classList.remove('on');
    }, false);
    document.body.insertBefore(canvas, document.getElementById('main'));
    return true;
  }

  function cargar() {
    if (cargando) return cargando;
    if (!permitido()) return Promise.resolve(false);
    cargando = import(URL_THREE)
      .then((m) => { T = m; return construir(); })
      .catch((e) => { console.warn('[eclipse] Three.js no disponible; se usa el eclipse CSS.', e); fallo = true; return false; });
    return cargando;
  }
  function permitido() {
    return !fallo && EC.perf.webgl && EC.perf.conf.gl && !EC.perf.reducido && EC.CONFIG.animaciones.eclipse3D !== false;
  }

  /* ------------------------------------------------ bucle */
  let t0 = 0, tPrev = 0;
  function cuadro(t) {
    raf = requestAnimationFrame(cuadro);
    if (!ancla) return;
    const dt = Math.min(.05, (t - (tPrev || t)) / 1000); tPrev = t;
    const r = ancla.getBoundingClientRect();
    const W = innerWidth, H = innerHeight;
    if (r.width === 0 || r.bottom < -r.height * 1.5 || r.top > H + r.height * 1.5) {
      if (!oculto) { renderer.clear(); oculto = true; } return;
    }
    oculto = false;
    if (W !== ultW || H !== ultH) { renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); ultW = W; ultH = H; }

    const altoMundo = 2 * 20 * Math.tan((camera.fov * Math.PI / 180) / 2), mpp = altoMundo / H;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    const s = (t - t0) / 1000;
    grupo.position.set((cx - W / 2) * mpp, -(cy - H / 2) * mpp, 0);
    grupo.scale.setScalar(R * mpp * (1 + Math.sin(s * .8) * .012));

    raton.x += (EC.puntero.x - raton.x) * .05; raton.y += (EC.puntero.y - raton.y) * .05;
    esfera.rotation.y = s * .05 + raton.x * .35; esfera.rotation.x = raton.y * .25;
    inclinado.rotation.x = 1.2 + raton.y * .22; inclinado.rotation.y = raton.x * .28;
    inclinado.rotation.z = -.34 + Math.sin(s * .07) * .05;

    if (revelado < 1) revelado = Math.min(1, revelado + dt * velRev);
    const ease = revelado < .5 ? 4 * revelado ** 3 : 1 - Math.pow(-2 * revelado + 2, 3) / 2;
    pulso *= .96;
    // el destello apunta hacia el cursor; si no se mueve, deriva lentamente
    const m = Math.hypot(raton.x, raton.y);
    const objetivo = m > .06 ? Math.atan2(-raton.y, raton.x) : bead + dt * .08;
    let dA = objetivo - bead; dA = Math.atan2(Math.sin(dA), Math.cos(dA)); bead += dA * .03;

    U.uTime.value = s; U.uReveal.value = ease; U.uPulse.value = pulso; U.uBead.value = bead;
    U.uMouse.value.set(raton.x, raton.y);
    if (orbitas) orbitas.material.uniforms.uPx.value = R * renderer.getPixelRatio();
    renderer.render(scene, camera);
  }
  function arrancar() { if (!raf) { tPrev = 0; raf = requestAnimationFrame(cuadro); } }
  function detener() { cancelAnimationFrame(raf); raf = 0; }

  document.addEventListener('visibilitychange', () => { if (document.hidden) detener(); else if (ancla && renderer && !fallo) arrancar(); });
  addEventListener('ec:calidad', () => {
    if (!renderer) return;
    if (!permitido()) { const a = ancla; EC.eclipse.desmontar(); if (a) a.classList.remove('gl-activo'); }
    else renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, EC.perf.conf.glDpr));
  });

  EC.eclipse = {
    cargar,
    get listo() { return !!renderer && !fallo; },
    /* Coloca el eclipse sobre un ancla del HTML */
    async montar(el, { revelar = false, dur = 2.6 } = {}) {
      if (!el) return false;
      document.querySelectorAll('.eclipse-anchor.gl-activo').forEach((a) => { if (a !== el) a.classList.remove('gl-activo'); });
      ancla = el;
      if (!permitido()) return false;
      const ok = await cargar();
      if (!ok || fallo || ancla !== el) return false;
      if (!t0) t0 = performance.now();
      revelado = revelar ? 0 : Math.max(revelado, .999); velRev = 1 / dur;
      el.classList.add('gl-activo'); canvas.classList.add('on');
      ultW = 0; arrancar();
      return true;
    },
    desmontar(el) {
      if (el && el !== ancla) return;
      if (ancla) ancla.classList.remove('gl-activo');
      ancla = null; detener(); canvas.classList.remove('on');
      if (renderer) renderer.clear();
    },
    pulso() { pulso = 1; }
  };
})(window.EC);
