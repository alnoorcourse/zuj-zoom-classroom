const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { Server } = require('socket.io');
const { mountArchiveRoutes } = require('./archive-service.cjs');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e6 });

const STUDENT_DOMAIN = '@std-zuj.edu.jo';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^[a-z0-9_-]{3,20}$/;
const TEACHER_GRACE_MS = 10 * 60 * 1000; // auto-end if teacher is gone this long
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

/* =====================================================================
   Persistence (simple JSON file: codes, lecture history, profiles, sessions)
   ===================================================================== */
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
let db = { codes: {}, history: [], profiles: {}, sessions: {} };

try {
  if (fs.existsSync(DB_FILE)) db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8')));
} catch (e) { console.error('Could not read db.json, starting fresh:', e.message); }

function saveNow() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DB_FILE);
  } catch (e) { console.error('save failed:', e.message); }
}
let saveTimer = null;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300); }
['SIGINT', 'SIGTERM'].forEach((sig) => process.on(sig, () => { saveNow(); process.exit(0); }));

/* =====================================================================
   Auth: instant form login (domain match only, no verification).
   A random token is issued so APIs/sockets can tell who is calling.
   ===================================================================== */
function validateLogin({ name, email, role }) {
  name = String(name || '').trim().slice(0, 80);
  email = String(email || '').trim().toLowerCase();
  if (!name) return { ok: false, error: 'name_required' };
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'email_invalid' };
  if (role === 'student') {
    if (!email.endsWith(STUDENT_DOMAIN)) return { ok: false, error: 'student_domain' };
  } else if (role === 'teacher') {
    if (email.endsWith(STUDENT_DOMAIN)) return { ok: false, error: 'teacher_domain' };
  } else return { ok: false, error: 'role_invalid' };
  return { ok: true, user: { name, email, role } };
}

function pruneSessions() {
  const now = Date.now();
  const entries = Object.entries(db.sessions);
  entries.forEach(([t, s]) => { if (now - s.createdAt > SESSION_TTL_MS) delete db.sessions[t]; });
  const left = Object.entries(db.sessions);
  if (left.length > 5000) {
    left.sort((a, b) => a[1].createdAt - b[1].createdAt).slice(0, left.length - 5000).forEach(([t]) => delete db.sessions[t]);
  }
}

function userFromToken(token) {
  const s = token && db.sessions[token];
  return s ? { name: s.name, email: s.email, role: s.role } : null;
}

function auth(role) {
  return (req, res, next) => {
    const h = req.get('Authorization') || '';
    const user = userFromToken(h.startsWith('Bearer ') ? h.slice(7) : '');
    if (!user) return res.status(401).json({ error: 'unauthorized' });
    if (role && user.role !== role) return res.status(403).json({ error: 'forbidden' });
    req.user = user;
    next();
  };
}

mountArchiveRoutes(app, {
  auth,
  userFromToken,
  getHistory: () => db.history,
  getCourse: (code) => db.codes[code] || null,
  getActiveStudents: (code) => {
    const room = rooms.get(code);
    return room
      ? [...room.students.values()].filter((student) => student.socketId).map((student) => student.email)
      : [];
  },
});

/* ---------- avatars ---------- */
const avatarHash = (email) => crypto.createHash('sha1').update(email).digest('hex').slice(0, 16);
let avatarIndex = {};
function rebuildAvatarIndex() {
  avatarIndex = {};
  Object.entries(db.profiles).forEach(([email, p]) => { if (p.photo) avatarIndex[avatarHash(email)] = email; });
}
rebuildAvatarIndex();
function avatarUrl(email) {
  const p = db.profiles[email];
  return p && p.photo ? '/avatar/' + avatarHash(email) + '?v=' + (p.updatedAt || 0) : null;
}

app.get('/avatar/:h', (req, res) => {
  const email = avatarIndex[req.params.h];
  const p = email && db.profiles[email];
  if (!p || !p.photo) return res.status(404).end();
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(p.photo);
  if (!m) return res.status(404).end();
  res.set('Content-Type', m[1]);
  res.set('Cache-Control', 'public, max-age=86400');
  res.send(Buffer.from(m[2], 'base64'));
});

/* =====================================================================
   REST API
   ===================================================================== */
