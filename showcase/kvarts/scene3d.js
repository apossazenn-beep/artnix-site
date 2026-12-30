import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const KELVIN_HEX = {
  2700: 0xe3b474,
  3500: 0xf2dec0,
  4800: 0xd6e4f2,
};

const NODE_FOCUS_Y = {
  lens: -0.45,
  heatsink: 0.95,
  driver: 1.55,
  mount: 2.05,
};

const damp = (current, target, ease, delta) => {
  const f = 1 - Math.pow(1 - ease, Math.min(delta, 0.05) * 60);
  return current + (target - current) * f;
};

const VignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uOffset: { value: 0.42 },
    uDarkness: { value: 0.48 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    precision mediump float;
    uniform sampler2D tDiffuse;
    uniform float uOffset;
    uniform float uDarkness;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 uv = vUv - 0.5;
      float v = smoothstep(0.84, uOffset, length(uv));
      gl_FragColor = vec4(mix(c.rgb * (1.0 - uDarkness), c.rgb, v), c.a);
    }
  `,
};

const FilmGrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uIntensity: { value: 0.032 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    precision mediump float;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uIntensity;
    varying vec2 vUv;
    float rand(vec2 p) {
      return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
    }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float n = rand(vUv + fract(uTime * 0.37)) - 0.5;
      gl_FragColor = vec4(c.rgb + n * uIntensity, c.a);
    }
  `,
};

function createFlutedGlassGeometry() {
  const geo = new THREE.CylinderGeometry(0.46, 0.46, 4.3, 144, 18, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const theta = Math.atan2(z, x);
      const endExcess = Math.max(0, (Math.abs(y) - 1.92) / 0.23);
      const endTaper = 1.0 - 0.045 * endExcess * endExcess;
      const flute = 0.032 * Math.cos(24 * theta);
      const nextR = (0.46 + flute) * endTaper;
      const scale = nextR / r;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createFlangeGeometry(isTop) {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.43, 0.0),
    new THREE.Vector2(0.485, 0.045),
    new THREE.Vector2(0.485, 0.11),
    new THREE.Vector2(0.455, 0.118),
    new THREE.Vector2(0.485, 0.128),
    new THREE.Vector2(0.485, 0.165),
    new THREE.Vector2(0.455, 0.173),
    new THREE.Vector2(0.485, 0.183),
    new THREE.Vector2(0.485, 0.22),
    new THREE.Vector2(0.455, 0.228),
    new THREE.Vector2(0.485, 0.238),
    new THREE.Vector2(0.485, 0.29),
    new THREE.Vector2(0.435, 0.34),
    new THREE.Vector2(0.35, 0.355),
    new THREE.Vector2(0.16, 0.37),
    new THREE.Vector2(0.11, 0.43),
    new THREE.Vector2(0.055, 0.44),
    new THREE.Vector2(0.0, 0.44),
  ];
  const mapped = isTop
    ? pts
    : pts.map((p) => new THREE.Vector2(p.x, -p.y)).reverse();
  const geo = new THREE.LatheGeometry(mapped, 64);
  geo.computeVertexNormals();
  return geo;
}

function createPrismaticRingGeometry() {
  const pts = [
    new THREE.Vector2(0.492, -0.052),
    new THREE.Vector2(0.562, -0.052),
    new THREE.Vector2(0.594, -0.018),
    new THREE.Vector2(0.594, 0.018),
    new THREE.Vector2(0.562, 0.052),
    new THREE.Vector2(0.492, 0.052),
    new THREE.Vector2(0.486, 0.038),
    new THREE.Vector2(0.486, -0.038),
    new THREE.Vector2(0.492, -0.052),
  ];
  const geo = new THREE.LatheGeometry(pts, 72);
  geo.computeVertexNormals();
  return geo;
}

