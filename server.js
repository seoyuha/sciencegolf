/* © seoyuha. All rights reserved. 무단 복제·배포·수정 금지
   사이언스 미니골프 — 실시간 서버 (Render용) */
'use strict';
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const G = require('./public/shared.js');

const PORT = process.env.PORT || 3000;
// 교사 비밀번호는 환경변수로만 받습니다. 없으면 아무도 로그인할 수 없도록 임의 값을 씁니다.
const TEACHER_PASSWORD = process.env.TEACHER_PASSWORD || process.env.TEACHER_PASS || process.env.TEACHER_PIN || crypto.randomBytes(24).toString('hex');
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
/* 받침에 따라 이/가, 을/를, 와/과 고르기 (숫자·영어도 대략 맞춰요) */
function josa(w, a, b) {
  const s = String(w).trim(); const c = s.charCodeAt(s.length - 1);
  let jong;
  if (c >= 0xAC00 && c <= 0xD7A3) jong = (c - 0xAC00) % 28 !== 0;
  else if (/[0-9]$/.test(s)) jong = '013678'.includes(s.slice(-1));
  else jong = /[lmnr]$/i.test(s);
  return s + (jong ? a : b);
}
function checkPassword(input) { try { return crypto.timingSafeEqual(sha(input), sha(TEACHER_PASSWORD)); } catch (e) { return false; } }

const app = express();
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));
app.get('/healthz', (req, res) => res.send('ok'));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false }, pingInterval: 10000, pingTimeout: 20000 });

/* ---------- 방 ---------- */
const rooms = new Map();
const BOT_NAMES = ['민준','서연','지호','하은','도윤','지우','시우','수아','예준','하린','유찬','채원','건우','다인','은호','서아','태윤','나연','준서','소율','현우','윤아','로운','가은'];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

function newRoom(cls) {
  let code; do { code = String(1000 + Math.floor(Math.random() * 9000)); } while (rooms.has(code));
  const room = {
    code, cls, created: Date.now(), lastActive: Date.now(), phase: 'lobby', holeIdx: 0, tick: 0, left: 0, el: 0, nextEv: 30, ev: null,
    settings: { unit: 0, tkN: 3, evAuto: true, chatOn: true, tradeOn: true, ballHit: true, order: G.MAPS.map((m, i) => i), time: null },
    players: new Map(), nextPid: 1, logs: [], trades: new Map(), dirty: true, ending: false, bumpLogT: 0, frame: 0
  };
  rooms.set(code, room);
  return room;
}
const M = room => G.MAPS[room.settings.order[room.holeIdx] ?? 0];
const total = p => p.golf + p.eng;
const players = room => [...room.players.values()];
const active = room => players(room).filter(p => p.bot || p.connected);
function ranking(room) { return players(room).sort((a, b) => total(b) - total(a) || a.strokesAll - b.strokesAll || a.pid - b.pid); }

function mkPlayer(room, name, bot) {
  const pid = room.nextPid++;
  return { pid, key: bot ? null : crypto.randomBytes(12).toString('hex'), name, bot, sock: null, connected: !!bot, skill: .8 + Math.random() * 1.2,
    ball: G.drawBall(-1), x: 0, y: 0, vx: 0, vy: 0, strokes: 0, strokesAll: 0, done: false, frozen: false, golf: 0, eng: 0, eng0: 0, cor: 0, tickets: 0,
    last: [0, 0], qbGot: {}, status: '대기', holeRes: '', guide: false, mul: false, portalCd: 0, sfx: '', sfxT: 0, say: '', sayT: 0,
    quiz: null, qq: [], quizT: null, bank: null, bankCd: 0, chatCd: 0, shotCd: 0, cd: 2, wp: 0, tradeOut: null };
}

function log(room, t) { room.logs.unshift(t); room.logs.length = Math.min(room.logs.length, 40); io.to('r:' + room.code).emit('log', t); }
function toP(p, ev, data) { if (!p.bot && p.sock) io.to(p.sock).emit(ev, data); }
function sendMe(p) { toP(p, 'me', { pid: p.pid, name: p.name, ball: p.ball, strokes: p.strokes, golf: p.golf, eng: p.eng, cor: p.cor, tk: p.tickets, guide: p.guide, mul: p.mul, done: p.done, hr: p.holeRes, frozen: p.frozen }); }
function float(p, t) { toP(p, 'float', t); }
const mult = room => room.ev && room.ev.type === 'golden' ? 2 : 1;
function addCorrect(room, p, pts) {
  const g = pts * mult(room); p.eng += g; p.cor++;
  if (p.cor % room.settings.tkN === 0) { p.tickets++; float(p, '🎟️ 교환권 +1'); log(room, `🎟️ ${p.name} 공 교환권 획득`); }
  room.dirty = true; return g;
}
function say(room, p, line) { p.say = line; p.sayT = 180; log(room, `💬 ${p.name}: ${line}`); }

