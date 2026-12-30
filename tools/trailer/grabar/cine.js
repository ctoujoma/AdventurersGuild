// La cámara de cine: vuelve a pintar la escena del juego desde donde se quiera y al tamaño que se quiera (window.__cine).
// Ilumina cada pieza con el sombreador del propio juego en un atlas y luego la coloca en 3D; el alfa sale con la cercanía.
(() => {
  const S = window.__scene,
    X = window.__T,
    T = X.THREE,
    GROUND = 300;
  const C = (window.__cine = {
    S,
    T,
    X,
    HONDO: 20,
    W: 1920,
    H: 1080,
    SS: 2,
    ATLAS: 4096,
    NEAR: 4,
    FAR: 5000,
    DN: 40,
    DF: 1200,
    ui: false, // los rótulos y barras que el juego pinta encima, fuera
    toma(seed) {
      S.stop();
      window.__reloj.toma(seed);
      const r = (C.r = S.renderer);
      C.gl = r.getContext();
      const real = (C.render = r.render.bind(r));
      r.render = (...a) => (C.salta ? undefined : real(...a));
      if (!C.ui)
        for (const k of [
          'trainBars',
          'talkBubbles',
          'guardGame',
          'floatUp',
          'brackets',
          'goalMarks',
          'trails',
          'hotPieces',
          'dropMark',
          'marks',
          'roomGhost',
        ])
          if (S[k]) S[k] = () => {};
      C.cam = new T.PerspectiveCamera();
      C.quad = new T.PlaneGeometry(1, 1);
      C.quad.translate(0.5, 0.5, 0);
      C.flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      C.atlas = new T.WebGLRenderTarget(C.ATLAS, C.ATLAS, {
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
        depthBuffer: false,
        generateMipmaps: false,
      });
      C.uAtlas = { value: C.atlas.texture };
      C.hornoS = new T.Scene();
      C.hornoS.matrixAutoUpdate = false;
      C.pares = new Map();
      C.cielo = new T.CanvasTexture(S.skyCanvas);
      C.cielo.minFilter = C.cielo.magFilter = T.NearestFilter;
      C.cielo.generateMipmaps = false;
      C.cielo.wrapS = T.ClampToEdgeWrapping;
      C.capa = new T.CanvasTexture(S.top);
      C.capa.minFilter = C.capa.magFilter = T.NearestFilter;
      C.capa.generateMipmaps = false;
      C.capa.premultiplyAlpha = true;
      C.capaM = new T.Mesh(
        C.quad,
        new T.ShaderMaterial({
          uniforms: { map: { value: C.capa } },
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: T.DoubleSide,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
          vertexShader:
            'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
          fragmentShader:
            'uniform sampler2D map; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.01) discard; gl_FragColor = c; }',
        }),
      );
      C.capaM.renderOrder = 999;
      C.capaM.frustumCulled = false;
      C.capaS = new T.Scene();
      C.capaS.add(C.capaM);
      C.resM = new T.ShaderMaterial({
        uniforms: {
          a: { value: null },
          d: { value: null },
          sky: { value: C.cielo },
          uSky: { value: new T.Vector4() },
          ss: { value: 2 },
          nf: { value: new T.Vector4() },
        },
        depthTest: false,
        depthWrite: false,
        vertexShader: 'void main(){ gl_Position = vec4(position.xy * 2.0 - 1.0, 0.0, 1.0); }',
        fragmentShader:
          `uniform sampler2D a; uniform highp sampler2D d; uniform sampler2D sky; uniform vec4 uSky; uniform int ss; uniform vec4 nf;
          void main(){ ivec2 p = ivec2(gl_FragCoord.xy) * ss; vec4 c = vec4(0.0); float z = 0.0;
            for (int j = 0; j < ss; j++) for (int i = 0; i < ss; i++) { c += texelFetch(a, p + ivec2(i, j), 0);
              float n = texelFetch(d, p + ivec2(i, j), 0).r * 2.0 - 1.0; float q = 2.0 * nf.x * nf.y / (nf.y + nf.x - n * (nf.y - nf.x));
              z += clamp((1.0 / q - 1.0 / nf.w) / (1.0 / nf.z - 1.0 / nf.w), 0.0, 1.0); }
            float k = float(ss * ss); c /= k; z /= k;
            vec2 u = uSky.xy + gl_FragCoord.xy / vec2(${'float(W)'}, ${'float(H)'}) * uSky.zw;
            vec3 s = texture2D(sky, clamp(u, 0.001, 0.999)).rgb;
            gl_FragColor = vec4(min(c.rgb + s * (1.0 - c.a), vec3(1.0)), z); }`
            .replaceAll('float(W)', 'uWH.x')
            .replaceAll('float(H)', 'uWH.y')
            .replace('uniform vec4 nf;', 'uniform vec4 nf; uniform vec2 uWH;'),
      });
      C.resM.uniforms.uWH = { value: new T.Vector2() };
      C.resS = new T.Scene();
      const m = new T.Mesh(C.quad, C.resM);
      m.frustumCulled = false;
      C.resS.add(m);
      r.setOpaqueSort(
        (a, b) =>
          a.groupOrder - b.groupOrder ||
          a.renderOrder - b.renderOrder ||
          (b.material.userData.maciza ? 1 : 0) - (a.material.userData.maciza ? 1 : 0) ||
          a.z - b.z ||
          a.id - b.id,
      );
      C.fr = new T.Frustum();
      C.m4 = new T.Matrix4();
      C.sph = new T.Sphere();
    },
    vista(w, h, x, y) {
      C.w = w;
      C.h = h;
      S.zoomAnim = null;
      S.aim = null;
      S.follow?.(null);
      S.minZoom = () => 0.01;
      S.camera.reach = { x0: -1e5, x1: 1e5, y0: -1e5, y1: 1e5 };
      S.camera.world = { x0: -1e5, x1: 1e5, y0: -1e5, y1: 1e5 };
      S.camera.coverCss = { right: 0, bottom: 0 };
      S.camera.setLift(0, 0);
      S.cssW = w;
      S.cssH = h;
      S.camera.setView(w, h, 1);
      S.fitCanvas();
      if (x !== undefined) S.camera.centerOn(x, y, false);
      C.cielo.dispose();
      C.capa.dispose(); // (three.js no cambia de tamaño una textura ya subida)
      S.skyAt = '';
      S.topDirty = true;
    },
    paso(dt = 1 / 60, ui = false) {
      window.__reloj.pasa(dt * 1000, ui);
      S.update(dt * (S.speed || 1));
    },
    /** Sin un solo téxel transparente (se puede pintar sin recorte: descarta antes lo tapado). */
    maciza(im) {
      const g = (C.macizas ??= new WeakMap());
      let v = g.get(im);
      if (v === undefined) {
        v = true;
        const d = im.data;
        if (!d) v = false;
        else
          for (let i = 3; i < d.length; i += 4)
            if (d[i] < 128) {
              v = false;
              break;
            }
        g.set(im, v);
      }
      return v;
    },
    par(m) {
      let p = C.pares.get(m);
      if (p) return p;
      const u = m.uniforms,
        celda = { value: new T.Vector4() },
        px = { value: new T.Vector4() },
        ven = { value: new T.Vector4(0, 0, 1, 1) };
      const horno = new T.ShaderMaterial({
        uniforms: { ...u, uCelda: celda, uVen: ven },
        side: T.DoubleSide,
        depthTest: false,
        depthWrite: false,
        vertexShader: `uniform vec2 uUvOffset; uniform vec2 uUvScale; uniform vec4 uCelda; varying vec2 vUv;
          uniform vec4 uVen;
          void main(){ vUv = uUvOffset + (uVen.xy + uv * uVen.zw) * uUvScale; gl_Position = vec4((uCelda.xy + uv * uCelda.zw) * 2.0 - 1.0, 0.0, 1.0); }`,
        fragmentShader: m.fragmentShader,
      });
      const final = new T.ShaderMaterial({
        uniforms: { uSway: u.uSway, uTilt: u.uTilt, uAtlas: C.uAtlas, uPx: px, uVen: ven },
        side: m.side,
        vertexShader: `uniform float uSway; uniform vec3 uTilt; varying vec2 vUv;
          void main(){ vUv = uv; vec3 p = position; p.x += uSway * uv.y + uTilt.x * (p.y - uTilt.y);
            if (uTilt.z != 0.0) { float d = p.y - uTilt.y; p.y = uTilt.y + d * cos(uTilt.z); p.z += d * sin(uTilt.z); }
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
        fragmentShader: `uniform sampler2D uAtlas; uniform vec4 uPx; uniform vec4 uVen; varying vec2 vUv;
          void main(){ vec4 c = texelFetch(uAtlas, ivec2(uPx.xy + floor(clamp((vUv - uVen.xy) / uVen.zw, 0.0, 0.99999) * uPx.zw)), 0);
            ${C.maciza(u.map.value.image) ? '' : 'if (c.a < 0.5) discard;'} gl_FragColor = vec4(c.rgb, 1.0); }`,
      });
      final.userData.maciza = C.maciza(u.map.value.image);
      const im = u.map.value.image;
      const mesh = new T.Mesh(C.quad, horno);
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      mesh.visible = false;
      C.hornoS.add(mesh);
      p = {
        horno,
        final,
        celda: celda.value,
        px: px.value,
        ven: ven.value,
        mesh,
        w: Math.max(1, Math.round(im.width * u.uUvScale.value.x)),
        h: Math.max(1, Math.round(im.height * u.uUvScale.value.y)),
      };
      C.pares.set(m, p);
      return p;
    },
    /** Lo que se ve de un plano grande: [x0, y0, x1, y1] en téxeles y lo que ocupa uno a un metro (o nada). */
    ventana(m, w, h) {
      const u = m.uniforms,
        O = u.uOrigin.value,
        U = u.uAxisU.value,
        V = u.uAxisV.value,
        N = u.uNormal.value;
      const P = C.cam.position,
        inv = (C.inv ??= new T.Matrix4()),
        q = (C.tmp ??= new T.Vector3()),
        d = (C.tmp2 ??= new T.Vector3());
      inv.copy(C.m4).invert();
      const uu = U.lengthSq(),
        vv = V.lengthSq();
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        lejos = false,
        cerca = 1e9;
      const num = d.copy(O).sub(P).dot(N);
      for (let j = 0; j <= 4; j++)
        for (let i = 0; i <= 4; i++) {
          q.set(i / 2 - 1, j / 2 - 1, 0.5)
            .applyMatrix4(inv)
            .sub(P)
            .normalize();
          const den = q.dot(N);
          const t = num / den;
          if (Math.abs(den) < 1e-4 || t <= 0 || t > 6000) {
            lejos = true;
            continue;
          }
          cerca = Math.min(cerca, t);
          d.copy(P).addScaledVector(q, t).sub(O);
          const a = d.dot(U) / uu,
            b = d.dot(V) / vv;
          x0 = Math.min(x0, a);
          x1 = Math.max(x1, a);
          y0 = Math.min(y0, b);
          y1 = Math.max(y1, b);
        }
      if (x1 < x0) return lejos ? [0, 0, w, h, 1] : null;
      if (lejos) {
        // Un horizonte de por medio: lo que se abre hacia él, entero.
        const m1 = (a, b) => [Math.min(a, 0), Math.max(b, 1)];
        if (Math.abs(N.y) > 0.5) {
          [y0, y1] = m1(y0, y1);
          [x0, x1] = m1(x0, x1);
        } else {
          [x0, x1] = m1(x0, x1);
          [y0, y1] = m1(y0, y1);
        }
      }
      const mx = 3 / w,
        my = 3 / h;
      x0 = Math.max(0, x0 - mx);
      y0 = Math.max(0, y0 - my);
      x1 = Math.min(1, x1 + mx);
      y1 = Math.min(1, y1 + my);
      if (x1 <= x0 || y1 <= y0) return null;
      const paso = Math.sqrt(uu) / w; // lo que mide un téxel en el mundo
      return [
        Math.floor(x0 * w),
        Math.floor(y0 * h),
        Math.ceil(x1 * w),
        Math.ceil(y1 * h),
        paso / Math.max(8, cerca),
      ];
    },
    camara({ p, m, fov = 40, roll = 0, cizalla }) {
      const { cam, W, H } = C;
      cam.fov = fov;
      cam.aspect = W / H;
      cam.near = C.NEAR;
      cam.far = C.FAR;
      cam.position.set(p[0], GROUND - p[1], p[2]);
      const a = (roll * Math.PI) / 180;
      cam.up.set(Math.sin(a), Math.cos(a), 0);
      cam.lookAt(m[0], GROUND - m[1], m[2] ?? 0);
      cam.updateProjectionMatrix();
      // Desplazar el encuadre sin girar (como el juego): fracciones de cuadro.
      if (cizalla) {
        cam.projectionMatrix.elements[8] += cizalla[0];
        cam.projectionMatrix.elements[9] += cizalla[1];
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      }
      cam.updateMatrixWorld();
    },
    crono: false,
    marca(n) {
      if (!C.crono) return;
      const b = new Uint8Array(4);
      C.gl.readPixels(0, 0, 1, 1, C.gl.RGBA, C.gl.UNSIGNED_BYTE, b);
      const t = window.__reloj.rNow();
      (C.marcas ??= []).push([n, Math.round(t - (C.t0 ?? t))]);
      C.t0 = t;
    },
    alta(k) {
      const { r, cam, W, H, SS } = C;
      C.marcas = [];
      C.marca('ini');
      C.salta = true;
      // (Pintar gasta su propio azar: la escena sigue igual se pinte uno de cada uno o uno de cada cuatro.)
      const azar = Math.random;
      if (!C.azarPinta) {
        let s = 99;
        C.azarPinta = () => {
          s = (s + 0x6d2b79f5) >>> 0;
          let x = Math.imul(s ^ (s >>> 15), 1 | s);
          x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
          return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
        };
      }
      Math.random = C.azarPinta;
      try {
        S.draw();
      } finally {
        C.salta = false;
        Math.random = azar;
      }
      if (C.sobre) {
        const g = S.top.getContext('2d');
        S.top.style.visibility = '';
        C.sobre(g);
        S.topDirty = true;
      }
      C.marca('draw');
      C.camara(k);
      S.scene.updateMatrixWorld();
      C.fr.setFromProjectionMatrix(
        C.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      );
      // Qué se ve, y a qué tamaño merece la pena iluminarlo.
      const lista = [],
        usados = new Set();
      const f = (H * SS) / (2 * Math.tan((cam.fov * Math.PI) / 360));
      S.scene.traverseVisible((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (!m.uniforms?.uOrigin) return;
        const g = o.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        C.sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
        C.sph.radius += 4;
        if (!C.fr.intersectsSphere(C.sph)) {
          lista.push([o, m, null]);
          return;
        }
        const c = C.par(m);
        const im = m.uniforms.map.value.image;
        c.w = Math.max(1, Math.round(im.width * m.uniforms.uUvScale.value.x));
        c.h = Math.max(1, Math.round(im.height * m.uniforms.uUvScale.value.y));
        const d = Math.max(8, cam.position.distanceTo(C.sph.center) - C.sph.radius);
        const lado = ((C.sph.radius * 2 * f) / d) * 1.2,
          diag = Math.hypot(c.w, c.h);
        let e = Math.min(1, Math.max(0.12, lado / diag));
        // De lo enorme (el corte de la tierra, el terreno), solo la ventana que se ve.
        c.ven.set(0, 0, 1, 1);
        let vw = c.w,
          vh = c.h;
        if (c.w * c.h > 60000) {
          const v = C.ventana(m, c.w, c.h);
          if (!v) {
            lista.push([o, m, null]);
            return;
          }
          c.ven.set(v[0] / c.w, v[1] / c.h, (v[2] - v[0]) / c.w, (v[3] - v[1]) / c.h);
          vw = v[2] - v[0];
          vh = v[3] - v[1];
          e = Math.min(1, Math.max(0.12, v[4] * f * 1.2));
        }
        if (g.boundingSphere.radius > 1500) e = Math.min(e, 0.4); // (la tierra de los lados: queda lejísimos y a oscuras)
        const cw = Math.max(1, Math.round(vw * e)),
          ch = Math.max(1, Math.round(vh * e));
        c.cw = Math.min(cw, C.ATLAS);
        c.ch = Math.min(ch, C.ATLAS);
        usados.add(c);
        lista.push([o, m, c]);
      });
      // Se colocan en el atlas por estantes, de más altos a más bajos (si no caben, todo algo más pequeño).
      const A = C.ATLAS;
      let texeles = 0,
        enc = 1,
        cabe = false;
      const base = [...usados].map((c) => [c, c.cw, c.ch]);
      for (; !cabe; enc *= 0.9) {
        for (const [c, w, h] of base) {
          c.cw = Math.max(1, Math.round(w * enc));
          c.ch = Math.max(1, Math.round(h * enc));
        }
        const orden = base.map((x) => x[0]).sort((a, b) => b.ch - a.ch);
        let x = 0,
          y = 0,
          alto = 0;
        texeles = 0;
        cabe = true;
        for (const c of orden) {
          if (x + c.cw > A) {
            x = 0;
            y += alto + 1;
            alto = 0;
          }
          if (y + c.ch > A) {
            cabe = false;
            break;
          }
          c.px.set(x, y, c.cw, c.ch);
          c.celda.set(x / A, y / A, c.cw / A, c.ch / A);
          x += c.cw + 1;
          alto = Math.max(alto, c.ch);
          texeles += c.cw * c.ch;
        }
        if (enc < 0.05) break;
      }
      C.info = { mallas: usados.size, texeles, enc: +(enc / 0.9).toFixed(3) };
      for (const c of C.pares.values()) c.mesh.visible = usados.has(c);
      C.marca('lista');
      const cc = r.getClearAlpha();
      r.autoClear = false;
      r.setRenderTarget(C.atlas);
      r.setClearAlpha(0);
      r.clear(true, false, false);
      C.render(C.hornoS, cam);
      C.marca('horno');
      // La escena, con lo ya iluminado, a `SS` veces el tamaño.
      const w = W * SS,
        h = H * SS;
      if (!C.rt || C.rt.width !== w || C.rt.height !== h) {
        C.rt?.dispose();
        const dt = new T.DepthTexture(w, h);
        dt.type = T.UnsignedIntType;
        C.rt = new T.WebGLRenderTarget(w, h, {
          depthTexture: dt,
          depthBuffer: true,
          minFilter: T.NearestFilter,
          magFilter: T.NearestFilter,
          generateMipmaps: false,
        });
        C.res?.dispose();
        C.res = new T.WebGLRenderTarget(W, H, {
          depthBuffer: false,
          minFilter: T.NearestFilter,
          magFilter: T.NearestFilter,
          generateMipmaps: false,
        });
      }
      for (const [o, , c] of lista)
        if (c) o.material = c.final;
        else o.visible = false;
      r.setRenderTarget(C.rt);
      r.clear(true, true, true);
      C.render(S.scene, cam);
      for (const [o, m, c] of lista)
        if (c) o.material = m;
        else o.visible = true;
      if (C.conCapa !== false && S.top.style.visibility !== 'hidden') {
        C.capa.needsUpdate = true;
        // Lo que el juego pinta en plano (chispas, tajos, antorchas), a la altura de la gente.
        C.capaM.position.set(S.camera.px, GROUND - S.camera.py - C.h, -C.HONDO);
        C.capaM.scale.set(C.w, C.h, 1);
        C.render(C.capaS, cam);
      }
      C.marca('4K');
      C.cielo.needsUpdate = true;
      const u = C.resM.uniforms;
      u.a.value = C.rt.texture;
      u.d.value = C.rt.depthTexture;
      u.ss.value = SS;
      u.uWH.value.set(W, H);
      u.nf.value.set(cam.near, cam.far, C.DN, C.DF);
      const cz = k.cielo ?? [0, 0, 1, 1];
      u.uSky.value.set(...cz);
      r.setRenderTarget(C.res);
      C.render(C.resS, C.flat);
      C.marca('reduce');
      r.setClearAlpha(cc);
    },
    /** Los píxeles del último fotograma (RGBA: el alfa es la cercanía). */
    lee() {
      const n = C.W * C.H * 4;
      if (!C.buf || C.buf.length !== n) C.buf = new Uint8Array(n);
      C.r.readRenderTargetPixels(C.res, 0, 0, C.W, C.H, C.buf);
      C.r.setRenderTarget(null);
      return C.buf;
    },
    async manda(url) {
      await fetch(url, { method: 'POST', body: C.lee() });
    },
    foto(hondo = false) {
      const b = C.lee(),
        c = document.createElement('canvas');
      c.width = C.W;
      c.height = C.H;
      const x = c.getContext('2d'),
        im = x.createImageData(C.W, C.H),
        d = im.data,
        w = C.W * 4;
      for (let y = 0; y < C.H; y++) d.set(b.subarray((C.H - 1 - y) * w, (C.H - y) * w), y * w);
      for (let i = 0; i < d.length; i += 4) {
        if (hondo) d[i] = d[i + 1] = d[i + 2] = d[i + 3];
        d[i + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      return c.toDataURL('image/png');
    },
    /** Monta la taberna de una partida (tal cual o cambiada) de golpe. */
    pon(state) {
      C.state = state;
      // De cero: ni noche ni asalto de la toma de antes.
      S.night = null;
      S.raid = null;
      S.raidPlan = null;
      S.raidLive = null;
      S.raidHold = false;
      S.wt = S.wt || 0;
      S.crowd.setScripted(false);
      S.crowd.vacia?.();
      S.particles.list = [];
      S.deOtra = true;
      try {
        S.setModel(X.sceneModel(state), true);
      } finally {
        S.deOtra = false;
      }
      S.acabaMontaje?.();
      if (C.cerrada) C.fachada(false); // (casa abierta otra vez)
      C.sobre = null;
    },
    /** Baja las lámparas de una sala (el fuego se queda): `k` de su luz, `f` la del fuego. */
    atenua(id, k, f = 1) {
      const q = C.salas().find((x) => x.id === id);
      for (const l of S.lamps) {
        const x = l.pos.x,
          y = GROUND - l.pos.y;
        if (!q || (x >= q.x && x <= q.x + q.w && y >= q.y - 4 && y <= q.y + q.h)) {
          l.p0 ??= l.power;
          l.power = l.p0 * (l.fire ? f : k);
        }
      }
    },
    /** La casa cerrada, vista desde fuera (o abierta otra vez). */
    fachada(si = true) {
      C.cerrada = si;
      S.moodLight = true;
      S.coverArt?.step(Infinity);
      S.coverMake?.();
      S.coverMake = null;
      S.minZoom = () => (si ? 99 : 0.01);
      S.outside = si;
      S.coverFade = si ? 1 : 0;
    },
    async guarda(n) {
      if (!X.saves.has(n)) X.saves.set(n, X.parseSave(await (await fetch('/save/' + n)).text()));
      return structuredClone(X.saves.get(n));
    },
    /** Un asalto de verdad con la gente de esa partida: cae la noche y llegan. */
    asalto(state, seed, { fuerza, banda, retoca } = {}) {
      X.setBeta(true);
      const rng = new X.Rng(seed);
      const setup = X.assaultSetup(state, fuerza ?? X.fuerzaPosible(state), rng, undefined, banda);
      retoca?.(setup);
      const run = X.newAssault(setup, rng);
      S.raidAuto = true;
      // La cámara es nuestra: ni sigue a la banda ni se acerca sola.
      S.zoomTo = () => {};
      Object.defineProperty(S, 'raidFollow', { configurable: true, get: () => false, set() {} });
      S.raidNight({ plan: run.plan() }, () => {}, run);
      return (C.run = run);
    },
    salas: () =>
      S.layout.rooms.map((r) => ({
        id: r.room.id,
        t: r.room.type,
        x: r.rect.x,
        y: r.rect.y,
        w: r.rect.w,
        h: r.rect.h,
      })),
  });
})();
