import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ==========================================================================
   PROCEDURAL MICRO-SOUND SYNTHESIZER (Zero External Audio Dependencies)
   ========================================================================== */
class TactileAudio {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq = 680, duration = 0.08, type = 'sine', gainVal = 0.035, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (_) {}
  }

  dispatch() {
    this.playTone(540, 0.09, 'triangle', 0.04, 880);
  }

  clamp() {
    this.playTone(240, 0.12, 'sawtooth', 0.025, 360);
  }

  alert() {
    this.playTone(460, 0.14, 'square', 0.028, 310);
  }

  complete() {
    this.playTone(660, 0.1, 'sine', 0.035, 990);
  }
}

/* ==========================================================================
   2D GRID A* PATHFINDING FOR DYNAMIC OBSTACLE AVOIDANCE
   ========================================================================== */
class FactoryNavigator {
  constructor() {
    this.minX = -17.6;
    this.maxX = 17.6;
    this.minZ = -10.4;
    this.maxZ = 10.4;
    this.cellSize = 0.8;
    this.cols = Math.round((this.maxX - this.minX) / this.cellSize);
    this.rows = Math.round((this.maxZ - this.minZ) / this.cellSize);
    this.staticRects = [];
    this.dynamicObstacles = []; // { id, x, z, radius, mesh }
  }

  addStaticBox(cx, cz, w, d, pad = 0.65) {
    this.staticRects.push({
      minX: cx - w / 2 - pad,
      maxX: cx + w / 2 + pad,
      minZ: cz - d / 2 - pad,
      maxZ: cz + d / 2 + pad,
    });
  }

  toGrid(x, z) {
    const c = Math.max(0, Math.min(this.cols - 1, Math.floor((x - this.minX) / this.cellSize)));
    const r = Math.max(0, Math.min(this.rows - 1, Math.floor((z - this.minZ) / this.cellSize)));
    return { c, r };
  }

  toWorld(c, r) {
    return {
      x: this.minX + (c + 0.5) * this.cellSize,
      z: this.minZ + (r + 0.5) * this.cellSize,
    };
  }

  isWalkableWorld(x, z, ignoreDynamic = false) {
    if (x < this.minX + 0.5 || x > this.maxX - 0.5 || z < this.minZ + 0.5 || z > this.maxZ - 0.5) {
      return false;
    }
    for (const b of this.staticRects) {
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return false;
    }
    if (!ignoreDynamic) {
      for (const ob of this.dynamicObstacles) {
        const dx = x - ob.x;
        const dz = z - ob.z;
        if (dx * dx + dz * dz < (ob.radius + 0.85) * (ob.radius + 0.85)) return false;
      }
    }
    return true;
  }

  isCellBlocked(c, r) {
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return true;
    const { x, z } = this.toWorld(c, r);
    return !this.isWalkableWorld(x, z, false);
  }

  findNearestFreeCell(startC, startR) {
    if (!this.isCellBlocked(startC, startR)) return { c: startC, r: startR };
    for (let rad = 1; rad <= 8; rad++) {
      for (let dc = -rad; dc <= rad; dc++) {
        for (let dr = -rad; dr <= rad; dr++) {
          const nc = startC + dc;
          const nr = startR + dr;
          if (!this.isCellBlocked(nc, nr)) return { c: nc, r: nr };
        }
      }
    }
    return { c: startC, r: startR };
  }

  findPath(sx, sz, tx, tz) {
    const sRaw = this.toGrid(sx, sz);
    const tRaw = this.toGrid(tx, tz);
    const s = this.findNearestFreeCell(sRaw.c, sRaw.r);
    const t = this.findNearestFreeCell(tRaw.c, tRaw.r);

    const key = (c, r) => r * this.cols + c;
    const open = [{ c: s.c, r: s.r, g: 0, f: Math.hypot(t.c - s.c, t.r - s.r) }];
    const cameFrom = new Map();
    const gScore = new Map([[key(s.c, s.r), 0]]);
    const closed = new Set();

    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414],
    ];

    let bestNode = s;
    let bestDist = Math.hypot(t.c - s.c, t.r - s.r);

    while (open.length > 0) {
      open.sort((a, b) => a.f - b.f);
      const curr = open.shift();
      const ck = key(curr.c, curr.r);
      if (closed.has(ck)) continue;
      closed.add(ck);

      const dRem = Math.hypot(t.c - curr.c, t.r - curr.r);
      if (dRem < bestDist) {
        bestDist = dRem;
        bestNode = curr;
      }

      if (curr.c === t.c && curr.r === t.r) {
        bestNode = curr;
        break;
      }

      for (const [dc, dr, cost] of dirs) {
        const nc = curr.c + dc;
        const nr = curr.r + dr;
        if (this.isCellBlocked(nc, nr)) continue;
        // Prevent corner cutting on diagonals
        if (dc !== 0 && dr !== 0) {
          if (this.isCellBlocked(curr.c + dc, curr.r) || this.isCellBlocked(curr.c, curr.r + dr)) {
            continue;
          }
        }
        const nk = key(nc, nr);
        if (closed.has(nk)) continue;

        const tentativeG = curr.g + cost;
        if (tentativeG < (gScore.get(nk) ?? Infinity)) {
          cameFrom.set(nk, curr);
          gScore.set(nk, tentativeG);
          const h = Math.hypot(t.c - nc, t.r - nr) * 1.05;
          open.push({ c: nc, r: nr, g: tentativeG, f: tentativeG + h });
        }
      }
    }

    const rawPts = [];
    let cur = bestNode;
    while (cur) {
      const wp = this.toWorld(cur.c, cur.r);
      rawPts.unshift(new THREE.Vector3(wp.x, 0.04, wp.z));
      cur = cameFrom.get(key(cur.c, cur.r));
    }

    if (rawPts.length === 0) {
      return [new THREE.Vector3(sx, 0.04, sz), new THREE.Vector3(tx, 0.04, tz)];
    }

    rawPts[0].set(sx, 0.04, sz);
    const endFree = this.toWorld(bestNode.c, bestNode.r);
    if (bestNode.c === tRaw.c && bestNode.r === tRaw.r) {
      rawPts[rawPts.length - 1].set(tx, 0.04, tz);
    } else {
      rawPts[rawPts.length - 1].set(endFree.x, 0.04, endFree.z);
    }

    // String-pulling line-of-sight simplification for clean industrial spline trajectories
    const simplified = [rawPts[0]];
    let anchor = 0;
    while (anchor < rawPts.length - 1) {
      let furthest = anchor + 1;
      for (let probe = rawPts.length - 1; probe > anchor + 1; probe--) {
        if (this.hasLineOfSight(rawPts[anchor], rawPts[probe])) {
          furthest = probe;
          break;
        }
      }
      simplified.push(rawPts[furthest]);
      anchor = furthest;
    }

    if (simplified.length === 1) {
      simplified.push(rawPts[rawPts.length - 1]);
    }
    return simplified;
  }

  hasLineOfSight(a, b) {
    const dist = a.distanceTo(b);
    const steps = Math.max(2, Math.ceil(dist / 0.35));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      if (!this.isWalkableWorld(x, z, false)) return false;
    }
    return true;
  }

  pathIntersectsObstacle(curvePoints, ob) {
    for (const p of curvePoints) {
      const dx = p.x - ob.x;
      const dz = p.z - ob.z;
      if (dx * dx + dz * dz < (ob.radius + 0.9) * (ob.radius + 0.9)) return true;
    }
    return false;
  }
}

/* ==========================================================================
   PROCEDURAL TEXTURES (Epoxy Workshop Floor + Sliver Can QR Tag)
   ========================================================================== */
function createFactoryFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');

  // Deep industrial epoxy slate base
  const grad = ctx.createRadialGradient(1024, 640, 120, 1024, 640, 1180);
  grad.addColorStop(0, '#181c26');
  grad.addColorStop(0.65, '#11141c');
  grad.addColorStop(1, '#0a0c10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle tile expansion joints
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.042)';
  ctx.lineWidth = 2;
  const step = 64;
  for (let x = 0; x <= canvas.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // World (-19..+19, -12..+12) -> Canvas helper
  const wx = (x) => ((x + 19) / 38) * canvas.width;
  const wz = (z) => ((z + 12) / 24) * canvas.height;

  // Main central safety corridor yellow lines (z = -2.4 and z = +2.4)
  ctx.strokeStyle = 'rgba(245, 178, 39, 0.65)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(wx(-16.5), wz(-2.45));
  ctx.lineTo(wx(15.5), wz(-2.45));
  ctx.moveTo(wx(-16.5), wz(2.45));
  ctx.lineTo(wx(15.5), wz(2.45));
  ctx.stroke();

  // Center dashed AMR guide line
  ctx.save();
  ctx.strokeStyle = 'rgba(91, 147, 245, 0.28)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 18]);
  ctx.beginPath();
  ctx.moveTo(wx(-15.5), wz(0));
  ctx.lineTo(wx(14.5), wz(0));
  ctx.stroke();
  ctx.restore();

  // Pedestrian / Human-Robot Co-working Zebra Crossing at x = -1.6
  ctx.fillStyle = 'rgba(245, 178, 39, 0.24)';
  for (let z = -2.1; z <= 2.0; z += 0.55) {
    ctx.fillRect(wx(-2.1), wz(z), wx(-1.1) - wx(-2.1), 14);
  }

  // Zone Boxes & Stencil Labels
  const drawZoneOutline = (x1, z1, x2, z2, label, sub) => {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(wx(x1), wz(z1), wx(x2) - wx(x1), wz(z2) - wz(z1));
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(label, wx(x1) + 18, wz(z2) - 34);
    ctx.fillStyle = 'rgba(165, 177, 196, 0.42)';
    ctx.font = '600 18px "PingFang SC", sans-serif';
    ctx.fillText(sub, wx(x1) + 18, wz(z2) - 12);
  };

  drawZoneOutline(-16.8, -9.8, -9.2, 9.6, 'ZONE A // INBOUND', '原棉卸货与立体缓存区');
  drawZoneOutline(-7.6, -9.8, 6.8, 9.6, 'ZONE B // SPINNING WORKSHOP', '半结构化纺纱车间 (梳棉·并条·细纱)');
  drawZoneOutline(8.2, -9.8, 16.8, 9.6, 'ZONE C // OUTBOUND DOCK', '成品立体库与自动装车月台');

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSliverCanTexture(code = '122') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Cream/ivory textured HDPE sliver can body
  ctx.fillStyle = '#e8e3d5';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle lower wear bands (authentic to real image32.png!)
  ctx.fillStyle = 'rgba(150, 138, 114, 0.24)';
  ctx.fillRect(0, 148, 512, 16);
  ctx.fillRect(0, 178, 512, 14);
  ctx.fillRect(0, 206, 512, 18);

  // White fiducial AprilTag / QR band near top
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 38, 512, 54);

  for (let i = 0; i < 4; i++) {
    const bx = 28 + i * 124;
    ctx.fillStyle = '#111827';
    ctx.fillRect(bx, 45, 40, 40);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx + 6, 51, 10, 10);
    ctx.fillRect(bx + 22, 65, 11, 11);
    ctx.fillRect(bx + 8, 69, 8, 8);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(code, bx + 48, 72);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ==========================================================================
   3D MESH BUILDERS: CARGO, MACHINES & "ONE BRAIN MULTI-FORM" ROBOTS
   ========================================================================== */
function buildSliverCanMesh(code = '122') {
  const group = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(0.34, 0.33, 1.06, 28);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: createSliverCanTexture(code),
    roughness: 0.48,
    metalness: 0.08,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.53;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Stainless steel top & bottom rims
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.22 });
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 12, 28), rimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 1.06;
  group.add(topRim);

  // Fluffy coiled white cotton sliver inside top
  const cotton = new THREE.Mesh(
    new THREE.CylinderGeometry(0.30, 0.30, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 })
  );
  cotton.position.y = 1.04;
  group.add(cotton);

  return group;
}

function buildBobbinTrolleyMesh() {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2b6cb0, roughness: 0.4, metalness: 0.55 });
  const yarnMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });

  // Base platform
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.72), steelMat);
  base.position.y = 0.14;
  base.castShadow = true;
  group.add(base);

  // Side uprights
  for (const sx of [-0.43, 0.43]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.88, 0.66), steelMat);
    post.position.set(sx, 0.58, 0);
    post.castShadow = true;
    group.add(post);
  }

  // Conical yarn bobbins (3x2x2 array)
  const coneGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.22, 14);
  for (let ly = 0; ly < 2; ly++) {
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -0.5; iz <= 0.5; iz += 1) {
        const cone = new THREE.Mesh(coneGeo, yarnMat);
        cone.position.set(ix * 0.24, 0.32 + ly * 0.34, iz * 0.24);
        cone.castShadow = true;
        group.add(cone);
      }
    }
  }
  return group;
}

function buildPalletMesh(variant = 'cotton') {
  const group = new THREE.Group();
  const palletMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55, metalness: 0.15 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.13, 1.05), palletMat);
  base.position.y = 0.065;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  if (variant === 'cotton') {
    const baleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4 });
    for (let i = 0; i < 2; i++) {
      const bale = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.44, 0.94), baleMat);
      bale.position.y = 0.35 + i * 0.45;
      bale.castShadow = true;
      group.add(bale);
    }
    for (const sx of [-0.3, 0.3]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.91, 0.96), strapMat);
      strap.position.set(sx, 0.58, 0);
      group.add(strap);
    }
  } else {
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xc89d6c, roughness: 0.72 });
    for (let y = 0; y < 2; y++) {
      for (let x = -0.26; x <= 0.26; x += 0.52) {
        for (let z = -0.23; z <= 0.23; z += 0.46) {
          const carton = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.40, 0.43), boxMat);
          carton.position.set(x, 0.33 + y * 0.41, z);
          carton.castShadow = true;
          group.add(carton);
        }
      }
    }
  }
  return group;
}

/* Robot 1: YZ-C100 具身条桶抱夹机器人 (Modelled after image29.png & image32.png) */
function buildSliverRobotMesh() {
  const root = new THREE.Group();

  const whiteArmor = new THREE.MeshStandardMaterial({ color: 0xeaeef5, roughness: 0.32, metalness: 0.25 });
  const darkChassis = new THREE.MeshStandardMaterial({ color: 0x151b26, roughness: 0.45, metalness: 0.55 });
  const silverClamp = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.28, metalness: 0.78 });
  const neonEmerald = new THREE.MeshBasicMaterial({ color: 0xff5a26 });

  // Base bumper skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.14, 1.12), darkChassis);
  skirt.position.set(0, 0.10, -0.1);
  skirt.castShadow = true;
  root.add(skirt);

  // Rear counterweight & compute cabinet (white sculpted shell + angled HMI touch panel)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.76), whiteArmor);
  body.position.set(0, 0.58, -0.26);
  body.castShadow = true;
  root.add(body);

  // Side yellow service panel accent (just like image37.png!)
  const sideAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.54, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xd99b16, roughness: 0.4 })
  );
  sideAccent.position.set(0, 0.46, -0.22);
  root.add(sideAccent);

  // Angled HMI screen on rear top
  const screen = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.04, 0.28),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
  );
  screen.position.set(0, 1.02, -0.36);
  screen.rotation.x = -0.35;
  root.add(screen);

  // Red E-stop button
  const estop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
  );
  estop.position.set(0.32, 1.03, -0.24);
  root.add(estop);

  // Vertical dual-rail black mast
  for (const mx of [-0.24, 0.24]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.62, 0.10), darkChassis);
    rail.position.set(mx, 0.92, 0.16);
    rail.castShadow = true;
    root.add(rail);
  }

  // Top LiDAR & RGB-D Vision Tower + Green Status Beacon
  const mastTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.14), darkChassis);
  mastTop.position.set(0, 1.72, 0.16);
  root.add(mastTop);

  const lidarPuck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.11, 20),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.2 })
  );
  lidarPuck.position.set(0, 1.83, 0.18);
  root.add(lidarPuck);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), neonEmerald);
  beacon.position.set(0, 1.96, 0.18);
  root.add(beacon);

  // Animated Carriage + Dual Curved C-Clamp Gripper Arms
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.12, 0.22);
  root.add(carriage);

  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.07), silverClamp);
  backPlate.position.set(0, 0.52, 0);
  carriage.add(backPlate);

  const leftJaw = new THREE.Group();
  leftJaw.position.set(-0.24, 0.50, 0.04);
  const rightJaw = new THREE.Group();
  rightJaw.position.set(0.24, 0.50, 0.04);

  const jawArmGeo = new THREE.BoxGeometry(0.06, 0.56, 0.48);
  const lMesh = new THREE.Mesh(jawArmGeo, silverClamp);
  lMesh.position.set(-0.08, 0, 0.22);
  leftJaw.add(lMesh);

  const rMesh = new THREE.Mesh(jawArmGeo, silverClamp);
  rMesh.position.set(0.08, 0, 0.22);
  rightJaw.add(rMesh);

  carriage.add(leftJaw, rightJaw);

  // Cargo mount point right between the C-clamps
  const cargoMount = new THREE.Group();
  cargoMount.position.set(0, 0.04, 0.36);
  carriage.add(cargoMount);

  // AI Vision Perception Cone (visible during sensing/clamping)
  const coneGeo = new THREE.ConeGeometry(0.85, 2.2, 24, 1, true);
  coneGeo.translate(0, -1.1, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const scanCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: 0x5b93f5,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  scanCone.position.set(0, 1.35, 0.25);
  root.add(scanCone);

  return {
    root,
    carriage,
    leftJaw,
    rightJaw,
    cargoMount,
    beacon,
    lidarPuck,
    scanCone,
    setGrip(openRatio, liftHeight) {
      // openRatio: 1 = open wide, 0 = clamped tight
      const angle = 0.04 + openRatio * 0.36;
      leftJaw.rotation.y = angle;
      rightJaw.rotation.y = -angle;
      carriage.position.y = 0.06 + liftHeight;
    },
  };
}

