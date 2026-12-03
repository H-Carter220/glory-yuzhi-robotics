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

  playTone(freq = 680, duration = 0.08, type = 'sine', gainVal = 0.032, slideTo = null) {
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
    this.playTone(540, 0.09, 'triangle', 0.036, 860);
  }

  clamp() {
    this.playTone(250, 0.11, 'sawtooth', 0.022, 370);
  }

  alert() {
    this.playTone(480, 0.13, 'square', 0.024, 320);
  }

  complete() {
    this.playTone(660, 0.1, 'sine', 0.032, 980);
  }
}

/* ==========================================================================
   2D GRID A* PATHFINDING FOR INVISIBLE DYNAMIC OBSTACLE AVOIDANCE
   (Strictly zero floor trajectory lines rendered — invisible AI navigation)
   ========================================================================== */
class FactoryNavigator {
  constructor() {
    this.minX = -17.6;
    this.maxX = 17.6;
    this.minZ = -10.4;
    this.maxZ = 10.4;
    this.cellSize = 0.65;
    this.cols = Math.round((this.maxX - this.minX) / this.cellSize);
    this.rows = Math.round((this.maxZ - this.minZ) / this.cellSize);
    this.staticRects = [];
    this.dynamicObstacles = []; // { id, x, z, radius, mesh }
  }

  addStaticBox(cx, cz, w, d, pad = 0.52) {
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
    if (x < this.minX + 0.45 || x > this.maxX - 0.45 || z < this.minZ + 0.45 || z > this.maxZ - 0.45) {
      return false;
    }
    for (const b of this.staticRects) {
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) return false;
    }
    if (!ignoreDynamic) {
      for (const ob of this.dynamicObstacles) {
        const dx = x - ob.x;
        const dz = z - ob.z;
        if (dx * dx + dz * dz < (ob.radius + 0.82) * (ob.radius + 0.82)) return false;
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
    for (let rad = 1; rad <= 9; rad++) {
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
      rawPts.unshift(new THREE.Vector3(wp.x, 0.02, wp.z));
      cur = cameFrom.get(key(cur.c, cur.r));
    }

    if (rawPts.length === 0) {
      return [new THREE.Vector3(sx, 0.02, sz), new THREE.Vector3(tx, 0.02, tz)];
    }

    rawPts[0].set(sx, 0.02, sz);
    const endFree = this.toWorld(bestNode.c, bestNode.r);
    if (bestNode.c === tRaw.c && bestNode.r === tRaw.r) {
      rawPts[rawPts.length - 1].set(tx, 0.02, tz);
    } else {
      rawPts[rawPts.length - 1].set(endFree.x, 0.02, endFree.z);
    }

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
    const steps = Math.max(2, Math.ceil(dist / 0.32));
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
      if (dx * dx + dz * dz < (ob.radius + 0.88) * (ob.radius + 0.88)) return true;
    }
    return false;
  }
}

/* ==========================================================================
   PROCEDURAL TEXTURES (Clean Epoxy Mill Floor — ZERO Running Track Lines!)
   ========================================================================== */
function createFactoryFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');

  // Industrial matte epoxy concrete floor
  const grad = ctx.createRadialGradient(1024, 640, 140, 1024, 640, 1200);
  grad.addColorStop(0, '#191e28');
  grad.addColorStop(0.68, '#12161f');
  grad.addColorStop(1, '#0a0c11');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Concrete expansion joints (subtle architectural grid, NO AMR track lines)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.036)';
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

  const wx = (x) => ((x + 19) / 38) * canvas.width;
  const wz = (z) => ((z + 12) / 24) * canvas.height;

  // Authentic equipment bay markings & subtle process section stencils ONLY
  // (Zero running lines or AMR trajectory lines on the aisle floor!)
  const drawProcessZone = (x1, z1, x2, z2, code, title) => {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.015)';
    ctx.fillRect(wx(x1), wz(z1), wx(x2) - wx(x1), wz(z2) - wz(z1));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
    ctx.lineWidth = 2;
    ctx.strokeRect(wx(x1), wz(z1), wx(x2) - wx(x1), wz(z2) - wz(z1));
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.font = '700 23px "JetBrains Mono", monospace';
    ctx.fillText(code, wx(x1) + 18, wz(z2) - 34);
    ctx.fillStyle = 'rgba(176, 188, 206, 0.44)';
    ctx.font = '600 18px "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.fillText(title, wx(x1) + 18, wz(z2) - 11);
  };

  drawProcessZone(-16.8, -9.9, -6.1, 9.7, 'PROCESS 01 // CARDING & DRAWING', '前纺工段（梳棉机 · 条桶暂存 · 并条机）');
  drawProcessZone(-5.5, -9.9, 5.5, 9.7, 'PROCESS 02 // ROVING & VORTEX', '跨工段转运（粗纱机 · 缓存区 · 涡流纺/气流纺）');
  drawProcessZone(6.1, -9.9, 16.8, 9.7, 'PROCESS 03 // SPINNING & WINDING', '后纺衔接（环锭细纱机 · 自动络筒机 · 空管回收）');

  // Authentic yellow sliver-can parking slots inside buffer bays (like real workshop photo)
  ctx.strokeStyle = 'rgba(245, 178, 39, 0.36)';
  ctx.lineWidth = 3;
  ctx.strokeRect(wx(-15.1), wz(6.2), wx(-11.7) - wx(-15.1), wz(8.3) - wz(6.2));
  ctx.strokeRect(wx(-5.2), wz(6.3), wx(-2.4) - wx(-5.2), wz(8.3) - wz(6.3));

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let _cachedCanTextures = new Map();
function getSliverCanTexture(code = '122', tint = '#e8e3d5') {
  const key = `${code}_${tint}`;
  if (_cachedCanTextures.has(key)) return _cachedCanTextures.get(key);

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 512, 256);

  // Authentic lower scuff protection bands
  ctx.fillStyle = 'rgba(135, 124, 104, 0.22)';
  ctx.fillRect(0, 152, 512, 15);
  ctx.fillRect(0, 182, 512, 14);
  ctx.fillRect(0, 210, 512, 16);

  // Upper fiducial identification band
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 36, 512, 52);

  for (let i = 0; i < 4; i++) {
    const bx = 28 + i * 124;
    ctx.fillStyle = '#111827';
    ctx.fillRect(bx, 43, 38, 38);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx + 6, 49, 9, 9);
    ctx.fillRect(bx + 21, 63, 10, 10);
    ctx.fillRect(bx + 8, 66, 8, 8);

    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 19px monospace';
    ctx.fillText(code, bx + 46, 69);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _cachedCanTextures.set(key, tex);
  return tex;
}

/* ==========================================================================
   REALISTIC TEXTILE CARGO BUILDERS (满桶 / 空桶 / 背负双桶 / 满管纱 / 空纱管)
   ========================================================================== */
function buildSliverCanMesh(code = '122', isFull = true, tint = '#e8e3d5') {
  const group = new THREE.Group();

  // Outer HDPE cylindrical barrel (open-look top when empty, coiled cotton dome when full)
  const bodyGeo = new THREE.CylinderGeometry(0.34, 0.33, 1.06, 26);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: getSliverCanTexture(code, tint),
    roughness: 0.46,
    metalness: 0.08,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.53;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Stainless steel top & bottom anti-collision rings
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd1d9e6, metalness: 0.85, roughness: 0.22 });
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 10, 26), rimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 1.06;
  group.add(topRim);

  const botRim = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.05, 24), rimMat);
  botRim.position.y = 0.025;
  group.add(botRim);

  if (isFull) {
    // Fluffy coiled white cotton sliver mound rising slightly above top rim
    const cottonBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.305, 0.305, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.92 })
    );
    cottonBase.position.y = 1.04;
    group.add(cottonBase);

    const coilRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.085, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
    );
    coilRing.rotation.x = Math.PI / 2;
    coilRing.position.y = 1.08;
    group.add(coilRing);
  } else {
    // Recessed dark interior + metallic pantograph spring plate for Empty Sliver Can (空桶)
    const darkWell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.31, 0.04, 22),
      new THREE.MeshBasicMaterial({ color: 0x12161f })
    );
    darkWell.position.y = 1.045;
    group.add(darkWell);

    const springDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.02, 18),
      new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 })
    );
    springDisc.position.y = 1.066;
    group.add(springDisc);
  }

  return group;
}

/* Dorsal Dual Sliver Cans carried on 背桶智运机器人 */
function buildDorsalDualCansMesh() {
  const group = new THREE.Group();
  const c1 = buildSliverCanMesh('205', true, '#dfe7f2');
  c1.scale.setScalar(0.84);
  c1.position.set(0, 0, 0.29);

  const c2 = buildSliverCanMesh('206', true, '#dfe7f2');
  c2.scale.setScalar(0.84);
  c2.position.set(0, 0, -0.31);

  group.add(c1, c2);
  return group;
}

/* Ring Spinning Yarn Cops (满管纱) or Empty Yarn Tubes (空纱管) Tray Batch */
function buildYarnCopBatchMesh(mode = 'full') {
  const group = new THREE.Group();
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 });
  const yarnMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 });
  const orangeTubeMat = new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.4 });
  const blueTubeMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4 });

  // Precision peg-tray base (管纱插锭托盘)
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.46), trayMat);
  tray.position.y = 0.025;
  group.add(tray);

  for (let ix = -1.5; ix <= 1.5; ix += 1) {
    for (let iz = -1; iz <= 1; iz += 1) {
      const px = ix * 0.145;
      const pz = iz * 0.135;
      const tubeMat = (Math.abs(Math.round(ix + iz)) % 2 === 0) ? orangeTubeMat : blueTubeMat;

      // Inner plastic spinning tube (纱管芯)
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.020, 0.27, 10), tubeMat);
      tube.position.set(px, 0.16, pz);
      group.add(tube);

      if (mode === 'full') {
        // Plump white Ring Yarn Cop body (环锭细纱满管纱：中部圆柱+上下锥收口)
        const copBody = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.040, 0.17, 12), yarnMat);
        copBody.position.set(px, 0.135, pz);
        group.add(copBody);

        const copNose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.055, 12), yarnMat);
        copNose.position.set(px, 0.245, pz);
        group.add(copNose);
      }
    }
  }
  return group;
}

/* ==========================================================================
   THREE BESPOKE TEXTILE ROBOTS (Exact Structural Match to Official Specs)
   ========================================================================== */

/* 1. YZ-B100 抱桶智行机器人（抱夹式·梳棉条桶）
   - 视觉+力觉识别 + 机械臂环抱桶身 + 抱起离地转运（不拖拽、不挤压棉条） */
