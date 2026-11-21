const test = require('node:test');
const assert = require('node:assert/strict');
const {
  canAccessCourseFile,
  canReadArchive,
  validateChapters,
  validateCourseFileMetadata,
  validateRecordingMetadata,
} = require('../archive-policy.cjs');

const history = {
  id: 'history-1',
  code: 'cs101',
  teacherEmail: 'teacher@zuj.edu.jo',
  students: [{ email: 'student@std-zuj.edu.jo' }],
};
const archive = {
  historyId: history.id,
  code: history.code,
  teacherEmail: history.teacherEmail,
};

test('archive access is limited to the teacher and students in matching lecture history', () => {
  assert.equal(canReadArchive('TEACHER@zuj.edu.jo', archive, [history]), true);
  assert.equal(canReadArchive('student@std-zuj.edu.jo', archive, [history]), true);
  assert.equal(canReadArchive('other@std-zuj.edu.jo', archive, [history]), false);
  assert.equal(canReadArchive('student@std-zuj.edu.jo', { ...archive, code: 'other' }, [history]), false);
});

test('chapters are sorted and bounded by the recording duration', () => {
  assert.deepEqual(
    validateChapters([{ title: 'Later', atMs: 2000 }, { title: 'Start', atMs: 0 }], 3000),
    [{ title: 'Start', atMs: 0 }, { title: 'Later', atMs: 2000 }],
  );
  assert.throws(() => validateChapters([{ title: 'Outside', atMs: 3001 }], 3000), /chapters_invalid/);
});

test('recording metadata accepts bounded WebM and rejects invalid size or type', () => {
  const metadata = validateRecordingMetadata({
    durationMs: 2000,
    fileSizeBytes: 1000,
    startedAt: 10000,
    endedAt: 12000,
    contentType: 'video/webm',
    chapters: [{ title: 'Start', atMs: 0 }],
  }, 5000);
  assert.equal(metadata.contentType, 'video/webm');
  assert.equal(metadata.durationMs, 2000);
  assert.throws(() => validateRecordingMetadata({
    durationMs: 2000,
    fileSizeBytes: 6000,
    startedAt: 10000,
    endedAt: 12000,
    contentType: 'video/webm',
    chapters: [],
  }, 5000), /recording_metadata_invalid/);
  assert.throws(() => validateRecordingMetadata({
    durationMs: 2000,
    fileSizeBytes: 1000,
    startedAt: 10000,
    endedAt: 12000,
    contentType: 'text/html',
    chapters: [],
  }, 5000), /recording_metadata_invalid/);
});

test('course file access is limited to its teacher and attending or currently connected students', () => {
  const file = {
    code: 'cs101',
    teacher_email: 'teacher@zuj.edu.jo',
    status: 'ready',
  };
  assert.equal(canAccessCourseFile('teacher@zuj.edu.jo', 'teacher', file, [], []), true);
  assert.equal(canAccessCourseFile('other@zuj.edu.jo', 'teacher', file, [], []), false);
  assert.equal(canAccessCourseFile('student@std-zuj.edu.jo', 'student', file, [history], []), true);
  assert.equal(canAccessCourseFile('live@std-zuj.edu.jo', 'student', file, [], ['live@std-zuj.edu.jo']), true);
  assert.equal(canAccessCourseFile('other@std-zuj.edu.jo', 'student', file, [], []), false);
  assert.equal(canAccessCourseFile('student@std-zuj.edu.jo', 'student', { ...file, status: 'uploading' }, [history], []), false);
});

test('course file metadata permits supported references and rejects type, code, and size violations', () => {
  assert.deepEqual(validateCourseFileMetadata({
    code: ' CS101 ',
    fileName: 'slides.pptx',
    contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    fileSizeBytes: 1024,
  }, 2048), {
    code: 'cs101',
    fileName: 'slides.pptx',
    contentType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    fileSizeBytes: 1024,
  });
  assert.throws(() => validateCourseFileMetadata({
    code: 'cs101',
    fileName: 'notes.pdf',
    contentType: 'text/html',
    fileSizeBytes: 1024,
  }, 2048), /course_file_invalid/);
  assert.throws(() => validateCourseFileMetadata({
    code: 'invalid!',
    fileName: 'notes.pdf',
    contentType: 'application/pdf',
    fileSizeBytes: 1024,
  }, 2048), /course_file_invalid/);
  assert.throws(() => validateCourseFileMetadata({
    code: 'cs101',
    fileName: 'notes.pdf',
    contentType: 'application/pdf',
    fileSizeBytes: 2049,
  }, 2048), /course_file_invalid/);
});
