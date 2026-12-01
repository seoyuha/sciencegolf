/* © seoyuha. All rights reserved. 무단 복제·배포·수정 금지
   사이언스 미니골프 — 3D 화면 (three.js). 물리는 그대로 2D(서버), 화면만 입체로 그려요.
   2D 좌표 (x, y) → 3D (x, 0, y). 공은 지름 22. */
import * as THREE from './vendor/three.module.min.js';

const G = window.GolfShared, MAPS = G.MAPS, BR = G.BR;
const ASSET = 'img/3d/';
/* 코스별 꾸밈: 배경, 코스 바닥, 테이블 바닥, 둘레(연석), 터널, 기본 장애물 그림, 둘레 소품 */
const TH = [
  { k:'classroom', bg:'classroom', lane:'checker_grass', floor:'wood', curb:'stone', tun:'classroom', bump:'eraser', block:'stationery_cup', water:'#f4f6ff', props:['crate','brick_wall','grass_wall','wood_bridge','obj:book_stack','obj:globe','obj:stationery_cup','obj:milk_carton'], arch:'book_arch' },
  { k:'candy', bg:'candy', lane:'checker_grass', floor:'cookie', curb:'frosting', tun:'candy', bump:'jelly_green', block:'lollipop', water:'#8a5230', props:['cake_wall','candy_wall','cookie_wall','cherry_tree','obj:lollipop','obj:macarons','obj:gummy_bear','obj:jelly_green'], arch:'donut_arch' },
  { k:'cafeteria', bg:'cafeteria', lane:'checker_grass', floor:'bath_tile', curb:'stone', tun:'cafeteria', bump:'rice_ball', block:'milk_carton', water:'#f0a54a', props:['crate','fountain','brick_wall','obj:milk_carton','obj:rice_ball','obj:spoon'], arch:'rainbow_arch' },
  { k:'pirate', bg:'pirate', lane:'checker_grass', floor:'sand', curb:'wood', tun:'jungle', bump:'spring_pad', block:'barrel', water:'#ffffff', props:['palm','treasure_closed','rope_fence','rope_bridge','crate','obj:barrel','obj:rocks','palm'], arch:'vine_arch' },
  { k:'ice', bg:'ice', lane:'ice', floor:'snow', curb:'snow', tun:'ice', bump:'snowman', block:'ice_crystals', water:'#bfe9ff', props:['pine','ice_wall','crystal_wall','ice_bridge','obj:snowman','obj:ice_crystals','pine','obj:penguin'], arch:'ice_arch' },
  { k:'bathhouse', bg:'bathhouse', lane:'checker_grass', floor:'bath_tile', curb:'stone', tun:'bathhouse', bump:'rubber_duck', block:'soap', water:'#ffffff', props:['bath_tile_wall','fountain','cherry_tree','obj:rubber_duck','obj:soap','obj:hot_tub'], arch:'stone_bridge' },
  { k:'dinosaur', bg:'dinosaur', lane:'checker_grass', floor:'dirt', curb:'stone', tun:'volcano', bump:'dinosaur_egg', block:'fossil', water:'lava', props:['fossil_skull','palm','pine','vine_arch','obj:triceratops','obj:dinosaur_egg','obj:fossil','obj:rocks'], arch:'fossil_arch' },
  { k:'amusement', bg:'amusement', lane:'checker_grass', floor:'stone', curb:'stone', tun:'amusement', bump:'star_bumper', block:'spring', water:'#ffffff', props:['flower_balustrade','fountain','star_pad','cherry_tree','obj:star_bumper','obj:spring','loop_ring'], arch:'rainbow_arch' },
  { k:'library', bg:'library', lane:'checker_grass', floor:'wood', curb:'stone', tun:'library', bump:'magic_book', block:'book_stack', water:'#6a5ad0', props:['crate','flower_balustrade','obj:book_stack','obj:globe','obj:magic_book','obj:open_book'], arch:'book_arch' },
  { k:'space', bg:'space', lane:'space_hex', floor:'space_panel', curb:'metal', tun:'space', bump:'meteor', block:'ringed_planet', water:'#ffffff', props:['neon_barrier','space_wall','glass_tunnel','obj:ringed_planet','obj:meteor','obj:ufo','space_arch'], arch:'space_arch' }
];
/* 코스별 새 그래픽(02 시트): 소품 8종, 범퍼·차단물, 길 바닥, 둘레 바닥, 옆면, 작은 지도 틀 */
const PROPS = {"classroom": ["crayon-box", "eraser-mound", "glue", "lamp", "notebooks", "paperclips", "pencil-cup", "ruler"], "candy": ["candy-cane", "chocolate", "cookie-jar", "cupcake", "donut", "gummy-bear", "jelly", "lollipops"], "cafeteria": ["fruit", "meal-tray", "menu-board", "milk", "rice-cooker", "rolls", "soup-pot", "utensils"], "pirate": ["barrel", "flag", "lantern", "lifebuoy", "palm", "rope", "ships-wheel", "treasure"], "ice": ["crystals", "ice-arch", "ice-floe", "igloo", "lantern", "penguin", "snowman", "snowy-tree"], "bathhouse": ["bucket", "duck", "mirror", "outdoor-pool", "soap", "steam-vent", "stool", "towels"], "dinosaur": ["ammonite", "bones", "egg", "fern", "footprint", "lava-rock", "skull", "volcano"], "amusement": ["balloons", "cannon", "carousel", "drum", "ferris-wheel", "popcorn", "ticket-booth", "train"], "library": ["armchair", "books", "card-catalog", "globe", "hourglass", "ladder", "picture-book", "reading-lamp"], "space": ["dome", "drone", "energy-core", "moon-rock", "ringed-planet", "robot", "satellite", "ufo-tower"]};
const OBS = {"classroom": ["blocker-ruler", "bumper-eraser"], "candy": ["blocker-cookie-gate", "bumper-jelly"], "cafeteria": ["blocker-meal-tray", "bumper-rice-ball"], "pirate": ["blocker-crate", "bumper-barrel"], "ice": ["blocker-ice-wall", "bumper-crystal"], "bathhouse": ["blocker-wooden-pool", "bumper-bubbles"], "dinosaur": ["blocker-crossed-bones", "bumper-egg"], "amusement": ["blocker-ticket-gate", "bumper-drum"], "library": ["blocker-book-cart", "bumper-books"], "space": ["blocker-energy-gate", "bumper-planet"]};
const MFRAME = {"candy": "candy", "classroom": "classroom", "ice": "ice", "pirate": "pirate", "space": "space", "cafeteria": "classroom", "bathhouse": "ice", "dinosaur": "pirate", "amusement": "candy", "library": "classroom"};
const MAT = { checker_grass:[.92,0], grass:[.92,0], frosting:[.8,0], ice:[.25,.05], wood:[.65,0], cookie:[.85,0], bath_tile:[.35,0], sand:[.95,0], snow:[.9,0], dirt:[.9,0], stone:[.8,0], space_panel:[.5,.4], space_hex:[.55,.3], metal:[.4,.6], chocolate:[.6,0], pond:[.2,0], pool_water:[.2,0], lava:[.6,0] };

/* ---------- 텍스처 ---------- */
const loader = new THREE.TextureLoader(), TC = new Map();
function tex(url, { rep = 0, srgb = true } = {}) {
  const key = url + '|' + rep;
  if (TC.has(key)) return TC.get(key);
  const t = loader.load(url);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
  t.anisotropy = 4;
  TC.set(key, t);
  return t;
}
function mat(name, rep, extra) {
  const [ro, me] = MAT[name] || [.8, 0];
  return new THREE.MeshStandardMaterial(Object.assign({ map: tex(`${ASSET}tex/${name}.webp`, { rep }), normalMap: tex(`${ASSET}tex/${name}_n.webp`, { rep, srgb: false }), normalScale: new THREE.Vector2(.7, .7), roughness: ro, metalness: me }, extra || {}));
}
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const SHADOW = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
const objSrc = (n) => n.startsWith('obj:') ? `img/obj/${n.slice(4)}.webp` : n.startsWith('c:') ? `${ASSET}cprop/${n.slice(2)}.webp` : `${ASSET}props/${n}.webp`;

