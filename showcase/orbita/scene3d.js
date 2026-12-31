import * as THREE from 'three';

const MODES = {
  deals: {
    colorA: new THREE.Color('#5EA2FF'),
    colorB: new THREE.Color('#B4D4FF'),
    deepGlass: new THREE.Color('#092045'),
    ringAngles: [
      [0.48, 0.22, 0.15],
      [-0.62, 0.35, -0.28],
      [0.26, -0.58, 0.42]
    ],
    spinScale: 1.0,
    pulseSpeed: 0.22,
    noiseAmp: 0.044,
    riskBeacon: 0.0
  },
  forecast: {
    colorA: new THREE.Color('#D8E4F8'),
    colorB: new THREE.Color('#9EC0EE'),
    deepGlass: new THREE.Color('#18263C'),
    ringAngles: [
      [0.28, 0.10, 0.06],
      [-0.18, 0.14, -0.08],
      [0.12, -0.12, 0.05]
    ],
    spinScale: 0.58,
    pulseSpeed: 0.14,
    noiseAmp: 0.022,
    riskBeacon: 0.0
  },
  risks: {
    colorA: new THREE.Color('#3EE0A0'),
    colorB: new THREE.Color('#96F5D1'),
    deepGlass: new THREE.Color('#072D25'),
    ringAngles: [
      [0.85, -0.18, 0.42],
      [-0.78, 0.52, -0.35],
      [0.44, 0.68, -0.52]
    ],
    spinScale: 0.84,
    pulseSpeed: 0.19,
    noiseAmp: 0.064,
    riskBeacon: 1.0
  }
};

const LAYERS = {
  capture: { index: 0, tierY: 1.42, tierScale: 0.94 },
  scoring: { index: 1, tierY: 0.0, tierScale: 1.03 },
  finance: { index: 2, tierY: -1.42, tierScale: 0.91 }
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function dampFactor(ease, dt) {
  return 1 - Math.pow(1 - ease, dt * 60);
}

function lerpNum(a, b, t) {
  return a + (b - a) * t;
}

const CORE_VERTEX_SHADER = `
precision mediump float;

uniform float uTime;
uniform float uNoiseAmp;
uniform float uNoiseFreq;
uniform vec3 uPointer3D;
uniform float uPointerStrength;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vWave;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float evalDisplacement(vec3 p) {
  vec3 flow = vec3(uTime * 0.12, -uTime * 0.09, uTime * 0.07);
  float n1 = snoise(p * uNoiseFreq + flow);
  float n2 = snoise(p * (uNoiseFreq * 1.65) - flow * 0.9);
  float d = (n1 * 0.80 + n2 * 0.20) * uNoiseAmp;
  float pDist = length(p - uPointer3D);
  float pull = exp(-pDist * 1.85) * 0.055 * uPointerStrength;
  return d + pull;
}

void main() {
  vec3 pos = position;
  vec3 nrm = normalize(normal);

  float disp = evalDisplacement(pos);
  vec3 displaced = pos + nrm * disp;

  vec3 upVec = abs(nrm.y) < 0.92 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 tangent = normalize(cross(upVec, nrm));
  vec3 bitangent = normalize(cross(nrm, tangent));
  float eps = 0.055;
  vec3 pT = pos + tangent * eps;
  vec3 pB = pos + bitangent * eps;
  vec3 dT = pT + normalize(pT) * evalDisplacement(pT) - displaced;
  vec3 dB = pB + normalize(pB) * evalDisplacement(pB) - displaced;
  vec3 perturbedNormal = normalize(cross(dT, dB));
  if (dot(perturbedNormal, nrm) < 0.0) {
    perturbedNormal = -perturbedNormal;
  }

  vWave = disp / max(uNoiseAmp, 0.001);
  vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
  vViewPosition = -mvPosition.xyz;
  vNormal = normalize(normalMatrix * perturbedNormal);

  gl_Position = projectionMatrix * mvPosition;
}
`;

const CORE_FRAGMENT_SHADER = `
precision mediump float;

uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uDeepGlass;
uniform float uTime;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vWave;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vViewPosition);
  float NdotV = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - NdotV, 2.35);
  float rimSharp = pow(1.0 - NdotV, 4.6);

  float sheen = 0.5 + 0.5 * sin(vWave * 3.2 + fresnel * 2.8 - uTime * 0.55);
  vec3 glassBody = mix(uDeepGlass, uColorA * 0.82, 0.28 + fresnel * 0.55);
  vec3 rimTint = mix(uColorA, uColorB, clamp(0.45 + sheen * 0.45, 0.0, 1.0));

  vec3 L1 = normalize(vec3(0.56, 0.72, 0.46));
  vec3 L2 = normalize(vec3(-0.62, -0.34, 0.58));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);
  float spec1 = pow(max(dot(N, H1), 0.0), 96.0);
  float spec2 = pow(max(dot(N, H2), 0.0), 32.0);

  vec3 col = mix(glassBody, rimTint, fresnel * 0.88);
  col += uColorB * rimSharp * 0.95;
  col += vec3(0.95, 0.97, 1.0) * spec1 * 1.15;
  col += uColorA * spec2 * 0.48;

  /* Прозрачный оптический центр -> плотная преломляющая кромка Fresnel */
  float alpha = clamp(0.22 + fresnel * 0.68 + spec1 * 0.45, 0.20, 0.92);
  gl_FragColor = vec4(col, alpha);
}
`;

const INNER_CORE_VERTEX = `
precision mediump float;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vViewPosition = -mvPosition.xyz;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mvPosition;
}
`;

const INNER_CORE_FRAGMENT = `
precision mediump float;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uTime;

varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(vViewPosition);
  float facing = clamp(dot(N, V), 0.0, 1.0);
  float rim = pow(1.0 - facing, 2.2);
  float pulse = 0.90 + 0.10 * sin(uTime * 0.9);
  vec3 hotCore = mix(uColorA, uColorB, pow(facing, 0.85));
  hotCore = mix(hotCore, vec3(0.95, 0.97, 1.0), pow(facing, 2.4) * 0.85);
  hotCore += uColorB * rim * 0.45;
  float intensity = (0.48 + pow(facing, 1.2) * 1.05) * pulse;
  gl_FragColor = vec4(hotCore * intensity, clamp(intensity * 0.88, 0.0, 1.0));
}
`;

const HALO_VERTEX = `
precision mediump float;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const HALO_FRAGMENT = `
precision mediump float;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uFalloff;
varying vec2 vUv;

void main() {
  vec2 centered = (vUv - 0.5) * 2.0;
  float r2 = dot(centered, centered);
  float glow = exp(-r2 * uFalloff) * smoothstep(1.0, 0.12, sqrt(r2));
  gl_FragColor = vec4(uColor * glow, glow * uOpacity);
}
`;

const NODE_FLARE_FRAGMENT = `
precision mediump float;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying vec2 vUv;

void main() {
  vec2 c = (vUv - 0.5) * 2.0;
  float r = length(c);
  if (r > 1.0) discard;
  float core = exp(-r * r * 18.0);
  float halo = exp(-r * r * 4.5) * 0.55;
  vec3 col = mix(uColorA, uColorB, clamp(halo * 1.8, 0.0, 1.0));
  col = mix(col, vec3(0.96, 0.98, 1.0), clamp(core * 1.35, 0.0, 1.0));
  float alpha = clamp((core + halo) * uOpacity, 0.0, 1.0);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col * 1.25, alpha);
}
`;

const FILAMENT_VERTEX = `
precision mediump float;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FILAMENT_FRAGMENT = `
precision mediump float;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uHighlight;
uniform float uTime;
varying vec2 vUv;

void main() {
  float gleam = 0.74 + 0.26 * sin(vUv.x * 12.56637 - uTime * 0.65);
  vec3 col = mix(uColorA, uColorB, 0.45 + 0.38 * uHighlight);
  float alpha = (0.24 + uHighlight * 0.62) * gleam;
  gl_FragColor = vec4(col * (0.85 + uHighlight * 1.05), alpha);
}
`;

