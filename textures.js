import * as THREE from "three";

/* ------------------------------------------------------------------ */
/*  Tiny pixel-art texture factory                                     */
/* ------------------------------------------------------------------ */

const cache = new Map();

function makeCanvas(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function toTexture(canvas, { repeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

function fill(ctx, color, a, b, c, d) {
  ctx.fillStyle = color;
  if (c === undefined) {
    ctx.fillRect(0, 0, a, b);
  } else {
    ctx.fillRect(a, b, c, d);
  }
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function rng(seed) {
  let s = seed;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SKIN = {
  base: "#c89a6b",
  light: "#dcb083",
  mid: "#b9875a",
  shadow: "#9b6c43",
  dark: "#7d5432",
};

const HAIR = {
  base: "#2c1d12",
  light: "#44301f",
  mid: "#382518",
  dark: "#1e140c",
};

const SHIRT = {
  base: "#00a6a6",
  light: "#1ac2c2",
  mid: "#008f8f",
  shadow: "#007474",
  dark: "#005c5c",
};

const PANTS = {
  base: "#3a3a92",
  light: "#4c4cb4",
  mid: "#323280",
  shadow: "#27276b",
  dark: "#1d1d52",
};

const SHOE = {
  base: "#4a4a4a",
  light: "#5d5d5d",
  shadow: "#363636",
  sole: "#282828",
};

const EYE = {
  white: "#f4f4f4",
  iris: "#3d5ed8",
  pupil: "#1a2b6e",
};

/* ------------------------------------------------------------------ */
/*  Steve head                                                         */
/* ------------------------------------------------------------------ */

function skinNoise(ctx, w, h, random, amount = 0.12) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = random();
      if (r < amount * 0.45) px(ctx, x, y, 1, 1, SKIN.shadow);
      else if (r < amount) px(ctx, x, y, 1, 1, SKIN.light);
    }
  }
}

function headFront() {
  return makeCached("head-front", 16, 16, (ctx, w, h) => {
    const random = rng(12);
    fill(ctx, SKIN.base, w, h);
    skinNoise(ctx, w, h, random, 0.16);

    // hair cap
    fill(ctx, HAIR.base, w, 4);
    for (let x = 0; x < w; x++) {
      if (random() > 0.55) px(ctx, x, 3, 1, 1, HAIR.mid);
    }
    // fringe, jagged hairline
    for (let x = 0; x < w; x++) {
      if (random() > 0.42) px(ctx, x, 4, 1, 1, HAIR.base);
      if (random() > 0.72) px(ctx, x, 4, 1, 1, HAIR.light);
    }

    // sideburns
    fill(ctx, HAIR.base, 0, 4, 3, 5);
    fill(ctx, HAIR.base, 13, 4, 3, 5);
    px(ctx, 2, 8, 1, 2, HAIR.mid);
    px(ctx, 13, 8, 1, 2, HAIR.mid);

    // brows
    px(ctx, 3, 5, 3, 1, HAIR.base);
    px(ctx, 10, 5, 3, 1, HAIR.base);

    // eyes
    px(ctx, 3, 6, 2, 2, EYE.white);
    px(ctx, 11, 6, 2, 2, EYE.white);
    px(ctx, 4, 6, 1, 2, EYE.iris);
    px(ctx, 11, 6, 1, 2, EYE.iris);
    px(ctx, 4, 7, 1, 1, EYE.pupil);
    px(ctx, 11, 7, 1, 1, EYE.pupil);

    // nose
    px(ctx, 7, 7, 2, 3, SKIN.shadow);
    px(ctx, 7, 9, 2, 1, SKIN.dark);
    px(ctx, 7, 7, 1, 2, SKIN.mid);

    // mouth
    px(ctx, 6, 11, 4, 1, "#6d402a");
    px(ctx, 6, 12, 4, 1, "#57301f");

    // stubble
    for (let i = 0; i < 16; i++) {
      const x = 3 + Math.floor(random() * 10);
      const y = 12 + Math.floor(random() * 2);
      px(ctx, x, y, 1, 1, SKIN.shadow);
    }
    px(ctx, 5, 14, 6, 1, SKIN.shadow);
    px(ctx, 4, 15, 8, 1, SKIN.mid);
  });
}

function headBack() {
  return makeCached("head-back", 16, 16, (ctx, w, h) => {
    const random = rng(4);
    fill(ctx, HAIR.base, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const r = random();
        if (r < 0.16) px(ctx, x, y, 1, 1, HAIR.light);
        else if (r < 0.3) px(ctx, x, y, 1, 1, HAIR.mid);
        else if (r < 0.36) px(ctx, x, y, 1, 1, HAIR.dark);
      }
    }
    // hair streaks
    px(ctx, 4, 0, 1, 11, HAIR.mid);
    px(ctx, 11, 1, 1, 9, HAIR.light);
    px(ctx, 8, 2, 1, 8, HAIR.mid);

    // neck
    fill(ctx, SKIN.shadow, 5, 13, 6, 3);
    fill(ctx, SKIN.base, 6, 13, 4, 2);
    px(ctx, 4, 12, 8, 1, HAIR.dark);
  });
}

function headSide(flip = false) {
  return makeCached(flip ? "head-side-b" : "head-side-a", 16, 16, (ctx, w, h) => {
    const random = rng(flip ? 31 : 21);
    fill(ctx, SKIN.base, w, h);
    skinNoise(ctx, w, h, random, 0.14);

    // hair on the back half + top
    fill(ctx, HAIR.base, 0, 0, w, 4);
    fill(ctx, HAIR.base, flip ? 10 : 0, 4, 6, 12);
    px(ctx, flip ? 9 : 6, 6, 1, 8, HAIR.mid);

    // ear
    const earX = flip ? 4 : 11;
    px(ctx, earX, 7, 2, 3, SKIN.mid);
    px(ctx, earX, 8, 1, 1, SKIN.shadow);
    px(ctx, earX + 1, 9, 1, 1, SKIN.light);

    // jaw shadow
    px(ctx, 4, 14, 8, 1, SKIN.shadow);
  });
}

function headTop() {
  return makeCached("head-top", 16, 16, (ctx, w, h) => {
    const random = rng(8);
    fill(ctx, HAIR.base, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const r = random();
        if (r < 0.2) px(ctx, x, y, 1, 1, HAIR.light);
        else if (r < 0.34) px(ctx, x, y, 1, 1, HAIR.mid);
      }
    }
    px(ctx, 2, 2, 6, 1, HAIR.light);
    px(ctx, 10, 9, 4, 1, HAIR.mid);
  });
}

