const smoothstep = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------ */
/*  Movements                                                          */
/* ------------------------------------------------------------------ */

export const MOVEMENTS = [
  {
    id: "idle",
    name: "Idle",
    tagline: "Just vibing in the overworld.",
    desc: "Steve stands at ease, breathing softly while keeping an eye on the horizon. The calm before the adventure.",
    badge: "Loop",
    stats: { tempo: 18, power: 8, air: 4 },
    pose(t, p) {
      const breathe = Math.sin(t * 1.8);
      p.y = breathe * 0.012;
      p.torsoX = 0.015 + breathe * 0.012;
      p.torsoY = Math.sin(t * 0.32) * 0.03;
      p.headX = Math.sin(t * 0.8 + 1) * 0.045;
      p.headY = Math.sin(t * 0.55) * 0.34;
      p.headZ = Math.sin(t * 0.4) * 0.03;
      p.armLX = breathe * 0.045;
      p.armRX = -breathe * 0.045;
      p.armLZ = 0.06;
      p.armRZ = -0.06;
      p.legLZ = 0.015;
      p.legRZ = -0.015;
    },
  },
  {
    id: "walk",
    name: "Walk",
    tagline: "A casual stroll across the plains.",
    desc: "The classic Steve gait — arms swing, shoulders roll, and every step lands with a satisfying little bob.",
    badge: "Loop",
    stats: { tempo: 42, power: 22, air: 10 },
    pose(t, p) {
      const phase = t * 5.4;
      const s = Math.sin(phase);
      p.y = Math.abs(Math.cos(phase)) * 0.024;
      p.torsoX = 0.045;
      p.torsoY = s * 0.05;
      p.torsoZ = Math.sin(phase * 2) * 0.012;
      p.headY = Math.sin(t * 0.9) * 0.1;
      p.headX = -0.02;
      p.legLX = s * 0.62;
      p.legRX = -s * 0.62;
      p.armLX = -s * 0.52;
      p.armRX = s * 0.52;
      p.armLZ = 0.055;
      p.armRZ = -0.055;
    },
  },
  {
    id: "run",
    name: "Run",
    tagline: "Full sprint. Somewhere, a creeper is nervous.",
    desc: "Steve leans into the wind with a wide stride and pumping arms. Built for outrunning trouble — or causing it.",
    badge: "Loop",
    stats: { tempo: 82, power: 58, air: 26 },
    pose(t, p) {
      const phase = t * 8.2;
      const s = Math.sin(phase);
      p.y = Math.abs(Math.sin(phase)) * 0.062 + 0.015;
      p.torsoX = 0.22;
      p.torsoY = s * 0.07;
      p.torsoZ = Math.sin(phase * 2) * 0.02;
      p.headX = -0.19;
      p.headY = Math.sin(t * 1.1) * 0.06;
      p.legLX = s * 0.98;
      p.legRX = -s * 0.98;
      p.legLZ = 0.02;
      p.legRZ = -0.02;
      p.armLX = -s * 1.05 - 0.28;
      p.armRX = s * 1.05 - 0.28;
      p.armLZ = 0.12;
      p.armRZ = -0.12;
    },
  },
  {
    id: "jump",
    name: "Jump",
    tagline: "One block up, defying gravity.",
    desc: "Crouch, launch, tuck, land. A full hop cycle with anticipation, airtime, and a soft landing squash.",
    badge: "Action",
    stats: { tempo: 46, power: 44, air: 92 },
    pose(t, p) {
      const cycle = 1.7;
      const u = (t % cycle) / cycle;

      let height = 0;
      let crouch = 0;

      if (u < 0.16) {
        crouch = smoothstep(u / 0.16);
      } else if (u < 0.8) {
        const a = (u - 0.16) / 0.64;
        height = Math.sin(a * Math.PI) * 0.78;
      } else {
        crouch = Math.sin(((u - 0.8) / 0.2) * Math.PI) * 0.55;
      }

      const air = height / 0.78;
      p.y = height - crouch * 0.16;
      p.torsoX = crouch * 0.3 - air * 0.12;
      p.torsoZ = Math.sin(t * 1.4) * 0.02;
      p.headX = crouch * 0.18 - air * 0.1;
      p.headY = Math.sin(t * 1.2) * 0.08;
      p.legLX = 0.55 * air - crouch * 0.32;
      p.legRX = -0.22 * air - crouch * 0.32;
      p.legLZ = 0.05;
      p.legRZ = -0.05;
      p.armLX = -2.95 * air + crouch * 0.55;
      p.armRX = -2.95 * air + crouch * 0.55;
      p.armLZ = 0.22 * air + 0.06;
      p.armRZ = -0.22 * air - 0.06;
    },
  },
  {
    id: "mine",
    name: "Mine",
    tagline: "Diamonds don't mine themselves.",
    desc: "Steve swings his pickaxe with real follow-through. Watch the arc, feel the impact, chase the sparkle.",
    badge: "Action",
    stats: { tempo: 60, power: 86, air: 12 },
    pose(t, p) {
      const phase = t * 7.6;
      const swing = (Math.sin(phase - Math.PI / 2) + 1) / 2;
      p.y = -0.015 + Math.sin(phase) * 0.012;
      p.torsoX = 0.12 + swing * 0.12;
      p.torsoY = -0.14 + swing * 0.24;
      p.headX = 0.2;
      p.headY = -0.12;
      p.armRX = -2.5 + swing * 2.05;
      p.armRY = 0.08;
      p.armRZ = -0.1;
      p.armLX = 0.16;
      p.armLZ = 0.1;
      p.legLX = 0.13;
      p.legRX = -0.16;
      p.itemPick = true;
    },
  },
  {
    id: "wave",
    name: "Wave",
    tagline: "A friendly hello from the block world.",
    desc: "Right arm up, hand waving. The universal signal for 'over here' — creeper-free since 2011.",
    badge: "Loop",
    stats: { tempo: 34, power: 14, air: 8 },
    pose(t, p) {
      const wave = Math.sin(t * 9);
      p.y = Math.sin(t * 2) * 0.008;
      p.torsoX = 0.02;
      p.torsoY = -0.08;
      p.torsoZ = 0.03;
      p.headY = -0.3;
      p.headZ = 0.12;
      p.headX = Math.sin(t * 1.2) * 0.04;
      p.armRZ = -2.2;
      p.armRX = wave * 0.36;
      p.armRY = 0.1;
      p.armLZ = 0.08;
      p.armLX = 0.03;
      p.legLZ = 0.02;
      p.legRZ = -0.02;
    },
  },
  {
    id: "dance",
    name: "Dance",
    tagline: "No music required.",
    desc: "Hips sway, arms pump, feet kick. Steve does not care who is watching — and honestly, neither should you.",
    badge: "Loop",
    stats: { tempo: 76, power: 40, air: 34 },
    pose(t, p) {
      const phase = t * 5.6;
      const s = Math.sin(phase);
      const c = Math.cos(phase);
      p.y = Math.abs(Math.sin(phase)) * 0.07;
      p.torsoX = 0.05;
      p.torsoY = s * 0.5;
      p.torsoZ = c * 0.13;
      p.headY = s * 0.48;
      p.headZ = -c * 0.16;
      p.headX = 0.04;
      p.armLZ = 2.2 + s * 0.32;
      p.armRZ = -2.2 - s * 0.32;
      p.armLX = Math.sin(phase * 2) * 0.34;
      p.armRX = -Math.sin(phase * 2) * 0.34;
      p.legLX = Math.max(0, s) * 0.55;
      p.legRX = Math.max(0, -s) * 0.55;
      p.legLZ = 0.06;
      p.legRZ = -0.06;
    },
  },
  {
    id: "sneak",
    name: "Sneak",
    tagline: "Quiet feet, sharp eyes.",
    desc: "Low profile, slow steps. Perfect for creeping past mobs — or past the neighbors' wheat farm.",
    badge: "Hold",
    stats: { tempo: 12, power: 18, air: 2 },
    pose(t, p) {
      const sway = Math.sin(t * 1.6);
      p.y = -0.03 + sway * 0.006;
      p.torsoX = 0.52;
      p.torsoY = sway * 0.03;
      p.headX = -0.36;
      p.headY = Math.sin(t * 0.5) * 0.16;
      p.headZ = sway * 0.02;
      p.legLX = -0.3;
      p.legRX = -0.3;
      p.legLZ = 0.03;
      p.legRZ = -0.03;
      p.armLX = -0.5 + sway * 0.03;
      p.armRX = -0.5 - sway * 0.03;
      p.armLZ = 0.1;
      p.armRZ = -0.1;
    },
  },
  {
    id: "attack",
    name: "Attack",
    tagline: "A crisp sword swing with follow-through.",
    desc: "Wind up, strike, recover. Three clean beats of blocky combat, complete with a shiny new sword.",
    badge: "Action",
    stats: { tempo: 68, power: 94, air: 16 },
    pose(t, p) {
      const cycle = 1.0;
      const u = (t % cycle) / cycle;
      let armX;
      let twist;
      let lunge;

      if (u < 0.32) {
        const k = smoothstep(u / 0.32);
        armX = -0.9 - k * 1.7;
        twist = k * 0.36;
        lunge = 0;
      } else if (u < 0.52) {
        const k = smoothstep((u - 0.32) / 0.2);
        armX = -2.6 + k * 2.45;
        twist = 0.36 - k * 0.74;
        lunge = k * 0.14;
      } else {
        const k = smoothstep((u - 0.52) / 0.48);
        armX = -0.15 - k * 0.75;
        twist = -0.38 + k * 0.38;
        lunge = 0.14 * (1 - k);
      }

      p.y = lunge * 0.04;
      p.torsoX = 0.08 + lunge * 0.55;
      p.torsoY = twist;
      p.torsoZ = twist * 0.06;
      p.headX = 0.05;
      p.headY = twist * 0.35;
      p.armRX = armX;
      p.armRZ = -0.1;
      p.armLX = 0.22 + twist * 0.2;
      p.armLZ = 0.18;
      p.legLX = 0.16 + lunge * 0.4;
      p.legRX = -0.18 - lunge * 0.2;
      p.legLZ = 0.03;
      p.legRZ = -0.03;
      p.itemSword = true;
    },
  },
];

export const MOVEMENT_MAP = Object.fromEntries(MOVEMENTS.map((m) => [m.id, m]));

export function movementIndex(id) {
  return MOVEMENTS.findIndex((m) => m.id === id);
}