app.post('/classroom-api/login', (req, res) => {
  const r = validateLogin(req.body || {});
  if (!r.ok) return res.status(400).json({ error: r.error });
  pruneSessions();
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = Object.assign({ createdAt: Date.now() }, r.user);
  save();
  res.json({ token, user: Object.assign({}, r.user, { avatar: avatarUrl(r.user.email) }) });
});

app.get('/classroom-api/me', auth(), (req, res) => {
  res.json({ user: Object.assign({}, req.user, { avatar: avatarUrl(req.user.email) }) });
});

app.post('/classroom-api/profile', auth(), (req, res) => {
  const photo = req.body && req.body.photo;
  if (photo === null) {
    delete db.profiles[req.user.email];
  } else {
    if (typeof photo !== 'string' || photo.length > 400000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo))
      return res.status(400).json({ error: 'photo_invalid' });
    db.profiles[req.user.email] = { photo, updatedAt: Date.now() };
  }
  rebuildAvatarIndex();
  save();
  res.json({ avatar: avatarUrl(req.user.email) });
});

/* ---------- lecture codes ---------- */
const isLive = (r) => !!(r && r.startedAt && !r.ended);

function randomCode() {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (let i = 0; i < 50; i++) {
    let c = '';
    for (let j = 0; j < 4; j++) c += chars[crypto.randomInt(chars.length)];
    if (!db.codes[c]) return c;
  }
  return crypto.randomBytes(4).toString('hex');
}

app.get('/classroom-api/codes', auth('teacher'), (req, res) => {
  const list = Object.values(db.codes)
    .filter((c) => c.teacherEmail === req.user.email)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((c) => {
      const r = rooms.get(c.code);
      return Object.assign({}, c, {
        live: isLive(r),
        startedAt: isLive(r) ? r.startedAt : null,
        online: r ? [...r.students.values()].filter((s) => s.socketId).length : 0,
      });
    });
  res.json({ codes: list });
});

app.post('/classroom-api/codes', auth('teacher'), (req, res) => {
  const subject = String((req.body && req.body.subject) || '').trim().slice(0, 80);
  const section = String((req.body && req.body.section) || '').trim().slice(0, 40);
  let code = String((req.body && req.body.code) || '').trim().toLowerCase();
  if (!subject) return res.status(400).json({ error: 'subject_required' });
  if (!code) code = randomCode();
  else if (!CODE_RE.test(code)) return res.status(400).json({ error: 'code_invalid' });
  if (db.codes[code]) return res.status(409).json({ error: 'code_taken' });
  const rec = { code, subject, section, teacherEmail: req.user.email, teacherName: req.user.name, createdAt: Date.now() };
  db.codes[code] = rec;
  saveNow();
  res.json({ code: rec });
});

app.delete('/classroom-api/codes/:code', auth('teacher'), (req, res) => {
  const code = String(req.params.code).toLowerCase();
  const c = db.codes[code];
  if (!c || c.teacherEmail !== req.user.email) return res.status(404).json({ error: 'not_found' });
  if (isLive(rooms.get(code))) return res.status(409).json({ error: 'code_live' });
  delete db.codes[code];
  saveNow();
  res.json({ ok: true });
});

app.get('/classroom-api/codes/:code/check', auth(), (req, res) => {
  const code = String(req.params.code || '').trim().toLowerCase();
  const c = db.codes[code];
  if (!c) return res.json({ exists: false });
  res.json({ exists: true, code, subject: c.subject, section: c.section, teacherName: c.teacherName, live: isLive(rooms.get(code)) });
});

/* ---------- lecture history (teacher's own) ---------- */
app.get('/classroom-api/history', auth('teacher'), (req, res) => {
  const list = db.history
    .filter((h) => h.teacherEmail === req.user.email)
    .sort((a, b) => b.endedAt - a.endedAt)
    .map(({ students, ...rest }) => rest);
  res.json({ history: list });
});

app.get('/classroom-api/history/:id', auth('teacher'), (req, res) => {
  const h = db.history.find((x) => x.id === req.params.id && x.teacherEmail === req.user.email);
  if (!h) return res.status(404).json({ error: 'not_found' });
  res.json({ lecture: h });
});