function headBottom() {
  return makeCached("head-bottom", 16, 16, (ctx, w, h) => {
    fill(ctx, SKIN.shadow, w, h);
    fill(ctx, SKIN.base, 2, 2, 12, 12);
    fill(ctx, SKIN.dark, 6, 6, 4, 4);
    px(ctx, 3, 3, 1, 10, SKIN.mid);
  });
}

/* ------------------------------------------------------------------ */
/*  Steve body                                                         */
/* ------------------------------------------------------------------ */

function shirtShading(ctx, w, h, random) {
  fill(ctx, SHIRT.base, w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = random();
      if (r < 0.1) px(ctx, x, y, 1, 1, SHIRT.light);
      else if (r < 0.2) px(ctx, x, y, 1, 1, SHIRT.mid);
      else if (r < 0.24) px(ctx, x, y, 1, 1, SHIRT.shadow);
    }
  }
  // side shading
  px(ctx, 0, 0, 1, h, SHIRT.shadow);
  px(ctx, 1, 0, 1, h, SHIRT.mid);
  px(ctx, w - 2, 0, 1, h, SHIRT.mid);
  px(ctx, w - 1, 0, 1, h, SHIRT.shadow);
  // bottom shading
  px(ctx, 0, h - 3, w, 3, SHIRT.shadow);
  px(ctx, 0, h - 1, w, 1, SHIRT.dark);
}

function bodyFront() {
  return makeCached("body-front", 16, 24, (ctx, w, h) => {
    const random = rng(55);
    shirtShading(ctx, w, h, random);
    // collar
    px(ctx, 5, 0, 6, 2, SHIRT.dark);
    px(ctx, 6, 1, 4, 1, SKIN.shadow);
    px(ctx, 6, 0, 1, 1, SHIRT.light);
    // crease
    px(ctx, 6, 5, 1, 12, SHIRT.shadow);
    px(ctx, 10, 8, 1, 9, SHIRT.shadow);
  });
}

function bodyBack() {
  return makeCached("body-back", 16, 24, (ctx, w, h) => {
    const random = rng(57);
    shirtShading(ctx, w, h, random);
    px(ctx, 7, 1, 2, 20, SHIRT.shadow);
    px(ctx, 5, 0, 6, 2, SHIRT.dark);
    px(ctx, 6, 1, 4, 1, SKIN.shadow);
  });
}

