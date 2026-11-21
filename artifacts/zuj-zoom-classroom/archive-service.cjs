const crypto = require('crypto');
const { Pool } = require('pg');
const oidcPromise = import('openid-client');
const {
  canAccessCourseFile,
  canReadArchive,
  normalizeEmail,
  validateCourseFileMetadata,
  validateRecordingMetadata,
} = require('./archive-policy.cjs');
const {
  archiveObjectPath,
  courseFileObjectPath,
  getObjectFile,
  getPrivateDirectory,
  signObjectUrl,
} = require('./archive-storage.cjs');

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OIDC_TRANSACTION_TTL_MS = 10 * 60 * 1000;
const MAX_RECORDING_BYTES = 3 * 1024 * 1024 * 1024;
const MAX_COURSE_FILE_BYTES = 100 * 1024 * 1024;
const ARCHIVE_COOKIE = 'zuj_archive_sid';
const STATE_COOKIE = 'zuj_archive_state';

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 30000 })
  : null;
if (pool) pool.on('error', () => console.error('Archive database connection error.'));

let oidcConfigPromise;
async function getOidcConfig() {
  if (!process.env.REPL_ID) throw new Error('archive_identity_not_configured');
  if (!oidcConfigPromise) {
    oidcConfigPromise = oidcPromise.then((oidc) =>
      oidc.discovery(new URL('https://replit.com/oidc'), process.env.REPL_ID),
    );
  }
  return oidcConfigPromise;
}

function databaseReady(res) {
  if (pool) return true;
  res.status(503).json({ error: 'archive_database_unavailable' });
  return false;
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const item of raw.split(';')) {
    const pair = item.trim().split('=');
    if (pair.shift() === name) {
      try { return decodeURIComponent(pair.join('=')); } catch (e) { return null; }
    }
  }
  return null;
}

function appendCookie(res, name, value, maxAgeSec, cookiePath = '/classroom-api') {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${cookiePath}`,
    `Max-Age=${Math.max(0, Math.floor(maxAgeSec))}`,
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
  ];
  res.append('Set-Cookie', parts.join('; '));
}

function clearCookie(res, name, cookiePath) {
  appendCookie(res, name, '', 0, cookiePath);
}

function getSafeOrigin(req) {
  const rawHost = String(req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const allowedHosts = [
    ...(process.env.REPLIT_DOMAINS || '').split(','),
    process.env.REPLIT_DEV_DOMAIN || '',
  ]
    .map((value) => value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
    .filter(Boolean);
  if (!allowedHosts.includes(rawHost)) {
    const localHost = rawHost === 'localhost' || rawHost.startsWith('localhost:') ||
      rawHost === '127.0.0.1' || rawHost.startsWith('127.0.0.1:');
    if (!localHost || process.env.NODE_ENV === 'production') throw new Error('archive_origin_invalid');
  }
  const localHost = rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1');
  const forwardedProto = String(req.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  return `${localHost && forwardedProto !== 'https' ? 'http' : 'https'}://${rawHost}`;
}

function safeReturnTo(value) {
  return value === '/archive-auth-complete.html' ? value : '/archive-auth-complete.html';
}

function archiveSessionFromRequest(req) {
  const sid = readCookie(req, ARCHIVE_COOKIE);
  if (!sid || !pool) return Promise.resolve(null);
  return pool.query(
    `SELECT sid, subject, email, display_name, expires_at
       FROM zuj_archive_auth_sessions
      WHERE sid = $1 AND expires_at > NOW()
      LIMIT 1`,
    [sid],
  ).then((result) => result.rows[0] || null);
}

function requireArchiveIdentity(req, res, next) {
  if (!databaseReady(res)) return;
  archiveSessionFromRequest(req)
    .then((identity) => {
      if (!identity) {
        clearCookie(res, ARCHIVE_COOKIE, '/classroom-api');
        res.status(401).json({ error: 'archive_auth_required' });
        return;
      }
      req.archiveIdentity = identity;
      next();
    })
    .catch(() => res.status(503).json({ error: 'archive_database_unavailable' }));
}

function requireMatchingIdentity(req, res, next) {
  if (normalizeEmail(req.user && req.user.email) !== normalizeEmail(req.archiveIdentity && req.archiveIdentity.email)) {
    res.status(403).json({ error: 'archive_identity_mismatch' });
    return;
  }
  next();
}