/* ---------- 방 정보 보내기 ---------- */
function roster(room) {
  return ranking(room).map(p => ({ id: p.pid, n: p.name, b: p.ball, g: p.golf, e: p.eng, s: p.strokes, sa: p.strokesAll, d: p.done ? 1 : 0, st: p.status, hr: p.holeRes, tk: p.tickets, c: p.connected ? 1 : 0, bot: p.bot ? 1 : 0 }));
}
function roomInfo(room) {
  return { code: room.code, cls: room.cls, phase: room.phase, holeIdx: room.holeIdx, map: room.settings.order[room.holeIdx] ?? 0, settings: room.settings, players: roster(room), left: room.left, logs: room.logs.slice(0, 15) };
}
function pushRoom(room) { room.dirty = false; io.to('r:' + room.code).emit('room', roomInfo(room)); }
function pushState(room) {
  const ev = room.ev ? { ty: room.ev.type, r: Math.max(0, Math.ceil(room.ev.until - room.el)), cx: room.ev.cx, cy: room.ev.cy, cl: room.ev.claimed ? 1 : 0, wx: room.ev.wx, wy: room.ev.wy } : null;
  const ps = players(room).map(p => [p.pid, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, p.ball, p.done ? 1 : 0, p.sfxT > 0 ? p.sfx : 0, p.sayT > 0 ? p.say : 0, p.frozen ? 1 : 0]);
  io.to('r:' + room.code).emit('st', { tk: room.tick, l: Math.round(room.left * 10) / 10, ph: room.phase, ev, p: ps, hole: room.holeIdx, map: room.settings.order[room.holeIdx] ?? 0 });
}

/* ---------- 퀴즈 ---------- */
const QK = ['caddy', 'qbox', 'rescue', 'mul', 'chest', 'speed'];
function enqueue(room, p, kind, front) {
  if (p.bot) return;
  if (p.quiz && p.quiz.kind === kind) return;
  if (p.qq.includes(kind)) return;
  front ? p.qq.unshift(kind) : p.qq.push(kind);
  if (kind === 'rescue' || kind === 'mul') trySend(room, p, true);
}
function trySend(room, p, force) {
  if (p.bot || p.quiz || !p.qq.length || room.phase !== 'play') return;
  if (!force && Math.hypot(p.vx, p.vy) > 0) return;
  const kind = p.qq.shift();
  if (kind === 'speed' && !(room.ev && room.ev.type === 'speed')) return trySend(room, p, force);
  const q = G.pickQ(room.settings.unit);
  p.quiz = { id: crypto.randomBytes(4).toString('hex'), kind, a: q.a, at: Date.now() };
  toP(p, 'quiz', { id: p.quiz.id, kind, t: q.t, o: q.o, u: q.u });
  if (kind === 'rescue') { clearTimeout(p.quizT); p.quizT = setTimeout(() => { if (p.quiz && p.quiz.kind === 'rescue') answer(room, p, p.quiz.id, -1); }, 25000); }
}
function answer(room, p, id, i) {
  if (!p.quiz || p.quiz.id !== id) return;
  const q = p.quiz, ok = i === q.a; p.quiz = null; clearTimeout(p.quizT);
  let msg = ok ? '정답!' : '아쉬워요!';
  if (q.kind === 'caddy' && ok) { p.guide = true; addCorrect(room, p, 1); msg = '정답! 조준 가이드선 ON (+1)'; }
  if (q.kind === 'qbox' && ok) msg = `정답! +${addCorrect(room, p, 2)}점`;
  if (q.kind === 'chest' && ok) msg = `🎁 보물 획득! +${addCorrect(room, p, 3)}점`;
  if (q.kind === 'speed') {
    if (ok && room.ev && room.ev.type === 'speed' && room.ev.winners < 3) { room.ev.winners++; msg = `⚡ ${room.ev.winners}등! +${addCorrect(room, p, 2)}점`; log(room, `⚡ ${p.name} 스피드 퀴즈 ${room.ev.winners}등!`); }
    else if (ok) { p.cor++; msg = '정답! 아쉽게 늦었어요'; }
  }
  if (q.kind === 'rescue') { p.frozen = false; if (ok) { p.cor++; msg = '구조 성공! 벌타 없음'; } else { p.strokes++; p.strokesAll++; msg = i === -1 ? '시간 초과, +1타' : '아쉬워요! +1타'; } }
  if (q.kind === 'mul') { p.mul = true; if (ok) { p.cor++; p.x = p.last[0]; p.y = p.last[1]; p.vx = p.vy = 0; p.strokes--; p.strokesAll--; msg = '멀리건 성공! 다시 치기'; } else msg = '아쉬워요! 멀리건은 끝'; }
  if (ok) log(room, `📗 ${p.name} 과학 정답!`);
  toP(p, 'qres', { id, ok, a: q.a, msg });
  sendMe(p); room.dirty = true;
  setTimeout(() => trySend(room, p), 1000);
}