/* Robot 2: YZ-W200 双翼潜伏全向AMR (Modelled after image28.png & image39.png) */
function buildWingAmrMesh() {
  const root = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.2 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.75 });
  const cyanLed = new THREE.MeshBasicMaterial({ color: 0x60a5fa });

  // Sleek low-profile rectangular base with glowing corner LED strips
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 1.18), whiteMat);
  base.position.y = 0.14;
  base.castShadow = true;
  root.add(base);

  // Glowing corner LED strips
  for (const sx of [-0.45, 0.45]) {
    for (const sz of [-0.57, 0.57]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.12), cyanLed);
      led.position.set(sx * 0.92, 0.16, sz * 0.94);
      root.add(led);
    }
  }

  // Orange front charging contact plate (exact detail from image28.png!)
  const chargePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.08, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
  );
  chargePlate.position.set(0, 0.13, 0.59);
  root.add(chargePlate);

  // Rear vertical perception cabinet + top LiDAR mast
  const tower = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.88, 0.26), whiteMat);
  tower.position.set(0, 0.68, -0.40);
  tower.castShadow = true;
  root.add(tower);

  const sensorPole = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.36, 0.10), whiteMat);
  sensorPole.position.set(0, 1.28, -0.40);
  root.add(sensorPole);

  const lidarPuck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.1, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.2 })
  );
  lidarPuck.position.set(0, 1.48, -0.40);
  root.add(lidarPuck);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), cyanLed);
  beacon.position.set(0, 1.59, -0.40);
  root.add(beacon);

  // Dual articulated wing-paddles on turntable deck
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.25, 0.12);
  root.add(carriage);

  const leftJaw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.54), wingMat);
  leftJaw.position.set(-0.34, 0.28, 0);
  const rightJaw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.54), wingMat);
  rightJaw.position.set(0.34, 0.28, 0);
  carriage.add(leftJaw, rightJaw);

  const cargoMount = new THREE.Group();
  cargoMount.position.set(0, 0.02, 0.04);
  carriage.add(cargoMount);

  const coneGeo = new THREE.ConeGeometry(0.8, 2.0, 20, 1, true);
  coneGeo.translate(0, -1.0, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const scanCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  scanCone.position.set(0, 1.2, -0.2);
  root.add(scanCone);

  return {
    root,
    carriage,
    leftJaw,
    rightJaw,
    cargoMount,
    beacon,
    lidarPuck,
    scanCone,
    setGrip(openRatio, liftHeight) {
      leftJaw.position.x = -0.30 - openRatio * 0.16;
      rightJaw.position.x = 0.30 + openRatio * 0.16;
      carriage.position.y = 0.24 + liftHeight;
    },
  };
}

/* Robot 3: YZ-F300 Ⅲ类无人平衡重叉车 (Modelled after image27.png) */
function buildForkliftMesh() {
  const root = new THREE.Group();
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.34, metalness: 0.32 });
  const slateSteel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.68 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const greenBattery = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.5 });

  // Counterbalance crimson body
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.72, 1.38), crimsonMat);
  body.position.set(0, 0.52, -0.28);
  body.castShadow = true;
  root.add(body);

  // Side green lithium module (signature detail from image27.png!)
  for (const sx of [-0.55, 0.55]) {
    const bat = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.38), greenBattery);
    bat.position.set(sx, 0.36, -0.18);
    root.add(bat);
  }

  // 4 chunky industrial tires
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.54, 0.22], [0.54, 0.22], [-0.48, -0.74], [0.48, -0.74]]) {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(wx, 0.24, wz);
    wheel.castShadow = true;
    root.add(wheel);
  }

  // Overhead safety cage
  for (const [px, pz] of [[-0.46, 0.16], [0.46, 0.16], [-0.46, -0.82], [0.46, -0.82]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.06), slateSteel);
    post.position.set(px, 1.36, pz);
    root.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 1.08), slateSteel);
  roof.position.set(0, 1.90, -0.33);
  root.add(roof);

  // Top autonomous 3D LiDAR dome + amber/emerald beacon
  const lidarPuck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.12, 18),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.75, roughness: 0.2 })
  );
  lidarPuck.position.set(0, 2.0, -0.05);
  root.add(lidarPuck);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
  beacon.position.set(0, 2.12, -0.05);
  root.add(beacon);

  // Heavy Front Dual Mast
  for (const mx of [-0.34, 0.34]) {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.05, 0.12), slateSteel);
    mast.position.set(mx, 1.08, 0.48);
    mast.castShadow = true;
    root.add(mast);
  }

  // Animated Fork Carriage
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.08, 0.56);
  root.add(carriage);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.06), slateSteel);
  backrest.position.set(0, 0.32, 0);
  carriage.add(backrest);

  for (const fx of [-0.28, 0.28]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.96), slateSteel);
    fork.position.set(fx, 0.05, 0.48);
    fork.castShadow = true;
    carriage.add(fork);
  }

  const cargoMount = new THREE.Group();
  cargoMount.position.set(0, 0.08, 0.52);
  carriage.add(cargoMount);

  const coneGeo = new THREE.ConeGeometry(0.95, 2.5, 22, 1, true);
  coneGeo.translate(0, -1.25, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const scanCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  scanCone.position.set(0, 1.85, 0.35);
  root.add(scanCone);

  return {
    root,
    carriage,
    cargoMount,
    beacon,
    lidarPuck,
    scanCone,
    setGrip(_openRatio, liftHeight) {
      carriage.position.y = 0.04 + liftHeight * 1.35;
    },
  };
}

/* ==========================================================================
   MAIN 3D FACTORY DIGITAL TWIN CONTROLLER
   ========================================================================== */
export class VirtualTextileFactory {
  constructor(options) {
    this.container = options.container;
    this.labelsLayer = options.labelsLayer;
    this.onStateChange = options.onStateChange || (() => {});
    this.onEventLog = options.onEventLog || (() => {});
    this.onToast = options.onToast || (() => {});

    this.sfx = new TactileAudio();
    this.nav = new FactoryNavigator();

    this.completedTasks = 128;
    this.replanCount = 0;
    this.swarmAuto = true;
    this.obstaclePlacementMode = false;
    this.selectedRobotId = 'YZ-C100';
    this.cameraMode = 'overview'; // overview | workshop | chase | top
    this.leftDragMode = 'rotate'; // rotate | pan
    this.isTheater = false;
    this.isOrbitDragging = false;
    this.draggingRobot = null;
    this.dragSnapStationId = null;
    this.dragFloorTarget = null;
    this.lastChasePos = null;
    this.hoverRafPending = false;

    this.stations = new Map();
    this.robots = [];
    this.spatialLabels = [];
    this.pulseRings = [];
    this.clock = new THREE.Clock();

    this.pointer = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };

    this.initScene();
    this.buildEnvironment();
    this.buildFleet();
    this.bindEvents();
    this.animate();

