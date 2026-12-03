// The HR Hub: a showcase walk through what an HR service does -- hiring,
// training, policies, payroll and compliance, and people strategy.
// Room is 10 m wide (x -5..5) and 30 m long (z 0..30), 3.2 m high.
import { createBuilder, GOLD } from './engine';
import chair from '../models/chair.json';
import chairLo from '../models/chair-lo.json';
import ac from '../models/ac.json';
import wallFrame from '../models/wall-frame.json';
import pictureFrame from '../models/picture-frame.json';
import flowerPot from '../models/flower-pot.json';
import flowerPotLo from '../models/flower-pot-lo.json';
import vaseFlowers from '../models/vase-flowers.json';

const H = 3.2;
const WALL = [228, 232, 238];
const WALL2 = [219, 224, 232];
const NAVY = [30, 38, 62];
const NAVY2 = [42, 52, 82];
const WOOD = [176, 134, 92];
const WALNUT = [98, 68, 46];
const GLASS = [170, 205, 235];
const SCREEN = [120, 170, 235];
const GREEN = [70, 200, 120];

export const HR_PATH = [
  // p, x, z, yaw, pitch
  [0.0, 0, -3.2, 0, 0.02],
  [0.07, 0, -1.6, 0, 0.02],
  [0.14, 0, 1.6, -0.1, -0.02],
  [0.2, 0.8, 4.2, -0.9, -0.04],
  [0.26, 0.8, 5.4, -1.0, -0.04],
  [0.29, 0.2, 6.0, -0.2, -0.04],
  [0.33, -0.2, 6.3, 1.3, -0.06],
  [0.37, -0.2, 6.5, 1.4, -0.06],
  [0.41, 0, 9.0, 0.3, -0.03],
  [0.46, -1.8, 12.4, 1.2, -0.07],
  [0.52, -2.0, 14.0, 1.34, -0.07],
  [0.56, 0, 17.0, 0.1, -0.03],
  [0.61, 0.3, 19.8, -1.0, -0.05],
  [0.66, 0.2, 20.8, -1.24, -0.05],
  [0.7, 0.2, 21.2, -0.4, -0.05],
  [0.75, -0.3, 22.2, 0.9, -0.05],
  [0.8, -0.3, 23.0, 1.26, -0.05],
  [0.88, 1.2, 24.4, 0.05, -0.03],
  [0.94, 2.2, 25.6, 0, -0.02],
  [1.0, 2.6, 26.0, 0, -0.01]
];