function bodySide() {
  return makeCached("body-side", 16, 24, (ctx, w, h) => {
    const random = rng(58);
    shirtShading(ctx, w, h, random);
    px(ctx, 0, 0, w, 2, SHIRT.dark);
    px(ctx, 6, 2, 4, 20, SHIRT.mid);
  });
}

function bodyTop() {
  return makeCached("body-top", 16, 16, (ctx, w, h) => {
    const random = rng(59);
    fill(ctx, SHIRT.mid, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (random() < 0.22) px(ctx, x, y, 1, 1, SHIRT.base);
      }
    }
    px(ctx, 0, 0, w, 1, SHIRT.shadow);
    px(ctx, 0, h - 1, w, 1, SHIRT.shadow);
    fill(ctx, SKIN.shadow, 5, 5, 6, 6);
    fill(ctx, SHIRT.dark, 4, 4, 8, 8);
    fill(ctx, SKIN.shadow, 5, 5, 6, 6);
  });
}

function bodyBottom() {
  return makeCached("body-bottom", 16, 16, (ctx, w, h) => {
    fill(ctx, SHIRT.shadow, w, h);
    fill(ctx, SHIRT.dark, 2, 2, 12, 12);
  });
}

/* ------------------------------------------------------------------ */
/*  Arms                                                               */
/* ------------------------------------------------------------------ */

function armFace(name, seed, side = 0) {
  return makeCached(name, 16, 24, (ctx, w, h) => {
    const random = rng(seed);
    // sleeve
    fill(ctx, SHIRT.base, w, 8);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < w; x++) {
        const r = random();
        if (r < 0.14) px(ctx, x, y, 1, 1, SHIRT.light);
        else if (r < 0.24) px(ctx, x, y, 1, 1, SHIRT.shadow);
      }
    }
    px(ctx, 0, 0, w, 1, SHIRT.mid);
    px(ctx, 0, 7, w, 1, SHIRT.dark);

    // skin
    fill(ctx, SKIN.base, 0, 8, w, h - 8);
    for (let y = 8; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const r = random();
        if (r < 0.1) px(ctx, x, y, 1, 1, SKIN.light);
        else if (r < 0.18) px(ctx, x, y, 1, 1, SKIN.shadow);
      }
    }
    // side shading
    px(ctx, 0, 8, 1, h - 8, SKIN.mid);
    px(ctx, w - 1, 8, 1, h - 8, SKIN.shadow);
    // hand
    px(ctx, 0, h - 3, w, 3, SKIN.mid);
    px(ctx, 0, h - 1, w, 1, SKIN.shadow);
    if (side) px(ctx, 0, 8, w, 1, SKIN.shadow);
  });
}

function armTop() {
  return makeCached("arm-top", 16, 16, (ctx, w, h) => {
    fill(ctx, SHIRT.base, w, h);
    px(ctx, 0, 0, w, 1, SHIRT.light);
    px(ctx, 0, h - 1, w, 1, SHIRT.shadow);
    px(ctx, 4, 4, 8, 8, SHIRT.mid);
  });
}

function armBottom() {
  return makeCached("arm-bottom", 16, 16, (ctx, w, h) => {
    fill(ctx, SKIN.base, w, h);
    fill(ctx, SKIN.mid, 3, 3, 10, 10);
    fill(ctx, SKIN.shadow, 6, 6, 4, 4);
  });
}

/* ------------------------------------------------------------------ */
/*  Legs                                                               */
/* ------------------------------------------------------------------ */

function legFace(name, seed) {
  return makeCached(name, 16, 24, (ctx, w, h) => {
    const random = rng(seed);
    fill(ctx, PANTS.base, w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const r = random();
        if (r < 0.1) px(ctx, x, y, 1, 1, PANTS.light);
        else if (r < 0.22) px(ctx, x, y, 1, 1, PANTS.mid);
        else if (r < 0.26) px(ctx, x, y, 1, 1, PANTS.shadow);
      }
    }
    // side shading
    px(ctx, 0, 0, 1, h, PANTS.mid);
    px(ctx, w - 1, 0, 1, h, PANTS.shadow);
    // seam
    px(ctx, 7, 0, 1, 18, PANTS.shadow);

    // shoe
    fill(ctx, SHOE.base, 0, 18, w, 6);
    px(ctx, 0, 18, w, 1, SHOE.light);
    px(ctx, 0, 22, w, 2, SHOE.shadow);
    px(ctx, 0, h - 1, w, 1, SHOE.sole);
    px(ctx, 3, 19, 4, 2, SHOE.light);
  });
}