function normalizedRecording(row) {
  return {
    id: row.id,
    historyId: row.history_id,
    code: row.code,
    teacherEmail: row.teacher_email,
    title: row.title,
    fileName: row.file_name,
    contentType: row.content_type,
    fileSizeBytes: Number(row.file_size_bytes),
    durationMs: Number(row.duration_ms),
    startedAt: new Date(row.started_at).getTime(),
    endedAt: new Date(row.ended_at).getTime(),
    chapters: Array.isArray(row.chapters) ? row.chapters : [],
    status: row.status,
    failureReason: row.failure_reason || null,
    createdAt: new Date(row.created_at).getTime(),
  };
}

function normalizedCourseFile(row) {
  return {
    id: row.id,
    code: row.code,
    fileName: row.file_name,
    contentType: row.content_type,
    fileSizeBytes: Number(row.file_size_bytes),
    status: row.status,
    failureReason: row.failure_reason || null,
    createdAt: new Date(row.created_at).getTime(),
  };
}

function recordingAccess(email, row, histories) {
  return canReadArchive(email, {
    historyId: row.history_id,
    code: row.code,
    teacherEmail: row.teacher_email,
  }, histories);
}

function createUploadUrlFor(row) {
  return signObjectUrl(row.object_path, 'PUT', 15 * 60);
}

function setArchiveSessionCookie(res, sid) {
  appendCookie(res, ARCHIVE_COOKIE, sid, SESSION_TTL_MS / 1000);
}

function setStateCookie(res, state) {
  appendCookie(res, STATE_COOKIE, state, OIDC_TRANSACTION_TTL_MS / 1000, '/classroom-api/archive-auth');
}

function validateLectureWindow(metadata, history) {
  const allowedSkewMs = 60 * 1000;
  const lectureStartedAt = Number(history.startedAt);
  const lectureEndedAt = Number(history.endedAt);
  const lectureDurationMs = Number(history.durationSec) * 1000;
  return Number.isFinite(lectureStartedAt) &&
    Number.isFinite(lectureEndedAt) &&
    metadata.startedAt.getTime() >= lectureStartedAt - allowedSkewMs &&
    metadata.endedAt.getTime() <= lectureEndedAt + allowedSkewMs &&
    metadata.durationMs <= lectureDurationMs + allowedSkewMs;
}

