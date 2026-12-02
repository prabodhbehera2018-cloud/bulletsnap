import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  createBlockTextures,
  createBlockMaterials,
  createParticleTexture,
} from "./textures.js";
import { createSteve } from "./steve.js";

/* ------------------------------------------------------------------ */
/*  Sky                                                                */
/* ------------------------------------------------------------------ */

const SKY_TOP = "#0b1c3f";
const SKY_MID = "#3f709e";
const SKY_HORIZON = "#ffc49b";

function createSky(sunDir) {
  const uniforms = {
    topColor: { value: new THREE.Color(SKY_TOP) },
    midColor: { value: new THREE.Color(SKY_MID) },
    horizonColor: { value: new THREE.Color(SKY_HORIZON) },
    sunColor: { value: new THREE.Color("#ffd9a8") },
    sunDir: { value: sunDir.clone() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPosition;

      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = dir.y;

        vec3 col = mix(horizonColor, midColor, smoothstep(-0.02, 0.2, h));
        col = mix(col, topColor, smoothstep(0.16, 0.72, h));

        float sunAmount = max(dot(dir, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmount, 42.0) * 1.15;
        col += sunColor * pow(sunAmount, 7.0) * 0.22;
        col += sunColor * pow(sunAmount, 2.0) * 0.05;

        // subtle dithering to avoid banding
        float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        col += (dither - 0.5) * 0.006;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), material);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}

function createSunSprite(sunDir) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255, 248, 228, 1)");
  grad.addColorStop(0.12, "rgba(255, 233, 190, 0.95)");
  grad.addColorStop(0.3, "rgba(255, 196, 138, 0.42)");
  grad.addColorStop(0.65, "rgba(255, 164, 112, 0.1)");
  grad.addColorStop(1, "rgba(255, 150, 100, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.95,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.position.copy(sunDir).multiplyScalar(55);
  sprite.scale.setScalar(26);
  return sprite;
}

/* ------------------------------------------------------------------ */
/*  Block field builder                                                */
/* ------------------------------------------------------------------ */

const FACES = {
  px: { index: 0, ox: 0.5, oy: 0, oz: 0, rx: 0, ry: Math.PI / 2 },
  nx: { index: 1, ox: -0.5, oy: 0, oz: 0, rx: 0, ry: -Math.PI / 2 },
  py: { index: 2, ox: 0, oy: 0.5, oz: 0, rx: -Math.PI / 2, ry: 0 },
  ny: { index: 3, ox: 0, oy: -0.5, oz: 0, rx: Math.PI / 2, ry: 0 },
  pz: { index: 4, ox: 0, oy: 0, oz: 0.5, rx: 0, ry: 0 },
  nz: { index: 5, ox: 0, oy: 0, oz: -0.5, rx: 0, ry: Math.PI },
};

const FACE_KEYS = Object.keys(FACES);
const basePlane = new THREE.PlaneGeometry(1, 1);

class BlockBuilder {
  constructor() {
    this.blocks = [];
  }

  add(x, y, z, type) {
    this.blocks.push({ x, y, z, type });
  }

  build(materials) {
    const buckets = new Map();

    for (const block of this.blocks) {
      for (const face of FACE_KEYS) {
        const def = FACES[face];
        const key = `${block.type}:${face}`;
        let list = buckets.get(key);
        if (!list) {
          list = [];
          buckets.set(key, list);
        }
        const geom = basePlane.clone();
        if (def.rx) geom.rotateX(def.rx);
        if (def.ry) geom.rotateY(def.ry);
        geom.translate(block.x + def.ox, block.y + def.oy, block.z + def.oz);
        list.push(geom);
      }
    }

    const group = new THREE.Group();
    group.name = "block-field";

    for (const [key, geoms] of buckets) {
      const [type, face] = key.split(":");
      const merged = mergeGeometries(geoms, false);
      geoms.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, materials[type][FACES[face].index]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }

    return group;
  }
}

/* ------------------------------------------------------------------ */
/*  Floating island                                                    */
/* ------------------------------------------------------------------ */