function buildClampSliverRobotMesh() {
  const root = new THREE.Group();

  const titaniumWhite = new THREE.MeshStandardMaterial({ color: 0xeef2f7, roughness: 0.30, metalness: 0.24 });
  const darkChassis = new THREE.MeshStandardMaterial({ color: 0x151a24, roughness: 0.44, metalness: 0.58 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.36, metalness: 0.68 });
  const brushedAlloy = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.80 });
  const forcePadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const signalOrange = new THREE.MeshBasicMaterial({ color: 0xff5a26 });

  // Anti-collision stainless bumper + base chassis
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.13, 1.08), darkChassis);
  bumper.position.set(0, 0.09, -0.14);
  bumper.castShadow = true;
  root.add(bumper);

  // Front safety LiDAR slit
  const frontLidar = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.035, 0.03),
    new THREE.MeshBasicMaterial({ color: 0x5b93f5 })
  );
  frontLidar.position.set(0, 0.10, 0.41);
  root.add(frontLidar);

  // Sculpted rear counterweight & compute housing (inspired by robot-sliver-mast-clean.png)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.74), titaniumWhite);
  body.position.set(0, 0.56, -0.28);
  body.castShadow = true;
  root.add(body);

  const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.56, 0.38), gunmetal);
  sidePanel.position.set(0, 0.46, -0.24);
  root.add(sidePanel);

  // Angled industrial HMI touchscreen + Red E-Stop
  const hmi = new THREE.Mesh(
    new THREE.BoxGeometry(0.40, 0.035, 0.26),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  hmi.position.set(0, 1.00, -0.38);
  hmi.rotation.x = -0.36;
  root.add(hmi);

  const estop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.04, 14),
    new THREE.MeshStandardMaterial({ color: 0xef4444 })
  );
  estop.position.set(0.30, 1.00, -0.24);
  root.add(estop);

  // Vertical Dual-Rail Lift Mast + Vision/Force Perception Tower
  for (const mx of [-0.22, 0.22]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.56, 0.09), darkChassis);
    rail.position.set(mx, 0.88, 0.12);
    rail.castShadow = true;
    root.add(rail);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.07, 0.12), darkChassis);
  crossBeam.position.set(0, 1.66, 0.12);
  root.add(crossBeam);

  // Stereo RGB-D Vision Camera Bar + 3D LiDAR Dome
  const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.12), titaniumWhite);
  camHead.position.set(0, 1.75, 0.16);
  root.add(camHead);

  const lidarPuck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.10, 18),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.72, roughness: 0.2 })
  );
  lidarPuck.position.set(0, 1.86, 0.15);
  root.add(lidarPuck);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), signalOrange);
  beacon.position.set(0, 1.98, 0.15);
  root.add(beacon);

  // Elevating Carriage + Wrap-Around Force-Controlled Curved Arms (环抱式力控机械臂)
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.06, 0.18);
  root.add(carriage);

  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.76, 0.065), darkChassis);
  backPlate.position.set(0, 0.52, 0);
  carriage.add(backPlate);

  // Left & Right Curved Wrap-Around Arms (upper force-sensing arc + lower perforated cradle)
  const buildCurvedArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.22, 0.50, 0.03);

    // Upper curved C-clamp arm
    const upperArc = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.20, 0.44), titaniumWhite);
    upperArc.position.set(side * 0.13, 0.16, 0.20);
    upperArc.castShadow = true;
    pivot.add(upperArc);

    const innerTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.055), forcePadMat);
    innerTip.position.set(side * 0.08, 0.16, 0.41);
    pivot.add(innerTip);

    // Lower alloy support ribs (matches perforated silver cradle in real photo!)
    for (const ry of [-0.12, -0.28]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.42), brushedAlloy);
      rib.position.set(side * 0.13, ry, 0.19);
      pivot.add(rib);
    }

    return pivot;
  };

  const leftJaw = buildCurvedArm(-1);
  const rightJaw = buildCurvedArm(1);
  carriage.add(leftJaw, rightJaw);

  // Cargo Mount: positioned inside the curved arms so lifting carriage lifts can clear off floor!
  const cargoMount = new THREE.Group();
  cargoMount.position.set(0, 0.02, 0.34);
  carriage.add(cargoMount);

  // Subtle Vision + Force Perception Cone (visible only during active sensing/docking)
  const coneGeo = new THREE.ConeGeometry(0.75, 1.9, 20, 1, true);
  coneGeo.translate(0, -0.95, 0);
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
  scanCone.position.set(0, 1.45, 0.22);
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
      const angle = 0.02 + openRatio * 0.38;
      leftJaw.rotation.y = -angle;
      rightJaw.rotation.y = angle;
      // Lift clear off floor (up to ~0.20m) — zero floor dragging!
      carriage.position.y = 0.04 + liftHeight;
    },
  };
}

/* 2. YZ-D200 背桶智运机器人（背负式·涡流纺/气流纺/粗纱机条桶）
   - 承载平台托举条桶，无需侧向抱夹，稳定承载重载；一次背负单只或多只 */
function buildDorsalSliverRobotMesh() {
  const root = new THREE.Group();

  const titaniumWhite = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.22 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.40, metalness: 0.62 });
  const deckSteel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.74 });
  const cobaltLed = new THREE.MeshBasicMaterial({ color: 0x5b93f5 });

  // Heavy-duty low-profile AMR chassis (elongated to carry 2 sliver cans on dorsal deck!)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.24, 1.56), titaniumWhite);
  chassis.position.set(0, 0.16, 0);
  chassis.castShadow = true;
  root.add(chassis);

  const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.09, 1.60), gunmetal);
  lowerSkirt.position.set(0, 0.065, 0);
  root.add(lowerSkirt);

  // Corner 360° safety status strips
  for (const sx of [-0.47, 0.47]) {
    for (const sz of [-0.75, 0.75]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.14), cobaltLed);
      led.position.set(sx, 0.19, sz);
      root.add(led);
    }
  }

  // Front auto-charging contact pads (自动回充触点)
  const chargePad = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.07, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.28 })
  );
  chargePad.position.set(0, 0.14, 0.80);
  root.add(chargePad);

  // Compact front embodied navigation column (does not block dorsal platform!)
  const navTower = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.18), gunmetal);
  navTower.position.set(0, 0.62, 0.66);
  navTower.castShadow = true;
  root.add(navTower);

  const lidarPuck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.095, 18),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.78, roughness: 0.2 })
  );
  lidarPuck.position.set(0, 1.04, 0.66);
  root.add(lidarPuck);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), cobaltLed);
  beacon.position.set(0, 1.15, 0.66);
  root.add(beacon);

  // Elevating Dorsal Carrier Platform (背负式托举承载平台 — 无需侧向抱夹!)
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.29, -0.08);
  root.add(carriage);

  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.06, 1.26), deckSteel);
  topDeck.castShadow = true;
  carriage.add(topDeck);

  // Low circular anti-slip locating wells & powered transfer rollers for dual sliver cans
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.28 });
  for (const wz of [-0.31, 0.29]) {
    const well = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.02, 8, 24), rimMat);
    well.rotation.x = Math.PI / 2;
    well.position.set(0, 0.04, wz);
    carriage.add(well);
  }

  // Subtle low back-stop rail (not side clamping arms)
  const backStop = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.04), rimMat);
  backStop.position.set(0, 0.09, -0.62);
  carriage.add(backStop);

  const cargoMount = new THREE.Group();
  cargoMount.position.set(0, 0.035, 0);
  carriage.add(cargoMount);

  const coneGeo = new THREE.ConeGeometry(0.75, 1.8, 20, 1, true);
  coneGeo.translate(0, -0.9, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const scanCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  scanCone.position.set(0, 0.88, 0.74);
  root.add(scanCone);

  return {
    root,
    carriage,
    cargoMount,
    beacon,
    lidarPuck,
    scanCone,
    setGrip(_openRatio, liftHeight) {
      // Pure vertical dorsal platform elevation (托举承载)
      carriage.position.y = 0.28 + liftHeight * 0.55;
    },
  };
}

/* 3. YZ-G300 管纱智送机器人（环锭细纱机、自动络筒机·管纱搬运）
   - 视觉识别管纱与空管 + 末端轻柔取放机械臂 + 满管纱送喂与空纱管双向流转托盘 */