function legTop() {
  return makeCached("leg-top", 16, 16, (ctx, w, h) => {
    fill(ctx, PANTS.mid, w, h);
    px(ctx, 0, 0, w, 1, PANTS.base);
    px(ctx, 0, h - 1, w, 1, PANTS.shadow);
  });
}

function legBottom() {
  return makeCached("leg-bottom", 16, 16, (ctx, w, h) => {
    fill(ctx, SHOE.sole, w, h);
    px(ctx, 2, 2, 12, 12, SHOE.shadow);
  });
}

/* ------------------------------------------------------------------ */
/*  Cache wrapper                                                      */
/* ------------------------------------------------------------------ */

function makeCached(key, w, h, draw) {
  if (cache.has(key)) return cache.get(key);
  const { canvas, ctx } = makeCanvas(w, h);
  draw(ctx, w, h);
  const tex = toTexture(canvas);
  cache.set(key, tex);
  return tex;
}

/* ------------------------------------------------------------------ */
/*  Public: Steve material set                                         */
/* ------------------------------------------------------------------ */

const boxFaceOrder = ["px", "nx", "py", "ny", "pz", "nz"];

export function createSteveMaterials() {
  const mat = (map) =>
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.92,
      metalness: 0,
    });

  const head = {
    px: mat(headSide(false)),
    nx: mat(headSide(true)),
    py: mat(headTop()),
    ny: mat(headBottom()),
    pz: mat(headFront()),
    nz: mat(headBack()),
  };

  const body = {
    px: mat(bodySide()),
    nx: mat(bodySide()),
    py: mat(bodyTop()),
    ny: mat(bodyBottom()),
    pz: mat(bodyFront()),
    nz: mat(bodyBack()),
  };

  const arm = (side) => ({
    px: mat(armFace(`arm-${side}-px`, side === "r" ? 71 : 73, 1)),
    nx: mat(armFace(`arm-${side}-nx`, side === "r" ? 74 : 76, 1)),
    py: mat(armTop()),
    ny: mat(armBottom()),
    pz: mat(armFace(`arm-${side}-pz`, side === "r" ? 77 : 79)),
    nz: mat(armFace(`arm-${side}-nz`, side === "r" ? 80 : 82)),
  });

  const leg = (side) => ({
    px: mat(legFace(`leg-${side}-px`, side === "r" ? 91 : 93)),
    nx: mat(legFace(`leg-${side}-nx`, side === "r" ? 94 : 96)),
    py: mat(legTop()),
    ny: mat(legBottom()),
    pz: mat(legFace(`leg-${side}-pz`, side === "r" ? 97 : 99)),
    nz: mat(legFace(`leg-${side}-nz`, side === "r" ? 100 : 102)),
  });

  const armL = arm("l");
  const armR = arm("r");
  const legL = leg("l");
  const legR = leg("r");

  return {
    head: boxFaceOrder.map((k) => head[k]),
    body: boxFaceOrder.map((k) => body[k]),
    armL: boxFaceOrder.map((k) => armL[k]),
    armR: boxFaceOrder.map((k) => armR[k]),
    legL: boxFaceOrder.map((k) => legL[k]),
    legR: boxFaceOrder.map((k) => legR[k]),
  };
}

/* ------------------------------------------------------------------ */
/*  Block textures                                                     */
/* ------------------------------------------------------------------ */

function noiseFill(ctx, w, h, base, palette, random) {
  fill(ctx, base, w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const r = random();
      if (r < 0.5) {
        px(ctx, x, y, 1, 1, palette[Math.floor(random() * palette.length)]);
      }
    }
  }
}