/* ---------- 홀 진행 ---------- */
function resetForHole(room, p) {
  const m = M(room);
  Object.assign(p, { x: m.tee[0] + (Math.random() - .5) * 24, y: m.tee[1] + (Math.random() - .5) * 18, vx: 0, vy: 0, strokes: 0, done: false, frozen: false, qbGot: {}, status: '플레이 중', holeRes: '', guide: false, mul: false, wp: 0, qq: [], quiz: null, cd: 1 + Math.random() * 3, portalCd: 0 });
  p.last = [p.x, p.y]; p.eng0 = p.eng; clearTimeout(p.quizT);
}
function startHole(room) {
  const m = M(room);
  room.phase = 'play'; room.tick = 0; room.el = 0; room.ev = null; room.nextEv = 25 + Math.random() * 10; room.ending = false;
  room.left = room.settings.time || m.time;
  players(room).forEach(p => { resetForHole(room, p); toP(p, 'holeStart', { map: room.settings.order[room.holeIdx] }); sendMe(p); enqueue(room, p, 'caddy'); });
  log(room, `⛳ ${room.holeIdx + 1}번 홀 ${m.icon} ${m.name} 시작! 제한 시간 ${Math.floor(room.left / 60)}분${room.left % 60 ? ' ' + room.left % 60 + '초' : ''}`);
  pushRoom(room);
}
function endHole(room) {
  if (room.phase !== 'play' && room.phase !== 'paused') return;
  room.phase = 'end'; room.ev = null;
  players(room).forEach(p => {
    if (!p.done) { p.golf -= 3; p.holeRes = '시간 초과 −3'; p.status = '시간 초과'; p.done = true; }
    p.quiz = null; p.qq = []; p.frozen = false; clearTimeout(p.quizT);
  });
  const r = ranking(room);
  r.forEach((p, i) => { toP(p, 'holeEnd', { hr: p.holeRes, eng: p.eng - p.eng0, rank: i + 1, total: total(p) }); sendMe(p); });
  log(room, `🏁 ${room.holeIdx + 1}번 홀 종료! 지금 1등 ${r[0] ? r[0].name : '-'}`);
  pushRoom(room);
}
function checkAllDone(room) {
  if (room.ending) return;
  const a = active(room);
  if (a.length && a.every(p => p.done)) { room.ending = true; setTimeout(() => { room.ending = false; endHole(room); }, 1500); }
}
function startGame(room) {
  const pool = G.BALLS.map((b, i) => i).sort(() => Math.random() - .5);
  players(room).forEach((p, i) => {
    p.ball = pool[i % pool.length]; p.golf = 0; p.eng = 0; p.cor = 0; p.tickets = 0; p.strokesAll = 0;
    toP(p, 'spin', { ball: p.ball }); sendMe(p);
  });
  room.holeIdx = 0; room.phase = 'spin'; room.logs = [];
  log(room, '🎰 골프공 랜덤 배정 중…'); pushRoom(room);
  setTimeout(() => { if (room.phase === 'spin') startHole(room); }, 3600);
}

