(() => {
  const THREE_CDN_URL =
    "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
  const DEFAULT_COORDS = { lat: 20.5937, lon: 78.9629, label: "Local Weather" };
  const WEATHER_CACHE_KEY = "calcium_weather_cache_v1";
  const WEATHER_CACHE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
  const WEATHER_FRESH_MS = 10 * 60 * 1000;

  function isValidCoordinates(lat, lon) {
    return (
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      lat >= -90 &&
      lat <= 90 &&
      lon >= -180 &&
      lon <= 180
    );
  }

  const CLIMATE_MODES = {
    live: "Live Weather",
    rain: "Rain",
    thunderstorm: "Thunderstorm",
    sunny: "Sunny",
    night: "Clear Night",
    windy: "Windy",
    snow: "Snow",
    cloudy: "Cloudy",
  };

  const CLIMATE_ICONS = {
    rain: "🌧️",
    thunderstorm: "⛈️",
    sunny: "☀️",
    night: "🌙",
    windy: "💨",
    snow: "❄️",
    cloudy: "☁️",
  };

  function mapWmoToClimate(code, windKmh, isDay = true) {
    if (code >= 95) {
      return "thunderstorm";
    }
    if (
      typeof windKmh === "number" &&
      windKmh >= 28 &&
      (code === 0 || code === 1 || code === 2 || code === 3)
    ) {
      return "windy";
    }
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return "rain";
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return "snow";
    }
    if (code === 0 || code === 1) {
      return isDay ? "sunny" : "night";
    }
    return "cloudy";
  }

  function applySkyBackground(climate, isDay) {
    const isClear = climate === "sunny" || climate === "night";
    const isRain = climate === "rain";
    const isStorm = climate === "thunderstorm";
    const isWindy = climate === "windy";
    const isSnow = climate === "snow";

    if (isDay) {
      if (isStorm) {
        document.body.style.background =
          "radial-gradient(circle at 30% 18%, #334155 0%, #1e293b 48%, #0f172a 85%)";
      } else if (isRain) {
        document.body.style.background =
          "radial-gradient(circle at 25% 20%, #3b4f6e 0%, #1e293b 50%, #0f172a 85%)";
      } else if (isClear) {
        document.body.style.background =
          "radial-gradient(circle at 75% 18%, #0284c7 0%, #1d4ed8 42%, #0f172a 85%)";
      } else if (isWindy) {
        document.body.style.background =
          "radial-gradient(circle at 18% 25%, #0d9488 0%, #1e3a5f 45%, #0f172a 85%)";
      } else if (isSnow) {
        document.body.style.background =
          "radial-gradient(circle at 30% 20%, #38bdf8 0%, #1e3a8a 48%, #0f172a 88%)";
      } else {
        document.body.style.background =
          "radial-gradient(circle at 25% 25%, #2563eb 0%, #1e3a8a 45%, #0f172a 85%)";
      }
    } else {
      if (isStorm) {
        document.body.style.background =
          "radial-gradient(circle at 30% 18%, #1e293b 0%, #0b1120 45%, #03060c 85%)";
      } else if (isRain) {
        document.body.style.background =
          "radial-gradient(circle at 25% 20%, #1e293b 0%, #0d1526 48%, #050811 82%)";
      } else if (isClear) {
        document.body.style.background =
          "radial-gradient(circle at 75% 18%, #1e1b4b 0%, #0f172a 44%, #020617 85%)";
      } else if (isWindy) {
        document.body.style.background =
          "radial-gradient(circle at 15% 30%, #0f766e 0%, #0f172a 48%, #040812 84%)";
      } else if (isSnow) {
        document.body.style.background =
          "radial-gradient(circle at 30% 20%, #1e3a8a 0%, #0b132b 55%, #040711 88%)";
      } else {
        document.body.style.background =
          "radial-gradient(circle at 20% 30%, #172554 0%, #0f172a 52%, #050814 88%)";
      }
    }
  }

  function createMoonTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");

    const outer = g.createRadialGradient(64, 64, 24, 64, 64, 62);
    outer.addColorStop(0, "rgba(226, 232, 240, 0.55)");
    outer.addColorStop(0.5, "rgba(148, 163, 184, 0.18)");
    outer.addColorStop(1, "rgba(15, 23, 42, 0)");
    g.fillStyle = outer;
    g.fillRect(0, 0, 128, 128);

    g.save();
    g.beginPath();
    g.arc(64, 64, 30, 0, Math.PI * 2);
    g.clip();

    const disc = g.createRadialGradient(54, 54, 4, 64, 64, 34);
    disc.addColorStop(0, "#ffffff");
    disc.addColorStop(0.65, "#e2e8f0");
    disc.addColorStop(1, "#94a3b8");
    g.fillStyle = disc;
    g.fillRect(30, 30, 68, 68);

    const craters = [
      [52, 54, 7, 0.14],
      [72, 68, 9, 0.16],
      [66, 46, 5, 0.12],
      [48, 74, 5.5, 0.12],
      [77, 52, 4, 0.1],
    ];
    for (const [x, y, r, alpha] of craters) {
      g.fillStyle = `rgba(100, 116, 139, ${alpha})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createGlowTexture(THREE, innerRgba, midRgba) {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, innerRgba);
    grad.addColorStop(0.45, midRgba);
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function createCloudTexture(THREE, variantIndex = 0) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const g = c.getContext("2d");

    const puffLayouts = [
      [
        [128, 70, 56, 0.72, 235],
        [82, 78, 42, 0.62, 210],
        [174, 78, 44, 0.62, 210],
        [108, 52, 42, 0.78, 255],
        [152, 54, 38, 0.76, 250],
        [52, 86, 30, 0.45, 190],
        [204, 86, 30, 0.45, 190],
        [128, 92, 52, 0.35, 165],
      ],
      [
        [120, 68, 54, 0.72, 240],
        [164, 64, 48, 0.74, 248],
        [76, 78, 38, 0.58, 205],
        [200, 82, 34, 0.5, 195],
        [136, 46, 36, 0.8, 255],
        [96, 56, 34, 0.7, 238],
        [134, 92, 56, 0.34, 160],
      ],
      [
        [136, 70, 54, 0.72, 238],
        [90, 66, 46, 0.74, 245],
        [182, 80, 38, 0.55, 200],
        [56, 84, 32, 0.46, 188],
        [114, 48, 38, 0.8, 255],
        [156, 56, 34, 0.7, 235],
        [128, 92, 54, 0.34, 162],
      ],
    ];

    const puffs = puffLayouts[variantIndex % puffLayouts.length];
    for (const [cx, cy, r, alpha, shade] of puffs) {
      const grad = g.createRadialGradient(cx, cy - r * 0.15, r * 0.1, cx, cy, r);
      const lo = Math.max(120, shade - 45);
      grad.addColorStop(0, `rgba(${shade}, ${shade + 2}, ${Math.min(255, shade + 8)}, ${alpha})`);
      grad.addColorStop(0.55, `rgba(${lo}, ${lo + 8}, ${Math.min(255, lo + 20)}, ${alpha * 0.55})`);
      grad.addColorStop(1, "rgba(15, 23, 42, 0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createRainStreakTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 12;
    c.height = 96;
    const g = c.getContext("2d");

    const vGrad = g.createLinearGradient(0, 0, 0, 96);
    vGrad.addColorStop(0.0, "rgba(186, 230, 253, 0)");
    vGrad.addColorStop(0.35, "rgba(186, 230, 253, 0.16)");
    vGrad.addColorStop(0.78, "rgba(224, 242, 254, 0.58)");
    vGrad.addColorStop(0.93, "rgba(255, 255, 255, 0.88)");
    vGrad.addColorStop(1.0, "rgba(224, 242, 254, 0)");

    g.fillStyle = vGrad;
    g.fillRect(4, 0, 4, 96);

    const hGrad = g.createLinearGradient(0, 0, 12, 0);
    hGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
    hGrad.addColorStop(0.5, "rgba(255, 255, 255, 1)");
    hGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = hGrad;
    g.fillRect(0, 0, 12, 96);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createRainMistTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(128, 64, 12, 128, 64, 118);
    grad.addColorStop(0, "rgba(148, 163, 184, 0.18)");
    grad.addColorStop(0.55, "rgba(100, 116, 139, 0.08)");
    grad.addColorStop(1, "rgba(15, 23, 42, 0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createSnowflakeTexture(THREE, variant = 0) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");
    const cx = 64;
    const cy = 64;

    const aura = g.createRadialGradient(cx, cy, 4, cx, cy, 56);
    aura.addColorStop(0, "rgba(224, 242, 254, 0.42)");
    aura.addColorStop(0.55, "rgba(186, 230, 253, 0.14)");
    aura.addColorStop(1, "rgba(186, 230, 253, 0)");
    g.fillStyle = aura;
    g.fillRect(0, 0, 128, 128);

    g.save();
    g.translate(cx, cy);
    g.strokeStyle = "rgba(248, 250, 252, 0.96)";
    g.fillStyle = "rgba(248, 250, 252, 0.95)";
    g.lineCap = "round";
    g.lineJoin = "round";

    const armLen = variant === 2 ? 40 : 44;

    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);

      g.lineWidth = variant === 1 ? 2.1 : 2.6;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -armLen);
      g.stroke();

      const branches =
        variant === 0
          ? [
              [15, 11],
              [27, 13],
              [36, 7],
            ]
          : variant === 1
            ? [
                [12, 9],
                [22, 12],
                [31, 9],
                [38, 5],
              ]
            : [
                [16, 8],
                [28, 10],
              ];

      g.lineWidth = 1.7;
      for (const [dist, len] of branches) {
        g.beginPath();
        g.moveTo(0, -dist);
        g.lineTo(-len * 0.72, -(dist + len * 0.68));
        g.moveTo(0, -dist);
        g.lineTo(len * 0.72, -(dist + len * 0.68));
        g.stroke();
      }

      if (variant === 2) {
        g.beginPath();
        g.moveTo(0, -armLen - 4);
        g.lineTo(4, -armLen + 2);
        g.lineTo(0, -armLen + 6);
        g.lineTo(-4, -armLen + 2);
        g.closePath();
        g.fill();
      }

      g.restore();
    }

    g.lineWidth = 1.8;
    g.beginPath();
    const hexR = variant === 2 ? 14 : 9.5;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const hx = Math.cos(a) * hexR;
      const hy = Math.sin(a) * hexR;
      if (i === 0) g.moveTo(hx, hy);
      else g.lineTo(hx, hy);
    }
    g.closePath();
    g.stroke();

    g.restore();
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createCaWeatherTexture(THREE) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d");

    g.font = "800 44px 'Segoe UI', Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffffff";
    g.fillText("CA", 64, 64);

    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function generateLightningVertices(startX, startY, endY, z) {
    const segments = [];
    const steps = 11;
    let prevX = startX;
    let prevY = startY;
    let prevZ = z;

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const targetY = startY + (endY - startY) * t;
      const jitter = (1 - t * 0.35) * 1.45;
      const nextX = prevX + (Math.random() - 0.5) * jitter * 2;
      const nextZ = prevZ + (Math.random() - 0.5) * 0.5;
      segments.push(prevX, prevY, prevZ, nextX, targetY, nextZ);

      if (i >= 2 && i <= 7 && Math.random() < 0.55) {
        let bx = nextX;
        let by = targetY;
        let bz = nextZ;
        const dir = Math.random() < 0.5 ? -1 : 1;
        const branchSteps = 3 + Math.floor(Math.random() * 3);
        for (let b = 0; b < branchSteps; b++) {
          const bnx = bx + dir * (0.45 + Math.random() * 0.85);
          const bny = by - (0.65 + Math.random() * 0.85);
          const bnz = bz + (Math.random() - 0.5) * 0.3;
          segments.push(bx, by, bz, bnx, bny, bnz);
          bx = bnx;
          by = bny;
          bz = bnz;
        }
      }

      prevX = nextX;
      prevY = targetY;
      prevZ = nextZ;
    }

    return new Float32Array(segments);
  }

  class Weather3DRenderer {
    constructor(THREE, controller) {
      this.THREE = THREE;
      this.controller = controller;
      this.canvas = document.getElementById("caWeather3dCanvas");
      if (!this.canvas) return;

      this.isActive = false;
      this.rafId = null;
      this.hasRenderedFirstFrame = false;
      this.clock = new THREE.Clock();

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(
        52,
        Math.max(window.innerWidth, 1) / Math.max(window.innerHeight, 1),
        0.1,
        120
      );
      this.camera.position.set(0, 0, 26);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(window.innerWidth, window.innerHeight, false);

      this.ambientLight = new THREE.AmbientLight(0x93c5fd, 1.1);
      this.scene.add(this.ambientLight);

      this.sunLight = new THREE.PointLight(0xfbbf24, 2.2, 80);
      this.sunLight.position.set(11, 8, 8);
      this.scene.add(this.sunLight);

      this.moonLight = new THREE.PointLight(0xcbd5e1, 0, 90);
      this.moonLight.position.set(10, 8, 6);
      this.scene.add(this.moonLight);

      this.lightningLight = new THREE.PointLight(0xbae6fd, 0, 140);
      this.lightningLight.position.set(0, 9, -4);
      this.scene.add(this.lightningLight);

      this.weatherGroup = new THREE.Group();
      this.scene.add(this.weatherGroup);

      this.sunGroup = new THREE.Group();
      this.sunGroup.visible = false;
      this.scene.add(this.sunGroup);

      this.nightGroup = new THREE.Group();
      this.nightGroup.visible = false;
      this.scene.add(this.nightGroup);

      this.stormGroup = new THREE.Group();
      this.stormGroup.visible = false;
      this.scene.add(this.stormGroup);

      this.cloudGroup = new THREE.Group();
      this.cloudGroup.visible = false;
      this.scene.add(this.cloudGroup);

      // Lazy rig flags so startup only builds what the active weather uses
      this.sunBuilt = false;
      this.nightBuilt = false;
      this.stormBuilt = false;
      this.cloudsBuilt = false;
      this.rainBuilt = false;
      this.snowBuilt = false;
      this.moteBuilt = false;
      this.surfaceFxInitialized = false;

      this.sunRays = [];
      this.cloudClusters = [];
      this.rainParticles = [];
      this.rainMistSprites = [];
      this.splashes = [];
      this.lightningState = {
        nextStrikeIn: 1.2,
        flashTimer: 0,
        flashDuration: 0.48,
        originX: 0,
        hasBolt: false,
      };

      const isNarrow = window.innerWidth < 640;
      this.particleCount = isNarrow ? 110 : 180;
      this.spritePoolSize = isNarrow ? 36 : 56;
      this.rainCount = isNarrow ? 260 : 500;

      this.particles = [];
      for (let i = 0; i < this.spritePoolSize; i++) {
        this.particles.push({
          x: (Math.random() - 0.5) * 44,
          y: (Math.random() - 0.5) * 28,
          z: (Math.random() - 0.5) * 24,
          speed: 0.65 + Math.random() * 1.15,
          phase: Math.random() * Math.PI * 2,
          scale: 0.55 + Math.random() * 0.95,
          rot: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 1.2,
        });
      }

      this.meshes = {
        rain: null,
        splashes: null,
        snowSprites: [],
        moteSprites: [],
        caSprites: [],
      };
      this.dummy = new THREE.Object3D();

      this.buildCaSprites();

      this.fxCanvas = document.getElementById("caWeatherFxCanvas");
      this.fxCtx = this.fxCanvas ? this.fxCanvas.getContext("2d") : null;
      this.fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      this.viewportW = Math.max(window.innerWidth, 1);
      this.viewportH = Math.max(window.innerHeight, 1);
      this.surfaceTargets = [];
      this.lastTargetScan = 0;
      this.lastDocHeight = 0;
      this.logoEl = document.getElementById("heroLogoContainer");
      this.logoViewer = document.getElementById("heroModelViewer");
      this.lastLogoTransform = "";
      this.lastLogoExposure = "";
      this.lastLogoRot = "";
      this.lastLogoFilter = "";
      this.lastFlashGlow = -1;

      this.pointerTarget = { x: 0, y: 0 };
      this.pointerPos = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, lastTime: 0 };
      this.heldSnowball = null;
      this.snowballs = [];
      this.snowSplats = [];
      this.snowScoops = [];
      this.dragSnowStart = null;
      this.bindRendererEvents();
    }

    buildCaSprites() {
      const THREE = this.THREE;
      const caTexture = createCaWeatherTexture(THREE);
      const caCount = window.innerWidth < 640 ? 12 : 18;
      this.caParticles = [];
      for (let i = 0; i < caCount; i++) {
        const caMat = new THREE.SpriteMaterial({
          map: caTexture,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });
        const caSprite = new THREE.Sprite(caMat);
        this.weatherGroup.add(caSprite);
        this.meshes.caSprites.push(caSprite);
        this.caParticles.push({
          x: (Math.random() - 0.5) * 40,
          y: (Math.random() - 0.5) * 24,
          z: -4 + Math.random() * 14,
          speed: 0.7 + Math.random() * 0.7,
          phase: Math.random() * Math.PI * 2,
          scale: 1.0 + Math.random() * 0.55,
        });
      }
    }

    ensureSunRig() {
      if (this.sunBuilt) return;
      this.sunBuilt = true;
      const THREE = this.THREE;

      const sunTex = createGlowTexture(
        THREE,
        "rgba(254, 240, 138, 1)",
        "rgba(251, 146, 60, 0.55)"
      );
      const sunMat = new THREE.SpriteMaterial({
        map: sunTex,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.sunSprite = new THREE.Sprite(sunMat);
      this.sunSprite.position.set(10.5, 7.2, -6);
      this.sunSprite.scale.set(9.5, 9.5, 1);
      this.sunGroup.add(this.sunSprite);

      const rayGeo = new THREE.PlaneGeometry(0.18, 6.5);
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      for (let i = 0; i < 8; i++) {
        const ray = new THREE.Mesh(rayGeo, rayMat);
        const angle = (i / 8) * Math.PI * 2;
        ray.position.set(
          10.5 + Math.cos(angle) * 4.2,
          7.2 + Math.sin(angle) * 4.2,
          -6.2
        );
        ray.rotation.z = angle - Math.PI / 2;
        this.sunGroup.add(ray);
        this.sunRays.push({ mesh: ray, baseAngle: angle });
      }
    }

    ensureNightRig() {
      if (this.nightBuilt) return;
      this.nightBuilt = true;
      const THREE = this.THREE;

      const starCount = window.innerWidth < 640 ? 95 : 160;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      const palette = [
        [0.95, 0.98, 1.0],
        [0.75, 0.88, 1.0],
        [1.0, 0.95, 0.82],
      ];

      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 68;
        positions[i * 3 + 1] = -8 + Math.random() * 26;
        positions[i * 3 + 2] = -20 + Math.random() * 7;
        const c = palette[i % palette.length];
        colors[i * 3] = c[0];
        colors[i * 3 + 1] = c[1];
        colors[i * 3 + 2] = c[2];
      }

      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

      const starTex = createGlowTexture(
        THREE,
        "rgba(255, 255, 255, 1)",
        "rgba(186, 230, 253, 0.45)"
      );
      this.starMat = new THREE.PointsMaterial({
        size: 0.48,
        map: starTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.starField = new THREE.Points(starGeo, this.starMat);
      this.nightGroup.add(this.starField);

      const moonHaloTex = createGlowTexture(
        THREE,
        "rgba(226, 232, 240, 0.72)",
        "rgba(125, 211, 252, 0.22)"
      );
      this.moonHalo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: moonHaloTex,
          transparent: true,
          opacity: 0.75,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      this.moonHalo.position.set(10.2, 7.2, -8.5);
      this.moonHalo.scale.set(9.2, 9.2, 1);

      this.moonSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: createMoonTexture(THREE),
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
        })
      );
      this.moonSprite.position.set(10.2, 7.2, -8.2);
      this.moonSprite.scale.set(4.8, 4.8, 1);

      this.nightGroup.add(this.moonHalo, this.moonSprite);
    }

    ensureStormRig() {
      if (this.stormBuilt) return;
      this.stormBuilt = true;
      const THREE = this.THREE;

      const skyFlashGeo = new THREE.PlaneGeometry(140, 80);
      this.skyFlashMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.skyFlashMesh = new THREE.Mesh(skyFlashGeo, this.skyFlashMat);
      this.skyFlashMesh.position.set(0, 2, -24);
      this.stormGroup.add(this.skyFlashMesh);

      const boltGeo = new THREE.BufferGeometry();
      boltGeo.setAttribute(
        "position",
        new THREE.BufferAttribute(generateLightningVertices(0, 9.5, -5.5, -5), 3)
      );

      this.lightningCoreMat = new THREE.LineBasicMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.lightningHaloMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      this.lightningCore = new THREE.LineSegments(boltGeo, this.lightningCoreMat);
      this.lightningHalo = new THREE.LineSegments(boltGeo, this.lightningHaloMat);
      this.lightningHalo.scale.set(1.03, 1, 1);
      this.stormGroup.add(this.lightningHalo, this.lightningCore);
    }

    ensureCloudBank() {
      if (this.cloudsBuilt) return;
      this.cloudsBuilt = true;
      const THREE = this.THREE;

      const cloudTextures = [
        createCloudTexture(THREE, 0),
        createCloudTexture(THREE, 1),
        createCloudTexture(THREE, 2),
      ];

      const clusterCount = window.innerWidth < 640 ? 8 : 12;
      for (let i = 0; i < clusterCount; i++) {
        const cluster = new THREE.Group();
        const baseX = (i / clusterCount - 0.5) * 52 + (Math.random() - 0.5) * 4;
        const baseY = 5.4 + Math.random() * 5.6;
        const baseZ = -13 + Math.random() * 7;
        const clusterScale = 0.85 + Math.random() * 0.75;
        const puffs = [];

        for (let p = 0; p < 3; p++) {
          const mat = new THREE.SpriteMaterial({
            map: cloudTextures[(i + p) % cloudTextures.length],
            color: 0xcbd5e1,
            transparent: true,
            opacity: 0.6,
            depthWrite: false,
          });
          const sprite = new THREE.Sprite(mat);
          const offsetX = (p - 1) * (2.6 + Math.random() * 1.4);
          const offsetY = (p === 1 ? 0.55 : -0.25) + (Math.random() - 0.5) * 0.5;
          const offsetZ = (p - 1) * 0.6;
          const w = (9.5 + Math.random() * 4.5) * clusterScale;
          const h = w * (0.48 + Math.random() * 0.1);
          sprite.position.set(offsetX, offsetY, offsetZ);
          sprite.scale.set(w, h, 1);
          cluster.add(sprite);
          puffs.push({ sprite, mat, isUnderbelly: p !== 1 });
        }

        cluster.position.set(baseX, baseY, baseZ);
        this.cloudGroup.add(cluster);
        this.cloudClusters.push({
          group: cluster,
          puffs,
          baseX,
          baseY,
          baseZ,
          speed: 0.35 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    ensureRainPool() {
      if (this.rainBuilt) return;
      this.rainBuilt = true;
      const THREE = this.THREE;

      const rainStreakTex = createRainStreakTexture(THREE);
      const rainGeo = new THREE.PlaneGeometry(0.11, 2.75);
      this.rainMat = new THREE.MeshBasicMaterial({
        map: rainStreakTex,
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      for (let i = 0; i < this.rainCount; i++) {
        const depth = Math.random();
        this.rainParticles.push({
          x: (Math.random() - 0.5) * 48,
          y: (Math.random() - 0.5) * 30,
          z: -16 + depth * 28,
          speed: 0.72 + depth * 0.65 + Math.random() * 0.28,
          lenScale: 0.7 + depth * 0.95,
          widthScale: 0.55 + depth * 0.75,
          phase: Math.random() * Math.PI * 2,
        });
      }

      const mistTex = createRainMistTexture(THREE);
      for (let i = 0; i < 6; i++) {
        const mistMat = new THREE.SpriteMaterial({
          map: mistTex,
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        });
        const mist = new THREE.Sprite(mistMat);
        mist.position.set((i - 2.5) * 11, -2 + (i % 3) * 3.5, -10 + (i % 2) * 5);
        mist.scale.set(22, 11, 1);
        mist.visible = false;
        this.weatherGroup.add(mist);
        this.rainMistSprites.push({
          sprite: mist,
          speed: 1.6 + (i % 3) * 0.7,
          baseY: mist.position.y,
          phase: i * 1.1,
        });
      }

      const splashGeo = new THREE.RingGeometry(0.12, 0.2, 18);
      const splashMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const splashCount = window.innerWidth < 640 ? 20 : 34;

      this.meshes.rain = new THREE.InstancedMesh(rainGeo, this.rainMat, this.rainCount);
      this.meshes.splashes = new THREE.InstancedMesh(splashGeo, splashMat, splashCount);
      this.meshes.rain.visible = false;
      this.meshes.splashes.visible = false;
      this.weatherGroup.add(this.meshes.rain, this.meshes.splashes);

      for (let i = 0; i < splashCount; i++) {
        this.splashes.push({
          x: 0,
          y: -11.5,
          z: 0,
          life: 0,
          maxLife: 0.36,
          active: false,
        });
      }
    }

    ensureSnowPool() {
      if (this.snowBuilt) return;
      this.snowBuilt = true;
      const THREE = this.THREE;

      const snowTextures = [
        createSnowflakeTexture(THREE, 0),
        createSnowflakeTexture(THREE, 1),
        createSnowflakeTexture(THREE, 2),
      ];

      for (let i = 0; i < this.spritePoolSize; i++) {
        const snowMat = new THREE.SpriteMaterial({
          map: snowTextures[i % snowTextures.length],
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        });
        const snow = new THREE.Sprite(snowMat);
        snow.visible = false;
        this.weatherGroup.add(snow);
        this.meshes.snowSprites.push(snow);
      }
    }

    ensureMotePool() {
      if (this.moteBuilt) return;
      this.moteBuilt = true;
      const THREE = this.THREE;

      const moteTex = createGlowTexture(
        THREE,
        "rgba(254, 249, 195, 0.95)",
        "rgba(250, 204, 21, 0.35)"
      );
      // Share one material across all mote sprites instead of cloning per sprite
      this.moteMat = new THREE.SpriteMaterial({
        map: moteTex,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      for (let i = 0; i < this.spritePoolSize; i++) {
        const mote = new THREE.Sprite(this.moteMat);
        mote.visible = false;
        this.weatherGroup.add(mote);
        this.meshes.moteSprites.push(mote);
      }
    }

    ensureSurfaceFx() {
      if (this.surfaceFxInitialized) return;
      this.surfaceFxInitialized = true;
      const isNarrow = window.innerWidth < 640;

      this.fgRain = Array.from({ length: isNarrow ? 38 : 72 }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          len: 18 + depth * 34 + Math.random() * 14,
          speed: 620 + depth * 520 + Math.random() * 180,
          width: 0.65 + depth * 0.85,
          alpha: 0.14 + depth * 0.34,
        };
      });

      this.divDrops = Array.from({ length: isNarrow ? 30 : 54 }, (_, idx) => ({
        targetIdx: idx,
        nx: 0.04 + Math.random() * 0.92,
        ny: idx % 3 === 0 ? 0 : 0.06 + Math.random() * 0.85,
        r: 1.7 + Math.random() * 2.4,
        state: idx % 3 === 0 ? "rim" : "cling",
        vy: 0,
        wobble: Math.random() * Math.PI * 2,
        trail: 0,
        alpha: 0.72 + Math.random() * 0.24,
      }));

      this.divSplashes = [];

      this.windRibbons = Array.from({ length: isNarrow ? 14 : 24 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        len: 75 + Math.random() * 110,
        speed: 260 + Math.random() * 240,
        amp: 6 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.14 + Math.random() * 0.18,
      }));

      this.windDivEddies = Array.from({ length: isNarrow ? 14 : 24 }, (_, idx) => ({
        targetIdx: idx,
        nx: Math.random(),
        ny: Math.random(),
        vx: 0.18 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        size: 10 + Math.random() * 16,
        alpha: 0.22 + Math.random() * 0.25,
      }));

      this.fgSnow = Array.from({ length: isNarrow ? 34 : 64 }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          r: 1.4 + depth * 2.6,
          speed: 38 + depth * 54 + Math.random() * 18,
          swayAmp: 12 + Math.random() * 18,
          swayFreq: 0.9 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.42 + depth * 0.48,
        };
      });

      this.snowSettleDots = Array.from({ length: isNarrow ? 28 : 52 }, (_, idx) => ({
        targetIdx: idx,
        nx: 0.04 + Math.random() * 0.92,
        r: 1.4 + Math.random() * 2.2,
        alpha: 0.55 + Math.random() * 0.38,
        phase: Math.random() * Math.PI * 2,
      }));

      this.resizeSurfaceFx();
    }

    resizeSurfaceFx() {
      if (!this.fxCanvas || !this.surfaceFxInitialized) return;
      this.fxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = this.viewportW || Math.max(window.innerWidth, 1);
      const h = this.viewportH || Math.max(window.innerHeight, 1);
      this.fxCanvas.width = Math.round(w * this.fxDpr);
      this.fxCanvas.height = Math.round(h * this.fxDpr);
      if (this.fxCtx) {
        this.fxCtx.setTransform(this.fxDpr, 0, 0, this.fxDpr, 0, 0);
      }
    }

    updateSurfaceTargets(force = false) {
      const now = performance.now();
      const docHeight = document.documentElement ? document.documentElement.scrollHeight : 0;
      if (!force && docHeight === this.lastDocHeight && now - this.lastTargetScan < 1500) {
        return;
      }
      this.lastTargetScan = now;
      this.lastDocHeight = docHeight;

      const els = document.querySelectorAll(
        "#weatherWidget, #heroLogoContainer, .hm-card, .hm .hbtn, #study-squad-panel, .hm-update, .hm-quote, #noticeSection, .button a, .motivation-box, .update-banner, .notice"
      );
      const scrollY = window.scrollY || 0;
      const list = [];

      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 24 || r.height < 20) {
          return;
        }
        if (el.id === "heroLogoContainer") {
          list.push({
            left: r.left + r.width * 0.18,
            right: r.right - r.width * 0.18,
            docTop: r.top + scrollY + r.height * 0.16,
            width: r.width * 0.64,
            height: r.height * 0.7,
            isLogo: true,
          });
        } else {
          list.push({
            left: r.left,
            right: r.right,
            docTop: r.top + scrollY,
            width: r.width,
            height: r.height,
            isLogo: false,
          });
        }
      });

      this.surfaceTargets = list;
    }

    spawnDivSplash(x, y) {
      if (this.divSplashes.length > 68) return;
      this.divSplashes.push({
        isRing: true,
        x,
        y,
        r: 2.2,
        life: 0.18,
        maxLife: 0.18,
      });
      const count = 2 + (Math.random() < 0.55 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const dir = i === 0 ? -1 : i === 1 ? 1 : Math.random() - 0.5;
        this.divSplashes.push({
          isRing: false,
          x,
          y,
          vx: dir * (28 + Math.random() * 58),
          vy: -(38 + Math.random() * 68),
          r: 0.75 + Math.random() * 0.9,
          life: 0.22 + Math.random() * 0.15,
          maxLife: 0.36,
        });
      }
    }

    updateLogoImpact(elapsed, climate, flashBoost) {
      if (!this.logoEl) return;
      const isDay = this.controller.isDayActive();
      const isStorm = climate === "thunderstorm";
      const isRain = climate === "rain";
      const hasRain = isRain || isStorm;
      const isWindy = climate === "windy";
      const isSnow = climate === "snow";
      const isClear = climate === "sunny" || climate === "night";

      let tx = 0;
      let ty = 0;
      let rotZ = 0;
      let exposure = isDay ? 1.4 : 1.08;
      let rotSpeed = "20deg";
      let glow = "drop-shadow(0 12px 24px rgba(15, 23, 42, 0.45))";

      if (isWindy) {
        const gust = 0.5 + 0.5 * Math.sin(elapsed * 1.55) * Math.cos(elapsed * 0.68);
        const wave = Math.sin(elapsed * 4.2) * (1.2 + gust * 2.2);
        tx = 4 + gust * 13 + wave * 0.4;
        ty = -Math.sin(elapsed * 2.3) * (2.5 + gust * 3.5);
        rotZ = 1.6 + gust * 5.2 + wave * 0.35;
        exposure = isDay ? 1.45 : 1.12;
        rotSpeed = `${Math.round(36 + gust * 48)}deg`;
        glow = `drop-shadow(${Math.round(-6 - gust * 8)}px 10px 24px rgba(45, 212, 191, ${(0.22 + gust * 0.22).toFixed(2)}))`;
      } else if (hasRain) {
        const impact = flashBoost > 0.35 ? Math.sin(elapsed * 42) * flashBoost * 2.5 : 0;
        const patter = Math.sin(elapsed * 9.5) * (isStorm ? 1.1 : 0.55);
        tx = impact + patter * 0.4;
        ty = Math.abs(patter) * 1.2;
        rotZ = impact * 0.6;
        exposure = (isDay ? 1.12 : 0.88) + flashBoost * (isStorm ? 1.65 : 1.35);
        rotSpeed = isStorm ? "34deg" : "26deg";
        const glowAlpha = Math.min(0.85, 0.2 + flashBoost * 0.65);
        glow = `drop-shadow(0 10px ${Math.round(22 + flashBoost * 28)}px rgba(56, 189, 248, ${glowAlpha.toFixed(2)}))`;
      } else if (isSnow) {
        tx = Math.sin(elapsed * 0.8) * 3.5;
        rotZ = Math.sin(elapsed * 0.6) * 1.4;
        exposure = isDay ? 1.42 : 1.18;
        rotSpeed = "14deg";
        glow = "drop-shadow(0 10px 26px rgba(186, 230, 253, 0.34))";
      } else if (isClear) {
        exposure = isDay ? 1.68 : 1.08;
        rotSpeed = isDay ? "22deg" : "15deg";
        glow = isDay
          ? "drop-shadow(0 10px 28px rgba(251, 191, 36, 0.35))"
          : "drop-shadow(0 10px 26px rgba(186, 230, 253, 0.28))";
      }

      const nextTransform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rotZ.toFixed(1)}deg)`;
      if (nextTransform !== this.lastLogoTransform) {
        this.lastLogoTransform = nextTransform;
        this.logoEl.style.transform = nextTransform;
      }

      if (this.logoViewer) {
        const expStr = exposure.toFixed(2);
        if (expStr !== this.lastLogoExposure) {
          this.lastLogoExposure = expStr;
          this.logoViewer.setAttribute("exposure", expStr);
        }
        if (rotSpeed !== this.lastLogoRot) {
          this.lastLogoRot = rotSpeed;
          this.logoViewer.setAttribute("rotation-per-second", rotSpeed);
        }
        if (
          glow !== this.lastLogoFilter &&
          (!hasRain || Math.abs(flashBoost - this.lastFlashGlow) > 0.08 || this.lastLogoFilter === "")
        ) {
          this.lastFlashGlow = flashBoost;
          this.lastLogoFilter = glow;
          this.logoViewer.style.filter = glow;
        }
      }
    }

    renderSurfaceFx(dt, elapsed, climate, flashBoost) {
      const ctx = this.fxCtx;
      if (!ctx || !this.surfaceFxInitialized) return;

      const w = this.viewportW;
      const h = this.viewportH;
      ctx.clearRect(0, 0, w, h);

      const isStorm = climate === "thunderstorm";
      const isRain = climate === "rain";
      const hasRain = isRain || isStorm;
      const isWindy = climate === "windy";
      const isSnow = climate === "snow";
      if (!hasRain && !isWindy && !isSnow) return;

      this.updateSurfaceTargets();
      const rawTargets = this.surfaceTargets;
      if (!rawTargets.length) return;

      const scrollY = window.scrollY || 0;
      const targets = [];
      for (let i = 0; i < rawTargets.length; i++) {
        const b = rawTargets[i];
        const top = b.docTop - scrollY;
        const bottom = top + b.height;
        if (bottom < 0 || top > h || b.right < 0 || b.left > w) continue;
        targets.push({
          left: b.left,
          right: b.right,
          top,
          bottom,
          width: b.width,
          height: b.height,
        });
      }
      if (!targets.length) return;

      if (hasRain) {
        const tilt = isStorm ? 0.24 : 0.16;
        ctx.lineCap = "round";
        for (let i = 0; i < this.fgRain.length; i++) {
          const r = this.fgRain[i];
          const prevY = r.y;
          r.x += r.speed * tilt * dt;
          r.y += r.speed * dt;

          let hitTop = false;
          for (let t = 0; t < targets.length; t++) {
            const box = targets[t];
            if (r.x >= box.left && r.x <= box.right && prevY <= box.top && r.y >= box.top) {
              if (Math.random() < 0.65) {
                this.spawnDivSplash(r.x, box.top);
              }
              hitTop = true;
              break;
            }
          }

          if (hitTop || r.y > h + 30) {
            r.y = -20 - Math.random() * 100;
            r.x = Math.random() * (w + 140) - 70;
          } else if (r.x > w + 50) {
            r.x = -25;
          }

          const tailX = r.x - r.len * tilt;
          const tailY = r.y - r.len;
          const streakAlpha = Math.min(0.85, r.alpha + flashBoost * 0.28);

          ctx.strokeStyle = `rgba(186, 230, 253, ${(streakAlpha * 0.55).toFixed(2)})`;
          ctx.lineWidth = r.width;
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(r.x, r.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(240, 249, 255, ${streakAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(r.x - r.len * 0.25 * tilt, r.y - r.len * 0.25);
          ctx.lineTo(r.x, r.y);
          ctx.stroke();
        }

        for (let i = this.divSplashes.length - 1; i >= 0; i--) {
          const sp = this.divSplashes[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            this.divSplashes.splice(i, 1);
            continue;
          }
          const tNorm = Math.max(0, sp.life / sp.maxLife);
          if (sp.isRing) {
            const rw = (1 - tNorm) * 7 + 2;
            ctx.strokeStyle = `rgba(224, 242, 254, ${(tNorm * 0.45).toFixed(2)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(sp.x, sp.y, rw, 1.4, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            sp.vy += 340 * dt;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            ctx.fillStyle = `rgba(224, 242, 254, ${(tNorm * 0.72).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        for (let i = 0; i < this.divDrops.length; i++) {
          const d = this.divDrops[i];
          const box = targets[d.targetIdx % targets.length];
          if (!box) continue;

          if (d.state === "rim") {
            d.r += dt * (isStorm ? 0.55 : 0.32);
            if (d.r > 3.4) {
              d.state = "slide";
              d.vy = 20 + Math.random() * 26;
              d.trail = 0;
            }
          } else if (d.state === "cling") {
            d.r += dt * 0.14;
            if (d.r > 3.7 && Math.random() < 0.04) {
              d.state = "slide";
              d.vy = 18 + Math.random() * 24;
              d.trail = 0;
            }
          } else {
            d.wobble += dt * 6.5;
            d.vy = Math.min(125, d.vy + 48 * dt);
            const stepY = d.vy * dt;
            d.ny += stepY / Math.max(box.height, 24);
            d.nx += (Math.sin(d.wobble) * 11 * dt) / Math.max(box.width, 24);
            d.nx = Math.max(0.03, Math.min(0.97, d.nx));
            d.trail = Math.min(28, d.trail + stepY * 0.72);

            if (d.ny >= 1.0) {
              this.spawnDivSplash(box.left + d.nx * box.width, box.bottom);
              d.state = Math.random() < 0.55 ? "rim" : "cling";
              d.nx = 0.04 + Math.random() * 0.92;
              d.ny = d.state === "rim" ? 0 : 0.06 + Math.random() * 0.72;
              d.r = 1.4 + Math.random() * 1.5;
              d.vy = 0;
              d.trail = 0;
            }
          }

          const px = box.left + d.nx * box.width;
          const py = box.top + d.ny * box.height;
          const rx = d.r * (d.state === "slide" ? 0.86 : 1.04);
          const ry = d.r * (d.state === "slide" ? 1.24 : 0.94);

          if (d.state === "slide" && d.trail > 2) {
            ctx.strokeStyle = "rgba(186, 230, 253, 0.22)";
            ctx.lineWidth = Math.max(0.9, rx * 0.52);
            ctx.beginPath();
            ctx.moveTo(px, py - d.trail);
            ctx.lineTo(px, py);
            ctx.stroke();
          }

          const shimmer = Math.min(1, d.alpha + flashBoost * 0.32);

          ctx.fillStyle = "rgba(2, 6, 23, 0.36)";
          ctx.beginPath();
          ctx.ellipse(px + 0.6, py + 1.0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(148, 163, 184, ${(shimmer * 0.24).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(224, 242, 254, ${(shimmer * 0.72).toFixed(2)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0.25, Math.PI - 0.25);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 255, 255, ${(shimmer * 0.9).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px - rx * 0.34, py - ry * 0.34, Math.max(0.45, rx * 0.22), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isWindy) {
        const gust = 0.55 + 0.45 * Math.sin(elapsed * 1.55) * Math.cos(elapsed * 0.68);

        ctx.lineCap = "round";
        for (let i = 0; i < this.windRibbons.length; i++) {
          const rb = this.windRibbons[i];
          rb.phase += dt * 3.2;
          rb.x += rb.speed * (0.75 + gust * 0.7) * dt;
          if (rb.x - rb.len > w + 30) {
            rb.x = -20 - Math.random() * 100;
            rb.y = Math.random() * h;
          }

          let deflectY = 0;
          for (let t = 0; t < targets.length; t++) {
            const box = targets[t];
            if (rb.x > box.left - 24 && rb.x - rb.len < box.right + 28) {
              const midY = (box.top + box.bottom) * 0.5;
              if (rb.y >= box.top - 14 && rb.y <= box.bottom + 14) {
                deflectY +=
                  rb.y < midY
                    ? -(rb.y - (box.top - 14)) * 0.45
                    : (box.bottom + 14 - rb.y) * 0.45;
              }
            }
          }

          const y0 = rb.y + deflectY + Math.sin(rb.phase) * rb.amp;
          const y1 = rb.y + deflectY + Math.sin(rb.phase - 0.9) * rb.amp;

          ctx.strokeStyle = `rgba(153, 246, 228, ${((rb.alpha + gust * 0.14) * 0.7).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(rb.x - rb.len, y1);
          ctx.quadraticCurveTo(rb.x - rb.len * 0.45, (y0 + y1) * 0.5 - 6, rb.x, y0);
          ctx.stroke();
        }

        for (let i = 0; i < this.windDivEddies.length; i++) {
          const ed = this.windDivEddies[i];
          const box = targets[ed.targetIdx % targets.length];
          if (!box) continue;

          ed.phase += dt * (2.6 + gust * 2.2);
          ed.nx += ed.vx * (0.7 + gust * 0.8) * dt;
          if (ed.nx > 1.05) {
            ed.nx = -0.05;
            ed.ny = 0.08 + Math.random() * 0.84;
          }

          const px = box.left + ed.nx * box.width;
          const py = box.top + ed.ny * box.height + Math.sin(ed.phase) * 5;
          ctx.strokeStyle = `rgba(153, 246, 228, ${(ed.alpha + gust * 0.12).toFixed(2)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(px - ed.size, py + Math.cos(ed.phase) * 3);
          ctx.quadraticCurveTo(px - ed.size * 0.4, py - 4, px, py);
          ctx.stroke();
        }
      } else if (isSnow) {
        const breeze = Math.sin(elapsed * 0.42) * 14 + Math.cos(elapsed * 0.19) * 8;

        // Update snow scoops (disappear on pickup, gradually refill over time)
        for (let i = this.snowScoops.length - 1; i >= 0; i--) {
          const sc = this.snowScoops[i];
          sc.age += dt;
          if (sc.age >= sc.duration) {
            this.snowScoops.splice(i, 1);
          }
        }

        // Multi-octave organic snowdrifts resting on top of UI cards, buttons, and panels
        ctx.save();
        for (let t = 0; t < targets.length; t++) {
          const box = targets[t];
          if (box.isLogo) continue;
          const pad = Math.min(8, box.width * 0.04);
          const x0 = box.left + pad;
          const x1 = box.right - pad;
          const span = x1 - x0;
          if (span < 18) continue;

          const boxKey = `${Math.round(box.left)}_${Math.round(box.docTop)}`;
          const boxScoops = this.snowScoops.filter((sc) => sc.boxKey === boxKey);
          const getScoopFactor = (u) => {
            if (!boxScoops.length) return 1;
            let remain = 1;
            for (let k = 0; k < boxScoops.length; k++) {
              const sc = boxScoops[k];
              const dist = Math.abs(u - sc.u);
              if (dist < sc.uWidth) {
                // Smoothly disappears on pickup (age ~0) and refills back to 1 over sc.duration
                const refill = Math.min(1, sc.age / sc.duration);
                const easedRefill = refill * refill * (3 - 2 * refill);
                const shape = Math.cos((dist / sc.uWidth) * Math.PI * 0.5);
                const carve = (1 - easedRefill) * shape * shape;
                remain = Math.min(remain, Math.max(0, 1 - carve));
              }
            }
            return remain;
          };

          const isBtn = box.height <= 56;
          const baseH = isBtn ? 5 : 9;
          const segments = Math.max(10, Math.min(32, Math.floor(span / 14)));
          const step = span / segments;

          // Contact shadow where snow rests on the UI edge
          ctx.shadowColor = "rgba(71, 105, 150, 0.34)";
          ctx.shadowBlur = 5;
          ctx.shadowOffsetY = 2;

          const snowGrad = ctx.createLinearGradient(0, box.top - baseH - 4, 0, box.top + 4);
          snowGrad.addColorStop(0, "#ffffff");
          snowGrad.addColorStop(0.55, "#f8fbff");
          snowGrad.addColorStop(0.85, "#e2eefd");
          snowGrad.addColorStop(1, "#cbdcf7");
          ctx.fillStyle = snowGrad;

          ctx.beginPath();
          ctx.moveTo(x0, box.top);
          for (let s = 0; s <= segments; s++) {
            const u = s / segments;
            const taper = Math.sin(u * Math.PI); // tapers smoothly to 0 at both corners
            const px = x0 + s * step;
            const mound =
              Math.sin(u * Math.PI * 3.0 + t * 1.9) * 0.45 +
              Math.sin(u * Math.PI * 7.0 + t * 3.3) * 0.25 +
              0.85;
            const factor = getScoopFactor(u);
            const hAt = (baseH * 0.55 + mound * (isBtn ? 2.1 : 3.6)) * Math.pow(taper, 0.55) * factor;
            const py = box.top - hAt;
            if (s === 0) {
              ctx.lineTo(px, box.top);
            } else {
              const prevU = (s - 0.5) / segments;
              const prevTaper = Math.sin(prevU * Math.PI);
              const prevMound =
                Math.sin(prevU * Math.PI * 3.0 + t * 1.9) * 0.45 +
                Math.sin(prevU * Math.PI * 7.0 + t * 3.3) * 0.25 +
                0.85;
              const midFactor = getScoopFactor(prevU);
              const midH =
                (baseH * 0.55 + prevMound * (isBtn ? 2.1 : 3.6)) *
                Math.pow(prevTaper, 0.55) *
                midFactor;
              ctx.quadraticCurveTo(px - step * 0.5, box.top - midH, px, py);
            }
          }
          ctx.lineTo(x1, box.top);
          for (let s = segments; s >= 0; s--) {
            const u = s / segments;
            const px = x0 + s * step;
            const bottomDip = getScoopFactor(u) > 0.15 ? 2.2 * Math.sin(u * Math.PI) : 0;
            ctx.lineTo(px, box.top + bottomDip);
          }
          ctx.closePath();
          ctx.fill();

          // Crisp sunlit top highlight only on un-scooped snow
          if (!boxScoops.length) {
            ctx.shadowColor = "transparent";
            ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        ctx.restore();

        // Depth-layered realistic snowflakes (bokeh, crisp, and subtle crystalline glints)
        for (let i = 0; i < this.fgSnow.length; i++) {
          const f = this.fgSnow[i];
          const prevY = f.y;
          f.phase += f.swayFreq * dt;
          const depthFactor = (f.r - 1.4) / 2.6; // 0 = far, 1 = close
          f.x += (Math.sin(f.phase) * f.swayAmp + breeze * (0.45 + depthFactor * 0.65)) * dt;
          f.y += f.speed * dt;

          // Gentle cursor swirl interaction on snowflakes
          if (this.pointerPos && this.pointerPos.active) {
            const dx = f.x - this.pointerPos.x;
            const dy = f.y - this.pointerPos.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 11025 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = 1 - dist / 105;
              f.x += ((dx / dist) * 125 + this.pointerPos.vx * 0.32) * force * dt;
              f.y += ((dy / dist) * 95 + this.pointerPos.vy * 0.32) * force * dt;
            }
          }

          let hitTop = false;
          for (let t = 0; t < targets.length; t++) {
            const box = targets[t];
            if (f.x >= box.left + 6 && f.x <= box.right - 6 && prevY <= box.top - 3 && f.y >= box.top - 3) {
              if (Math.random() < 0.32 && this.divSplashes.length < 70) {
                this.divSplashes.push({
                  isRing: false,
                  x: f.x,
                  y: box.top - 3,
                  vx: (Math.random() - 0.5) * 24,
                  vy: -(10 + Math.random() * 18),
                  r: 0.9 + Math.random() * 0.9,
                  life: 0.24,
                  maxLife: 0.24,
                });
              }
              hitTop = true;
              break;
            }
          }

          if (hitTop || f.y > h + 20) {
            f.y = -12 - Math.random() * 60;
            f.x = Math.random() * w;
          } else if (f.x < -15) {
            f.x = w + 10;
          } else if (f.x > w + 15) {
            f.x = -10;
          }

          if (depthFactor > 0.68 && i % 3 === 0) {
            // Soft out-of-focus foreground bokeh flake
            const bokeh = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.2);
            bokeh.addColorStop(0, `rgba(255, 255, 255, ${(f.alpha * 0.85).toFixed(2)})`);
            bokeh.addColorStop(0.55, `rgba(226, 238, 253, ${(f.alpha * 0.42).toFixed(2)})`);
            bokeh.addColorStop(1, "rgba(226, 238, 253, 0)");
            ctx.fillStyle = bokeh;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r * 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Subtle cool shadow rim + crisp white flake
            ctx.fillStyle = `rgba(120, 152, 198, ${(f.alpha * 0.28).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(f.x, f.y + 0.7, f.r * 1.25, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, f.alpha + 0.25).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r * 0.92, 0, Math.PI * 2);
            ctx.fill();

            // Subtle 6-point crystal glint on larger mid-ground flakes
            if (f.r > 2.6 && i % 4 === 0) {
              ctx.strokeStyle = `rgba(255, 255, 255, ${(f.alpha * 0.75).toFixed(2)})`;
              ctx.lineWidth = 0.8;
              const arm = f.r * 1.45;
              const ang = f.phase * 0.5;
              ctx.beginPath();
              for (let a = 0; a < 3; a++) {
                const th = ang + (a * Math.PI) / 3;
                ctx.moveTo(f.x - Math.cos(th) * arm, f.y - Math.sin(th) * arm);
                ctx.lineTo(f.x + Math.cos(th) * arm, f.y + Math.sin(th) * arm);
              }
              ctx.stroke();
            }
          }
        }

        // Snowball splats resting on UI cards/buttons
        for (let i = this.snowSplats.length - 1; i >= 0; i--) {
          const sp = this.snowSplats[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            this.snowSplats.splice(i, 1);
            continue;
          }
          const alpha = Math.min(1, sp.life / 1.4) * 0.94;
          const sy = sp.docY - scrollY;
          if (sy < -30 || sy > h + 30) continue;
          ctx.save();
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
          ctx.shadowColor = "rgba(80, 112, 158, 0.36)";
          ctx.shadowBlur = 4;
          ctx.shadowOffsetY = 1;
          ctx.beginPath();
          ctx.ellipse(sp.x, sy, sp.r, sp.r * 0.58, sp.rot, 0, Math.PI * 2);
          ctx.fill();
          for (let k = 0; k < sp.blobs.length; k++) {
            const b = sp.blobs[k];
            ctx.beginPath();
            ctx.arc(sp.x + b.dx, sy + b.dy, b.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        // Flying snowballs with gravity, powder trail & UI collision
        for (let i = this.snowballs.length - 1; i >= 0; i--) {
          const sb = this.snowballs[i];
          sb.vy += 680 * dt;
          sb.x += sb.vx * dt;
          sb.y += sb.vy * dt;
          sb.rot = (sb.rot || 0) + (sb.vx >= 0 ? 1 : -1) * 5.5 * dt;

          // Powdery snow trail behind flying snowball
          if (Math.random() < 0.75 && this.divSplashes.length < 110) {
            this.divSplashes.push({
              isRing: false,
              x: sb.x + (Math.random() - 0.5) * sb.r,
              y: sb.y + (Math.random() - 0.5) * sb.r,
              vx: -sb.vx * 0.08 + (Math.random() - 0.5) * 20,
              vy: -sb.vy * 0.05 + (Math.random() - 0.5) * 20,
              r: 1.0 + Math.random() * 1.4,
              life: 0.22,
              maxLife: 0.22,
            });
          }

          let hitBox = null;
          for (let t = 0; t < targets.length; t++) {
            const box = targets[t];
            if (box.isLogo) continue;
            if (sb.x >= box.left - 4 && sb.x <= box.right + 4 && sb.y >= box.top - 4 && sb.y <= box.bottom + 4) {
              hitBox = box;
              break;
            }
          }

          if (hitBox || sb.y >= h - 4 || sb.x < -30 || sb.x > w + 30) {
            const hitY = hitBox ? Math.max(hitBox.top, Math.min(sb.y, hitBox.bottom)) : Math.min(sb.y, h - 4);
            // Realistic burst: powdery mist + tumbling snow chunks
            if (this.divSplashes.length < 110) {
              this.divSplashes.push({
                isRing: true,
                x: sb.x,
                y: hitY,
                r: sb.r * 0.9,
                life: 0.34,
                maxLife: 0.34,
              });
            }
            for (let p = 0; p < 16; p++) {
              if (this.divSplashes.length >= 120) break;
              const ang = Math.random() * Math.PI * 2;
              const spd = 45 + Math.random() * 165;
              this.divSplashes.push({
                isRing: false,
                x: sb.x,
                y: hitY,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 85,
                r: 1.4 + Math.random() * 2.6,
                life: 0.38 + Math.random() * 0.28,
                maxLife: 0.66,
              });
            }
            if (hitBox && this.snowSplats.length < 28) {
              this.snowSplats.push({
                x: Math.max(hitBox.left + 8, Math.min(sb.x, hitBox.right - 8)),
                docY: hitY + scrollY,
                r: sb.r * 1.25,
                rot: (Math.random() - 0.5) * 0.7,
                life: 5.0,
                blobs: Array.from({ length: 7 }, () => {
                  const a = Math.random() * Math.PI * 2;
                  const d = sb.r * (0.55 + Math.random() * 1.1);
                  return { dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.65, r: 1.4 + Math.random() * 2.6 };
                }),
              });
            }
            this.snowballs.splice(i, 1);
            continue;
          }

          this.drawSnowball(ctx, sb.x, sb.y, sb.r, false, sb.rot);
        }

        // Held snowball following cursor (grows slightly while held down)
        if (this.heldSnowball && this.pointerPos.active) {
          if (this.dragSnowStart && this.heldSnowball.r < 12.5) {
            this.heldSnowball.r = Math.min(12.5, this.heldSnowball.r + 4.5 * dt);
          }
          this.heldSnowball.x = this.pointerPos.x;
          this.heldSnowball.y = this.pointerPos.y;
          this.drawSnowball(ctx, this.heldSnowball.x, this.heldSnowball.y, this.heldSnowball.r, true, elapsed * 0.8);
        }

        // Snow bursts & powder mist on impact
        for (let i = this.divSplashes.length - 1; i >= 0; i--) {
          const sp = this.divSplashes[i];
          sp.life -= dt;
          if (sp.life <= 0) {
            this.divSplashes.splice(i, 1);
            continue;
          }
          const tNorm = Math.max(0, sp.life / sp.maxLife);
          if (sp.isRing) {
            const puffR = sp.r + (1 - tNorm) * 18;
            const mist = ctx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, puffR);
            mist.addColorStop(0, `rgba(255, 255, 255, ${(tNorm * 0.55).toFixed(2)})`);
            mist.addColorStop(1, "rgba(255, 255, 255, 0)");
            ctx.fillStyle = mist;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, puffR, 0, Math.PI * 2);
            ctx.fill();
          } else {
            sp.vy += 190 * dt;
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            ctx.fillStyle = `rgba(255, 255, 255, ${(tNorm * 0.9).toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    drawSnowball(ctx, x, y, r, isHeld = false, rot = 0) {
      ctx.save();
      ctx.shadowColor = isHeld ? "rgba(37, 99, 235, 0.35)" : "rgba(51, 80, 120, 0.36)";
      ctx.shadowBlur = isHeld ? 9 : 6;
      ctx.shadowOffsetY = 2;

      const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.14, x, y, r * 1.05);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.58, "#f4f8ff");
      grad.addColorStop(0.88, "#dbeafe");
      grad.addColorStop(1, "#bfdbfe");
      ctx.fillStyle = grad;

      // Packed-snow organic contour instead of a flat geometric circle
      ctx.beginPath();
      const lobes = 10;
      for (let i = 0; i <= lobes; i++) {
        const ang = rot + (i / lobes) * Math.PI * 2;
        const bump = 1 + Math.sin(i * 2.7 + rot * 0.2) * 0.06;
        const px = x + Math.cos(ang) * r * bump;
        const py = y + Math.sin(ang) * r * bump;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      // Subtle powdery surface grain
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.24, 0, Math.PI * 2);
      ctx.fill();

      if (isHeld) {
        ctx.strokeStyle = "rgba(147, 197, 253, 0.8)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    syncClimate(climate, isDay) {
      const isClear = climate === "sunny" || climate === "night";
      const isSunny = isClear && isDay;
      const isClearNight = isClear && !isDay;
      const isRain = climate === "rain";
      const isStorm = climate === "thunderstorm";
      const hasRain = isRain || isStorm;
      const isWindy = climate === "windy";
      const isSnow = climate === "snow";
      const hasClouds = climate === "cloudy" || hasRain || isWindy || isSnow;

      if (isSunny) this.ensureSunRig();
      if (!isDay) this.ensureNightRig();
      if (hasRain) this.ensureStormRig();
      if (hasClouds) this.ensureCloudBank();
      if (hasRain || isWindy) {
        this.ensureRainPool();
      }
      if (hasRain || isWindy || isSnow) {
        this.ensureSurfaceFx();
      }
      if (isSnow) this.ensureSnowPool();
      if (isClear) this.ensureMotePool();

      this.sunGroup.visible = isSunny;
      this.sunLight.intensity = isSunny ? 2.8 : isDay ? 1.15 : hasRain ? 0.35 : 0.45;
      this.nightGroup.visible = !isDay;
      if (this.nightBuilt) {
        this.moonSprite.visible = !isDay && !hasRain;
        this.moonHalo.visible = !isDay && !hasRain;
        this.starMat.opacity = isClearNight ? 0.92 : hasRain ? 0.2 : 0.52;
      }
      this.moonLight.intensity = !isDay && !hasRain ? (isClearNight ? 1.5 : 0.9) : 0;

      this.ambientLight.intensity = isDay
        ? isStorm
          ? 0.95
          : isRain
            ? 1.05
            : 1.35
        : isStorm
          ? 0.65
          : isRain
            ? 0.78
            : 0.95;

      this.stormGroup.visible = hasRain;
      if (this.stormBuilt) {
        if (!hasRain) {
          this.lightningLight.intensity = 0;
          this.skyFlashMat.opacity = 0;
          this.lightningCoreMat.opacity = 0;
          this.lightningHaloMat.opacity = 0;
        } else {
          this.lightningState.nextStrikeIn = isStorm ? 0.55 : 0.95;
          this.lightningState.flashTimer = 0;
        }
      } else {
        this.lightningLight.intensity = 0;
      }

      if (this.rainBuilt) {
        this.meshes.rain.visible = hasRain || isWindy;
        this.rainMat.opacity = isStorm ? 0.78 : isRain ? 0.66 : 0.32;
        this.meshes.splashes.visible = hasRain;
        this.rainMistSprites.forEach(({ sprite }) => {
          sprite.visible = hasRain;
          sprite.material.opacity = isStorm ? 0.26 : 0.18;
        });
      }

      if (this.snowBuilt) {
        this.meshes.snowSprites.forEach((s) => {
          s.visible = isSnow;
        });
      }

      if (this.moteBuilt) {
        this.moteMat.color.setHex(isDay ? 0xfef08a : 0xbae6fd);
        this.moteMat.opacity = isDay ? 0.78 : 0.45;
        this.meshes.moteSprites.forEach((s) => {
          s.visible = isClear;
        });
      }

      const caTint = isSnow
        ? 0xf0f9ff
        : hasRain
          ? 0xdbeafe
          : isWindy
            ? 0xccfbf1
            : isClear
              ? isDay
                ? 0xfef08a
                : 0xe0e7ff
              : 0xe2e8f0;
      this.meshes.caSprites.forEach((s) => {
        s.visible = true;
        s.material.color.setHex(caTint);
        s.material.opacity = isSnow
          ? 0.9
          : hasRain
            ? 0.82
            : isWindy
              ? 0.85
              : isClear
                ? isDay
                  ? 0.84
                  : 0.78
                : 0.72;
      });

      this.cloudGroup.visible = hasClouds;
      if (this.cloudsBuilt) {
        this.cloudClusters.forEach((cluster) => {
          cluster.puffs.forEach(({ mat, isUnderbelly }) => {
            if (hasRain) {
              if (isDay) {
                mat.color.setHex(isUnderbelly ? 0x334155 : 0x64748b);
              } else {
                mat.color.setHex(isUnderbelly ? 0x1e293b : 0x475569);
              }
              mat.opacity = isStorm ? 0.88 : 0.78;
            } else if (isWindy) {
              mat.color.setHex(isDay ? 0xe2e8f0 : 0x94a3b8);
              mat.opacity = isDay ? 0.56 : 0.46;
            } else if (isSnow) {
              mat.color.setHex(isUnderbelly ? 0xcbd5e1 : 0xf0f9ff);
              mat.opacity = isDay ? 0.52 : 0.38;
            } else {
              mat.color.setHex(
                isDay
                  ? isUnderbelly
                    ? 0xcbd5e1
                    : 0xf8fafc
                  : isUnderbelly
                    ? 0x64748b
                    : 0x94a3b8
              );
              mat.opacity = isDay ? 0.74 : 0.56;
            }
          });
        });
      }

      if (!isSnow) {
        this.heldSnowball = null;
        this.snowballs = [];
        this.snowSplats = [];
        this.snowScoops = [];
        this.dragSnowStart = null;
      }
      if (!hasRain && !isWindy && !isSnow && this.fxCtx && this.surfaceFxInitialized) {
        this.fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
      if (hasRain || isWindy || isSnow) {
        this.updateSurfaceTargets(true);
      }
    }

    setActive(shouldRun) {
      if (shouldRun && !this.isActive) {
        this.isActive = true;
        this.clock.start();
        this.renderFrame();
      } else if (!shouldRun && this.isActive) {
        this.isActive = false;
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      }
    }

    triggerLightningStrike(isStorm) {
      const THREE = this.THREE;
      const originX = (Math.random() - 0.5) * 26;
      const originY = 8.8 + Math.random() * 2.2;
      const endY = -5.5 + Math.random() * 4.5;
      const boltZ = -5.5 + Math.random() * 2.5;
      const showBolt = isStorm || Math.random() < 0.72;

      if (showBolt) {
        const verts = generateLightningVertices(originX, originY, endY, boltZ);
        this.lightningCore.geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(verts, 3)
        );
        this.lightningCore.geometry.computeBoundingSphere();
      }

      this.lightningLight.position.set(originX, originY, -3);
      this.lightningState.originX = originX;
      this.lightningState.hasBolt = showBolt;
      this.lightningState.flashDuration = isStorm ? 0.52 : 0.44;
      this.lightningState.flashTimer = this.lightningState.flashDuration;
      this.lightningState.nextStrikeIn = isStorm
        ? 1.5 + Math.random() * 2.4
        : 3.2 + Math.random() * 3.8;
    }

    updateStorm(dt, isStorm) {
      if (!this.stormBuilt || !this.stormGroup.visible) return 0;

      const st = this.lightningState;
      st.nextStrikeIn -= dt;
      if (st.nextStrikeIn <= 0) {
        this.triggerLightningStrike(isStorm);
      }

      let flashBoost = 0;
      if (st.flashTimer > 0) {
        st.flashTimer = Math.max(0, st.flashTimer - dt);
        const progress = 1 - st.flashTimer / st.flashDuration;
        const firstPulse = Math.exp(-Math.pow((progress - 0.12) / 0.08, 2));
        const secondPulse = 0.72 * Math.exp(-Math.pow((progress - 0.36) / 0.11, 2));
        flashBoost = Math.min(1, firstPulse + secondPulse);

        this.lightningLight.intensity = flashBoost * (isStorm ? 18 : 13);
        this.skyFlashMat.opacity = flashBoost * (isStorm ? 0.24 : 0.16);
        if (st.hasBolt) {
          this.lightningCoreMat.opacity = flashBoost * 0.95;
          this.lightningHaloMat.opacity = flashBoost * 0.55;
        } else {
          this.lightningCoreMat.opacity = 0;
          this.lightningHaloMat.opacity = 0;
        }
      } else {
        this.lightningLight.intensity = 0;
        this.skyFlashMat.opacity = 0;
        this.lightningCoreMat.opacity = 0;
        this.lightningHaloMat.opacity = 0;
      }

      return flashBoost;
    }

    updateClouds(dt, elapsed, windStrength, hasRain, isStorm, flashBoost) {
      if (!this.cloudsBuilt || !this.cloudGroup.visible) return;

      const driftMult = windStrength > 10 ? 2.6 : hasRain ? 1.35 : 0.65;
      const isDay = this.controller.isDayActive();
      for (let i = 0; i < this.cloudClusters.length; i++) {
        const c = this.cloudClusters[i];
        c.baseX += c.speed * driftMult * dt;
        if (c.baseX > 28) c.baseX = -28;

        const bobY = Math.sin(elapsed * 0.35 + c.phase) * 0.25;
        c.group.position.set(c.baseX, c.baseY + bobY, c.baseZ);

        if (hasRain) {
          const dist = Math.abs(c.baseX - this.lightningState.originX);
          const prox = Math.max(0, 1 - dist / 18);
          const glow = flashBoost * (0.28 + 0.72 * prox);

          for (const puff of c.puffs) {
            const base = isDay
              ? puff.isUnderbelly
                ? 0.24
                : 0.44
              : puff.isUnderbelly
                ? 0.14
                : 0.3;
            const lit = Math.min(0.95, base + glow * (isStorm ? 0.65 : 0.52));
            puff.mat.color.setRGB(lit * 0.85, lit * 0.92, lit);
          }
        }
      }
    }

    spawnSplash(x, z) {
      for (let i = 0; i < this.splashes.length; i++) {
        const sp = this.splashes[i];
        if (!sp.active) {
          sp.active = true;
          sp.x = x;
          sp.y = -11.4 + (Math.random() - 0.5) * 1.4;
          sp.z = z;
          sp.life = sp.maxLife;
          return;
        }
      }
    }

    renderFrame() {
      if (!this.isActive) return;

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;
      const climate = this.controller.activeClimate;
      const isStorm = climate === "thunderstorm";
      const isRain = climate === "rain";
      const hasRain = isRain || isStorm;
      const isClear = climate === "sunny" || climate === "night";
      const isSnow = climate === "snow";
      const isDay = this.controller.isDayActive();
      const windStrength =
        climate === "windy"
          ? 16
          : isStorm
            ? 7.5
            : isRain
              ? 4.8
              : isSnow
                ? 2.4
                : 0.8;

      this.camera.position.x += (this.pointerTarget.x * 2.2 - this.camera.position.x) * 0.04;
      this.camera.position.y += (this.pointerTarget.y * 1.5 - this.camera.position.y) * 0.04;
      this.camera.lookAt(0, 0, 0);

      if (this.sunBuilt && this.sunGroup.visible) {
        const pulse = 1 + Math.sin(elapsed * 2.1) * 0.06;
        this.sunSprite.scale.set(9.5 * pulse, 9.5 * pulse, 1);
        this.sunRays.forEach(({ mesh, baseAngle }) => {
          mesh.rotation.z = baseAngle - Math.PI / 2 + elapsed * 0.14;
        });
      }

      if (this.nightBuilt && this.nightGroup.visible) {
        const moonPulse = 1 + Math.sin(elapsed * 1.3) * 0.04;
        this.moonHalo.scale.set(9.2 * moonPulse, 9.2 * moonPulse, 1);
        this.starField.rotation.z = elapsed * 0.004;
        const baseStarOpacity =
          climate === "night" || (climate === "sunny" && !isDay)
            ? 0.86
            : hasRain
              ? 0.18
              : 0.48;
        this.starMat.opacity = baseStarOpacity + Math.sin(elapsed * 1.7) * 0.08;
      }

      const flashBoost = this.updateStorm(dt, isStorm);
      this.updateClouds(dt, elapsed, windStrength, hasRain, isStorm, flashBoost);

      if (this.rainBuilt && this.meshes.rain.visible) {
        const baseFall = isStorm ? 36 : isRain ? 29 : 11;
        const slant = Math.atan2(windStrength, baseFall);
        this.rainMat.opacity = Math.min(
          0.95,
          (isStorm ? 0.78 : isRain ? 0.66 : 0.32) + flashBoost * 0.22
        );

        for (let i = 0; i < this.rainCount; i++) {
          const rp = this.rainParticles[i];
          rp.x += (windStrength + Math.sin(rp.phase + elapsed) * 0.6) * dt;
          rp.y -= baseFall * rp.speed * dt;

          if (rp.y < -13.5) {
            if (hasRain && Math.random() < (isStorm ? 0.22 : 0.14)) {
              this.spawnSplash(rp.x, rp.z);
            }
            rp.y = 13.5 + Math.random() * 3.5;
            rp.x = (Math.random() - 0.5) * 48;
          }
          if (rp.x > 25) rp.x = -25;
          if (rp.x < -25) rp.x = 25;

          this.dummy.position.set(rp.x, rp.y, rp.z);
          this.dummy.rotation.set(0, 0, slant);
          const wScale = (climate === "windy" ? 0.6 : 0.9) * rp.widthScale;
          const hScale = (isStorm ? 1.3 : isRain ? 1.05 : 0.85) * rp.lenScale;
          this.dummy.scale.set(wScale, hScale, 1);
          this.dummy.updateMatrix();
          this.meshes.rain.setMatrixAt(i, this.dummy.matrix);
        }
        this.meshes.rain.instanceMatrix.needsUpdate = true;
      }

      if (this.rainBuilt && hasRain) {
        for (let i = 0; i < this.rainMistSprites.length; i++) {
          const m = this.rainMistSprites[i];
          m.sprite.position.x += (windStrength * 0.45 + m.speed) * dt;
          m.sprite.position.y = m.baseY + Math.sin(elapsed * 0.4 + m.phase) * 0.8;
          m.sprite.material.opacity = (isStorm ? 0.24 : 0.16) + flashBoost * 0.14;
          if (m.sprite.position.x > 30) m.sprite.position.x = -30;
        }
      }

      if (isSnow || isClear) {
        for (let i = 0; i < this.particles.length; i++) {
          const p = this.particles[i];
          p.phase += dt * 2.4;

          if (isSnow) {
            p.x += (Math.sin(p.phase) * 1.6 + windStrength * 0.25) * dt;
            p.y -= 3.2 * p.speed * dt;
          } else {
            p.x += Math.cos(p.phase * 0.6) * 0.7 * dt;
            p.y += Math.sin(p.phase * 0.8) * 0.65 * dt;
          }

          if (p.y < -15) p.y = 15;
          if (p.y > 15) p.y = -15;
          if (p.x > 23) p.x = -23;
          if (p.x < -23) p.x = 23;

          if (isSnow && this.snowBuilt) {
            const snow = this.meshes.snowSprites[i];
            if (snow && snow.visible) {
              snow.position.set(p.x, p.y, p.z);
              snow.material.rotation = p.rot + elapsed * p.spin;
              const s = 0.88 * p.scale;
              snow.scale.set(s, s, 1);
            }
          }

          if (isClear && this.moteBuilt) {
            const mote = this.meshes.moteSprites[i];
            if (mote && mote.visible) {
              mote.position.set(p.x, p.y, p.z);
              const m = (0.45 + Math.sin(p.phase * 1.5) * 0.15) * p.scale;
              mote.scale.set(m, m, 1);
            }
          }
        }
      }

      for (let i = 0; i < this.caParticles.length; i++) {
        const cp = this.caParticles[i];
        const ca = this.meshes.caSprites[i];
        if (!ca || !ca.visible) continue;

        cp.phase += dt * 1.9;
        if (isSnow) {
          cp.x += (Math.sin(cp.phase) * 1.4 + windStrength * 0.22) * dt;
          cp.y -= 2.6 * cp.speed * dt;
          ca.material.rotation = Math.sin(cp.phase * 0.7) * 0.2;
        } else if (hasRain) {
          const caFall = (isStorm ? 22 : 17) * cp.speed;
          cp.x += (windStrength + Math.sin(cp.phase) * 0.8) * dt;
          cp.y -= caFall * dt;
          ca.material.rotation = Math.atan2(windStrength, isStorm ? 22 : 17) * 0.45;
          ca.material.opacity = Math.min(1, 0.76 + flashBoost * 0.24);
        } else if (climate === "windy") {
          cp.x += windStrength * 0.85 * cp.speed * dt;
          cp.y += Math.cos(cp.phase * 1.2) * 1.8 * dt;
          ca.material.rotation = Math.sin(cp.phase) * 0.15;
        } else if (isClear) {
          cp.x += Math.cos(cp.phase * 0.55) * 0.75 * dt;
          cp.y += Math.sin(cp.phase * 0.75) * 0.65 * dt;
          ca.material.rotation = Math.sin(cp.phase * 0.5) * 0.12;
          ca.material.opacity = (isDay ? 0.76 : 0.68) + Math.sin(cp.phase * 1.3) * 0.15;
        } else {
          cp.x += (windStrength * 0.45 + Math.cos(cp.phase * 0.4) * 0.4) * dt;
          cp.y += Math.sin(cp.phase * 0.5) * 0.3 * dt;
          ca.material.rotation = Math.sin(cp.phase * 0.4) * 0.08;
        }

        if (cp.y < -14) cp.y = 14;
        if (cp.y > 14) cp.y = -14;
        if (cp.x > 23) cp.x = -23;
        if (cp.x < -23) cp.x = 23;

        ca.position.set(cp.x, cp.y, cp.z);
        const cs = (isSnow ? 0.95 : 0.88) * cp.scale;
        ca.scale.set(cs, cs, 1);
      }

      if (this.rainBuilt && this.meshes.splashes.visible) {
        for (let i = 0; i < this.splashes.length; i++) {
          const sp = this.splashes[i];
          if (sp.active) {
            sp.life -= dt;
            if (sp.life <= 0) {
              sp.active = false;
              this.dummy.position.set(0, -30, 0);
              this.dummy.scale.set(0.0001, 0.0001, 0.0001);
            } else {
              const t = 1 - sp.life / sp.maxLife;
              const ringScale = 0.35 + t * 1.75;
              const fadeScale = ringScale * (1 - t * 0.35);
              this.dummy.position.set(sp.x, sp.y, sp.z);
              this.dummy.rotation.set(-Math.PI / 2 + 0.25, 0, 0);
              this.dummy.scale.set(fadeScale, fadeScale, 1);
            }
          } else {
            this.dummy.position.set(0, -30, 0);
            this.dummy.scale.set(0.0001, 0.0001, 0.0001);
          }
          this.dummy.updateMatrix();
          this.meshes.splashes.setMatrixAt(i, this.dummy.matrix);
        }
        this.meshes.splashes.instanceMatrix.needsUpdate = true;
      }

      this.renderer.render(this.scene, this.camera);
      if (!this.hasRenderedFirstFrame) {
        this.hasRenderedFirstFrame = true;
        this.canvas.classList.add("is-ready");
      }

      this.updateLogoImpact(elapsed, climate, flashBoost);
      this.renderSurfaceFx(dt, elapsed, climate, flashBoost);
      this.rafId = requestAnimationFrame(() => this.renderFrame());
    }

    bindRendererEvents() {
      window.addEventListener(
        "resize",
        () => {
          const w = Math.max(window.innerWidth, 1);
          const h = Math.max(window.innerHeight, 1);
          this.viewportW = w;
          this.viewportH = h;
          this.camera.aspect = w / h;
          this.camera.updateProjectionMatrix();
          this.renderer.setSize(w, h, false);
          this.resizeSurfaceFx();
          if (this.surfaceFxInitialized) {
            this.updateSurfaceTargets(true);
          }
        },
        { passive: true }
      );

      window.addEventListener(
        "mousemove",
        (e) => {
          this.pointerTarget.x = (e.clientX / this.viewportW - 0.5) * 2;
          this.pointerTarget.y = -(e.clientY / this.viewportH - 0.5) * 2;
        },
        { passive: true }
      );

      window.addEventListener(
        "pointermove",
        (e) => {
          const now = performance.now();
          const dtSec = Math.max(0.008, (now - (this.pointerPos.lastTime || now)) / 1000);
          const vx = this.pointerPos.active ? (e.clientX - this.pointerPos.x) / dtSec : 0;
          const vy = this.pointerPos.active ? (e.clientY - this.pointerPos.y) / dtSec : 0;
          this.pointerPos.x = e.clientX;
          this.pointerPos.y = e.clientY;
          this.pointerPos.vx = Math.max(-900, Math.min(900, vx));
          this.pointerPos.vy = Math.max(-900, Math.min(900, vy));
          this.pointerPos.active = true;
          this.pointerPos.lastTime = now;
        },
        { passive: true }
      );

      window.addEventListener("pointerdown", (e) => {
        if (!this.controller || this.controller.activeClimate !== "snow") return;
        if (e.button && e.button > 0) return;
        const targetEl = e.target && e.target.closest ? e.target : null;
        if (
          targetEl &&
          targetEl.closest(
            "a, button, input, select, textarea, summary, label, model-viewer, #readModeOverlay, #planningModeOverlay, #friendsModeOverlay, #sturmOverlay, #squadLobbyOverlay"
          )
        ) {
          return;
        }

        this.pointerPos.x = e.clientX;
        this.pointerPos.y = e.clientY;
        this.pointerPos.active = true;

        const hadBall = Boolean(this.heldSnowball);
        if (!hadBall) {
          this.heldSnowball = { x: e.clientX, y: e.clientY, r: 9.5 };

          // Carve a scoop out of the nearest snowdrift so picked-up snow disappears & refills over time
          const scrollY = window.scrollY || 0;
          let bestBox = null;
          let bestDist = 260;
          for (let t = 0; t < this.surfaceTargets.length; t++) {
            const box = this.surfaceTargets[t];
            if (box.isLogo) continue;
            const topY = box.docTop - scrollY;
            const clampedX = Math.max(box.left, Math.min(e.clientX, box.right));
            const dist = Math.hypot(e.clientX - clampedX, e.clientY - topY);
            if (dist < bestDist) {
              bestDist = dist;
              bestBox = box;
            }
          }
          if (bestBox) {
            const pad = Math.min(8, bestBox.width * 0.04);
            const x0 = bestBox.left + pad;
            const span = Math.max(18, bestBox.right - pad - x0);
            const u = Math.max(0.06, Math.min(0.94, (e.clientX - x0) / span));
            const scoopPx = Math.min(46, Math.max(24, span * 0.22));
            this.snowScoops.push({
              boxKey: `${Math.round(bestBox.left)}_${Math.round(bestBox.docTop)}`,
              u,
              uWidth: Math.min(0.42, scoopPx / span),
              age: 0,
              duration: 9.0,
            });
            if (this.snowScoops.length > 24) this.snowScoops.shift();
          }

          for (let p = 0; p < 6; p++) {
            if (this.divSplashes.length >= 90) break;
            const ang = Math.random() * Math.PI * 2;
            const spd = 24 + Math.random() * 65;
            this.divSplashes.push({
              isRing: false,
              x: e.clientX,
              y: e.clientY,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 35,
              r: 1.2 + Math.random() * 1.4,
              life: 0.25,
              maxLife: 0.25,
            });
          }
        }

        this.dragSnowStart = { x: e.clientX, y: e.clientY, time: performance.now(), hadBall };
      });

      window.addEventListener("pointerup", (e) => {
        if (!this.dragSnowStart) return;
        const start = this.dragSnowStart;
        this.dragSnowStart = null;
        if (!this.controller || this.controller.activeClimate !== "snow" || !this.heldSnowball) return;

        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        const dist = Math.hypot(dx, dy);
        const dtSec = Math.max(0.04, (performance.now() - start.time) / 1000);

        if (dist > 22) {
          // Flick/drag throw
          const vx = Math.max(-720, Math.min(720, (dx / dtSec) * 0.75));
          const vy = Math.max(-680, Math.min(420, (dy / dtSec) * 0.75 - 120));
          this.snowballs.push({ x: e.clientX, y: e.clientY, vx, vy, r: this.heldSnowball.r });
          this.heldSnowball = null;
        } else if (start.hadBall) {
          // Second click throws the held snowball in a playful arc
          const vx = Math.abs(this.pointerPos.vx) > 45 ? this.pointerPos.vx * 0.65 : (e.clientX < this.viewportW * 0.5 ? 240 : -240);
          const vy = -340;
          this.snowballs.push({ x: e.clientX, y: e.clientY, vx, vy, r: this.heldSnowball.r });
          this.heldSnowball = null;
        }
      });
    }
  }

  class WeatherSceneController {
    constructor() {
      this.canvas = document.getElementById("caWeather3dCanvas");
      if (!this.canvas) return;

      const initialCoords =
        this.getManualCoords() || this.getGpsCoords(true) || this.getAutoCoords(true);
      const localHour = new Date().getHours();
      this.liveIsDay = localHour >= 6 && localHour < 18;
      this.timeOverride = null;
      this.selectedMode = "live";
      this.liveClimate = this.liveIsDay ? "cloudy" : "night";
      this.liveMeta = {
        tempC: null,
        windKmh: 10,
        place: initialCoords ? initialCoords.label : "Locating...",
      };
      this.activeClimate = this.liveClimate;
      this.renderer3d = null;
      this.threeBootPromise = null;
      this.threeBootScheduled = false;

      const cacheFresh = this.hydrateFromCache(initialCoords);
      this.bindEvents();
      this.applyClimate(this.activeClimate);

      // Defer network weather fetch until after first paint so landing UI opens immediately
      const startFetch = () => {
        if (!cacheFresh) {
          this.fetchLiveWeather(false);
        }
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => setTimeout(startFetch, 0));
      } else {
        setTimeout(startFetch, 0);
      }

      this.schedule3DBoot();
    }

    getWeatherCache() {
      try {
        const raw = localStorage.getItem(WEATHER_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.place || !parsed.climate) return null;
        if (Date.now() - (parsed.ts || 0) > WEATHER_CACHE_MAX_AGE_MS) return null;
        return parsed;
      } catch (_) {
        return null;
      }
    }

    saveWeatherCache(payload) {
      try {
        localStorage.setItem(
          WEATHER_CACHE_KEY,
          JSON.stringify({ ...payload, ts: Date.now() })
        );
      } catch (_) {}
    }

    hydrateFromCache(initialCoords) {
      const cached = this.getWeatherCache();
      if (!cached) return false;

      const manual = this.getManualCoords();
      if (manual && cached.place && manual.label !== cached.place) {
        return false;
      }

      const ageMs = Date.now() - (cached.ts || 0);
      if (ageMs < 30 * 60 * 1000 && typeof cached.isDay === "boolean") {
        this.liveIsDay = cached.isDay;
      }
      this.liveMeta = {
        tempC: typeof cached.tempC === "number" ? cached.tempC : null,
        windKmh: typeof cached.windKmh === "number" ? cached.windKmh : 10,
        place: cached.place,
      };
      this.liveClimate =
        typeof cached.weatherCode === "number"
          ? mapWmoToClimate(cached.weatherCode, this.liveMeta.windKmh, this.liveIsDay)
          : cached.climate;
      this.activeClimate = this.liveClimate;

      if (ageMs >= WEATHER_FRESH_MS) return false;
      if (initialCoords && cached.place && initialCoords.label !== cached.place) {
        return false;
      }
      return true;
    }

    schedule3DBoot() {
      if (this.threeBootScheduled || this.renderer3d) return;
      this.threeBootScheduled = true;

      const triggerWhenIdle = () => {
        if (this.hasBlockingOverlay() || document.hidden) return;
        if ("requestIdleCallback" in window) {
          requestIdleCallback(() => this.ensure3DRenderer(false), { timeout: 900 });
        } else {
          setTimeout(() => this.ensure3DRenderer(false), 180);
        }
      };

      if (document.readyState === "complete") {
        triggerWhenIdle();
      } else {
        window.addEventListener("load", triggerWhenIdle, { once: true });
      }
    }

    async ensure3DRenderer(immediate = false) {
      if (this.renderer3d) {
        this.syncVisibility();
        return this.renderer3d;
      }
      if (!immediate && (this.hasBlockingOverlay() || document.hidden)) {
        return null;
      }
      if (!this.threeBootPromise) {
        this.threeBootPromise = import(THREE_CDN_URL)
          .then((THREE) => {
            const renderer = new Weather3DRenderer(THREE, this);
            if (!renderer.canvas) return null;
            this.renderer3d = renderer;
            this.renderer3d.syncClimate(this.activeClimate, this.isDayActive());
            this.syncVisibility();
            return this.renderer3d;
          })
          .catch(() => null);
      }
      return this.threeBootPromise;
    }

    isDayActive() {
      if (this.timeOverride === "day") return true;
      if (this.timeOverride === "night") return false;
      return this.liveIsDay;
    }

    toggleDayNight() {
      this.timeOverride = this.isDayActive() ? "night" : "day";
      this.applyClimate(this.activeClimate);
      this.ensure3DRenderer(true);
    }

    applyClimate(climate) {
      this.activeClimate = climate;
      const isDay = this.isDayActive();
      const isRain = climate === "rain";
      const isStorm = climate === "thunderstorm";
      const isWindy = climate === "windy";

      applySkyBackground(climate, isDay);

      document.body.classList.toggle("weather-fx-rain", isRain);
      document.body.classList.toggle("weather-fx-storm", isStorm);
      document.body.classList.toggle("weather-fx-wind", isWindy);
      document.body.classList.toggle("weather-fx-snow", climate === "snow");

      if (this.renderer3d) {
        this.renderer3d.syncClimate(climate, isDay);
      }
      this.updateStatusBadge();
    }

    updateStatusBadge() {
      const isDay = this.isDayActive();
      const isClear = this.activeClimate === "sunny" || this.activeClimate === "night";
      const displayClimate = isClear ? (isDay ? "sunny" : "night") : this.activeClimate;
      const label = CLIMATE_MODES[displayClimate] || "Live Weather";
      const icon = CLIMATE_ICONS[displayClimate] || "🌦️";
      const prefix = this.selectedMode === "live" ? "Live" : "Preview";
      const hasTemp = typeof this.liveMeta.tempC === "number";
      const hasWind = typeof this.liveMeta.windKmh === "number";
      const tempText = hasTemp ? `${Math.round(this.liveMeta.tempC)}°C` : "--°C";
      const placeText = this.liveMeta.place || DEFAULT_COORDS.label;

      const iconEl = document.getElementById("weatherIcon");
      if (iconEl) iconEl.textContent = icon;

      const placeEl = document.getElementById("weatherPlace");
      if (placeEl) placeEl.textContent = placeText;

      const tempEl = document.getElementById("weatherTemp");
      if (tempEl) tempEl.textContent = tempText;

      const timeBtn = document.getElementById("weatherTimeBtn");
      if (timeBtn) {
        timeBtn.textContent = isDay ? "☀️ Day" : "🌙 Night";
        timeBtn.classList.toggle("is-day", isDay);
      }

      const condEl = document.getElementById("weatherCond");
      if (condEl) {
        if (this.selectedMode === "live") {
          const windStr = hasWind ? ` • ${Math.round(this.liveMeta.windKmh)} km/h` : "";
          condEl.textContent = `${label}${windStr}`;
        } else {
          condEl.textContent = `Preview: ${label}`;
        }
      }

      const badge = document.getElementById("weatherStatusBadge");
      if (badge) {
        const tempPart = hasTemp ? ` • ${tempText}` : "";
        const windPart = hasWind ? ` • ${Math.round(this.liveMeta.windKmh)} km/h` : "";
        const placePart = this.selectedMode === "live" && placeText ? ` (${placeText})` : "";
        badge.textContent = `${prefix}: ${label}${tempPart}${windPart}${placePart}`;
      }
    }

    setClimate(mode, skipFetch = false) {
      this.selectedMode = CLIMATE_MODES[mode] ? mode : "live";
      document.querySelectorAll(".weather-pill").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.climate === this.selectedMode);
      });

      const animSelect = document.getElementById("weatherAnimSelect");
      if (animSelect && animSelect.value !== this.selectedMode) {
        animSelect.value = this.selectedMode;
      }

      if (this.selectedMode === "live") {
        this.timeOverride = null;
        this.applyClimate(this.liveClimate);
        if (!skipFetch) this.fetchLiveWeather(false);
      } else {
        if (this.selectedMode === "sunny") this.timeOverride = "day";
        else if (this.selectedMode === "night") this.timeOverride = "night";
        this.applyClimate(this.selectedMode);
      }

      this.ensure3DRenderer(true);
    }

    getManualCoords() {
      try {
        const raw = localStorage.getItem("calcium_weather_manual_city");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && isValidCoordinates(parsed.lat, parsed.lon) && parsed.label) {
          return parsed;
        }
      } catch (_) {}
      return null;
    }

    saveManualCoords(lat, lon, label) {
      try {
        localStorage.setItem(
          "calcium_weather_manual_city",
          JSON.stringify({ lat: Number(lat), lon: Number(lon), label, ts: Date.now() })
        );
      } catch (_) {}
    }

    getGpsCoords(allowStale = false) {
      try {
        const raw = localStorage.getItem("calcium_weather_gps_city");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && isValidCoordinates(parsed.lat, parsed.lon) && parsed.label) {
          const ageMs = Date.now() - (parsed.ts || 0);
          if (allowStale || ageMs < 15 * 60 * 1000) {
            return parsed;
          }
        }
      } catch (_) {}
      return null;
    }

    saveGpsCoords(lat, lon, label, accuracy) {
      try {
        localStorage.setItem(
          "calcium_weather_gps_city",
          JSON.stringify({
            lat: Number(lat),
            lon: Number(lon),
            label,
            accuracy: typeof accuracy === "number" ? accuracy : null,
            ts: Date.now(),
          })
        );
      } catch (_) {}
    }

    requestGpsLocation(timeoutMs = 20000) {
      if (typeof this.cancelActiveGeoWatch === "function") {
        this.cancelActiveGeoWatch();
        this.cancelActiveGeoWatch = null;
      }

      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve({ status: "unsupported", fix: null });
          return;
        }

        let watchId = null;
        let mainTimer = null;
        let refineTimer = null;
        let fallbackProbeTimer = null;
        let permRef = null;
        let bestFix = null;
        let settled = false;

        const cleanup = () => {
          if (watchId !== null) {
            try {
              navigator.geolocation.clearWatch(watchId);
            } catch (_) {}
            watchId = null;
          }
          if (mainTimer !== null) {
            clearTimeout(mainTimer);
            mainTimer = null;
          }
          if (refineTimer !== null) {
            clearTimeout(refineTimer);
            refineTimer = null;
          }
          if (fallbackProbeTimer !== null) {
            clearTimeout(fallbackProbeTimer);
            fallbackProbeTimer = null;
          }
          if (permRef) {
            try {
              permRef.onchange = null;
            } catch (_) {}
            permRef = null;
          }
          if (this.cancelActiveGeoWatch === cancelFromOutside) {
            this.cancelActiveGeoWatch = null;
          }
        };

        const finish = (status, fix) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve({ status, fix });
        };

        const cancelFromOutside = () => finish("cancelled", null);
        this.cancelActiveGeoWatch = cancelFromOutside;

        const tryLowAccuracyFallback = (reasonStatus, stopWatchFirst = true) => {
          if (settled) return;
          if (bestFix) {
            finish("ok", bestFix);
            return;
          }
          if (stopWatchFirst) cleanup();
          try {
            navigator.geolocation.getCurrentPosition(
              (pos) => {
                const coords = pos && pos.coords;
                const lat = coords && coords.latitude;
                const lon = coords && coords.longitude;
                const accuracy =
                  coords && Number.isFinite(coords.accuracy) ? coords.accuracy : null;
                if (isValidCoordinates(lat, lon)) {
                  finish("ok", { lat, lon, accuracy });
                } else if (stopWatchFirst) {
                  finish(reasonStatus, null);
                }
              },
              (err) => {
                if (err && err.code === 1) {
                  finish("denied", null);
                } else if (stopWatchFirst) {
                  finish(reasonStatus, null);
                }
              },
              { enableHighAccuracy: false, timeout: 8000, maximumAge: 0 }
            );
          } catch (_) {
            if (stopWatchFirst) finish(reasonStatus, null);
          }
        };

        const scheduleGrantedProbe = () => {
          if (settled || fallbackProbeTimer !== null) return;
          fallbackProbeTimer = setTimeout(() => {
            if (!settled && !bestFix) {
              tryLowAccuracyFallback("timeout", false);
            }
          }, 10000);
        };

        if (navigator.permissions && typeof navigator.permissions.query === "function") {
          navigator.permissions
            .query({ name: "geolocation" })
            .then((perm) => {
              if (settled || !perm) return;
              permRef = perm;
              if (perm.state === "granted") {
                scheduleGrantedProbe();
              } else if (perm.state === "prompt") {
                perm.onchange = () => {
                  if (perm.state === "granted") {
                    scheduleGrantedProbe();
                  } else if (perm.state === "denied") {
                    finish("denied", null);
                  }
                };
              }
            })
            .catch(() => {});
        }

        try {
          watchId = navigator.geolocation.watchPosition(
            (pos) => {
              const coords = pos && pos.coords;
              const lat = coords && coords.latitude;
              const lon = coords && coords.longitude;
              if (!isValidCoordinates(lat, lon)) return;

              const accuracy =
                coords && Number.isFinite(coords.accuracy) ? coords.accuracy : 99999;

              if (!bestFix || accuracy < bestFix.accuracy) {
                bestFix = { lat, lon, accuracy };
              }

              if (accuracy <= 1500) {
                finish("ok", bestFix);
                return;
              }

              if (refineTimer === null) {
                refineTimer = setTimeout(() => {
                  if (bestFix) finish("ok", bestFix);
                }, 4500);
              }
            },
            (err) => {
              if (err && err.code === 1) {
                finish("denied", null);
              } else {
                tryLowAccuracyFallback("unavailable", true);
              }
            },
            { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 }
          );

          mainTimer = setTimeout(() => {
            tryLowAccuracyFallback("timeout", true);
          }, timeoutMs);
        } catch (_) {
          tryLowAccuracyFallback("error", true);
        }
      });
    }

    getAutoCoords(allowStale = false) {
      try {
        const raw = localStorage.getItem("calcium_weather_auto_city");
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && isValidCoordinates(parsed.lat, parsed.lon) && parsed.label) {
          const ageMs = Date.now() - (parsed.ts || 0);
          if (allowStale || ageMs < 30 * 60 * 1000) {
            return parsed;
          }
        }
      } catch (_) {}
      return null;
    }

    saveAutoCoords(lat, lon, label) {
      try {
        localStorage.setItem(
          "calcium_weather_auto_city",
          JSON.stringify({ lat: Number(lat), lon: Number(lon), label, ts: Date.now() })
        );
      } catch (_) {}
    }

    async fetchJsonWithTimeout(url, timeoutMs = 3000) {
      const ctrl = typeof AbortController === "function" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        const res = await fetch(url, {
          cache: "no-store",
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (!res.ok) return null;
        return await res.json();
      } catch (_) {
        return null;
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    async detectIpLocation() {
      const tryIpWho = async () => {
        const d1 = await this.fetchJsonWithTimeout("https://ipwho.is/", 2600);
        if (d1 && d1.success !== false && isValidCoordinates(d1.latitude, d1.longitude)) {
          return {
            lat: Number(d1.latitude.toFixed(4)),
            lon: Number(d1.longitude.toFixed(4)),
            label: d1.city || d1.region || d1.country || "Your City",
          };
        }
        throw new Error("ipwho failed");
      };

      const tryGeoJs = async () => {
        const d2 = await this.fetchJsonWithTimeout("https://get.geojs.io/v1/ip/geo.json", 2600);
        if (d2 && d2.latitude != null && d2.longitude != null) {
          const lat = Number(d2.latitude);
          const lon = Number(d2.longitude);
          if (isValidCoordinates(lat, lon)) {
            return {
              lat: Number(lat.toFixed(4)),
              lon: Number(lon.toFixed(4)),
              label: d2.city || d2.region || d2.country || "Your City",
            };
          }
        }
        throw new Error("geojs failed");
      };

      try {
        return await Promise.any([tryIpWho(), tryGeoJs()]);
      } catch (_) {
        const d3 = await this.fetchJsonWithTimeout(
          "https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en",
          2800
        );
        if (d3 && isValidCoordinates(d3.latitude, d3.longitude)) {
          return {
            lat: Number(d3.latitude.toFixed(4)),
            lon: Number(d3.longitude.toFixed(4)),
            label: d3.city || d3.principalSubdivision || d3.locality || "Your City",
          };
        }
        return null;
      }
    }

    async resolvePlaceName(lat, lon) {
      try {
        const url =
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}` +
          `&longitude=${encodeURIComponent(lon)}&localityLanguage=en`;
        const data = await this.fetchJsonWithTimeout(url, 3000);
        const bdcName = data && (data.city || data.locality || data.principalSubdivision);
        if (bdcName) return bdcName;
      } catch (_) {}

      try {
        const nomUrl =
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}` +
          `&lon=${encodeURIComponent(lon)}&zoom=12&accept-language=en`;
        const nom = await this.fetchJsonWithTimeout(nomUrl, 3000);
        const addr = nom && nom.address;
        const nomName =
          addr &&
          (addr.city ||
            addr.town ||
            addr.village ||
            addr.suburb ||
            addr.county ||
            addr.state_district ||
            addr.state);
        if (nomName) return nomName;
      } catch (_) {}

      return "Near You";
    }

    async searchAndSetCity(cityQuery) {
      const q = (cityQuery || "").trim();
      if (!q) return false;
      const condEl = document.getElementById("weatherCond");
      if (condEl) condEl.textContent = "Searching city...";

      try {
        const url =
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}` +
          `&count=1&language=en&format=json`;
        const data = await this.fetchJsonWithTimeout(url, 4500);
        const hit = data && data.results && data.results[0];
        if (!hit) {
          if (condEl) condEl.textContent = `City "${q}" not found`;
          setTimeout(() => this.updateStatusBadge(), 2200);
          return false;
        }

        this.locationLookupId = (this.locationLookupId || 0) + 1;
        if (typeof this.cancelActiveGeoWatch === "function") {
          this.cancelActiveGeoWatch();
          this.cancelActiveGeoWatch = null;
        }
        const reqId = (this.latestRequestId || 0) + 1;
        this.latestRequestId = reqId;
        this.saveManualCoords(hit.latitude, hit.longitude, hit.name);
        await this.queryOpenMeteo(hit.latitude, hit.longitude, hit.name, reqId);
        return true;
      } catch (_) {
        this.updateStatusBadge();
        return false;
      }
    }

    async queryOpenMeteo(lat, lon, placeName, requestId) {
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
          `&longitude=${encodeURIComponent(lon)}&current=temperature_2m,weather_code,wind_speed_10m,is_day`;
        const data = await this.fetchJsonWithTimeout(url, 4500);
        const cur = data && data.current;
        if (!cur) {
          if (typeof requestId !== "number" || requestId >= (this.latestRequestId || 0)) {
            if (placeName) this.liveMeta.place = placeName;
            this.updateStatusBadge();
          }
          return;
        }
        if (typeof requestId === "number" && requestId < (this.latestRequestId || 0)) return;

        if (typeof cur.is_day === "number") {
          this.liveIsDay = cur.is_day === 1;
        }
        this.liveMeta = {
          tempC: cur.temperature_2m,
          windKmh: cur.wind_speed_10m,
          place: placeName || DEFAULT_COORDS.label,
        };
        this.liveClimate = mapWmoToClimate(
          cur.weather_code,
          cur.wind_speed_10m,
          this.liveIsDay
        );

        this.saveWeatherCache({
          lat: Number(lat),
          lon: Number(lon),
          place: this.liveMeta.place,
          tempC: cur.temperature_2m,
          windKmh: cur.wind_speed_10m,
          weatherCode: cur.weather_code,
          isDay: this.liveIsDay,
          climate: this.liveClimate,
        });

        if (this.selectedMode === "live") {
          this.applyClimate(this.liveClimate);
        } else {
          this.updateStatusBadge();
        }
      } catch (_) {
        if (typeof requestId !== "number" || requestId >= (this.latestRequestId || 0)) {
          if (placeName) this.liveMeta.place = placeName;
          this.updateStatusBadge();
        }
      }
    }

    async fetchIpFallback(lookupId = this.locationLookupId) {
      const ipLoc = await this.detectIpLocation();
      if (lookupId !== this.locationLookupId || this.gpsResolvedLookupId === lookupId) return false;
      if (ipLoc) {
        const reqId = (this.latestRequestId || 0) + 1;
        this.latestRequestId = reqId;
        this.saveAutoCoords(ipLoc.lat, ipLoc.lon, ipLoc.label);
        await this.queryOpenMeteo(ipLoc.lat, ipLoc.lon, ipLoc.label, reqId);
        return true;
      }
      this.updateStatusBadge();
      return false;
    }

    async getGeoPermissionState() {
      try {
        if (navigator.permissions && typeof navigator.permissions.query === "function") {
          const perm = await navigator.permissions.query({ name: "geolocation" });
          return perm ? perm.state : null;
        }
      } catch (_) {}
      return null;
    }

    updatePlaceTitle(accuracy) {
      const placeBtn = document.getElementById("weatherPlaceBtn");
      if (!placeBtn) return;
      if (typeof accuracy === "number" && accuracy <= 3000) {
        placeBtn.title = `Exact location (±${Math.round(accuracy)} m) • Click to change city`;
      } else if (typeof accuracy === "number" && accuracy > 10000) {
        placeBtn.title = `Approximate browser location (±${Math.round(accuracy / 1000)} km) • Click to change city`;
      } else {
        placeBtn.title = "Tracked browser location • Click to change city";
      }
    }

    async fetchLiveWeather(forcePrompt = false) {
      const condEl = document.getElementById("weatherCond");
      const placeEl = document.getElementById("weatherPlace");
      const locBtn = document.getElementById("weatherLocateBtn");
      const lookupId = (this.locationLookupId || 0) + 1;
      this.locationLookupId = lookupId;

      const queryCoords = async (coords) => {
        if (!coords || lookupId !== this.locationLookupId) return;
        const reqId = (this.latestRequestId || 0) + 1;
        this.latestRequestId = reqId;
        await this.queryOpenMeteo(coords.lat, coords.lon, coords.label, reqId);
      };

      const applyGpsFix = async (fix) => {
        if (!fix || lookupId !== this.locationLookupId) return false;
        this.gpsResolvedLookupId = lookupId;
        const geoReqId = (this.latestRequestId || 0) + 1;
        this.latestRequestId = geoReqId;
        const placeName = await this.resolvePlaceName(fix.lat, fix.lon);
        if (lookupId !== this.locationLookupId) return false;
        this.saveGpsCoords(fix.lat, fix.lon, placeName, fix.accuracy);
        this.updatePlaceTitle(fix.accuracy);
        await this.queryOpenMeteo(fix.lat, fix.lon, placeName, geoReqId);
        return true;
      };

      const fallbackToIpOrCached = async (gpsStatus) => {
        if (lookupId !== this.locationLookupId) return;
        const placeBtn = document.getElementById("weatherPlaceBtn");
        if (placeBtn) {
          placeBtn.title =
            gpsStatus === "denied"
              ? "Location permission blocked in browser (using IP) • Click to change city"
              : "IP-based location (precise GPS unavailable) • Click to change city";
        }

        if (!forcePrompt) {
          const freshAuto = this.getAutoCoords(false);
          if (freshAuto) {
            await queryCoords(freshAuto);
            return;
          }
        }

        if (condEl && this.liveMeta.tempC == null) {
          condEl.textContent =
            gpsStatus === "denied" && !window.isSecureContext
              ? "Needs HTTPS/localhost • Using IP..."
              : "Using IP location...";
        }
        if (await this.fetchIpFallback(lookupId)) {
          return;
        }

        if (lookupId !== this.locationLookupId) return;
        const fallback =
          this.getGpsCoords(true) || this.getAutoCoords(true) || DEFAULT_COORDS;
        await queryCoords(fallback);
      };

      if (forcePrompt) {
        try {
          localStorage.removeItem("calcium_geo_declined");
          localStorage.removeItem("calcium_weather_manual_city");
        } catch (_) {}
      } else {
        const manual = this.getManualCoords();
        if (manual) {
          await queryCoords(manual);
          return;
        }

        const freshGps = this.getGpsCoords(false);
        if (freshGps) {
          this.updatePlaceTitle(freshGps.accuracy);
          await queryCoords(freshGps);
          return;
        }

        const permState = await this.getGeoPermissionState();
        if (lookupId !== this.locationLookupId) return;
        if (permState === "granted") {
          try {
            localStorage.removeItem("calcium_geo_declined");
          } catch (_) {}
        } else {
          let declined = false;
          try {
            declined = localStorage.getItem("calcium_geo_declined") === "1";
          } catch (_) {}
          if (permState === "denied" || declined) {
            await fallbackToIpOrCached("denied");
            return;
          }
        }

        // Populate IP/cached weather right away in background so user never waits 15s for GPS
        const cachedAuto = this.getAutoCoords(true);
        if (cachedAuto) {
          queryCoords(cachedAuto);
        } else if (this.liveMeta.tempC == null) {
          this.fetchIpFallback(lookupId);
        }
      }

      if (locBtn) locBtn.classList.add("is-locating");
      if (
        placeEl &&
        (forcePrompt || !this.liveMeta.place || this.liveMeta.place === "Locating...")
      ) {
        placeEl.textContent = "Locating...";
      }
      if (condEl && (forcePrompt || this.liveMeta.tempC == null)) {
        condEl.textContent = "Tracking location...";
      }

      try {
        const gpsRes = await this.requestGpsLocation(forcePrompt ? 20000 : 15000);
        if (lookupId !== this.locationLookupId || (gpsRes && gpsRes.status === "cancelled")) {
          return;
        }

        if (gpsRes && gpsRes.fix) {
          await applyGpsFix(gpsRes.fix);
          return;
        }

        if (gpsRes && gpsRes.status === "denied") {
          try {
            localStorage.setItem("calcium_geo_declined", "1");
          } catch (_) {}
        } else if (forcePrompt) {
          const recentGps = this.getGpsCoords(false);
          if (recentGps) {
            this.updatePlaceTitle(recentGps.accuracy);
            await queryCoords(recentGps);
            return;
          }
        }

        await fallbackToIpOrCached(gpsRes ? gpsRes.status : "unavailable");
      } finally {
        if (locBtn && lookupId === this.locationLookupId) {
          locBtn.classList.remove("is-locating");
        }
      }
    }

    hasBlockingOverlay() {
      if (document.querySelector(".rm-active, .lobby-visible")) return true;
      const sturm = document.getElementById("sturmOverlay");
      return Boolean(sturm && sturm.style.opacity === "1");
    }

    syncVisibility() {
      const shouldRun = !document.hidden && !this.hasBlockingOverlay();
      if (this.renderer3d) {
        this.renderer3d.setActive(shouldRun);
      } else if (shouldRun && this.threeBootScheduled && document.readyState === "complete") {
        this.ensure3DRenderer(false);
      }
    }

    bindEvents() {
      document.addEventListener("visibilitychange", () => this.syncVisibility());

      const observer = new MutationObserver(() => this.syncVisibility());
      [
        "readModeOverlay",
        "planningModeOverlay",
        "friendsModeOverlay",
        "squadLobbyOverlay",
        "sturmOverlay",
      ].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          observer.observe(el, {
            attributes: true,
            attributeFilter: ["class", "style"],
          });
        }
      });

      document.querySelectorAll(".weather-pill").forEach((btn) => {
        btn.addEventListener("click", () => this.setClimate(btn.dataset.climate));
      });

      const animSelect = document.getElementById("weatherAnimSelect");
      if (animSelect) {
        animSelect.addEventListener("change", (e) => {
          this.setClimate(e.target.value);
        });
      }

      const locBtn = document.getElementById("weatherLocateBtn");
      if (locBtn) {
        locBtn.addEventListener("click", () => {
          this.setClimate("live", true);
          this.fetchLiveWeather(true);
        });
      }

      const timeBtn = document.getElementById("weatherTimeBtn");
      if (timeBtn) {
        timeBtn.addEventListener("click", () => {
          this.toggleDayNight();
        });
      }

      const placeBtn = document.getElementById("weatherPlaceBtn");
      const cityForm = document.getElementById("weatherCityForm");
      const cityInput = document.getElementById("weatherCityInput");
      const cityCancel = document.getElementById("weatherCityCancel");
      const weatherMeta = document.querySelector(".weather-meta");

      const toggleCityEditor = (open) => {
        if (!cityForm || !weatherMeta) return;
        cityForm.hidden = !open;
        weatherMeta.hidden = open;
        if (open && cityInput) {
          cityInput.value =
            this.liveMeta.place && this.liveMeta.place !== "Locating..."
              ? this.liveMeta.place
              : "";
          cityInput.focus();
          cityInput.select();
        }
      };

      if (placeBtn && cityForm) {
        placeBtn.addEventListener("click", () => toggleCityEditor(true));
        cityForm.addEventListener("submit", async (e) => {
          e.preventDefault();
          const val = cityInput ? cityInput.value : "";
          toggleCityEditor(false);
          await this.searchAndSetCity(val);
        });
        if (cityCancel) {
          cityCancel.addEventListener("click", () => toggleCityEditor(false));
        }
      }
    }
  }

  const controller = new WeatherSceneController();
  window.CalciumWeather3D = {
    setClimate: (mode) => controller.setClimate(mode),
    refreshLiveWeather: () => controller.fetchLiveWeather(true),
    setCity: (name) => controller.searchAndSetCity(name),
  };
})();