function buildIsland(materials) {
  const builder = new BlockBuilder();

  const layers = [
    { y: -0.5, radius: 7.15, type: "grass", wobble: 0.55 },
    { y: -1.5, radius: 6.35, type: "dirt", wobble: 0.5 },
    { y: -2.5, radius: 5.2, type: "stone", wobble: 0.55 },
    { y: -3.5, radius: 3.9, type: "stone", wobble: 0.5 },
    { y: -4.5, radius: 2.4, type: "stone", wobble: 0.4 },
  ];

  for (const layer of layers) {
    for (let x = -9; x <= 9; x++) {
      for (let z = -9; z <= 9; z++) {
        const wobble =
          Math.sin(x * 0.8 + layer.y) * Math.cos(z * 0.7 - layer.y) * layer.wobble;
        if (Math.hypot(x, z) <= layer.radius + wobble) {
          builder.add(x, layer.y, z, layer.type);
        }
      }
    }
  }

  // --- trees -------------------------------------------------------
  const trees = [
    { x: -5, z: -3.5 },
    { x: 3, z: -4 },
  ];

  for (const tree of trees) {
    for (let i = 0; i < 3; i++) builder.add(tree.x, 0.5 + i, tree.z, "wood");

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
        builder.add(tree.x + dx, 2.5, tree.z + dz, "leaves");
        builder.add(tree.x + dx, 3.5, tree.z + dz, "leaves");
      }
    }
    builder.add(tree.x, 4.5, tree.z, "leaves");
    builder.add(tree.x + 1, 4.5, tree.z, "leaves");
    builder.add(tree.x - 1, 4.5, tree.z, "leaves");
    builder.add(tree.x, 4.5, tree.z + 1, "leaves");
    builder.add(tree.x, 4.5, tree.z - 1, "leaves");
  }

  // --- rocks & surface accents ------------------------------------
  const rocks = [
    [5, 0.5, -1],
    [-2, 0.5, 4],
    [4, 0.5, -4],
    [-5, 0.5, 2],
  ];
  for (const [x, y, z] of rocks) builder.add(x, y, z, "stone");
  builder.add(5, 1.5, -1, "stone");
  builder.add(-2, 1.5, 4, "grass");

  return builder.build(materials);
}

function buildDistantIslands(materials) {
  const group = new THREE.Group();
  const configs = [
    { pos: [-14, 1.4, -17], scale: 0.85, tree: true },
    { pos: [16, 0.4, -16], scale: 0.65, tree: false },
    { pos: [-19, -1.6, 10], scale: 0.75, tree: false },
  ];

  for (const cfg of configs) {
    const b = new BlockBuilder();
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        const d = Math.hypot(x, z);
        if (d <= 2.5) b.add(x, 0, z, "grass");
        if (d <= 1.9) b.add(x, -1, z, "dirt");
        if (d <= 1.2) b.add(x, -2, z, "stone");
      }
    }
    if (cfg.tree) {
      b.add(0, 1, 0, "wood");
      b.add(0, 2, 0, "wood");
      for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (Math.abs(dx) === 1 && Math.abs(dz) === 1) continue;
          b.add(dx, 3, dz, "leaves");
        }
      }
      b.add(0, 4, 0, "leaves");
    }
    const island = b.build(materials);
    island.position.set(...cfg.pos);
    island.scale.setScalar(cfg.scale);
    group.add(island);
  }

  return group;
}

/* ------------------------------------------------------------------ */
/*  Props                                                              */
/* ------------------------------------------------------------------ */

function buildFlowers(materials) {
  const group = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: "#4f9c32", roughness: 0.9 });
  const colors = ["#e2483f", "#f2c94c", "#e8e8f0", "#d15fd1"];

  const spots = [
    [1.6, 2.6],
    [-2.4, 1.4],
    [3.2, 1.6],
    [-1.3, 4.1],
    [4.6, 3.1],
    [-4.5, 4.4],
  ];

  spots.forEach(([x, z], i) => {
    const flower = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.035), stemMat);
    stem.position.y = 0.1;
    flower.add(stem);

    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.13, 0.13),
      new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.75 })
    );
    head.position.y = 0.23;
    head.castShadow = true;
    flower.add(head);

    flower.position.set(x, 0, z);
    flower.rotation.y = i * 1.3;
    group.add(flower);
  });

  return group;
}

function buildFloatingBlocks(materials) {
  const group = new THREE.Group();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const list = [];
  const types = ["grass", "stone", "dirt", "leaves", "grass", "stone", "grass", "dirt"];

  for (let i = 0; i < 11; i++) {
    const angle = (i / 11) * Math.PI * 2 + 0.4;
    const radius = 11 + (i % 3) * 1.6;
    const size = 0.45 + ((i * 37) % 40) / 100;
    const mesh = new THREE.Mesh(boxGeo, materials[types[i % types.length]]);
    mesh.scale.setScalar(size);
    mesh.position.set(
      Math.cos(angle) * radius,
      1.4 + ((i * 53) % 45) / 10,
      Math.sin(angle) * radius
    );
    mesh.rotation.set(i * 0.4, i * 0.8, i * 0.2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    list.push({
      mesh,
      baseY: mesh.position.y,
      phase: i * 1.7,
      spin: 0.1 + (i % 5) * 0.06,
      baseRot: mesh.rotation.clone(),
    });
  }

  group.userData.blocks = list;
  return group;
}

function buildClouds() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.92,
  });
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const clouds = [];

  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const puff = new THREE.Mesh(geo, mat);
      puff.scale.set(
        1.8 + Math.random() * 2.2,
        0.8 + Math.random() * 0.5,
        1.4 + Math.random() * 1.8
      );
      puff.position.set(
        (p - (puffs - 1) / 2) * 1.9 + (Math.random() - 0.5),
        (Math.random() - 0.5) * 0.35,
        (Math.random() - 0.5) * 1.4
      );
      cloud.add(puff);
    }
    cloud.position.set(
      -18 + i * 7 + Math.random() * 3,
      6.6 + Math.random() * 2.8,
      -16 + (i % 4) * 4 + Math.random() * 3
    );
    group.add(cloud);
    clouds.push({ cloud, speed: 0.25 + Math.random() * 0.25 });
  }

  group.userData.clouds = clouds;
  return group;
}