/* ---------- 물리 콜백 ---------- */
function callbacks(room) {
  return {
    sfx(p, txt, bi) { p.sfx = txt || G.BALLS[p.ball][2]; p.sfxT = 30; },
    fall(p, why) {
      p.x = p.last[0]; p.y = p.last[1]; p.vx = p.vy = 0; p.sfx = why; p.sfxT = 50;
      if (p.bot) { if (Math.random() < .3) { p.strokes++; p.strokesAll++; log(room, `💦 ${p.name} ${why} 구조 퀴즈 실패 (+1타)`); } else log(room, `💦 ${p.name} ${why} 구조 퀴즈 성공!`); }
      else { log(room, `💦 ${p.name} ${why}`); p.frozen = true; if (p.quiz && p.quiz.kind !== 'rescue') { p.qq.unshift(p.quiz.kind); p.quiz = null; toP(p, 'qcancel', {}); } enqueue(room, p, 'rescue', true); }
      room.dirty = true;
    },
    sink(p) {
      const m = M(room), [pt, nm] = G.golfPts(p.strokes, m.par);
      p.golf += pt; p.holeRes = `${nm} ${pt >= 0 ? '+' : ''}${pt}`; p.status = '홀인 ✓';
      log(room, `${pt >= 4 ? '🎉' : '⛳'} ${p.name} ${p.strokes}타 ${nm}! (${pt >= 0 ? '+' : ''}${pt})`);
      if (p.bot) { if (room.settings.chatOn && Math.random() < .35) say(room, p, rnd(['야호, 성공!', '우와!', '가 보자!'])); }
      else { float(p, nm + '!'); p.qq = p.qq.filter(k => k === 'speed'); }
      players(room).forEach(q => { if (q.bot && q !== p && room.settings.chatOn && Math.random() < .04) say(room, q, '나이스 샷!'); });
      sendMe(p); room.dirty = true; checkAllDone(room);
    },
    qb(p) { if (p.bot) { if (Math.random() < .7) { addCorrect(room, p, 2); log(room, `❓ ${p.name} 물음표 상자 정답`); } } else enqueue(room, p, 'qbox'); },
    chest(p) {
      room.ev.claimed = p.name; room.ev.until = room.el + 2; log(room, `🎁 ${p.name} 보물 상자 발견!`);
      if (p.bot) { if (Math.random() < .7) addCorrect(room, p, 3); } else enqueue(room, p, 'chest', true);
    }
  };
}

/* ---------- 이벤트 ---------- */
function trigger(room, type) {
  if (room.phase !== 'play' || !G.EVENTS[type]) return;
  const m = M(room), ev = { type, until: room.el + G.EVENTS[type][2], winners: 0 };
  if (type === 'wind') { const a = Math.random() * Math.PI * 2; ev.wx = Math.cos(a); ev.wy = Math.sin(a); }
  if (type === 'chest') { const [x, y] = G.randomSpot(m); ev.cx = x; ev.cy = y; }
  room.ev = ev;
  log(room, `📣 이벤트: ${G.EVENTS[type][0]} ${G.EVENTS[type][1]}`);
  if (type === 'speed') {
    players(room).forEach(p => {
      if (p.bot) { if (Math.random() < .7) setTimeout(() => { if (room.ev === ev && ev.winners < 3) { ev.winners++; addCorrect(room, p, 2); log(room, `⚡ ${p.name} 스피드 퀴즈 ${ev.winners}등!`); } }, 2000 + Math.random() * 9000); }
      else if (p.connected) enqueue(room, p, 'speed', true);
    });
  }
}

/* ---------- 컴퓨터 친구 ---------- */
function botThink(room, p, m, dt) {
  if (Math.random() < dt * .05) addCorrect(room, p, 1);
  if (p.tickets > 0 && Math.random() < dt * .02) botTicket(room, p);
  if (p.done || p.frozen || Math.hypot(p.vx, p.vy) > 0) return;
  p.cd -= dt; if (p.cd > 0) return;
  // 여러 샷을 미리 굴려 보고 고르기 — 한 번에 조금씩(서버가 멈추지 않게)
  if (!p.plan || p.plan.p.x !== p.x || p.plan.p.y !== p.y) p.plan = G.botPlan(p, m, room.tick);
  if ((room.botBudget || 0) <= 0) return;
  const n = Math.min(room.botBudget, 30); room.botBudget -= n;
  const r = G.botPlanStep(p.plan, n); if (!r) return;
  p.plan = null; p.cd = 1.2 + Math.random() * 2;
  const [ang, pow] = r; shoot(room, p, ang, pow);
  if (room.settings.chatOn && Math.random() < .04) say(room, p, rnd(['잘 봐!', '행운을 빌어!', '가 보자!']));
}
function botTicket(room, p) {
  if (room.settings.tradeOn && Math.random() < .5) {
    const humans = players(room).filter(q => !q.bot && q.connected && !q.tradeIn);
    const others = players(room).filter(q => q !== p);
    const to = humans.length && Math.random() < .6 ? rnd(humans) : rnd(others);
    if (to) return requestTrade(room, p, to);
  }
  p.tickets--; p.ball = G.drawBall(p.ball);
  log(room, `🎰 ${p.name} 랜덤 뽑기 → ${G.BALLS[p.ball][0]} ${G.BALLS[p.ball][1]}${G.BALLS[p.ball][3] === 3 ? ' (전설!)' : ''}`); room.dirty = true;
}

