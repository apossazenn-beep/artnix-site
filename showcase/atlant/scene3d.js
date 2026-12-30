import * as THREE from 'three';

/* ==========================================================================
   АТЛАНТ: Процедурная 3D-архитектура клубного дома на склоне (Three.js r170)
   100% процедурные геометрия, CanvasTexture и GLSL-шейдеры. 0 внешних ассетов.
   ACESFilmicToneMapping + PCFSoftShadowMap 2048 + PMREM без EffectComposer.
   ========================================================================== */

const LIGHT_PRESETS = {
  morning: {
    zenith: new THREE.Color('#ACC5DF'),
    mid: new THREE.Color('#D1DFEB'),
    horizon: new THREE.Color('#EAE6DF'),
    fog: new THREE.Color('#E8E6E1'),
    fogDensity: 0.0108,
    sunPos: new THREE.Vector3(36.0, 7.2, 5.5),
    sunColor: new THREE.Color('#FFD8AA'),
    sunIntensity: 3.45,
    hemiSky: new THREE.Color('#B2CCE8'),
    hemiGround: new THREE.Color('#B6A896'),
    hemiIntensity: 0.55,
    fillColor: new THREE.Color('#C4D6E8'),
    fillIntensity: 0.10,
    sunsetGlow: 0.04,
    interiorLight: 0.14,
    glassOpacity: 0.72,
    exposure: 1.04,
    envIntensity: 0.96
  },
  day: {
    zenith: new THREE.Color('#9CC0E4'),
    mid: new THREE.Color('#CCE0F0'),
    horizon: new THREE.Color('#EFECE5'),
    fog: new THREE.Color('#EEEBE3'),
    fogDensity: 0.0098,
    sunPos: new THREE.Vector3(-8.5, 36.0, 21.0),
    sunColor: new THREE.Color('#FFFDF8'),
    sunIntensity: 3.70,
    hemiSky: new THREE.Color('#B8D6F4'),
    hemiGround: new THREE.Color('#D4C8B4'),
    hemiIntensity: 0.72,
    fillColor: new THREE.Color('#DCE5EE'),
    fillIntensity: 0.16,
    sunsetGlow: 0.0,
    interiorLight: 0.0,
    glassOpacity: 0.72,
    exposure: 1.02,
    envIntensity: 1.06
  },
  sunset: {
    zenith: new THREE.Color('#1B202A'),
    mid: new THREE.Color('#463C44'),
    horizon: new THREE.Color('#B87D52'),
    fog: new THREE.Color('#28252B'),
    fogDensity: 0.0124,
    sunPos: new THREE.Vector3(-32.0, 4.6, 2.0),
    sunColor: new THREE.Color('#FF9A52'),
    sunIntensity: 1.72,
    hemiSky: new THREE.Color('#3B3C50'),
    hemiGround: new THREE.Color('#1E1A1D'),
    hemiIntensity: 0.42,
    fillColor: new THREE.Color('#48445A'),
    fillIntensity: 0.15,
    sunsetGlow: 1.0,
    interiorLight: 1.0,
    glassOpacity: 0.38,
    exposure: 1.08,
    envIntensity: 0.76
  }
};

const TIER_EXPLODE_OFFSETS = {
  parking: 0.0,
  lobby: 1.9,
  residences: 3.7,
  penthouse: 6.0
};

const TIER_FOCUS_Y = {
  parking: -0.6,
  lobby: 3.4,
  residences: 13.0,
  penthouse: 23.4
};

const RESIDENCE_BLOCKS = [
  { minFloor: 2, maxFloor: 5, yBase: 3.2, floors: 4, w: 11.4, d: 8.4, ox: -0.65, oz: 0.35, loggiaCorner: 'fr' },
  { minFloor: 6, maxFloor: 9, yBase: 7.4, floors: 4, w: 11.0, d: 8.2, ox: 0.85, oz: -0.25, loggiaCorner: 'fl' },
  { minFloor: 10, maxFloor: 13, yBase: 11.6, floors: 4, w: 10.2, d: 7.8, ox: -0.35, oz: -0.4, loggiaCorner: 'fr' }
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const damp = (curr, target, lambda, dt) => curr + (target - curr) * (1 - Math.exp(-lambda * dt));

/* ==========================================================================
   Procedural CanvasTextures (Travertine, Fluted Concrete, Limestone Terrain)
   ========================================================================== */
function createSeededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createTravertineTextures() {
  const size = 512;
  const rand = createSeededRand(4019);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  actx.fillStyle = '#DACDBB';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = '#C8C8C8';
  rctx.fillRect(0, 0, size, size);

  // Horizontal layered mineral strata (tactile honed Roman travertine)
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.052) * 0.52 + Math.sin(y * 0.145) * 0.36 + (rand() - 0.5) * 0.42;
    const tone = Math.round(211 + wave * 20);
    const r = Math.min(238, Math.max(176, tone + 10));
    const g = Math.min(226, Math.max(164, tone - 3));
    const b = Math.min(210, Math.max(148, tone - 20));
    actx.fillStyle = `rgba(${r},${g},${b},0.80)`;
    actx.fillRect(0, y, size, 2 + (rand() > 0.6 ? 2 : 0));

    const bv = Math.round(128 + wave * 26);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y, size, 2);

    const rv = Math.round(200 - wave * 18);
    rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rctx.fillRect(0, y, size, 2);
  }

  // Elongated natural travertine mineral pores
  for (let i = 0; i < 560; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 7 + rand() * 30;
    const h = 1.2 + rand() * 2.4;
    const dark = rand() > 0.32;
    actx.fillStyle = dark ? 'rgba(154, 138, 116, 0.38)' : 'rgba(248, 242, 232, 0.30)';
    actx.fillRect(x, y, w, h);
    bctx.fillStyle = dark ? 'rgba(64, 64, 64, 0.54)' : 'rgba(164, 164, 164, 0.34)';
    bctx.fillRect(x, y, w, h);
    rctx.fillStyle = dark ? 'rgba(240, 240, 240, 0.50)' : 'rgba(176, 176, 176, 0.32)';
    rctx.fillRect(x, y, w, h);
  }

  // Crisp architectural ashlar stone joint grid
  const rows = 6;
  const rowH = size / rows;
  actx.strokeStyle = 'rgba(128, 114, 96, 0.56)';
  actx.lineWidth = 1.8;
  bctx.strokeStyle = 'rgba(28, 28, 28, 0.85)';
  bctx.lineWidth = 2.4;
  rctx.strokeStyle = 'rgba(246, 246, 246, 0.72)';
  rctx.lineWidth = 2.2;

  for (let row = 0; row < rows; row++) {
    const y = Math.round(row * rowH) + 0.5;
    [actx, bctx, rctx].forEach((ctx) => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    });
    const cols = 3;
    const offset = (row % 2) * (size / (cols * 2));
    for (let col = 0; col < cols; col++) {
      const x = Math.round((col * (size / cols) + offset) % size) + 0.5;
      [actx, bctx, rctx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      });
    }
  }

  const configure = (canvas, isColor) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2.6, 1.8);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    map: configure(albedoCanvas, true),
    bumpMap: configure(bumpCanvas, false),
    roughnessMap: configure(roughCanvas, false)
  };
}

function createFlutedConcreteTextures() {
  const size = 512;
  const rand = createSeededRand(9921);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const ribs = 48;
  const ribW = size / ribs;

  for (let i = 0; i < ribs; i++) {
    const x = i * ribW;
    const gradA = actx.createLinearGradient(x, 0, x + ribW, 0);
    gradA.addColorStop(0.0, '#2F3237');
    gradA.addColorStop(0.32, '#4A4E55');
    gradA.addColorStop(0.68, '#45484E');
    gradA.addColorStop(1.0, '#2C2F34');
    actx.fillStyle = gradA;
    actx.fillRect(x, 0, ribW + 0.5, size);

    const gradB = bctx.createLinearGradient(x, 0, x + ribW, 0);
    gradB.addColorStop(0.0, '#222222');
    gradB.addColorStop(0.45, '#DCDCDC');
    gradB.addColorStop(0.6, '#C8C8C8');
    gradB.addColorStop(1.0, '#222222');
    bctx.fillStyle = gradB;
    bctx.fillRect(x, 0, ribW + 0.5, size);
  }

  for (let i = 0; i < 600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const h = 2 + rand() * 10;
    actx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
    actx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3.5, 1.0);
  map.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3.5, 1.0);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

