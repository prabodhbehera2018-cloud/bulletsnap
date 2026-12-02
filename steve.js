import * as THREE from "three";
import { createSteveMaterials } from "./textures.js";

const lerp = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------ */
/*  Pose defaults                                                      */
/* ------------------------------------------------------------------ */

export const POSE_KEYS = [
  "y",
  "torsoX",
  "torsoY",
  "torsoZ",
  "headX",
  "headY",
  "headZ",
  "armLX",
  "armLY",
  "armLZ",
  "armRX",
  "armRY",
  "armRZ",
  "legLX",
  "legLY",
  "legLZ",
  "legRX",
  "legRY",
  "legRZ",
];

export function emptyPose() {
  const p = {};
  for (const key of POSE_KEYS) p[key] = 0;
  return p;
}

/* ------------------------------------------------------------------ */
/*  Tool meshes                                                        */
/* ------------------------------------------------------------------ */

function createPickaxe() {
  const group = new THREE.Group();

  const wood = new THREE.MeshStandardMaterial({ color: "#8a5a32", roughness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({
    color: "#c3d2da",
    roughness: 0.4,
    metalness: 0.22,
  });
  const metalDark = new THREE.MeshStandardMaterial({
    color: "#94a6b2",
    roughness: 0.45,
    metalness: 0.2,
  });

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.055), wood);
  handle.position.y = -0.28;
  group.add(handle);

  const headCenter = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.09), metal);
  headCenter.position.y = -0.58;
  group.add(headCenter);

  const tipA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.09), metal);
  tipA.position.set(0.21, -0.545, 0);
  tipA.rotation.z = 0.42;
  group.add(tipA);

  const tipB = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.09), metalDark);
  tipB.position.set(-0.21, -0.545, 0);
  tipB.rotation.z = -0.42;
  group.add(tipB);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });

  return group;
}

function createSword() {
  const group = new THREE.Group();

  const steel = new THREE.MeshStandardMaterial({
    color: "#e8f2f8",
    roughness: 0.3,
    metalness: 0.28,
  });
  const steelDark = new THREE.MeshStandardMaterial({
    color: "#aebfca",
    roughness: 0.35,
    metalness: 0.25,
  });
  const guardMat = new THREE.MeshStandardMaterial({ color: "#3a3a44", roughness: 0.6, metalness: 0.3 });
  const gripMat = new THREE.MeshStandardMaterial({ color: "#6b4223", roughness: 0.9 });

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62, 0.035), steel);
  blade.position.y = -0.42;
  group.add(blade);

  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.1, 0.035), steelDark);
  tip.position.y = -0.77;
  tip.rotation.z = Math.PI / 4;
  group.add(tip);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.075), guardMat);
  guard.position.y = -0.09;
  group.add(guard);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.06), gripMat);
  grip.position.y = 0.015;
  group.add(grip);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = false;
    }
  });

  return group;
}

/* ------------------------------------------------------------------ */
/*  Steve rig                                                          */
/* ------------------------------------------------------------------ */

export function createSteve() {
  const mats = createSteveMaterials();
  const root = new THREE.Group();
  root.name = "steve";

  const torso = new THREE.Group();
  torso.position.y = 0.75;
  root.add(torso);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.25), mats.body);
  body.position.y = 0.375;
  body.castShadow = true;
  body.receiveShadow = false;
  torso.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.y = 0.75;
  torso.add(headPivot);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mats.head);
  head.position.y = 0.25;
  head.castShadow = true;
  head.receiveShadow = false;
  headPivot.add(head);

  const armGeo = new THREE.BoxGeometry(0.25, 0.75, 0.25);
  const armL = new THREE.Group();
  armL.position.set(0.375, 0.75, 0);
  torso.add(armL);
  const armLMesh = new THREE.Mesh(armGeo, mats.armL);
  armLMesh.position.y = -0.375;
  armLMesh.castShadow = true;
  armLMesh.receiveShadow = false;
  armL.add(armLMesh);

  const armR = new THREE.Group();
  armR.position.set(-0.375, 0.75, 0);
  torso.add(armR);
  const armRMesh = new THREE.Mesh(armGeo, mats.armR);
  armRMesh.position.y = -0.375;
  armRMesh.castShadow = true;
  armRMesh.receiveShadow = false;
  armR.add(armRMesh);

  const legGeo = new THREE.BoxGeometry(0.25, 0.75, 0.25);
  const legL = new THREE.Group();
  legL.position.set(0.125, 0.75, 0);
  root.add(legL);
  const legLMesh = new THREE.Mesh(legGeo, mats.legL);
  legLMesh.position.y = -0.375;
  legLMesh.castShadow = true;
  legLMesh.receiveShadow = false;
  legL.add(legLMesh);

  const legR = new THREE.Group();
  legR.position.set(-0.125, 0.75, 0);
  root.add(legR);
  const legRMesh = new THREE.Mesh(legGeo, mats.legR);
  legRMesh.position.y = -0.375;
  legRMesh.castShadow = true;
  legRMesh.receiveShadow = false;
  legR.add(legRMesh);

  // tools
  const pickaxe = createPickaxe();
  pickaxe.position.set(0, -0.72, 0.02);
  pickaxe.visible = false;
  armR.add(pickaxe);

  const sword = createSword();
  sword.position.set(0, -0.72, 0.02);
  sword.visible = false;
  armR.add(sword);

  const rig = {
    root,
    torso,
    head: headPivot,
    armL,
    armR,
    legL,
    legR,
    pickaxe,
    sword,
  };

  return rig;
}

/* ------------------------------------------------------------------ */
/*  Pose application + smoothing                                       */
/* ------------------------------------------------------------------ */

export function createPoseState() {
  const state = emptyPose();
  state.itemPick = 0;
  state.itemSword = 0;
  return state;
}

export function applyPose(rig, pose, state, alpha, dt) {
  for (const key of POSE_KEYS) {
    state[key] = lerp(state[key], pose[key] ?? 0, alpha);
  }
  state.itemPick = lerp(state.itemPick, pose.itemPick ? 1 : 0, Math.min(1, alpha * 1.6));
  state.itemSword = lerp(state.itemSword, pose.itemSword ? 1 : 0, Math.min(1, alpha * 1.6));

  rig.root.position.y = state.y;
  rig.torso.rotation.set(state.torsoX, state.torsoY, state.torsoZ);
  rig.head.rotation.set(state.headX, state.headY, state.headZ);

  rig.armL.rotation.set(state.armLX, state.armLY, state.armLZ);
  rig.armR.rotation.set(state.armRX, state.armRY, state.armRZ);

  rig.legL.rotation.set(state.legLX, state.legLY, state.legLZ);
  rig.legR.rotation.set(state.legRX, state.legRY, state.legRZ);

  rig.pickaxe.visible = state.itemPick > 0.02;
  rig.sword.visible = state.itemSword > 0.02;

  // small idle-driven scale pulse for life
  const breath = 1 + Math.sin(performance.now() * 0.0022) * 0.004;
  rig.torso.scale.set(1, breath, 1);

  // hand position for particles
  rig.armR.updateWorldMatrix(true, true);
  return rig;
}

export function getHandWorldPosition(rig, target = new THREE.Vector3()) {
  rig.pickaxe.updateWorldMatrix(true, false);
  const tip = new THREE.Vector3(0, -0.58, 0);
  rig.pickaxe.localToWorld(tip);
  return target.copy(tip);
}