/* ---------- 샷 ---------- */
function shoot(room, p, ang, pow) {
  p.last = [p.x, p.y]; p.vx = Math.cos(ang) * pow; p.vy = Math.sin(ang) * pow;
  p.strokes++; p.strokesAll++; p.sfx = G.BALLS[p.ball][2]; p.sfxT = 50; room.dirty = true;
}

/* ---------- 공 바꾸기 ---------- */
function requestTrade(room, from, to) {
  if (from.tradeOut || to.tradeIn || from.tickets < 1) return false;
  const id = crypto.randomBytes(4).toString('hex');
  const t = { id, from: from.pid, to: to.pid, exp: Date.now() + 20000 };
  room.trades.set(id, t); from.tradeOut = id; to.tradeIn = id;
  if (to.bot) setTimeout(() => replyTrade(room, id, Math.random() < .55), 1500);
  else toP(to, 'tradeReq', { id, from: from.name, fromBall: from.ball, myBall: to.ball });
  return true;
}
function replyTrade(room, id, ok) {
  const t = room.trades.get(id); if (!t) return;
  room.trades.delete(id);
  const a = room.players.get(t.from), b = room.players.get(t.to);
  if (a) a.tradeOut = null; if (b) b.tradeIn = null;
  if (!a || !b) return;
  if (ok && a.tickets > 0) {
    a.tickets--; [a.ball, b.ball] = [b.ball, a.ball];
    log(room, `🤝 ${a.name} ↔ ${b.name} 공 바꾸기 성공`);
    toP(a, 'tradeRes', { ok: true, text: `${b.name}: “좋아, 바꾸자!”`, ball: a.ball });
    toP(b, 'tradeRes', { ok: true, text: `${josa(a.name, '과', '와')} 공을 바꿨어요!`, ball: b.ball, silent: false });
  } else {
    log(room, `🙅 ${b.name}: 미안, 내 공이 좋아.`);
    toP(a, 'tradeRes', { ok: false, text: `${b.name}: “미안, 내 공이 좋아.”` });
  }
  sendMe(a); sendMe(b); room.dirty = true;
}

/* ---------- 게임 루프 (30회/초, 1회에 2프레임) ---------- */
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    room.frame++;
    for (const [id, t] of room.trades) if (now > t.exp) replyTrade(room, id, false);
    if (room.phase === 'play') {
      room.lastActive = now;
      const m = M(room), ctx = { tick: 0, ev: room.ev, cb: callbacks(room) };
      for (let f = 0; f < 2; f++) {
        room.tick++; room.left -= 1 / 60; room.el += 1 / 60; ctx.tick = room.tick; ctx.ev = room.ev; room.botBudget = 12;
        const ps = players(room);
        ps.forEach(p => { G.step(p, m, ctx); if (p.sfxT > 0) p.sfxT--; if (p.sayT > 0) p.sayT--; });
        if (room.settings.ballHit) G.collideBalls(ps.filter(p => p.bot || p.connected), (hit, got, v) => {
          got.sfx = '콩!'; got.sfxT = 30; hit.sfx = G.BALLS[hit.ball][2]; hit.sfxT = 30;
          if (v > 3 && now > room.bumpLogT) { room.bumpLogT = now + 1500; log(room, `💥 ${hit.name}의 ${josa(G.BALLS[hit.ball][1], '이', '가')} ${josa(got.name, '을', '를')} 콩!`); if (got.bot && room.settings.chatOn && Math.random() < .4) say(room, got, rnd(['앗!', '앗, 콩!', '우와!'])); }
          if (!got.bot && v > 2) float(got, '콩! 밀렸어요');
        });
        ps.forEach(p => {
          if (p.bot) botThink(room, p, m, 1 / 60);
          if (!p.done && !p.frozen && p.strokes >= m.par + 4 && Math.hypot(p.vx, p.vy) === 0) {
            p.done = true; p.golf -= 2; p.holeRes = '최대 타수 −2'; p.status = '공 줍기'; p.qq = p.qq.filter(k => k === 'speed');
            log(room, `🤚 ${p.name} 최대 타수(파+4) 도달, 공 줍기`); sendMe(p); room.dirty = true; checkAllDone(room);
          }
        });
      }
      if (room.ev && room.el > room.ev.until) { log(room, `📣 ${G.EVENTS[room.ev.type][0].replace('!', '')} 끝`); room.ev = null; }
      if (!room.ev && room.settings.evAuto && room.el >= room.nextEv && room.left > 15) { room.nextEv = room.el + 30 + Math.random() * 15; trigger(room, rnd(Object.keys(G.EVENTS))); }
      players(room).forEach(p => trySend(room, p));
      if (room.left <= 0) endHole(room);
    }
    if (room.phase !== 'lobby' && room.frame % 2 === 0) pushState(room);
    if (room.dirty && room.frame % 8 === 0 || room.frame % 60 === 0) pushRoom(room);
  }
}, 1000 / 30);