/* 세워 둔 그림(빌보드): 바닥 가운데가 (x, y) */
function bill(src, h, x, y, opt = {}) {
  const t = tex(src);
  const m = new THREE.SpriteMaterial({ map: t, alphaTest: .35, depthWrite: true, fog: opt.fog !== false });
  const s = new THREE.Sprite(m);
  s.center.set(.5, opt.cy != null ? opt.cy : .04);
  s.userData.h = h;
  const fit = () => { const im = t.image; if (im && im.width) s.scale.set(h * im.width / im.height, h, 1); };
  if (t.image && t.image.width) fit(); else { s.scale.set(h, h, 1); const iv = setInterval(() => { if (t.image && t.image.width) { fit(); clearInterval(iv); } }, 120); }
  s.position.set(x, opt.y || 0, y);
  return s;
}
function blob(x, y, r, a = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: SHADOW, transparent: true, depthWrite: false, opacity: a }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, .35, y); m.renderOrder = 1; return m;
}
function decal(src, w, h, x, y, rot, opt = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(Object.assign({ map: typeof src === 'string' ? tex(src) : src, transparent: true, depthWrite: false, alphaTest: .02 }, opt)));
  m.rotation.x = -Math.PI / 2; m.rotation.z = -(rot || 0); m.position.set(x, opt.y || .5, y); m.renderOrder = 2; return m;
}

