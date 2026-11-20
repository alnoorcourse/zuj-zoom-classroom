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

module.exports = { canReadArchive, normalizeEmail, validateChapters, validateRecordingMetadata };