// 3시간 동안 쓰지 않은 방 정리
setInterval(() => { const now = Date.now(); for (const [c, r] of rooms) if (now - r.lastActive > 3 * 3600 * 1000) rooms.delete(c); }, 600000);

/* ---------- 소켓 ---------- */
io.on('connection', socket => {
  const getRoom = () => rooms.get(socket.data.code);
  const me = () => { const r = getRoom(); return r && socket.data.pid ? r.players.get(socket.data.pid) : null; };
  const isT = () => socket.data.teacher && getRoom() && socket.data.troom === socket.data.code;

  socket.on('teacher:login', (d, ack) => {
    if (typeof ack !== 'function') return;
    if (!checkPassword(d && d.pw)) return ack({ ok: false });
    socket.data.teacher = true;
    ack({ ok: true, rooms: [...rooms.values()].map(r => ({ code: r.code, cls: r.cls, n: r.players.size, phase: r.phase })) });
  });
  socket.on('teacher:create', (d, ack) => {
    if (!socket.data.teacher || typeof ack !== 'function') return;
    const room = newRoom(clean(d && d.cls, 20) || '우리 반');
    ack({ code: room.code });
  });
  socket.on('teacher:open', (d, ack) => {
    if (!socket.data.teacher || typeof ack !== 'function') return;
    const room = rooms.get(String(d && d.code)); if (!room) return ack({ ok: false });
    socket.data.code = room.code; socket.data.troom = room.code; socket.join('r:' + room.code);
    ack({ ok: true }); socket.emit('room', roomInfo(room));
  });
  socket.on('rooms:open', (d, ack) => {
    if (typeof ack !== 'function') return;
    ack([...rooms.values()].sort((a, b) => a.cls.localeCompare(b.cls, 'ko', { numeric: true })).map(r => ({ code: r.code, cls: r.cls, taken: players(r).filter(q => !q.bot && q.connected && /^\d+번$/.test(q.name)).map(q => parseInt(q.name)) })));
  });
  socket.on('watch', (d, ack) => {
    const room = rooms.get(String(d && d.code)); if (typeof ack !== 'function') return; if (!room) return ack({ ok: false });
    socket.data.code = room.code; socket.join('r:' + room.code); ack({ ok: true }); socket.emit('room', roomInfo(room));
  });
  socket.on('join', (d, ack) => {
    if (typeof ack !== 'function') return;
    const room = rooms.get(String(d && d.code)); if (!room) return ack({ ok: false, msg: '반 코드를 다시 확인해 주세요' });
    const num = Number(d.num);
    let p = null;
    if (Number.isInteger(num) && num >= 1 && num <= 40) {
      /* 번호로 입장: 같은 번호가 이미 접속해 있으면 막고, 끊겨 있으면 이어서 해요 */
      p = players(room).find(q => !q.bot && q.name === num + '번') || null;
      if (p && p.connected && p.key !== d.key) return ack({ ok: false, msg: num + '번은 이미 들어와 있어요. 내 번호가 맞는지 확인해 주세요' });
      if (!p) d.name = num + '번';
    } else if (d.key) p = players(room).find(q => q.key === d.key) || null;
    if (!p) {
      const name = clean(d.name, 10); if (!name) return ack({ ok: false, msg: '번호를 골라 주세요' });
      if (room.players.size >= 40) return ack({ ok: false, msg: '방이 가득 찼어요' });
      let nm = name, k = 2; while (players(room).some(q => q.name === nm)) nm = name + k++;
      p = mkPlayer(room, nm, false); room.players.set(p.pid, p);
      if (room.phase === 'play' || room.phase === 'paused') resetForHole(room, p);
      else if (room.phase === 'end') { p.done = true; p.status = '다음 홀부터'; }
      log(room, `👋 ${p.name} 입장`);
    }
    if (p.sock && p.sock !== socket.id) io.to(p.sock).emit('kicked', '다른 기기에서 접속했어요');
    p.sock = socket.id; p.connected = true;
    socket.data.code = room.code; socket.data.pid = p.pid; socket.join('r:' + room.code);
    ack({ ok: true, key: p.key, pid: p.pid, name: p.name, cls: room.cls });
    socket.emit('room', roomInfo(room)); sendMe(p);
    if (p.quiz) { const old = p.quiz; p.quiz = null; p.qq.unshift(old.kind); }
    room.dirty = true;
  });

  socket.on('shoot', d => {
    const room = getRoom(), p = me(); if (!room || !p || room.phase !== 'play' || p.done || p.frozen) return;
    if (Math.hypot(p.vx, p.vy) > 0 || Date.now() < p.shotCd) return;
    if (p.quiz) { if (p.quiz.kind === 'rescue' || p.quiz.kind === 'mul') return; p.qq = p.qq.filter(k => k !== p.quiz.kind); p.quiz = null; }
    const ang = Number(d && d.ang), pow = Number(d && d.pow);
    if (!isFinite(ang) || !isFinite(pow)) return;
    p.shotCd = Date.now() + 300;
    shoot(room, p, ang, Math.max(0, Math.min(G.MAXPOW, pow))); sendMe(p);
  });
  socket.on('answer', d => { const room = getRoom(), p = me(); if (room && p && d) answer(room, p, d.id, Number(d.i)); });
  socket.on('skip', d => { const room = getRoom(), p = me(); if (!room || !p || !p.quiz || !d || p.quiz.id !== d.id) return; if (p.quiz.kind === 'rescue' || p.quiz.kind === 'mul') return; p.quiz = null; setTimeout(() => trySend(room, p), 500); });
  socket.on('mul', () => {
    const room = getRoom(), p = me(); if (!room || !p || room.phase !== 'play' || p.done || p.mul || p.strokes < 1 || p.frozen || Math.hypot(p.vx, p.vy) > 0) return;
    if (p.quiz) { p.qq.unshift(p.quiz.kind); p.quiz = null; }
    p.qq = p.qq.filter(k => k !== 'mul'); enqueue(room, p, 'mul', true);
  });
  socket.on('bank:get', () => {
    const room = getRoom(), p = me(); if (!room || !p) return;
    if (!p.bank) { const q = G.pickQ(room.settings.unit); p.bank = { id: crypto.randomBytes(4).toString('hex'), a: q.a, t: q.t, o: q.o, u: q.u }; }
    socket.emit('bank', { id: p.bank.id, t: p.bank.t, o: p.bank.o, u: p.bank.u, cd: Math.max(0, p.bankCd - Date.now()) });
  });
  socket.on('bank:answer', d => {
    const room = getRoom(), p = me(); if (!room || !p || !p.bank || !d || d.id !== p.bank.id || room.phase === 'lobby' || room.phase === 'spin') return;
    if (Date.now() < p.bankCd) return;
    const ok = Number(d.i) === p.bank.a, a = p.bank.a; p.bank = null;
    let g = 0; if (ok) g = addCorrect(room, p, 1); else p.bankCd = Date.now() + 4000;
    socket.emit('bres', { id: d.id, ok, a, g, cd: ok ? 0 : 4000 }); sendMe(p);
  });
  socket.on('say', d => {
    const room = getRoom(), p = me(); if (!room || !p || !room.settings.chatOn || Date.now() < p.chatCd) return;
    const line = G.LINES[Number(d && d.i)]; if (!line) return;
    p.chatCd = Date.now() + 2500; say(room, p, line);
    if (Math.random() < .5) { const bots = players(room).filter(q => q.bot); if (bots.length) setTimeout(() => say(room, rnd(bots), rnd(line === '나이스 샷!' || line === '과학 천재!' ? ['고마워!'] : ['행운을 빌어!', '우와!', '가 보자!', '아깝다!'])), 900); }
  });
  socket.on('ticket:draw', () => {
    const room = getRoom(), p = me(); if (!room || !p || p.tickets < 1) return;
    p.tickets--; p.ball = G.drawBall(p.ball);
    socket.emit('draw', { ball: p.ball }); log(room, `🎰 ${p.name} 랜덤 뽑기 → ${G.BALLS[p.ball][0]} ${G.BALLS[p.ball][1]}${G.BALLS[p.ball][3] === 3 ? ' (전설!)' : ''}`);
    sendMe(p); room.dirty = true;
  });
  socket.on('ticket:trade', d => {
    const room = getRoom(), p = me(); if (!room || !p || !room.settings.tradeOn || p.tickets < 1) return;
    const to = room.players.get(Number(d && d.to));
    if (!to || to === p || (!to.bot && !to.connected)) return socket.emit('tradeRes', { ok: false, text: '지금은 그 친구와 바꿀 수 없어요' });
    if (!requestTrade(room, p, to)) socket.emit('tradeRes', { ok: false, text: '이미 진행 중인 교환이 있어요' });
  });
  socket.on('trade:reply', d => {
    const room = getRoom(), p = me(); if (!room || !p || !d) return;
    const t = room.trades.get(d.id); if (!t || t.to !== p.pid) return;
    replyTrade(room, d.id, !!d.ok);
  });

  /* 교사 제어 */
  socket.on('ctl', d => {
    if (!isT() || !d) return; const room = getRoom(); room.lastActive = Date.now();
    const a = d.act;
    if (a === 'startGame' && (room.phase === 'lobby' || room.phase === 'final')) startGame(room);
    if (a === 'startHole' && room.phase === 'end') startHole(room);
    if (a === 'pause' && room.phase === 'play') { room.phase = 'paused'; log(room, '⏸ 선생님이 잠깐 멈췄어요'); }
    else if (a === 'pause' && room.phase === 'paused') { room.phase = 'play'; log(room, '▶ 다시 시작!'); }
    if (a === 'plus' && (room.phase === 'play' || room.phase === 'paused')) { room.left += 30; log(room, '⏱ 시간 +30초'); }
    if (a === 'endHole') endHole(room);
    if (a === 'next') {
      if (room.phase === 'play' || room.phase === 'paused') endHole(room);
      else if (room.phase === 'end') {
        if (room.holeIdx < room.settings.order.length - 1) { room.holeIdx++; startHole(room); }
        else { room.phase = 'final'; const r = ranking(room); r.forEach((p, i) => toP(p, 'final', { rank: i + 1, total: total(p), n: r.length })); log(room, `🏆 모든 홀 끝! 우승 ${r[0] ? r[0].name : '-'}`); }
      }
    }
    if (a === 'reset') { room.phase = 'lobby'; room.holeIdx = 0; room.ev = null; players(room).forEach(p => { Object.assign(p, { golf: 0, eng: 0, cor: 0, tickets: 0, strokes: 0, strokesAll: 0, done: false, frozen: false, status: '대기', holeRes: '', quiz: null, qq: [] }); toP(p, 'reset', {}); sendMe(p); }); room.logs = []; log(room, '처음 화면으로'); }
    if (a === 'event') trigger(room, d.type);
    if (a === 'settings' && d.s) {
      const s = d.s, st = room.settings;
      if (s.unit != null && s.unit >= 0 && s.unit <= G.UNITS.length) st.unit = s.unit | 0;
      if ([3, 5, 7].includes(s.tkN)) st.tkN = s.tkN;
      ['evAuto', 'chatOn', 'tradeOn', 'ballHit'].forEach(k => { if (typeof s[k] === 'boolean') st[k] = s[k]; });
      if (Array.isArray(s.order) && room.phase === 'lobby') { const o = s.order.map(Number).filter(i => i >= 0 && i < G.MAPS.length); if (o.length) st.order = [...new Set(o)]; }
      if (s.time === null || (s.time >= 60 && s.time <= 600)) st.time = s.time;
    }
    if (a === 'bots') { const n = Math.max(0, Math.min(24, d.n | 0)); players(room).filter(p => p.bot).forEach(p => room.players.delete(p.pid));
      for (let i = 0; i < n; i++) { const p = mkPlayer(room, 'AI ' + BOT_NAMES[i], true); room.players.set(p.pid, p); if (room.phase === 'play' || room.phase === 'paused') resetForHole(room, p); else if (room.phase === 'end') p.done = true; }
      log(room, n ? `🤖 연습용 컴퓨터 친구 ${n}명` : '🤖 컴퓨터 친구 모두 나감'); }
    if (a === 'kick') { const p = room.players.get(Number(d.id)); if (p) { toP(p, 'kicked', '선생님이 내보냈어요'); room.players.delete(p.pid); log(room, `🚪 ${p.name} 퇴장`); } }
    room.dirty = true; pushRoom(room);
  });

  socket.on('disconnect', () => {
    const room = getRoom(), p = me();
    if (room && p && p.sock === socket.id) { p.connected = false; p.sock = null; room.dirty = true; if (room.phase === 'play') checkAllDone(room); }
  });
});

server.listen(PORT, () => console.log('사이언스 미니골프 서버 실행 중: ' + PORT));