/* ---------- 코스 테두리 찾기 (마칭 스퀘어) ---------- */
function laneLoops(m, bx) {
  const S = 3, x0 = bx[0] - 20, y0 = bx[2] - 20, nx = Math.ceil((bx[1] - bx[0] + 40) / S), ny = Math.ceil((bx[3] - bx[2] + 40) / S), v = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[j * (nx + 1) + i] = G.laneDepth(m, x0 + i * S, y0 + j * S).depth;
  const V = (i, j) => v[j * (nx + 1) + i], segs = [];
  const lerp = (a, b, pa, pb) => { const t = a / (a - b); return [pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t]; };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = [[x0 + i * S, y0 + j * S], [x0 + (i + 1) * S, y0 + j * S], [x0 + (i + 1) * S, y0 + (j + 1) * S], [x0 + i * S, y0 + (j + 1) * S]];
    const a = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)];
    const e = [];
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; if ((a[k] > 0) !== (a[k2] > 0)) e.push(lerp(a[k], a[k2], p[k], p[k2])); }
    if (e.length === 2) segs.push(e); else if (e.length === 4) { segs.push([e[0], e[1]]); segs.push([e[2], e[3]]); }
  }
  // 이어 붙이기
  const key = (q) => Math.round(q[0] * 10) + ',' + Math.round(q[1] * 10), adj = new Map();
  segs.forEach((s, i) => { for (const q of s) { const k = key(q); if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); } });
  const used = new Uint8Array(segs.length), loops = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1;
    const loop = [segs[i][0], segs[i][1]];
    for (let guard = 0; guard < 20000; guard++) {
      const last = loop[loop.length - 1], c = adj.get(key(last)) || [];
      const n = c.find((j) => !used[j]); if (n == null) break; used[n] = 1;
      const s = segs[n]; loop.push(key(s[0]) === key(last) ? s[1] : s[0]);
    }
    if (loop.length > 12) loops.push(simplifyClosed(loop, .45));
  }
  return loops;
}
function simplifyClosed(l, eps) {
  const p = l.slice(); if (Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < .5) p.pop();
  let k = 0, bd = 0; p.forEach((q, i) => { const d = Math.hypot(q[0] - p[0][0], q[1] - p[0][1]); if (d > bd) { bd = d; k = i; } });
  const A = simplify(p.slice(0, k + 1), eps), B = simplify(p.slice(k).concat([p[0]]), eps);
  return A.concat(B.slice(1, -1));
}
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, ay] = pts[a], [bx, by] = pts[b], L = Math.hypot(bx - ax, by - ay) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (ay - pts[i][1]) - (ax - pts[i][0]) * (by - ay)) / L; if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return pts.filter((_, i) => keep[i]);
}
const area = (l) => { let s = 0; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

/* ---------- 장면 만들기 ---------- */
let scene = null, builtMap = -1, W = null;
function disposeScene() {
  if (!scene) return;
  scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm.dispose()); } });
  scene = null;
}
function build(mi) {
  disposeScene();
  const m = MAPS[mi], th = TH[mi] || TH[0];
  scene = new THREE.Scene();
  W = { mi, m, th, dyn: [], balls: new Map(), fx: [], occ: [], occM: [], deco: [], t0: performance.now() };
  { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; m.path.forEach(([x, y, w]) => { x0 = Math.min(x0, x - w); x1 = Math.max(x1, x + w); y0 = Math.min(y0, y - w); y1 = Math.max(y1, y + w); }); W.cx = (x0 + x1) / 2; W.cz = (y0 + y1) / 2; W.bx = [x0, x1, y0, y1]; W.sx = x1 - x0; W.sz = y1 - y0; }
  // 빛
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9c8a6a, 1.55));
  const sun = new THREE.DirectionalLight(0xfff4dd, 1.5); sun.position.set(320, 700, -260); scene.add(sun);
  // 먼 배경 (원통 파노라마)
  const bgT = tex(`${ASSET}bg/${th.bg}.webp`); bgT.wrapS = THREE.RepeatWrapping; bgT.repeat.set(2, 1);
  const R = Math.max(2400, Math.max(W.sx, W.sz) * .75 + 1300), CH = 1230 * R / 1750, cyl = new THREE.Mesh(new THREE.CylinderGeometry(R, R, CH, 64, 1, true), new THREE.MeshBasicMaterial({ map: bgT, side: THREE.BackSide, fog: false }));
  cyl.position.set(W.cx, CH / 2 - 170, W.cz); scene.add(cyl);
  const sky = new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ color: th.k === 'space' ? 0x1b1640 : 0xbfe6ff, side: THREE.BackSide, fog: false }));
  sky.rotation.x = -Math.PI / 2; sky.position.set(W.cx, CH - 171, W.cz); scene.add(sky);
  // 테이블(바닥)
  const surT = tex(`${ASSET}surr/${th.k}.webp`, { rep: 1 }); const fl = new THREE.Mesh(new THREE.CircleGeometry(R - 10, 64), new THREE.MeshStandardMaterial({ map: surT, roughness: .9 }));
  const fuv = fl.geometry.attributes.uv, fpos = fl.geometry.attributes.position;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fpos.getX(i) / 620, fpos.getY(i) / 620);
  fl.rotation.x = -Math.PI / 2; fl.position.set(W.cx, -6, W.cz); scene.add(fl);
  // 코스 바닥 + 연석
  const loops = laneLoops(m, W.bx).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  if (loops.length) {
    const outer = loops[0].slice(); if (area(outer) < 0) outer.reverse();
    const shape = new THREE.Shape(outer.map((p) => new THREE.Vector2(p[0], -p[1])));
    for (let k = 1; k < loops.length; k++) { const h = loops[k].slice(); if (area(h) > 0) h.reverse(); shape.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], -p[1])))); }
    const g = new THREE.ShapeGeometry(shape, 4);
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 64, pos.getY(i) / 64);
    const fT = tex(`${ASSET}fair/${th.k}.webp`, { rep: 1 }); fT.repeat.set(64 / 110, 64 / 110); fT.anisotropy = 8; const lane = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: fT, roughness: .85 })); lane.rotation.x = -Math.PI / 2; scene.add(lane);
    // 코스 옆면(받침)
    loops.forEach((l) => { scene.add(curb(l, m, null, mat(th.curb, 1, { color: 0xf2ece6 }))); scene.add(rail(l, m, th)); scene.add(skirt(l, m, th)); });
  }
  // 터널
  try { tunnel(m, th); } catch (e) { console.warn(e); }
  // 홀컵
  hole(m);
  // 물체
  m.objs.forEach((o) => obj(o, th, m));
  // 물음표 상자
  W.qb = m.qbp.map((q, i) => { const s = bill('img/obj/question_box.webp', 30, q[0], q[1], { y: 8 }); scene.add(s); scene.add(blob(q[0], q[1], 16, .6)); return s; });
  // 보물상자 자리
  W.chest = bill('img/obj/treasure_chest.webp', 34, 0, 0); W.chest.visible = false; scene.add(W.chest);
  W.chestGlow = decal(`${ASSET}fx/light.webp`, 70, 70, 0, 0, 0, { blending: THREE.AdditiveBlending }); W.chestGlow.visible = false; scene.add(W.chestGlow);
  // 둘레 소품
  decor(m, th);
  if ([...VIEWS.values()].some((v) => v.low)) W.deco.forEach((o, i) => { if (i % 4 >= 2) o.visible = false; });
  // 조준 표시
  aimMeshes();
  builtMap = mi;
}
function curb(loop, m, sideM, topM) {
  const T = 9, Hh = 4, n = loop.length, pos = [], uv = [], idx = [];
  // 바깥 방향 법선
  const nrm = loop.map((p, i) => { const a = loop[(i - 1 + n) % n], b = loop[(i + 1) % n]; let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; let nx = ty, ny = -tx;
    if (G.laneDepth(m, p[0] + nx * 3, p[1] + ny * 3).depth > 0) { nx = -nx; ny = -ny; } return [nx, ny]; });
  let acc = 0;
  for (let i = 0; i <= n; i++) {
    const k = i % n, p = loop[k], q = nrm[k];
    if (i) acc += Math.hypot(p[0] - loop[(i - 1) % n][0], p[1] - loop[(i - 1) % n][1]);
    const u = acc / 28, ix = p[0], iy = p[1], ox = p[0] + q[0] * T, oy = p[1] + q[1] * T;
    // 0 안쪽 아래, 1 안쪽 위, 2 바깥 위, 3 바깥 아래
    pos.push(ix, -.5, iy, ix, Hh, iy, ox, Hh, oy, ox, -7, oy);
    uv.push(u, 0, u, .4, u, .7, u, 1.1);
  }
  for (let i = 0; i < n; i++) { const a = i * 4, b = (i + 1) * 4;
    idx.push(a, b, a + 1, b, b + 1, a + 1, a + 1, b + 1, a + 2, b + 1, b + 2, a + 2, a + 2, b + 2, a + 3, b + 2, b + 3, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mm = topM; mm.side = THREE.DoubleSide;
  return new THREE.Mesh(g, mm);
}
function outNormals(loop, m) {
  const n = loop.length;
  return loop.map((p, i) => { const a = loop[(i - 1 + n) % n], b = loop[(i + 1) % n]; let tx = b[0] - a[0], ty = b[1] - a[1]; const L = Math.hypot(tx, ty) || 1; tx /= L; ty /= L; let nx = ty, ny = -tx;
    if (G.laneDepth(m, p[0] + nx * 3, p[1] + ny * 3).depth > 0) { nx = -nx; ny = -ny; } return [nx, ny]; });
}
/* 코스별 난간: 1024×256 반복 띠를 코스 테두리를 따라 세워요 */
function rail(loop, m, th) {
  const RH = 17, OFF = 3.5, n = loop.length, nrm = outNormals(loop, m), pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i <= n; i++) {
    const k = i % n, p = loop[k], q = nrm[k];
    if (i) acc += Math.hypot(p[0] - loop[(i - 1) % n][0], p[1] - loop[(i - 1) % n][1]);
    const x = p[0] + q[0] * OFF, y = p[1] + q[1] * OFF, u = acc / (RH * 4);
    pos.push(x, 3.5, y, x, 3.5 + RH, y); uv.push(u, 0, u, 1);
  }
  for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const t = tex(`${ASSET}rail/${th.k}.webp`); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .35, side: THREE.DoubleSide, roughness: .7 }));
}
/* 길 옆면: 코스가 바닥에서 살짝 올라와 보이도록 바깥쪽에 띠를 둘러요 */
function skirt(loop, m, th) {
  const OFF = 9.2, n = loop.length, nrm = outNormals(loop, m), pos = [], uv = [], idx = [];
  let acc = 0;
  for (let i = 0; i <= n; i++) {
    const k = i % n, p = loop[k], q = nrm[k];
    if (i) acc += Math.hypot(p[0] - loop[(i - 1) % n][0], p[1] - loop[(i - 1) % n][1]);
    const x = p[0] + q[0] * OFF, y = p[1] + q[1] * OFF, u = acc / 96;
    pos.push(x, -6.5, y, x, 4.2, y); uv.push(u, 0, u, 1);
  }
  for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const t = tex(`${ASSET}side/${th.k}.webp`); t.wrapS = THREE.RepeatWrapping;
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .8 }));
}
function tunnel(m, th) {
  // 코스 가운데쯤 가장 긴 구간에 터널 하나
  const segs = m.segs; let best = null;
  for (let i = 2; i < segs.length - 2; i++) if (!best || segs[i].len > best.len) best = segs[i];
  if (!best || best.len < 70) return;
  // 장애물과 겹치면 건너뜀
  const ax = best.x1 + (best.x2 - best.x1) * .2, ay = best.y1 + (best.y2 - best.y1) * .2, bx = best.x1 + (best.x2 - best.x1) * .8, by = best.y1 + (best.y2 - best.y1) * .8;
  const L = Math.hypot(bx - ax, by - ay), dx = (bx - ax) / L, dy = (by - ay) / L, nx = -dy, ny = dx;
  const Rr = Math.max(best.w1, best.w2) + 14, N = 18, pos = [], uv = [], idx = [];
  for (let s = 0; s <= 1; s++) for (let j = 0; j <= N; j++) {
    const f = j / N * Math.PI, cx = ax + dx * L * s, cy = ay + dy * L * s;
    pos.push(cx + nx * Rr * Math.cos(f), Math.sin(f) * Rr * .9 + 2, cy + ny * Rr * Math.cos(f)); uv.push(j / N * 2, s * L / (Rr * 1.4));
  }
  for (let j = 0; j < N; j++) { const a = j, b = j + 1, c = N + 1 + j, d = N + 2 + j; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const wt = tex(`${ASSET}wall/${th.k}.webp`, { rep: 1 });
  const shell = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: wt, side: THREE.DoubleSide, roughness: .8, transparent: true, opacity: 1, emissive: 0xffffff, emissiveMap: wt, emissiveIntensity: .45 }));
  scene.add(shell);
  // 입구 아치
  [[ax, ay], [bx, by]].forEach(([x, y]) => {
    const t = tex(`${ASSET}arch/${th.k}.webp`);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(Rr * 2.75, Rr * 2.75 * 448 / 768), new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .4, side: THREE.DoubleSide }));
    pl.position.set(x, Rr * 2.75 * 448 / 768 / 2 - 1, y); pl.rotation.y = -Math.atan2(ny, nx); scene.add(pl); W.occM.push({ o: pl, x, y, r: Rr * 1.35 });
  });
  W.tunnel = { ax, ay, bx, by, R: Rr, shell, L, dx, dy };
}
function hole(m) {
  const [x, y] = m.hole;
  const cup = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: 0x1a1410 })); cup.rotation.x = -Math.PI / 2; cup.position.set(x, .6, y); scene.add(cup);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(14.5, 1.3, 6, 32), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .4 })); rim.rotation.x = Math.PI / 2; rim.position.set(x, .7, y); scene.add(rim);
  const glow = decal(`${ASSET}fx/hole_glow.webp`, 70, 52, x, y - 6, 0, { blending: THREE.AdditiveBlending, opacity: .55 }); scene.add(glow); W.holeGlow = glow;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 78, 8), new THREE.MeshStandardMaterial({ color: 0xf6f0e0, roughness: .5 })); pole.position.set(x, 39, y); scene.add(pole);
  const fg = new THREE.PlaneGeometry(34, 21, 10, 1); fg.translate(17, -10.5, 0);
  const ft = tex(`${ASSET}flag/${W.th.k}.webp`); const flag = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: ft, transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .6 }));
  { const fix = () => { const im = ft.image; if (im && im.width) flag.scale.set(1, (34 * im.height / im.width) / 21, 1); else setTimeout(fix, 150); }; fix(); } flag.position.set(x, 77, y); scene.add(flag);
  W.flag = flag; W.flagBase = Float32Array.from(fg.attributes.position.array);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(30, 2.2, 6, 40), new THREE.MeshBasicMaterial({ color: 0xff5050, transparent: true, opacity: .8 })); ring.rotation.x = Math.PI / 2; ring.position.set(x, 2, y); ring.visible = false; scene.add(ring); W.magnet = ring;
}
function obj(o, th, m) {
  const d = (f) => W.dyn.push(f);
  if (o.t === 'water') {
    const lava = th.water === 'lava';
    const t = tex(`${ASSET}fx/${lava ? 'lava' : 'water'}.webp`, { rep: 1 }).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.9, .9);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(o.r * 1.12, 28), new THREE.MeshBasicMaterial({ map: t, color: lava ? 0xffffff : new THREE.Color(th.water), transparent: true, opacity: .95 }));
    disc.rotation.x = -Math.PI / 2; disc.position.set(o.x, .7, o.y); scene.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(o.r * 1.15, 2.2, 6, 28), mat(th.curb, 1)); rim.rotation.x = Math.PI / 2; rim.position.set(o.x, 1, o.y); scene.add(rim);
    d((tk) => { t.offset.set(tk * .0015, tk * .001); });
  } else if (o.t === 'slow' || o.t === 'ice') {
    if (o.img) scene.add(decal(`img/obj/${o.img}.webp`, o.r * 2.6, o.r * 2.6, o.x, o.y, 0));
    else scene.add(decal(`${ASSET}fx/icet.webp`, o.r * 2.2, o.r * 2.2, o.x, o.y, 0, { opacity: .85 }));
  } else if (o.t === 'boost') {
    const a = Math.atan2(o.ty, o.tx), dm = decal(`${ASSET}fx/boost.webp`, o.r * 2, o.r * 1.7, o.x, o.y, a, { opacity: .95 }); scene.add(dm);
    d((tk) => { dm.material.opacity = .75 + Math.sin(tk * .15) * .2; });
  } else if (o.t === 'grav') {
    const dm = decal(`${ASSET}fx/portal.webp`, o.r * 3.4, o.r * 3.4, o.x, o.y, 0); scene.add(dm);
    const sw = decal(`${ASSET}fx/ripple.webp`, o.R * 2.1, o.R * 2.1, o.x, o.y, 0, { opacity: .6, y: .8 }); scene.add(sw);
    d((tk) => { dm.rotation.z = tk * .05; sw.rotation.z = -tk * .02; });
  } else if (o.t === 'portal') {
    [[o.x, o.y, 'blue_portal'], [o.x2, o.y2, 'purple_portal']].forEach(([x, y, n], k) => {
      const s = bill(`img/obj/${n}.webp`, 42, x, y, { cy: .5, y: 22 }); scene.add(s); scene.add(decal(`${ASSET}fx/${k ? 'pink_ring' : 'blue_ring'}.webp`, 44, 44, x, y, 0, { blending: THREE.AdditiveBlending }));
      d((tk) => { s.material.rotation = (k ? -1 : 1) * tk * .04; });
    });
  } else if (o.t === 'bump' || o.t === 'block') {
    const src = o.img ? `img/obj/${o.img}.webp` : `${ASSET}cobs/${th.k}-${OBS[th.k][o.t === 'bump' ? 1 : 0]}.webp`;
    scene.add(blob(o.x, o.y, o.r * 1.25, .8));
    if (o.t === 'bump') { const ring = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r, 4, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0x7a5200, side: THREE.DoubleSide })); ring.position.set(o.x, 2, o.y); scene.add(ring); }
    const s = bill(src, o.r * (o.img ? 2.6 : 2.3), o.x, o.y); scene.add(s); W.occ.push(s);
    if (o.t === 'bump') d((tk) => { s.position.y = Math.abs(Math.sin(tk * .06 + o.x)) * 1.5; });
  } else if (o.t === 'mov') {
    const sh = blob(o.x, o.y, o.r * 1.2, .7); scene.add(sh);
    const frames = o.img.map((n) => tex(`img/obj/${n}.webp`));
    const s = bill(`img/obj/${o.img[0]}.webp`, o.r * (o.img[0] === 'spoon' ? 2.1 : 2.7), o.x, o.y); scene.add(s); W.occ.push(s);
    d((tk) => { const [x, y] = G.movPos(o, tk); s.position.set(x, 0, y); sh.position.set(x, .35, y); const f = frames[Math.floor(tk / 10) % frames.length]; if (s.material.map !== f && f.image) s.material.map = f; });
  } else if (o.t === 'spin') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 18, 16), mat('metal', 1)); base.position.set(o.x, 9, o.y); scene.add(base);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(o.len, 9, 10), new THREE.MeshStandardMaterial({ color: 0xe8473b, roughness: .5 }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(o.len * .98, 9.4, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }));
    const piv = new THREE.Group(); piv.add(bar); piv.add(stripe); piv.position.set(o.x, 8, o.y); scene.add(piv);
    d((tk) => { const s = G.spinSeg(o, tk); piv.rotation.y = -Math.atan2(s[3] - s[1], s[2] - s[0]); });
  } else if (o.t === 'tail') {
    const piv = new THREE.Group(); piv.position.set(o.px, 6, o.py);
    const g = new THREE.CylinderGeometry(4, 12, o.len, 12); g.rotateZ(-Math.PI / 2); g.translate(o.len / 2, 0, 0);
    const tail = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x5aa83a, roughness: .7 }));
    const sp = new THREE.Mesh(new THREE.ConeGeometry(3.2, 9, 6), new THREE.MeshStandardMaterial({ color: 0xf0d27a }));
    for (let k = 1; k < 5; k++) { const c = sp.clone(); c.position.set(o.len * k / 5, 9 - k * 1.3, 0); piv.add(c); }
    piv.add(tail); scene.add(piv);
    scene.add(bill('img/obj/tail_base.webp', 46, o.px, o.py));
    d((tk) => { const [, , , , a] = G.tailSeg(o, tk); piv.rotation.y = -a; });
  }
}
function decor(m, th) {
  let seed = 7 + W.mi * 131; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const placed = [], put = (x, y, h, n) => {
    const sp = bill(objSrc(n), h, x, y), sh = blob(x, y, h * .42, .5); scene.add(sp); scene.add(sh);
    placed.push([x, y]); W.occ.push(sp); W.deco.push(sp, sh);
  };
  const free = (x, y, gap) => !placed.some((p) => Math.hypot(p[0] - x, p[1] - y) < gap) && Math.hypot(m.hole[0] - x, m.hole[1] - y) > 80 && Math.hypot(m.tee[0] - x, m.tee[1] - y) > 70;
  // 코스 옆을 따라 줄지어
  const step = 70 / m.len;
  for (let t = .02; t < .99; t += step) for (const side of [-1, 1]) {
    if (rnd() > .62) continue;
    const a = m.at(t, 0), off = a.w + 34 + rnd() * 60, x = a.x + a.nx * off * side, y = a.y + a.ny * off * side;
    if (G.laneDepth(m, x, y).depth > -26 || !free(x, y, 58)) continue;
    const n = 'c:' + th.k + '-' + PROPS[th.k][Math.floor(rnd() * 8)];
    put(x, y, 44 * (.8 + rnd() * .4), n);
  }
  // 멀리 큰 소품 몇 개
  for (let k = 0; k < 400 && placed.length < 90; k++) {
    const x = W.bx[0] - 300 + rnd() * (W.sx + 600), y = W.bx[2] - 260 + rnd() * (W.sz + 520), dd = G.laneDepth(m, x, y).depth;
    if (dd > -160 || !free(x, y, 120)) continue;
    const n = rnd() < .75 ? 'c:' + th.k + '-' + PROPS[th.k][Math.floor(rnd() * 8)] : th.props[Math.floor(rnd() * th.props.length)];
    put(x, y, 72 * (.85 + rnd() * .4), n);
    if (placed.length > 30 + W.mi % 3 * 0 && k > 300) break;
  }
  // 코스 위 장식 아치 (공은 아래로 지나가요)
  const a = m.at(.78, 0), Rr = a.w + 12;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(Rr * 2.6, Rr * 1.55), new THREE.MeshStandardMaterial({ map: tex(objSrc(th.arch)), transparent: true, alphaTest: .4, side: THREE.DoubleSide }));
  s.position.set(a.x, Rr * .77 - 2, a.y); s.rotation.y = -Math.atan2(a.ny, a.nx); scene.add(s); W.occM.push({ o: s, x: a.x, y: a.y, r: Rr * 1.3 });
}
function aimMeshes() {
  const arrowShape = new THREE.Shape(); arrowShape.moveTo(0, -3.5); arrowShape.lineTo(1, -3.5); arrowShape.lineTo(1, -8); arrowShape.lineTo(1.35, 0); arrowShape.lineTo(1, 8); arrowShape.lineTo(1, 3.5); arrowShape.lineTo(0, 3.5);
  const ag = new THREE.ShapeGeometry(arrowShape); ag.rotateX(-Math.PI / 2);
  W.arrow = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .92, depthWrite: false })); W.arrow.visible = false; W.arrow.renderOrder = 5; scene.add(W.arrow);
  const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)]);
  W.guide = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: 8, gapSize: 9, transparent: true, opacity: .95 })); W.guide.visible = false; scene.add(W.guide);
  W.gold = decal(`${ASSET}hud/power-ring-gold.webp`, 62, 62, 0, 0, 0, { y: 1.3 }); W.gold.visible = false; W.gold.renderOrder = 5; scene.add(W.gold);
  W.ret = decal(`${ASSET}hud/aim-reticle-star.webp`, 34, 34, 0, 0, 0, { y: 1.5, opacity: .95 }); W.ret.visible = false; W.ret.renderOrder = 6; scene.add(W.ret);
  W.pow = new THREE.Mesh(new THREE.RingGeometry(21, 26, 48, 1, Math.PI / 2, Math.PI * 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide })); W.pow.rotation.x = -Math.PI / 2; W.pow.renderOrder = 6; W.pow.visible = false; scene.add(W.pow);
  W.specRing = new THREE.Mesh(new THREE.RingGeometry(12, 15, 32), new THREE.MeshBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: .9, depthWrite: false })); W.specRing.rotation.x = -Math.PI / 2; W.specRing.renderOrder = 3; W.specRing.visible = false; scene.add(W.specRing);
  W.myRing = new THREE.Mesh(new THREE.RingGeometry(12, 15, 32), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .9, depthWrite: false })); W.myRing.rotation.x = -Math.PI / 2; W.myRing.renderOrder = 3; scene.add(W.myRing);
}