/* ---------- student schedule and attendance (read-only views of existing data) ---------- */
app.get('/classroom-api/student/attendance', auth('student'), (req, res) => {
  const lectures = db.history
    .filter((h) => Array.isArray(h.students) && h.students.some((s) => s.email === req.user.email))
    .sort((a, b) => b.startedAt - a.startedAt)
    .map((h) => {
      const student = h.students.find((s) => s.email === req.user.email);
      return {
        id: h.id,
        code: h.code,
        subject: h.subject,
        section: h.section,
        teacherName: h.teacherName,
        startedAt: h.startedAt,
        endedAt: h.endedAt,
        durationSec: h.durationSec,
        presentSec: student.presentSec,
        percent: student.percent,
        joins: student.joins,
        handRaises: student.handRaises,
        chats: student.chats,
        participation: student.participation,
      };
    });
  res.json({ lectures });
});

/* =====================================================================
   Live rooms
   ===================================================================== */
const rooms = new Map(); // code -> room

app.get('/classroom-api/open-rooms', auth('student'), (req, res) => {
  const openRooms = [...rooms.values()]
    .filter((room) => isLive(room))
    .map((room) => ({
      code: room.code,
      subject: room.subject,
      section: room.section,
      teacherName: room.teacherName,
      startedAt: room.startedAt,
      online: [...room.students.values()].filter((student) => student.socketId).length,
    }))
    .sort((a, b) => b.startedAt - a.startedAt);
  res.json({ rooms: openRooms });
});

function getRoom(code) {
  let r = rooms.get(code);
  if (!r) {
    const c = db.codes[code];
    r = {
      code, subject: c.subject, section: c.section,
      teacherEmail: c.teacherEmail, teacherName: c.teacherName,
      teacherSocket: null,
      students: new Map(), // email -> record
      banned: new Set(),
      startedAt: null, ended: false, muteLock: false, autoEndTimer: null,
    };
    rooms.set(code, r);
  }
  return r;
}

/* attendance segments: [{join, leave|null}] */
function openSeg(s) { s.segs.push({ join: Date.now(), leave: null }); }
function closeSeg(s) {
  const last = s.segs[s.segs.length - 1];
  if (last && last.leave == null) last.leave = Date.now();
  s.socketId = null;
}
function overlap(seg, from, to) {
  const a = Math.max(seg.join, from);
  const b = Math.min(seg.leave == null ? to : seg.leave, to);
  return Math.max(0, b - a);
}
function presentMs(room, s, to) {
  if (!room.startedAt) return 0;
  return s.segs.reduce((sum, g) => sum + overlap(g, room.startedAt, to), 0);
}

function rosterOf(room) {
  const now = Date.now();
  const elapsed = room.startedAt ? now - room.startedAt : 0;
  const students = [...room.students.values()]
    .filter((s) => s.socketId || presentMs(room, s, now) > 0)
    .map((s) => {
      const ms = presentMs(room, s, now);
      return {
        id: s.socketId, name: s.name, email: s.email, online: !!s.socketId,
        hand: s.hand, mic: s.mic, cam: s.cam, locked: s.locked,
        handRaises: s.handRaises, chats: s.chats,
        presentSec: Math.round(ms / 1000),
        percent: elapsed > 0 ? Math.min(100, Math.round((ms / elapsed) * 1000) / 10) : 0,
        avatar: avatarUrl(s.email),
      };
    });
  return { elapsedSec: Math.round(elapsed / 1000), started: !!room.startedAt, students };
}

function participantsOf(room) {
  const list = [];
  list.push({ id: room.teacherSocket || 'teacher', name: room.teacherName, role: 'teacher', online: !!room.teacherSocket, avatar: avatarUrl(room.teacherEmail) });
  room.students.forEach((s) => {
    if (s.socketId) list.push({ id: s.socketId, name: s.name, role: 'student', online: true, hand: s.hand, mic: s.mic, cam: s.cam, avatar: avatarUrl(s.email) });
  });
  return { list, count: list.filter((p) => p.online).length };
}

function pushAll(room) {
  if (room.ended) return;
  io.to(room.code).emit('participants', participantsOf(room));
  if (room.teacherSocket) io.to(room.teacherSocket).emit('roster', rosterOf(room));
}
setInterval(() => rooms.forEach((r) => { if (r.teacherSocket && !r.ended) io.to(r.teacherSocket).emit('roster', rosterOf(r)); }), 3000);