function mountArchiveRoutes(app, { auth, userFromToken, getHistory, getCourse, getActiveStudents }) {
  app.get('/classroom-api/archive-auth/login', async (req, res) => {
    if (!databaseReady(res)) return;
    try {
      const oidc = await oidcPromise;
      const config = await getOidcConfig();
      const state = oidc.randomState();
      const nonce = oidc.randomNonce();
      const codeVerifier = oidc.randomPKCECodeVerifier();
      const codeChallenge = await oidc.calculatePKCECodeChallenge(codeVerifier);
      const returnTo = safeReturnTo(req.query.returnTo);
      const origin = getSafeOrigin(req);
      const callbackUrl = `${origin}/classroom-api/archive-auth/callback`;
      const authorizationUrl = oidc.buildAuthorizationUrl(config, {
        redirect_uri: callbackUrl,
        scope: 'openid email profile',
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
        prompt: 'login consent',
        state,
        nonce,
      });
      await pool.query('DELETE FROM zuj_archive_oidc_transactions WHERE expires_at < NOW()');
      await pool.query(
        `INSERT INTO zuj_archive_oidc_transactions
          (state, nonce, code_verifier, return_to, expires_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [state, nonce, codeVerifier, returnTo, new Date(Date.now() + OIDC_TRANSACTION_TTL_MS)],
      );
      setStateCookie(res, state);
      res.redirect(authorizationUrl.href);
    } catch (error) {
      console.error('Could not start archive identity verification:', error && error.code ? error.code : 'oidc_error');
      res.status(503).type('text/plain').send('Archive identity verification is temporarily unavailable.');
    }
  });

  app.get('/classroom-api/archive-auth/callback', async (req, res) => {
    if (!databaseReady(res)) return;
    let returnTo = '/archive-auth-complete.html';
    try {
      const state = typeof req.query.state === 'string' ? req.query.state : '';
      const cookieState = readCookie(req, STATE_COOKIE);
      if (!state || !cookieState || state !== cookieState) throw new Error('archive_state_invalid');
      const transactionResult = await pool.query(
        `DELETE FROM zuj_archive_oidc_transactions
          WHERE state = $1 AND expires_at > NOW()
          RETURNING nonce, code_verifier, return_to`,
        [state],
      );
      const transaction = transactionResult.rows[0];
      if (!transaction) throw new Error('archive_transaction_expired');
      returnTo = safeReturnTo(transaction.return_to);
      const oidc = await oidcPromise;
      const config = await getOidcConfig();
      const origin = getSafeOrigin(req);
      const callbackUrl = `${origin}/classroom-api/archive-auth/callback`;
      const currentUrl = new URL(req.originalUrl, origin);
      const tokens = await oidc.authorizationCodeGrant(config, currentUrl, {
        pkceCodeVerifier: transaction.code_verifier,
        expectedNonce: transaction.nonce,
        expectedState: state,
        idTokenExpected: true,
      });
      const claims = tokens.claims();
      const email = normalizeEmail(claims && claims.email);
      if (!claims || typeof claims.sub !== 'string' || !email || claims.email_verified !== true) {
        throw new Error('archive_identity_unverified');
      }
      const sid = crypto.randomBytes(32).toString('hex');
      const displayName = typeof claims.name === 'string'
        ? claims.name.slice(0, 160)
        : [claims.given_name, claims.family_name].filter((part) => typeof part === 'string').join(' ').slice(0, 160);
      await pool.query(
        `INSERT INTO zuj_archive_auth_sessions
          (sid, subject, email, display_name, expires_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [sid, claims.sub, email, displayName || null, new Date(Date.now() + SESSION_TTL_MS)],
      );
      setArchiveSessionCookie(res, sid);
      clearCookie(res, STATE_COOKIE, '/classroom-api/archive-auth');
      res.redirect(returnTo);
    } catch (error) {
      clearCookie(res, STATE_COOKIE, '/classroom-api/archive-auth');
      console.error('Archive identity verification failed:', error && error.message === 'archive_identity_unverified' ? 'email_unverified' : 'oidc_callback_error');
      res.redirect(`${returnTo}?archiveAuthError=1`);
    }
  });

  app.get('/classroom-api/archive-auth/me', async (req, res) => {
    if (!databaseReady(res)) return;
    try {
      const identity = await archiveSessionFromRequest(req);
      const bearer = req.get('Authorization') || '';
      const classroomUser = bearer.startsWith('Bearer ') ? userFromToken(bearer.slice(7)) : null;
      res.json({
        authenticated: !!identity,
        emailMatches: !!identity && !!classroomUser &&
          normalizeEmail(identity.email) === normalizeEmail(classroomUser.email),
        email: identity ? identity.email : null,
        expiresAt: identity ? new Date(identity.expires_at).getTime() : null,
      });
    } catch (error) {
      res.status(503).json({ error: 'archive_database_unavailable' });
    }
  });

  app.post('/classroom-api/archive-auth/logout', async (req, res) => {
    if (!databaseReady(res)) return;
    const sid = readCookie(req, ARCHIVE_COOKIE);
    try {
      if (sid) await pool.query('DELETE FROM zuj_archive_auth_sessions WHERE sid = $1', [sid]);
      clearCookie(res, ARCHIVE_COOKIE, '/classroom-api');
      res.json({ ok: true });
    } catch (error) {
      res.status(503).json({ error: 'archive_database_unavailable' });
    }
  });

  app.get(
    '/classroom-api/archives',
    auth(),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      try {
        const result = await pool.query(
          `SELECT id, history_id, code, teacher_email, title, file_name, content_type,
                  file_size_bytes, duration_ms, started_at, ended_at, chapters, status,
                  failure_reason, created_at
             FROM zuj_course_recordings
            WHERE teacher_email = $1 OR status = 'ready'
            ORDER BY started_at DESC
            LIMIT 500`,
          [normalizeEmail(req.archiveIdentity.email)],
        );
        const histories = getHistory();
        const recordings = result.rows
          .filter((row) =>
            row.teacher_email === normalizeEmail(req.archiveIdentity.email)
              ? req.user.role === 'teacher'
              : row.status === 'ready' && req.user.role === 'student' &&
                recordingAccess(req.archiveIdentity.email, row, histories),
          )
          .map(normalizedRecording);
        res.json({ recordings });
      } catch (error) {
        res.status(503).json({ error: 'archive_database_unavailable' });
      }
    },
  );

  app.post(
    '/classroom-api/archives',
    auth('teacher'),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      if (!databaseReady(res)) return;
      let metadata;
      try {
        metadata = validateRecordingMetadata(req.body, MAX_RECORDING_BYTES);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }
      const historyId = typeof req.body.historyId === 'string' ? req.body.historyId.slice(0, 32) : '';
      const history = getHistory().find((entry) => entry.id === historyId);
      if (!history || normalizeEmail(history.teacherEmail) !== normalizeEmail(req.archiveIdentity.email)) {
        return res.status(404).json({ error: 'lecture_not_found' });
      }
      if (!validateLectureWindow(metadata, history)) {
        return res.status(400).json({ error: 'recording_time_invalid' });
      }
      try {
        getPrivateDirectory();
        const existingResult = await pool.query(
          `SELECT id, object_path, status, teacher_email
             FROM zuj_course_recordings WHERE history_id = $1 LIMIT 1`,
          [historyId],
        );
        const existing = existingResult.rows[0];
        if (existing && (existing.status === 'ready' ||
            normalizeEmail(existing.teacher_email) !== normalizeEmail(req.archiveIdentity.email))) {
          return res.status(409).json({ error: 'recording_already_published' });
        }
        const id = existing ? existing.id : crypto.randomBytes(16).toString('hex');
        const objectPath = existing
          ? existing.object_path
          : archiveObjectPath(id, metadata.contentType);
        const subject = String(history.subject || 'Lecture').trim().slice(0, 120) || 'Lecture';
        const title = `${subject} · ${new Date(history.startedAt).toISOString().slice(0, 10)}`.slice(0, 160);
        const fileName = `zuj-lecture-${id}.${metadata.contentType === 'video/mp4' ? 'mp4' : 'webm'}`;
        await pool.query(
          `INSERT INTO zuj_course_recordings
            (id, history_id, code, teacher_email, title, object_path, file_name,
             content_type, file_size_bytes, duration_ms, started_at, ended_at, chapters,
             status, failure_reason, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'uploading',NULL,NOW())
           ON CONFLICT (history_id) DO UPDATE SET
             title = EXCLUDED.title, file_name = EXCLUDED.file_name,
             content_type = EXCLUDED.content_type, file_size_bytes = EXCLUDED.file_size_bytes,
             duration_ms = EXCLUDED.duration_ms, started_at = EXCLUDED.started_at,
             ended_at = EXCLUDED.ended_at, chapters = EXCLUDED.chapters,
             status = 'uploading', failure_reason = NULL, updated_at = NOW()
           WHERE zuj_course_recordings.status <> 'ready'
             AND zuj_course_recordings.teacher_email = EXCLUDED.teacher_email`,
          [
            id, historyId, history.code, normalizeEmail(req.archiveIdentity.email), title,
            objectPath, fileName, metadata.contentType, metadata.fileSizeBytes,
            metadata.durationMs, metadata.startedAt, metadata.endedAt,
            JSON.stringify(metadata.chapters),
          ],
        );
        const stored = await pool.query(
          `SELECT id, object_path, status FROM zuj_course_recordings WHERE history_id = $1 LIMIT 1`,
          [historyId],
        );
        const row = stored.rows[0];
        if (!row || row.status !== 'uploading') return res.status(409).json({ error: 'recording_already_published' });
        const uploadURL = await createUploadUrlFor(row);
        res.json({ recordingId: row.id, uploadURL, contentType: metadata.contentType });
      } catch (error) {
        const status = error && error.code === 'storage_not_configured' ? 503 : 500;
        res.status(status).json({
          error: status === 503 ? 'archive_storage_unavailable' : 'archive_upload_setup_failed',
        });
      }
    },
  );

  app.post(
    '/classroom-api/archives/:id/retry-upload',
    auth('teacher'),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      try {
        const result = await pool.query(
          `SELECT id, object_path, status FROM zuj_course_recordings
            WHERE id = $1 AND teacher_email = $2 LIMIT 1`,
          [req.params.id, normalizeEmail(req.archiveIdentity.email)],
        );
        const row = result.rows[0];
        if (!row) return res.status(404).json({ error: 'not_found' });
        if (row.status === 'ready') return res.status(409).json({ error: 'recording_already_published' });
        const uploadURL = await createUploadUrlFor(row);
        await pool.query(
          `UPDATE zuj_course_recordings SET status = 'uploading', failure_reason = NULL, updated_at = NOW()
            WHERE id = $1`,
          [row.id],
        );
        res.json({ recordingId: row.id, uploadURL });
      } catch (error) {
        const status = error && error.code === 'storage_not_configured' ? 503 : 500;
        res.status(status).json({
          error: status === 503 ? 'archive_storage_unavailable' : 'archive_upload_setup_failed',
        });
      }
    },
  );

  app.post(
    '/classroom-api/archives/:id/complete',
    auth('teacher'),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      try {
        const result = await pool.query(
          `SELECT id, object_path, file_size_bytes, content_type, status
             FROM zuj_course_recordings
            WHERE id = $1 AND teacher_email = $2 LIMIT 1`,
          [req.params.id, normalizeEmail(req.archiveIdentity.email)],
        );
        const row = result.rows[0];
        if (!row) return res.status(404).json({ error: 'not_found' });
        if (row.status === 'ready') return res.json({ ok: true });
        const file = getObjectFile(row.object_path);
        const [exists] = await file.exists();
        if (!exists) return res.status(409).json({ error: 'upload_incomplete' });
        const [objectMetadata] = await file.getMetadata();
        const actualSize = Number(objectMetadata.size);
        if (!Number.isSafeInteger(actualSize) || actualSize !== Number(row.file_size_bytes)) {
          await pool.query(
            `UPDATE zuj_course_recordings SET status = 'failed', failure_reason = 'upload_incomplete', updated_at = NOW()
              WHERE id = $1`,
            [row.id],
          );
          return res.status(409).json({ error: 'upload_incomplete' });
        }
        await pool.query(
          `UPDATE zuj_course_recordings
              SET status = 'ready', failure_reason = NULL, updated_at = NOW()
            WHERE id = $1`,
          [row.id],
        );
        res.json({ ok: true });
      } catch (error) {
        res.status(503).json({ error: 'archive_publish_failed' });
      }
    },
  );

  app.get('/classroom-api/archives/:id/stream', requireArchiveIdentity, async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT id, history_id, code, teacher_email, object_path, file_name, content_type, status
           FROM zuj_course_recordings WHERE id = $1 LIMIT 1`,
        [req.params.id],
      );
      const row = result.rows[0];
      if (!row || row.status !== 'ready' || !recordingAccess(req.archiveIdentity.email, row, getHistory())) {
        return res.status(404).json({ error: 'not_found' });
      }
      const file = getObjectFile(row.object_path);
      const [metadata] = await file.getMetadata();
      const size = Number(metadata.size);
      if (!Number.isSafeInteger(size) || size < 1) return res.status(404).json({ error: 'not_found' });

      let start = 0, end = size - 1, status = 200;
      const range = req.get('Range');
      if (range) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);
        if (!match || (!match[1] && !match[2])) {
          res.set('Content-Range', `bytes */${size}`).status(416).end();
          return;
        }
        if (!match[1]) {
          const suffixLength = Number(match[2]);
          start = Math.max(0, size - suffixLength);
        } else {
          start = Number(match[1]);
          if (match[2]) end = Math.min(size - 1, Number(match[2]));
        }
        if (start >= size || end < start) {
          res.set('Content-Range', `bytes */${size}`).status(416).end();
          return;
        }
        status = 206;
      }
      res.status(status);
      const disposition = req.query.download === '1' ? 'attachment' : 'inline';
      res.set({
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, no-store',
        'Content-Length': String(end - start + 1),
        'Content-Type': row.content_type,
        'Content-Disposition': `${disposition}; filename="${row.file_name}"`,
        'X-Content-Type-Options': 'nosniff',
      });
      if (status === 206) res.set('Content-Range', `bytes ${start}-${end}/${size}`);
      const stream = file.createReadStream({ start, end });
      stream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
        else res.destroy();
      });
      stream.pipe(res);
    } catch (error) {
      res.status(503).json({ error: 'archive_stream_unavailable' });
    }
  });

  function courseSpaceAccess(user, code, course) {
    if (!user || !course) return false;
    if (user.role === 'teacher') {
      return normalizeEmail(user.email) === normalizeEmail(course.teacherEmail);
    }
    if (user.role !== 'student') return false;
    const email = normalizeEmail(user.email);
    const active = getActiveStudents ? getActiveStudents(code) : [];
    if (active.some((value) => normalizeEmail(value) === email)) return true;
    return getHistory().some((history) =>
      history &&
      history.code === code &&
      normalizeEmail(history.teacherEmail) === normalizeEmail(course.teacherEmail) &&
      Array.isArray(history.students) &&
      history.students.some((student) => normalizeEmail(student && student.email) === email),
    );
  }

  function courseFileAccess(user, row) {
    const course = getCourse && getCourse(row.code);
    if (!course || normalizeEmail(course.teacherEmail) !== normalizeEmail(row.teacher_email)) return false;
    const active = getActiveStudents ? getActiveStudents(row.code) : [];
    return canAccessCourseFile(user.email, user.role, row, getHistory(), active);
  }

  app.get(
    '/classroom-api/course-files',
    auth(),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      if (!databaseReady(res)) return;
      const code = String(req.query.code || '').trim().toLowerCase();
      if (!/^[a-z0-9_-]{3,20}$/.test(code)) return res.status(400).json({ error: 'course_code_invalid' });
      const course = getCourse && getCourse(code);
      if (!course) return res.status(404).json({ error: 'course_not_found' });
      if (!courseSpaceAccess(req.user, code, course)) return res.status(403).json({ error: 'course_access_denied' });
      try {
        const result = await pool.query(
          `SELECT id, code, teacher_email, file_name, content_type, file_size_bytes,
                  status, failure_reason, created_at
             FROM zuj_course_files
            WHERE code = $1 AND teacher_email = $2
            ORDER BY created_at DESC
            LIMIT 100`,
          [code, normalizeEmail(course.teacherEmail)],
        );
        const files = result.rows
          .filter((row) => req.user.role === 'teacher' || row.status === 'ready')
          .map(normalizedCourseFile);
        res.json({ files });
      } catch (error) {
        res.status(503).json({ error: 'course_files_unavailable' });
      }
    },
  );

  app.post(
    '/classroom-api/course-files',
    auth('teacher'),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      if (!databaseReady(res)) return;
      let metadata;
      try {
        metadata = validateCourseFileMetadata(req.body, MAX_COURSE_FILE_BYTES);
      } catch (error) {
        return res.status(400).json({ error: error.message });
      }
      const course = getCourse && getCourse(metadata.code);
      if (!course || normalizeEmail(course.teacherEmail) !== normalizeEmail(req.user.email)) {
        return res.status(403).json({ error: 'course_access_denied' });
      }
      try {
        getPrivateDirectory();
        const id = crypto.randomBytes(16).toString('hex');
        const objectPath = courseFileObjectPath(id);
        await pool.query(
          `INSERT INTO zuj_course_files
            (id, code, teacher_email, file_name, content_type, file_size_bytes,
             object_path, status, failure_reason, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,'uploading',NULL,NOW())`,
          [
            id,
            metadata.code,
            normalizeEmail(req.user.email),
            metadata.fileName,
            metadata.contentType,
            metadata.fileSizeBytes,
            objectPath,
          ],
        );
        const uploadURL = await signObjectUrl(objectPath, 'PUT', 15 * 60);
        res.json({ fileId: id, uploadURL, contentType: metadata.contentType });
      } catch (error) {
        res.status(error && error.code === 'storage_not_configured' ? 503 : 500)
          .json({ error: error && error.code === 'storage_not_configured' ? 'archive_storage_unavailable' : 'course_file_upload_setup_failed' });
      }
    },
  );

  app.post(
    '/classroom-api/course-files/:id/retry-upload',
    auth('teacher'),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      if (!databaseReady(res)) return;
      try {
        const result = await pool.query(
          `SELECT id, code, teacher_email, object_path, status
             FROM zuj_course_files WHERE id = $1 LIMIT 1`,
          [req.params.id],
        );
        const row = result.rows[0];
        if (!row || normalizeEmail(row.teacher_email) !== normalizeEmail(req.user.email)) {
          return res.status(404).json({ error: 'not_found' });
        }
        if (row.status === 'ready') return res.status(409).json({ error: 'file_already_published' });
        const course = getCourse && getCourse(row.code);
        if (!course || normalizeEmail(course.teacherEmail) !== normalizeEmail(req.user.email)) {
          return res.status(403).json({ error: 'course_access_denied' });
        }
        const uploadURL = await signObjectUrl(row.object_path, 'PUT', 15 * 60);
        await pool.query(
          `UPDATE zuj_course_files
              SET status = 'uploading', failure_reason = NULL, updated_at = NOW()
            WHERE id = $1`,
          [row.id],
        );
        res.json({ fileId: row.id, uploadURL });
      } catch (error) {
        res.status(error && error.code === 'storage_not_configured' ? 503 : 500)
          .json({ error: error && error.code === 'storage_not_configured' ? 'archive_storage_unavailable' : 'course_file_upload_setup_failed' });
      }
    },
  );

  app.post(
    '/classroom-api/course-files/:id/complete',
    auth('teacher'),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      if (!databaseReady(res)) return;
      try {
        const result = await pool.query(
          `SELECT id, code, teacher_email, file_name, content_type, file_size_bytes, object_path, status
             FROM zuj_course_files WHERE id = $1 LIMIT 1`,
          [req.params.id],
        );
        const row = result.rows[0];
        if (!row || normalizeEmail(row.teacher_email) !== normalizeEmail(req.user.email)) {
          return res.status(404).json({ error: 'not_found' });
        }
        if (row.status === 'ready') return res.json({ ok: true });
        const course = getCourse && getCourse(row.code);
        if (!course || normalizeEmail(course.teacherEmail) !== normalizeEmail(req.user.email)) {
          return res.status(403).json({ error: 'course_access_denied' });
        }
        const file = getObjectFile(row.object_path);
        const [exists] = await file.exists();
        if (!exists) return res.status(409).json({ error: 'upload_incomplete' });
        const [objectMetadata] = await file.getMetadata();
        if (
          Number(objectMetadata.size) !== Number(row.file_size_bytes) ||
          (objectMetadata.contentType && objectMetadata.contentType !== row.content_type)
        ) {
          await pool.query(
            `UPDATE zuj_course_files
                SET status = 'failed', failure_reason = 'upload_mismatch', updated_at = NOW()
              WHERE id = $1`,
            [row.id],
          );
          return res.status(409).json({ error: 'upload_mismatch' });
        }
        await pool.query(
          `UPDATE zuj_course_files SET status = 'ready', failure_reason = NULL, updated_at = NOW()
            WHERE id = $1`,
          [row.id],
        );
        res.json({ ok: true });
      } catch (error) {
        res.status(503).json({ error: 'course_files_unavailable' });
      }
    },
  );

  app.get(
    '/classroom-api/course-files/:id/download',
    auth(),
    requireArchiveIdentity,
    requireMatchingIdentity,
    async (req, res) => {
      if (!databaseReady(res)) return;
      try {
        const result = await pool.query(
          `SELECT id, code, teacher_email, file_name, content_type, file_size_bytes, object_path, status
             FROM zuj_course_files WHERE id = $1 LIMIT 1`,
          [req.params.id],
        );
        const row = result.rows[0];
        if (!row || !courseFileAccess(req.user, row)) return res.status(404).json({ error: 'not_found' });
        const file = getObjectFile(row.object_path);
        const [exists] = await file.exists();
        if (!exists) return res.status(404).json({ error: 'not_found' });
        res.attachment(row.file_name);
        res.set({
          'Cache-Control': 'private, no-store',
          'Content-Type': row.content_type,
          'X-Content-Type-Options': 'nosniff',
        });
        const stream = file.createReadStream();
        stream.on('error', () => {
          if (!res.headersSent) res.status(502).end();
          else res.destroy();
        });
        stream.pipe(res);
      } catch (error) {
        res.status(503).json({ error: 'course_files_unavailable' });
      }
    },
  );
}

module.exports = { mountArchiveRoutes };