/* ---------- 공 ---------- */
function ballObj(id, ball) {
  let b = W.balls.get(id);
  if (b && b.ball === ball) return b;
  if (b) { scene.remove(b.s); scene.remove(b.sh); scene.remove(b.tr); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(`img/balls/${ball}.webp`), alphaTest: .3 }));
  s.scale.set(BR * 2.5, BR * 2.5, 1); s.center.set(.5, .5);
  const sh = blob(0, 0, BR * 1.35, .9);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(16 * 3), 3));
  const tr = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }));
  scene.add(s); scene.add(sh); scene.add(tr);
  b = { s, sh, tr, ball, last: '', done: 0 }; W.balls.set(id, b); return b;
}

/* ---------- 반짝 효과 ---------- */
function burst(name, x, y, size, life = 40, rise = .4) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(`${ASSET}fx/${name}.webp`), transparent: true, depthWrite: false, depthTest: false }));
  s.position.set(x, 18, y); s.scale.set(size, size, 1); s.renderOrder = 9; scene.add(s); W.fx.push({ s, life, max: life, rise, size });
}
const SEQ = {}; ['splash', 'confetti', 'impact'].forEach((k) => { SEQ[k] = []; for (let i = 1; i <= 8; i++) SEQ[k].push(tex(`${ASSET}seq/${k}_${i}.webp`)); });
function seq(name, x, y, size, cy) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SEQ[name][0], transparent: true, depthWrite: false }));
  s.center.set(.5, cy); s.position.set(x, 1, y); s.scale.set(size, size * 224 / 256, 1); s.renderOrder = 9; scene.add(s); W.fx.push({ s, seq: name, f: 0 });
}
function stepFx() {
  W.fx = W.fx.filter((f) => { if (f.seq) { f.f += .2; const i = Math.floor(f.f); if (i >= 8) { scene.remove(f.s); f.s.material.dispose(); return false; } f.s.material.map = SEQ[f.seq][i]; return true; } f.life--; const k = f.life / f.max; f.s.material.opacity = Math.min(1, k * 2); f.s.position.y += f.rise; const sc = f.size * (1.25 - k * .25); f.s.scale.set(sc, sc, 1); if (f.life <= 0) { scene.remove(f.s); f.s.material.dispose(); return false; } return true; });
}