function createTerrainTexture() {
  const size = 256;
  const rand = createSeededRand(7711);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#DED9CF';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(250, 246, 238, 0.16)' : 'rgba(155, 146, 132, 0.14)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ==========================================================================
   Custom Sky Dome Shader + PMREM Environment Generator
   ========================================================================== */
function createSkyDome() {
  const uniforms = {
    uZenith: { value: LIGHT_PRESETS.morning.zenith.clone() },
    uMid: { value: LIGHT_PRESETS.morning.mid.clone() },
    uHorizon: { value: LIGHT_PRESETS.morning.horizon.clone() },
    uSunDir: { value: LIGHT_PRESETS.morning.sunPos.clone().normalize() },
    uSunColor: { value: LIGHT_PRESETS.morning.sunColor.clone() },
    uSunsetGlow: { value: LIGHT_PRESETS.morning.sunsetGlow }
  };

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying vec3 vWorldDir;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunsetGlow;

      float hash12(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.25, 1.0);

        float tLow = smoothstep(-0.08, 0.24, h);
        float tHigh = smoothstep(0.18, 0.78, h);
        vec3 sky = mix(uHorizon, uMid, tLow);
        sky = mix(sky, uZenith, tHigh);

        // Soft solar scattering halo and noble twilight horizon (zero neon-orange burn)
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float haloWide = pow(sunDot, 12.0) * mix(0.20, 0.24, uSunsetGlow);
        float haloCore = pow(sunDot, 52.0) * mix(0.28, 0.34, uSunsetGlow);
        float horizonWarmth = exp(-abs(h - 0.03) * 5.4) * uSunsetGlow * (0.12 + 0.20 * pow(sunDot, 2.5));

        sky += uSunColor * (haloWide + haloCore);
        sky += vec3(0.80, 0.52, 0.32) * horizonWarmth;

        // Subtle below-horizon ground blend
        float below = smoothstep(0.0, -0.22, h);
        sky = mix(sky, uHorizon * mix(0.94, 0.28, uSunsetGlow), below);

        // Anti-banding dither
        float dither = (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
        gl_FragColor = vec4(sky + dither, 1.0);
      }
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), mat);
  mesh.frustumCulled = false;
  return { mesh, uniforms, material: mat };
}

function bakePresetEnvMap(pmremGenerator, preset) {
  const miniScene = new THREE.Scene();

  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uZenith: { value: preset.zenith.clone() },
      uMid: { value: preset.mid.clone() },
      uHorizon: { value: preset.horizon.clone() },
      uSunDir: { value: preset.sunPos.clone().normalize() },
      uSunColor: { value: preset.sunColor.clone() },
      uSunsetGlow: { value: preset.sunsetGlow }
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying vec3 vDir;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunsetGlow;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.4, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(-0.05, 0.25, h));
        col = mix(col, uZenith, smoothstep(0.2, 0.78, h));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * (pow(s, 14.0) * 1.4 + pow(s, 64.0) * 3.0);
        col = mix(col, uHorizon * 0.65, smoothstep(0.0, -0.35, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), domeMat);
  miniScene.add(dome);

  // Subtle architectural bounce cards so anodized bronze catches crisp specular highlights
  const bounceGeo = new THREE.PlaneGeometry(8, 5);
  const bounceMat1 = new THREE.MeshBasicMaterial({
    color: preset.sunColor.clone().multiplyScalar(1.5),
    side: THREE.DoubleSide
  });
  const bounce1 = new THREE.Mesh(bounceGeo, bounceMat1);
  bounce1.position.copy(preset.sunPos).normalize().multiplyScalar(11);
  bounce1.lookAt(0, 0, 0);
  miniScene.add(bounce1);

  const bounceMat2 = new THREE.MeshBasicMaterial({
    color: preset.hemiSky.clone().multiplyScalar(1.2),
    side: THREE.DoubleSide
  });
  const bounce2 = new THREE.Mesh(bounceGeo, bounceMat2);
  bounce2.position.set(-8, 6, 9);
  bounce2.lookAt(0, 0, 0);
  miniScene.add(bounce2);

  const rt = pmremGenerator.fromScene(miniScene, 0.03);
  dome.geometry.dispose();
  domeMat.dispose();
  bounceGeo.dispose();
  bounceMat1.dispose();
  bounceMat2.dispose();

  return rt;
}

/* ==========================================================================
   Custom Interior Windows Shader (warm architectural rooms on sunset)
   ========================================================================== */