function buildBobbinShuttleRobotMesh() {
  const root = new THREE.Group();

  const titaniumWhite = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.28, metalness: 0.22 });
  const gunmetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.62 });
  const armAlloy = new THREE.MeshStandardMaterial({ color: 0xdbe4f0, roughness: 0.25, metalness: 0.72 });
  const jointOrange = new THREE.MeshStandardMaterial({ color: 0xff5a26, roughness: 0.35, metalness: 0.35 });
  const blueBinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, metalness: 0.2 });

  // Agile omnidirectional AMR base
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 1.16), titaniumWhite);
  base.position.set(0, 0.15, 0);
  base.castShadow = true;
  root.add(base);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 1.20), gunmetal);
  bumper.position.set(0, 0.06, 0);
  root.add(bumper);

  // Elevated Dual-Zone Turnover Deck (前舱：满管纱定位盘 | 后舱：空纱管回收筐)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.30, 1.06), gunmetal);
  deck.position.set(0, 0.42, 0);
  deck.castShadow = true;
  root.add(deck);

  // Rear empty-tube return basket (同步回收空纱管筐) with a few visible colored empty tubes
  const emptyBin = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.32), blueBinMat);
  emptyBin.position.set(0, 0.64, -0.32);
  root.add(emptyBin);
  for (let tx = -0.20; tx <= 0.20; tx += 0.10) {
    const miniTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.016, 0.20, 8),
      new THREE.MeshStandardMaterial({ color: 0xff7849, roughness: 0.4 })
    );
    miniTube.position.set(tx, 0.74, -0.32);
    miniTube.rotation.z = (tx * 0.8);
    root.add(miniTube);
  }

  // Central Vision Column + 3D LiDAR + Articulated Soft-Gripper Robotic Arm (轻柔取放机械臂)
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.18), titaniumWhite);
  column.position.set(-0.26, 0.92, -0.06);
  column.castShadow = true;
  root.add(column);

  const lidarPuck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.09, 16),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.78, roughness: 0.2 })
  );
  lidarPuck.position.set(-0.26, 1.33, -0.06);
  root.add(lidarPuck);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0x60a5fa })
  );
  beacon.position.set(-0.26, 1.44, -0.06);
  root.add(beacon);

  // Multi-axis Collaborative Manipulator Arm for Gentle Yarn-Cop Transfer
  const armTurret = new THREE.Group();
  armTurret.position.set(0.14, 0.62, -0.02);
  root.add(armTurret);

  const shoulderJoint = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.10, 0.12, 16), jointOrange);
  shoulderJoint.position.y = 0.06;
  armTurret.add(shoulderJoint);

  const upperArm = new THREE.Group();
  upperArm.position.set(0, 0.12, 0);
  armTurret.add(upperArm);

  const link1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.08), armAlloy);
  link1.position.set(0, 0.22, 0.06);
  link1.rotation.x = 0.28;
  upperArm.add(link1);

  const foreArm = new THREE.Group();
  foreArm.position.set(0, 0.42, 0.12);
  upperArm.add(foreArm);

  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), jointOrange);
  foreArm.add(elbowJoint);

  const link2 = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.42), armAlloy);
  link2.position.set(0, -0.02, 0.20);
  foreArm.add(link2);

  // Soft multi-cop parallel end-effector + 3D Eye-in-Hand RGB-D camera
  const softGripper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.14), gunmetal);
  softGripper.position.set(0, -0.07, 0.39);
  foreArm.add(softGripper);

  // Front Tray Cargo Mount (carries 满管纱 batch or 空纱管 batch)
  const carriage = new THREE.Group();
  carriage.position.set(0, 0.58, 0.18);
  root.add(carriage);

  const cargoMount = new THREE.Group();
  carriage.add(cargoMount);

  const coneGeo = new THREE.ConeGeometry(0.68, 1.65, 18, 1, true);
  coneGeo.translate(0, -0.82, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const scanCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  scanCone.position.set(-0.20, 1.18, 0.12);
  root.add(scanCone);

  return {
    root,
    carriage,
    cargoMount,
    beacon,
    lidarPuck,
    scanCone,
    armTurret,
    upperArm,
    foreArm,
    setGrip(openRatio, liftHeight) {
      // Gentle reach-out & dip motion during yarn cop / empty tube transfer
      const reach = (1 - openRatio) * 0.45 + liftHeight * 1.1;
      armTurret.rotation.y = Math.sin(reach * 1.6) * 0.18;
      upperArm.rotation.x = 0.26 * reach;
      foreArm.rotation.x = 0.32 * reach;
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
    this.selectedRobotId = 'YZ-B100';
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
    this.spinningRotors = [];
    this.clock = new THREE.Clock();

    // Live Carding -> Drawing Full-Can Automation State
    this.cardingUnit = {
      state: 'FILLING',      // FILLING | FULL_CALLING | IN_TRANSIT | WAITING_EMPTY
      fillProgress: 0.78,    // Starts at 78% so visitor immediately witnesses 满桶 -> 自动前往搬运 within ~1.8s!
      fillRate: 0.135,       // Full cycle ~7.4s during continuous operation
      coilerDisc: null,
      sliverStrand: null,
      activeCanGroup: null,
      cottonRisingMesh: null,
      cottonTopCoil: null,
      towerLightMat: null,
      lastPinPct: -1,
    };

    this.pointer = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };

    this.initScene();
    this.buildEnvironment();
    this.buildFleet();
    this.bindEvents();
    this.animate();

    // Start background autonomous operations for Robot 2 (背桶) & Robot 3 (管纱),
    // while Robot 1 (抱桶智行机器人) stands ready at 待命点 and auto-launches the instant 梳棉机 hits 100% 满桶!
    setTimeout(() => {
      this.triggerSecondaryAutoCycles();
    }, 500);
  }

  initScene() {
    const w = this.container.clientWidth || 1200;
    const h = this.container.clientHeight || 680;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0c10);
    this.scene.fog = new THREE.FogExp2(0x0a0c10, 0.0128);

    const isNarrow = w < 680;
    this.camera = new THREE.PerspectiveCamera(isNarrow ? 40 : 36, w / h, 0.5, 165);
    this.camera.position.set(0, isNarrow ? 27.5 : 30.0, isNarrow ? 36.8 : 40.0);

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
    this.controls.target.set(0, 0.2, 0.2);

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

    const hemi = new THREE.HemisphereLight(0xe6edf7, 0x1e293b, 1.42);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.08);
    keyLight.position.set(13, 26, 15);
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

    const fillCobalt = new THREE.DirectionalLight(0x7aa2f7, 0.40);
    fillCobalt.position.set(-18, 12, -12);
    this.scene.add(fillCobalt);

    const warmSpot = new THREE.PointLight(0xff8c5a, 0.65, 16);
    warmSpot.position.set(-12.5, 4.8, -4.5);
    this.scene.add(warmSpot);
  }

  /* ==========================================================================
     AUTHENTIC TEXTILE MILL MACHINERY & PROCESS LAYOUT
     ========================================================================== */
  buildEnvironment() {
    // 1. Clean Epoxy Workshop Floor (Zero floor running lines!)
    const floorGeo = new THREE.PlaneGeometry(38, 24);
    const floorMat = new THREE.MeshStandardMaterial({
      map: createFactoryFloorTexture(),
      roughness: 0.44,
      metalness: 0.20,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    const borderFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(38.1, 0.12, 24.1)),
      new THREE.LineBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0.18 })
    );
    borderFrame.position.y = 0.06;
    this.scene.add(borderFrame);

    // 2. PROCESS 01 (Left): 梳棉机 (Carding) + 条桶暂存区 + 并条机 (Drawing Frame)
    this.buildRealisticCardingMachine(-13.8, -7.4);
    this.nav.addStaticBox(-13.8, -7.5, 2.9, 3.3, 0.50);

    this.buildRealisticDrawingFrame(-8.2, -7.3);
    this.nav.addStaticBox(-8.2, -7.4, 2.9, 3.2, 0.50);

    this.buildSliverBufferZone(-13.4, 7.2);
    this.nav.addStaticBox(-13.4, 7.3, 3.4, 1.7, 0.45);

    // Standby Pad S0 for 抱桶智行机器人 (自动返回待命点)
    this.buildStandbyDock(-10.2, 4.8);

    // 3. PROCESS 02 (Center): 粗纱机 (Roving Frame) + 条桶缓存区/回充桩 + 涡流纺/气流纺机
    this.buildRealisticRovingFrame(0.2, -7.4);
    this.nav.addStaticBox(0.2, -7.4, 5.4, 2.2, 0.50);

    this.buildCrossSectionBufferAndCharger(-3.8, 7.3);
    this.nav.addStaticBox(-4.3, 7.3, 3.9, 1.7, 0.45);

    this.buildRealisticVortexSpinningMachine(1.8, 7.4);
    this.nav.addStaticBox(1.8, 7.4, 5.2, 2.2, 0.50);

    // 4. PROCESS 03 (Right): 环锭细纱机 (Ring Spinning) + 自动络筒机 (Auto Cone Winder) + 空管回收区
    this.buildRealisticRingSpinningFrame(11.6, -7.3);
    this.nav.addStaticBox(11.6, -7.3, 6.4, 2.2, 0.50);

    this.buildEmptyTubeRecyclingBay(8.0, 7.3);
    this.nav.addStaticBox(8.0, 7.3, 2.4, 1.7, 0.45);

    this.buildRealisticAutoConeWinder(13.3, 7.3);
    this.nav.addStaticBox(13.3, 7.3, 5.2, 2.2, 0.50);

    // 5. Interactive Dispatch Stations (Zero floor guide lines — clean station bays + floating labels)
    const stationDefs = [
      { id: 'S1', short: '梳棉', name: '梳棉机落桶位', zone: '前纺梳棉', x: -13.8, z: -4.85, pinX: -14.3, pinY: 2.45, pinZ: -5.4, dockX: -13.8, dockZ: -3.55, lookX: -13.8, lookZ: -5.2, cargoType: 'sliver_full' },
      { id: 'S2', short: '暂存', name: '条桶暂存区', zone: '前纺梳棉', x: -13.4, z: 5.35, pinY: 1.65, dockX: -13.4, dockZ: 4.05, lookX: -13.4, lookZ: 6.2, cargoType: 'sliver_empty' },
      { id: 'S3', short: '并条', name: '并条机喂入位', zone: '前纺并条', x: -8.2, z: -4.85, pinX: -7.8, pinY: 1.42, dockX: -8.2, dockZ: -3.55, lookX: -8.2, lookZ: -5.3, cargoType: 'sliver_full' },
      { id: 'R1', short: '缓存', name: '条桶缓存区', zone: '跨工段缓存', x: -3.8, z: 5.35, pinX: -4.1, pinY: 1.95, dockX: -3.8, dockZ: 3.85, lookX: -3.8, lookZ: 6.3, cargoType: 'dorsal_cans' },
      { id: 'R2', short: '粗纱', name: '粗纱机工位', zone: '粗纱工段', x: 0.2, z: -4.85, pinY: 1.85, dockX: 0.2, dockZ: -3.55, lookX: 0.2, lookZ: -5.8, cargoType: 'dorsal_cans' },
      { id: 'R3', short: '涡流', name: '涡流纺工位', zone: '涡流纺工段', x: 1.8, z: 5.35, pinX: 2.1, pinY: 1.42, dockX: 1.8, dockZ: 3.85, lookX: 1.8, lookZ: 6.3, cargoType: 'dorsal_cans' },
      { id: 'W1', short: '细纱', name: '细纱机落纱位', zone: '细纱工段', x: 10.6, z: -4.85, pinY: 1.85, dockX: 10.6, dockZ: -3.55, lookX: 10.6, lookZ: -5.8, cargoType: 'yarn_cops_full' },
      { id: 'W2', short: '络筒', name: '络筒机喂纱位', zone: '络筒工段', x: 13.3, z: 5.35, pinX: 13.6, pinY: 1.42, dockX: 13.3, dockZ: 3.85, lookX: 13.3, lookZ: 6.3, cargoType: 'yarn_cops_full' },
      { id: 'W3', short: '空管', name: '空管回收区', zone: '络筒回收', x: 8.0, z: 5.35, pinX: 7.8, pinY: 1.95, dockX: 8.0, dockZ: 3.85, lookX: 8.0, lookZ: 6.3, cargoType: 'yarn_tubes_empty' },
    ];

    for (const def of stationDefs) {
      this.createStationPad(def);
    }

    // Subtle Hover Ring & Destination Target Reticle ONLY (NO dragCommandLine on floor!)
    const hoverGeo = new THREE.RingGeometry(0.40, 0.54, 32);
    hoverGeo.rotateX(-Math.PI / 2);
    this.hoverRing = new THREE.Mesh(
      hoverGeo,
      new THREE.MeshBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    this.hoverRing.position.y = 0.03;
    this.scene.add(this.hoverRing);

    const reticleGeo = new THREE.RingGeometry(0.55, 0.76, 36);
    reticleGeo.rotateX(-Math.PI / 2);
    this.dragTargetReticle = new THREE.Mesh(
      reticleGeo,
      new THREE.MeshBasicMaterial({ color: 0xff5a26, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    this.dragTargetReticle.position.y = 0.04;
    this.dragTargetReticle.visible = false;
    this.scene.add(this.dragTargetReticle);
  }

  /* 1A. Realistic Carding Machine (梳棉机: 棉箱喂入塔 + 锡林大圆弧罩壳 + 圈条器 + 实时满桶棉条上升动画) */
  buildRealisticCardingMachine(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const lightCabinet = new THREE.MeshStandardMaterial({ color: 0xd8dee9, roughness: 0.34, metalness: 0.30 });
    const tealIndustrial = new THREE.MeshStandardMaterial({ color: 0x264e5a, roughness: 0.38, metalness: 0.45 });
    const darkFrame = new THREE.MeshStandardMaterial({ color: 0x1a2230, roughness: 0.45, metalness: 0.60 });
    const stainless = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.82 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.85 });

    // Rear Chute Feed Tower (后部气压棉箱喂棉塔)
    const chuteTower = new THREE.Mesh(new THREE.BoxGeometry(1.65, 2.85, 0.78), lightCabinet);
    chuteTower.position.set(0, 1.425, -1.15);
    chuteTower.castShadow = true;
    group.add(chuteTower);

    const overheadDuct = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.95, 16), stainless);
    overheadDuct.position.set(0, 3.25, -1.15);
    group.add(overheadDuct);

    // Main Carding Enclosed Chassis + Side Petrol-Teal Safety Doors (贴近真实梳棉机钣金造型)
    const lowerBase = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.35, 2.15), lightCabinet);
    lowerBase.position.set(0, 0.675, 0.05);
    lowerBase.castShadow = true;
    lowerBase.receiveShadow = true;
    group.add(lowerBase);

    const sideDoor = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.98, 1.62), tealIndustrial);
    sideDoor.position.set(0, 0.76, 0.08);
    group.add(sideDoor);

    // Signature Arched Main Cylinder Hood (锡林与盖板圆弧顶罩)
    const cylinderHood = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 2.32, 26, 1, false, 0, Math.PI), lightCabinet);
    cylinderHood.rotation.z = Math.PI / 2;
    cylinderHood.rotation.y = Math.PI / 2;
    cylinderHood.position.set(0, 1.35, -0.02);
    cylinderHood.castShadow = true;
    group.add(cylinderHood);

    // Front Doffer & Sliver Web Calender Apron + Inspection Window
    const frontApron = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.15, 0.56), tealIndustrial);
    frontApron.position.set(0, 0.82, 1.25);
    frontApron.castShadow = true;
    group.add(frontApron);

    const viewWindow = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.36, 0.05), glassMat);
    viewWindow.position.set(-0.25, 1.26, 1.53);
    viewWindow.rotation.x = -0.22;
    group.add(viewWindow);

    const hmiScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.05),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    hmiScreen.position.set(0.76, 1.28, 1.54);
    group.add(hmiScreen);

    // Front Rotary Coiler Column & Overhead Coiler Head (前部高架圈条器，位于 z = +2.35 -> 世界坐标 z = -5.05)
    const coilerPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 1.58, 18), darkFrame);
    coilerPillar.position.set(-0.62, 0.79, 2.02);
    coilerPillar.castShadow = true;
    group.add(coilerPillar);

    const coilerCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.20, 0.88), lightCabinet);
    coilerCanopy.position.set(-0.18, 1.52, 2.25);
    coilerCanopy.castShadow = true;
    group.add(coilerCanopy);

    const coilerHeadDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.22, 24), stainless);
    coilerHeadDrum.position.set(0, 1.38, 2.35);
    group.add(coilerHeadDrum);

    // Spinning Coiler Disc + Live Cotton Sliver Web feeding down into the Sliver Can!
    const coilerDisc = new THREE.Group();
    coilerDisc.position.set(0, 1.26, 2.35);
    const discPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.03, 20), darkFrame);
    const eccentricNozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.08, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    eccentricNozzle.position.set(0.14, -0.04, 0);
    coilerDisc.add(discPlate, eccentricNozzle);
    group.add(coilerDisc);

    // Sliver Ribbon bridging from Carding Doffer Trumpet into Coiler Top
    const webBridge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.032, 0.92, 10),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    webBridge.rotation.x = Math.PI / 2 - 0.28;
    webBridge.position.set(0, 1.48, 1.86);
    group.add(webBridge);

    // Vertical sliver strand dropping into the active sliver can
    const sliverStrand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.55, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    sliverStrand.position.set(0.08, 1.02, 2.35);
    group.add(sliverStrand);

    // Floor Rotary Turntable Plate under active sliver can
    const turntable = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.03, 24), stainless);
    turntable.position.set(0, 0.015, 2.35);
    group.add(turntable);

    // Active Sliver Can with Dynamic Rising Cotton Coil!
    const activeCanGroup = new THREE.Group();
    activeCanGroup.position.set(0, 0.02, 2.35);
    const emptyShell = buildSliverCanMesh('122', false);
    activeCanGroup.add(emptyShell);

    const cottonRisingMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.302, 0.302, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.92 })
    );
    cottonRisingMesh.position.y = 0.85;
    activeCanGroup.add(cottonRisingMesh);

    const cottonTopCoil = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.08, 10, 22),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 })
    );
    cottonTopCoil.rotation.x = Math.PI / 2;
    cottonTopCoil.position.y = 0.92;
    activeCanGroup.add(cottonTopCoil);

    group.add(activeCanGroup);

    // Industrial 3-Stack Signal Tower Lamp (满桶信号联动灯塔)
    const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10), stainless);
    lampPole.position.set(0.95, 2.02, 1.15);
    group.add(lampPole);

    const towerLightMat = new THREE.MeshBasicMaterial({ color: 0x5b93f5 });
    const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 16), towerLightMat);
    lampHead.position.set(0.95, 2.32, 1.15);
    group.add(lampHead);

    this.cardingUnit.coilerDisc = coilerDisc;
    this.cardingUnit.sliverStrand = sliverStrand;
    this.cardingUnit.activeCanGroup = activeCanGroup;
    this.cardingUnit.cottonRisingMesh = cottonRisingMesh;
    this.cardingUnit.cottonTopCoil = cottonTopCoil;
    this.cardingUnit.towerLightMat = towerLightMat;

    this.scene.add(group);
  }

  /* 1B. Realistic Drawing Frame (并条机: 牵伸主机头 + 高架导条架 + 6只喂入条桶与白色棉条牵引) */
  buildRealisticDrawingFrame(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const greenMachine = new THREE.MeshStandardMaterial({ color: 0x2c554c, roughness: 0.38, metalness: 0.40 });
    const lightHood = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.30, metalness: 0.28 });
    const stainless = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.85 });
    const cottonMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // Rear Drafting Headstock (并条高速牵伸主机头)
    const headBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 1.35), greenMachine);
    headBase.position.set(0, 0.775, -0.88);
    headBase.castShadow = true;
    headBase.receiveShadow = true;
    group.add(headBase);

    const draftingCover = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.46, 1.12), lightHood);
    draftingCover.position.set(0, 1.72, -0.85);
    draftingCover.castShadow = true;
    group.add(draftingCover);

    const hmi = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.22, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    hmi.position.set(0.82, 1.32, -0.19);
    group.add(hmi);

    // Overhead Stainless Power Creel Table (高架导条罗拉架，贴合真实并条机喂入区!)
    const creelBeam = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 2.75), stainless);
    creelBeam.position.set(0, 1.78, 0.55);
    group.add(creelBeam);

    for (const pz of [0.1, 1.65]) {
      for (const px of [-0.84, 0.84]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.78, 10), stainless);
        post.position.set(px, 0.89, pz);
        group.add(post);
      }
    }

    // 5 Fed Sliver Cans under Creel + 1 Open Feed Bay at front-right for Robot Delivery!
    const feedSlots = [
      [-0.48, 0.15, '101'], [0.48, 0.15, '102'],
      [-0.48, 0.98, '103'], [0.48, 0.98, '104'],
      [-0.48, 1.80, '105'],
    ];
    for (const [fx, fz, code] of feedSlots) {
      const can = buildSliverCanMesh(code, true);
      can.position.set(fx, 0, fz);
      group.add(can);

      // Visible white cotton sliver rising from can up to creel guide roller and into drafting head!
      const riseStrand = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8), cottonMat);
      riseStrand.position.set(fx, 1.42, fz);
      group.add(riseStrand);

      const horizStrand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, fz + 0.65, 8),
        cottonMat
      );
      horizStrand.rotation.x = Math.PI / 2;
      horizStrand.position.set(fx * 0.6, 1.83, (fz - 0.65) / 2);
      group.add(horizStrand);
    }

    this.scene.add(group);
  }

  /* 1C. Sliver Can Buffer Zone (S2 条桶暂存区: 满桶与空桶分类暂存) */
  buildSliverBufferZone(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const bufferCans = [
      [-1.15, -0.22, '118', true],
      [-0.38, -0.18, '119', true],
      [0.42, -0.24, '086', false],
      [1.18, -0.16, '087', false],
      [-0.78, 0.56, '125', true],
      [0.78, 0.56, '090', false],
    ];
    for (const [bx, bz, code, isFull] of bufferCans) {
      const can = buildSliverCanMesh(code, isFull);
      can.position.set(bx, 0, bz);
      group.add(can);
    }
    this.scene.add(group);
  }

  /* Standby Dock S0 for 抱桶智行机器人 */
  buildStandbyDock(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0.015, cz);

    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.45).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xff5a26, transparent: true, opacity: 0.08 })
    );
    group.add(pad);

    const border = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.74, 0.02, -0.74),
        new THREE.Vector3(0.74, 0.02, -0.74),
        new THREE.Vector3(0.74, 0.02, 0.74),
        new THREE.Vector3(-0.74, 0.02, 0.74),
      ]),
      new THREE.LineBasicMaterial({ color: 0xff5a26, transparent: true, opacity: 0.36 })
    );
    group.add(border);
    this.scene.add(group);
  }

  /* 2A. Realistic Roving Frame (粗纱机: 车头传动箱 + 上悬锭龙筋 + 16锭粗纱翼锭与粗纱卷装) */
  buildRealisticRovingFrame(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const bodySlate = new THREE.MeshStandardMaterial({ color: 0x263244, roughness: 0.38, metalness: 0.48 });
    const creamPanel = new THREE.MeshStandardMaterial({ color: 0xdce3ec, roughness: 0.32, metalness: 0.25 });
    const flyerMetal = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.80 });
    const rovingYarn = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 });

    // Left Headstock Cabinet (粗纱机车头电控箱)
    const headstock = new THREE.Mesh(new THREE.BoxGeometry(1.10, 1.92, 1.68), creamPanel);
    headstock.position.set(-2.05, 0.96, 0);
    headstock.castShadow = true;
    group.add(headstock);

    // Lower Bobbin Rail & Drafting Bed
    const lowerBed = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.72, 1.48), bodySlate);
    lowerBed.position.set(0.48, 0.36, 0);
    lowerBed.castShadow = true;
    group.add(lowerBed);

    // Upper Overhanging Flyer Rail (悬锭粗纱上龙筋)
    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.34, 1.32), creamPanel);
    upperBeam.position.set(0.48, 1.78, 0);
    upperBeam.castShadow = true;
    group.add(upperBeam);

    // 2 Rows of Suspended Flyers & Plump White Roving Bobbins (粗纱锭翼与粗纱卷)
    for (let sx = -1.25; sx <= 2.20; sx += 0.38) {
      for (const sz of [-0.42, 0.42]) {
        const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.36, 12), rovingYarn);
        bobbin.position.set(sx, 1.02, sz);
        group.add(bobbin);

        const flyer = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.14, 10, 1, true), flyerMetal);
        flyer.position.set(sx, 1.36, sz);
        group.add(flyer);
      }
    }

    // Back-side sliver cans feeding the Roving Frame
    for (const bx of [-0.9, 0.1, 1.1, 2.0]) {
      const can = buildSliverCanMesh('201', true, '#dfe7f2');
      can.scale.setScalar(0.86);
      can.position.set(bx, 0, -1.02);
      group.add(can);
    }

    this.scene.add(group);
  }

  /* 2B. Cross-Section Sliver Buffer & Auto-Charging Station (条桶缓存区 + 自动回充桩) */
  buildCrossSectionBufferAndCharger(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    // Staged Roving & Spinning Sliver Cans
    for (const [bx, bz, code] of [[-0.85, -0.18, '208'], [0.0, -0.18, '209'], [0.85, -0.18, '210'], [-0.42, 0.55, '211'], [0.42, 0.55, '212']]) {
      const can = buildSliverCanMesh(code, true, '#dfe7f2');
      can.scale.setScalar(0.92);
      can.position.set(bx, 0, bz);
      group.add(can);
    }

    // Industrial Auto-Charging Dock (自动回充桩) at left side
    const charger = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.05, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.60 })
    );
    charger.position.set(-1.78, 0.525, 0.1);
    charger.castShadow = true;
    group.add(charger);

    const chargeLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.06, 0.04),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    chargeLed.position.set(-1.78, 0.88, -0.15);
    group.add(chargeLed);

    this.scene.add(group);
  }

  /* 2C. Realistic Vortex / Rotor Spinning Machine (涡流纺/气流纺机: 12组纺纱单元 + 顶置卷装纱 + 下喂入条桶) */
  buildRealisticVortexSpinningMachine(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const darkCabinet = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.55 });
    const silverModule = new THREE.MeshStandardMaterial({ color: 0xdbe4f0, roughness: 0.30, metalness: 0.32 });
    const yarnConeMat = new THREE.MeshStandardMaterial({ color: 0xfafcff, roughness: 0.88 });

    const mainCore = new THREE.Mesh(new THREE.BoxGeometry(4.95, 1.92, 1.65), darkCabinet);
    mainCore.position.y = 0.96;
    mainCore.castShadow = true;
    group.add(mainCore);

    // Modular Vortex Spinning Units along front (-Z facing main corridor)
    for (let sx = -1.95; sx <= 1.95; sx += 0.39) {
      const bay = new THREE.Mesh(new THREE.BoxGeometry(0.31, 1.18, 0.14), silverModule);
      bay.position.set(sx, 0.96, -0.86);
      group.add(bay);

      // Upper cylindrical/cheese yarn package per spinning unit
      const pkg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 14), yarnConeMat);
      pkg.rotation.z = Math.PI / 2;
      pkg.position.set(sx, 1.72, -0.68);
      group.add(pkg);

      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.04, 0.03),
        new THREE.MeshBasicMaterial({ color: 0x60a5fa })
      );
      led.position.set(sx, 1.96, -0.84);
      group.add(led);
    }

    // Small sliver cans tucked under spinning bays
    for (let cxOff = -1.6; cxOff <= 1.6; cxOff += 0.8) {
      const miniCan = buildSliverCanMesh('302', true, '#e8e3d5');
      miniCan.scale.set(0.66, 0.72, 0.66);
      miniCan.position.set(cxOff, 0, -1.06);
      group.add(miniCan);
    }

    this.scene.add(group);
  }

  /* 3A. Realistic Ring Spinning Frame (环锭细纱机: 顶置吊锭粗纱 + 倾斜牵伸区 + 密集细纱管纱阵列 + 集体落纱输送位) */
  buildRealisticRingSpinningFrame(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const frameGreen = new THREE.MeshStandardMaterial({ color: 0x243b4a, roughness: 0.38, metalness: 0.45 });
    const lightCreel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.30, metalness: 0.28 });
    const spindleRailMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.75 });
    const yarnMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
    const tubeTipMat = new THREE.MeshStandardMaterial({ color: 0xff6b35, roughness: 0.4 });

    // Left & Right End Gear / Suction Cabinets
    for (const ex of [-2.82, 2.82]) {
      const endBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.72, 1.48), lightCreel);
      endBox.position.set(ex, 0.86, 0);
      endBox.castShadow = true;
      group.add(endBox);
    }

    // Narrow Central Ring Spinning Bed
    const centerBed = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.78, 1.12), frameGreen);
    centerBed.position.set(0, 0.39, 0);
    centerBed.castShadow = true;
    group.add(centerBed);

    // Overhead Umbrella Roving Creel Canopy (细纱机顶置粗纱吊锭架)
    const topCanopy = new THREE.Mesh(new THREE.BoxGeometry(5.05, 0.10, 1.28), lightCreel);
    topCanopy.position.set(0, 1.92, 0);
    group.add(topCanopy);

    // Hanging Roving Bobbins (上部吊挂粗纱) + Lower Dense Rows of Ring Cops (下部环锭细纱管纱)
    for (let sx = -2.25; sx <= 2.25; sx += 0.25) {
      // Top hanging roving package
      const roving = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 10), yarnMat);
      roving.position.set(sx, 1.62, (sx % 0.5 === 0) ? -0.26 : 0.26);
      group.add(roving);

      // Front & Back Ring Spindle Cops (细纱锭位管纱)
      for (const sz of [-0.62, 0.62]) {
        const cop = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.19, 10), yarnMat);
        cop.position.set(sx, 0.92, sz);
        group.add(cop);

        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.05, 8), tubeTipMat);
        tip.position.set(sx, 1.03, sz);
        group.add(tip);
      }
    }

    // Front Collective Doffing Peg-Tray Conveyor (前侧落纱输送与空管存放对接台)
    const doffShelf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.52, 0.54), spindleRailMat);
    doffShelf.position.set(-0.95, 0.26, 0.98);
    group.add(doffShelf);

    const doffBatch = buildYarnCopBatchMesh('full');
    doffBatch.position.set(-0.95, 0.52, 0.98);
    group.add(doffBatch);

    this.scene.add(group);
  }

  /* 3B. Empty Tube Recycling Bay (W3 空管回收区: 空纱管周转箱与滑道) */
  buildEmptyTubeRecyclingBay(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const rackMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 });
    const binMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.2 });

    const table = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.58, 1.25), rackMat);
    table.position.y = 0.29;
    table.castShadow = true;
    group.add(table);

    for (const bx of [-0.52, 0.52]) {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.28, 0.92), binMat);
      bin.position.set(bx, 0.72, 0);
      group.add(bin);

      const emptyBatch = buildYarnCopBatchMesh('empty');
      emptyBatch.position.set(bx, 0.62, 0);
      group.add(emptyBatch);
    }

    this.scene.add(group);
  }

  /* 3C. Realistic Automatic Cone Winder (自动络筒机: 顶置吹吸风道 + 12锭单锭电清卷绕头 + 大宝塔筒子纱 + 下部喂纱槽) */
  buildRealisticAutoConeWinder(cx, cz) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const bodyDark = new THREE.MeshStandardMaterial({ color: 0x1a2433, roughness: 0.36, metalness: 0.55 });
    const headWhite = new THREE.MeshStandardMaterial({ color: 0xe8edf5, roughness: 0.28, metalness: 0.26 });
    const accentTeal = new THREE.MeshStandardMaterial({ color: 0x2b5876, roughness: 0.35, metalness: 0.45 });
    const coneYarnMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.90 });

    // Main Winder Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.85, 1.88, 1.56), bodyDark);
    chassis.position.y = 0.94;
    chassis.castShadow = true;
    group.add(chassis);

    // Overhead Traveling Blower Rail (自动络筒机标志性顶置巡回吹吸清洁风道)
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.22, 0.68), accentTeal);
    topRail.position.set(0, 2.24, -0.15);
    group.add(topRail);

    // 11 Modular Winding Heads + Conical Yarn Packages (大宝塔筒子纱) + Lower Bobbin Feed Pockets
    for (let wx = -1.90; wx <= 1.90; wx += 0.38) {
      const windingUnit = new THREE.Mesh(new THREE.BoxGeometry(0.31, 1.32, 0.22), headWhite);
      windingUnit.position.set(wx, 1.06, -0.82);
      group.add(windingUnit);

      // Iconic Conical Cheese/Cone Package (宝塔筒子纱) on top cradle
      const conePkg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 0.19, 16), coneYarnMat);
      conePkg.rotation.z = Math.PI / 2;
      conePkg.position.set(wx, 1.86, -0.76);
      group.add(conePkg);

      // Lower yarn cop in feed pocket
      const feedCop = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.16, 8), coneYarnMat);
      feedCop.position.set(wx, 0.34, -0.94);
      group.add(feedCop);
    }

    // Front Feed Magazine Docking Table
    const feedHopper = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.54, 0.48), accentTeal);
    feedHopper.position.set(0, 0.27, -1.06);
    group.add(feedHopper);

    this.scene.add(group);
  }

  createStationPad(def) {
    const group = new THREE.Group();
    group.position.set(def.x, 0.015, def.z);

    const padGeo = new THREE.PlaneGeometry(1.45, 1.25);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshBasicMaterial({
      color: 0x5b93f5,
      transparent: true,
      opacity: 0.09,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.userData = { stationId: def.id };
    group.add(pad);

    const border = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.74, 0.02, -0.64),
        new THREE.Vector3(0.74, 0.02, -0.64),
        new THREE.Vector3(0.74, 0.02, 0.64),
        new THREE.Vector3(-0.74, 0.02, 0.64),
      ]),
      new THREE.LineBasicMaterial({ color: 0x5b93f5, transparent: true, opacity: 0.38 })
    );
    group.add(border);

    this.scene.add(group);

    // Floating HTML spatial badge (pointer-events: none so it NEVER blocks 3D dragging!)
    const el = document.createElement('div');
    el.className = 'spatial-pin';
    el.innerHTML = `<span class="pin-code">${def.id}</span><span class="pin-full">${def.name}</span><span class="pin-short">${def.short}</span>`;
    this.labelsLayer.appendChild(el);

    const stationObj = {
      ...def,
      group,
      pad,
      border,
      pinEl: el,
      fullSpan: el.querySelector('.pin-full'),
      shortSpan: el.querySelector('.pin-short'),
      screenX: -999,
      screenY: -999,
      worldAnchor: new THREE.Vector3(def.pinX ?? def.x, def.pinY ?? 1.55, def.pinZ ?? def.z),
    };
    this.stations.set(def.id, stationObj);
    this.spatialLabels.push(stationObj);
  }

  createCargoByType(type) {
    if (type === 'sliver_empty') return buildSliverCanMesh('088', false);
    if (type === 'dorsal_cans') return buildDorsalDualCansMesh();
    if (type === 'yarn_cops_full') return buildYarnCopBatchMesh('full');
    if (type === 'yarn_tubes_empty') return buildYarnCopBatchMesh('empty');
    return buildSliverCanMesh('122', true);
  }

  /* ==========================================================================
     THREE OFFICIAL ROBOTS FLEET ("一脑多形 · 在线机组")
     ========================================================================== */
  buildFleet() {
    const specs = [
      {
        id: 'YZ-B100',
        name: '抱桶智行机器人',
        role: '抱夹式 · 梳棉条桶',
        speed: 3.6,
        cargoType: 'sliver_full',
        standbyX: -10.2,
        standbyZ: 4.8,
        startX: -10.2,
        startZ: 4.8,
        startYaw: Math.PI,
        builder: buildClampSliverRobotMesh,
      },
      {
        id: 'YZ-D200',
        name: '背桶智运机器人',
        role: '背负式 · 涡流纺/气流纺/粗纱机条桶',
        speed: 4.0,
        cargoType: 'dorsal_cans',
        standbyX: -3.8,
        standbyZ: 0.4,
        startX: -3.8,
        startZ: 0.4,
        startYaw: 0,
        builder: buildDorsalSliverRobotMesh,
      },
      {
        id: 'YZ-G300',
        name: '管纱智送机器人',
        role: '环锭细纱机、自动络筒机 · 管纱搬运',
        speed: 3.9,
        cargoType: 'yarn_cops_full',
        standbyX: 9.2,
        standbyZ: 0.2,
        startX: 9.2,
        startZ: 0.2,
        startYaw: Math.PI,
        builder: buildBobbinShuttleRobotMesh,
      },
    ];

    for (const sp of specs) {
      const rig = sp.builder();
      rig.root.position.set(sp.startX, 0, sp.startZ);
      rig.root.rotation.y = sp.startYaw || 0;
      rig.root.userData = { robotId: sp.id };
      rig.root.traverse((child) => {
        if (child.isMesh) child.userData.robotId = sp.id;
      });
      rig.setGrip(0.85, 0);

      // Subtle selection halo directly beneath robot chassis (NOT a floor path line)
      const haloGeo = new THREE.RingGeometry(0.76, 0.90, 36);
      haloGeo.rotateX(-Math.PI / 2);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xff5a26,
        transparent: true,
        opacity: sp.id === this.selectedRobotId ? 0.86 : 0.0,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.025;
      rig.root.add(halo);

      this.scene.add(rig.root);

      const robot = {
        ...sp,
        rig,
        halo,
        state: 'IDLE', // IDLE | MOVING | CLAMPING | UNLOADING
        aiStage: 1,    // 1:实时感知 2:逻辑推理 3:自主决策 4:独立执行
        statusText: sp.id === 'YZ-B100' ? '待命点候命 · 监听梳棉满桶信号' : '感知待命 · MES 联动在线',
        battery: sp.id === 'YZ-B100' ? 96 : sp.id === 'YZ-D200' ? 93 : 91,
        carryingMesh: null,
        carryingType: null,
        queue: [],
        activeCurve: null,
        curvePoints: [],
        curveLength: 0,
        travelDist: 0,
        actionTimer: 0,
        actionDuration: 0.95,
        targetStationId: null,
        cycleToggle: 0,
      };
      this.robots.push(robot);
    }

    this.emitHudState();
  }

  /* ==========================================================================
     ROBOT DISPATCH, FULL-CAN CARDING AUTOMATION & OBSTACLE AVOIDANCE
     ========================================================================== */
  selectRobot(robotId) {
    this.selectedRobotId = robotId;
    for (const r of this.robots) {
      r.halo.material.opacity = r.id === robotId ? 0.86 : 0.0;
    }
    this.sfx.playTone(620, 0.06, 'sine', 0.022);
    this.emitHudState();
  }

  getSelectedRobot() {
    return this.robots.find((r) => r.id === this.selectedRobotId) || this.robots[0];
  }

  clearRobotCarriedCargo(robot) {
    if (robot.carryingMesh) {
      robot.rig.cargoMount.remove(robot.carryingMesh);
      robot.carryingMesh = null;
      robot.carryingType = null;
    }
  }

  /* Core Requirement 2: 梳棉机—并条机动画：满桶后机器人自动前往搬运 + 空桶回送 + 自动返回待命点 */
  dispatchCardingFullCanCycle(isManualTrigger = false) {
    const b100 = this.robots.find((r) => r.id === 'YZ-B100');
    const s1 = this.stations.get('S1');
    const s3 = this.stations.get('S3');
    if (!b100 || !s1 || !s3) return;

    this.clearRobotCarriedCargo(b100);
    this.cardingUnit.fillProgress = 1.0;
    this.cardingUnit.state = 'IN_TRANSIT';

    b100.queue = [
      {
        type: 'GOTO',
        x: s1.dockX,
        z: s1.dockZ,
        lookX: s1.lookX,
        lookZ: s1.lookZ,
        stationId: 'S1',
        desc: '梳棉满桶触发 · 前往 S1 落桶位',
      },
      {
        type: 'PICKUP',
        stationId: 'S1',
        cargoType: 'sliver_full',
        onPickupHook: 'TAKE_CARDING_FULL_CAN',
        desc: '环抱桶身 · 力控离地抱起满桶',
      },
      {
        type: 'GOTO',
        x: s3.dockX,
        z: s3.dockZ,
        lookX: s3.lookX,
        lookZ: s3.lookZ,
        stationId: 'S3',
        desc: '离地转运满桶 → S3 并条机喂入位',
      },
      {
        type: 'DROPOFF',
        stationId: 'S3',
        cargoType: 'sliver_full',
        label: '梳棉满桶送达并条机喂入位',
        desc: '定点对接 · 卸放满桶至并条喂入位',
      },
      {
        type: 'PICKUP',
        stationId: 'S3',
        cargoType: 'sliver_empty',
        duration: 0.72,
        desc: '同步提取空桶 · 准备回送梳棉机',
      },
      {
        type: 'GOTO',
        x: s1.dockX,
        z: s1.dockZ,
        lookX: s1.lookX,
        lookZ: s1.lookZ,
        stationId: 'S1',
        desc: '空桶回送 → S1 梳棉机落桶位',
      },
      {
        type: 'DROPOFF',
        stationId: 'S1',
        cargoType: 'sliver_empty',
        onDropoffHook: 'RESTORE_CARDING_EMPTY_CAN',
        label: '空桶回送梳棉机落桶位，恢复连续生产',
        desc: '精准卸放空桶 · 梳棉机恢复圈条落棉',
      },
      {
        type: 'GOTO',
        x: b100.standbyX,
        z: b100.standbyZ,
        lookX: b100.standbyX,
        lookZ: 0,
        stationId: null,
        desc: '循环完成 · 自动返回待命点候命',
      },
    ];

    if (isManualTrigger) {
      this.logEvent('⚡ 手动触发「梳棉满桶自动转运」：YZ-B100 抱桶智行机器人立即出动');
      this.onToast('⚡ 梳棉机满桶信号已触发！抱桶智行机器人自动前往搬运');
    } else {
      this.logEvent('[MES 满桶联动] S1 梳棉机落桶位已满桶 → 自动派单抱桶智行机器人前往搬运');
    }
    this.advanceRobotQueue(b100);
  }

  /* Robot 2: 背桶智运机器人（背负式·涡流纺/气流纺/粗纱机条桶） */
  dispatchDorsalCarrierCycle(targetId = 'R2', label = '跨工段背负条桶转运') {
    const d200 = this.robots.find((r) => r.id === 'YZ-D200');
    const r1 = this.stations.get('R1');
    const dst = this.stations.get(targetId);
    if (!d200 || !r1 || !dst) return;

    this.clearRobotCarriedCargo(d200);
    d200.queue = [
      {
        type: 'GOTO',
        x: r1.dockX,
        z: r1.dockZ,
        lookX: r1.lookX,
        lookZ: r1.lookZ,
        stationId: 'R1',
        desc: '跨工序导航 → R1 条桶缓存区',
      },
      {
        type: 'PICKUP',
        stationId: 'R1',
        cargoType: 'dorsal_cans',
        desc: '背负承载平台托举双桶 · 无需侧向抱夹',
      },
      {
        type: 'GOTO',
        x: dst.dockX,
        z: dst.dockZ,
        lookX: dst.lookX,
        lookZ: dst.lookZ,
        stationId: dst.id,
        desc: `背负重载条桶 → ${dst.id} ${dst.name}`,
      },
      {
        type: 'DROPOFF',
        stationId: dst.id,
        cargoType: 'dorsal_cans',
        label,
        desc: `工位精准停靠 · 完成 ${dst.name} 条桶装卸`,
      },
    ];

    this.logEvent(`${d200.name} 接收派单：${label} (R1 → ${dst.id})`);
    this.advanceRobotQueue(d200);
  }

  /* Robot 3: 管纱智送机器人（细纱—络筒满管纱转运 + 空管回送双向流转） */
  dispatchYarnCopBidirectionalCycle( announceToast = false ) {
    const g300 = this.robots.find((r) => r.id === 'YZ-G300');
    const w1 = this.stations.get('W1');
    const w2 = this.stations.get('W2');
    const w3 = this.stations.get('W3');
    if (!g300 || !w1 || !w2 || !w3) return;

    this.clearRobotCarriedCargo(g300);
    g300.queue = [
      {
        type: 'GOTO',
        x: w1.dockX,
        z: w1.dockZ,
        lookX: w1.lookX,
        lookZ: w1.lookZ,
        stationId: 'W1',
        desc: '前往 W1 细纱机落纱位 · 识别满管纱',
      },
      {
        type: 'PICKUP',
        stationId: 'W1',
        cargoType: 'yarn_cops_full',
        desc: '视觉识别数量 · 末端轻柔抓取满管纱',
      },
      {
        type: 'GOTO',
        x: w2.dockX,
        z: w2.dockZ,
        lookX: w2.lookX,
        lookZ: w2.lookZ,
        stationId: 'W2',
        desc: '转运满管纱 → W2 自动络筒机喂纱位',
      },
      {
        type: 'DROPOFF',
        stationId: 'W2',
        cargoType: 'yarn_cops_full',
        label: '满管纱轻柔喂入自动络筒机',
        desc: '轻柔取放喂料 · 零碰撞护纱线',
      },
      {
        type: 'GOTO',
        x: w3.dockX,
        z: w3.dockZ,
        lookX: w3.lookX,
        lookZ: w3.lookZ,
        stationId: 'W3',
        desc: '顺路前往 W3 空管回收区收集空纱管',
      },
      {
        type: 'PICKUP',
        stationId: 'W3',
        cargoType: 'yarn_tubes_empty',
        duration: 0.80,
        desc: '智能清点回收络筒空纱管',
      },
      {
        type: 'GOTO',
        x: w1.dockX,
        z: w1.dockZ,
        lookX: w1.lookX,
        lookZ: w1.lookZ,
        stationId: 'W1',
        desc: '空管回送 → W1 细纱机存放位',
      },
      {
        type: 'DROPOFF',
        stationId: 'W1',
        cargoType: 'yarn_tubes_empty',
        label: '空纱管回送细纱机，完成双向流转闭环',
        desc: '卸放空纱管至细纱机 · 双向流转闭环',
      },
    ];

    this.logEvent(`${g300.name} 执行双向流转：细纱满管送络筒 + 空管回收返细纱`);
    if (announceToast) {
      this.onToast('⚡ 已指派 管纱智送机器人 执行「满管送喂 + 空管回送」双向流转');
    }
    this.advanceRobotQueue(g300);
  }

  runPresetMission(missionKey) {
    this.sfx.dispatch();
    if (missionKey === 'carding' || missionKey === 'sliver') {
      this.selectRobot('YZ-B100');
      this.dispatchCardingFullCanCycle(true);
    } else if (missionKey === 'roving') {
      this.selectRobot('YZ-D200');
      this.onToast('⚡ 已指派 背桶智运机器人 执行「缓存区 → 粗纱机 背负转运」');
      this.dispatchDorsalCarrierCycle('R2', '粗纱条桶跨工段背负转运');
    } else if (missionKey === 'vortex') {
      this.selectRobot('YZ-D200');
      this.onToast('⚡ 已指派 背桶智运机器人 执行「缓存区 → 涡流纺 背负配送」');
      this.dispatchDorsalCarrierCycle('R3', '涡流纺/气流纺条桶背负配送');
    } else if (missionKey === 'bobbin') {
      this.selectRobot('YZ-G300');
      this.dispatchYarnCopBidirectionalCycle(true);
    }
  }

  commandSelectedRobotToStation(stationId) {
    const st = this.stations.get(stationId);
    if (!st) return;

    // Auto-select matching specialist robot if user clicks a domain station, or use currently selected robot
    const robot = this.getSelectedRobot();
    this.sfx.dispatch();

    if ((stationId === 'S1' || stationId === 'S3') && robot.id === 'YZ-B100') {
      this.dispatchCardingFullCanCycle(true);
      return;
    }

    robot.queue = [
      {
        type: 'GOTO',
        x: st.dockX,
        z: st.dockZ,
        lookX: st.lookX,
        lookZ: st.lookZ,
        stationId,
        desc: `前往工位 ${st.id} ${st.name}`,
      },
    ];

    if (robot.carryingMesh) {
      robot.queue.push({
        type: 'DROPOFF',
        stationId,
        cargoType: robot.carryingType || robot.cargoType,
        onDropoffHook: stationId === 'S1' ? 'RESTORE_CARDING_EMPTY_CAN' : null,
        label: `定点对接卸放 → ${st.name}`,
        desc: `定点对接卸放 · ${st.name}`,
      });
    } else {
      robot.queue.push({
        type: 'PICKUP',
        stationId,
        cargoType: robot.id === 'YZ-D200' ? 'dorsal_cans' : robot.id === 'YZ-G300' ? st.cargoType : st.cargoType,
        onPickupHook: stationId === 'S1' ? 'TAKE_CARDING_FULL_CAN' : null,
        desc: `具身感知作业 · ${st.name}`,
      });
    }

    this.logEvent(`手动调度 ${robot.name} → [${st.id} ${st.name}]`);
    this.onToast(`🎯 ${robot.name} 已前往目标工位：${st.id} ${st.name}`);
    this.advanceRobotQueue(robot);
  }

  commandSelectedRobotToPoint(wx, wz) {
    if (!this.nav.isWalkableWorld(wx, wz, false)) {
      this.onToast('⚠️ 该区域为纺织机台安全区，请点击车间通道或工位', true);
      return;
    }
    const robot = this.getSelectedRobot();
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
        desc: `自主避障行驶至 (${wx.toFixed(1)}, ${wz.toFixed(1)})`,
      },
    ];
    this.logEvent(`${robot.name} 自主导航规划 → 坐标 (${wx.toFixed(1)}, ${wz.toFixed(1)})`);
    this.onToast(`🧭 ${robot.name} 正在自主前往指定位置`);
    this.advanceRobotQueue(robot);
  }

  advanceRobotQueue(robot) {
    if (!robot.queue || robot.queue.length === 0) {
      robot.state = 'IDLE';
      robot.aiStage = 1;
      robot.statusText =
        robot.id === 'YZ-B100'
          ? '待命点候命 · 监听梳棉满桶信号'
          : '感知待命 · MES 联动在线';
      robot.targetStationId = null;
      robot.rig.scanCone.material.opacity = 0;
      this.emitHudState();
      return;
    }

    const step = robot.queue[0];
    robot.targetStationId = step.stationId || null;

    if (step.type === 'GOTO') {
      this.planRobotTrajectory(robot, step.x, step.z);
      robot.state = 'MOVING';
      robot.aiStage = 3;
      robot.statusText = step.desc;
      robot.rig.scanCone.material.opacity = 0.06;
    } else if (step.type === 'PICKUP') {
      robot.state = 'CLAMPING';
      robot.aiStage = 2;
      robot.statusText = step.desc;
      robot.actionTimer = 0;
      robot.actionDuration = step.duration || 1.05;
      robot.rig.scanCone.material.opacity = 0.20;
      this.sfx.clamp();
    } else if (step.type === 'DROPOFF') {
      robot.state = 'UNLOADING';
      robot.aiStage = 4;
      robot.statusText = step.desc;
      robot.actionTimer = 0;
      robot.actionDuration = step.duration || 0.95;
      robot.rig.scanCone.material.opacity = 0.14;
      this.sfx.clamp();
    }
    this.emitHudState();
  }

  /* Pure Invisible Spline Path Planning — ZERO floor running lines drawn! */
  planRobotTrajectory(robot, tx, tz) {
    const sx = robot.rig.root.position.x;
    const sz = robot.rig.root.position.z;
    const waypoints = this.nav.findPath(sx, sz, tx, tz);

    if (waypoints.length < 2) {
      waypoints.push(new THREE.Vector3(tx, 0.02, tz));
    }

    const curve = new THREE.CatmullRomCurve3(waypoints, false, 'catmullrom', 0.22);
    robot.activeCurve = curve;
    robot.curveLength = Math.max(0.01, curve.getLength());
    robot.travelDist = 0;
    robot.curvePoints = curve.getSpacedPoints(Math.max(16, Math.ceil(robot.curveLength * 4)));
  }

  /* Dynamic Obstacle Avoidance Test */
  dropDynamicObstacle(customPos = null) {
    if (this.nav.dynamicObstacles.length >= 5) {
      const oldest = this.nav.dynamicObstacles.shift();
      this.scene.remove(oldest.mesh);
    }

    let ox = 0;
    let oz = 0;

    if (customPos) {
      ox = customPos.x;
      oz = customPos.z;
    } else {
      const movingRobot = this.robots.find((r) => r.state === 'MOVING' && r.activeCurve) || this.getSelectedRobot();
      if (movingRobot.state === 'MOVING' && movingRobot.activeCurve) {
        const aheadT = Math.min(0.82, (movingRobot.travelDist + 2.8) / movingRobot.curveLength);
        const pt = movingRobot.activeCurve.getPointAt(aheadT);
        ox = pt.x;
        oz = pt.z;
      } else {
        ox = -4.5 + (Math.random() - 0.5) * 4.0;
        oz = (Math.random() - 0.5) * 1.6;
      }
    }

    if (!this.nav.isWalkableWorld(ox, oz, true)) {
      ox = -4.8;
      oz = 0.0;
    }

    const obGroup = new THREE.Group();
    obGroup.position.set(ox, 0, oz);

    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.70, 0.84),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.2 })
    );
    crate.position.y = 0.35;
    crate.castShadow = true;
    obGroup.add(crate);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.21, 0.54, 16),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    cone.position.set(0, 0.96, 0);
    obGroup.add(cone);

    this.scene.add(obGroup);
    const obEntry = { id: Date.now(), x: ox, z: oz, radius: 0.62, mesh: obGroup };
    this.nav.dynamicObstacles.push(obEntry);
    this.spawnFloorPulse(ox, oz, 0xffb020);
    this.sfx.alert();

    let replannedAny = false;
    for (const r of this.robots) {
      if (r.state === 'MOVING' && r.queue.length > 0 && this.nav.pathIntersectsObstacle(r.curvePoints, obEntry)) {
        const goal = r.queue[0];
        r.aiStage = 1;
        this.planRobotTrajectory(r, goal.x, goal.z);
        this.replanCount += 1;
        replannedAny = true;
        this.logEvent(`[动态避障] ${r.name} 实时识别障碍 → 16ms 自主规划绕行路径`, true);
      }
    }

    if (replannedAny) {
      this.onToast('🚧 感知到通道障碍物！机器人已无轨自主避障绕行', true);
    } else {
      this.logEvent(`已在通道投放临时障碍物 (${ox.toFixed(1)}, ${oz.toFixed(1)})，具身感知实时避让`, true);
      this.onToast('🚧 已投放临时障碍物，途经机器人将自主避让', true);
    }
    this.emitHudState();
  }

  clearObstacles() {
    for (const ob of this.nav.dynamicObstacles) {
      this.scene.remove(ob.mesh);
    }
    this.nav.dynamicObstacles = [];
    this.onToast('✨ 已清除车间全部临时障碍物');
    this.logEvent('车间通道临时障碍物已清除');
    this.emitHudState();
  }

  toggleSwarmAuto(forceVal = null) {
    this.swarmAuto = forceVal !== null ? forceVal : !this.swarmAuto;
    if (this.swarmAuto) {
      this.onToast('🤖 全场多机协同循环作业已开启');
      this.triggerSecondaryAutoCycles();
    } else {
      this.onToast('🕹️ 已切换手动点选调度（梳棉满桶仍支持点击任务测试）');
    }
    this.emitHudState();
    return this.swarmAuto;
  }

  triggerSecondaryAutoCycles() {
    if (!this.swarmAuto) return;
    const d200 = this.robots.find((r) => r.id === 'YZ-D200');
    const g300 = this.robots.find((r) => r.id === 'YZ-G300');

    if (d200 && d200.state === 'IDLE') {
      const nextTarget = d200.cycleToggle % 2 === 0 ? 'R2' : 'R3';
      d200.cycleToggle += 1;
      this.dispatchDorsalCarrierCycle(
        nextTarget,
        nextTarget === 'R2' ? '粗纱机条桶跨工段背负转运' : '涡流纺工位条桶背负配送'
      );
    }

    if (g300 && g300.state === 'IDLE') {
      this.dispatchYarnCopBidirectionalCycle(false);
    }
  }

  setCameraPreset(mode) {
    this.cameraMode = mode;
    this.lastChasePos = null;
    const isNarrow = (this.container.clientWidth || 1200) < 680;
    if (mode === 'overview') {
      this.tweenCamera(
        { x: 0, y: isNarrow ? 27.5 : 30.0, z: isNarrow ? 36.8 : 40.0 },
        { x: 0, y: 0.2, z: 0.2 }
      );
    } else if (mode === 'workshop') {
      // Close-up onto Carding -> Drawing Sliver Can Transfer!
      this.tweenCamera({ x: -11.0, y: 7.4, z: 7.8 }, { x: -11.2, y: 0.9, z: -4.2 });
    } else if (mode === 'top') {
      this.tweenCamera({ x: 0, y: 31.8, z: 2.0 }, { x: 0, y: 0, z: 0 });
    } else if (mode === 'chase') {
      const sel = this.getSelectedRobot();
      if (sel) {
        const rp = sel.rig.root.position;
        this.lastChasePos = rp.clone();
        this.tweenCamera({ x: rp.x - 5.2, y: 6.6, z: rp.z + 7.8 }, { x: rp.x, y: 0.9, z: rp.z });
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
      window.gsap.to(this.camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: 0.92, ease: 'power3.out' });
      window.gsap.to(this.controls.target, { x: target.x, y: target.y, z: target.z, duration: 0.92, ease: 'power3.out' });
    } else {
      this.camera.position.set(pos.x, pos.y, pos.z);
      this.controls.target.set(target.x, target.y, target.z);
    }
  }

  spawnFloorPulse(x, z, colorHex) {
    const geo = new THREE.RingGeometry(0.18, 0.30, 28);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.set(x, 0.035, z);
    this.scene.add(ring);
    this.pulseRings.push({ mesh: ring, age: 0 });
  }

  /* ==========================================================================
     POINTER INTERACTION & RAYCASTING (Zero Floor Drag Lines)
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
        if (dx <= 56 && dy >= -28 && dy <= 4) {
          return st.id;
        }
      }
      return null;
    };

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
            e.stopImmediatePropagation();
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

        // Show target station reticle ONLY — strictly NO floor trajectory line!
        this.dragTargetReticle.position.set(targetX, 0.04, targetZ);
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
          this.hoverRing.material.opacity = 0.72;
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
          this.hoverRing.material.opacity = 0.48;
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

    dom.addEventListener('pointerup', (e) => {
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);

      if (this.draggingRobot) {
        const draggedBot = this.draggingRobot;
        const snapId = this.dragSnapStationId;
        const floorPt = this.dragFloorTarget;
        this.draggingRobot = null;
        this.dragSnapStationId = null;
        this.dragFloorTarget = null;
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
          this.onToast(`🤖 已选中「${draggedBot.name}」：可点击工位或按住拖向目标点位`);
        }
        return;
      }

      if (moved > 6) return;

      const { localX, localY } = updateNdc(e.clientX, e.clientY);

      const pinId = hitStationPin2D(localX, localY);
      if (pinId && !this.obstaclePlacementMode) {
        this.commandSelectedRobotToStation(pinId);
        return;
      }

      this.raycaster.setFromCamera(this.pointer, this.camera);

      const pads = Array.from(this.stations.values()).map((s) => s.pad);
      const padHits = this.raycaster.intersectObjects(pads, false);
      if (padHits.length > 0 && !this.obstaclePlacementMode) {
        const sid = padHits[0].object.userData.stationId;
        if (sid) {
          this.commandSelectedRobotToStation(sid);
          return;
        }
      }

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
     60FPS FRAME LOOP: LIVE CARDING FILLING + ROBOT KINEMATICS
     ========================================================================== */
  animate() {
    requestAnimationFrame(() => this.animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.updateCardingSimulation(dt, elapsed);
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

    this.controls.target.x = Math.max(-16.5, Math.min(16.5, this.controls.target.x));
    this.controls.target.y = Math.max(-0.5, Math.min(3.0, this.controls.target.y));
    this.controls.target.z = Math.max(-10.5, Math.min(10.5, this.controls.target.z));

    if (this.dragTargetReticle && this.dragTargetReticle.visible) {
      this.dragTargetReticle.scale.setScalar(1 + Math.sin(elapsed * 7.0) * 0.10);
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

  /* Live Carding Machine Sliver-Can Filling & Auto-Dispatch Trigger */
  updateCardingSimulation(dt, elapsed) {
    const cu = this.cardingUnit;
    if (!cu.coilerDisc) return;

    const s1 = this.stations.get('S1');

    if (cu.state === 'FILLING') {
      cu.coilerDisc.rotation.y = elapsed * 5.2;
      cu.sliverStrand.visible = true;
      cu.activeCanGroup.visible = true;

      cu.fillProgress = Math.min(1.0, cu.fillProgress + cu.fillRate * dt);
      // Rise coiled cotton sliver inside the sliver can from y=0.35 up to y=1.05!
      const riseY = 0.34 + cu.fillProgress * 0.70;
      cu.cottonRisingMesh.visible = true;
      cu.cottonTopCoil.visible = true;
      cu.cottonRisingMesh.position.y = riseY;
      cu.cottonTopCoil.position.y = riseY + 0.045;
      cu.cottonTopCoil.rotation.z = elapsed * 2.5;
      cu.towerLightMat.color.setHex(0x5b93f5);

      const pct = Math.round(cu.fillProgress * 100);
      if (s1 && pct !== cu.lastPinPct) {
        cu.lastPinPct = pct;
        s1.fullSpan.textContent = `梳棉落桶位 · ${pct}%`;
        s1.shortSpan.textContent = `梳棉${pct}%`;
      }

      if (cu.fillProgress >= 1.0) {
        cu.state = 'FULL_CALLING';
        cu.sliverStrand.visible = false;
        this.spawnFloorPulse(-13.8, -4.85, 0xff5a26);
        if (s1) {
          s1.fullSpan.textContent = '梳棉落桶位 · 满桶!';
          s1.shortSpan.textContent = '满桶!';
        }
      }
    } else if (cu.state === 'FULL_CALLING') {
      // Blink signal tower in bright Signal Orange & auto-dispatch 抱桶智行机器人 as soon as available!
      const blink = Math.sin(elapsed * 10.0) > 0;
      cu.towerLightMat.color.setHex(blink ? 0xff5a26 : 0x7c2d12);

      const b100 = this.robots.find((r) => r.id === 'YZ-B100');
      if (b100 && b100.state === 'IDLE' && this.swarmAuto) {
        this.dispatchCardingFullCanCycle(false);
      }
    } else if (cu.state === 'IN_TRANSIT') {
      const blink = Math.sin(elapsed * 8.0) > 0;
      cu.towerLightMat.color.setHex(blink ? 0xff5a26 : 0xf59e0b);
    } else if (cu.state === 'WAITING_EMPTY') {
      cu.sliverStrand.visible = false;
      cu.activeCanGroup.visible = false;
      cu.towerLightMat.color.setHex(0xf59e0b);
      if (s1 && cu.lastPinPct !== -2) {
        cu.lastPinPct = -2;
        s1.fullSpan.textContent = '梳棉落桶位 · 待空桶';
        s1.shortSpan.textContent = '待空桶';
      }
    }
  }

  updateRobots(dt, elapsed) {
    let hudDirty = false;

    for (const r of this.robots) {
      if (r.rig.lidarPuck) r.rig.lidarPuck.rotation.y = elapsed * 8.2;
      if (r.id === this.selectedRobotId) {
        r.halo.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.05);
      }

      if (r.state === 'MOVING' && r.activeCurve) {
        r.travelDist += r.speed * dt;
        const u = Math.min(1, r.travelDist / r.curveLength);
        const pos = r.activeCurve.getPointAt(u);
        r.rig.root.position.set(pos.x, 0, pos.z);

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
          this.advanceRobotQueue(r);
          hudDirty = true;
        }
      } else if (r.state === 'CLAMPING') {
        r.actionTimer += dt;
        const p = Math.min(1, r.actionTimer / r.actionDuration);
        const openRatio = Math.max(0, 1 - p * 2.0);
        const liftH = p > 0.5 ? (p - 0.5) * 2.0 * 0.20 : 0;
        r.rig.setGrip(openRatio, liftH);

        if (p >= 0.52 && !r.carryingMesh) {
          const step = r.queue[0];
          const cType = step.cargoType || r.cargoType;
          r.carryingMesh = this.createCargoByType(cType);
          r.carryingType = cType;
          r.carryingMesh.scale.setScalar(0.90);
          r.rig.cargoMount.add(r.carryingMesh);

          if (step.onPickupHook === 'TAKE_CARDING_FULL_CAN') {
            this.cardingUnit.activeCanGroup.visible = false;
            this.cardingUnit.state = 'WAITING_EMPTY';
          }
        }

        if (p >= 1) {
          r.queue.shift();
          this.advanceRobotQueue(r);
          hudDirty = true;
        }
      } else if (r.state === 'UNLOADING') {
        r.actionTimer += dt;
        const p = Math.min(1, r.actionTimer / r.actionDuration);
        const liftH = p < 0.5 ? (1 - p * 2.0) * 0.20 : 0;
        const openRatio = p >= 0.5 ? (p - 0.5) * 2.0 * 0.85 : 0;
        r.rig.setGrip(openRatio, liftH);

        if (p >= 0.52 && r.carryingMesh) {
          const step = r.queue[0];
          r.rig.cargoMount.remove(r.carryingMesh);
          r.carryingMesh = null;
          r.carryingType = null;
          this.completedTasks += 1;
          this.sfx.complete();

          if (step && step.onDropoffHook === 'RESTORE_CARDING_EMPTY_CAN') {
            this.cardingUnit.fillProgress = 0.06;
            this.cardingUnit.lastPinPct = -1;
            this.cardingUnit.activeCanGroup.visible = true;
            this.cardingUnit.state = 'FILLING';
          }
        }

        if (p >= 1) {
          const doneStep = r.queue.shift();
          if (doneStep && doneStep.label) {
            this.logEvent(`✓ ${r.name} 完成「${doneStep.label}」`);
          }
          this.advanceRobotQueue(r);
          hudDirty = true;
          if (this.swarmAuto && r.queue.length === 0 && r.id !== 'YZ-B100') {
            setTimeout(() => this.triggerSecondaryAutoCycles(), 500);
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
        item.mesh.scale.setScalar(1 + t * 2.6);
        item.mesh.material.opacity = (1 - t) * 0.82;
      }
    }
  }

  updateSpatialLabels() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;

    const sel = this.getSelectedRobot();
    const activeTarget = sel ? sel.targetStationId : null;
    const cardingFullAlert = this.cardingUnit.state === 'FULL_CALLING';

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
      st.pinEl.classList.toggle('is-target', st.id === activeTarget || (st.id === 'S1' && cardingFullAlert));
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