/* ---------- 소리 (파일 없이 만들어요) ---------- */
let AC = null, sndOn = true;
try { sndOn = localStorage.getItem('golfSnd') !== '0'; } catch (e) {}
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
addEventListener('pointerdown', () => { if (sndOn) ac(); }, { once: true, capture: true });
function tone(f0, f1, dur, type = 'sine', vol = .25, delay = 0) {
  const a = ac(); if (!a) return; const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, f0, f1, vol = .25, q = 1) {
  const a = ac(); if (!a) return; const t = a.currentTime, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain(); src.buffer = buf; fl.type = 'bandpass'; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.value = vol;
  src.connect(fl).connect(g).connect(a.destination); src.start(t);
}
/* 실제 효과음 파일 (sfx/*.mp3). 못 불러오면 위의 합성음으로 대신해요 */
const BUF = {}, LOADING = {};
function loadBuf(n) {
  if (BUF[n] || LOADING[n]) return; const a = ac(); if (!a) return;
  LOADING[n] = fetch(`sfx/${n}.mp3`).then((r) => r.arrayBuffer()).then((x) => a.decodeAudioData(x)).then((bf) => { BUF[n] = bf; }).catch(() => {});
}
const ALL = ['putt_soft','putt_medium','putt_hard','roll_grass','roll_ice','roll_metal','roll_wood','hit_wood','hit_stone','hit_metal','hit_rubber','water_small','water_large','lava_sizzle','jump_pad','speed_boost','wormhole','cup_drop','cup_rattle','hole_in_one','crowd_cheer','crowd_applause','quiz_correct','quiz_incorrect','ui_select','ui_confirm','countdown_3','countdown_2','countdown_1','game_start','game_finish'];
function preload() { ALL.forEach(loadBuf); }
addEventListener('pointerdown', () => { if (sndOn) { ac(); preload(); } }, { capture: true });
function sample(n, vol = 1, rate = 1) {
  const a = ac(); if (!a) return false; const bf = BUF[n]; if (!bf) { loadBuf(n); return false; }
  const src = a.createBufferSource(), g = a.createGain(); src.buffer = bf; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g).connect(a.destination); src.start(); return true;
}
let roll = null;
function rollSound(kind, level) {
  const a = AC; if (!a || !sndOn) { if (roll) roll.g.gain.value = 0; return; }
  if (!roll || roll.kind !== kind) {
    if (roll) { try { roll.src.stop(); } catch (e) {} roll = null; }
    const bf = BUF['roll_' + kind]; if (!bf) { loadBuf('roll_' + kind); return; }
    const src = a.createBufferSource(), g = a.createGain(); src.buffer = bf; src.loop = true; g.gain.value = 0; src.connect(g).connect(a.destination); src.start(); roll = { src, g, kind };
  }
  roll.g.gain.setTargetAtTime(level, a.currentTime, .08);
}
const SYN = {
  putt: () => { noise(.06, 2500, 900, .5, 2); tone(900, 320, .09, 'triangle', .22); },
  bounce: () => tone(620, 300, .1, 'triangle', .22),
  splash: () => { noise(.45, 1400, 200, .45, .7); tone(300, 120, .3, 'sine', .12); },
  warp: () => tone(300, 1500, .35, 'sine', .18),
  hole: () => { tone(1320, 1300, .18, 'sine', .25); [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .16, .22 + i * .1)); }
};
function play(name, k = 1) {
  if (!sndOn) return; const v = Math.max(.12, Math.min(1, k));
  const map = { putt: k < .35 ? 'putt_soft' : k < .7 ? 'putt_medium' : 'putt_hard', bounce: 'hit_rubber', splash: 'water_large', swirl: 'wormhole', warp: 'wormhole', hole: 'cup_drop', sink: 'cup_drop' };
  const n = map[name] || name, vol = name === 'putt' ? .9 : name === 'sink' ? .35 * v : v;
  if (!sample(n, vol) && SYN[name]) SYN[name]();
}
function sound(on) { if (on === undefined) return sndOn; sndOn = !!on; if (sndOn) ac(); }

/* ---------- 화면(카메라)마다 하나씩 ---------- */
const VIEWS = new Map();
function view(cv) {
  let v = VIEWS.get(cv);
  if (v) return v;
  const host = cv.parentElement, gl = document.createElement('canvas');
  gl.className = 'gl3d'; host.insertBefore(gl, cv.nextSibling);
  const r = new THREE.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  const cam = new THREE.PerspectiveCamera(55, 16 / 9, 2, 12000);
  const lbl = document.createElement('div'); lbl.className = 'lbl3d'; host.insertBefore(lbl, gl.nextSibling);
  v = { cv, gl, r, cam, lbl, tags: new Map(), yaw: null, yawT: 0, man: 0, pos: new THREE.Vector3(500, 600, 900), look: new THREE.Vector3(500, 0, 281), w: 0, h: 0, mini: null, sway: 0 };
  VIEWS.set(cv, v); return v;
}
function fit(v) {
  const w = v.cv.clientWidth, h = v.cv.clientHeight;
  if (w === v.w && h === v.h) return;
  v.w = w; v.h = h; v.r.setPixelRatio(v.low ? (v.low > 1 ? .75 : 1) : Math.min(window.devicePixelRatio || 1, w > 900 ? 1.25 : 1.6)); v.r.setSize(w, h, false); v.cam.aspect = w / h; v.cam.updateProjectionMatrix();
}
const tmpV = new THREE.Vector3();
function lookAhead(m, x, y) {
  const hd = Math.hypot(m.hole[0] - x, m.hole[1] - y);
  if (hd < 230 && G.clearPath([x, y], m.hole, m)) return m.hole;
  let bd = 1e9, bs = 0;
  for (let s = 0; s <= 1; s += .01) { const a = m.at(s, 0), d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; bs = s; } }
  const a = m.at(Math.min(1, bs + 110 / m.len + .03), 0); return [a.x, a.y];
}
const angLerp = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };

function frame(cv, c) {
  const ST = c.ST; if (!ST) return;
  if (builtMap !== ST.map || !scene) { build(ST.map); VIEWS.forEach((v) => { v.yaw = null; v.tags.forEach((t) => t.remove()); v.tags.clear(); v.gl.classList.remove('fadein'); void v.gl.offsetWidth; v.gl.classList.add('fadein'); }); }
  const v = view(cv); fit(v);
  const now = performance.now(), dt = Math.min(.1, ((now - (v.t || now)) / 1000) || .016); v.t = now;
  const damp = (rate) => 1 - Math.exp(-rate * dt);
  if (!v.gl.classList.contains('fadein') && !v.faded) { v.faded = 1; v.gl.classList.add('fadein'); }
  const m = W.m, tk = c.tk;
  // 움직이는 것들
  W.dyn.forEach((f) => f(tk));
  W.holeGlow.material.opacity = .4 + Math.sin(tk * .08) * .15;
  { const p = W.flag.geometry.attributes.position, b = W.flagBase; for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(tk * .12 + x * .18) * x * .09); } p.needsUpdate = true; }
  const ev = ST.ev; W.magnet.visible = !!(ev && ev.ty === 'magnet'); if (W.magnet.visible) W.magnet.scale.setScalar(1 + Math.sin(tk * .2) * .08);
  W.qb.forEach((s, i) => { s.position.y = 8 + Math.sin(tk * .08 + i) * 3; });
  const ch = ev && ev.ty === 'chest' && !ev.cl; W.chest.visible = W.chestGlow.visible = !!ch; if (ch) { W.chest.position.set(ev.cx, 0, ev.cy); W.chestGlow.position.set(ev.cx, .6, ev.cy); }
  // 공
  const seen = new Set(), md0 = c.disp.get(c.myPid);
  ST.p.forEach((q) => {
    const [id, , , ball, done, sfx] = q, d = c.disp.get(id); if (!d) return; seen.add(id);
    const b = ballObj(id, ball), mine = id === c.myPid;
    const snd = c.mode === 'follow' || c.mode === 'overview';
    if (done && !b.done) { b.sink = 28; b.sx = d.x; b.sy = d.y; seq('confetti', m.hole[0], m.hole[1], 150, .357); burst('stars', m.hole[0], m.hole[1], 50, 45, .6); if (mine) { burst('hole_in', m.hole[0], m.hole[1], 80, 70, .5); if (snd) { play('hole'); setTimeout(() => sample(c.ME && c.ME.strokes === 1 ? 'hole_in_one' : 'crowd_cheer', .8), 450); } } else if (snd && c.mode === 'follow') play('sink', .4); }
    b.done = done;
    if (done) {
      if (b.sink > 0) { b.sink--; const f = 1 - b.sink / 28; b.s.visible = true; b.sh.visible = b.tr.visible = false; b.s.position.set(b.sx + (m.hole[0] - b.sx) * Math.min(1, f * 2), BR + 1 - f * 26, b.sy + (m.hole[1] - b.sy) * Math.min(1, f * 2)); const k = BR * 2.5 * (1 - f * .7); b.s.scale.set(k, k, 1); }
      else { b.s.visible = b.sh.visible = b.tr.visible = false; b.s.scale.set(BR * 2.5, BR * 2.5, 1); }
      return;
    }
    b.s.visible = b.sh.visible = b.tr.visible = true;
    const hop = d.mv ? Math.abs(Math.sin(tk * .3)) * 2.5 : 0;
    b.s.position.set(d.x, BR + 1 + hop, d.y); b.s.material.rotation = -d.rot;
    if (c.mode === 'follow' && !mine) { const cd = v.cam.position.distanceTo(b.s.position); b.s.material.opacity = cd < 70 ? .3 : cd < 110 ? .65 : 1; b.s.material.transparent = cd < 110; } else { b.s.material.opacity = 1; b.s.material.transparent = false; } b.sh.position.set(d.x + 2, .4, d.y + 2);
    const tr = c.trails.get(id) || [], ta = b.tr.geometry.attributes.position;
    for (let i = 0; i < 16; i++) { const t = tr[Math.max(0, tr.length - 16 + i)] || [d.x, d.y]; ta.setXYZ(i, t[0], 5, t[1]); }
    ta.needsUpdate = true; b.tr.geometry.computeBoundingSphere(); b.tr.material.color.set(mine ? 0xffd23f : 0xffffff);
    if (sfx && sfx !== b.last) {
      const near = mine || (c.mode === 'follow' && md0 && Math.hypot(d.x - md0.x, d.y - md0.y) < 260), sv = mine ? 1 : .35;
      if (/풍덩/.test(sfx)) { seq('splash', d.x, d.y, 90, .357); if (snd && near) { if (/용암/.test(sfx)) sample('lava_sizzle', sv); else play('splash', sv); } }
      else if (/쏙/.test(sfx)) { burst('star_circle', d.x, d.y, 60, 40, .3); if (snd && near) play('swirl', sv); }
      else if (/워프/.test(sfx)) { burst('hearts', d.x, d.y, 56, 40, .4); if (snd && near) play('warp', sv); }
      else if (/퉁|팅|휘익|콩/.test(sfx)) { seq('impact', d.x, d.y, 56, .3); if (snd && near) sample(/팅/.test(sfx) ? 'hit_metal' : /휘익/.test(sfx) ? 'hit_wood' : 'hit_rubber', sv); }
      else if (snd && near && b.wasMv) { seq('impact', d.x, d.y, 44, .3); sample(/콩/.test(sfx) ? 'hit_wood' : 'hit_rubber', sv * .8); }
      else if (mine) burst('dust', d.x, d.y, 30, 22, .1);
    }
    b.wasMv = d.mv;
    if (sfx && sfx !== b.last) b.lastT = now;
    b.last = sfx || '';
  });
  for (const [id, b] of W.balls) if (!seen.has(id)) { scene.remove(b.s); scene.remove(b.sh); scene.remove(b.tr); W.balls.delete(id); }
  stepFx();
  // 내 공 표시·조준
  const md = c.disp.get(c.myPid), isStu = c.mode !== 'tv' && c.mode !== 'teacher';
  W.myRing.visible = !!(isStu && md && c.ME && !c.ME.done);
  if (W.myRing.visible) { W.myRing.position.set(md.x, .9, md.y); W.myRing.scale.setScalar(1 + Math.sin(tk * .15) * .08); }
  W.arrow.visible = W.guide.visible = W.pow.visible = W.gold.visible = W.ret.visible = false;
  if (isStu && md && c.shot) {
    const { ang, pw } = c.shot, len = 30 + pw * 90;
    W.arrow.visible = true; W.arrow.position.set(md.x, 1.4, md.y); W.arrow.rotation.y = -ang; W.arrow.scale.set(len / 1.35, 1, 1 + pw * .6);
    W.arrow.material.color.setHSL(.33 - pw * .33, .9, .6);
    W.gold.visible = true; W.gold.position.set(md.x, 1.3, md.y); W.gold.rotation.z = -ang - Math.PI / 2;
    { const rl = 60 + pw * 260; W.ret.visible = true; W.ret.position.set(md.x + Math.cos(ang) * rl, 1.5, md.y + Math.sin(ang) * rl); W.ret.rotation.z = tk * .03; }
    W.pow.visible = true; W.pow.position.set(md.x, 1.6, md.y); W.pow.geometry.setDrawRange(0, Math.max(1, Math.round(pw * 48)) * 6); W.pow.material.color.setHSL(.33 - pw * .33, .95, .55);
    if (c.ME && c.ME.guide) { const g = W.guide.geometry.attributes.position, L = 120 + pw * 380; g.setXYZ(0, md.x, 2, md.y); g.setXYZ(1, md.x + Math.cos(ang) * L, 2, md.y + Math.sin(ang) * L); g.needsUpdate = true; W.guide.computeLineDistances(); W.guide.visible = true; }
  }
  // 내 공 소리: 굴러가는 소리, 벽 튕김, 가속대
  if (isStu && md && sndOn && AC) {
    const pv = W.myPrev || [md.x, md.y], vx = md.x - pv[0], vy = md.y - pv[1], spd = Math.hypot(vx, vy) / (dt * 60); W.myPrev = [md.x, md.y];
    const kind = W.th.lane === 'ice' ? 'ice' : W.th.lane.startsWith('space') ? 'metal' : 'grass';
    rollSound(kind, md.mv && !c.ME.done ? Math.min(.4, spd / 16) : 0);
    if (W.myV && spd > 1.2 && Math.hypot(W.myV[0], W.myV[1]) > 1.2) { const d1 = Math.atan2(vy, vx) - Math.atan2(W.myV[1], W.myV[0]), dd = Math.abs(Math.atan2(Math.sin(d1), Math.cos(d1)));
      if (dd > .9 && now - (W.wallT || 0) > 220) { W.wallT = now; const wm = { classroom: 'hit_wood', pirate: 'hit_wood', library: 'hit_wood', cafeteria: 'hit_metal', amusement: 'hit_metal', space: 'hit_metal', candy: 'hit_rubber' }[W.th.k] || 'hit_stone'; sample(wm, Math.min(1, spd / 10)); } }
    W.myV = [vx, vy];
    const onB = m.objs.some((o) => o.t === 'boost' && Math.hypot(md.x - o.x, md.y - o.y) < o.r);
    if (onB && !W.onB) sample('speed_boost', .8); W.onB = onB;
  } else if (roll && isStu) rollSound('grass', 0);
  // 카메라: 내 공(또는 관전 중인 친구 공)을 따라가요
  const fid = c.followId || c.myPid, mf = c.disp.get(fid);
  if (v.fid !== fid) { v.fid = fid; v.yaw = null; v.man = 0; }
  W.specRing.visible = !!(isStu && mf && fid !== c.myPid);
  if (W.specRing.visible) { W.specRing.position.set(mf.x, .9, mf.y); W.specRing.scale.setScalar(1 + Math.sin(tk * .15) * .08); }
  const cam = v.cam;
  if (c.mode === 'follow' && mf) {
    if (v.yaw == null) { const la = lookAhead(m, mf.x, mf.y); v.yaw = v.yawT = Math.atan2(la[1] - mf.y, la[0] - mf.x); v.pos.set(mf.x - Math.cos(v.yaw) * 130, 80, mf.y - Math.sin(v.yaw) * 130); }
    const vx = mf.x - (v.px ?? mf.x), vy = mf.y - (v.py ?? mf.y), sp = Math.hypot(vx, vy) / (dt * 60);
    v.sp = (v.sp || 0) + (sp - (v.sp || 0)) * damp(6);
    if (mf.mv) v.still = 0; else v.still = (v.still || 0) + dt;
    if (!c.shot && !v.man) {
      if (v.sp > .5) v.yaw = angLerp(v.yaw, Math.atan2(vy, vx), damp(1.6) * Math.min(1, v.sp / 4));
      else if (v.still > .55) { if (fr0(v) || v.still < .6) { const la = lookAhead(m, mf.x, mf.y); v.yawT = Math.atan2(la[1] - mf.y, la[0] - mf.x); } v.yaw = angLerp(v.yaw, v.yawT, damp(2.2)); }
    }
    v.px = mf.x; v.py = mf.y;
    const zoom = (c.zoom || 1) * (1 + Math.min(.35, v.sp / 40)), D = 118 * zoom, Hc = 58 * zoom + 8;
    tmpV.set(mf.x - Math.cos(v.yaw) * D, Hc, mf.y - Math.sin(v.yaw) * D);
    v.pos.lerp(tmpV, damp(6));
    v.look.lerp(tmpV.set(mf.x + Math.cos(v.yaw) * 70, 4, mf.y + Math.sin(v.yaw) * 70), damp(8));
    cam.fov = 58; cam.updateProjectionMatrix();
  } else {
    // 전체 보기: 코스가 꽉 차게, TV는 살짝 흔들림
    v.yaw = null; v.man = 0;
    v.sway += .003;
    const asp = cam.aspect, th2 = Math.tan(15 * Math.PI / 180), L = Math.max((W.sx / 2 + 90) / (th2 * asp), (W.sz / 2 + 60) / th2) * (c.mode === 'tv' ? 1.06 : 1.2), sw = c.mode === 'tv' ? Math.sin(v.sway) * .035 : 0;
    const dy = c.mode === 'tv' ? .6 : .74, dz = c.mode === 'tv' ? .8 : .67;
    const cx = W.cx, cz = W.cz + 20;
    tmpV.set(cx + Math.sin(sw) * L * dz, L * dy, cz + Math.cos(sw) * L * dz);
    v.pos.lerp(tmpV, damp(3)); v.look.lerp(tmpV.set(cx, 0, cz), damp(3));
    cam.fov = 30; cam.updateProjectionMatrix();
  }
  cam.position.copy(v.pos); cam.lookAt(v.look);
  if (W.tunnel) { const T = W.tunnel, inT = (x, y, pad) => { const t = ((x - T.ax) * T.dx + (y - T.ay) * T.dy) / T.L, px = T.ax + T.dx * T.L * t, py = T.ay + T.dy * T.L * t; return t > -.05 && t < 1.05 && Math.hypot(x - px, y - py) < T.R + pad; };
    const over = inT(cam.position.x, cam.position.z, 14), camIn = over && cam.position.y < T.R * .8, ballIn = mf && inT(mf.x, mf.y, 0);
    let cross = false; if (mf) for (let k = 1; k < 8 && !cross; k++) { const f = k / 8; cross = inT(cam.position.x + (mf.x - cam.position.x) * f, cam.position.z + (mf.y - cam.position.z) * f, 0); }
    T.shell.material.opacity = c.mode === 'follow' ? (camIn ? 1 : (ballIn || over || cross) ? .3 : .95) : .55; T.shell.material.depthWrite = T.shell.material.opacity > .9; }
  // 카메라와 내 공 사이를 가리는 소품·장애물은 반투명하게
  if (W.occ.length) {
    const fol = c.mode === 'follow' && mf, cx = cam.position.x, cz = cam.position.z;
    for (const sp of W.occ) {
      let fade = false;
      if (fol && sp.visible) { const ex = mf.x - cx, ez = mf.y - cz, L2 = ex * ex + ez * ez || 1, t = ((sp.position.x - cx) * ex + (sp.position.z - cz) * ez) / L2;
        if (t > -.15 && t < .95) { const px = cx + ex * t, pz = cz + ez * t, rr = sp.scale.x * .5 + 8; fade = Math.hypot(sp.position.x - px, sp.position.z - pz) < rr; }
        if (!fade && Math.hypot(sp.position.x - cx, sp.position.z - cz) < sp.scale.x * .6 + 34 && sp.scale.y > cam.position.y * .45) fade = true; }
      const mt = sp.material, want = fade ? .3 : 1;
      if (mt.opacity !== want) { mt.opacity += (want - mt.opacity) * .25; if (Math.abs(mt.opacity - want) < .03) mt.opacity = want; mt.transparent = mt.opacity < 1; mt.alphaTest = mt.opacity < 1 ? .06 : .35; }
    }
  }
  if (W.occM.length) {
    const fol = c.mode === 'follow' && mf, cx = cam.position.x, cz = cam.position.z;
    for (const q of W.occM) {
      let fade = false;
      if (fol) { if (Math.hypot(q.x - cx, q.y - cz) < q.r + 40) fade = true;
        else { const ex = mf.x - cx, ez = mf.y - cz, L2 = ex * ex + ez * ez || 1, t = ((q.x - cx) * ex + (q.y - cz) * ez) / L2; if (t > -.1 && t < 1) fade = Math.hypot(q.x - (cx + ex * t), q.y - (cz + ez * t)) < q.r * .8; } }
      const mt = q.o.material, want = fade ? .25 : 1;
      if (mt.opacity !== want) { mt.opacity += (want - mt.opacity) * .25; if (Math.abs(mt.opacity - want) < .03) mt.opacity = want; mt.alphaTest = mt.opacity < 1 ? .05 : .4; mt.depthWrite = mt.opacity > .9; }
    }
  }
  // 느린 기기면 화질을 자동으로 낮춰요
  if (!v.qDone) { v.ft = v.ft || []; v.ft.push(dt); if (v.ft.length >= 120) { const sorted = v.ft.slice().sort((a, b) => a - b), med = sorted[60];
      if (med > 1 / 32 || /[?&]q=low/.test(location.search)) { v.low = (v.low || 0) + 1; v.r.setPixelRatio(v.low > 1 ? .75 : 1); W.deco.forEach((o, i) => { if (i % 4 >= 2) o.visible = false; }); v.ft = []; if (v.low >= 2) v.qDone = 1; }
      else v.qDone = 1; } }
  v.r.render(scene, cam);
  labels(v, c);
  if (c.mode === 'follow') mini(v, c, mf); else if (v.mini) v.mini.style.display = 'none';
}
const d0 = (md) => md.mv;
let frCount = 0; const fr0 = () => (++frCount % 20) === 0;