function createInteriorGlowMaterial(floorHeight = 1.05, seedOffset = 0.0) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunsetGlow: { value: LIGHT_PRESETS.morning.sunsetGlow },
      uFloorHeight: { value: floorHeight },
      uSeedOffset: { value: seedOffset },
      uDimFactor: { value: 1.0 }
    },
    vertexShader: `
      varying vec3 vLocalPos;
      varying vec3 vNormal;
      void main() {
        vLocalPos = position;
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision mediump float;
      varying vec3 vLocalPos;
      varying vec3 vNormal;
      uniform float uSunsetGlow;
      uniform float uFloorHeight;
      uniform float uSeedOffset;
      uniform float uDimFactor;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        // Horizontal coordinate along facade perimeter
        float horiz = vLocalPos.x * 0.72 + vLocalPos.z * 0.88;
        float floorIdx = floor((vLocalPos.y + 10.0) / uFloorHeight);
        float floorFrac = fract((vLocalPos.y + 10.0) / uFloorHeight);

        float roomIdx = floor((horiz + 20.0) / 2.05);
        float roomFrac = fract((horiz + 20.0) / 2.05);

        float r1 = hash21(vec2(roomIdx + uSeedOffset, floorIdx * 1.7 + uSeedOffset));
        float r2 = hash21(vec2(roomIdx * 2.3 + 4.1, floorIdx + uSeedOffset));

        // Architectural slab & mullion dark masks
        float slabMask = smoothstep(0.05, 0.14, floorFrac) * (1.0 - smoothstep(0.84, 0.95, floorFrac));
        float wallMask = smoothstep(0.04, 0.10, roomFrac) * (1.0 - smoothstep(0.90, 0.96, roomFrac));

        // Daytime cool deep architectural interior recess
        vec3 dayInterior = mix(vec3(0.08, 0.11, 0.14), vec3(0.16, 0.20, 0.24), floorFrac * 0.65 + r2 * 0.35);

        // Warm sunset apartment light distribution (jewel-like 2700K/3000K glow vs dark pauses)
        float isLit = smoothstep(0.26, 0.44, r1);
        float brightness = mix(0.04, 0.85 + 0.72 * r2, isLit);
        vec3 warm2700 = vec3(1.0, 0.66, 0.28);
        vec3 warm3000 = vec3(1.0, 0.88, 0.62);
        vec3 roomWarm = mix(warm2700, warm3000, r2);

        // Ceiling downlight gradient inside each room
        float ceilingGlow = mix(0.62, 1.38, smoothstep(0.14, 0.88, floorFrac));
        float depthShade = 0.78 + 0.22 * sin(roomFrac * 3.14159);

        vec3 sunsetInterior = mix(
          vec3(0.05, 0.05, 0.07),
          roomWarm * brightness * ceilingGlow * depthShade * 3.25,
          slabMask * wallMask
        );

        vec3 col = mix(dayInterior * (0.65 + 0.35 * slabMask), sunsetInterior, uSunsetGlow);
        col *= uDimFactor;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/* ==========================================================================
   Helper: Add matrix to InstancedMesh list
   ========================================================================== */
function buildInstancedMesh(geometry, material, matrices, castShadow = true, receiveShadow = true) {
  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, matrices.length));
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function makeTransformMatrix(x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry);
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  return m;
}

/* ==========================================================================
   Main Scene Factory
   ========================================================================== */
export function createAtlantScene(canvas, options = {}) {
  const embedMode = options.embedMode === 'hero' || options.embedMode === 'lab' ? options.embedMode : null;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LIGHT_PRESETS.morning.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(LIGHT_PRESETS.morning.fog.getHex(), LIGHT_PRESETS.morning.fogDensity);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.4, 240);

  // Sky & PMREM environment maps (pre-baked once for 0 stutter)
  const sky = createSkyDome();
  scene.add(sky.mesh);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  let envMaps;
  if (embedMode === 'hero') {
    const sunsetEnv = bakePresetEnvMap(pmrem, LIGHT_PRESETS.sunset);
    envMaps = { morning: sunsetEnv, day: sunsetEnv, sunset: sunsetEnv };
    scene.environment = sunsetEnv.texture;
  } else {
    envMaps = {
      morning: bakePresetEnvMap(pmrem, LIGHT_PRESETS.morning),
      day: bakePresetEnvMap(pmrem, LIGHT_PRESETS.day),
      sunset: bakePresetEnvMap(pmrem, LIGHT_PRESETS.sunset)
    };
    scene.environment = envMaps.morning.texture;
  }
  pmrem.dispose();

  // Lights
  const sunLight = new THREE.DirectionalLight(LIGHT_PRESETS.morning.sunColor, LIGHT_PRESETS.morning.sunIntensity);
  sunLight.position.copy(LIGHT_PRESETS.morning.sunPos);
  sunLight.castShadow = true;
  const shadowSize = embedMode ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 26;
  sunLight.shadow.camera.bottom = -12;
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 78;
  sunLight.shadow.bias = -0.0004;
  sunLight.shadow.normalBias = 0.035;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(
    LIGHT_PRESETS.morning.hemiSky,
    LIGHT_PRESETS.morning.hemiGround,
    LIGHT_PRESETS.morning.hemiIntensity
  );
  scene.add(hemiLight);

  const fillLight = new THREE.DirectionalLight(LIGHT_PRESETS.morning.fillColor, LIGHT_PRESETS.morning.fillIntensity);
  fillLight.position.set(-18, 14, -14);
  scene.add(fillLight);

  // Textures & Shared Materials
  const travTex = createTravertineTextures();
  const concTex = createFlutedConcreteTextures();
  const terrTex = createTerrainTexture();

  const makeTierTravertine = () =>
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: travTex.map,
      bumpMap: travTex.bumpMap,
      bumpScale: 0.032,
      roughnessMap: travTex.roughnessMap,
      roughness: 0.8,
      metalness: 0.02,
      envMapIntensity: 0.65
    });

  const makeTierBronze = () =>
    new THREE.MeshStandardMaterial({
      color: 0x8e6d49,
      metalness: 0.84,
      roughness: 0.27,
      envMapIntensity: 1.4
    });

  const makeTierGlass = () =>
    new THREE.MeshPhysicalMaterial({
      color: 0x6c8499,
      metalness: 0.12,
      roughness: 0.06,
      transparent: true,
      opacity: 0.72,
      ior: 1.52,
      reflectivity: 0.96,
      envMapIntensity: 1.85
    });

  const makeTierBalustrade = () =>
    new THREE.MeshPhysicalMaterial({
      color: 0xdce7ee,
      metalness: 0.05,
      roughness: 0.08,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      envMapIntensity: 1.4
    });

  const matConcrete = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: concTex.map,
    bumpMap: concTex.bumpMap,
    bumpScale: 0.048,
    roughness: 0.9,
    metalness: 0.06,
    envMapIntensity: 0.45
  });

  const matDarkReveal = new THREE.MeshStandardMaterial({
    color: 0x26282c,
    roughness: 0.78,
    metalness: 0.24,
    envMapIntensity: 0.55
  });

  const matTerrain = new THREE.MeshStandardMaterial({
    color: 0xe3dfd6,
    map: terrTex,
    roughness: 0.94,
    metalness: 0.01,
    envMapIntensity: 0.36
  });

  const matWater = new THREE.MeshPhysicalMaterial({
    color: 0x2e3940,
    roughness: 0.05,
    metalness: 0.14,
    reflectivity: 0.98,
    envMapIntensity: 1.85
  });

  const matFoliage = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.94,
    metalness: 0.0,
    flatShading: true,
    envMapIntensity: 0.28
  });

  const matTrunk = new THREE.MeshStandardMaterial({
    color: 0x4b4238,
    roughness: 0.88,
    metalness: 0.06,
    flatShading: true,
    envMapIntensity: 0.28
  });

  // Per-tier materials (so Scene 2 dimming highlights the active tier cleanly)
  const tierMaterials = {
    parking: {
      stone: makeTierTravertine(),
      bronze: makeTierBronze(),
      concrete: matConcrete
    },
    lobby: {
      stone: makeTierTravertine(),
      bronze: makeTierBronze(),
      glass: makeTierGlass(),
      balustrade: makeTierBalustrade(),
      interior: createInteriorGlowMaterial(3.0, 1.3)
    },
    residences: {
      stone: makeTierTravertine(),
      bronze: makeTierBronze(),
      glass: makeTierGlass(),
      balustrade: makeTierBalustrade(),
      interior: createInteriorGlowMaterial(1.05, 5.7)
    },
    penthouse: {
      stone: makeTierTravertine(),
      bronze: makeTierBronze(),
      glass: makeTierGlass(),
      balustrade: makeTierBalustrade(),
      interior: createInteriorGlowMaterial(3.1, 9.2)
    }
  };

  const interiorShaders = [
    tierMaterials.lobby.interior,
    tierMaterials.residences.interior,
    tierMaterials.penthouse.interior
  ];

  const glassMaterials = [
    tierMaterials.lobby.glass,
    tierMaterials.residences.glass,
    tierMaterials.penthouse.glass
  ];

  // Subtle emissive warm strip materials (parking portal & roof soffit)
  const matWarmStrip = new THREE.MeshStandardMaterial({
    color: 0xffd59e,
    emissive: new THREE.Color('#FFAA55'),
    emissiveIntensity: 0.2,
    roughness: 0.35
  });

  // =========================================================================
  // 1. TERRAIN & SCULPTURAL HILLSIDE CONTOURS
  // =========================================================================
  const terrainGroup = new THREE.Group();
  scene.add(terrainGroup);

  // 7 stepped organic limestone contours strictly flush below plinth base (Y = -2.40) in front,
  // rising naturally into the hillside strictly behind the building (Z < -5.8)
  const contourSpecs = [
    { r: 62, h: 1.4, y: -4.25, x: 0.0, z: 4.0, segs: 48 },
    { r: 46, h: 0.72, y: -3.32, x: -0.6, z: 1.8, segs: 42 },
    { r: 34, h: 0.56, y: -2.74, x: 0.4, z: 0.2, segs: 38 },
    { r: 22, h: 0.58, y: -2.14, x: -0.5, z: -13.5, segs: 30 },
    { r: 17.5, h: 0.56, y: -1.58, x: 0.6, z: -15.4, segs: 28 },
    { r: 14.0, h: 0.54, y: -1.04, x: -0.4, z: -17.2, segs: 26 },
    { r: 10.8, h: 0.52, y: -0.52, x: 0.2, z: -19.0, segs: 24 }
  ];

  contourSpecs.forEach((c, idx) => {
    const geo = new THREE.CylinderGeometry(c.r * 0.96, c.r, c.h, c.segs);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const angle = Math.atan2(vz, vx);
      const organic = 1 + 0.045 * Math.sin(angle * 3 + idx * 1.1) + 0.025 * Math.cos(angle * 5 - idx * 0.7);
      pos.setX(i, vx * organic);
      pos.setZ(i, vz * organic * 0.80);
    }
    geo.computeVertexNormals();
    const plate = new THREE.Mesh(geo, matTerrain);
    plate.position.set(c.x, c.y, c.z);
    plate.receiveShadow = true;
    plate.castShadow = idx > 1;
    terrainGroup.add(plate);
  });

  // Monolithic stone podium plaza flush with tierParking base (top exactly at Y = -2.40, zero gaps/wedges)
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.72, 15.0), tierMaterials.parking.stone);
  forecourt.position.set(0.0, -2.76, 1.0);
  forecourt.receiveShadow = true;
  forecourt.castShadow = true;
  terrainGroup.add(forecourt);

  // Clean wide architectural entry step stepping down onto the limestone terrace
  const plazaStep = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.36, 2.2), tierMaterials.parking.stone);
  plazaStep.position.set(0.2, -2.92, 9.5);
  plazaStep.receiveShadow = true;
  plazaStep.castShadow = true;
  terrainGroup.add(plazaStep);

  // Sculpted museum-model architectural trees (Peter Zumthor / Belgrade Arbor faceted canopies)
  // Positioned strictly behind and to the right of the tower so the left Hero text zone stays 100% clean
  const treePositions = [
    { x: 12.6, y: -2.46, z: 3.4, s: 1.05 },
    { x: 15.2, y: -2.48, z: -1.4, s: 1.28 },
    { x: 11.4, y: -2.46, z: -6.8, s: 1.20 },
    { x: 14.4, y: -2.48, z: -8.6, s: 0.96 },
    { x: 8.8, y: -2.1, z: -12.6, s: 1.32 },
    { x: 2.2, y: -1.8, z: -14.8, s: 1.24 },
    { x: -4.8, y: -1.8, z: -14.2, s: 1.34 },
    { x: -9.8, y: -2.1, z: -11.4, s: 1.18 },
    { x: -11.2, y: -2.46, z: -6.6, s: 1.08 }
  ];

  const trunkMatrices = [];
  const lowerCanopyMatrices = [];
  const upperCanopyMatrices = [];
  const canopyPalette = [
    new THREE.Color('#70796A'),
    new THREE.Color('#7E8778'),
    new THREE.Color('#8A9282'),
    new THREE.Color('#697364')
  ];
  const randTree = createSeededRand(3301);

  treePositions.forEach((t) => {
    const trunkH = 1.75 * t.s;
    trunkMatrices.push(makeTransformMatrix(t.x, t.y + trunkH * 0.5, t.z, 0.11 * t.s, trunkH, 0.11 * t.s));
    const yaw = randTree() * Math.PI * 2;
    // Lower tapered hexagonal architectural cypress/pine tier
    lowerCanopyMatrices.push(
      makeTransformMatrix(t.x, t.y + trunkH + 1.05 * t.s, t.z, 1.05 * t.s, 2.35 * t.s, 1.05 * t.s, yaw)
    );
    // Upper sculpted faceted crown cap
    upperCanopyMatrices.push(
      makeTransformMatrix(
        t.x + (randTree() - 0.5) * 0.16 * t.s,
        t.y + trunkH + 2.35 * t.s,
        t.z + (randTree() - 0.5) * 0.16 * t.s,
        0.72 * t.s,
        1.75 * t.s,
        0.72 * t.s,
        yaw + 0.52
      )
    );
  });

  const trunkMesh = buildInstancedMesh(new THREE.CylinderGeometry(0.55, 0.95, 1, 6), matTrunk, trunkMatrices, true, true);
  const lowerCanopyMesh = buildInstancedMesh(
    new THREE.ConeGeometry(1.0, 1.0, 6),
    matFoliage,
    lowerCanopyMatrices,
    true,
    true
  );
  const upperCanopyMesh = buildInstancedMesh(
    new THREE.ConeGeometry(1.0, 1.0, 6),
    matFoliage,
    upperCanopyMatrices,
    true,
    true
  );
  treePositions.forEach((_, idx) => {
    const colA = canopyPalette[idx % canopyPalette.length];
    const colB = canopyPalette[(idx + 1) % canopyPalette.length];
    lowerCanopyMesh.setColorAt(idx, colA);
    upperCanopyMesh.setColorAt(idx, colB);
  });
  if (lowerCanopyMesh.instanceColor) lowerCanopyMesh.instanceColor.needsUpdate = true;
  if (upperCanopyMesh.instanceColor) upperCanopyMesh.instanceColor.needsUpdate = true;
  terrainGroup.add(trunkMesh, lowerCanopyMesh, upperCanopyMesh);

  // =========================================================================
  // 2. BUILDING ROOT & 4 EXPLODABLE ARCHITECTURAL TIERS
  // =========================================================================
  const buildingRoot = new THREE.Group();
  scene.add(buildingRoot);

  // ----- TIER 1: PARKING PLINTH (Y: -2.4 .. 0.0) -----
  const tierParking = new THREE.Group();
  buildingRoot.add(tierParking);

  const plinthBody = new THREE.Mesh(new THREE.BoxGeometry(13.4, 2.26, 10.2), tierMaterials.parking.concrete);
  plinthBody.position.set(0, -1.27, 0);
  plinthBody.castShadow = true;
  plinthBody.receiveShadow = true;
  tierParking.add(plinthBody);

  // Travertine crown coping of podium
  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.24, 10.6), tierMaterials.parking.stone);
  plinthCap.position.set(0, -0.12, 0);
  plinthCap.castShadow = true;
  plinthCap.receiveShadow = true;
  tierParking.add(plinthCap);

  // Recessed drive-in portal on front-right face
  const portalRecess = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.72, 0.65), matDarkReveal);
  portalRecess.position.set(2.8, -1.48, 4.92);
  tierParking.add(portalRecess);

  // Cantilevered stone portal canopy
  const portalCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.24, 2.2), tierMaterials.parking.stone);
  portalCanopy.position.set(2.8, -0.52, 5.75);
  portalCanopy.castShadow = true;
  portalCanopy.receiveShadow = true;
  tierParking.add(portalCanopy);

  // Warm linear soffit light inside portal
  const portalLightStrip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.16), matWarmStrip);
  portalLightStrip.position.set(2.8, -0.66, 5.25);
  tierParking.add(portalLightStrip);

  // Clean architectural retaining wing walls flush with plinth base (Y = -2.40)
  const wingLeft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 0.52), tierMaterials.parking.stone);
  wingLeft.position.set(-8.2, -1.65, 1.6);
  wingLeft.castShadow = true;
  wingLeft.receiveShadow = true;
  const wingRight = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 0.52), tierMaterials.parking.stone);
  wingRight.position.set(8.2, -1.65, 1.6);
  wingRight.castShadow = true;
  wingRight.receiveShadow = true;
  tierParking.add(wingLeft, wingRight);

  // Bronze ventilation louvers on left side of parking plinth (InstancedMesh)
  const louverMatrices = [];
  for (let i = 0; i < 12; i++) {
    louverMatrices.push(makeTransformMatrix(-5.4 + i * 0.36, -1.35, 5.15, 0.06, 1.15, 0.14));
  }
  tierParking.add(buildInstancedMesh(new THREE.BoxGeometry(1, 1, 1), tierMaterials.parking.bronze, louverMatrices, true, false));

  // ----- TIER 2: PRIVATE LOBBY (Y: 0.0 .. 3.2) -----
  const tierLobby = new THREE.Group();
  buildingRoot.add(tierLobby);

  const lobbyDeck = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.24, 9.2), tierMaterials.lobby.stone);
  lobbyDeck.position.set(-0.3, 0.12, 0.35);
  lobbyDeck.castShadow = true;
  lobbyDeck.receiveShadow = true;
  tierLobby.add(lobbyDeck);

  // Inner luminous architectural lobby core
  const lobbyInterior = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.86, 6.7), tierMaterials.lobby.interior);
  lobbyInterior.position.set(0.0, 1.66, -0.1);
  tierLobby.add(lobbyInterior);

  // Sculptural stone core wall visible inside lobby
  const lobbyCoreWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.94, 2.4), tierMaterials.lobby.stone);
  lobbyCoreWall.position.set(-1.6, 1.68, -0.9);
  tierLobby.add(lobbyCoreWall);

  // Outer panoramic double-height glass pavilion
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.92, 7.1), tierMaterials.lobby.glass);
  lobbyGlass.position.set(0.0, 1.68, -0.1);
  tierLobby.add(lobbyGlass);

  // Floating cantilevered stone entry canopy
  const lobbyCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.26, 2.6), tierMaterials.lobby.stone);
  lobbyCanopy.position.set(-1.9, 2.95, 4.4);
  lobbyCanopy.castShadow = true;
  lobbyCanopy.receiveShadow = true;
  tierLobby.add(lobbyCanopy);

  // Lobby garden terrace balustrade + bronze top rail
  const lobbyBalFront = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.92, 0.06), tierMaterials.lobby.balustrade);
  lobbyBalFront.position.set(-3.1, 0.7, 4.86);
  const lobbyBalLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 4.2), tierMaterials.lobby.balustrade);
  lobbyBalLeft.position.set(-6.32, 0.7, 2.78);
  const lobbyRailFront = new THREE.Mesh(new THREE.BoxGeometry(6.44, 0.05, 0.09), tierMaterials.lobby.bronze);
  lobbyRailFront.position.set(-3.1, 1.18, 4.86);
  const lobbyRailLeft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 4.24), tierMaterials.lobby.bronze);
  lobbyRailLeft.position.set(-6.32, 1.18, 2.78);
  tierLobby.add(lobbyBalFront, lobbyBalLeft, lobbyRailFront, lobbyRailLeft);

  // 10 perimeter slender bronze columns (InstancedMesh)
  const lobbyColCoords = [
    [-5.15, 3.65], [-2.55, 3.65], [0.05, 3.65], [2.65, 3.65], [5.15, 3.65],
    [-5.15, -3.75], [-1.7, -3.75], [1.7, -3.75], [5.15, -3.75], [5.15, 0.0]
  ];
  const lobbyColMatrices = lobbyColCoords.map(([cx, cz]) => makeTransformMatrix(cx, 1.72, cz, 0.16, 2.98, 0.16));
  tierLobby.add(
    buildInstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), tierMaterials.lobby.bronze, lobbyColMatrices, true, true)
  );

  // Lobby top ceiling transition slab
  const lobbyRoof = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.24, 8.1), tierMaterials.lobby.stone);
  lobbyRoof.position.set(0.0, 3.12, -0.05);
  lobbyRoof.castShadow = true;
  lobbyRoof.receiveShadow = true;
  tierLobby.add(lobbyRoof);

  // Warm sunset PointLight inside lobby
  const lobbyPointLight = new THREE.PointLight('#FFB266', 0.2, 18, 1.6);
  lobbyPointLight.position.set(-0.5, 2.2, 3.6);
  tierLobby.add(lobbyPointLight);

  // ----- TIER 3: RESIDENCES (Y: 3.2 .. 15.8) - Instanced for <= 35 draw calls! -----
  const tierResidences = new THREE.Group();
  buildingRoot.add(tierResidences);

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const resStoneMatrices = [];
  const resRevealMatrices = [];
  const resBalustradeMatrices = [];
  const resGlassMatrices = [];
  const bronzeMullionMatrices = [];
  const bronzeFinMatrices = [];
  const bronzeRailMatrices = [];

  RESIDENCE_BLOCKS.forEach((blk, blkIdx) => {
    const floorH = 1.05;
    const totalH = blk.floors * floorH;
    const yMid = blk.yBase + totalH * 0.5;

    // 1. Inter-floor protruding travertine slabs + recessed dark reveal bands
    for (let f = 0; f <= blk.floors; f++) {
      const sy = blk.yBase + f * floorH;
      resStoneMatrices.push(makeTransformMatrix(blk.ox, sy + 0.12, blk.oz, blk.w + 0.36, 0.24, blk.d + 0.36));
      if (f < blk.floors) {
        resRevealMatrices.push(makeTransformMatrix(blk.ox, sy + 0.27, blk.oz, blk.w + 0.14, 0.06, blk.d + 0.14));
      }
    }

    // 2. Sculpted solid travertine architectural shear walls & corner piers
    const isRightLoggia = blk.loggiaCorner === 'fr';
    const pierX = isRightLoggia ? blk.ox - blk.w * 0.5 + 1.35 : blk.ox + blk.w * 0.5 - 1.35;
    resStoneMatrices.push(makeTransformMatrix(pierX, yMid, blk.oz + blk.d * 0.5 - 0.52, 2.6, totalH - 0.1, 1.1));

    resStoneMatrices.push(
      makeTransformMatrix(
        isRightLoggia ? blk.ox + blk.w * 0.5 - 1.65 : blk.ox - blk.w * 0.5 + 1.65,
        yMid,
        blk.oz - blk.d * 0.5 + 0.6,
        3.2,
        totalH - 0.1,
        1.2
      )
    );

    const sideWallX = isRightLoggia ? blk.ox - blk.w * 0.5 + 0.48 : blk.ox + blk.w * 0.5 - 0.48;
    resStoneMatrices.push(makeTransformMatrix(sideWallX, yMid, blk.oz - 0.4, 0.95, totalH - 0.1, blk.d * 0.56));

    // 3. Recessed luminous interior volume (separate mesh for crisp local-space room shader)
    const intW = blk.w - 1.45;
    const intD = blk.d - 1.55;
    const intShiftX = isRightLoggia ? -0.35 : 0.35;
    const interiorBox = new THREE.Mesh(
      new THREE.BoxGeometry(intW, totalH - 0.24, intD),
      tierMaterials.residences.interior
    );
    interiorBox.position.set(blk.ox + intShiftX, yMid, blk.oz - 0.22);
    tierResidences.add(interiorBox);

    // 4. Panoramic recessed architectural glass envelope (instanced)
    resGlassMatrices.push(makeTransformMatrix(blk.ox + intShiftX, yMid, blk.oz - 0.22, intW + 0.36, totalH - 0.2, intD + 0.36));

    // 5. Glass terrace balustrades + bronze top handrails along cantilevered balconies
    for (let f = 0; f < blk.floors; f++) {
      const balY = blk.yBase + f * floorH + 0.58;
      const railY = blk.yBase + f * floorH + 0.86;
      const frontZ = blk.oz + blk.d * 0.5 + 0.1;
      const bx = isRightLoggia ? blk.ox + blk.w * 0.16 : blk.ox - blk.w * 0.16;

      resBalustradeMatrices.push(makeTransformMatrix(bx, balY, frontZ, blk.w * 0.64, 0.56, 0.05));
      bronzeRailMatrices.push(makeTransformMatrix(bx, railY, frontZ, blk.w * 0.64, 0.045, 0.07));

      const sideX = isRightLoggia ? blk.ox + blk.w * 0.5 + 0.1 : blk.ox - blk.w * 0.5 - 0.1;
      resBalustradeMatrices.push(makeTransformMatrix(sideX, balY, blk.oz + blk.d * 0.22, 0.05, 0.56, blk.d * 0.52));
      bronzeRailMatrices.push(makeTransformMatrix(sideX, railY, blk.oz + blk.d * 0.22, 0.07, 0.045, blk.d * 0.52));
    }

    // 6. Vertical bronze mullions around glass facade
    const mCountX = 5;
    for (let i = 0; i <= mCountX; i++) {
      const mx = blk.ox + intShiftX - (intW + 0.36) * 0.5 + (i / mCountX) * (intW + 0.36);
      bronzeMullionMatrices.push(
        makeTransformMatrix(mx, yMid, blk.oz - 0.22 + (intD + 0.38) * 0.5, 0.065, totalH - 0.2, 0.08)
      );
      bronzeMullionMatrices.push(
        makeTransformMatrix(mx, yMid, blk.oz - 0.22 - (intD + 0.38) * 0.5, 0.065, totalH - 0.2, 0.08)
      );
    }

    // 7. Signature vertical anodized bronze sun-shading fins
    const finCount = blkIdx === 1 ? 13 : 7;
    const finSideX = blkIdx === 1 ? blk.ox + blk.w * 0.5 + 0.06 : blk.ox - blk.w * 0.5 - 0.06;
    for (let i = 0; i < finCount; i++) {
      const fz = blk.oz - blk.d * 0.42 + (i / Math.max(1, finCount - 1)) * (blk.d * 0.78);
      bronzeFinMatrices.push(makeTransformMatrix(finSideX, yMid, fz, 0.08, totalH - 0.16, 0.22));
    }
    if (blkIdx === 1) {
      for (let i = 0; i < 8; i++) {
        const fx = blk.ox + blk.w * 0.14 + i * 0.44;
        bronzeFinMatrices.push(makeTransformMatrix(fx, yMid, blk.oz + blk.d * 0.5 + 0.06, 0.075, totalH - 0.18, 0.22));
      }
    }
  });

  tierResidences.add(buildInstancedMesh(unitBoxGeo, tierMaterials.residences.stone, resStoneMatrices, true, true));
  tierResidences.add(buildInstancedMesh(unitBoxGeo, matDarkReveal, resRevealMatrices, false, true));
  tierResidences.add(buildInstancedMesh(unitBoxGeo, tierMaterials.residences.glass, resGlassMatrices, false, false));
  tierResidences.add(buildInstancedMesh(unitBoxGeo, tierMaterials.residences.balustrade, resBalustradeMatrices, false, false));
  tierResidences.add(
    buildInstancedMesh(
      unitBoxGeo,
      tierMaterials.residences.bronze,
      [...bronzeMullionMatrices, ...bronzeFinMatrices, ...bronzeRailMatrices],
      true,
      true
    )
  );

  // ----- TIER 4: PENTHOUSE (Y: 15.8 .. 20.1) -----
  const tierPenthouse = new THREE.Group();
  buildingRoot.add(tierPenthouse);

  const pentDeck = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.28, 8.2), tierMaterials.penthouse.stone);
  pentDeck.position.set(-0.2, 15.94, -0.35);
  pentDeck.castShadow = true;
  pentDeck.receiveShadow = true;
  tierPenthouse.add(pentDeck);

  // Penthouse luminous lantern interior + panoramic glass
  const pentInterior = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.95, 5.6), tierMaterials.penthouse.interior);
  pentInterior.position.set(-0.2, 17.55, -0.35);
  tierPenthouse.add(pentInterior);

  const pentGlass = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.0, 6.0), tierMaterials.penthouse.glass);
  pentGlass.position.set(-0.2, 17.56, -0.35);
  tierPenthouse.add(pentGlass);

  // 360-degree glass terrace balustrade + bronze handrail
  const pBalZ = 8.2 * 0.5 - 0.12;
  const pBalX = 10.6 * 0.5 - 0.12;
  const pBalData = [
    [0, pBalZ, 10.36, 0.05],
    [0, -pBalZ, 10.36, 0.05],
    [pBalX, 0, 0.05, 7.96],
    [-pBalX, 0, 0.05, 7.96]
  ];
  pBalData.forEach(([dx, dz, bw, bd]) => {
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.85, bd), tierMaterials.penthouse.balustrade);
    bMesh.position.set(-0.2 + dx, 16.5, -0.35 + dz);
    tierPenthouse.add(bMesh);
    const rMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bw > bd ? bw + 0.04 : 0.08, 0.05, bd > bw ? bd + 0.04 : 0.08),
      tierMaterials.penthouse.bronze
    );
    rMesh.position.set(-0.2 + dx, 16.95, -0.35 + dz);
    tierPenthouse.add(rMesh);
  });

  // Wafer-thin floating cantilevered travertine roof canopy
  const pentRoof = new THREE.Mesh(new THREE.BoxGeometry(11.1, 0.34, 8.7), tierMaterials.penthouse.stone);
  pentRoof.position.set(-0.2, 19.22, -0.35);
  pentRoof.castShadow = true;
  pentRoof.receiveShadow = true;
  tierPenthouse.add(pentRoof);

  // Warm recessed soffit plate under floating penthouse roof
  const pentSoffit = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.05, 8.1), matWarmStrip);
  pentSoffit.position.set(-0.2, 19.03, -0.35);
  tierPenthouse.add(pentSoffit);

  // 8 slender perimeter bronze columns supporting floating canopy
  const pentColCoords = [
    [-4.9, 3.6], [-1.7, 3.6], [1.7, 3.6], [4.5, 3.6],
    [-4.9, -4.3], [-1.7, -4.3], [1.7, -4.3], [4.5, -4.3]
  ];
  const pentColMatrices = pentColCoords.map(([cx, cz]) => makeTransformMatrix(cx, 17.56, cz, 0.12, 3.04, 0.12));
  tierPenthouse.add(
    buildInstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 10), tierMaterials.penthouse.bronze, pentColMatrices, true, true)
  );

  // Iconic sculptural travertine fireplace & architectural crown pylon (rises to Y = 20.1)
  const chimneyPylon = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.15, 0.96), tierMaterials.penthouse.stone);
  chimneyPylon.position.set(-2.35, 18.02, -1.65);
  chimneyPylon.castShadow = true;
  chimneyPylon.receiveShadow = true;
  tierPenthouse.add(chimneyPylon);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 1.08), tierMaterials.penthouse.bronze);
  chimneyCap.position.set(-2.35, 20.12, -1.65);
  tierPenthouse.add(chimneyCap);

  // Penthouse warm sunset lantern PointLight
  const pentPointLight = new THREE.PointLight('#FFAF5E', 0.15, 16, 1.6);
  pentPointLight.position.set(-0.2, 17.8, 2.2);
  tierPenthouse.add(pentPointLight);

  // =========================================================================
  // 3. SLIDING FLOOR HIGHLIGHT RING (Scene 3: floors 2..14, ultra-thin bronze outline only)
  // =========================================================================
  const floorRingGroup = new THREE.Group();
  buildingRoot.add(floorRingGroup);

  const floorRingMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#F2C58A'),
    transparent: true,
    opacity: 0.0,
    depthWrite: false
  });

  // 4 ultra-thin (0.055m) perimeter bars hugging the exact selected block contour (zero inner plane!)
  const barXGeo = new THREE.BoxGeometry(1, 0.055, 0.055);
  const barZGeo = new THREE.BoxGeometry(0.055, 0.055, 1);
  const ringFront = new THREE.Mesh(barXGeo, floorRingMat);
  const ringBack = new THREE.Mesh(barXGeo, floorRingMat);
  const ringLeft = new THREE.Mesh(barZGeo, floorRingMat);
  const ringRight = new THREE.Mesh(barZGeo, floorRingMat);
  floorRingGroup.add(ringFront, ringBack, ringLeft, ringRight);

  function getFloorGeometryTarget(floorNum) {
    const f = Math.max(2, Math.min(14, floorNum));
    if (f >= 13.5) {
      return { y: 16.08, ox: -0.2, oz: -0.35, w: 10.74, d: 8.34 };
    }
    const idx = f < 5.5 ? 0 : f < 9.5 ? 1 : 2;
    const blk = RESIDENCE_BLOCKS[idx];
    const y = 3.35 + (f - 2) * 1.05;
    return { y, ox: blk.ox, oz: blk.oz, w: blk.w + 0.42, d: blk.d + 0.42 };
  }

  function updateFloorRingGeometry(floorVal, opacityVal, explodeFactor = 0) {
    const g = getFloorGeometryTarget(floorVal);
    const extraY = floorVal >= 13.5
      ? TIER_EXPLODE_OFFSETS.penthouse * explodeFactor
      : TIER_EXPLODE_OFFSETS.residences * explodeFactor;
    floorRingGroup.position.set(g.ox, g.y + extraY, g.oz);
    ringFront.scale.set(g.w, 1, 1);
    ringFront.position.set(0, 0, g.d * 0.5);
    ringBack.scale.set(g.w, 1, 1);
    ringBack.position.set(0, 0, -g.d * 0.5);
    ringLeft.scale.set(1, 1, g.d);
    ringLeft.position.set(-g.w * 0.5, 0, 0);
    ringRight.scale.set(1, 1, g.d);
    ringRight.position.set(g.w * 0.5, 0, 0);
    floorRingMat.opacity = opacityVal * 0.96;
    floorRingGroup.visible = opacityVal > 0.01;
  }

  // =========================================================================
  // 4. STATE, FRAMING MATH & LIGHTING BLENDER
  // =========================================================================
  const state = {
    scrollProgress: 0,
    targetScroll: 0,
    pointerX: 0,
    pointerY: 0,
    curPointerX: 0,
    curPointerY: 0,
    lightMode: 'morning',
    activeTier: 'penthouse',
    floor: 8,
    curFloor: 8,
    explode: 0,
    curExplode: 0,
    labExplodeTarget: 0,
    dragYawTarget: 0,
    curDragYaw: 0,
    dragPitchTarget: 0,
    curDragPitch: 0,
    autoOrbitYaw: 0,
    isDragging: false,
    reducedMotion: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    elapsed: 0,
    // Smooth lighting interpolation weights (morning, day, sunset)
    curLight: {
      zenith: LIGHT_PRESETS.morning.zenith.clone(),
      mid: LIGHT_PRESETS.morning.mid.clone(),
      horizon: LIGHT_PRESETS.morning.horizon.clone(),
      fog: LIGHT_PRESETS.morning.fog.clone(),
      fogDensity: LIGHT_PRESETS.morning.fogDensity,
      sunPos: LIGHT_PRESETS.morning.sunPos.clone(),
      sunColor: LIGHT_PRESETS.morning.sunColor.clone(),
      sunIntensity: LIGHT_PRESETS.morning.sunIntensity,
      hemiSky: LIGHT_PRESETS.morning.hemiSky.clone(),
      hemiGround: LIGHT_PRESETS.morning.hemiGround.clone(),
      hemiIntensity: LIGHT_PRESETS.morning.hemiIntensity,
      fillColor: LIGHT_PRESETS.morning.fillColor.clone(),
      fillIntensity: LIGHT_PRESETS.morning.fillIntensity,
      sunsetGlow: LIGHT_PRESETS.morning.sunsetGlow,
      interiorLight: LIGHT_PRESETS.morning.interiorLight,
      glassOpacity: LIGHT_PRESETS.morning.glassOpacity,
      exposure: LIGHT_PRESETS.morning.exposure
    },
    curCamPos: new THREE.Vector3(21.5, 11.4, 29.5),
    curLookAt: new THREE.Vector3(-4.8, 10.6, 3.6),
    curTierBright: { parking: 1, lobby: 1, residences: 1, penthouse: 1 }
  };

  // Helper: shifts camera lookAt cleanly along camera-right vector so building lands on desired side of screen
  const _fwd = new THREE.Vector3();
  const _right = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);

  function computeFramedPose(basePos, baseTarget, screenShiftRightMeters, isMobile, isTablet) {
    const pos = basePos.clone();
    const target = baseTarget.clone();

    if (isMobile) {
      // Portrait framing: tower strictly in upper 10%..47% of screen cleanly ABOVE H1 (zero text collision)
      const dir = pos.clone().sub(target);
      dir.multiplyScalar(1.78);
      pos.copy(target).add(dir);
      target.y = -3.8;
      pos.y = 5.4;
      return { pos, target };
    }

    const scaleDist = isTablet ? 1.16 : 1.0;
    const dir = pos.clone().sub(target).multiplyScalar(scaleDist);
    pos.copy(target).add(dir);

    _fwd.copy(target).sub(pos).normalize();
    _right.crossVectors(_fwd, _up).normalize();
    // Positive shift puts lookAt to camera-right -> building appears on LEFT half of screen
    // Negative shift puts lookAt to camera-left -> building appears on RIGHT half of screen
    const shift = isTablet ? screenShiftRightMeters * 0.45 : screenShiftRightMeters;
    target.addScaledVector(_right, shift);
    return { pos, target };
  }

  function computeTargetCamera(scrollP, tierKey, floorVal, pointerX, pointerY) {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const isMobile = aspect < 0.88;
    const isTablet = !isMobile && aspect < 1.2;

    if (embedMode === 'hero') {
      const sway = state.reducedMotion ? 0 : Math.sin(state.elapsed * 0.34) * 0.38;
      const bob = state.reducedMotion ? 0 : Math.sin(state.elapsed * 0.22) * 0.55;
      const baseAngle = 0.63 + sway;
      const radius = isMobile ? 42.0 : 39.2;
      const basePos = new THREE.Vector3(
        Math.sin(baseAngle) * radius,
        10.6 + bob,
        Math.cos(baseAngle) * radius
      );
      const heroEmbedPose = computeFramedPose(
        basePos,
        new THREE.Vector3(0.0, 9.6, 0.0),
        -6.8,
        isMobile,
        isTablet
      );
      if (!state.reducedMotion) {
        _fwd.copy(heroEmbedPose.target).sub(heroEmbedPose.pos).normalize();
        _right.crossVectors(_fwd, _up).normalize();
        heroEmbedPose.pos.addScaledVector(_right, pointerX * 1.55);
        heroEmbedPose.pos.y += pointerY * 0.78;
      }
      return heroEmbedPose;
    }

    if (embedMode === 'lab') {
      const floorNorm = (Math.max(2, Math.min(14, floorVal)) - 2) / 12;
      const ex = state.curExplode;
      const baseR = aspect < 0.95 ? 49.0 : 41.0;
      const radius = THREE.MathUtils.lerp(baseR, baseR + 10.5, ex);
      const targetY = THREE.MathUtils.lerp(9.6 + (floorNorm - 0.5) * 2.2, 12.2, ex);
      const angle = 0.62 + state.autoOrbitYaw + state.curDragYaw + (state.reducedMotion ? 0 : pointerX * 0.14);
      const elev = Math.max(-0.14, Math.min(0.52, 0.10 + state.curDragPitch + (floorNorm - 0.5) * 0.12 - (state.reducedMotion ? 0 : pointerY * 0.05)));
      const horizR = Math.cos(elev) * radius;
      const camY = Math.max(2.2, targetY + Math.sin(elev) * radius);
      return {
        pos: new THREE.Vector3(Math.sin(angle) * horizR, camY, Math.cos(angle) * horizR),
        target: new THREE.Vector3(0.0, targetY, 0.0)
      };
    }

    // Scene keyframes (Desktop tuned for >= 50px sky clearance below 72px header!)
    // Scene 1 (Hero, p=0.0): Full tower + sculpted podium framed monumentally on RIGHT with >=60px sky clearance
    const heroPose = computeFramedPose(
      new THREE.Vector3(23.8, 10.6, 32.6),
      new THREE.Vector3(0.0, 9.6, 0.0),
      -7.2,
      isMobile,
      isTablet
    );

    // Scene 2 (Tiers, p=0.38): ALL 4 exploded tiers (including fluted parking plinth) visible in full on LEFT
    const tierY = TIER_FOCUS_Y[tierKey] ?? 13.0;
    const focusY = THREE.MathUtils.lerp(11.4, tierY, 0.16);
    const tiersPose = computeFramedPose(
      new THREE.Vector3(-27.2, 12.6 + (focusY - 11.4) * 0.18, 45.8),
      new THREE.Vector3(0.0, focusY, 0.0),
      11.8,
      isMobile,
      isTablet
    );

    // Scene 3 (Panorama, p=0.72): Wide graceful orbital sweep with >=60px sky below header and clean above console
    const floorNorm = (Math.max(2, Math.min(14, floorVal)) - 2) / 12;
    const orbitAngle = THREE.MathUtils.lerp(0.66, -0.44, floorNorm) + (scrollP - 0.7) * 0.30;
    const orbitRadius = 39.2;
    const panoCamY = 11.4 + (floorNorm - 0.5) * 3.0;
    const panoTargetY = 10.1 + (floorNorm - 0.5) * 1.4;
    const panoPos = new THREE.Vector3(
      Math.sin(orbitAngle) * orbitRadius,
      panoCamY,
      Math.cos(orbitAngle) * orbitRadius
    );
    const panoPose = computeFramedPose(
      panoPos,
      new THREE.Vector3(0.0, panoTargetY, 0.0),
      -5.8,
      isMobile,
      isTablet
    );

    // Scene 4 (Show, p=1.0): Wide serene twilight architectural finale, tower on LEFT, form on RIGHT
    const showPose = computeFramedPose(
      new THREE.Vector3(24.5, 10.6, 32.5),
      new THREE.Vector3(0.0, 10.2, 0.0),
      8.6,
      isMobile,
      isTablet
    );

    // Piecewise smooth blend across the 4 scenes
    const outPos = new THREE.Vector3();
    const outTarget = new THREE.Vector3();

    if (scrollP < 0.38) {
      const t = smoothstep(0.04, 0.36, scrollP);
      outPos.lerpVectors(heroPose.pos, tiersPose.pos, t);
      outTarget.lerpVectors(heroPose.target, tiersPose.target, t);
    } else if (scrollP < 0.72) {
      const t = smoothstep(0.46, 0.70, scrollP);
      outPos.lerpVectors(tiersPose.pos, panoPose.pos, t);
      outTarget.lerpVectors(tiersPose.target, panoPose.target, t);
    } else {
      const t = smoothstep(0.78, 0.98, scrollP);
      outPos.lerpVectors(panoPose.pos, showPose.pos, t);
      outTarget.lerpVectors(panoPose.target, showPose.target, t);
    }

    // Subtle pointer parallax (disabled under prefers-reduced-motion)
    if (!state.reducedMotion) {
      _fwd.copy(outTarget).sub(outPos).normalize();
      _right.crossVectors(_fwd, _up).normalize();
      outPos.addScaledVector(_right, pointerX * 1.45);
      outPos.y += pointerY * 0.72;
    }

    return { pos: outPos, target: outTarget };
  }

  function computeExplodeForScroll(p) {
    const enter = smoothstep(0.18, 0.34, p);
    const exit = 1.0 - smoothstep(0.50, 0.64, p);
    return enter * exit;
  }

  function computeFloorRingVisibility(p) {
    const enter = smoothstep(0.56, 0.65, p);
    const exit = 1.0 - smoothstep(0.80, 0.89, p);
    return enter * exit;
  }

  function applyBlendedLight(presetA, presetB, blendT) {
    const t = clamp01(blendT);
    const cl = state.curLight;
    cl.zenith.lerpColors(presetA.zenith, presetB.zenith, t);
    cl.mid.lerpColors(presetA.mid, presetB.mid, t);
    cl.horizon.lerpColors(presetA.horizon, presetB.horizon, t);
    cl.fog.lerpColors(presetA.fog, presetB.fog, t);
    cl.fogDensity = THREE.MathUtils.lerp(presetA.fogDensity, presetB.fogDensity, t);
    cl.sunPos.lerpVectors(presetA.sunPos, presetB.sunPos, t);
    cl.sunColor.lerpColors(presetA.sunColor, presetB.sunColor, t);
    cl.sunIntensity = THREE.MathUtils.lerp(presetA.sunIntensity, presetB.sunIntensity, t);
    cl.hemiSky.lerpColors(presetA.hemiSky, presetB.hemiSky, t);
    cl.hemiGround.lerpColors(presetA.hemiGround, presetB.hemiGround, t);
    cl.hemiIntensity = THREE.MathUtils.lerp(presetA.hemiIntensity, presetB.hemiIntensity, t);
    cl.fillColor.lerpColors(presetA.fillColor, presetB.fillColor, t);
    cl.fillIntensity = THREE.MathUtils.lerp(presetA.fillIntensity, presetB.fillIntensity, t);
    cl.sunsetGlow = THREE.MathUtils.lerp(presetA.sunsetGlow, presetB.sunsetGlow, t);
    cl.interiorLight = THREE.MathUtils.lerp(presetA.interiorLight, presetB.interiorLight, t);
    cl.glassOpacity = THREE.MathUtils.lerp(presetA.glassOpacity, presetB.glassOpacity, t);
    cl.exposure = THREE.MathUtils.lerp(presetA.exposure, presetB.exposure, t);
    commitLightToScene();
  }

  function dampLightToPreset(preset, dt) {
    const k = 1 - Math.exp(-3.4 * dt);
    const cl = state.curLight;
    cl.zenith.lerp(preset.zenith, k);
    cl.mid.lerp(preset.mid, k);
    cl.horizon.lerp(preset.horizon, k);
    cl.fog.lerp(preset.fog, k);
    cl.fogDensity = THREE.MathUtils.lerp(cl.fogDensity, preset.fogDensity, k);
    cl.sunPos.lerp(preset.sunPos, k);
    cl.sunColor.lerp(preset.sunColor, k);
    cl.sunIntensity = THREE.MathUtils.lerp(cl.sunIntensity, preset.sunIntensity, k);
    cl.hemiSky.lerp(preset.hemiSky, k);
    cl.hemiGround.lerp(preset.hemiGround, k);
    cl.hemiIntensity = THREE.MathUtils.lerp(cl.hemiIntensity, preset.hemiIntensity, k);
    cl.fillColor.lerp(preset.fillColor, k);
    cl.fillIntensity = THREE.MathUtils.lerp(cl.fillIntensity, preset.fillIntensity, k);
    cl.sunsetGlow = THREE.MathUtils.lerp(cl.sunsetGlow, preset.sunsetGlow, k);
    cl.interiorLight = THREE.MathUtils.lerp(cl.interiorLight, preset.interiorLight, k);
    cl.glassOpacity = THREE.MathUtils.lerp(cl.glassOpacity, preset.glassOpacity, k);
    cl.exposure = THREE.MathUtils.lerp(cl.exposure, preset.exposure, k);
    commitLightToScene();
  }

  function commitLightToScene() {
    const cl = state.curLight;
    sky.uniforms.uZenith.value.copy(cl.zenith);
    sky.uniforms.uMid.value.copy(cl.mid);
    sky.uniforms.uHorizon.value.copy(cl.horizon);
    sky.uniforms.uSunDir.value.copy(cl.sunPos).normalize();
    sky.uniforms.uSunColor.value.copy(cl.sunColor);
    sky.uniforms.uSunsetGlow.value = cl.sunsetGlow;

    scene.fog.color.copy(cl.fog);
    scene.fog.density = cl.fogDensity;

    sunLight.position.copy(cl.sunPos);
    sunLight.color.copy(cl.sunColor);
    sunLight.intensity = cl.sunIntensity;

    hemiLight.color.copy(cl.hemiSky);
    hemiLight.groundColor.copy(cl.hemiGround);
    hemiLight.intensity = cl.hemiIntensity;

    fillLight.color.copy(cl.fillColor);
    fillLight.intensity = cl.fillIntensity;

    renderer.toneMappingExposure = cl.exposure;

    interiorShaders.forEach((mat) => {
      mat.uniforms.uSunsetGlow.value = cl.sunsetGlow;
    });

    glassMaterials.forEach((gm) => {
      gm.opacity = cl.glassOpacity;
    });

    lobbyPointLight.intensity = cl.interiorLight * 4.4;
    pentPointLight.intensity = cl.interiorLight * 3.4;
    matWarmStrip.emissiveIntensity = 0.14 + cl.interiorLight * 1.95;
  }

  function applyTierHighlights(explodeFactor, activeTier, dt, snap = false) {
    const keys = ['parking', 'lobby', 'residences', 'penthouse'];
    keys.forEach((key) => {
      const targetBright = explodeFactor > 0.25 && key !== activeTier ? 0.80 : 1.0;
      state.curTierBright[key] = snap ? targetBright : damp(state.curTierBright[key], targetBright, 6.0, dt);
      const b = state.curTierBright[key];
      const tm = tierMaterials[key];
      if (tm.stone) tm.stone.color.setRGB(b, b, b);
      if (tm.concrete) tm.concrete.color.setRGB(b, b, b);
      if (tm.bronze) tm.bronze.color.setRGB(0.557 * b, 0.427 * b, 0.286 * b);
      if (tm.interior) tm.interior.uniforms.uDimFactor.value = b;
    });
  }

  function applyTierPositions(explodeFactor) {
    tierParking.position.y = TIER_EXPLODE_OFFSETS.parking * explodeFactor;
    tierLobby.position.y = TIER_EXPLODE_OFFSETS.lobby * explodeFactor;
    tierResidences.position.y = TIER_EXPLODE_OFFSETS.residences * explodeFactor;
    tierPenthouse.position.y = TIER_EXPLODE_OFFSETS.penthouse * explodeFactor;
  }

  // =========================================================================
  // 5. RESIZE, STEP, DETERMINISTIC SNAP & CLEANUP
  // =========================================================================
  function resize() {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    const maxDpr = embedMode === 'lab' ? 1 : (embedMode ? 1.25 : (w <= 768 ? 1.5 : 2));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.88 ? 45 : 40;
    camera.updateProjectionMatrix();
  }

  function setLightMode(mode, instant = false) {
    if (!LIGHT_PRESETS[mode]) return;
    state.lightMode = mode;
    scene.environment = envMaps[mode].texture;
    if (instant) {
      applyBlendedLight(LIGHT_PRESETS[mode], LIGHT_PRESETS[mode], 1.0);
    }
  }

  function setScrollProgress(p, snap = false) {
    state.targetScroll = clamp01(p);
    if (snap) {
      state.scrollProgress = state.targetScroll;
    }
  }

  function setPointer(nx, ny, snap = false) {
    state.pointerX = Math.max(-1, Math.min(1, nx));
    state.pointerY = Math.max(-1, Math.min(1, ny));
    if (snap) {
      state.curPointerX = state.pointerX;
      state.curPointerY = state.pointerY;
    }
  }

  function setActiveTier(tierKey) {
    if (TIER_EXPLODE_OFFSETS[tierKey] === undefined) return;
    state.activeTier = tierKey;
  }

  function setFloor(floorNum, snap = false) {
    state.floor = Math.max(2, Math.min(14, Number(floorNum) || 8));
    if (snap) state.curFloor = state.floor;
  }

  function setExplode(val, snap = false) {
    state.labExplodeTarget = clamp01(Number(val) || 0);
    if (snap) state.curExplode = state.labExplodeTarget;
  }

  function addDragDelta(dx, dy) {
    state.dragYawTarget += dx;
    state.dragPitchTarget = Math.max(-0.24, Math.min(0.42, state.dragPitchTarget + dy));
  }

  function setDragging(active) {
    state.isDragging = Boolean(active);
  }

  // Deterministic full-state setter used by window.__FLAGSHIP_CAPTURE__.runDemoTimeline(t)
  function applyDeterministicState({
    scrollProgress,
    pointerX = 0,
    pointerY = 0,
    lightFrom,
    lightTo,
    lightBlend = 1.0,
    envMode,
    activeTier = 'penthouse',
    floor = 8,
    camOrbitOffset = 0
  }) {
    state.scrollProgress = clamp01(scrollProgress);
    state.targetScroll = state.scrollProgress;
    state.pointerX = pointerX;
    state.pointerY = pointerY;
    state.curPointerX = pointerX;
    state.curPointerY = pointerY;
    state.activeTier = activeTier;
    state.floor = floor;
    state.curFloor = floor;

    if (envMode && envMaps[envMode]) {
      scene.environment = envMaps[envMode].texture;
      state.lightMode = envMode;
    }

    const pA = LIGHT_PRESETS[lightFrom] || LIGHT_PRESETS.morning;
    const pB = LIGHT_PRESETS[lightTo] || pA;
    applyBlendedLight(pA, pB, lightBlend);

    const explode = computeExplodeForScroll(state.scrollProgress);
    state.explode = explode;
    state.curExplode = explode;
    applyTierPositions(explode);
    applyTierHighlights(explode, activeTier, 1 / 60, true);

    const pose = computeTargetCamera(state.scrollProgress, activeTier, floor, pointerX, pointerY);
    if (camOrbitOffset !== 0) {
      const cos = Math.cos(camOrbitOffset);
      const sin = Math.sin(camOrbitOffset);
      const dx = pose.pos.x;
      const dz = pose.pos.z;
      pose.pos.x = dx * cos - dz * sin;
      pose.pos.z = dx * sin + dz * cos;
    }
    state.curCamPos.copy(pose.pos);
    state.curLookAt.copy(pose.target);
    camera.position.copy(state.curCamPos);
    camera.lookAt(state.curLookAt);

    const ringVis = computeFloorRingVisibility(state.scrollProgress);
    updateFloorRingGeometry(floor, ringVis);
  }

  function step(dt = 1 / 60) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.1);
    state.elapsed += safeDt;

    state.scrollProgress = damp(state.scrollProgress, state.targetScroll, 6.2, safeDt);
    state.curPointerX = damp(state.curPointerX, state.pointerX, 4.5, safeDt);
    state.curPointerY = damp(state.curPointerY, state.pointerY, 4.5, safeDt);
    state.curFloor = damp(state.curFloor, state.floor, 6.5, safeDt);
    state.curDragYaw = damp(state.curDragYaw, state.dragYawTarget, 8.0, safeDt);
    state.curDragPitch = damp(state.curDragPitch, state.dragPitchTarget, 8.0, safeDt);

    if (embedMode === 'lab' && !state.isDragging && !state.reducedMotion) {
      state.autoOrbitYaw += safeDt * 0.16;
    }

    const targetExplode = embedMode === 'lab'
      ? state.labExplodeTarget
      : embedMode === 'hero'
        ? 0
        : computeExplodeForScroll(state.scrollProgress);
    state.explode = targetExplode;
    state.curExplode = damp(state.curExplode, targetExplode, 5.2, safeDt);
    applyTierPositions(state.curExplode);
    applyTierHighlights(state.curExplode, state.activeTier, safeDt, false);

    dampLightToPreset(LIGHT_PRESETS[state.lightMode], safeDt);

    const pose = computeTargetCamera(
      state.scrollProgress,
      state.activeTier,
      state.curFloor,
      state.curPointerX,
      state.curPointerY
    );

    const camLambda = state.reducedMotion ? 14.0 : 5.4;
    state.curCamPos.set(
      damp(state.curCamPos.x, pose.pos.x, camLambda, safeDt),
      damp(state.curCamPos.y, pose.pos.y, camLambda, safeDt),
      damp(state.curCamPos.z, pose.pos.z, camLambda, safeDt)
    );
    state.curLookAt.set(
      damp(state.curLookAt.x, pose.target.x, camLambda, safeDt),
      damp(state.curLookAt.y, pose.target.y, camLambda, safeDt),
      damp(state.curLookAt.z, pose.target.z, camLambda, safeDt)
    );

    camera.position.copy(state.curCamPos);
    camera.lookAt(state.curLookAt);

    const ringVis = embedMode === 'lab'
      ? (1.0 - state.curExplode * 0.35)
      : embedMode === 'hero'
        ? 0
        : computeFloorRingVisibility(state.scrollProgress);
    updateFloorRingGeometry(state.curFloor, ringVis, state.curExplode);

    renderer.render(scene, camera);
  }

  function renderOnly() {
    renderer.render(scene, camera);
  }

  function getStats() {
    return {
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
      dpr: renderer.getPixelRatio(),
      webglActive: !renderer.getContext().isContextLost()
    };
  }

  function dispose() {
    new Set(Object.values(envMaps)).forEach((rt) => rt.dispose());
    travTex.map.dispose();
    travTex.bumpMap.dispose();
    travTex.roughnessMap.dispose();
    concTex.map.dispose();
    concTex.bumpMap.dispose();
    terrTex.dispose();

    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    renderer.dispose();
  }

  // Initial sizing & immediate first frame render (0 preloaders!)
  resize();
  const initPose = computeTargetCamera(0, 'penthouse', 8, 0, 0);
  state.curCamPos.copy(initPose.pos);
  state.curLookAt.copy(initPose.target);
  camera.position.copy(state.curCamPos);
  camera.lookAt(state.curLookAt);
  commitLightToScene();
  renderer.render(scene, camera);

  return {
    resize,
    step,
    renderOnly,
    setLightMode,
    setScrollProgress,
    setPointer,
    setActiveTier,
    setFloor,
    setExplode,
    addDragDelta,
    setDragging,
    applyDeterministicState,
    getStats,
    dispose
  };
}