const PULSE_ARC_FRAGMENT = `
precision mediump float;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uTime;
uniform float uPulseSpeed;
uniform float uHighlight;
uniform float uDirection;
uniform float uPhaseOffset;
uniform float uRiskBeacon;
varying vec2 vUv;

float pulsePacket(float u, float headPos, float tailLen, float dir) {
  float dist = dir > 0.0 ? fract(headPos - u) : fract(u - headPos);
  float tail = exp(-dist * tailLen) * smoothstep(0.58, 0.0, dist);
  float head = exp(-pow(dist * 32.0, 2.0));
  return tail * 0.95 + head * 1.35;
}

void main() {
  float travel = uTime * uPulseSpeed * uDirection + uPhaseOffset;
  float p1 = pulsePacket(vUv.x, fract(travel), 7.2, uDirection);
  float p2 = pulsePacket(vUv.x, fract(travel + 0.50), 8.6, uDirection);
  float p3 = pulsePacket(vUv.x, fract(travel + 0.24), 12.0, uDirection) * 0.68;
  float intensity = max(max(p1, p2), p3);

  float beacon = 1.0 + uRiskBeacon * 0.36 * (0.5 + 0.5 * sin(uTime * 2.4 + uPhaseOffset * 6.283));
  float boost = (0.95 + uHighlight * 1.10) * beacon;

  vec3 headCol = vec3(0.96, 0.98, 1.0);
  vec3 col = mix(uColorA, uColorB, clamp(intensity, 0.0, 1.0));
  col = mix(col, headCol, smoothstep(0.70, 1.45, intensity));

  float alpha = clamp(intensity * 0.96 * (0.62 + uHighlight * 0.58), 0.0, 1.0);
  if (alpha < 0.012) discard;
  gl_FragColor = vec4(col * boost, alpha);
}
`;

const LINK_VERTEX = `
precision mediump float;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const LINK_FRAGMENT = `
precision mediump float;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
uniform float uTime;
uniform float uPhase;
varying vec2 vUv;

void main() {
  float edgeFade = smoothstep(0.0, 0.12, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
  float flow = fract(vUv.y + uTime * 0.24 + uPhase);
  float signal = exp(-pow((flow - 0.5) * 4.4, 2.0));
  vec3 col = mix(uColorA, uColorB, signal);
  float alpha = uOpacity * edgeFade * (0.44 + signal * 0.92);
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(col * (1.0 + signal * 0.85), alpha);
}
`;

const PARTICLE_VERTEX = `
precision mediump float;

attribute float aSize;
attribute float aTint;
attribute float aSeed;

uniform float uTime;
uniform float uPixelRatio;
uniform vec2 uPointer;
uniform float uPointerInfluence;
uniform float uSpinSpeed;

varying float vTint;
varying float vAlpha;

void main() {
  vec3 pos = position;
  float angle = uTime * (0.032 + aSeed * 0.022) * uSpinSpeed;
  float cs = cos(angle);
  float sn = sin(angle);
  vec2 rotated = mat2(cs, -sn, sn, cs) * pos.xz;
  pos.x = rotated.x;
  pos.z = rotated.y;
  pos.y += sin(uTime * 0.24 + aSeed * 6.283) * 0.09;

  pos.x += uPointer.x * (0.32 + aSeed * 0.45) * uPointerInfluence;
  pos.y += uPointer.y * (0.26 + aSeed * 0.35) * uPointerInfluence;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(-mvPosition.z, 1.0)), 1.5, 11.0);

  vTint = aTint;
  vAlpha = 0.24 + 0.52 * (0.5 + 0.5 * sin(uTime * 0.9 + aSeed * 12.56));
}
`;

const PARTICLE_FRAGMENT = `
precision mediump float;

uniform vec3 uColorB;

