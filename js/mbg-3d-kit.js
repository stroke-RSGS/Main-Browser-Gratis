/**
 * MBG 3D Kit v2 — Procedural PBR Textures, IBL Environment Reflections,
 * Custom Shader Sky Dome, Beveled Geometry, Wheels & Contact Shadows.
 * Zero external asset downloads — runs smoothly at 60 FPS on mobile browsers.
 */
(function (global) {
  function setupRenderer(canvas, opts = {}) {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance"
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, Math.max(1, window.innerHeight - 48));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = opts.exposure || 1.12;
    renderer.shadowMap.enabled = opts.shadows !== false;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    return renderer;
  }

  /**
   * Builds a procedural IBL environment map via PMREMGenerator so metallic,
   * stainless-steel, car-paint, and glass surfaces get crisp realistic reflections.
   */
  function buildEnvMap(renderer, preset = "sunset") {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();

    let topCol = 0x3b82f6, horCol = 0xfdba74, botCol = 0x1e293b, keyCol = 0xffedd5;
    if (preset === "kitchen") {
      topCol = 0xf1f5f9; horCol = 0xcbd5e1; botCol = 0x334155; keyCol = 0xffffff;
    } else if (preset === "village") {
      topCol = 0x38bdf8; horCol = 0xe0f2fe; botCol = 0x365314; keyCol = 0xfef3c7;
    }

    envScene.background = new THREE.Color(horCol);
    // Overhead softbox / sky hemisphere panels
    const addPanel = (w, h, color, pos, rot) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
      );
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      envScene.add(m);
    };

    addPanel(28, 28, topCol, [0, 10, 0], [Math.PI / 2, 0, 0]);
    addPanel(28, 28, botCol, [0, -10, 0], [-Math.PI / 2, 0, 0]);
    addPanel(24, 12, horCol, [0, 2, -14], [0, 0, 0]);
    addPanel(24, 12, horCol, [0, 2, 14], [0, Math.PI, 0]);
    addPanel(16, 12, keyCol, [12, 5, -4], [0, -Math.PI / 2, 0]);
    addPanel(16, 12, preset === "sunset" ? 0xfb923c : 0xe2e8f0, [-12, 4, -6], [0, Math.PI / 2, 0]);
    if (preset === "kitchen") {
      addPanel(14, 2, 0xffffff, [0, 8.5, 2], [Math.PI / 2, 0, 0]);
      addPanel(14, 2, 0xfef3c7, [0, 8.5, -5], [Math.PI / 2, 0, 0]);
    } else if (preset === "sunset") {
      addPanel(8, 8, 0xfef08a, [0, 4.5, -13.5], [0, 0, 0]);
    }

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  /**
   * Atmospheric gradient SkyDome with glowing solar disc and soft procedural clouds.
   */
  function createSkyDome(opts = {}) {
    const topColor = new THREE.Color(opts.topColor || 0x1e1b4b);
    const midColor = new THREE.Color(opts.midColor || 0xc2410c);
    const bottomColor = new THREE.Color(opts.bottomColor || 0xfde68a);
    const sunColor = new THREE.Color(opts.sunColor || 0xfffbeb);
    const sunDir = (opts.sunDir || new THREE.Vector3(0, 0.2, -1)).clone().normalize();
    const radius = opts.radius || 180;
    const clouds = opts.clouds !== undefined ? opts.clouds : 0.45;

    const geo = new THREE.SphereGeometry(radius, 32, 20);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: topColor },
        uMid: { value: midColor },
        uBot: { value: bottomColor },
        uSunCol: { value: sunColor },
        uSunDir: { value: sunDir },
        uClouds: { value: clouds },
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop, uMid, uBot, uSunCol, uSunDir;
        uniform float uClouds, uTime;
        varying vec3 vWorldDir;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i), b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uBot, uMid, smoothstep(0.0, 0.24, h));
          col = mix(col, uTop, smoothstep(0.18, 0.85, h));
          // Soft horizon clouds
          if (uClouds > 0.0 && d.y > 0.02) {
            vec2 uv = d.xz / (d.y + 0.16) * 1.45 + vec2(uTime * 0.008, uTime * 0.004);
            float n = noise(uv) * 0.6 + noise(uv * 2.1 + 3.1) * 0.4;
            float cloudMask = smoothstep(0.54, 0.84, n) * smoothstep(0.02, 0.25, d.y) * smoothstep(0.9, 0.25, d.y);
            col = mix(col, mix(vec3(1.0), uSunCol, 0.45), cloudMask * uClouds);
          }
          // Sun halo + crisp disc
          float sd = max(dot(d, uSunDir), 0.0);
          col += uSunCol * pow(sd, 12.0) * 0.38;
          col += uSunCol * smoothstep(0.9965, 0.9988, sd) * 1.65;
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    return new THREE.Mesh(geo, mat);
  }

  /**
   * Chamfered rounded box via ExtrudeGeometry — eliminates razor-sharp Roblox-style cubes.
   */
  function beveledBox(w, h, d, r = 0.08, bev = 0.04, curveSegs = 4) {
    const hw = Math.max(0.01, w / 2 - bev);
    const hh = Math.max(0.01, h / 2 - bev);
    const rr = Math.min(r, hw * 0.85, hh * 0.85);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + rr, -hh);
    shape.lineTo(hw - rr, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + rr);
    shape.lineTo(hw, hh - rr);
    shape.quadraticCurveTo(hw, hh, hw - rr, hh);
    shape.lineTo(-hw + rr, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - rr);
    shape.lineTo(-hw, -hh + rr);
    shape.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);

    const extrudeDepth = Math.max(0.01, d - bev * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: extrudeDepth,
      bevelEnabled: bev > 0,
      bevelSegments: 2,
      steps: 1,
      bevelSize: bev,
      bevelThickness: bev,
      curveSegments: curveSegs
    });
    geo.center();
    return geo;
  }

  /**
   * Sculpted alloy wheel with rounded tire tread, sidewall, inner dish, brake disc & spokes.
   */
  function createWheel(radius = 0.34, width = 0.22, rimColor = 0xdbeafe, spokes = 6) {
    const g = new THREE.Group();
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9, metalness: 0.05 });
    const rimMat = new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.25, metalness: 0.85 });
    const discMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.9 });

    // Main tire cylinder (oriented along X axis)
    const tread = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
    tread.rotation.z = Math.PI / 2;
    tread.castShadow = true;
    g.add(tread);

    // Sidewall rounded lips
    [-width * 0.42, width * 0.42].forEach((ox) => {
      const lip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.8, radius * 0.14, 8, 18), tireMat);
      lip.rotation.y = Math.PI / 2;
      lip.position.x = ox;
      g.add(lip);
    });

    // Rim outer barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, width * 1.03, 16), rimMat);
    barrel.rotation.z = Math.PI / 2;
    g.add(barrel);

    // Brake disc recessed slightly
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, width * 0.4, 14), discMat);
    disc.rotation.z = Math.PI / 2;
    g.add(disc);

    // Spokes
    for (let i = 0; i < spokes; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(width * 1.08, radius * 0.12, radius * 1.16), rimMat);
      s.rotation.x = (i / spokes) * Math.PI;
      g.add(s);
    }

    // Center axle cap
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, width * 1.14, 10), discMat);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);

    return g;
  }

  /**
   * Soft contact shadow decal so moving entities always sit grounded on the asphalt/floor.
   */
  let _shadowTex = null;
  function createShadowBlob(rx = 1, rz = 1, opacity = 0.5) {
    if (!_shadowTex) {
      const c = document.createElement("canvas");
      c.width = 128; c.height = 128;
      const ctx = c.getContext("2d");
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0, "rgba(0,0,0,0.92)");
      grad.addColorStop(0.55, "rgba(0,0,0,0.45)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      _shadowTex = new THREE.CanvasTexture(c);
    }
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(rx * 2, rz * 2),
      new THREE.MeshBasicMaterial({ map: _shadowTex, transparent: true, opacity, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  function createSteamSpriteTex() {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, "rgba(255,255,255,0.65)");
    grad.addColorStop(0.45, "rgba(241,245,249,0.28)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  function texWrap(canvas, rx = 1, ry = 1, isColor = true) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createPBRAsphalt(repeatX = 1, repeatY = 14) {
    const colC = document.createElement("canvas"); colC.width = 512; colC.height = 512;
    const rghC = document.createElement("canvas"); rghC.width = 512; rghC.height = 512;
    const bmpC = document.createElement("canvas"); bmpC.width = 512; bmpC.height = 512;
    const cc = colC.getContext("2d"), rc = rghC.getContext("2d"), bc = bmpC.getContext("2d");

    cc.fillStyle = "#222731"; cc.fillRect(0, 0, 512, 512);
    rc.fillStyle = "#c8c8c8"; rc.fillRect(0, 0, 512, 512);
    bc.fillStyle = "#808080"; bc.fillRect(0, 0, 512, 512);

    // Subtle darkened tire wear paths in all 4 lanes
    [64, 192, 320, 448].forEach((lx) => {
      const grad = cc.createLinearGradient(lx - 42, 0, lx + 42, 0);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(0.28, "rgba(10,12,18,0.28)");
      grad.addColorStop(0.5, "rgba(255,255,255,0.03)");
      grad.addColorStop(0.72, "rgba(10,12,18,0.28)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      cc.fillStyle = grad; cc.fillRect(lx - 42, 0, 84, 512);

      // Slightly glossier polished wear on roughness map
      rc.fillStyle = "rgba(110,110,110,0.45)";
      rc.fillRect(lx - 26, 0, 14, 512);
      rc.fillRect(lx + 12, 0, 14, 512);
    });

    // Aggregate speckle noise
    for (let i = 0; i < 9500; i++) {
      const x = Math.random() * 512, y = Math.random() * 512;
      const s = 1 + Math.random() * 2;
      const v = 24 + Math.floor(Math.random() * 34);
      cc.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      cc.fillRect(x, y, s, s);
      const b = 90 + Math.floor(Math.random() * 90);
      bc.fillStyle = `rgb(${b},${b},${b})`;
      bc.fillRect(x, y, s, s);
    }

    // Crisp outer solid white shoulder lines + subtle yellow edge rumble markings
    cc.fillStyle = "#f1f5f9";
    cc.fillRect(10, 0, 11, 512);
    cc.fillRect(491, 0, 11, 512);
    cc.fillStyle = "#fde047";
    [128, 256, 384].forEach((lx) => {
      for (let y = 0; y < 512; y += 128) {
        cc.fillRect(lx - 4, y + 18, 8, 64);
        rc.fillStyle = "#707070";
        rc.fillRect(lx - 4, y + 18, 8, 64);
      }
    });

    return {
      map: texWrap(colC, repeatX, repeatY, true),
      roughnessMap: texWrap(rghC, repeatX, repeatY, false),
      bumpMap: texWrap(bmpC, repeatX, repeatY, false)
    };
  }

  function createStainlessSteel(rx = 2, ry = 2) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const b = document.createElement("canvas"); b.width = 256; b.height = 256;
    const cc = c.getContext("2d"), bc = b.getContext("2d");
    cc.fillStyle = "#cbd5e1"; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = "#808080"; bc.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const a = 0.03 + Math.random() * 0.09;
      cc.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(30,41,59,${a})`;
      cc.fillRect(0, y, 256, 1);
      const bv = 115 + Math.floor(Math.random() * 28);
      bc.fillStyle = `rgb(${bv},${bv},${bv})`;
      bc.fillRect(0, y, 256, 1);
    }
    return {
      map: texWrap(c, rx, ry, true),
      bumpMap: texWrap(b, rx, ry, false)
    };
  }

  function createSubwayTile(rx = 5, ry = 2) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const b = document.createElement("canvas"); b.width = 256; b.height = 256;
    const cc = c.getContext("2d"), bc = b.getContext("2d");
    cc.fillStyle = "#94a3b8"; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = "#303030"; bc.fillRect(0, 0, 256, 256);
    const th = 32, tw = 64;
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * (tw / 2);
      for (let k = -1; k < 5; k++) {
        const shade = 232 + Math.floor(Math.random() * 18);
        cc.fillStyle = `rgb(${shade},${shade + 2},${shade + 3})`;
        cc.fillRect(k * tw + off + 2, r * th + 2, tw - 4, th - 4);
        bc.fillStyle = "#e0e0e0";
        bc.fillRect(k * tw + off + 3, r * th + 3, tw - 6, th - 6);
      }
    }
    return {
      map: texWrap(c, rx, ry, true),
      bumpMap: texWrap(b, rx, ry, false)
    };
  }

  function createTerracottaRoof(rx = 3, ry = 2) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const b = document.createElement("canvas"); b.width = 256; b.height = 256;
    const cc = c.getContext("2d"), bc = b.getContext("2d");
    cc.fillStyle = "#7c2d12"; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = "#404040"; bc.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const x = col * 32, y = row * 32;
        const g = cc.createLinearGradient(x, y, x + 32, y);
        const tint = (row + col) % 3 === 0 ? "#c2410c" : (row + col) % 2 === 0 ? "#b45309" : "#9a3412";
        g.addColorStop(0, "#5c1f0c");
        g.addColorStop(0.5, tint);
        g.addColorStop(1, "#4a1708");
        cc.fillStyle = g;
        cc.fillRect(x + 1, y + 1, 30, 30);
        cc.fillStyle = "rgba(0,0,0,0.35)";
        cc.fillRect(x, y + 28, 32, 4);

        const bg = bc.createLinearGradient(x, y, x + 32, y);
        bg.addColorStop(0, "#202020"); bg.addColorStop(0.5, "#f0f0f0"); bg.addColorStop(1, "#202020");
        bc.fillStyle = bg; bc.fillRect(x, y, 32, 30);
      }
    }
    return {
      map: texWrap(c, rx, ry, true),
      bumpMap: texWrap(b, rx, ry, false)
    };
  }

  function createCobblestone(rx = 6, ry = 6) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const b = document.createElement("canvas"); b.width = 256; b.height = 256;
    const cc = c.getContext("2d"), bc = b.getContext("2d");
    cc.fillStyle = "#57534e"; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = "#353535"; bc.fillRect(0, 0, 256, 256);
    const hues = ["#a8a29e", "#9ca3af", "#b6a998", "#d6d3d1"];
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * 16;
      for (let k = -1; k < 9; k++) {
        cc.fillStyle = hues[Math.floor(Math.random() * hues.length)];
        cc.fillRect(k * 32 + off + 2, r * 32 + 2, 28, 28);
        bc.fillStyle = "#d4d4d4";
        bc.fillRect(k * 32 + off + 3, r * 32 + 3, 26, 26);
      }
    }
    return { map: texWrap(c, rx, ry, true), bumpMap: texWrap(b, rx, ry, false) };
  }

  function createGrassTexture(rx = 8, ry = 8) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const cc = c.getContext("2d");
    cc.fillStyle = "#2f6b2e"; cc.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3600; i++) {
      const g = 75 + Math.floor(Math.random() * 68);
      cc.fillStyle = `rgb(${28 + Math.floor(Math.random() * 35)},${g},${22 + Math.floor(Math.random() * 25)})`;
      cc.fillRect(Math.random() * 256, Math.random() * 256, 3, 4);
    }
    return texWrap(c, rx, ry, true);
  }

  function createWoodTexture(base = "#854d0e", dark = "#451a03", rx = 2, ry = 2) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const cc = c.getContext("2d");
    cc.fillStyle = base; cc.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      cc.fillStyle = Math.random() > 0.35 ? "rgba(69,26,3,0.18)" : "rgba(255,235,190,0.1)";
      cc.fillRect(0, y, 256, 2);
    }
    cc.fillStyle = dark;
    for (let p = 0; p < 256; p += 64) cc.fillRect(0, p, 256, 3);
    return texWrap(c, rx, ry, true);
  }

  function createRiceTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const b = document.createElement("canvas"); b.width = 256; b.height = 256;
    const cc = c.getContext("2d"), bc = b.getContext("2d");
    cc.fillStyle = "#f1efe9"; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = "#707070"; bc.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      const a = Math.random() * Math.PI;
      cc.save(); cc.translate(x, y); cc.rotate(a);
      cc.fillStyle = Math.random() > 0.25 ? "#ffffff" : "#e5e0d5";
      cc.beginPath(); cc.ellipse(0, 0, 5, 2.2, 0, 0, Math.PI * 2); cc.fill();
      cc.restore();
      bc.save(); bc.translate(x, y); bc.rotate(a);
      bc.fillStyle = "#f0f0f0";
      bc.beginPath(); bc.ellipse(0, 0, 5, 2.2, 0, 0, Math.PI * 2); bc.fill();
      bc.restore();
    }
    return { map: texWrap(c, 2, 2, true), bumpMap: texWrap(b, 2, 2, false) };
  }

  function createBuildingFacade(baseHex = "#1e293b", rows = 14, cols = 6) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 512;
    const e = document.createElement("canvas"); e.width = 256; e.height = 512;
    const cc = c.getContext("2d"), ec = e.getContext("2d");
    cc.fillStyle = baseHex; cc.fillRect(0, 0, 256, 512);
    ec.fillStyle = "#000000"; ec.fillRect(0, 0, 256, 512);
    const cw = 256 / cols, rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const lit = Math.random();
        const x = col * cw + 6, y = r * rh + 6, w = cw - 12, h = rh - 12;
        if (lit > 0.62) {
          const warm = Math.random() > 0.35;
          cc.fillStyle = warm ? "#fef08a" : "#bae6fd";
          ec.fillStyle = warm ? "#f59e0b" : "#38bdf8";
          cc.fillRect(x, y, w, h);
          ec.fillRect(x, y, w, h);
        } else {
          cc.fillStyle = "#0f172a";
          cc.fillRect(x, y, w, h);
        }
      }
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const emissiveMap = new THREE.CanvasTexture(e); emissiveMap.colorSpace = THREE.SRGBColorSpace;
    return { map, emissiveMap };
  }

  function createSignTexture(title, subtitle = "", bg = "#15803d", fg = "#ffffff", border = "#f8fafc", accent = "#fde047", stripes = false) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 256);
    if (stripes) {
      // Bottom hazard chevron bumper bar (great for Indonesian trucks!)
      for (let x = -40; x < 560; x += 44) {
        ctx.fillStyle = (Math.floor(x / 44) % 2 === 0) ? "#ef4444" : "#f8fafc";
        ctx.beginPath();
        ctx.moveTo(x, 212); ctx.lineTo(x + 28, 212); ctx.lineTo(x + 12, 256); ctx.lineTo(x - 16, 256);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.strokeStyle = border; ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 488, stripes ? 190 : 232);
    ctx.fillStyle = accent;
    ctx.font = "900 48px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(title, 256, subtitle ? (stripes ? 86 : 102) : (stripes ? 108 : 128));
    if (subtitle) {
      ctx.fillStyle = fg;
      ctx.font = "800 28px system-ui, -apple-system, sans-serif";
      ctx.fillText(subtitle, 256, stripes ? 150 : 168);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createConeTexture() {
    const c = document.createElement("canvas"); c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ea580c"; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 38, 128, 18);
    ctx.fillRect(0, 72, 128, 14);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMilkCartonTex() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#1d4ed8"; ctx.fillRect(0, 0, 256, 76);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(0, 180, 256, 76);
    ctx.fillStyle = "#ffffff"; ctx.font = "900 36px system-ui"; ctx.textAlign = "center";
    ctx.fillText("SUSU SEGAR", 128, 48);
    ctx.fillStyle = "#1e3a8a"; ctx.font = "900 52px system-ui";
    ctx.fillText("MBG", 128, 142);
    ctx.fillStyle = "#eff6ff"; ctx.font = "800 22px system-ui";
    ctx.fillText("200 ml • PARODI", 128, 224);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createChickenTexture() {
    const c = document.createElement("canvas"); c.width = 256; c.height = 256;
    const b = document.createElement("canvas"); b.width = 256; b.height = 256;
    const cc = c.getContext("2d"), bc = b.getContext("2d");
    cc.fillStyle = "#b45309"; cc.fillRect(0, 0, 256, 256);
    bc.fillStyle = "#808080"; bc.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      const r = 1 + Math.random() * 4;
      cc.fillStyle = Math.random() > 0.45 ? "#d97706" : Math.random() > 0.5 ? "#92400e" : "#f59e0b";
      cc.beginPath(); cc.arc(x, y, r, 0, Math.PI * 2); cc.fill();
      bc.fillStyle = Math.random() > 0.5 ? "#e2e2e2" : "#3a3a3a";
      bc.beginPath(); bc.arc(x, y, r, 0, Math.PI * 2); bc.fill();
    }
    return { map: texWrap(c, 1, 1, true), bumpMap: texWrap(b, 1, 1, false) };
  }

  function createStripedAwning(colA = "#dc2626", colB = "#f8fafc", stripes = 8) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 128;
    const ctx = c.getContext("2d");
    const w = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.fillRect(i * w, 0, w, 128);
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  global.MBG3D = {
    setupRenderer,
    buildEnvMap,
    createSkyDome,
    beveledBox,
    createWheel,
    createShadowBlob,
    createSteamSpriteTex,
    createPBRAsphalt,
    createStainlessSteel,
    createSubwayTile,
    createTerracottaRoof,
    createCobblestone,
    createGrassTexture,
    createWoodTexture,
    createRiceTexture,
    createBuildingFacade,
    createSignTexture,
    createConeTexture,
    createMilkCartonTex,
    createChickenTexture,
    createStripedAwning
  };
})(window);