export function createBlockTextures() {
  const size = 32;

  const grassTop = makeCached("block-grass-top", size, size, (ctx, w, h) => {
    const random = rng(201);
    noiseFill(ctx, w, h, "#66b32f", ["#74c53a", "#5aa326", "#7fd247", "#4f9620"], random);
    for (let i = 0; i < 26; i++) {
      px(ctx, Math.floor(random() * w), Math.floor(random() * h), 2, 2, random() > 0.5 ? "#4a8f1c" : "#84d94c");
    }
  });

  const dirt = makeCached("block-dirt", size, size, (ctx, w, h) => {
    const random = rng(202);
    noiseFill(ctx, w, h, "#8a5a32", ["#7a4d29", "#9a6739", "#6c4423", "#a06e40"], random);
    for (let i = 0; i < 12; i++) {
      px(ctx, Math.floor(random() * w), Math.floor(random() * h), 2, 2, "#5f3b1e");
    }
  });

  const grassSide = makeCached("block-grass-side", size, size, (ctx, w, h) => {
    const random = rng(203);
    noiseFill(ctx, w, h, "#8a5a32", ["#7a4d29", "#9a6739", "#6c4423", "#a06e40"], random);
    // grass lip with a ragged edge
    for (let x = 0; x < w; x++) {
      const depth = 7 + Math.floor(random() * 6);
      fill(ctx, "#66b32f", x, 0, 1, depth);
      px(ctx, x, depth - 1, 1, 1, "#4f9620");
      if (random() > 0.55) px(ctx, x, depth, 1, 1 + Math.floor(random() * 2), "#66b32f");
      if (random() > 0.5) px(ctx, x, 0, 1, 1, "#84d94c");
    }
    for (let i = 0; i < 10; i++) {
      px(ctx, Math.floor(random() * w), 8 + Math.floor(random() * 20), 2, 2, "#5f3b1e");
    }
  });

  const stone = makeCached("block-stone", size, size, (ctx, w, h) => {
    const random = rng(204);
    noiseFill(ctx, w, h, "#8e8e8e", ["#828282", "#9c9c9c", "#787878", "#a6a6a6"], random);
    for (let i = 0; i < 7; i++) {
      px(ctx, Math.floor(random() * w), Math.floor(random() * h), 3, 2, "#6f6f6f");
    }
  });

  const wood = makeCached("block-wood", size, size, (ctx, w, h) => {
    const random = rng(205);
    noiseFill(ctx, w, h, "#7a5230", ["#6c4728", "#875c37", "#5f3d21", "#936743"], random);
    for (let x = 3; x < w; x += 7) {
      fill(ctx, "#5d3b20", x, 0, 1, h);
      fill(ctx, "#9a6c45", x + 1, 0, 1, h);
    }
  });

  const leaves = makeCached("block-leaves", size, size, (ctx, w, h) => {
    const random = rng(206);
    noiseFill(ctx, w, h, "#3f8a2e", ["#4aa136", "#357a25", "#57b23f", "#2c6a1d"], random);
    for (let i = 0; i < 30; i++) {
      px(ctx, Math.floor(random() * w), Math.floor(random() * h), 2, 2, "#255c18");
    }
  });

  const planks = makeCached("block-planks", size, size, (ctx, w, h) => {
    const random = rng(207);
    noiseFill(ctx, w, h, "#b98a4f", ["#ad7e45", "#c69a5f", "#a2763e", "#cfa46a"], random);
    for (let y = 7; y < h; y += 8) {
      fill(ctx, "#8a6434", 0, y, w, 1);
      fill(ctx, "#d2a870", 0, y + 1, w, 1);
    }
  });

  return { grassTop, grassSide, dirt, stone, wood, leaves, planks };
}

export function createBlockMaterials(tex) {
  const m = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 });
  const grassTop = m(tex.grassTop);
  const grassSide = m(tex.grassSide);
  const dirt = m(tex.dirt);
  const stone = m(tex.stone);
  const wood = m(tex.wood);
  const leaves = m(tex.leaves);
  const planks = m(tex.planks);

  return {
    grass: [grassSide, grassSide, grassTop, dirt, grassSide, grassSide],
    dirt: [dirt, dirt, dirt, dirt, dirt, dirt],
    stone: [stone, stone, stone, stone, stone, stone],
    wood: [wood, wood, wood, wood, wood, wood],
    leaves: [leaves, leaves, leaves, leaves, leaves, leaves],
    planks: [planks, planks, planks, planks, planks, planks],
  };
}

/* ------------------------------------------------------------------ */
/*  Particle sprite                                                    */
/* ------------------------------------------------------------------ */

export function createParticleTexture() {
  if (cache.has("particle")) return cache.get("particle");
  const { canvas, ctx } = makeCanvas(8, 8);
  fill(ctx, "#ffffff", 8, 8);
  px(ctx, 1, 1, 6, 6, "#ffffff");
  const tex = toTexture(canvas);
  cache.set("particle", tex);
  return tex;
}

export { boxFaceOrder };