function endSession(room, reason) {
  if (room.ended) return null;
  room.ended = true;
  clearTimeout(room.autoEndTimer);
  const endedAt = Date.now();
  let record = null;
  // remember who is online now: closing attendance segments clears socketId
  const onlineSockets = [];
  room.students.forEach((s) => { if (s.socketId) onlineSockets.push(s.socketId); });

  if (room.startedAt) {
    const duration = endedAt - room.startedAt;
    const students = [];
    room.students.forEach((s) => {
      if (s.socketId) closeSeg(s);
      const sessions = s.segs
        .map((g) => ({ join: Math.max(g.join, room.startedAt), leave: Math.min(g.leave == null ? endedAt : g.leave, endedAt) }))
        .filter((g) => g.leave > g.join);
      if (!sessions.length) return;
      const ms = sessions.reduce((a, g) => a + (g.leave - g.join), 0);
      students.push({
        name: s.name, email: s.email,
        presentSec: Math.round(ms / 1000),
        percent: duration > 0 ? Math.min(100, Math.round((ms / duration) * 1000) / 10) : 0,
        joins: sessions.length,
        firstJoin: sessions[0].join,
        lastLeave: sessions[sessions.length - 1].leave,
        sessions,
        handRaises: s.handRaises, chats: s.chats,
        participation: s.handRaises + s.chats,
      });
    });
    students.sort((a, b) => a.name.localeCompare(b.name));
    record = {
      id: crypto.randomBytes(6).toString('hex'),
      code: room.code, subject: room.subject, section: room.section,
      teacherEmail: room.teacherEmail, teacherName: room.teacherName,
      startedAt: room.startedAt, endedAt, durationSec: Math.round(duration / 1000),
      endReason: reason,
      studentCount: students.length,
      avgPercent: students.length ? Math.round((students.reduce((a, s) => a + s.percent, 0) / students.length) * 10) / 10 : 0,
      students,
    };
    db.history.push(record);
    saveNow();
  }

  // kick every student out and close the room
  onlineSockets.forEach((id) => {
    const sock = io.sockets.sockets.get(id);
    if (sock) { sock.emit('lecture-ended'); sock.disconnect(true); }
  });
  room.students.forEach((s) => { s.socketId = null; });
  if (room.teacherSocket) {
    const { students, ...summary } = record || {};
    io.to(room.teacherSocket).emit('lecture-saved', { id: record ? record.id : null, summary: record ? summary : null });
  }
  rooms.delete(room.code);
  return record;
}