varying float vTint;
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float mask = smoothstep(0.5, 0.08, d);
  if (mask < 0.01) discard;
  vec3 col = mix(vec3(0.929, 0.949, 0.980), uColorB, vTint);
  gl_FragColor = vec4(col, mask * vAlpha);
}
`;

function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#070C18');

  const panelDefs = [
    { pos: [0, 7, 2], rot: [Math.PI / 2, 0, 0], scale: [10, 5, 1], color: '#E4EEFF' },
    { pos: [-8, 1.5, 3], rot: [0, Math.PI / 2.2, 0], scale: [9, 6, 1], color: '#68ACFF' },
    { pos: [8, 2.5, -2], rot: [0, -Math.PI / 2.2, 0], scale: [8, 4.5, 1], color: '#BFD7FA' },
    { pos: [0, -7, 1], rot: [-Math.PI / 2, 0, 0], scale: [12, 8, 1], color: '#162848' },
    { pos: [0, 1, -9], rot: [0, 0, 0], scale: [14, 7, 1], color: '#1D355C' }
  ];

  const disposableGeos = [];
  const disposableMats = [];
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  disposableGeos.push(planeGeo);

  for (const def of panelDefs) {
    const mat = new THREE.MeshBasicMaterial({ color: def.color, side: THREE.DoubleSide });
    disposableMats.push(mat);
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.set(def.pos[0], def.pos[1], def.pos[2]);
    mesh.rotation.set(def.rot[0], def.rot[1], def.rot[2]);
    mesh.scale.set(def.scale[0], def.scale[1], def.scale[2]);
    envScene.add(mesh);
  }

  const envRT = pmrem.fromScene(envScene, 0.032);
  for (const g of disposableGeos) g.dispose();
  for (const m of disposableMats) m.dispose();
  pmrem.dispose();

  return envRT;
}

export class OrbitaScene3D {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.embedMode = options.embedMode === 'hero' || options.embedMode === 'lab' ? options.embedMode : null;
    this.webglActive = false;
    this.ready = false;
    this.disposed = false;

    this.time = 0;
    this.scrollProgress = 0;
    this.targetScrollProgress = 0;
    this.activeMode = 'deals';
    this.activeLayer = 'capture';

    this.labExplodeTarget = 0;
    this.labExplodeCurr = 0;
    this.labSpeedMulTarget = 1.0;
    this.labSpeedMulCurr = 1.0;
    this.dragYawTarget = 0;
    this.dragYawCurr = 0;
    this.dragPitchTarget = 0;
    this.dragPitchCurr = 0;
    this.autoOrbitYaw = 0;
    this.isDragging = false;

    this.sectionStops = {
      system: 0.0,
      contours: 0.34,
      analytics: 0.68,
      pilot: 1.0
    };

    this.pointerTarget = { x: 0, y: 0 };
    this.pointerCurrent = { x: 0, y: 0 };
    this.pointerStrength = 0.65;

    this.currentColorA = MODES.deals.colorA.clone();
    this.currentColorB = MODES.deals.colorB.clone();
    this.currentDeepGlass = MODES.deals.deepGlass.clone();
    this.currentSpinScale = MODES.deals.spinScale;
    this.currentPulseSpeed = MODES.deals.pulseSpeed;
    this.currentNoiseAmp = MODES.deals.noiseAmp;
    this.currentRiskBeacon = MODES.deals.riskBeacon;

    this.ringHighlights = [0.65, 0.55, 0.55];
    this.ringAnglesCurr = MODES.deals.ringAngles.map((a) => a.slice());
    this.ringPosYCurr = [0, 0, 0];
    this.ringScaleCurr = [1, 1, 1];
    this.ringSpinAngles = [0.22, 1.38, 2.66];

    this.rootPosCurr = new THREE.Vector3(2.12, -0.18, 0);
    this.rootScaleCurr = 0.78;
    this.camPosCurr = new THREE.Vector3(0, 0.10, 8.6);
    this.camLookCurr = new THREE.Vector3(0, 0, 0);
    this.coreScaleCurr = 1.0;
    this.linksOpacityCurr = 0.0;

    this.disposables = [];
    this.envRT = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;

    this._init();
  }

  _track(resource) {
    if (resource) this.disposables.push(resource);
    return resource;
  }

  _init() {
    if (!this.canvas) return;
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
    } catch {
      this.webglActive = false;
      this.ready = true;
      return;
    }

    const width = window.innerWidth || 1440;
    const height = window.innerHeight || 900;
    const isMobile = width <= 768;

    const maxDpr = this.embedMode === 'lab' ? 1 : (this.embedMode ? 1.25 : (isMobile ? 1.75 : 2));
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070B14');
    this.scene.fog = new THREE.FogExp2('#070B14', 0.032);

    this.camera = new THREE.PerspectiveCamera(isMobile ? 44 : 40, width / Math.max(height, 1), 0.1, 60);
    this.camera.position.copy(this.camPosCurr);

    this.envRT = createStudioEnvironment(this.renderer);
    this.scene.environment = this.envRT.texture;

    this._setupLights();
    this._buildSculpture(isMobile);

    this.webglActive = true;
    this.ready = true;
    this.snapToTargets();
  }

  _setupLights() {
    const keyLight = new THREE.DirectionalLight('#E4EFFF', 2.65);
    keyLight.position.set(5.5, 6.5, 5.2);
    this.scene.add(keyLight);

    this.accentRimLight = new THREE.DirectionalLight('#5EA2FF', 1.85);
    this.accentRimLight.position.set(-5.2, -3.4, 3.6);
    this.scene.add(this.accentRimLight);

    const backRim = new THREE.DirectionalLight('#92BDF2', 0.90);
    backRim.position.set(0.0, 2.6, -6.2);
    this.scene.add(backRim);

    const ambient = new THREE.AmbientLight('#182846', 0.50);
    this.scene.add(ambient);

    this.corePointLight = new THREE.PointLight('#B4D4FF', 3.4, 12, 1.6);
    this.corePointLight.position.set(0, 0, 0);
  }

  _buildSculpture(isMobile) {
    this.orbitaRoot = new THREE.Group();
    this.scene.add(this.orbitaRoot);

    /* Узел 1: Многослойное оптическое стеклянное ядро */
    this.coreGroup = new THREE.Group();
    this.orbitaRoot.add(this.coreGroup);
    this.coreGroup.add(this.corePointLight);

    const haloGeo = this._track(new THREE.PlaneGeometry(1, 1));
    this.haloOuterMat = this._track(new THREE.ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColor: { value: this.currentColorA.clone() },
        uOpacity: { value: 0.22 },
        uFalloff: { value: 3.0 }
      }
    }));
    this.haloOuter = new THREE.Mesh(haloGeo, this.haloOuterMat);
    this.haloOuter.scale.set(5.5, 5.5, 1);
    this.haloOuter.renderOrder = 0;
    this.coreGroup.add(this.haloOuter);

    this.haloInnerMat = this._track(new THREE.ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: HALO_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColor: { value: this.currentColorB.clone() },
        uOpacity: { value: 0.48 },
        uFalloff: { value: 6.4 }
      }
    }));
    this.haloInner = new THREE.Mesh(haloGeo, this.haloInnerMat);
    this.haloInner.scale.set(2.55, 2.55, 1);
    this.haloInner.renderOrder = 1;
    this.coreGroup.add(this.haloInner);

    /* Внутренний энергетический кристалл-фокус (виден сквозь оптическое стекло) */
    const innerGeo = this._track(new THREE.IcosahedronGeometry(0.48, 4));
    this.innerCoreMat = this._track(new THREE.ShaderMaterial({
      vertexShader: INNER_CORE_VERTEX,
      fragmentShader: INNER_CORE_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: this.currentColorA.clone() },
        uColorB: { value: this.currentColorB.clone() }
      }
    }));
    this.innerCoreMesh = new THREE.Mesh(innerGeo, this.innerCoreMat);
    this.innerCoreMesh.renderOrder = 2;
    this.coreGroup.add(this.innerCoreMesh);

    /* Внутренняя фацетная оптическая решётка */
    const latticeBase = new THREE.IcosahedronGeometry(0.78, 1);
    const latticeGeo = this._track(new THREE.EdgesGeometry(latticeBase));
    latticeBase.dispose();
    this.latticeMat = this._track(new THREE.LineBasicMaterial({
      color: '#B4D4FF',
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    this.latticeMesh = new THREE.LineSegments(latticeGeo, this.latticeMat);
    this.latticeMesh.renderOrder = 3;
    this.coreGroup.add(this.latticeMesh);

    /* Внутренний световой меридиан внутри линзы */
    const meridianGeo = this._track(new THREE.TorusGeometry(0.92, 0.008, 8, 88));
    this.meridianMat = this._track(new THREE.MeshBasicMaterial({
      color: '#B4D4FF',
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    this.meridianMesh = new THREE.Mesh(meridianGeo, this.meridianMat);
    this.meridianMesh.rotation.set(0.72, 0.42, 0);
    this.meridianMesh.renderOrder = 3;
    this.coreGroup.add(this.meridianMesh);

    /* Внешняя полупрозрачная преломляющая оптическая линза */
    const coreGeo = this._track(new THREE.IcosahedronGeometry(1.14, 10));
    this.coreMat = this._track(new THREE.ShaderMaterial({
      vertexShader: CORE_VERTEX_SHADER,
      fragmentShader: CORE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uNoiseAmp: { value: this.currentNoiseAmp },
        uNoiseFreq: { value: 1.25 },
        uPointer3D: { value: new THREE.Vector3(0, 0, 1.4) },
        uPointerStrength: { value: this.pointerStrength },
        uColorA: { value: this.currentColorA.clone() },
        uColorB: { value: this.currentColorB.clone() },
        uDeepGlass: { value: this.currentDeepGlass.clone() }
      }
    }));
    this.coreMesh = new THREE.Mesh(coreGeo, this.coreMat);
    this.coreMesh.renderOrder = 4;
    this.coreGroup.add(this.coreMesh);

    /* Узел 2: Три титаново-стеклянных орбитальных кольца и кометные импульсы */
    const ringConfigs = [
      {
        radius: 1.84,
        tube: 0.034,
        radialSegs: 16,
        tubularSegs: 96,
        metalColor: '#A6BCD8',
        metalness: 0.88,
        roughness: 0.21,
        envIntensity: 1.6,
        innerR: 1.77,
        pulseDir: 1.0,
        phase: 0.08,
        baseSpin: 0.095,
        ticksCount: 16,
        tickScale: [0.015, 0.054, 0.012],
        outerWire: false
      },
      {
        radius: 2.32,
        tube: 0.040,
        radialSegs: 16,
        tubularSegs: 112,
        metalColor: '#B8CBE4',
        metalness: 0.90,
        roughness: 0.18,
        envIntensity: 1.7,
        innerR: 2.24,
        pulseDir: -1.0,
        phase: 0.41,
        baseSpin: -0.072,
        ticksCount: 24,
        tickScale: [0.020, 0.082, 0.014],
        outerWire: false
      },
      {
        radius: 2.80,
        tube: 0.030,
        radialSegs: 16,
        tubularSegs: 120,
        metalColor: '#8CA4C4',
        metalness: 0.86,
        roughness: 0.24,
        envIntensity: 1.5,
        innerR: 2.72,
        pulseDir: 1.0,
        phase: 0.72,
        baseSpin: 0.055,
        ticksCount: 0,
        tickScale: [0, 0, 0],
        outerWire: true
      }
    ];

    this.ringGroups = [];
    this.ringSpinGroups = [];
    this.filamentMats = [];
    this.pulseMats = [];
    this.flareNodes = [];
    this.ringConfigs = ringConfigs;

    const tickGeo = this._track(new THREE.BoxGeometry(1, 1, 1));
    const tickMat = this._track(new THREE.MeshStandardMaterial({
      color: '#CEDDF2',
      metalness: 0.92,
      roughness: 0.18,
      envMapIntensity: 1.65
    }));

    this.flareMat = this._track(new THREE.ShaderMaterial({
      vertexShader: HALO_VERTEX,
      fragmentShader: NODE_FLARE_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColorA: { value: this.currentColorA.clone() },
        uColorB: { value: this.currentColorB.clone() },
        uOpacity: { value: 0.95 }
      }
    }));

    const dummy = new THREE.Object3D();

    ringConfigs.forEach((cfg) => {
      const tiltGroup = new THREE.Group();
      const spinGroup = new THREE.Group();
      tiltGroup.add(spinGroup);
      this.orbitaRoot.add(tiltGroup);

      const rimGeo = this._track(new THREE.TorusGeometry(cfg.radius, cfg.tube, cfg.radialSegs, cfg.tubularSegs));
      const rimMat = this._track(new THREE.MeshStandardMaterial({
        color: cfg.metalColor,
        metalness: cfg.metalness,
        roughness: cfg.roughness,
        envMapIntensity: cfg.envIntensity
      }));
      spinGroup.add(new THREE.Mesh(rimGeo, rimMat));

      const filGeo = this._track(new THREE.TorusGeometry(cfg.innerR, 0.011, 8, 96));
      const filMat = this._track(new THREE.ShaderMaterial({
        vertexShader: FILAMENT_VERTEX,
        fragmentShader: FILAMENT_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: {
          uColorA: { value: this.currentColorA.clone() },
          uColorB: { value: this.currentColorB.clone() },
          uHighlight: { value: 0.55 },
          uTime: { value: 0 }
        }
      }));
      spinGroup.add(new THREE.Mesh(filGeo, filMat));
      this.filamentMats.push(filMat);

      /* Чистый внешний световой трек комет-дуг (0 пересечений с титаном) */
      const pulseTrackRadius = cfg.radius + cfg.tube + 0.016;
      const pulseGeo = this._track(new THREE.TorusGeometry(pulseTrackRadius, 0.017, 10, 112));
      const pulseMat = this._track(new THREE.ShaderMaterial({
        vertexShader: FILAMENT_VERTEX,
        fragmentShader: PULSE_ARC_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: {
          uColorA: { value: this.currentColorA.clone() },
          uColorB: { value: this.currentColorB.clone() },
          uTime: { value: 0 },
          uPulseSpeed: { value: this.currentPulseSpeed },
          uHighlight: { value: 0.55 },
          uDirection: { value: cfg.pulseDir },
          uPhaseOffset: { value: cfg.phase },
          uRiskBeacon: { value: 0.0 }
        }
      }));
      const pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
      pulseMesh.renderOrder = 5;
      spinGroup.add(pulseMesh);
      this.pulseMats.push(pulseMat);

      if (cfg.ticksCount > 0) {
        const inst = new THREE.InstancedMesh(tickGeo, tickMat, cfg.ticksCount);
        for (let i = 0; i < cfg.ticksCount; i += 1) {
          const theta = (i / cfg.ticksCount) * Math.PI * 2;
          const rad = cfg.radius + cfg.tube * 1.15;
          dummy.position.set(Math.cos(theta) * rad, Math.sin(theta) * rad, 0);
          dummy.rotation.set(0, 0, theta + Math.PI / 2);
          dummy.scale.set(cfg.tickScale[0], cfg.tickScale[1], cfg.tickScale[2]);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        spinGroup.add(inst);
      }

      if (cfg.outerWire) {
        const wireGeo = this._track(new THREE.TorusGeometry(2.90, 0.008, 6, 104));
        const wireMat = this._track(new THREE.MeshBasicMaterial({
          color: '#9AB6DB',
          transparent: true,
          opacity: 0.34
        }));
        spinGroup.add(new THREE.Mesh(wireGeo, wireMat));
      }

      /* 2 мягких радиальных световых узла-блика на головках главных кометных дуг */
      const ringFlares = [];
      for (let f = 0; f < 2; f += 1) {
        const flare = new THREE.Mesh(haloGeo, this.flareMat);
        flare.scale.set(0.28, 0.28, 1);
        flare.renderOrder = 6;
        spinGroup.add(flare);
        ringFlares.push(flare);
      }
      this.flareNodes.push(ringFlares);

      this.ringGroups.push(tiltGroup);
      this.ringSpinGroups.push(spinGroup);
    });

    /* Узел 3: Вертикальные связи пайплайна (Сцена 2) */
    this.verticalLinksGroup = new THREE.Group();
    this.orbitaRoot.add(this.verticalLinksGroup);
    this.linkMats = [];

    const linkGeo = this._track(new THREE.CylinderGeometry(0.0055, 0.0055, 2.86, 6, 1, true));
    const linkRadius = 1.56;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const mat = this._track(new THREE.ShaderMaterial({
        vertexShader: LINK_VERTEX,
        fragmentShader: LINK_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uColorA: { value: this.currentColorA.clone() },
          uColorB: { value: this.currentColorB.clone() },
          uOpacity: { value: 0.0 },
          uTime: { value: 0 },
          uPhase: { value: i * 0.17 }
        }
      }));
      const mesh = new THREE.Mesh(linkGeo, mat);
      mesh.position.set(Math.cos(a) * linkRadius, 0, Math.sin(a) * linkRadius);
      this.verticalLinksGroup.add(mesh);
      this.linkMats.push(mat);
    }

    const nodeGeo = this._track(new THREE.SphereGeometry(0.026, 10, 8));
    this.linkNodesMat = this._track(new THREE.MeshBasicMaterial({
      color: '#B4D4FF',
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const nodeInst = new THREE.InstancedMesh(nodeGeo, this.linkNodesMat, 18);
    const tierYs = [1.42, 0.0, -1.42];
    let nIdx = 0;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      for (let t = 0; t < 3; t += 1) {
        dummy.position.set(Math.cos(a) * linkRadius, tierYs[t], Math.sin(a) * linkRadius);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        nodeInst.setMatrixAt(nIdx, dummy.matrix);
        nIdx += 1;
      }
    }
    nodeInst.instanceMatrix.needsUpdate = true;
    this.verticalLinksGroup.add(nodeInst);

    /* Узел 4: Поле GPU-частиц */
    const particleCount = isMobile ? 420 : 720;
    const positions = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const tints = new Float32Array(particleCount);
    const seeds = new Float32Array(particleCount);

    let seedState = 1337;
    const rand = () => {
      seedState = (seedState * 16807) % 2147483647;
      return (seedState - 1) / 2147483646;
    };

    for (let i = 0; i < particleCount; i += 1) {
      const radius = 2.75 + Math.pow(rand(), 0.72) * 6.8;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.62;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta) - 0.8;
      sizes[i] = 1.6 + rand() * 2.8;
      tints[i] = rand();
      seeds[i] = rand();
    }

    const particleGeo = this._track(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    particleGeo.setAttribute('aTint', new THREE.BufferAttribute(tints, 1));
    particleGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.particleMat = this._track(new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX,
      fragmentShader: PARTICLE_FRAGMENT,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.dpr },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uPointerInfluence: { value: 0.45 },
        uSpinSpeed: { value: 1.0 },
        uColorB: { value: this.currentColorB.clone() }
      }
    }));

    this.dataParticles = new THREE.Points(particleGeo, this.particleMat);
    this.scene.add(this.dataParticles);

    this._invQuat = new THREE.Quaternion();
  }

  setSectionStops(stops) {
    if (!stops) return;
    this.sectionStops = {
      system: 0.0,
      contours: clamp(stops.contours ?? 0.34, 0.15, 0.55),
      analytics: clamp(stops.analytics ?? 0.68, 0.48, 0.88),
      pilot: clamp(stops.pilot ?? 1.0, 0.82, 1.0)
    };
  }

  _computeStageTargets(p) {
    const width = window.innerWidth || 1440;
    const height = window.innerHeight || 900;
    const aspect = width / Math.max(height, 1);
    const isMobile = width <= 768;
    const isNarrow = width <= 375;
    const isTablet = width > 768 && width <= 1024;

    if (this.embedMode === 'hero') {
      const rootPos = isMobile
        ? new THREE.Vector3(0.18, 1.32, 0.0)
        : isTablet
          ? new THREE.Vector3(1.52, -0.04, 0.0)
          : new THREE.Vector3(2.24, 0.04, 0.0);
      const rootScale = isMobile ? (isNarrow ? 0.42 : 0.48) : isTablet ? 0.74 : 0.86;
      const camPos = new THREE.Vector3(0.0, 0.08, isMobile ? 8.6 : 8.25);
      const camLook = new THREE.Vector3(0.0, 0.0, 0.0);
      return {
        morphFactor: 0,
        toAnalytics: 0,
        toPilot: 0,
        rootPos,
        rootScale,
        camPos,
        camLook,
        activeLayerIndex: 0
      };
    }

    if (this.embedMode === 'lab') {
      const mf = this.labExplodeCurr;
      const baseScale = aspect < 1.05 ? clamp(aspect * 0.82, 0.62, 0.84) : 0.86;
      const rootPos = new THREE.Vector3(0.0, 0.0, 0.0);
      const rootScale = lerpNum(baseScale, baseScale * 0.88, mf);
      const camPos = new THREE.Vector3(0.0, lerpNum(0.06, 1.12, mf), lerpNum(8.15, 8.95, mf));
      const camLook = new THREE.Vector3(0.0, 0.0, 0.0);
      return {
        morphFactor: mf,
        toAnalytics: 0,
        toPilot: 0,
        rootPos,
        rootScale,
        camPos,
        camLook,
        activeLayerIndex: 1
      };
    }

    const s1 = this.sectionStops.system;
    const s2 = this.sectionStops.contours;
    const s3 = this.sectionStops.analytics;
    const s4 = this.sectionStops.pilot;

    const toContours = smoothstep(s1 + (s2 - s1) * 0.22, s2 - (s2 - s1) * 0.04, p);
    const toAnalytics = smoothstep(s2 + (s3 - s2) * 0.24, s3 - (s3 - s2) * 0.04, p);
    const toPilot = smoothstep(s3 + (s4 - s3) * 0.24, s4 - (s4 - s3) * 0.04, p);

    const morphFactor = toContours * (1 - toAnalytics);
    const layerInfo = LAYERS[this.activeLayer] || LAYERS.capture;

    const rootPos = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    let rootScale = 0.78;

    if (isMobile) {
      const mScale = isNarrow ? 0.31 : 0.35;
      const p1 = new THREE.Vector3(0.0, 1.98, 0.0);
      const p2 = new THREE.Vector3(0.0, 1.88, 0.0);
      const p3 = new THREE.Vector3(0.55, -0.85, -1.8);
      const p4 = new THREE.Vector3(0.35, 1.65, -1.1);

      rootPos.copy(p1).lerp(p2, toContours).lerp(p3, toAnalytics).lerp(p4, toPilot);
      rootScale = lerpNum(
        lerpNum(lerpNum(mScale, mScale * 0.90, toContours), mScale * 0.96, toAnalytics),
        mScale * 0.90,
        toPilot
      );

      camPos.set(0.0, lerpNum(0.06, 0.28 + layerInfo.tierY * 0.10, morphFactor), lerpNum(9.0, 8.55, morphFactor));
      camLook.set(0.0, lerpNum(0.0, 0.18 + layerInfo.tierY * 0.14, morphFactor), 0.0);
    } else if (isTablet) {
      const p1 = new THREE.Vector3(1.55, -0.14, 0.0);
      const p2 = new THREE.Vector3(-1.58, -0.06, 0.0);
      const p3 = new THREE.Vector3(2.25, -1.10, -1.5);
      const p4 = new THREE.Vector3(1.80, -0.08, -0.45);

      rootPos.copy(p1).lerp(p2, toContours).lerp(p3, toAnalytics).lerp(p4, toPilot);
      rootScale = lerpNum(lerpNum(lerpNum(0.70, 0.66, toContours), 0.72, toAnalytics), 0.70, toPilot);

      const c1 = new THREE.Vector3(0.0, 0.10, 8.6);
      const c2 = new THREE.Vector3(-0.22, 0.98 + layerInfo.tierY * 0.26, 7.6);
      const c3 = new THREE.Vector3(0.0, 0.08, 8.5);
      const c4 = new THREE.Vector3(0.0, 0.06, 8.9);
      camPos.copy(c1).lerp(c2, toContours).lerp(c3, toAnalytics).lerp(c4, toPilot);

      const l1 = new THREE.Vector3(0.0, 0.0, 0.0);
      const l2 = new THREE.Vector3(-0.28, layerInfo.tierY * 0.40, 0.0);
      camLook.copy(l1).lerp(l2, morphFactor);
    } else {
      const p1 = new THREE.Vector3(2.12, -0.18, 0.0);
      const p2 = new THREE.Vector3(-2.05, -0.08, 0.0);
      const p3 = new THREE.Vector3(2.95, -1.22, -1.35);
      const p4 = new THREE.Vector3(2.24, -0.08, -0.45);

      rootPos.copy(p1).lerp(p2, toContours).lerp(p3, toAnalytics).lerp(p4, toPilot);
      rootScale = lerpNum(lerpNum(lerpNum(0.78, 0.75, toContours), 0.84, toAnalytics), 0.78, toPilot);

      const c1 = new THREE.Vector3(0.0, 0.10, 8.6);
      const c2 = new THREE.Vector3(-0.22, 1.04 + layerInfo.tierY * 0.28, 7.45);
      const c3 = new THREE.Vector3(0.0, 0.08, 8.4);
      const c4 = new THREE.Vector3(0.0, 0.06, 8.9);
      camPos.copy(c1).lerp(c2, toContours).lerp(c3, toAnalytics).lerp(c4, toPilot);

      const l1 = new THREE.Vector3(0.0, 0.0, 0.0);
      const l2 = new THREE.Vector3(-0.32, layerInfo.tierY * 0.42, 0.0);
      camLook.copy(l1).lerp(l2, morphFactor);
    }

    return {
      morphFactor,
      toAnalytics,
      toPilot,
      rootPos,
      rootScale,
      camPos,
      camLook,
      activeLayerIndex: layerInfo.index
    };
  }

  setMode(modeKey) {
    if (MODES[modeKey]) {
      this.activeMode = modeKey;
    }
  }

  setLayer(layerKey) {
    if (LAYERS[layerKey]) {
      this.activeLayer = layerKey;
    }
  }

  setScrollProgress(progress) {
    this.targetScrollProgress = clamp(progress, 0, 1);
  }

  setPointer(nx, ny) {
    this.pointerTarget.x = clamp(nx, -1, 1);
    this.pointerTarget.y = clamp(ny, -1, 1);
  }

  setReducedMotion(enabled) {
    this.reducedMotion = Boolean(enabled);
  }

  setLabExplode(val) {
    this.labExplodeTarget = clamp(Number(val) || 0, 0, 1);
  }

  setSpeedMultiplier(val) {
    this.labSpeedMulTarget = clamp(Number(val) || 1, 0.4, 2.5);
  }

  addDragDelta(dx, dy) {
    this.dragYawTarget += dx;
    this.dragPitchTarget = clamp(this.dragPitchTarget + dy, -0.78, 0.78);
  }

  setDragging(active) {
    this.isDragging = Boolean(active);
  }

  renderNow() {
    if (!this.webglActive || this.disposed || !this.renderer || !this.scene || !this.camera) return;
    this.renderer.render(this.scene, this.camera);
  }

  resize(width, height) {
    if (!this.renderer || !this.camera || this.disposed) return;
    const w = Math.max(width || window.innerWidth || 1440, 1);
    const h = Math.max(height || window.innerHeight || 900, 1);
    const isMobile = w <= 768;

    const maxDpr = this.embedMode === 'lab' ? 1 : (this.embedMode ? 1.25 : (isMobile ? 1.75 : 2));
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.fov = isMobile ? 44 : 40;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    if (this.particleMat) {
      this.particleMat.uniforms.uPixelRatio.value = this.dpr;
    }

    /* Обязательная немедленная перерисовка после setSize (даже при rafPaused) */
    this.snapToTargets();
  }

  snapToTargets() {
    this.scrollProgress = this.targetScrollProgress;
    this.pointerCurrent.x = this.pointerTarget.x;
    this.pointerCurrent.y = this.pointerTarget.y;
    this.labExplodeCurr = this.labExplodeTarget;
    this.labSpeedMulCurr = this.labSpeedMulTarget;
    this.dragYawCurr = this.dragYawTarget;
    this.dragPitchCurr = this.dragPitchTarget;

    const mode = MODES[this.activeMode] || MODES.deals;
    this.currentColorA.copy(mode.colorA);
    this.currentColorB.copy(mode.colorB);
    this.currentDeepGlass.copy(mode.deepGlass);
    this.currentSpinScale = mode.spinScale;
    this.currentPulseSpeed = mode.pulseSpeed;
    this.currentNoiseAmp = mode.noiseAmp;
    this.currentRiskBeacon = mode.riskBeacon;

    const stage = this._computeStageTargets(this.scrollProgress);
    this.rootPosCurr.copy(stage.rootPos);
    this.rootScaleCurr = stage.rootScale;
    this.camPosCurr.copy(stage.camPos);
    this.camLookCurr.copy(stage.camLook);
    this.coreScaleCurr = lerpNum(1.0, 0.56, stage.morphFactor);
    this.linksOpacityCurr = stage.morphFactor * 0.52;

    const tierYs = [LAYERS.capture.tierY, LAYERS.scoring.tierY, LAYERS.finance.tierY];
    const tierScales = [LAYERS.capture.tierScale, LAYERS.scoring.tierScale, LAYERS.finance.tierScale];

    for (let i = 0; i < 3; i += 1) {
      const heroAngles = mode.ringAngles[i];
      this.ringAnglesCurr[i][0] = lerpNum(heroAngles[0], Math.PI / 2 - 0.14, stage.morphFactor);
      this.ringAnglesCurr[i][1] = lerpNum(heroAngles[1], 0.0, stage.morphFactor);
      this.ringAnglesCurr[i][2] = lerpNum(heroAngles[2], 0.0, stage.morphFactor);
      this.ringPosYCurr[i] = lerpNum(0.0, tierYs[i], stage.morphFactor);
      this.ringScaleCurr[i] = lerpNum(1.0, tierScales[i], stage.morphFactor);

      const isActive = i === stage.activeLayerIndex;
      this.ringHighlights[i] = lerpNum(0.58, isActive ? 1.0 : 0.26, stage.morphFactor);
    }

    this._applyVisualState(stage);
    this.renderNow();
  }

  renderStep(dtSec = 1 / 60) {
    if (!this.webglActive || this.disposed) return;

    const dt = clamp(dtSec, 0.0005, 0.08);
    const motionScale = this.reducedMotion ? 0.15 : 1.0;
    this.time += dt * motionScale;

    const fFast = dampFactor(0.11, dt);
    const fMid = dampFactor(0.085, dt);
    const fSlow = dampFactor(0.068, dt);

    this.scrollProgress = lerpNum(this.scrollProgress, this.targetScrollProgress, dampFactor(0.16, dt));
    this.labExplodeCurr = lerpNum(this.labExplodeCurr, this.labExplodeTarget, fMid);
    this.labSpeedMulCurr = lerpNum(this.labSpeedMulCurr, this.labSpeedMulTarget, fMid);
    this.dragYawCurr = lerpNum(this.dragYawCurr, this.dragYawTarget, fFast);
    this.dragPitchCurr = lerpNum(this.dragPitchCurr, this.dragPitchTarget, fFast);

    if (this.embedMode === 'hero') {
      this.autoOrbitYaw += dt * 0.055 * this.currentSpinScale * motionScale;
    } else if (this.embedMode === 'lab' && !this.isDragging) {
      this.autoOrbitYaw += dt * 0.062 * this.currentSpinScale * this.labSpeedMulCurr * motionScale;
    }

    const ptrScale = this.reducedMotion ? 0.0 : 1.0;
    this.pointerCurrent.x = lerpNum(this.pointerCurrent.x, this.pointerTarget.x * ptrScale, fFast);
    this.pointerCurrent.y = lerpNum(this.pointerCurrent.y, this.pointerTarget.y * ptrScale, fFast);

    const mode = MODES[this.activeMode] || MODES.deals;
    this.currentColorA.lerp(mode.colorA, fMid);
    this.currentColorB.lerp(mode.colorB, fMid);
    this.currentDeepGlass.lerp(mode.deepGlass, fMid);
    this.currentSpinScale = lerpNum(this.currentSpinScale, mode.spinScale, fMid);
    this.currentPulseSpeed = lerpNum(this.currentPulseSpeed, mode.pulseSpeed, fMid);
    this.currentNoiseAmp = lerpNum(this.currentNoiseAmp, mode.noiseAmp, fMid);
    this.currentRiskBeacon = lerpNum(this.currentRiskBeacon, mode.riskBeacon, fMid);

    const stage = this._computeStageTargets(this.scrollProgress);

    this.rootPosCurr.lerp(stage.rootPos, fMid);
    this.rootScaleCurr = lerpNum(this.rootScaleCurr, stage.rootScale, fMid);
    this.camPosCurr.lerp(stage.camPos, fSlow);
    this.camLookCurr.lerp(stage.camLook, fMid);

    const targetCoreScale = lerpNum(1.0, 0.56, stage.morphFactor);
    this.coreScaleCurr = lerpNum(this.coreScaleCurr, targetCoreScale, fMid);

    const targetLinksOpacity = stage.morphFactor * 0.52;
    this.linksOpacityCurr = lerpNum(this.linksOpacityCurr, targetLinksOpacity, fMid);

    const tierYs = [LAYERS.capture.tierY, LAYERS.scoring.tierY, LAYERS.finance.tierY];
    const tierScales = [LAYERS.capture.tierScale, LAYERS.scoring.tierScale, LAYERS.finance.tierScale];

    for (let i = 0; i < 3; i += 1) {
      const heroAngles = mode.ringAngles[i];
      const targetRx = lerpNum(heroAngles[0], Math.PI / 2 - 0.14, stage.morphFactor);
      const targetRy = lerpNum(heroAngles[1], 0.0, stage.morphFactor);
      const targetRz = lerpNum(heroAngles[2], 0.0, stage.morphFactor);

      this.ringAnglesCurr[i][0] = lerpNum(this.ringAnglesCurr[i][0], targetRx, fMid);
      this.ringAnglesCurr[i][1] = lerpNum(this.ringAnglesCurr[i][1], targetRy, fMid);
      this.ringAnglesCurr[i][2] = lerpNum(this.ringAnglesCurr[i][2], targetRz, fMid);

      this.ringPosYCurr[i] = lerpNum(this.ringPosYCurr[i], lerpNum(0.0, tierYs[i], stage.morphFactor), fMid);
      this.ringScaleCurr[i] = lerpNum(this.ringScaleCurr[i], lerpNum(1.0, tierScales[i], stage.morphFactor), fMid);

      const isActive = i === stage.activeLayerIndex;
      const targetHl = lerpNum(0.58, isActive ? 1.0 : 0.26, stage.morphFactor);
      this.ringHighlights[i] = lerpNum(this.ringHighlights[i], targetHl, fMid);

      const cfg = this.ringConfigs[i];
      const embedBoost = this.embedMode === 'hero' ? 0.92 : (this.embedMode === 'lab' ? 0.85 * this.labSpeedMulCurr : 1.0);
      this.ringSpinAngles[i] += dt * cfg.baseSpin * this.currentSpinScale * embedBoost * motionScale;
    }

    this._applyVisualState(stage);
    this.renderNow();
  }

  _applyVisualState(stage) {
    if (!this.orbitaRoot || !this.camera) return;

    const parallaxX = this.pointerCurrent.x * 0.36;
    const parallaxY = this.pointerCurrent.y * 0.24;

    this.camera.position.set(
      this.camPosCurr.x + parallaxX,
      this.camPosCurr.y + parallaxY,
      this.camPosCurr.z
    );
    this.camera.lookAt(this.camLookCurr);

    this.orbitaRoot.position.copy(this.rootPosCurr);
    this.orbitaRoot.scale.setScalar(this.rootScaleCurr);

    const pointerTiltX = -this.pointerCurrent.y * 0.14 * (1 - stage.morphFactor * 0.65);
    const pointerTiltY = this.pointerCurrent.x * 0.20 * (1 - stage.morphFactor * 0.65);
    const crmDiagonalRoll = (stage.toAnalytics * (1 - stage.toPilot)) * -0.24;
    if (this.embedMode === 'hero') {
      this.orbitaRoot.rotation.set(
        pointerTiltX + Math.sin(this.time * 0.22) * 0.08,
        pointerTiltY + this.autoOrbitYaw,
        Math.cos(this.time * 0.17) * 0.04
      );
    } else if (this.embedMode === 'lab') {
      this.orbitaRoot.rotation.set(
        this.dragPitchCurr + pointerTiltX * 0.45,
        this.autoOrbitYaw + this.dragYawCurr + pointerTiltY * 0.45,
        0
      );
    } else {
      this.orbitaRoot.rotation.set(
        pointerTiltX,
        pointerTiltY + Math.sin(this.time * 0.15) * 0.07 * (1 - stage.morphFactor * 0.6),
        crmDiagonalRoll
      );
    }

    this.coreGroup.scale.setScalar(this.coreScaleCurr);
    this.coreMesh.rotation.y = this.time * 0.072;
    this.coreMesh.rotation.x = Math.sin(this.time * 0.10) * 0.10;
    this.innerCoreMesh.rotation.y = -this.time * 0.15;
    this.innerCoreMesh.rotation.z = this.time * 0.09;
    this.latticeMesh.rotation.y = -this.time * 0.10;
    this.latticeMesh.rotation.x = this.time * 0.068;
    this.meridianMesh.rotation.z = this.time * 0.19;
    this.meridianMesh.rotation.y = this.time * 0.082;

    this.coreMat.uniforms.uTime.value = this.time;
    this.coreMat.uniforms.uNoiseAmp.value = this.currentNoiseAmp;
    this.coreMat.uniforms.uColorA.value.copy(this.currentColorA);
    this.coreMat.uniforms.uColorB.value.copy(this.currentColorB);
    this.coreMat.uniforms.uDeepGlass.value.copy(this.currentDeepGlass);
    this.coreMat.uniforms.uPointer3D.value.set(
      this.pointerCurrent.x * 1.15,
      this.pointerCurrent.y * 1.15,
      1.12
    );

    this.innerCoreMat.uniforms.uTime.value = this.time;
    this.innerCoreMat.uniforms.uColorA.value.copy(this.currentColorA);
    this.innerCoreMat.uniforms.uColorB.value.copy(this.currentColorB);

    this.latticeMat.color.copy(this.currentColorB);
    this.meridianMat.color.copy(this.currentColorB);

    this.haloInnerMat.uniforms.uColor.value.copy(this.currentColorB);
    this.haloOuterMat.uniforms.uColor.value.copy(this.currentColorA);

    this.accentRimLight.color.copy(this.currentColorA);
    this.corePointLight.color.copy(this.currentColorB);

    this.flareMat.uniforms.uColorA.value.copy(this.currentColorA);
    this.flareMat.uniforms.uColorB.value.copy(this.currentColorB);

    this.orbitaRoot.updateMatrixWorld(true);
    this.coreGroup.getWorldQuaternion(this._invQuat).invert();
    this.haloInner.quaternion.copy(this._invQuat).multiply(this.camera.quaternion);
    this.haloOuter.quaternion.copy(this._invQuat).multiply(this.camera.quaternion);
    const flareOffsets = [0.0, 0.50];

    for (let i = 0; i < 3; i += 1) {
      const cfg = this.ringConfigs[i];
      const tiltGroup = this.ringGroups[i];
      const spinGroup = this.ringSpinGroups[i];

      tiltGroup.position.y = this.ringPosYCurr[i];
      tiltGroup.scale.setScalar(this.ringScaleCurr[i]);
      tiltGroup.rotation.set(
        this.ringAnglesCurr[i][0],
        this.ringAnglesCurr[i][1],
        this.ringAnglesCurr[i][2]
      );
      spinGroup.rotation.z = this.ringSpinAngles[i];
      spinGroup.updateMatrixWorld(true);

      const filMat = this.filamentMats[i];
      filMat.uniforms.uColorA.value.copy(this.currentColorA);
      filMat.uniforms.uColorB.value.copy(this.currentColorB);
      filMat.uniforms.uHighlight.value = this.ringHighlights[i];
      filMat.uniforms.uTime.value = this.time;

      const pulseMat = this.pulseMats[i];
      pulseMat.uniforms.uColorA.value.copy(this.currentColorA);
      pulseMat.uniforms.uColorB.value.copy(this.currentColorB);
      pulseMat.uniforms.uTime.value = this.time;
      pulseMat.uniforms.uPulseSpeed.value = this.currentPulseSpeed * (this.embedMode === 'lab' ? this.labSpeedMulCurr : 1.0);
      pulseMat.uniforms.uHighlight.value = this.ringHighlights[i];
      pulseMat.uniforms.uRiskBeacon.value = this.currentRiskBeacon;

      const trackR = cfg.radius + cfg.tube + 0.016;
      const travel = this.time * this.currentPulseSpeed * cfg.pulseDir + cfg.phase;
      const flares = this.flareNodes[i];
      const fScale = 0.24 + this.ringHighlights[i] * 0.14;
      spinGroup.getWorldQuaternion(this._invQuat).invert();

      for (let f = 0; f < flares.length; f += 1) {
        const theta = (travel + flareOffsets[f]) * Math.PI * 2;
        const flare = flares[f];
        flare.position.set(Math.cos(theta) * trackR, Math.sin(theta) * trackR, 0);
        flare.quaternion.copy(this._invQuat).multiply(this.camera.quaternion);
        flare.scale.set(fScale, fScale, 1);
      }
    }

    this.verticalLinksGroup.visible = this.linksOpacityCurr > 0.005;
    if (this.verticalLinksGroup.visible) {
      this.verticalLinksGroup.rotation.x = -0.14 * stage.morphFactor;
      this.verticalLinksGroup.rotation.y = this.time * 0.045;
      for (const lMat of this.linkMats) {
        lMat.uniforms.uColorA.value.copy(this.currentColorA);
        lMat.uniforms.uColorB.value.copy(this.currentColorB);
        lMat.uniforms.uOpacity.value = this.linksOpacityCurr;
        lMat.uniforms.uTime.value = this.time;
      }
      this.linkNodesMat.color.copy(this.currentColorB);
      this.linkNodesMat.opacity = this.linksOpacityCurr * 1.45;
    }

    this.particleMat.uniforms.uTime.value = this.time;
    this.particleMat.uniforms.uColorB.value.copy(this.currentColorB);
    this.particleMat.uniforms.uPointer.value.set(this.pointerCurrent.x, this.pointerCurrent.y);
    this.particleMat.uniforms.uPointerInfluence.value = lerpNum(0.45, 1.15, stage.toPilot);
    this.particleMat.uniforms.uSpinSpeed.value = this.currentSpinScale * 0.4;
  }

  getTriangleCount() {
    if (!this.renderer || !this.renderer.info) return 0;
    return this.renderer.info.render.triangles || 0;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const item of this.disposables) {
      if (item && typeof item.dispose === 'function') {
        item.dispose();
      }
    }
    this.disposables.length = 0;
    if (this.envRT) {
      this.envRT.dispose();
      this.envRT = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }
}
