function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function canReadArchive(email, archive, histories) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !archive) return false;
  if (normalizeEmail(archive.teacherEmail) === normalizedEmail) return true;

  const history = (Array.isArray(histories) ? histories : []).find(
    (entry) => entry && entry.id === archive.historyId && entry.code === archive.code,
  );
  return !!(
    history &&
    Array.isArray(history.students) &&
    history.students.some((student) => normalizeEmail(student && student.email) === normalizedEmail)
  );
}

function validateChapters(value, durationMs) {
  if (!Array.isArray(value) || value.length > 200) {
    throw new Error('chapters_invalid');
  }
  const chapters = value.map((chapter) => {
    if (
      !chapter ||
      typeof chapter.title !== 'string' ||
      !Number.isFinite(chapter.atMs) ||
      chapter.atMs < 0 ||
      chapter.atMs > durationMs
    ) {
      throw new Error('chapters_invalid');
    }
    const title = chapter.title.trim().slice(0, 120);
    if (!title) throw new Error('chapters_invalid');
    return { title, atMs: Math.round(chapter.atMs) };
  });
  chapters.sort((a, b) => a.atMs - b.atMs);
  return chapters;
}

function validateRecordingMetadata(body, maxBytes) {
  const durationMs = Number(body && body.durationMs);
  const fileSizeBytes = Number(body && body.fileSizeBytes);
  const startedAt = Number(body && body.startedAt);
  const endedAt = Number(body && body.endedAt);
  const contentType = body && body.contentType;
  if (
    !Number.isSafeInteger(durationMs) ||
    durationMs < 1000 ||
    !Number.isSafeInteger(fileSizeBytes) ||
    fileSizeBytes < 1 ||
    fileSizeBytes > maxBytes ||
    !Number.isFinite(startedAt) ||
    !Number.isFinite(endedAt) ||
    endedAt <= startedAt ||
    !['video/webm', 'video/mp4'].includes(contentType)
  ) {
    throw new Error('recording_metadata_invalid');
  }
  return {
    durationMs,
    fileSizeBytes,
    startedAt: new Date(startedAt),
    endedAt: new Date(endedAt),
    contentType,
    chapters: validateChapters(body.chapters, durationMs),
  };
}

const COURSE_FILE_TYPES = {
  '.pdf': ['application/pdf'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.txt': ['text/plain'],
  '.rtf': ['application/rtf', 'text/rtf'],
  '.csv': ['text/csv'],
};

function validateCourseFileMetadata(body, maxBytes) {
  const code = String(body && body.code || '').trim().toLowerCase();
  const rawName = String(body && body.fileName || '').split(/[\\/]/).pop();
  const fileName = rawName
    .replace(/[\u0000-\u001f\u007f"<>|:*?]/g, '_')
    .trim()
    .slice(0, 180);
  const contentType = String(body && body.contentType || '').trim().toLowerCase().split(';')[0];
  const fileSizeBytes = Number(body && body.fileSizeBytes);
  const extension = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
  const supportedTypes = COURSE_FILE_TYPES[extension];
  if (
    !/^[a-z0-9_-]{3,20}$/.test(code) ||
    !fileName ||
    !supportedTypes ||
    !supportedTypes.includes(contentType) ||
    !Number.isSafeInteger(fileSizeBytes) ||
    fileSizeBytes < 1 ||
    fileSizeBytes > maxBytes
  ) {
    throw new Error('course_file_invalid');
  }
  return { code, fileName, contentType, fileSizeBytes };
}

function canAccessCourseFile(email, role, file, histories, activeStudentEmails = []) {
  const normalizedEmail = normalizeEmail(email);
  const teacherEmail = normalizeEmail(file && (file.teacherEmail || file.teacher_email));
  if (!normalizedEmail || !file || file.status !== 'ready') return false;
  if (role === 'teacher') return teacherEmail === normalizedEmail;
  if (role !== 'student') return false;
  if (activeStudentEmails.some((value) => normalizeEmail(value) === normalizedEmail)) return true;
  return (Array.isArray(histories) ? histories : []).some((history) =>
    history &&
    history.code === file.code &&
    normalizeEmail(history.teacherEmail) === teacherEmail &&
    Array.isArray(history.students) &&
    history.students.some((student) => normalizeEmail(student && student.email) === normalizedEmail),
  );
}

module.exports = {
  canAccessCourseFile,
  canReadArchive,
  normalizeEmail,
  validateChapters,
  validateCourseFileMetadata,
  validateRecordingMetadata,
};