export function createKvartsScene(canvas, options = {}) {
  const reducedMotion = Boolean(options.reducedMotion);
  const embedMode = options.embedMode === 'hero' || options.embedMode === 'lab' ? options.embedMode : null;
  const onReady = typeof options.onReady === 'function' ? options.onReady : null;
  let readyNotified = false;
  let renderer = null;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    document.body.classList.add('no-webgl');
    return createNoopController();
  }

  const isMobile = () => window.matchMedia('(max-width: 767px)').matches;
  const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

  const getCappedDpr = () => Math.min(window.devicePixelRatio || 1, embedMode === 'lab' ? 1 : (embedMode ? 1.25 : (isMobile() ? 1.5 : 2)));

  renderer.setPixelRatio(getCappedDpr());
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090a0d);

  const camera = new THREE.PerspectiveCamera(
    33,
    window.innerWidth / window.innerHeight,
    0.1,
    60
  );
  camera.position.set(0, 0.05, 10.35);

  // Procedural studio HDRI via RoomEnvironment (zero external HDR assets)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  // Track unique shared geometries & materials for clean teardown
  const trackedGeometries = new Set();
  const trackedMaterials = new Set();
  const trackGeo = (g) => {
    trackedGeometries.add(g);
    return g;
  };
  const trackMat = (m) => {
    trackedMaterials.add(m);
    return m;
  };

  // Architectural wall light pool behind luminaire
  const wallUniforms = {
    uKelvinColor: { value: new THREE.Color(KELVIN_HEX[3500]) },
    uIntensity: { value: 0.75 },
    uIgnition: { value: 1.0 },
    uLightCenter: { value: new THREE.Vector2(0.68, 0.5) },
    uRotation: { value: 0.0 },
    uLabLift: { value: 0.0 },
  };

  const wallGeo = trackGeo(new THREE.PlaneGeometry(26, 18, 1, 1));
  const wallMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: wallUniforms,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision mediump float;
        uniform vec3 uKelvinColor;
        uniform float uIntensity;
        uniform float uIgnition;
        uniform vec2 uLightCenter;
        uniform float uRotation;
        uniform float uLabLift;
        varying vec2 vUv;

        void main() {
          vec3 voidCol = vec3(0.022, 0.025, 0.033);
          vec3 labCol  = vec3(0.040, 0.045, 0.060);
          vec3 base = mix(voidCol, labCol, uLabLift);

          vec2 d = vUv - uLightCenter;
          float rx = d.x * 3.15;
          float ry = d.y * 1.45;
          float radial = exp(-(rx * rx * 3.1 + ry * ry * 2.1));

          // Vertical optical column wash + subtle 24-flute caustic bands
          float colWash = exp(-abs(d.x) * 10.5) * exp(-abs(d.y) * 2.3);
          float caustic = 0.5 + 0.5 * cos(d.x * 78.0 + sin(uRotation * 2.0) * 1.8);
          float causticMask = exp(-abs(d.x) * 7.5) * exp(-abs(d.y) * 2.5) * smoothstep(0.02, 0.16, abs(d.x));

          float power = (0.28 + 0.72 * uIntensity) * uIgnition;
          vec3 lightSpill = uKelvinColor * (radial * 0.15 + colWash * 0.21 + caustic * causticMask * 0.048) * power;

          gl_FragColor = vec4(base + lightSpill, 1.0);
        }
      `,
    })
  );
  const wallMesh = new THREE.Mesh(wallGeo, wallMat);
  wallMesh.position.set(0, 0, -3.6);
  wallMesh.renderOrder = -1;
  wallMesh.frustumCulled = false;
  scene.add(wallMesh);

  // Fixture root assembly
  const fixtureGroup = new THREE.Group();
  fixtureGroup.position.set(1.55, 0, 0);
  scene.add(fixtureGroup);

  const activeColor = new THREE.Color(KELVIN_HEX[3500]);
  const targetColor = new THREE.Color(KELVIN_HEX[3500]);

  // 1. Cast Borosilicate Fluted Glass Column (24 flutes)
  const glassGeo = trackGeo(createFlutedGlassGeometry());
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4f7fa,
      transmission: 0.96,
      ior: 1.52,
      thickness: 1.8,
      dispersion: 1.25,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.18,
      iridescenceIOR: 1.33,
      attenuationColor: activeColor.clone(),
      attenuationDistance: 1.45,
      envMapIntensity: 1.65,
    })
  );
  const glassColumn = new THREE.Mesh(glassGeo, glassMat);
  glassColumn.frustumCulled = false;
  fixtureGroup.add(glassColumn);

  // 2. Inner Linear HDR Luminous Core + Frosted Quartz Diffuser Sleeve + Optical Spine
  const coreGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 4.16, 32, 1));
  const coreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf2,
      emissive: activeColor.clone(),
      emissiveIntensity: reducedMotion ? 2.6 : 0.1,
      roughness: 0.15,
      metalness: 0.0,
      toneMapped: false,
    })
  );
  const luminousCore = new THREE.Mesh(coreGeo, coreMat);
  luminousCore.frustumCulled = false;
  fixtureGroup.add(luminousCore);

  const sleeveUniforms = {
    uColor: { value: activeColor.clone() },
    uPower: { value: reducedMotion ? 0.75 : 0.05 },
  };
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.185, 0.185, 4.1, 32, 1, true));
  const sleeveMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: sleeveUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        precision mediump float;
        uniform vec3 uColor;
        uniform float uPower;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        varying vec2 vUv;
        void main() {
          float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
          float coreGlow = pow(ndv, 1.45);
          float edgeFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
          float alpha = coreGlow * edgeFade * 0.42 * uPower;
          gl_FragColor = vec4(uColor * (1.25 * uPower), alpha);
        }
      `,
    })
  );
  const diffuserSleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
  diffuserSleeve.frustumCulled = false;
  fixtureGroup.add(diffuserSleeve);

  // Dark brushed aluminum inner optical spine (visible refracted through 24 flutes)
  const spineGeo = trackGeo(new THREE.BoxGeometry(0.04, 4.12, 0.18));
  const aluminumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c2029,
      metalness: 0.88,
      roughness: 0.26,
      envMapIntensity: 1.85,
    })
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9fa5b0,
      metalness: 0.92,
      roughness: 0.22,
      envMapIntensity: 1.7,
    })
  );
  const innerSpine = new THREE.Mesh(spineGeo, aluminumMat);
  innerSpine.position.z = -0.14;
  innerSpine.frustumCulled = false;
  fixtureGroup.add(innerSpine);

  // 3. Top & Bottom Milled Anodized Aluminum Flanges
  const topFlangeGeo = trackGeo(createFlangeGeometry(true));
  const topFlange = new THREE.Mesh(topFlangeGeo, aluminumMat);
  topFlange.position.y = 2.13;
  topFlange.frustumCulled = false;
  fixtureGroup.add(topFlange);

  const bottomFlangeGeo = trackGeo(createFlangeGeometry(false));
  const bottomFlange = new THREE.Mesh(bottomFlangeGeo, aluminumMat);
  bottomFlange.position.y = -2.13;
  bottomFlange.frustumCulled = false;
  fixtureGroup.add(bottomFlange);

  // Precision AISI 316L brushed stainless collet rings at flange collars
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.468, 0.012, 12, 64));
  const topCollar = new THREE.Mesh(collarGeo, steelMat);
  topCollar.rotation.x = Math.PI / 2;
  topCollar.position.y = 2.14;
  fixtureGroup.add(topCollar);

  const bottomCollar = new THREE.Mesh(collarGeo, steelMat);
  bottomCollar.rotation.x = Math.PI / 2;
  bottomCollar.position.y = -2.14;
  fixtureGroup.add(bottomCollar);

  // 4. Three Prismatic Optical Refraction Rings (explode on scroll in Scene 2)
  const ringGeo = trackGeo(createPrismaticRingGeometry());
  const ringMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.96,
      ior: 1.58,
      thickness: 0.65,
      dispersion: 1.6,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      attenuationColor: activeColor.clone(),
      attenuationDistance: 1.1,
      envMapIntensity: 1.9,
    })
  );
  const ringBezelGeo = trackGeo(new THREE.TorusGeometry(0.588, 0.008, 10, 72));
  const ringBaseYs = [1.32, 0.0, -1.32];
  const refractionRings = ringBaseYs.map((baseY, idx) => {
    const group = new THREE.Group();
    group.position.y = baseY;
    const glassRing = new THREE.Mesh(ringGeo, ringMat);
    glassRing.frustumCulled = false;
    const bezel = new THREE.Mesh(ringBezelGeo, steelMat);
    bezel.rotation.x = Math.PI / 2;
    bezel.frustumCulled = false;
    group.add(glassRing, bezel);
    group.userData = { baseY, index: idx };
    fixtureGroup.add(group);
    return group;
  });

  // 5. Coaxial Suspension Cable
  const cableGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 7.2, 16, 1));
  const cableMesh = new THREE.Mesh(cableGeo, steelMat);
  cableMesh.position.y = 2.57 + 3.6;
  cableMesh.frustumCulled = false;
  fixtureGroup.add(cableMesh);

  let focusRing = null;
  let focusRingMat = null;
  if (embedMode === 'lab') {
    const focusGeo = trackGeo(new THREE.TorusGeometry(0.74, 0.0085, 10, 72));
    focusRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: activeColor.clone(),
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    focusRing = new THREE.Mesh(focusGeo, focusRingMat);
    focusRing.rotation.x = Math.PI / 2;
    focusRing.position.y = NODE_FOCUS_Y.lens;
    fixtureGroup.add(focusRing);
  }

  // Studio Lights
  const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.0);
  keyLight.position.set(4.6, 6.2, 5.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xbfd4f2, 1.35);
  rimLight.position.set(-5.2, 2.2, -3.2);
  scene.add(rimLight);

  const corePointLight = new THREE.PointLight(KELVIN_HEX[3500], 4.2, 14, 1.5);
  corePointLight.position.set(0, 0, 0.45);
  fixtureGroup.add(corePointLight);

  // Canonical HDR EffectComposer chain (POST_PROCESSING.md)
  const hdrTarget = new THREE.WebGLRenderTarget(
    window.innerWidth,
    window.innerHeight,
    { type: THREE.HalfFloatType }
  );
  const composer = new EffectComposer(renderer, hdrTarget);
  composer.setPixelRatio(getCappedDpr());
  composer.setSize(window.innerWidth, window.innerHeight);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    isMobile() ? 0.28 : 0.42,
    0.42,
    0.84
  );
  composer.addPass(bloomPass);

  const vignettePass = new ShaderPass(VignetteShader);
  composer.addPass(vignettePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  const grainPass = new ShaderPass(FilmGrainShader);
  grainPass.enabled = !isMobile() && !reducedMotion;
  composer.addPass(grainPass);

  // State machine with framerate-independent damping
  const state = {
    kelvin: 3500,
    intensityTarget: 0.75,
    intensityCurrent: 0.75,
    ignitionTarget: 1.0,
    ignitionCurrent: 1.0,
    activeNode: 'lens',
    nodeFocusYTarget: 0,
    nodeFocusYCurrent: 0,

    // Scroll weights updated by ScrollTrigger in app.js
    anatomyWeight: 0,
    photometryWeight: 0,
    scenariosWeight: 0,
    specWeight: 0,

    // Smoothed camera & fixture transforms
    fixtureX: 1.55,
    fixtureY: 0,
    camX: 0,
    camY: 0.05,
    camZ: 9.15,
    lookAtX: 0.15,
    lookAtY: 0,
    explodeCurrent: 0,
    labLiftCurrent: 0,

    // Pointer parallax (desktop fine pointer only)
    pointerXTarget: 0,
    pointerYTarget: 0,
    pointerX: 0,
    pointerY: 0,

    // Embed lab controls
    labExplodeTarget: 0,
    dragYawTarget: 0,
    dragYaw: 0,
    dragPitchTarget: 0,
    dragPitch: 0,
    isDragging: false,

    spinAngle: 0,
  };

  let rafId = null;
  let isDisposed = false;
  let isPaused = false;
  let externalPaused = false;
  const clock = new THREE.Clock();

  function computeTargetPose() {
    const mobile = isMobile();

    if (embedMode === 'hero') {
      if (mobile) {
        return {
          fixtureX: 0.0,
          fixtureY: 1.05,
          camZ: 9.7,
          camY: 0.0,
          lookAtX: 0.0,
          lookAtY: 0.0,
          explode: 0.0,
          labLift: 0.08,
          lightCenterX: 0.5,
          lightCenterY: 0.62,
        };
      }
      return {
        fixtureX: 1.68,
        fixtureY: -0.08,
        camZ: 9.35,
        camY: 0.04,
        lookAtX: 0.14,
        lookAtY: 0.0,
        explode: 0.0,
        labLift: 0.12,
        lightCenterX: 0.72,
        lightCenterY: 0.5,
      };
    }

    if (embedMode === 'lab') {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const exT = state.labExplodeTarget;
      const baseZ = aspect < 0.95 ? 10.6 : 9.15;
      return {
        fixtureX: 0.0,
        fixtureY: 0.0,
        camZ: baseZ + exT * 1.65,
        camY: state.nodeFocusYCurrent * 0.22,
        lookAtX: 0.0,
        lookAtY: state.nodeFocusYCurrent * 0.16,
        explode: exT,
        labLift: 0.55,
        lightCenterX: 0.5,
        lightCenterY: 0.5,
      };
    }
    const wA = state.anatomyWeight;
    const wP = state.photometryWeight;
    const wS = state.scenariosWeight;
    const wF = state.specWeight;
    const wHero = Math.max(0, 1 - Math.min(1, wA + wP + wS + wF));

    if (mobile) {
      return {
        fixtureX: 0.0,
        fixtureY: 1.25 * wHero + 0.15 * (1 - wHero),
        camZ: 9.6 * wHero + 8.6 * (1 - wHero),
        camY: 0.0,
        lookAtX: 0.0,
        lookAtY: 0.0,
        explode: wA * 0.9,
        labLift: wP * 0.75,
        lightCenterX: 0.5,
        lightCenterY: 0.64 * wHero + 0.5 * (1 - wHero),
      };
    }

    const total = Math.max(0.0001, wHero + wA + wP + wS + wF);
    const nh = wHero / total;
    const na = wA / total;
    const np = wP / total;
    const ns = wS / total;
    const nf = wF / total;

    const fixtureX = nh * 1.55 + na * 2.55 + np * 1.55 + ns * 2.45 + nf * 1.85;
    const fixtureY = nh * -0.22 + na * (-state.nodeFocusYCurrent * 0.35) + np * -0.14 + ns * 0.0 + nf * 0.0;
    const camZ = nh * 10.35 + na * 7.6 + np * 8.45 + ns * 9.3 + nf * 8.6;
    const camY = nh * 0.05 + na * (state.nodeFocusYCurrent * 0.32) + np * 0.0 + ns * 0.15 + nf * 0.05;
    const lookAtX = nh * 0.18 + na * 0.48 + np * 0.16 + ns * 0.35 + nf * 0.25;
    const lookAtY = na * (state.nodeFocusYCurrent * 0.28);
    const explode = na * 1.0 + np * 0.18;
    const labLift = np;
    const lightCenterX = nh * 0.7 + na * 0.84 + np * 0.72 + ns * 0.82 + nf * 0.75;

    return {
      fixtureX,
      fixtureY,
      camZ,
      camY,
      lookAtX,
      lookAtY,
      explode,
      labLift,
      lightCenterX,
      lightCenterY: 0.5,
    };
  }

  function stepFrame(delta) {
    // Framerate-independent damping
    state.intensityCurrent = damp(state.intensityCurrent, state.intensityTarget, 0.075, delta);
    state.ignitionCurrent = damp(state.ignitionCurrent, state.ignitionTarget, 0.065, delta);
    state.nodeFocusYCurrent = damp(state.nodeFocusYCurrent, state.nodeFocusYTarget, 0.07, delta);
    state.pointerX = damp(state.pointerX, state.pointerXTarget, 0.065, delta);
    state.pointerY = damp(state.pointerY, state.pointerYTarget, 0.065, delta);
    state.dragYaw = damp(state.dragYaw, state.dragYawTarget, 0.12, delta);
    state.dragPitch = damp(state.dragPitch, state.dragPitchTarget, 0.12, delta);

    const colorFactor = 1 - Math.pow(1 - 0.075, Math.min(delta, 0.05) * 60);
    activeColor.lerp(targetColor, colorFactor);

    const pose = computeTargetPose();
    state.fixtureX = damp(state.fixtureX, pose.fixtureX, 0.06, delta);
    state.fixtureY = damp(state.fixtureY, pose.fixtureY, 0.06, delta);
    state.camZ = damp(state.camZ, pose.camZ, 0.06, delta);
    state.camY = damp(state.camY, pose.camY, 0.06, delta);
    state.lookAtX = damp(state.lookAtX, pose.lookAtX, 0.06, delta);
    state.lookAtY = damp(state.lookAtY, pose.lookAtY, 0.06, delta);
    state.explodeCurrent = damp(state.explodeCurrent, pose.explode, 0.08, delta);
    state.labLiftCurrent = damp(state.labLiftCurrent, pose.labLift, 0.06, delta);

    if (!reducedMotion) {
      if (embedMode === 'hero') {
        state.spinAngle += delta * 0.42;
      } else if (embedMode === 'lab') {
        if (!state.isDragging) state.spinAngle += delta * 0.34;
      } else {
        state.spinAngle += delta * 0.2;
      }
    }

    // Apply transforms
    fixtureGroup.position.set(state.fixtureX, state.fixtureY, 0);
    fixtureGroup.rotation.y = state.spinAngle + state.dragYaw + state.pointerX * 0.22;
    fixtureGroup.rotation.x = state.dragPitch + state.pointerY * 0.07;
    fixtureGroup.rotation.z = -state.pointerX * 0.045;

    // Explode the 3 prismatic refraction rings (and flanges in embed=lab)
    const ex = state.explodeCurrent;
    for (let i = 0; i < refractionRings.length; i++) {
      const ring = refractionRings[i];
      const dir = i === 0 ? 1 : i === 2 ? -1 : 0;
      ring.position.y = ring.userData.baseY + dir * ex * (embedMode === 'lab' ? 0.56 : 0.42);
      const ringScale = 1.0 + ex * (i === 1 ? 0.16 : 0.11);
      ring.scale.set(ringScale, 1.0, ringScale);
      ring.rotation.y = ex * (i === 1 ? -0.4 : 0.35 * dir);
    }

    if (embedMode === 'lab') {
      const flangeLift = ex * 0.52;
      topFlange.position.y = 2.13 + flangeLift;
      topCollar.position.y = 2.14 + flangeLift;
      bottomFlange.position.y = -2.13 - flangeLift;
      bottomCollar.position.y = -2.14 - flangeLift;
      cableMesh.position.y = 2.57 + 3.6 + flangeLift;

      if (focusRing && focusRingMat) {
        const nodeShift = state.activeNode === 'lens' ? 0 : flangeLift * 0.85;
        focusRing.position.y = damp(focusRing.position.y, state.nodeFocusYCurrent + nodeShift, 0.1, delta);
        focusRingMat.color.copy(activeColor);
        const pulse = 0.56 + 0.24 * Math.sin(clock.elapsedTime * 3.0);
        focusRingMat.opacity = pulse;
      }
    }

    // Apply real-time Kelvin & intensity optics
    const power = (0.24 + 0.76 * state.intensityCurrent) * state.ignitionCurrent;
    coreMat.emissive.copy(activeColor);
    coreMat.emissiveIntensity = 0.45 + 3.45 * power;

    glassMat.attenuationColor.copy(activeColor);
    ringMat.attenuationColor.copy(activeColor);

    sleeveUniforms.uColor.value.copy(activeColor);
    sleeveUniforms.uPower.value = power;

    corePointLight.color.copy(activeColor);
    corePointLight.intensity = 1.1 + 4.4 * power;

    wallUniforms.uKelvinColor.value.copy(activeColor);
    wallUniforms.uIntensity.value = state.intensityCurrent;
    wallUniforms.uIgnition.value = state.ignitionCurrent;
    wallUniforms.uLightCenter.value.x = damp(wallUniforms.uLightCenter.value.x, pose.lightCenterX, 0.06, delta);
    wallUniforms.uLightCenter.value.y = damp(wallUniforms.uLightCenter.value.y, pose.lightCenterY, 0.06, delta);
    wallUniforms.uRotation.value = state.spinAngle;
    wallUniforms.uLabLift.value = state.labLiftCurrent;

    bloomPass.strength = (isMobile() ? 0.24 : 0.36) + 0.16 * power;

    camera.position.set(
      state.pointerX * 0.22,
      state.camY - state.pointerY * 0.14,
      state.camZ
    );
    camera.lookAt(state.lookAtX, state.lookAtY, 0);

    if (grainPass.enabled) {
      grainPass.uniforms.uTime.value = clock.elapsedTime;
    }

    composer.render();
    if (!readyNotified && onReady) {
      readyNotified = true;
      onReady();
    }
  }

  function tick() {
    if (isDisposed || isPaused || externalPaused) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    stepFrame(delta);
    rafId = requestAnimationFrame(tick);
  }

  function onPointerMove(e) {
    if (reducedMotion || isCoarsePointer) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    state.pointerXTarget = Math.max(-1, Math.min(1, nx));
    state.pointerYTarget = Math.max(-1, Math.min(1, ny));
  }

  function onResize() {
    if (isDisposed) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = getCappedDpr();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(dpr);
    composer.setSize(w, h);
    bloomPass.resolution.set(w, h);
    grainPass.enabled = !isMobile() && !reducedMotion;
    if (reducedMotion) {
      stepFrame(0.016);
    }
  }

  function onVisibilityChange() {
    if (document.hidden) {
      isPaused = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (!isDisposed) {
      isPaused = false;
      clock.getDelta();
      if (!reducedMotion && !externalPaused && rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    }
  }

  function onContextLost(e) {
    e.preventDefault();
    isPaused = true;
    document.body.classList.add('no-webgl');
  }

  if (!embedMode && !isCoarsePointer && !reducedMotion) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
  }
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);
  canvas.addEventListener('webglcontextlost', onContextLost);

  // Snap initial pose cleanly for embed modes before first render
  if (embedMode) {
    const p0 = computeTargetPose();
    state.fixtureX = p0.fixtureX;
    state.fixtureY = p0.fixtureY;
    state.camZ = p0.camZ;
    state.camY = p0.camY;
    state.lookAtX = p0.lookAtX;
    state.lookAtY = p0.lookAtY;
    state.labLiftCurrent = p0.labLift;
    wallUniforms.uLightCenter.value.set(p0.lightCenterX, p0.lightCenterY);
  }

  // Initial render
  if (reducedMotion) {
    stepFrame(0.016);
  } else {
    rafId = requestAnimationFrame(tick);
  }

  function countTriangles() {
    let tris = 0;
    scene.traverse((obj) => {
      if (obj.isMesh && obj.geometry) {
        const g = obj.geometry;
        if (g.index) {
          tris += g.index.count / 3;
        } else if (g.attributes.position) {
          tris += g.attributes.position.count / 3;
        }
      }
    });
    return Math.round(tris);
  }

  function destroy() {
    if (isDisposed) return;
    isDisposed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);

    for (const g of trackedGeometries) g.dispose();
    for (const m of trackedMaterials) {
      for (const key in m) {
        if (m[key]?.isTexture) m[key].dispose();
      }
      m.dispose();
    }
    envRT.dispose();
    composer.renderTarget1?.dispose();
    composer.renderTarget2?.dispose();
    hdrTarget.dispose();
    bloomPass.dispose?.();
    vignettePass.dispose?.();
    grainPass.dispose?.();
    renderer.dispose();
  }

  window.addEventListener('beforeunload', destroy);

  // Deterministic 60fps frame-stepping hook for cinema-grade video capture (bang-motion pattern)
  let captureTime = 0;
  window.__KVARTS_CAPTURE__ = {
    pauseRaf() {
      isPaused = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    setPointer(nx, ny) {
      state.pointerXTarget = Math.max(-1, Math.min(1, nx));
      state.pointerYTarget = Math.max(-1, Math.min(1, ny));
    },
    renderStep(dt = 1 / 60) {
      captureTime += dt;
      if (grainPass.enabled) {
        grainPass.uniforms.uTime.value = captureTime;
      }
      stepFrame(dt);
    },
  };

  return {
    webglActive: true,
    ignite() {
      state.ignitionTarget = 1.0;
      if (reducedMotion) {
        state.ignitionCurrent = 1.0;
        stepFrame(0.016);
      }
    },
    setKelvin(kelvin) {
      const k = Number(kelvin);
      if (!KELVIN_HEX[k]) return;
      state.kelvin = k;
      targetColor.setHex(KELVIN_HEX[k]);
      if (reducedMotion) {
        activeColor.copy(targetColor);
        stepFrame(0.016);
      }
    },
    setIntensity(percent) {
      const clamped = Math.max(10, Math.min(100, Number(percent) || 75));
      state.intensityTarget = clamped / 100;
      if (reducedMotion) {
        state.intensityCurrent = state.intensityTarget;
        stepFrame(0.016);
      }
    },
    setAnatomyNode(nodeKey) {
      if (!(nodeKey in NODE_FOCUS_Y)) return;
      state.activeNode = nodeKey;
      state.nodeFocusYTarget = NODE_FOCUS_Y[nodeKey];
      if (reducedMotion) {
        state.nodeFocusYCurrent = state.nodeFocusYTarget;
        stepFrame(0.016);
      }
    },
    setScrollWeights(weights) {
      state.anatomyWeight = weights.anatomy ?? state.anatomyWeight;
      state.photometryWeight = weights.photometry ?? state.photometryWeight;
      state.scenariosWeight = weights.scenarios ?? state.scenariosWeight;
      state.specWeight = weights.specification ?? state.specWeight;
    },
    setPaused(paused) {
      const next = Boolean(paused);
      if (next === externalPaused) return;
      externalPaused = next;
      if (externalPaused) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!isDisposed && !isPaused && !document.hidden) {
        clock.getDelta();
        if (!reducedMotion && rafId === null) {
          rafId = requestAnimationFrame(tick);
        }
      }
    },
    setPointer(nx, ny) {
      state.pointerXTarget = Math.max(-1, Math.min(1, Number(nx) || 0));
      state.pointerYTarget = Math.max(-1, Math.min(1, Number(ny) || 0));
    },
    setExplode(val) {
      state.labExplodeTarget = Math.max(0, Math.min(1, Number(val) || 0));
      if (reducedMotion || externalPaused) {
        state.explodeCurrent = state.labExplodeTarget;
        stepFrame(0.016);
      }
    },
    addDragDelta(dx, dy) {
      state.dragYawTarget += dx;
      state.dragPitchTarget = Math.max(-0.55, Math.min(0.55, state.dragPitchTarget + dy));
      if (reducedMotion || externalPaused) {
        stepFrame(0.016);
      }
    },
    setDragging(active) {
      state.isDragging = Boolean(active);
    },
    getDiagnostics() {
      return {
        webglActive: true,
        triangles: countTriangles(),
        dpr: renderer.getPixelRatio(),
        kelvin: state.kelvin,
        intensity: Math.round(state.intensityTarget * 100),
        activeNode: state.activeNode,
        explode: Number(state.explodeCurrent.toFixed(2)),
      };
    },
    destroy,
  };
}

function createNoopController() {
  return {
    webglActive: false,
    ignite() {},
    setKelvin() {},
    setIntensity() {},
    setAnatomyNode() {},
    setScrollWeights() {},
    setPaused() {},
    setPointer() {},
    setExplode() {},
    addDragDelta() {},
    setDragging() {},
    getDiagnostics() {
      return { webglActive: false, triangles: 0, dpr: 1 };
    },
    destroy() {},
  };
}