/* 이름표·말풍선 (HTML) */
function labels(v, c) {
  const names = c.names, w = v.w, h = v.h, cam = v.cam, my = c.disp.get(c.followId || c.myPid), cand = [];
  c.ST.p.forEach((q) => {
    const [id, , , , done, sfx, say, frozen] = q, d = c.disp.get(id); if (!d || done) return;
    tmpV.set(d.x, BR * 2 + 8, d.y).project(cam);
    if (tmpV.z > 1 || tmpV.x < -1.2 || tmpV.x > 1.2 || tmpV.y < -1.2 || tmpV.y > 1.3) return;
    const dist = Math.hypot(cam.position.x - d.x, cam.position.y, cam.position.z - d.y), mine = id === c.myPid;
    const near = my ? Math.hypot(d.x - my.x, d.y - my.y) : 0;
    cand.push({ id, sfx, say, frozen, sx: (tmpV.x + 1) / 2 * w, sy: (1 - tmpV.y) / 2 * h, z: tmpV.z, dist, mine, near, pri: mine ? -1e9 : id === c.followId ? -5e8 : (say ? -1e6 : 0) + (c.mode === 'follow' ? near : dist) });
  });
  cand.sort((a, b) => a.pri - b.pri);
  const boxes = [], show = new Set(); let others = 0;
  for (const k of cand) {
    if (c.mode === 'follow' && !k.mine) { if (others >= 5 || k.near > 700) continue; }
    const sc = c.mode === 'follow' ? Math.max(.55, Math.min(1.2, 260 / k.dist)) : (c.mode === 'tv' ? .9 : .75);
    const nm = (names.get(k.id) || '') + (k.frozen ? ' 🛟' : ''), bw = (nm.length * 13 + 18) * sc, bh = 24 * sc;
    const box = [k.sx - bw / 2, k.sy - bh, k.sx + bw / 2, k.sy];
    if (!k.mine && !k.say && boxes.some((o) => box[0] < o[2] - 4 && box[2] > o[0] + 4 && box[1] < o[3] - 3 && box[3] > o[1] + 3)) continue;
    boxes.push(box); show.add(k.id); if (!k.mine) others++;
    let t = v.tags.get(k.id);
    if (!t) { t = document.createElement('div'); t.className = 'tag3d'; t.innerHTML = '<b></b><i></i><s></s>'; v.lbl.appendChild(t); v.tags.set(k.id, t); }
    t.style.transform = `translate(${k.sx.toFixed(1)}px,${k.sy.toFixed(1)}px) translate(-50%,-100%) scale(${sc.toFixed(2)})`;
    t.style.zIndex = k.mine ? 99999 : Math.round((1 - k.z) * 10000);
    if (t.dataset.n !== nm) { t.dataset.n = nm; t.children[0].textContent = nm; }
    t.classList.toggle('me', k.mine);
    const s1 = k.sfx || '', s2 = k.say || '';
    if (t.dataset.s !== s1) { t.dataset.s = s1; t.children[1].textContent = s1; t.children[1].style.display = s1 ? '' : 'none'; }
    if (t.dataset.y !== s2) { t.dataset.y = s2; t.children[2].textContent = s2; t.children[2].style.display = s2 ? '' : 'none'; }
  }
  for (const [id, t] of v.tags) if (!show.has(id)) { t.remove(); v.tags.delete(id); }
}
/* 작은 지도 */
const MF_IN = { space: [.148, .282, .695, .509, 0], ice: [.221, .262, .552, .545, 1], candy: [.214, .32, .568, .474, 1], pirate: [.179, .24, .633, .598, 1], classroom: [.153, .254, .697, .555, 0] };
const MF_IMG = {};
function mini(v, c, md) {
  const fk = MFRAME[W.th.k] || 'classroom';
  if (!MF_IMG[fk]) { MF_IMG[fk] = new Image(); MF_IMG[fk].src = `${ASSET}hud/map-frame-${fk}.webp`; }
  const fi = MF_IMG[fk], FW = 240, FH = Math.round(FW * (fi.naturalHeight || 340) / (fi.naturalWidth || 330));
  if (!v.mini) { v.mini = document.createElement('canvas'); v.mini.className = 'mini3d'; v.cv.parentElement.appendChild(v.mini); }
  const k = v.mini; if (k.width !== FW || k.height !== FH) { k.width = FW; k.height = FH; }
  const x = k.getContext('2d'), m = W.m; k.style.display = '';
  const [ix, iy, iw, ih, round] = MF_IN[fk], bx = ix * FW, by = iy * FH, bw = iw * FW, bh = ih * FH;
  x.clearRect(0, 0, FW, FH); x.save(); x.beginPath();
  if (round) x.ellipse(bx + bw / 2, by + bh / 2, bw / 2 + 2, bh / 2 + 2, 0, 0, 7); else x.rect(bx - 2, by - 2, bw + 4, bh + 4);
  x.clip(); x.fillStyle = '#efe2c4'; x.fillRect(0, 0, FW, FH);
  const pad = round ? .16 : .06, sc = Math.min(bw * (1 - pad * 2) / W.sx, bh * (1 - pad * 2) / W.sz), ox = bx + (bw - W.sx * sc) / 2 - W.bx[0] * sc, oy = by + (bh - W.sz * sc) / 2 - W.bx[2] * sc;
  x.lineCap = x.lineJoin = 'round';
  const lane = (padw, col) => { x.strokeStyle = col; m.path.forEach((p, i) => { if (!i) return; const q = m.path[i - 1]; x.lineWidth = Math.max(3, (p[2] + q[2]) * sc) + padw; x.beginPath(); x.moveTo(ox + q[0] * sc, oy + q[1] * sc); x.lineTo(ox + p[0] * sc, oy + p[1] * sc); x.stroke(); }); };
  lane(3, '#8a6a44'); lane(0, '#6cc04a');
  const X = (a) => ox + a * sc, Y = (a) => oy + a * sc;
  c.ST.p.forEach((q) => { if (q[4]) return; const d = c.disp.get(q[0]); if (!d) return; x.fillStyle = q[0] === c.myPid ? '#ffd23f' : '#fff'; x.strokeStyle = '#333'; x.lineWidth = 1; x.beginPath(); x.arc(X(d.x), Y(d.y), q[0] === c.myPid ? 5 : 3, 0, 7); x.fill(); x.stroke(); });
  x.fillStyle = '#e8473b'; x.beginPath(); x.arc(X(m.hole[0]), Y(m.hole[1]), 4, 0, 7); x.fill();
  if (md && v.yaw != null) { x.strokeStyle = 'rgba(255,210,63,.95)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(md.x), Y(md.y)); x.arc(X(md.x), Y(md.y), 22, v.yaw - .5, v.yaw + .5); x.closePath(); x.stroke(); }
  x.restore();
  if (fi.complete && fi.naturalWidth) x.drawImage(fi, 0, 0, FW, FH);
}
/* 화면 좌표 → 바닥(코스) 좌표 */
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ndc = new THREE.Vector2();
function ground(cv, cx, cy) {
  const v = VIEWS.get(cv); if (!v) return null; const r = v.gl.getBoundingClientRect();
  ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, v.cam);
  const p = new THREE.Vector3(); return ray.ray.intersectPlane(plane, p) ? { x: p.x, y: p.z } : null;
}
function yawOf(cv) { const v = VIEWS.get(cv); return v && v.yaw != null ? v.yaw : null; }
function rotate(cv, da) { const v = VIEWS.get(cv); if (v && v.yaw != null) { v.yaw += da; v.yawT = v.yaw; v.man = 1; } }
function release(cv) { const v = VIEWS.get(cv); if (v) v.man = 0; }

// WebGL 되는지 확인
let ok = false;
try { const t = document.createElement('canvas'); ok = !!(t.getContext('webgl2') || t.getContext('webgl')); } catch (e) { ok = false; }
window.G3D = { ok, frame, ground, yawOf, rotate, release, play, sound, sample: (n, v) => sndOn && sample(n, v) };
document.documentElement.classList.toggle('has3d', ok);