/* ------------------------------------------------------------------ */
/*  Ambient dust                                                       */
/* ------------------------------------------------------------------ */

function buildDust() {
  const count = 160;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1 + Math.random() * 8.5;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 0.15 + Math.random() * 6.5;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    seeds[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.07,
    map: createParticleTexture(),
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: "#ffe4bf",
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.userData = { seeds, count };
  return points;
}

/* ------------------------------------------------------------------ */
/*  Spark burst (mining / attack)                                      */
/* ------------------------------------------------------------------ */

class Sparks {
  constructor() {
    const count = 60;
    const geo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
    const mat = new THREE.MeshBasicMaterial({ color: "#ffd27a" });
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.count = count;
    this.particles = [];
    this.dummy = new THREE.Object3D();
    this.cursor = 0;

    for (let i = 0; i < count; i++) {
      this.particles.push({ life: 0, maxLife: 1, vel: new THREE.Vector3(), pos: new THREE.Vector3(), spin: 0 });
      this.dummy.position.set(0, -100, 0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  burst(position, amount = 12) {
    for (let i = 0; i < amount; i++) {
      const idx = this.cursor % this.count;
      this.cursor++;
      const p = this.particles[idx];
      p.pos.copy(position).add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.18,
          (Math.random() - 0.5) * 0.18,
          (Math.random() - 0.5) * 0.18
        )
      );
      p.vel.set(
        (Math.random() - 0.5) * 1.6,
        0.6 + Math.random() * 1.7,
        (Math.random() - 0.5) * 1.6
      );
      p.life = 0.45 + Math.random() * 0.4;
      p.maxLife = p.life;
      p.spin = (Math.random() - 0.5) * 10;
    }
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < this.count; i++) {
      const p = this.particles[i];
      if (p.life <= 0) continue;

      p.life -= dt;
      dirty = true;

      if (p.life <= 0) {
        this.dummy.position.set(0, -100, 0);
        this.dummy.scale.setScalar(0.0001);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      p.vel.y -= 7.5 * dt;
      p.pos.addScaledVector(p.vel, dt);
      const t = Math.max(0, p.life / p.maxLife);
      this.dummy.position.copy(p.pos);
      this.dummy.rotation.set(p.spin * p.life, p.spin * p.life * 0.7, 0);
      this.dummy.scale.setScalar(0.35 + t * 0.9);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/* ------------------------------------------------------------------ */
/*  World                                                              */
/* ------------------------------------------------------------------ */

export function createWorld(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#7b9ab5", 0.0055);

  const camera = new THREE.PerspectiveCamera(
    34,
    container.clientWidth / container.clientHeight,
    0.1,
    200
  );
  const defaultCamPos = new THREE.Vector3(3.6, 2.4, 5.7);
  camera.position.copy(defaultCamPos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.1, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 3;
  controls.maxDistance = 12;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = 1.52;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;
  controls.update();

  // --- lighting ----------------------------------------------------
  const sunDir = new THREE.Vector3(0.42, 0.66, 0.62).normalize();

  const hemi = new THREE.HemisphereLight("#a9cbff", "#5a4530", 0.62);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight("#ffd6a0", 2.5);
  sun.position.copy(sunDir).multiplyScalar(18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 48;
  sun.shadow.camera.left = -9;
  sun.shadow.camera.right = 9;
  sun.shadow.camera.top = 9;
  sun.shadow.camera.bottom = -9;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const fill = new THREE.DirectionalLight("#9ec6ff", 1.05);
  fill.position.set(6, 6, 9);
  scene.add(fill);

  const rim = new THREE.DirectionalLight("#ff9d63", 1.5);
  rim.position.set(-8, 4, -9);
  scene.add(rim);

  // --- sky ---------------------------------------------------------
  scene.add(createSky(sunDir));
  scene.add(createSunSprite(sunDir));

  // --- island & props ---------------------------------------------
  const textures = createBlockTextures();
  const blockMaterials = createBlockMaterials(textures);
  const island = buildIsland(blockMaterials);
  scene.add(island);
  scene.add(buildDistantIslands(blockMaterials));
  scene.add(buildFlowers(blockMaterials));

  const floating = buildFloatingBlocks(blockMaterials);
  scene.add(floating);

  const clouds = buildClouds();
  scene.add(clouds);

  const dust = buildDust();
  scene.add(dust);

  // --- steve -------------------------------------------------------
  const rig = createSteve();
  rig.root.position.set(0, 0.02, 0);
  scene.add(rig.root);

  // --- sparks ------------------------------------------------------
  const sparks = new Sparks();
  scene.add(sparks.mesh);

  // --- state -------------------------------------------------------
  let lastTime = performance.now();
  let elapsed = 0;
  const cameraDefault = defaultCamPos.clone();
  const intro = {
    active: true,
    t: 0,
    duration: 2.6,
    from: new THREE.Vector3(7.8, 4.9, 10.6),
    to: cameraDefault.clone(),
  };
  camera.position.copy(intro.from);

  let resetTween = null;
  let miningTimer = 0;
  let autoRotateEnabled = true;
  let userInteracting = false;

  renderer.domElement.addEventListener("pointerdown", () => {
    userInteracting = true;
  });
  window.addEventListener("pointerup", () => {
    userInteracting = false;
  });
  window.addEventListener("pointercancel", () => {
    userInteracting = false;
  });

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 1 ? 34 + (1 - aspect) * 24 : 34;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
  }

  function resetCamera() {
    resetTween = {
      t: 0,
      duration: 1.1,
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos: defaultCamPos.clone(),
      toTarget: new THREE.Vector3(0, 1.1, 0),
    };
  }

  function skipIntro() {
    intro.active = false;
  }

  function setAutoRotate(enabled) {
    autoRotateEnabled = enabled;
  }

  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function update({ mining = false, attacking = false } = {}) {
    const now = performance.now();
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;
    const time = elapsed;

    // intro dolly
    if (intro.active) {
      intro.t += dt;
      const k = Math.min(1, intro.t / intro.duration);
      camera.position.lerpVectors(intro.from, intro.to, easeOutCubic(k));
      if (k >= 1) intro.active = false;
    }

    // reset tween
    if (resetTween) {
      resetTween.t += dt;
      const k = Math.min(1, resetTween.t / resetTween.duration);
      const e = easeInOutCubic(k);
      camera.position.lerpVectors(resetTween.fromPos, resetTween.toPos, e);
      controls.target.lerpVectors(resetTween.fromTarget, resetTween.toTarget, e);
      if (k >= 1) resetTween = null;
    }

    // floating blocks
    for (const item of floating.userData.blocks) {
      const { mesh, baseY, phase, spin, baseRot } = item;
      mesh.position.y = baseY + Math.sin(time * 0.8 + phase) * 0.22;
      mesh.rotation.x = baseRot.x + Math.sin(time * 0.35 + phase) * 0.12;
      mesh.rotation.y = baseRot.y + time * spin;
    }

    // clouds
    for (const { cloud, speed } of clouds.userData.clouds) {
      cloud.position.x += speed * dt;
      if (cloud.position.x > 22) cloud.position.x = -22;
    }

    // dust
    const positions = dust.geometry.attributes.position;
    const seeds = dust.userData.seeds;
    for (let i = 0; i < dust.userData.count; i++) {
      let y = positions.getY(i) + dt * (0.09 + (i % 5) * 0.015);
      if (y > 7) y = 0.15;
      positions.setY(i, y);
      positions.setX(i, positions.getX(i) + Math.sin(time * 0.4 + seeds[i]) * dt * 0.08);
    }
    positions.needsUpdate = true;

    // sparks
    sparks.update(dt);

    if (mining || attacking) {
      miningTimer -= dt;
      if (miningTimer <= 0) {
        miningTimer = mining ? 0.84 : 0.95;
        const pos = new THREE.Vector3();
        rig.pickaxe.updateWorldMatrix(true, false);
        rig.pickaxe.localToWorld(pos.set(0, -0.58, 0));
        sparks.burst(pos, mining ? 14 : 8);
      }
    } else {
      miningTimer = 0.1;
    }

    controls.autoRotate =
      autoRotateEnabled && !intro.active && !resetTween && !userInteracting;
    controls.update();
    renderer.render(scene, camera);

    return dt;
  }

  function burstAtHand() {
    const pos = new THREE.Vector3();
    rig.pickaxe.updateWorldMatrix(true, false);
    rig.pickaxe.localToWorld(pos.set(0, -0.58, 0));
    sparks.burst(pos, 14);
  }

  return {
    renderer,
    scene,
    camera,
    controls,
    rig,
    resize,
    update,
    resetCamera,
    skipIntro,
    setAutoRotate,
    burstAtHand,
    defaultCamPos,
  };
}