io.on('connection', (socket) => {
  let ctx = null; // { room, user }
  let lastAnnotationAt = 0;

  socket.on('join', (payload, ack) => {
    ack = typeof ack === 'function' ? ack : () => {};
    const user = userFromToken(payload && payload.token);
    const code = String((payload && payload.code) || '').trim().toLowerCase();
    if (!user) return ack({ ok: false, error: 'unauthorized' });
    const c = db.codes[code];
    if (!c) return ack({ ok: false, error: 'code_not_found' });

    /* ----- teacher: this is "start / resume broadcast" ----- */
    if (user.role === 'teacher') {
      if (c.teacherEmail !== user.email) return ack({ ok: false, error: 'not_your_code' });
      for (const r of rooms.values()) {
        if (r.teacherEmail === user.email && r.code !== code && isLive(r))
          return ack({ ok: false, error: 'already_live', code: r.code });
      }
      const room = getRoom(code);
      if (room.teacherSocket && room.teacherSocket !== socket.id) {
        const old = io.sockets.sockets.get(room.teacherSocket);
        if (old) { old.emit('replaced'); old.disconnect(true); }
      }
      clearTimeout(room.autoEndTimer);
      room.teacherSocket = socket.id;
      if (!room.startedAt) room.startedAt = Date.now();
      ctx = { room, user };
      socket.join(code);
      ack({ ok: true, role: 'teacher', subject: room.subject, section: room.section, code, startedAt: room.startedAt, muteLock: room.muteLock });
      io.to(code).emit('teacher-ready', { id: socket.id, name: user.name });
      room.students.forEach((s) => s.socketId && socket.emit('student-joined', { id: s.socketId, name: s.name }));
      pushAll(room);
      return;
    }

    /* ----- student ----- */
    const room = getRoom(code);
    if (room.banned.has(user.email)) return ack({ ok: false, error: 'banned' });

    let s = room.students.get(user.email);
    if (s && s.socketId && s.socketId !== socket.id) {
      const old = io.sockets.sockets.get(s.socketId);
      closeSeg(s);
      if (old) { old.emit('replaced'); old.disconnect(true); }
    }
    if (!s) {
      s = { name: user.name, email: user.email, socketId: null, segs: [], hand: false, mic: false, cam: false, locked: false, handRaises: 0, chats: 0 };
      room.students.set(user.email, s);
    }
    s.name = user.name;
    s.socketId = socket.id;
    s.hand = false; s.mic = false; s.cam = false;
    openSeg(s);
    ctx = { room, user };
    socket.join(code);
    ack({
      ok: true, role: 'student', code, subject: room.subject, section: room.section,
      locked: room.muteLock || s.locked,
      live: !!room.startedAt,
      teacher: room.teacherSocket ? { id: room.teacherSocket, name: room.teacherName } : null,
    });
    if (room.teacherSocket) io.to(room.teacherSocket).emit('student-joined', { id: socket.id, name: s.name });
    io.to(code).emit('system-msg', { key: 'joined', name: s.name });
    pushAll(room);
  });

  socket.on('signal', (msg) => {
    if (!ctx || ctx.room.ended || !msg || typeof msg.to !== 'string') return;
    const target = io.sockets.sockets.get(msg.to);
    if (!target || !target.rooms.has(ctx.room.code) || !msg.data || typeof msg.data !== 'object') return;
    const isAllowedPeer = ctx.user.role === 'teacher'
      ? [...ctx.room.students.values()].some((s) => s.socketId === target.id)
      : target.id === ctx.room.teacherSocket;
    if (!isAllowedPeer) return;
    if (msg.data.sdp && (!['offer', 'answer'].includes(msg.data.sdp.type) ||
        typeof msg.data.sdp.sdp !== 'string' || msg.data.sdp.sdp.length > 250000)) return;
    if (msg.data.candidate && JSON.stringify(msg.data.candidate).length > 4000) return;
    io.to(msg.to).emit('signal', { from: socket.id, data: msg.data });
  });

  socket.on('renegotiate-request', () => {
    if (!ctx || ctx.room.ended || ctx.user.role !== 'student' || !ctx.room.teacherSocket) return;
    io.to(ctx.room.teacherSocket).emit('renegotiate-student', { id: socket.id });
  });

  socket.on('chat', (text) => {
    if (!ctx || ctx.room.ended || typeof text !== 'string') return;
    text = text.trim().slice(0, 500);
    if (!text) return;
    if (ctx.user.role === 'student') {
      const s = ctx.room.students.get(ctx.user.email);
      if (s) s.chats++;
    }
    io.to(ctx.room.code).emit('chat', { name: ctx.user.name, role: ctx.user.role, text, time: Date.now() });
  });

  socket.on('raise-hand', (up) => {
    if (!ctx || ctx.room.ended || ctx.user.role !== 'student') return;
    const s = ctx.room.students.get(ctx.user.email);
    if (!s) return;
    up = !!up;
    if (up && !s.hand) {
      s.handRaises++;
      if (ctx.room.teacherSocket) io.to(ctx.room.teacherSocket).emit('hand-raised', { id: socket.id, name: s.name });
    }
    s.hand = up;
    pushAll(ctx.room);
  });

  socket.on('teacher-hand', (up) => {
    if (!ctx || ctx.room.ended || ctx.user.role !== 'teacher' || ctx.room.teacherSocket !== socket.id) return;
    io.to(ctx.room.code).emit('teacher-hand', { up: !!up });
  });

  socket.on('media-state', (st) => {
    if (!ctx || ctx.room.ended || ctx.user.role !== 'student') return;
    const s = ctx.room.students.get(ctx.user.email);
    if (!s) return;
    let mic = !!(st && st.mic);
    if (ctx.room.muteLock || s.locked) mic = false;
    s.mic = mic; s.cam = !!(st && st.cam);
    pushAll(ctx.room);
  });

  /* ----- teacher-only controls ----- */
  const isTeacher = () =>
    ctx && ctx.user.role === 'teacher' && !ctx.room.ended &&
    ctx.room.teacherSocket === socket.id && rooms.get(ctx.room.code) === ctx.room;

  const studentBySocket = (id) => [...ctx.room.students.values()].find((s) => s.socketId === id);

  socket.on('share-resource', (payload) => {
    if (!isTeacher() || !payload || typeof payload.url !== 'string' || payload.url.length > 2048) return;
    let url;
    try { url = new URL(payload.url); } catch (e) { return; }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return;
    socket.to(ctx.room.code).emit('shared-resource', { url: url.href });
  });

  socket.on('annotation', (segment) => {
    if (!isTeacher() || !segment || typeof segment !== 'object') return;
    const now = Date.now();
    if (now - lastAnnotationAt < 8) return;
    lastAnnotationAt = now;
    if (segment.type === 'clear') {
      socket.to(ctx.room.code).emit('annotation', { type: 'clear' });
      return;
    }
    if (segment.type !== 'stroke') return;
    const values = [segment.x1, segment.y1, segment.x2, segment.y2, segment.width];
    if (!values.every((v) => typeof v === 'number' && Number.isFinite(v)) ||
        values.slice(0, 4).some((v) => v < 0 || v > 1)) return;
    const color = typeof segment.color === 'string' && /^#[0-9a-f]{6}$/i.test(segment.color)
      ? segment.color : '#ff2d55';
    socket.to(ctx.room.code).emit('annotation', {
      type: 'stroke',
      x1: segment.x1, y1: segment.y1, x2: segment.x2, y2: segment.y2,
      color, width: Math.min(0.02, Math.max(0.001, segment.width)),
    });
  });

  socket.on('mute-all', () => {
    if (!isTeacher()) return;
    ctx.room.muteLock = true;
    ctx.room.students.forEach((s) => {
      s.mic = false;
      if (s.socketId) io.to(s.socketId).emit('lock-state', { locked: true, forceOff: true });
    });
    pushAll(ctx.room);
  });

  socket.on('unmute-all', () => {
    if (!isTeacher()) return;
    ctx.room.muteLock = false;
    ctx.room.students.forEach((s) => {
      s.locked = false;
      if (s.socketId) io.to(s.socketId).emit('lock-state', { locked: false });
    });
    pushAll(ctx.room);
  });

  socket.on('mute-student', (msg) => {
    if (!isTeacher() || !msg) return;
    const s = studentBySocket(msg.id);
    if (!s) return;
    s.locked = !!msg.mute;
    if (s.locked) s.mic = false;
    io.to(s.socketId).emit('lock-state', { locked: ctx.room.muteLock || s.locked, forceOff: s.locked });
    pushAll(ctx.room);
  });

  socket.on('lower-hand', (id) => {
    if (!isTeacher()) return;
    const s = studentBySocket(id);
    if (!s) return;
    s.hand = false;
    io.to(id).emit('hand-lowered');
    pushAll(ctx.room);
  });

  socket.on('kick', (id) => {
    if (!isTeacher()) return;
    const s = studentBySocket(id);
    if (!s) return;
    ctx.room.banned.add(s.email);
    const sock = io.sockets.sockets.get(id);
    closeSeg(s);
    s.hand = false; s.mic = false; s.cam = false;
    if (sock) { sock.emit('kicked'); sock.disconnect(true); }
    io.to(ctx.room.code).emit('system-msg', { key: 'kicked', name: s.name });
    pushAll(ctx.room);
  });

  socket.on('end-lecture', () => {
    if (!isTeacher()) return;
    endSession(ctx.room, 'teacher');
  });

  socket.on('disconnect', () => {
    if (!ctx) return;
    const { room, user } = ctx;
    if (room.ended) return;
    if (user.role === 'teacher') {
      if (room.teacherSocket === socket.id) {
        room.teacherSocket = null;
        io.to(room.code).emit('teacher-left');
        clearTimeout(room.autoEndTimer);
        room.autoEndTimer = setTimeout(() => endSession(room, 'teacher-timeout'), TEACHER_GRACE_MS);
        pushAll(room);
      }
    } else {
      const s = room.students.get(user.email);
      if (s && s.socketId === socket.id) {
        closeSeg(s);
        s.hand = false; s.mic = false; s.cam = false;
        if (room.teacherSocket) io.to(room.teacherSocket).emit('student-left', { id: socket.id });
        io.to(room.code).emit('system-msg', { key: 'left', name: s.name });
        pushAll(room);
        // a waiting room nobody is in can be dropped
        if (!room.startedAt && ![...room.students.values()].some((x) => x.socketId)) rooms.delete(room.code);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => console.log('ZUJ Zoom running on http://localhost:' + PORT));