    // Kick off coordinated initial factory demo after 600ms
    setTimeout(() => {
      this.triggerAutoCycle();
    }, 550);
  }

  initScene() {
    const w = this.container.clientWidth || 1200;
    const h = this.container.clientHeight || 680;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0c10);
    this.scene.fog = new THREE.FogExp2(0x0a0c10, 0.0135);

    const isNarrow = w < 680;
    this.camera = new THREE.PerspectiveCamera(isNarrow ? 40 : 36, w / h, 0.5, 165);
    this.camera.position.set(0, isNarrow ? 27.5 : 30.5, isNarrow ? 36.5 : 40.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.32;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.rotateSpeed = 0.95;
    this.controls.panSpeed = 1.28;
    this.controls.screenSpacePanning = false;
    this.controls.enableZoom = false;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 54;
    this.controls.target.set(0, 0.2, 0.4);

    this.controls.addEventListener('start', () => {
      this.isOrbitDragging = true;
      this.container.classList.add('is-dragging');
      if (this.hoverRing) this.hoverRing.material.opacity = 0;
      if (window.gsap) {
        window.gsap.killTweensOf(this.camera.position);
        window.gsap.killTweensOf(this.controls.target);
      }
    });

    this.controls.addEventListener('end', () => {
      this.isOrbitDragging = false;
      this.container.classList.remove('is-dragging');
    });

    // Balanced Industrial Lighting
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x1e293b, 1.38);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.05);
    keyLight.position.set(14, 26, 16);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 56;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x7aa2f7, 0.38);
    rimCyan.position.set(-18, 12, -12);
    this.scene.add(rimCyan);

    const dockWarm = new THREE.PointLight(0xffb020, 0.9, 18);
    dockWarm.position.set(13.8, 5.2, 5.0);
    this.scene.add(dockWarm);
  }

  buildEnvironment() {
    // 1. Epoxy Factory Floor
    const floorGeo = new THREE.PlaneGeometry(38, 24);
    const floorMat = new THREE.MeshStandardMaterial({
      map: createFactoryFloorTexture(),
      roughness: 0.44,
      metalness: 0.22,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    // Subtle outer perimeter curb
    const borderFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(38.1, 0.12, 24.1)),
      new THREE.LineBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0.22 })
    );
    borderFrame.position.y = 0.06;
    this.scene.add(borderFrame);

    // 2. ZONE A: Raw Cotton Storage Rack (-13.6, -7.2)
    this.buildStorageRack(-13.4, -7.2, 'cotton');
    this.nav.addStaticBox(-13.4, -7.2, 4.8, 2.2);

    // Decorative inbound bale stack at (-15.4, 7.6)
    const inboundStack = buildPalletMesh('cotton');
    inboundStack.position.set(-15.3, 0, 7.6);
    this.scene.add(inboundStack);
    this.nav.addStaticBox(-15.3, 7.6, 1.3, 1.2);

    // 3. ZONE B: Spinning Workshop Machines (Carding, Drawing, Vortex Spinning)
    this.buildCardingMachine(-4.6, -7.2);
    this.nav.addStaticBox(-4.6, -7.2, 4.5, 2.4);

    this.buildDrawingMachine(2.2, -7.2);
    this.nav.addStaticBox(2.2, -7.2, 4.5, 2.4);

    this.buildVortexSpinningMachine(2.2, 7.3);
    this.nav.addStaticBox(2.2, 7.3, 5.4, 2.3);

    // Decorative Sliver Cans in semi-structured buffer (-6.2..-3.6, +7.2)
    const canCoords = [
      [-6.1, 7.1, '108'],
      [-5.2, 7.4, '115'],
      [-4.2, 7.0, '126'],
      [-3.3, 7.3, '094'],
    ];
    for (const [cx, cz, code] of canCoords) {
      const can = buildSliverCanMesh(code);
      can.position.set(cx, 0, cz);
      can.rotation.y = (cx * 1.7) % 3.14;
      this.scene.add(can);
    }
    this.nav.addStaticBox(-4.7, 7.2, 3.8, 1.4);

    // 4. ZONE C: Finished Yarn High-Bay Rack (+11.2, -7.2) & Outbound Freight Truck (+15.4, +5.0)
    this.buildStorageRack(11.2, -7.2, 'carton');
    this.nav.addStaticBox(11.2, -7.2, 4.8, 2.2);

    this.buildOutboundTruck(15.5, 5.0);
    this.nav.addStaticBox(15.5, 5.0, 3.6, 2.8);

    // 5. Interactive Dispatch Stations (Clickable 3D Pads + Floating Spatial Pins)
    const stationDefs = [
      { id: 'A1', name: '来料卸货台', zone: '原料区', x: -13.6, z: 4.8, cargoType: 'cotton' },
      { id: 'A2', name: '原料立体库位', zone: '原料区', x: -12.2, z: -4.2, cargoType: 'cotton' },
      { id: 'B1', name: '梳棉机出桶位', zone: '纺纱车间', x: -4.6, z: -4.2, cargoType: 'sliver' },
      { id: 'B2', name: '并条机喂入位', zone: '纺纱车间', x: 2.2, z: -4.2, cargoType: 'sliver' },
      { id: 'B4', name: '条桶非标暂存岛', zone: '纺纱车间', x: -4.6, z: 4.4, cargoType: 'trolley' },
      { id: 'B3', name: '涡流纺落纱位', zone: '纺纱车间', x: 2.2, z: 4.4, cargoType: 'trolley' },
      { id: 'C1', name: '成品纱箱库位', zone: '成品区', x: 11.0, z: -4.2, cargoType: 'carton' },
      { id: 'C2', name: '出库装车月台', zone: '月台区', x: 12.4, z: 5.0, cargoType: 'carton' },
    ];

    for (const def of stationDefs) {
      this.createStationPad(def);
    }

    // Hover target ring on floor
    const hoverGeo = new THREE.RingGeometry(0.42, 0.56, 32);
    hoverGeo.rotateX(-Math.PI / 2);
    this.hoverRing = new THREE.Mesh(
      hoverGeo,
      new THREE.MeshBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    this.hoverRing.position.y = 0.03;
    this.scene.add(this.hoverRing);

    // Direct Robot Drag-to-Command Tactical Beam & Target Reticle
    const dragLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.25, 0),
      new THREE.Vector3(0, 0.25, 0),
    ]);
    this.dragCommandLine = new THREE.Line(
      dragLineGeo,
      new THREE.LineBasicMaterial({ color: 0xff5a26, transparent: true, opacity: 0.95 })
    );
    this.dragCommandLine.visible = false;
    this.scene.add(this.dragCommandLine);

    const reticleGeo = new THREE.RingGeometry(0.55, 0.78, 36);
    reticleGeo.rotateX(-Math.PI / 2);
    this.dragTargetReticle = new THREE.Mesh(
      reticleGeo,
      new THREE.MeshBasicMaterial({ color: 0xff5a26, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    this.dragTargetReticle.position.y = 0.05;
    this.dragTargetReticle.visible = false;
    this.scene.add(this.dragTargetReticle);
  }

  buildStorageRack(cx, cz, variant) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    const uprightMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45, metalness: 0.6 });
    const beamMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42, metalness: 0.45 });

    for (const ux of [-2.2, -0.75, 0.75, 2.2]) {
      for (const uz of [-0.9, 0.9]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.6, 0.1), uprightMat);
        post.position.set(ux, 1.8, uz);
        post.castShadow = true;
        group.add(post);
      }
    }

    for (const by of [0.18, 1.45, 2.72]) {
      for (const bz of [-0.9, 0.9]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.09, 0.08), beamMat);
        beam.position.set(0, by, bz);
        group.add(beam);
      }
      for (const px of [-1.48, 0, 1.48]) {
        if (by === 2.72 && px === 0) continue;
        const p = buildPalletMesh(variant);
        p.scale.setScalar(0.88);
        p.position.set(px, by + 0.04, 0);
        group.add(p);
      }
    }
    this.scene.add(group);
  }

  /* Authentic Green Textile Carding Machine (梳棉机 — inspired by image37.png!) */
  buildCardingMachine(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    const greenHousing = new THREE.MeshStandardMaterial({ color: 0x28303f, roughness: 0.38, metalness: 0.48 });
    const brushedMetal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.72 });

    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.95, 2.0), greenHousing);
    mainBody.position.y = 0.98;
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    group.add(mainBody);

    const drumHood = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 3.8, 24), greenHousing);
    drumHood.rotation.z = Math.PI / 2;
    drumHood.position.set(0, 1.85, -0.1);
    group.add(drumHood);

    // Coiler head + inclined steel ramp in front
    for (const sx of [-1.1, 1.1]) {
      const coiler = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.45, 20), brushedMetal);
      coiler.position.set(sx, 0.75, 1.12);
      group.add(coiler);

      const can = buildSliverCanMesh('122');
      can.position.set(sx, 0, 1.12);
      group.add(can);
    }

    // Status signal tower
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.28, 14),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa })
    );
    beacon.position.set(1.75, 2.52, 0.6);
    group.add(beacon);

    this.scene.add(group);
  }

  /* Drawing Frame Machine (并条机) */
  buildDrawingMachine(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    const slateHousing = new THREE.MeshStandardMaterial({ color: 0x263548, roughness: 0.38, metalness: 0.48 });
    const tealTrim = new THREE.MeshStandardMaterial({ color: 0x3b4b66, roughness: 0.35, metalness: 0.5 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.1, 1.65, 1.85), slateHousing);
    body.position.y = 0.83;
    body.castShadow = true;
    group.add(body);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.14, 0.22, 1.89), tealTrim);
    trim.position.y = 1.54;
    group.add(trim);

    // Sliver guide overhead creel
    const creel = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.08, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.2 })
    );
    creel.position.set(0, 2.2, 0.25);
    group.add(creel);

    this.scene.add(group);
  }

  /* Vortex Spinning Machine (涡流纺/细纱机) */
  buildVortexSpinningMachine(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.55 });
    const panelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.32, metalness: 0.25 });

    const core = new THREE.Mesh(new THREE.BoxGeometry(5.1, 1.85, 1.9), frameMat);
    core.position.y = 0.93;
    core.castShadow = true;
    group.add(core);

    // Glowing spindle status strip along front face
    for (let sx = -2.1; sx <= 2.1; sx += 0.42) {
      const unit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.1, 0.12), panelMat);
      unit.position.set(sx, 0.98, -0.96);
      group.add(unit);

      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.05, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x60a5fa })
      );
      led.position.set(sx, 1.62, -0.98);
      group.add(led);
    }
    this.scene.add(group);
  }

  /* Outbound Heavy Box Truck at Loading Dock */
  buildOutboundTruck(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const trailerMat = new THREE.MeshStandardMaterial({ color: 0xdbe4f0, roughness: 0.38, metalness: 0.35 });
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.6 });
    const dockBumperMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });

    // Open-back container walls (facing -X toward warehouse floor)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 2.3), cabMat);
    floor.position.set(-0.2, 0.55, 0);
    group.add(floor);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 2.3), trailerMat);
    roof.position.set(-0.2, 2.55, 0);
    group.add(roof);

    for (const sz of [-1.1, 1.1]) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 0.08), trailerMat);
      wall.position.set(-0.2, 1.55, sz);
      wall.castShadow = true;
      group.add(wall);
    }

    // Truck cab at +X
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 2.15), cabMat);
    cab.position.set(1.85, 1.25, 0);
    cab.castShadow = true;
    group.add(cab);

    // Yellow safety bollards flanking dock entrance
    for (const bz of [-1.35, 1.35]) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.95, 14), dockBumperMat);
      bollard.position.set(-1.72, 0.48, bz);
      group.add(bollard);
    }

    // Loading ramp lip
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 2.1), dockBumperMat);
    ramp.position.set(-1.95, 0.07, 0);
    ramp.rotation.z = 0.12;
    group.add(ramp);

    this.scene.add(group);
  }

  createStationPad(def) {
    const group = new THREE.Group();
    group.position.set(def.x, 0.015, def.z);

    const padGeo = new THREE.PlaneGeometry(1.65, 1.65);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshBasicMaterial({
      color: 0x5b93f5,
      transparent: true,
      opacity: 0.11,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.userData = { stationId: def.id };
    group.add(pad);

    const border = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.84, 0.02, -0.84),
        new THREE.Vector3(0.84, 0.02, -0.84),
        new THREE.Vector3(0.84, 0.02, 0.84),
        new THREE.Vector3(-0.84, 0.02, 0.84),
      ]),
      new THREE.LineBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0.48 })
    );
    group.add(border);

    // Waiting cargo visual at source stations
    let cargoProp = null;
    if (['A1', 'B1', 'B4', 'C1'].includes(def.id)) {
      cargoProp = this.createCargoByType(def.cargoType);
      cargoProp.position.set(0, 0, 0);
      if (def.id === 'B1' || def.id === 'B4') {
        // Slight semi-structured offset/angle to highlight Embodied AI!
        cargoProp.rotation.y = 0.42;
      }
      group.add(cargoProp);
    }

    this.scene.add(group);

    // Floating HTML spatial badge (pointer-events: none so it NEVER blocks 3D dragging!)
    const shortMap = { A1: '卸货', A2: '原料', B1: '梳棉', B2: '并条', B3: '细纱', B4: '暂存', C1: '成品', C2: '装车' };
    const el = document.createElement('div');
    el.className = 'spatial-pin';
    el.innerHTML = `<span class="pin-code">${def.id}</span><span class="pin-full">${def.name}</span><span class="pin-short">${shortMap[def.id] || def.name}</span>`;
    this.labelsLayer.appendChild(el);

    const stationObj = {
      ...def,
      group,
      pad,
      border,
      cargoProp,
      pinEl: el,
      screenX: -999,
      screenY: -999,
      worldAnchor: new THREE.Vector3(def.x, 1.55, def.z),
    };
    this.stations.set(def.id, stationObj);
    this.spatialLabels.push(stationObj);
  }

  createCargoByType(type) {
    if (type === 'sliver') return buildSliverCanMesh('122');
    if (type === 'trolley') return buildBobbinTrolleyMesh();
    if (type === 'cotton') return buildPalletMesh('cotton');
    return buildPalletMesh('carton');
  }

  buildFleet() {
    const specs = [
      {
        id: 'YZ-C100',
        name: '具身条桶抱夹机器人',
        role: '梳棉/并条 半结构化转运',
        speed: 3.7,
        cargoType: 'sliver',
        startX: -4.6,
        startZ: -1.1,
        builder: buildSliverRobotMesh,
      },
      {
        id: 'YZ-W200',
        name: '双翼潜伏全向AMR',
        role: '细纱/涡流纺 纱管柔性配送',
        speed: 4.1,
        cargoType: 'trolley',
        startX: -1.4,
        startZ: 1.4,
        builder: buildWingAmrMesh,
      },
      {
        id: 'YZ-F300',
        name: 'Ⅲ类无人平衡重叉车',
        role: '原棉入库 / 成品自动装车',
        speed: 3.4,
        cargoType: 'cotton',
        startX: -9.6,
        startZ: 0.2,
        builder: buildForkliftMesh,
      },
    ];

    for (const sp of specs) {
      const rig = sp.builder();
      rig.root.position.set(sp.startX, 0, sp.startZ);
      rig.root.userData = { robotId: sp.id };
      rig.root.traverse((child) => {
        if (child.isMesh) child.userData.robotId = sp.id;
      });
      rig.setGrip(0.85, 0);

      // Glowing selection halo under robot
      const haloGeo = new THREE.RingGeometry(0.76, 0.92, 36);
      haloGeo.rotateX(-Math.PI / 2);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xff5a26,
        transparent: true,
        opacity: sp.id === this.selectedRobotId ? 0.90 : 0.0,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.03;
      rig.root.add(halo);

      this.scene.add(rig.root);

      const robot = {
        ...sp,
        rig,
        halo,
        state: 'IDLE', // IDLE | SENSING | MOVING | CLAMPING | UNLOADING
        aiStage: 1,    // 1:实时感知 2:逻辑推理 3:自主决策 4:独立执行
        statusText: '待命 · 实时环境感知中',
        battery: sp.id === 'YZ-C100' ? 96 : sp.id === 'YZ-W200' ? 92 : 89,
        carryingMesh: null,
        queue: [],
        activeCurve: null,
        curvePoints: [],
        curveLength: 0,
        travelDist: 0,
        pathLine: null,
        actionTimer: 0,
        actionDuration: 0.9,
        targetStationId: null,
      };
      this.robots.push(robot);
    }

    this.emitHudState();
  }

  /* ==========================================================================
     ROBOT DISPATCH, MISSIONS & DYNAMIC OBSTACLE AVOIDANCE
     ========================================================================== */
  selectRobot(robotId) {
    this.selectedRobotId = robotId;
    for (const r of this.robots) {
      r.halo.material.opacity = r.id === robotId ? 0.88 : 0.0;
    }
    this.sfx.playTone(620, 0.06, 'sine', 0.025);
    this.emitHudState();
  }

  getSelectedRobot() {
    return this.robots.find((r) => r.id === this.selectedRobotId) || this.robots[0];
  }

  runPresetMission(missionKey) {
    this.sfx.dispatch();
    if (missionKey === 'inbound') {
      this.selectRobot('YZ-F300');
      this.assignTransportJob('YZ-F300', 'A1', 'A2', 'cotton', '原棉托盘卸货入库');
    } else if (missionKey === 'sliver') {
      this.selectRobot('YZ-C100');
      this.assignTransportJob('YZ-C100', 'B1', 'B2', 'sliver', '梳棉→并条 条桶转运');
    } else if (missionKey === 'bobbin') {
      this.selectRobot('YZ-W200');
      this.assignTransportJob('YZ-W200', 'B4', 'B3', 'trolley', '细纱纱管车柔性配送');
    } else if (missionKey === 'outbound') {
      this.selectRobot('YZ-F300');
      this.assignTransportJob('YZ-F300', 'C1', 'C2', 'carton', '成品纱箱自动装车');
    }
  }

  assignTransportJob(robotId, fromId, toId, cargoType, label) {
    const robot = this.robots.find((r) => r.id === robotId);
    const fromSt = this.stations.get(fromId);
    const toSt = this.stations.get(toId);
    if (!robot || !fromSt || !toSt) return;

    // Clear any existing carried mesh cleanly if interrupted mid-task
    if (robot.carryingMesh) {
      robot.rig.cargoMount.remove(robot.carryingMesh);
      robot.carryingMesh = null;
    }

    robot.queue = [
      { type: 'GOTO', x: fromSt.x, z: fromSt.z + (fromSt.z < 0 ? 1.05 : -1.05), lookX: fromSt.x, lookZ: fromSt.z, stationId: fromId, desc: `前往 ${fromId} ${fromSt.name}` },
      { type: 'PICKUP', stationId: fromId, cargoType, desc: `视觉对位抱夹 · ${fromSt.name}` },
      { type: 'GOTO', x: toSt.x, z: toSt.z + (toSt.z < 0 ? 1.05 : -1.05), lookX: toSt.x, lookZ: toSt.z, stationId: toId, desc: `转运至 ${toId} ${toSt.name}` },
      { type: 'DROPOFF', stationId: toId, cargoType, label, desc: `精准落位 · ${toSt.name}` },
    ];

    this.logEvent(`${robot.id} 接收指令：${label} (${fromId} → ${toId})`);
    this.onToast(`⚡ 已指派 ${robot.id} 执行「${label}」`);
    this.advanceRobotQueue(robot);
  }

  commandSelectedRobotToStation(stationId) {
    const st = this.stations.get(stationId);
    if (!st) return;
    const robot = this.getSelectedRobot();
    this.swarmAuto = false;
    this.sfx.dispatch();

    // Smart Context Dispatch: if clicking a source station, pair with natural downstream target!
    const smartPairs = {
      A1: ['A1', 'A2', 'cotton', '原棉入库转运'],
      A2: ['A1', 'A2', 'cotton', '原料缓存补库'],
      B1: ['B1', 'B2', 'sliver', '条桶自主抱夹转运'],
      B2: ['B1', 'B2', 'sliver', '并条机喂入补桶'],
      B4: ['B4', 'B3', 'trolley', '纱管周转车配送'],
      B3: ['B4', 'B3', 'trolley', '涡流纺落纱对接'],
      C1: ['C1', 'C2', 'carton', '成品出库转运'],
      C2: ['C1', 'C2', 'carton', '月台自动装车'],
    };

    if (smartPairs[stationId] && !robot.carryingMesh) {
      const [src, dst, cType, title] = smartPairs[stationId];
      if (stationId === src) {
        this.assignTransportJob(robot.id, src, dst, cType, title);
        return;
      }
    }

    const approachZ = st.z + (st.z < 0 ? 1.05 : -1.05);
    robot.queue = [
      {
        type: 'GOTO',
        x: st.x,
        z: approachZ,
        lookX: st.x,
        lookZ: st.z,
        stationId,
        desc: `前往工位 ${st.id} ${st.name}`,
      },
    ];
    if (robot.carryingMesh) {
      robot.queue.push({
        type: 'DROPOFF',
        stationId,
        cargoType: robot.cargoType,
        label: `定点卸料 → ${st.name}`,
        desc: `卸载物料至 ${st.name}`,
      });
    } else {
      robot.queue.push({
        type: 'PICKUP',
        stationId,
        cargoType: st.cargoType,
        desc: `具身视觉采样 · ${st.name}`,
      });
    }

    this.logEvent(`手动指派 ${robot.id} → [${st.id} ${st.name}]`);
    this.onToast(`🎯 ${robot.id} 已锁定目标工位：${st.id} ${st.name}`);
    this.advanceRobotQueue(robot);
  }

  commandSelectedRobotToPoint(wx, wz) {
    if (!this.nav.isWalkableWorld(wx, wz, false)) {
      this.onToast('⚠️ 该位置为设备安全禁区，请点击通道或工位', true);
      return;
    }
    const robot = this.getSelectedRobot();
    this.swarmAuto = false;
    this.sfx.dispatch();
    this.spawnFloorPulse(wx, wz, 0xff5a26);

    robot.queue = [
      {
        type: 'GOTO',
        x: wx,
        z: wz,
        lookX: wx,
        lookZ: wz,
        stationId: null,
        desc: `自主巡航至坐标 (${wx.toFixed(1)}, ${wz.toFixed(1)})`,
      },
    ];
    this.logEvent(`${robot.id} 自主路径规划 → 坐标 (${wx.toFixed(1)}, ${wz.toFixed(1)})`);
    this.onToast(`🧭 ${robot.id} 正在前往指定场地位置`);
    this.advanceRobotQueue(robot);
  }

  advanceRobotQueue(robot) {
    if (!robot.queue || robot.queue.length === 0) {
      robot.state = 'IDLE';
      robot.aiStage = 1;
      robot.statusText = '待命 · 实时环境感知中';
      robot.targetStationId = null;
      robot.rig.scanCone.material.opacity = 0;
      this.clearRobotPathLine(robot);
      this.emitHudState();
      return;
    }

    const step = robot.queue[0];
    robot.targetStationId = step.stationId || null;

    if (step.type === 'GOTO') {
      this.planRobotTrajectory(robot, step.x, step.z, false);
      robot.state = 'MOVING';
      robot.aiStage = 3; // 自主决策 / 路径执行
      robot.statusText = step.desc;
      robot.rig.scanCone.material.opacity = 0.07;
    } else if (step.type === 'PICKUP') {
      robot.state = 'CLAMPING';
      robot.aiStage = 2; // 逻辑推理 + 视觉对位
      robot.statusText = step.desc;
      robot.actionTimer = 0;
      robot.actionDuration = 1.05;
      robot.rig.scanCone.material.opacity = 0.22;
      this.sfx.clamp();
    } else if (step.type === 'DROPOFF') {
      robot.state = 'UNLOADING';
      robot.aiStage = 4; // 独立执行闭环
      robot.statusText = step.desc;
      robot.actionTimer = 0;
      robot.actionDuration = 0.95;
      robot.rig.scanCone.material.opacity = 0.16;
      this.sfx.clamp();
    }
    this.emitHudState();
  }

  planRobotTrajectory(robot, tx, tz, isReplan = false) {
    const sx = robot.rig.root.position.x;
    const sz = robot.rig.root.position.z;
    const waypoints = this.nav.findPath(sx, sz, tx, tz);

    if (waypoints.length < 2) {
      waypoints.push(new THREE.Vector3(tx, 0.04, tz));
    }

    const curve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.22);
    robot.activeCurve = curve;
    robot.curveLength = Math.max(0.01, curve.getLength());
    robot.travelDist = 0;
    robot.curvePoints = curve.getSpacedPoints(Math.max(16, Math.ceil(robot.curveLength * 4)));

    this.drawRobotPathLine(robot, isReplan ? 0xf59e0b : 0xff5a26);
  }

  drawRobotPathLine(robot, hexColor = 0xff5a26) {
    this.clearRobotPathLine(robot);
    if (!robot.activeCurve) return;
    const tubeGeo = new THREE.TubeGeometry(robot.activeCurve, Math.max(20, Math.ceil(robot.curveLength * 5)), 0.055, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: hexColor,
      transparent: true,
      opacity: 0.78,
    });
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.scene.add(mesh);
    robot.pathLine = mesh;
  }

  clearRobotPathLine(robot) {
    if (robot.pathLine) {
      this.scene.remove(robot.pathLine);
      robot.pathLine.geometry.dispose();
      robot.pathLine.material.dispose();
      robot.pathLine = null;
    }
  }

  /* Interactive Obstacle Drop: Proves Real-Time Embodied AI Re-planning! */
  dropDynamicObstacle(customPos = null) {
    if (this.nav.dynamicObstacles.length >= 5) {
      // Remove oldest obstacle so floor stays clean
      const oldest = this.nav.dynamicObstacles.shift();
      this.scene.remove(oldest.mesh);
    }

    let ox = 0;
    let oz = 0;

    if (customPos) {
      ox = customPos.x;
      oz = customPos.z;
    } else {
      // Place directly ahead of a currently moving robot so user immediately sees AI avoidance!
      const movingRobot = this.robots.find((r) => r.state === 'MOVING' && r.activeCurve) || this.getSelectedRobot();
      if (movingRobot.state === 'MOVING' && movingRobot.activeCurve) {
        const aheadT = Math.min(0.82, (movingRobot.travelDist + 3.0) / movingRobot.curveLength);
        const pt = movingRobot.activeCurve.getPointAt(aheadT);
        ox = pt.x;
        oz = pt.z;
      } else {
        ox = -1.5 + (Math.random() - 0.5) * 4.0;
        oz = (Math.random() - 0.5) * 1.8;
      }
    }

    if (!this.nav.isWalkableWorld(ox, oz, true)) {
      ox = -1.6;
      oz = 0.0;
    }

    const obGroup = new THREE.Group();
    obGroup.position.set(ox, 0, oz);

    // High-visibility safety barrier + temporary material crate
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.72, 0.86),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.2 })
    );
    crate.position.y = 0.36;
    crate.castShadow = true;
    obGroup.add(crate);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.56, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    cone.position.set(0, 0.98, 0);
    obGroup.add(cone);

    const warnRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 0.9, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    warnRing.position.y = 0.03;
    obGroup.add(warnRing);

    this.scene.add(obGroup);
    const obEntry = { id: Date.now(), x: ox, z: oz, radius: 0.65, mesh: obGroup };
    this.nav.dynamicObstacles.push(obEntry);
    this.spawnFloorPulse(ox, oz, 0xffb020);
    this.sfx.alert();

    // Check every moving robot and immediately trigger Embodied AI Re-planning!
    let replannedAny = false;
    for (const r of this.robots) {
      if (r.state === 'MOVING' && r.queue.length > 0 && this.nav.pathIntersectsObstacle(r.curvePoints, obEntry)) {
        const goal = r.queue[0];
        r.aiStage = 1; // Flash sensing -> replan
        this.planRobotTrajectory(r, goal.x, goal.z, true);
        this.replanCount += 1;
        replannedAny = true;
        this.logEvent(`[VLA 动态避障] ${r.id} 感知临时障碍 → 16ms 自主重规划绕行`, true);
      }
    }

    if (replannedAny) {
      this.onToast('🚧 感知到通道临时障碍！具身引擎已 16ms 实时重规划绕行轨迹', true);
    } else {
      this.logEvent(`已在车间投放临时障碍 (${ox.toFixed(1)}, ${oz.toFixed(1)})，AI 环境地图实时更新`, true);
      this.onToast('🚧 已投放临时障碍物，后续经过的机器人将自动绕行', true);
    }
    this.emitHudState();
  }

  clearObstacles() {
    for (const ob of this.nav.dynamicObstacles) {
      this.scene.remove(ob.mesh);
    }
    this.nav.dynamicObstacles = [];
    this.onToast('✨ 已清理车间全部临时障碍物');
    this.logEvent('场地临时障碍已清除，主通道恢复全速通行');
    this.emitHudState();
  }

  toggleSwarmAuto(forceVal = null) {
    this.swarmAuto = forceVal !== null ? forceVal : !this.swarmAuto;
    if (this.swarmAuto) {
      this.onToast('🤖 全场多机协同自动驾驶已开启');
      this.triggerAutoCycle();
    } else {
      this.onToast('🕹️ 已切换至手动指挥模式：点击任意工位或任务卡即可调度');
    }
    this.emitHudState();
    return this.swarmAuto;
  }

  triggerAutoCycle() {
    if (!this.swarmAuto) return;
    const c100 = this.robots.find((r) => r.id === 'YZ-C100');
    const w200 = this.robots.find((r) => r.id === 'YZ-W200');
    const f300 = this.robots.find((r) => r.id === 'YZ-F300');

    if (c100 && c100.state === 'IDLE') {
      this.assignTransportJob('YZ-C100', 'B1', 'B2', 'sliver', '梳棉→并条 条桶转运');
    }
    if (w200 && w200.state === 'IDLE') {
      this.assignTransportJob('YZ-W200', 'B4', 'B3', 'trolley', '细纱纱管车柔性配送');
    }
    if (f300 && f300.state === 'IDLE') {
      const nextInbound = this.completedTasks % 2 === 0;
      if (nextInbound) {
        this.assignTransportJob('YZ-F300', 'A1', 'A2', 'cotton', '原棉托盘入库');
      } else {
        this.assignTransportJob('YZ-F300', 'C1', 'C2', 'carton', '成品纱箱装车');
      }
    }
  }

  setCameraPreset(mode) {
    this.cameraMode = mode;
    this.lastChasePos = null;
    const isNarrow = (this.container.clientWidth || 1200) < 680;
    if (mode === 'overview') {
      this.tweenCamera(
        { x: 0, y: isNarrow ? 27.5 : 30.5, z: isNarrow ? 36.5 : 40.5 },
        { x: 0, y: 0.2, z: 0.4 }
      );
    } else if (mode === 'workshop') {
      this.tweenCamera({ x: -8.5, y: 7.2, z: 9.8 }, { x: -1.0, y: 1.0, z: -2.2 });
    } else if (mode === 'top') {
      this.tweenCamera({ x: 0, y: 31.5, z: 2.2 }, { x: 0, y: 0, z: 0 });
    } else if (mode === 'chase') {
      const sel = this.getSelectedRobot();
      if (sel) {
        const rp = sel.rig.root.position;
        this.lastChasePos = rp.clone();
        this.tweenCamera({ x: rp.x - 5.5, y: 6.8, z: rp.z + 8.0 }, { x: rp.x, y: 0.9, z: rp.z });
      }
    }
    this.emitHudState();
  }

  setLeftDragMode(mode) {
    this.leftDragMode = mode === 'pan' ? 'pan' : 'rotate';
    if (this.leftDragMode === 'pan') {
      this.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      this.controls.touches.ONE = THREE.TOUCH.PAN;
      this.onToast('✋ 已切换为「左键拖拽平移场地」（右键仍可旋转视角）');
    } else {
      this.controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      this.controls.touches.ONE = THREE.TOUCH.ROTATE;
      this.onToast('🔄 已切换为「左键拖拽旋转视角」（右键/Shift+左键可平移）');
    }
    this.emitHudState();
  }

  zoomStep(dir = -1) {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const dist = offset.length();
    const nextDist = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, dist * (dir < 0 ? 0.82 : 1.22)));
    offset.setLength(nextDist);
    const nextPos = this.controls.target.clone().add(offset);
    this.tweenCamera(nextPos, this.controls.target);
  }

  tweenCamera(pos, target) {
    if (window.gsap) {
      window.gsap.to(this.camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: 0.95, ease: 'power3.out' });
      window.gsap.to(this.controls.target, { x: target.x, y: target.y, z: target.z, duration: 0.95, ease: 'power3.out' });
    } else {
      this.camera.position.set(pos.x, pos.y, pos.z);
      this.controls.target.set(target.x, target.y, target.z);
    }
  }

  spawnFloorPulse(x, z, colorHex) {
    const geo = new THREE.RingGeometry(0.18, 0.32, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.set(x, 0.04, z);
    this.scene.add(ring);
    this.pulseRings.push({ mesh: ring, age: 0 });
  }

  /* ==========================================================================
     POINTER INTERACTION & RAYCASTING
     ========================================================================== */
  bindEvents() {
    const dom = this.renderer.domElement;

    const updateNdc = (clientX, clientY) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      return { localX: clientX - rect.left, localY: clientY - rect.top };
    };

    const hitStationPin2D = (localX, localY) => {
      for (const st of this.spatialLabels) {
        const dx = Math.abs(localX - st.screenX);
        const dy = localY - st.screenY;
        // Pin is anchored at bottom-center via translate(-50%, -100%), approx 104x26px
        if (dx <= 54 && dy >= -28 && dy <= 4) {
          return st.id;
        }
      }
      return null;
    };

    // 1. Capture-phase pointerdown: if user presses directly on a 3D Robot, initiate Direct Robot Drag-to-Command!
    dom.addEventListener(
      'pointerdown',
      (e) => {
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        if (e.button !== 0 || this.obstaclePlacementMode || e.shiftKey) return;

        updateNdc(e.clientX, e.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const robotRoots = this.robots.map((r) => r.rig.root);
        const robotHits = this.raycaster.intersectObjects(robotRoots, true);

        if (robotHits.length > 0) {
          const rid = robotHits[0].object.userData.robotId;
          if (rid) {
            e.stopImmediatePropagation(); // Prevent OrbitControls from orbiting while dragging this robot!
            try {
              dom.setPointerCapture(e.pointerId);
            } catch (_) {}
            this.selectRobot(rid);
            this.draggingRobot = this.getSelectedRobot();
            this.dragSnapStationId = null;
            this.dragFloorTarget = null;
            this.container.classList.add('is-dragging');
          }
        }
      },
      { capture: true }
    );

    // 2. Pointermove: instant tactical line when dragging a robot; rAF-throttled hover when idle; ZERO work during camera orbit drag!
    dom.addEventListener('pointermove', (e) => {
      if (this.draggingRobot) {
        const { localX, localY } = updateNdc(e.clientX, e.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const floorHits = this.raycaster.intersectObject(this.floorMesh);

        let targetX = this.draggingRobot.rig.root.position.x;
        let targetZ = this.draggingRobot.rig.root.position.z;
        let snappedId = hitStationPin2D(localX, localY);

        if (floorHits.length > 0) {
          targetX = floorHits[0].point.x;
          targetZ = floorHits[0].point.z;

          if (!snappedId) {
            let bestDist = 1.75;
            for (const st of this.stations.values()) {
              const d = Math.hypot(targetX - st.x, targetZ - st.z);
              if (d < bestDist) {
                bestDist = d;
                snappedId = st.id;
              }
            }
          }
        }

        if (snappedId) {
          const st = this.stations.get(snappedId);
          targetX = st.x;
          targetZ = st.z;
        }

        this.dragSnapStationId = snappedId;
        this.dragFloorTarget = { x: targetX, z: targetZ };

        const rp = this.draggingRobot.rig.root.position;
        const posAttr = this.dragCommandLine.geometry.attributes.position;
        posAttr.setXYZ(0, rp.x, 0.32, rp.z);
        posAttr.setXYZ(1, targetX, 0.32, targetZ);
        posAttr.needsUpdate = true;
        this.dragCommandLine.visible = true;

        this.dragTargetReticle.position.set(targetX, 0.05, targetZ);
        this.dragTargetReticle.visible = true;

        for (const st of this.spatialLabels) {
          st.pinEl.classList.toggle('is-hover', st.id === snappedId);
        }
        return;
      }

      if (this.isOrbitDragging || this.hoverRafPending) return;
      const clientX = e.clientX;
      const clientY = e.clientY;
      this.hoverRafPending = true;

      requestAnimationFrame(() => {
        this.hoverRafPending = false;
        if (this.isOrbitDragging || this.draggingRobot) return;

        const { localX, localY } = updateNdc(clientX, clientY);
        const pinId = hitStationPin2D(localX, localY);
        for (const st of this.spatialLabels) {
          st.pinEl.classList.toggle('is-hover', st.id === pinId);
        }

        if (pinId) {
          const st = this.stations.get(pinId);
          this.hoverRing.position.set(st.x, 0.035, st.z);
          this.hoverRing.material.color.setHex(0xff5a26);
          this.hoverRing.material.opacity = 0.75;
          this.container.classList.add('cursor-pointer');
          return;
        }

        this.raycaster.setFromCamera(this.pointer, this.camera);
        const robotHits = this.raycaster.intersectObjects(this.robots.map((r) => r.rig.root), true);
        if (robotHits.length > 0) {
          this.hoverRing.material.opacity = 0;
          this.container.classList.remove('cursor-pointer');
          this.container.classList.add('cursor-robot');
          return;
        }
        this.container.classList.remove('cursor-robot');

        const hitFloor = this.raycaster.intersectObject(this.floorMesh);
        if (hitFloor.length > 0) {
          const pt = hitFloor[0].point;
          const ok = this.nav.isWalkableWorld(pt.x, pt.z, false);
          this.hoverRing.position.set(pt.x, 0.035, pt.z);
          this.hoverRing.material.color.setHex(this.obstaclePlacementMode ? 0xf59e0b : ok ? 0x5b93f5 : 0xef4444);
          this.hoverRing.material.opacity = 0.55;
          this.container.classList.toggle('cursor-pointer', false);
        } else {
          this.hoverRing.material.opacity = 0.0;
          this.container.classList.remove('cursor-pointer');
        }
      });
    });

    dom.addEventListener('pointerleave', () => {
      this.hoverRing.material.opacity = 0.0;
      for (const st of this.spatialLabels) st.pinEl.classList.remove('is-hover');
    });

    // 3. Pointerup: finish Robot Drag-to-Dispatch OR execute stationary click!
    dom.addEventListener('pointerup', (e) => {
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);

      if (this.draggingRobot) {
        const draggedBot = this.draggingRobot;
        const snapId = this.dragSnapStationId;
        const floorPt = this.dragFloorTarget;
        this.draggingRobot = null;
        this.dragSnapStationId = null;
        this.dragFloorTarget = null;
        this.dragCommandLine.visible = false;
        this.dragTargetReticle.visible = false;
        this.container.classList.remove('is-dragging');
        for (const st of this.spatialLabels) st.pinEl.classList.remove('is-hover');
        try {
          dom.releasePointerCapture(e.pointerId);
        } catch (_) {}

        if (moved > 8) {
          if (snapId) {
            this.commandSelectedRobotToStation(snapId);
          } else if (floorPt) {
            this.commandSelectedRobotToPoint(floorPt.x, floorPt.z);
          }
        } else {
          this.onToast(`🤖 已选中 ${draggedBot.id}：可直接按住它拖向目标工位，或点击工位指派`);
        }
        return;
      }

      if (moved > 6) return; // Was a smooth 3D camera drag — do not trigger floor click!

      const { localX, localY } = updateNdc(e.clientX, e.clientY);

      // Check 2D Station Pin click first
      const pinId = hitStationPin2D(localX, localY);
      if (pinId && !this.obstaclePlacementMode) {
        this.commandSelectedRobotToStation(pinId);
        return;
      }

      this.raycaster.setFromCamera(this.pointer, this.camera);

      // Check 3D Station Pad click
      const pads = Array.from(this.stations.values()).map((s) => s.pad);
      const padHits = this.raycaster.intersectObjects(pads, false);
      if (padHits.length > 0 && !this.obstaclePlacementMode) {
        const sid = padHits[0].object.userData.stationId;
        if (sid) {
          this.commandSelectedRobotToStation(sid);
          return;
        }
      }

      // Check 3D Floor click
      const floorHits = this.raycaster.intersectObject(this.floorMesh);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        if (this.obstaclePlacementMode || e.shiftKey) {
          this.dropDynamicObstacle({ x: pt.x, z: pt.z });
          this.obstaclePlacementMode = false;
          this.emitHudState();
        } else {
          this.commandSelectedRobotToPoint(pt.x, pt.z);
        }
      }
    });

    // 4. Smart Wheel Zoom: Pinch-to-zoom / Cmd+Wheel / Theater mode zooms 3D; plain scroll scrolls webpage smoothly!
    dom.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || e.metaKey || this.isTheater) {
          e.preventDefault();
          const factor = e.deltaY > 0 ? 1.07 : 0.93;
          const offset = this.camera.position.clone().sub(this.controls.target);
          const nextDist = Math.max(this.controls.minDistance, Math.min(this.controls.maxDistance, offset.length() * factor));
          offset.setLength(nextDist);
          this.camera.position.copy(this.controls.target).add(offset);
        }
      },
      { passive: false }
    );

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
  }

  handleResize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.fov = w < 680 ? 40 : 36;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  /* ==========================================================================
     FRAME LOOP (60FPS ZERO-REACT-STATE ANIMATION)
     ========================================================================== */
  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.updateRobots(dt, elapsed);
    this.updatePulseRings(dt);

    if (this.cameraMode === 'chase') {
      const sel = this.getSelectedRobot();
      if (sel) {
        const rp = sel.rig.root.position;
        if (this.lastChasePos) {
          const dx = rp.x - this.lastChasePos.x;
          const dz = rp.z - this.lastChasePos.z;
          this.controls.target.x += dx;
          this.controls.target.z += dz;
          this.camera.position.x += dx;
          this.camera.position.z += dz;
        }
        this.lastChasePos = rp.clone();
      }
    }

    // Keep pan target within reasonable factory bounds so user never loses the stage
    this.controls.target.x = Math.max(-16.5, Math.min(16.5, this.controls.target.x));
    this.controls.target.y = Math.max(-0.5, Math.min(3.0, this.controls.target.y));
    this.controls.target.z = Math.max(-10.5, Math.min(10.5, this.controls.target.z));

    if (this.dragTargetReticle && this.dragTargetReticle.visible) {
      this.dragTargetReticle.scale.setScalar(1 + Math.sin(elapsed * 7.0) * 0.12);
    }

    this.controls.update();
    this.updateSpatialLabels();
    this.renderer.render(this.scene, this.camera);
    if (!this._firstFrameRendered) {
      this._firstFrameRendered = true;
      const loader = document.getElementById('twin-loader');
      if (loader) loader.classList.add('is-hidden');
    }
  }

  updateRobots(dt, elapsed) {
    let hudDirty = false;

    for (const r of this.robots) {
      // Spin LiDAR puck & pulse status halo
      if (r.rig.lidarPuck) r.rig.lidarPuck.rotation.y = elapsed * 8.5;
      if (r.id === this.selectedRobotId) {
        r.halo.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.05);
      }

      if (r.state === 'MOVING' && r.activeCurve) {
        r.travelDist += r.speed * dt;
        const u = Math.min(1, r.travelDist / r.curveLength);
        const pos = r.activeCurve.getPointAt(u);
        r.rig.root.position.set(pos.x, 0, pos.z);

        // Smooth heading tangent alignment
        const lookU = Math.min(1, u + 0.04);
        const tangent = r.activeCurve.getTangentAt(lookU);
        if (tangent.lengthSq() > 0.0001) {
          const targetYaw = Math.atan2(tangent.x, tangent.z);
          let diff = targetYaw - r.rig.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          r.rig.root.rotation.y += diff * Math.min(1, dt * 9.5);
        }

        if (u >= 1) {
          const finishedStep = r.queue.shift();
          if (finishedStep && finishedStep.lookX !== undefined) {
            const dx = finishedStep.lookX - r.rig.root.position.x;
            const dz = finishedStep.lookZ - r.rig.root.position.z;
            if (dx * dx + dz * dz > 0.01) {
              r.rig.root.rotation.y = Math.atan2(dx, dz);
            }
          }
          this.clearRobotPathLine(r);
          this.advanceRobotQueue(r);
          hudDirty = true;
        }
      } else if (r.state === 'CLAMPING') {
        r.actionTimer += dt;
        const p = Math.min(1, r.actionTimer / r.actionDuration);
        // Close gripper first half, lift second half
        const openRatio = Math.max(0, 1 - p * 2.0);
        const liftH = p > 0.5 ? (p - 0.5) * 2.0 * 0.22 : 0;
        r.rig.setGrip(openRatio, liftH);

        if (p >= 0.55 && !r.carryingMesh) {
          const step = r.queue[0];
          r.carryingMesh = this.createCargoByType(step.cargoType || r.cargoType);
          r.carryingMesh.scale.setScalar(0.88);
          r.rig.cargoMount.add(r.carryingMesh);
        }

        if (p >= 1) {
          r.queue.shift();
          this.advanceRobotQueue(r);
          hudDirty = true;
        }
      } else if (r.state === 'UNLOADING') {
        r.actionTimer += dt;
        const p = Math.min(1, r.actionTimer / r.actionDuration);
        const liftH = p < 0.5 ? (1 - p * 2.0) * 0.22 : 0;
        const openRatio = p >= 0.5 ? (p - 0.5) * 2.0 * 0.85 : 0;
        r.rig.setGrip(openRatio, liftH);

        if (p >= 0.55 && r.carryingMesh) {
          r.rig.cargoMount.remove(r.carryingMesh);
          r.carryingMesh = null;
          this.completedTasks += 1;
          this.sfx.complete();
        }

        if (p >= 1) {
          const doneStep = r.queue.shift();
          if (doneStep && doneStep.label) {
            this.logEvent(`✓ ${r.id} 完成「${doneStep.label}」，MES 已同步产量流转`);
          }
          this.advanceRobotQueue(r);
          hudDirty = true;
          if (this.swarmAuto) {
            setTimeout(() => this.triggerAutoCycle(), 450);
          }
        }
      }
    }

    if (hudDirty) {
      this.emitHudState();
    }
  }

  updatePulseRings(dt) {
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const item = this.pulseRings[i];
      item.age += dt;
      const t = item.age / 0.85;
      if (t >= 1) {
        this.scene.remove(item.mesh);
        item.mesh.geometry.dispose();
        item.mesh.material.dispose();
        this.pulseRings.splice(i, 1);
      } else {
        item.mesh.scale.setScalar(1 + t * 2.8);
        item.mesh.material.opacity = (1 - t) * 0.85;
      }
    }
  }

  updateSpatialLabels() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;

    const sel = this.getSelectedRobot();
    const activeTarget = sel ? sel.targetStationId : null;

    for (const st of this.spatialLabels) {
      const proj = st.worldAnchor.clone().project(this.camera);
      if (proj.z > 1) {
        st.pinEl.style.opacity = '0';
        st.screenX = -999;
        st.screenY = -999;
        continue;
      }
      const x = (proj.x * 0.5 + 0.5) * w;
      const y = (-proj.y * 0.5 + 0.5) * h;
      st.screenX = x;
      st.screenY = y;
      st.pinEl.style.opacity = '1';
      st.pinEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      st.pinEl.classList.toggle('is-target', st.id === activeTarget);
    }
  }

  logEvent(text, isWarn = false) {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    this.onEventLog({ time: ts, text, isWarn });
  }

  emitHudState() {
    this.onStateChange({
      selectedRobotId: this.selectedRobotId,
      swarmAuto: this.swarmAuto,
      obstaclePlacementMode: this.obstaclePlacementMode,
      obstacleCount: this.nav.dynamicObstacles.length,
      completedTasks: this.completedTasks,
      replanCount: this.replanCount,
      cameraMode: this.cameraMode,
      leftDragMode: this.leftDragMode,
      soundEnabled: this.sfx.enabled,
      robots: this.robots.map((r) => ({
        id: r.id,
        name: r.name,
        role: r.role,
        state: r.state,
        aiStage: r.aiStage,
        statusText: r.statusText,
        battery: r.battery,
        hasCargo: Boolean(r.carryingMesh),
      })),
    });
  }
}