export function buildHr() {
  const lights = [];
  for (let z = 1.5; z < 29; z += 3.5) for (const lx of [-2.6, 2.6]) lights.push([lx, z]);
  const b = createBuilder({ fog: [214, 218, 228], lights, lightR: 3.2, vignette: '10,14,28', vignetteA: 0.42, sky: [[96, 156, 232], [186, 214, 244]], skyHorizon: [226, 236, 246], stars: false });
  const { quad, box, model, laptop, shadow, label, glow } = b;

  const strip = (axis, a0, a1, y0, y1, fixed, n, c, o = {}) => {
    for (let a = a0; a < a1; a += 1) {
      const v = axis === 'x'
        ? [[a + 1, y0, fixed], [a, y0, fixed], [a, y1, fixed], [a + 1, y1, fixed]]
        : [[fixed, y0, a], [fixed, y0, a + 1], [fixed, y1, a + 1], [fixed, y1, a]];
      quad(v, n, c, o);
    }
  };

  // ---------------------------------------------------------- the shell
  for (let z = -4; z < 30; z++) {
    for (let x = -5; x < 5; x++) {
      const alt = (x + z) % 2 === 0;
      const c = z < 0 ? (alt ? [70, 72, 80] : [62, 64, 72]) : alt ? [204, 196, 184] : [194, 186, 174];
      quad([[x, 0, z], [x + 1, 0, z], [x + 1, 0, z + 1], [x, 0, z + 1]], [0, 1, 0], c, { shell: true, pool: 1 });
    }
  }
  // a navy carpet runner down the middle with gold edges
  for (let z = 0; z < 30; z++) {
    quad([[-1, 0.01, z], [1, 0.01, z], [1, 0.01, z + 1], [-1, 0.01, z + 1]], [0, 1, 0], z % 2 ? [44, 56, 96] : [38, 50, 88], { shell: true, pool: 1, bias: 1 });
    quad([[-1.06, 0.012, z], [-1, 0.012, z], [-1, 0.012, z + 1], [-1.06, 0.012, z + 1]], [0, 1, 0], GOLD, { shell: true, emit: 0.2, bias: 1.2 });
    quad([[1, 0.012, z], [1.06, 0.012, z], [1.06, 0.012, z + 1], [1, 0.012, z + 1]], [0, 1, 0], GOLD, { shell: true, emit: 0.2, bias: 1.2 });
  }
  for (let z = -4; z < 30; z += 2) {
    for (let x = -5; x < 5; x += 2) {
      quad([[x, H, z + 2], [x + 2, H, z + 2], [x + 2, H, z], [x, H, z]], [0, -1, 0], z < 0 ? [50, 52, 58] : [240, 240, 238], { shell: true });
    }
  }
  for (const [lx, lz] of lights) {
    quad([[lx - 0.9, H - 0.01, lz + 0.4], [lx + 0.9, H - 0.01, lz + 0.4], [lx + 0.9, H - 0.01, lz - 0.4], [lx - 0.9, H - 0.01, lz - 0.4]], [0, -1, 0], [255, 252, 244], { emit: 1 });
    glow(lx, H - 0.25, lz, 1.5, [255, 244, 214], 0.3, lz);
  }
  // ---- the world outside the windows
  quad([[-80, -0.02, -20], [-5.02, -0.02, -20], [-5.02, -0.02, 50], [-80, -0.02, 50]].reverse(), [0, 1, 0], [128, 160, 112], { shell: true });
  const SKY = [[8, 14, -30], [10, 11, -24], [14, 9, -17], [12, 15, -10], [16, 12, -3], [9, 10, 4], [13, 14, 11], [11, 8, 18], [15, 13, 25], [10, 11, 33], [14, 9, 41]];
  for (const [bx, bh, bz] of SKY) {
    const wd = 5 + ((bz * 7) % 3), col = [150 + (bh * 3) % 20, 164 + (bh * 2) % 16, 188 + (bh % 10)];
    box(-bx - 28 - wd, 0, bz - wd / 2 - 2, wd, bh, wd + 3, col, { shell: true, skip: ['-y', '+y'] });
  }
  for (let z = -2; z < 30; z += 4) {
    const g = b.group(-15, z, 3, 34);
    const tc = [52 + (z * 5) % 26, 112 + (z * 3) % 28, 66];
    box(-15.12, 0, z - 0.12, 0.24, 1.7, 0.24, [96, 72, 52], { group: g, skip: ['-y'] });
    b.blob(-15, 2.7, z, 1.5, 1.5, 1.5, tc, { group: g });
    b.blob(-15, 3.7, z, 1.0, 0.9, 1.0, [tc[0] + 14, tc[1] + 14, tc[2] + 8], { group: g });
  }
  // wainscot along both walls (navy dado with a gold rail)
  for (let z = 0; z < 30; z += 1) {
    quad([[4.995, 0.12, z + 1], [4.995, 0.12, z], [4.995, 0.9, z], [4.995, 0.9, z + 1]], [-1, 0, 0], z % 2 ? NAVY2 : NAVY, { shell: true });
    quad([[-4.995, 0.12, z], [-4.995, 0.12, z + 1], [-4.995, 0.9, z + 1], [-4.995, 0.9, z]], [1, 0, 0], z % 2 ? NAVY2 : NAVY, { shell: true });
  }
  box(4.97, 0.9, 0, 0.03, 0.04, 30, GOLD, { shell: true, faceEmit: { '-x': 0.2 }, skip: ['+x', '-y', '+y'] });
  box(-5, 0.9, 0, 0.03, 0.04, 30, GOLD, { shell: true, faceEmit: { '+x': 0.2 }, skip: ['-x', '-y', '+y'] });
  // left wall with two windows (the board and shelves hang between them)
  const winZ = [[10, 16]];
  const inWin = (z0) => winZ.some(([a, b2]) => z0 >= a && z0 + 2 <= b2);
  for (let z = -4; z < 30; z += 2) {
    const wc = (z / 2) % 2 ? WALL : WALL2;
    const col = z < 0 ? [58, 60, 68] : wc;
    if (z >= 0 && inWin(z)) {
      quad([[-5, 0, z], [-5, 0, z + 2], [-5, 0.9, z + 2], [-5, 0.9, z]], [1, 0, 0], wc, { shell: true });
      quad([[-5, 2.6, z], [-5, 2.6, z + 2], [-5, H, z + 2], [-5, H, z]], [1, 0, 0], wc, { shell: true });
      quad([[-5.001, 0.9, z], [-5.001, 0.9, z + 2], [-5.001, 2.6, z + 2], [-5.001, 2.6, z]], [1, 0, 0], GLASS, { alpha: 0.16, emit: 0.4 });
      box(-5, 0.9, z, 0.08, 1.7, 0.06, [60, 56, 50]);
    } else {
      quad([[-5, 0, z], [-5, 0, z + 2], [-5, H, z + 2], [-5, H, z]], [1, 0, 0], col, { shell: true });
    }
  }
  for (let z = -4; z < 30; z += 2) {
    const col = z < 0 ? [58, 60, 68] : (z / 2) % 2 ? WALL : WALL2;
    quad([[5, 0, z + 2], [5, 0, z], [5, H, z], [5, H, z + 2]], [-1, 0, 0], col, { shell: true });
  }
  for (let x = -5; x < 5; x += 2) {
    quad([[x + 2, 0, 30], [x, 0, 30], [x, H, 30], [x + 2, H, 30]], [0, 0, -1], ((x + 5) / 2) % 2 ? WALL : WALL2, { shell: true });
  }
  for (let z = 0; z < 30; z += 2) {
    box(-4.99, 0, z, 0.03, 0.12, 2, [60, 66, 92], { skip: ['-x', '-y', '+y'], shell: true });
    box(4.96, 0, z, 0.03, 0.12, 2, [60, 66, 92], { skip: ['+x', '-y', '+y'], shell: true });
    box(-4.99, 2.62, z, 0.02, 0.03, 2, GOLD, { faceEmit: { '+x': 0.25 }, shell: true });
    box(4.97, 2.62, z, 0.02, 0.03, 2, GOLD, { faceEmit: { '-x': 0.25 }, shell: true });
  }

  // ---------------------------------------------- entrance wall and glass doors
  const OUT = [52, 56, 64];
  quad([[-5, 0, 0], [-1.15, 0, 0], [-1.15, H, 0], [-5, H, 0]], [0, 0, -1], OUT, { shell: true });
  quad([[1.15, 0, 0], [5, 0, 0], [5, H, 0], [1.15, H, 0]], [0, 0, -1], OUT, { shell: true });
  quad([[-1.15, 2.5, 0], [1.15, 2.5, 0], [1.15, H, 0], [-1.15, H, 0]], [0, 0, -1], OUT, { shell: true });
  box(-1.2, 0, -0.06, 0.06, 2.55, 0.12, GOLD);
  box(1.14, 0, -0.06, 0.06, 2.55, 0.12, GOLD);
  box(-1.2, 2.5, -0.06, 2.4, 0.06, 0.12, GOLD);
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -1.14 : 0.02;
    box(x0, 0.02, -0.03, 1.12, 2.46, 0.03, GLASS, { alpha: 0.28, door: side });
    box(x0, 0.02, -0.04, 1.12, 0.06, 0.05, GOLD, { door: side });
    box(x0, 2.42, -0.04, 1.12, 0.06, 0.05, GOLD, { door: side });
    box(side < 0 ? -0.1 : 0.04, 0.9, -0.05, 0.06, 0.9, 0.04, GOLD, { door: side });
  }
  label({ text: 'THE FOUNDRY', x: 0, y: 2.88, z: -0.08, size: 0.26, color: GOLD, weight: 800, glow: true, spacing: 0.12 });
  label({ text: 'HR SERVICES', x: 0, y: 2.7, z: -0.08, size: 0.1, color: [235, 230, 220], weight: 600, spacing: 0.3 });
  for (let z = -4; z < 0; z += 2) {
    quad([[-5, 0, z], [-5, 0, z + 2], [-5, H, z + 2], [-5, H, z]], [1, 0, 0], [58, 60, 68], { shell: true });
    quad([[5, 0, z + 2], [5, 0, z], [5, H, z], [5, H, z + 2]], [-1, 0, 0], [58, 60, 68], { shell: true });
  }

  // ---------------------------------------------------------------- helpers
  const plant = (x, z, s = 1) => model(flowerPotLo, { double: true, x, y: 0, z, height: 1.15 * s, maxd: 14 });
  const air = (x, y, z, face, w = 0.95) => {
    model(ac, { double: true, x, y, z, face, width: w, anchor: 'back', tint: [1.05, 1.05, 1.1], maxd: 22 });
    const dx = face === '-x' ? -0.2 : face === '+x' ? 0.2 : 0;
    glow(x + dx, y + 0.12, z, 0.07, [90, 255, 140], 0.9, x + z);
  };
  // thin panel on the right wall (faces -x): z0..z1, y0..y1, set in front of the wall
  const rightPanel = (z0, z1, y0, y1, c, o = {}) => quad([[4.93, y0, z0], [4.93, y0, z1], [4.93, y1, z1], [4.93, y1, z0]], [-1, 0, 0], c, { emit: o.emit || 0, bias: o.bias ?? 2 });
  const leftPanel = (z0, z1, y0, y1, c, o = {}) => quad([[-4.9, y0, z1], [-4.9, y0, z0], [-4.9, y1, z0], [-4.9, y1, z1]], [1, 0, 0], c, { emit: o.emit || 0, bias: o.bias ?? 2 });

  // =========================================================== 1. RECRUITMENT
  // A hiring board on the left wall, covered in candidate cards.
  box(-4.96, 0.95, 2.6, 0.05, 1.85, 6.2, NAVY, { skip: ['-x', '-y'], bias: -3 });
  box(-4.93, 2.72, 2.55, 0.1, 0.06, 6.3, GOLD, { faceEmit: { '+x': 0.4 } });
  box(-4.93, 0.9, 2.55, 0.1, 0.06, 6.3, GOLD, { faceEmit: { '+x': 0.4 } });
  const CARD = [[250, 246, 232], [214, 232, 250], [250, 226, 190], [226, 246, 226]];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const z0 = 2.75 + c * 0.76, y0 = 1.1 + r * 0.42;
      leftPanel(z0, z0 + 0.62, y0, y0 + 0.34, CARD[(r + c) % 4], { bias: 1.5 });
      leftPanel(z0 + 0.06, z0 + 0.34, y0 + 0.2, y0 + 0.28, [90, 96, 120], { bias: 2 });
      leftPanel(z0 + 0.06, z0 + 0.5, y0 + 0.07, y0 + 0.12, [150, 156, 176], { bias: 2 });
      if ((r * 3 + c) % 3 === 0) leftPanel(z0 + 0.5, z0 + 0.58, y0 + 0.24, y0 + 0.32, GREEN, { emit: 0.8, bias: 2.2 });
    }
  }
  label({ text: 'WE ARE HIRING', x: -4.85, y: 2.98, z: 5.7, size: 0.2, color: GOLD, weight: 800, glow: true, spacing: 0.14 });
  // interview table on the right: interviewer and candidate face each other
  shadow(2.9, 6.9, 1.0, 1.3, 0.2);
  box(2.4, 0.72, 6.1, 1.0, 0.05, 1.7, WALNUT, { skip: ['-y'], bias: -0.8 });
  box(2.5, 0, 6.2, 0.06, 0.72, 0.06, [60, 52, 46], { skip: ['-y', '+y'] });
  box(3.3, 0, 6.2, 0.06, 0.72, 0.06, [60, 52, 46], { skip: ['-y', '+y'] });
  box(2.5, 0, 7.6, 0.06, 0.72, 0.06, [60, 52, 46], { skip: ['-y', '+y'] });
  box(3.3, 0, 7.6, 0.06, 0.72, 0.06, [60, 52, 46], { skip: ['-y', '+y'] });
  laptop(2.9, 0.77, 6.4, '+z', 0.34, { screen: SCREEN, maxd: 14 });
  box(3.0, 0.77, 7.2, 0.2, 0.012, 0.28, [240, 238, 228]); // the candidate's CV
  box(2.5, 0.77, 7.1, 0.07, 0.09, 0.07, [240, 240, 240]);
  model(chair, { double: true, x: 2.9, y: 0, z: 5.5, face: '+z', height: 1.0, lift: 22, tint: [1.1, 1.2, 1.5], maxd: 14 });
  model(chair, { double: true, x: 2.9, y: 0, z: 8.25, face: '-z', height: 1.0, lift: 22, tint: [1.3, 1.1, 0.9], maxd: 14 });
  label({ text: 'INTERVIEWS', x: 4.9, y: 2.45, z: 7.0, size: 0.12, color: GOLD, weight: 800, glow: true, spacing: 0.2 });
  // a welcome desk by the door
  box(2.2, 0.0, 1.5, 2.2, 0.95, 0.5, NAVY2, { skip: ['-y'] });
  box(2.1, 0.95, 1.45, 2.4, 0.05, 0.62, WOOD, { skip: ['-y'] });
  laptop(3.3, 1.0, 1.7, '-z', 0.32, { screen: SCREEN, maxd: 10 });
  plant(-1.6, 1.6); plant(1.6, 1.6);

  // ============================================================== 2. TRAINING
  // A classroom: two columns of trainee desks facing a screen on the right wall.
  const cols = [[0.85, 0.4], [2.65, 2.2]]; // [desk x, chair x]
  for (const [dx, cx] of cols) {
    for (const z of [10.8, 12.3, 13.8, 15.3]) {
      shadow(dx + 0.35, z + 0.4, 0.5, 0.7, 0.2);
      box(dx, 0.72, z, 0.7, 0.04, 1.1, WOOD, { skip: ['-y'], bias: -0.8 });
      for (const lx of [0.04, 0.62]) for (const lz of [0.04, 1.02]) box(dx + lx, 0, z + lz, 0.04, 0.72, 0.04, [70, 70, 76], { skip: ['-y', '+y'] });
      laptop(dx + 0.3, 0.76, z + 0.55, '-x', 0.3, { screen: SCREEN, maxd: 14 });
      model(chair, { double: true, x: cx, y: 0, z: z + 0.55, face: '+x', height: 1.0, lift: 22, tint: z > 12 ? [1.3, 1.1, 0.9] : [1.1, 1.2, 1.5], maxd: 14 });
    }
  }
  // the screen: a bar chart and course title
  box(4.94, 0.95, 10.6, 0.05, 1.7, 5.8, [18, 20, 26], { skip: ['+x', '-y'], bias: -3 });
  rightPanel(10.75, 16.25, 1.05, 2.55, [34, 62, 120], { emit: 0.85, bias: 0 });
  const bars = [0.5, 0.8, 0.62, 1.0, 0.86];
  bars.forEach((v, i) => rightPanel(11.0 + i * 0.52, 11.4 + i * 0.52, 1.1, 1.1 + 0.62 * v, i % 2 ? [242, 201, 76] : [120, 190, 255], { emit: 0.95, bias: 2 }));
  rightPanel(14.1, 16.0, 1.9, 2.0, [220, 230, 255], { emit: 0.95, bias: 2 });
  rightPanel(14.1, 15.5, 1.7, 1.78, [160, 190, 245], { emit: 0.95, bias: 2 });
  rightPanel(14.1, 15.2, 1.5, 1.58, [160, 190, 245], { emit: 0.95, bias: 2 });
  rightPanel(14.1, 14.6, 1.3, 1.38, GREEN, { emit: 0.95, bias: 2 });
  glow(4.8, 1.8, 13.5, 2.4, [150, 190, 255], 0.35, 2, 140);
  label({ text: 'HR TRAINING & CERTIFICATION', x: 4.88, y: 2.82, z: 13.5, size: 0.13, color: GOLD, weight: 800, glow: true, spacing: 0.14 });
  // trainer's lectern
  box(3.95, 0.0, 16.6, 0.5, 1.05, 0.5, WALNUT, { skip: ['-y'] });
  laptop(4.2, 1.06, 16.85, '-x', 0.26, { screen: SCREEN, maxd: 14 });
  air(4.99, 2.45, 11.6, '-x', 0.85);
  plant(-4.6, 9.2, 1.1);

  // ============================================ 3. POLICIES & HANDBOOKS
  // A tall bookcase of binders on the left wall.
  const BIND = [[170, 60, 70], [60, 100, 170], [222, 184, 84], [70, 140, 100], [230, 228, 220], [130, 90, 150], [40, 44, 60]];
  const shelfG = b.group(-4.6, 21, 4.2, 30);
  box(-4.97, 0, 17.8, 0.07, 2.3, 6.4, [92, 64, 44], { skip: ['-x', '-y'], bias: -3 });
  box(-4.97, 0, 17.8, 0.5, 0.1, 6.4, [74, 50, 34], { skip: ['-y'] });
  for (const zz of [17.8, 24.14]) box(-4.97, 0, zz, 0.5, 2.3, 0.06, [74, 50, 34]);
  for (let r = 0; r < 4; r++) {
    const y0 = 0.1 + r * 0.55;
    box(-4.95, y0 + 0.42, 17.8, 0.46, 0.04, 6.4, [74, 50, 34], { group: shelfG, skip: ['-y'] });
    for (let i = 0; i < 30; i++) {
      const z0 = 17.86 + i * 0.21;
      box(-4.9, y0 + 0.02, z0, 0.38, 0.34 + ((i + r) % 3) * 0.04, 0.17, BIND[(i * 3 + r * 2) % BIND.length], { group: shelfG, skip: ['-x', '-y', '+y'] });
    }
  }
  // gold spine-labels on a few binders
  for (let r = 0; r < 4; r++) for (let i = 2; i < 30; i += 5) {
    leftPanel(17.9 + i * 0.21, 17.9 + i * 0.21 + 0.1, 0.3 + r * 0.55, 0.38 + r * 0.55, GOLD, { emit: 0.35, bias: 0 });
  }
  box(-4.96, 2.3, 17.8, 0.5, 0.05, 6.4, [74, 50, 34], { skip: ['-y'] });
  label({ text: 'POLICIES & HANDBOOKS', x: -4.7, y: 2.62, z: 21, size: 0.15, color: GOLD, weight: 800, glow: true, spacing: 0.14 });
  label({ text: 'Employment contracts · Staff handbooks · Codes of conduct', x: -4.7, y: 2.84, z: 21, size: 0.07, color: [235, 230, 220], weight: 500, spacing: 0.05 });
  plant(-3.7, 17.2);

  // ===================================================== 4. PAYROLL & COMPLIANCE
  // A payroll desk on the right, with a compliance checklist on the wall above it.
  shadow(3.7, 21.1, 1.1, 0.7, 0.2); shadow(2.6, 21.1, 0.4, 0.4, 0.22);
  box(3.2, 0.72, 19.6, 1.1, 0.05, 2.4, WOOD, { skip: ['-y'], bias: -0.8 });
  for (const [lx, lz] of [[3.26, 19.66], [4.2, 19.66], [3.26, 21.9], [4.2, 21.9]]) box(lx, 0, lz, 0.05, 0.72, 0.05, [70, 70, 76], { skip: ['-y', '+y'] });
  laptop(3.7, 0.77, 20.5, '-x', 0.36, { screen: [110, 200, 150], maxd: 16 });
  box(3.55, 0.77, 21.3, 0.22, 0.03, 0.3, [240, 238, 228]); // payslips
  box(3.6, 0.8, 21.32, 0.22, 0.012, 0.3, [226, 232, 244]);
  box(3.95, 0.77, 19.9, 0.18, 0.05, 0.26, [60, 62, 70]); // calculator
  box(3.98, 0.82, 19.95, 0.12, 0.012, 0.06, [110, 220, 150], { emit: 0.9 });
  model(chair, { double: true, x: 2.55, y: 0, z: 20.8, face: '+x', height: 1.0, lift: 22, tint: [1.2, 1.15, 1.0], maxd: 16 });
  // checklist board on the right wall
  box(4.94, 1.0, 21.3, 0.05, 1.7, 3.8, [244, 242, 236], { skip: ['+x', '-y'], bias: -3 });
  rightPanel(21.35, 25.05, 2.5, 2.65, NAVY2, { bias: -2 });
  label({ text: 'COMPLIANCE CHECKLIST', x: 4.9, y: 2.58, z: 23.2, size: 0.09, color: GOLD, weight: 800, glow: true, spacing: 0.14 });
  const items = ['Pension & tax', 'Contracts signed', 'Leave records', 'Staff files', 'Payroll run'];
  items.forEach((_, i) => {
    const y0 = 2.28 - i * 0.28;
    rightPanel(21.5, 21.74, y0, y0 + 0.2, GREEN, { emit: 0.7, bias: 2 });
    rightPanel(21.85, 21.85 + 1.4 + (i % 3) * 0.4, y0 + 0.04, y0 + 0.14, [120, 126, 146], { bias: 2 });
  });
  label({ text: 'PAYROLL', x: 4.9, y: 1.12, z: 23.6, size: 0.1, color: [60, 66, 92], weight: 800, spacing: 0.2 });
  label({ text: '& STATUTORY COMPLIANCE', x: 4.9, y: 0.98, z: 23.6, size: 0.08, color: [60, 66, 92], weight: 700, spacing: 0.12 });
  air(4.99, 2.45, 19.0, '-x', 0.85);
  model(flowerPot, { double: true, x: 4.4, y: 0, z: 18.0, height: 1.2, maxd: 20 });
  model(wallFrame, { x: 4.975, y: 1.35, z: 18.9, face: '-x', width: 0.6, anchor: 'back', maxd: 18 });

  // ================================================= 5. PEOPLE & STRATEGY
  // An organisation chart on the back wall.
  const PART = [226, 219, 205];
  void PART;
  box(-1.4, 0.8, 29.92, 6.6, 2.05, 0.06, NAVY, { skip: ['+z', '-y'], bias: -4 });
  box(-1.46, 0.76, 29.9, 6.72, 0.05, 0.1, GOLD, { faceEmit: { '-z': 0.3 } });
  box(-1.46, 2.82, 29.9, 6.72, 0.05, 0.1, GOLD, { faceEmit: { '-z': 0.3 } });
  const node = (x, y, w, c, text) => {
    box(x - w / 2, y, 29.86, w, 0.34, 0.04, c, { faceEmit: { '-z': 0.55 }, bias: 1.5 });
    label({ text, x, y: y + 0.17, z: 29.84, size: 0.085, color: [20, 24, 36], weight: 800, spacing: 0.02 });
  };
  const line = (x0, y0, x1, y1) => box(Math.min(x0, x1) - 0.012, Math.min(y0, y1) - 0.012, 29.89, Math.abs(x1 - x0) + 0.024, Math.abs(y1 - y0) + 0.024, 0.01, [190, 200, 235], { emit: 0.7, bias: 0.5 });
  node(1.9, 2.3, 1.5, GOLD, 'HR DIRECTOR');
  line(1.9, 2.3, 1.9, 2.05); line(0.0, 2.05, 3.8, 2.05);
  const kids = [[0.0, 'RECRUITMENT'], [1.27, 'TRAINING'], [2.53, 'PAYROLL'], [3.8, 'COMPLIANCE']];
  kids.forEach(([x, t], i) => {
    line(x, 2.05, x, 1.85);
    node(x, 1.5, 1.12, [GREEN, [120, 190, 255], [250, 226, 190], [214, 200, 250]][i], t);
    line(x, 1.5, x, 1.3);
    node(x, 1.0, 1.12, [226, 230, 242], ['Talent', 'Learning', 'Benefits', 'Audits'][i]);
  });
  label({ text: 'PEOPLE. STRATEGY. IMPACT.', x: 1.9, y: 3.0, z: 29.86, size: 0.2, color: GOLD, weight: 800, glow: true, spacing: 0.12 });
  label({ text: 'Performance systems · HR audits · Workforce planning · Outsourced HR', x: 1.9, y: 2.72, z: 29.86, size: 0.075, color: [226, 224, 216], weight: 500, spacing: 0.05, glow: false });
  glow(1.9, 2.0, 29.5, 2.8, [255, 232, 180], 0.28, 3, 170);
  // a small round meeting table in front
  shadow(-2.6, 26.8, 1.0, 1.0, 0.2);
  box(-2.95, 0.0, 26.45, 0.7, 0.04, 0.7, [60, 64, 76], { skip: ['-y'] });
  box(-2.64, 0.04, 26.76, 0.08, 0.68, 0.08, [80, 84, 96], { skip: ['-y', '+y'] });
  box(-3.3, 0.72, 26.1, 1.4, 0.05, 1.4, WALNUT, { skip: ['-y'], bias: -0.8 });
  laptop(-2.6, 0.77, 26.5, '+z', 0.3, { screen: SCREEN, maxd: 18 });
  model(vaseFlowers, { double: true, x: -2.6, y: 0.77, z: 27.1, height: 0.36, maxd: 18 });
  model(chairLo, { double: true, x: -4.0, y: 0, z: 26.8, face: '+x', height: 0.95, lift: 25, tint: [1.1, 1.2, 1.5], maxd: 20 });
  model(chairLo, { double: true, x: -1.5, y: 0, z: 26.8, face: '-x', height: 0.95, lift: 25, tint: [1.3, 1.1, 0.9], maxd: 20 });
  plant(-4.5, 29.0, 1.2); plant(4.6, 29.0, 1.2);
  model(pictureFrame, { x: -4.975, y: 1.3, z: 27.6, face: '+x', width: 0.95, anchor: 'back', maxd: 22 });
  air(-4.99, 2.3, 24.5, '+x');

  return b;
}
