/* Private course file hub. Student notifications use polling, not new socket events. */
(function () {
  const MAX_BYTES = 100 * 1024 * 1024;
  const MIME_BY_EXTENSION = {
    pdf: 'application/pdf',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    rtf: 'application/rtf',
    csv: 'text/csv',
  };

  function node(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;
    return element;
  }

  function extension(name) {
    const match = /\.([^.]+)$/.exec(String(name || '').toLowerCase());
    return match ? match[1] : '';
  }

  function contentTypeFor(file) {
    return MIME_BY_EXTENSION[extension(file.name)] || '';
  }

  function fileError(error) {
    if (error && error.message === 'archive_storage_unavailable') return ZUJ.t('course_file_storage_missing');
    if (error && error.message === 'course_file_invalid') return ZUJ.t('course_file_rejected');
    if (error && ['course_access_denied', 'not_found', 'archive_auth_required', 'archive_identity_mismatch'].includes(error.message)) {
      return ZUJ.t('course_file_access_denied');
    }
    if (error && error.message === 'file_already_published') return ZUJ.t('course_file_already_ready');
    if (error && error.message === 'upload_mismatch') return ZUJ.t('course_file_upload_mismatch');
    return ZUJ.t('course_file_upload_failed');
  }

  function mount(container, role) {
    container.replaceChildren();
    container.className = 'hidden rounded-2xl border border-green-100 bg-white p-4';
    const header = node('div', 'flex flex-wrap items-start justify-between gap-3');
    const titleWrap = node('div');
    const title = node('h3', 'font-bold text-green-800', ZUJ.t('course_files_title'));
    const subtitle = node('p', 'mt-1 text-xs text-gray-500', ZUJ.t('course_files_hint'));
    titleWrap.append(title, subtitle);
    const course = node('span', 'rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-800');
    header.append(titleWrap, course);

    const status = node('p', 'mt-3 text-sm text-gray-500');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const list = node('div', 'mt-3 grid gap-2 sm:grid-cols-2');
    container.append(header, status, list);

    let courseCode = '';
    let courseSubject = '';
    let polling = null;
    let initialized = false;
    let knownIds = new Set();
    let busy = false;

    const uploadArea = role === 'teacher' ? node(
      'div',
      'mt-4 rounded-xl border-2 border-dashed border-green-200 bg-green-50/50 p-4 text-center',
    ) : null;
    let fileInput = null;
    if (uploadArea) {
      const prompt = node('p', 'font-semibold text-gray-700', ZUJ.t('course_file_drop'));
      const limits = node('p', 'mt-1 text-xs text-gray-500', ZUJ.t('course_file_limits'));
      fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.multiple = true;
      fileInput.accept = '.pdf,.ppt,.pptx,.doc,.docx,.txt,.rtf,.csv';
      fileInput.className = 'sr-only';
      const choose = node('button', 'mt-3 rounded-xl bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800', ZUJ.t('course_file_choose'));
      choose.type = 'button';
      choose.onclick = () => fileInput.click();
      uploadArea.append(prompt, limits, choose, fileInput);
      uploadArea.addEventListener('dragover', (event) => {
        event.preventDefault();
        uploadArea.classList.add('ring-2', 'ring-green-500');
      });
      uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('ring-2', 'ring-green-500'));
      uploadArea.addEventListener('drop', (event) => {
        event.preventDefault();
        uploadArea.classList.remove('ring-2', 'ring-green-500');
        processFiles(Array.from((event.dataTransfer && event.dataTransfer.files) || []));
      });
      fileInput.onchange = () => {
        const selected = Array.from(fileInput.files || []);
        fileInput.value = '';
        processFiles(selected);
      };
      container.appendChild(uploadArea);
    }

    async function verifyIdentity() {
      try {
        const identity = await ArchiveUI.checkIdentity();
        const classroomEmail = String(ZUJ.user() && ZUJ.user().email || '').trim().toLowerCase();
        return !!identity.authenticated && identity.emailMatches &&
          String(identity.email || '').trim().toLowerCase() === classroomEmail;
      } catch (error) {
        return false;
      }
    }

    function createUploadRow(fileName) {
      const card = node('article', 'rounded-xl border border-gray-100 bg-slate-50 p-3');
      const label = node('p', 'break-words text-sm font-semibold text-gray-800', fileName);
      const message = node('p', 'mt-1 text-xs text-gray-500', ZUJ.t('course_file_uploading'));
      const progress = document.createElement('progress');
      progress.className = 'mt-2 h-2 w-full accent-green-700';
      progress.max = 100;
      progress.value = 0;
      card.append(label, message, progress);
      return { card, message, progress };
    }

    async function postFile(file, row) {
      const type = contentTypeFor(file);
      const metadata = {
        code: courseCode,
        fileName: file.name,
        contentType: type,
        fileSizeBytes: file.size,
      };
      const result = await ArchiveUI.apiJson('/classroom-api/course-files', 'POST', metadata);
      row.fileId = result.fileId;
      await ArchiveUI.uploadFile(result.uploadURL, file, result.contentType || type, (value) => {
        row.progress.value = value;
        row.message.textContent = ZUJ.t('course_file_progress', { percent: value });
      });
      await ArchiveUI.apiJson(
        '/classroom-api/course-files/' + encodeURIComponent(result.fileId) + '/complete',
        'POST',
        {},
      );
    }

    async function retryFile(file, fileId, row) {
      const result = await ArchiveUI.apiJson(
        '/classroom-api/course-files/' + encodeURIComponent(fileId) + '/retry-upload',
        'POST',
      );
      await ArchiveUI.uploadFile(result.uploadURL, file, contentTypeFor(file), (value) => {
        row.progress.value = value;
        row.message.textContent = ZUJ.t('course_file_progress', { percent: value });
      });
      await ArchiveUI.apiJson(
        '/classroom-api/course-files/' + encodeURIComponent(fileId) + '/complete',
        'POST',
        {},
      );
    }

    async function processFiles(files) {
      if (busy || role !== 'teacher' || !courseCode) return;
      busy = true;
      for (const file of files) {
        const type = contentTypeFor(file);
        if (!type || file.size < 1 || file.size > MAX_BYTES) {
          status.textContent = !type ? ZUJ.t('course_file_rejected') : ZUJ.t('course_file_too_large');
          continue;
        }
        if (!await verifyIdentity()) {
          status.textContent = ZUJ.t('archive_verify_hint');
          const verify = node('button', 'ms-2 underline font-bold text-green-800', ZUJ.t('archive_verify'));
          verify.type = 'button';
          verify.onclick = () => ArchiveUI.openIdentity(refresh);
          status.appendChild(verify);
          break;
        }
        const row = createUploadRow(file.name);
        list.appendChild(row.card);
        try {
          await postFile(file, row);
          row.message.textContent = ZUJ.t('course_file_uploaded');
          row.progress.value = 100;
          status.textContent = '';
          await refresh();
        } catch (error) {
          row.message.textContent = fileError(error);
          const retry = node('button', 'mt-2 rounded-lg border border-green-700 px-3 py-1.5 text-xs font-bold text-green-800', ZUJ.t('course_file_retry'));
          retry.type = 'button';
          retry.onclick = async () => {
            retry.disabled = true;
            row.message.textContent = ZUJ.t('course_file_uploading');
            try {
              if (row.fileId) await retryFile(file, row.fileId, row);
              else await postFile(file, row);
              row.message.textContent = ZUJ.t('course_file_uploaded');
              await refresh();
            } catch (retryError) {
              row.message.textContent = fileError(retryError);
              retry.disabled = false;
            }
          };
          row.card.appendChild(retry);
        }
      }
      busy = false;
    }

    async function downloadFile(file, button, cardStatus) {
      button.disabled = true;
      cardStatus.textContent = ZUJ.t('course_file_downloading');
      try {
        const response = await fetch(
          '/classroom-api/course-files/' + encodeURIComponent(file.id) + '/download',
          {
            headers: { Authorization: 'Bearer ' + (ZUJ.token() || '') },
            credentials: 'same-origin',
            cache: 'no-store',
          },
        );
        if (!response.ok) {
          let payload = {};
          try { payload = await response.json(); } catch (error) {}
          throw new Error(payload.error || 'course_file_download_failed');
        }
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.fileName;
        link.rel = 'noopener';
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 60000);
        cardStatus.textContent = '';
      } catch (error) {
        cardStatus.textContent = fileError(error);
      } finally {
        button.disabled = false;
      }
    }

    function renderFiles(files) {
      list.replaceChildren();
      files.forEach((file) => {
        const card = node('article', 'rounded-xl border border-gray-100 bg-white p-3');
        const title = node('p', 'break-words text-sm font-semibold text-gray-800', file.fileName);
        const size = node('p', 'mt-1 text-xs text-gray-500', `${(file.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB · ${ZUJ.fmtDateTime(file.createdAt)}`);
        const cardStatus = node('p', 'mt-1 text-xs text-gray-500');
        if (file.status === 'ready') {
          const download = node('button', 'mt-2 rounded-xl bg-green-700 px-3 py-2 text-sm font-bold text-white hover:bg-green-800', ZUJ.t('course_file_download'));
          download.type = 'button';
          download.onclick = () => downloadFile(file, download, cardStatus);
          card.append(title, size, download, cardStatus);
        } else {
          cardStatus.textContent = ZUJ.t('course_file_incomplete');
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.pdf,.ppt,.pptx,.doc,.docx,.txt,.rtf,.csv';
          input.className = 'sr-only';
          const retry = node('button', 'mt-2 rounded-xl border border-green-700 px-3 py-2 text-sm font-bold text-green-800', ZUJ.t('course_file_retry'));
          retry.type = 'button';
          retry.onclick = () => input.click();
          input.onchange = async () => {
            const selected = input.files && input.files[0];
            input.value = '';
            if (!selected || selected.size !== file.fileSizeBytes || contentTypeFor(selected) !== file.contentType) {
              cardStatus.textContent = ZUJ.t('course_file_retry_mismatch');
              return;
            }
            retry.disabled = true;
            const progress = document.createElement('progress');
            progress.max = 100; progress.value = 0; progress.className = 'mt-2 h-2 w-full accent-green-700';
            card.appendChild(progress);
            cardStatus.textContent = ZUJ.t('course_file_uploading');
            try {
              await retryFile(selected, file.id, { progress, message: cardStatus });
              cardStatus.textContent = ZUJ.t('course_file_uploaded');
              await refresh();
            } catch (error) {
              cardStatus.textContent = fileError(error);
              retry.disabled = false;
            }
          };
          card.append(title, size, cardStatus, input, retry);
        }
        list.appendChild(card);
      });
    }

    async function refresh() {
      if (!courseCode) return;
      if (!await verifyIdentity()) {
        status.replaceChildren();
        status.textContent = ZUJ.t('archive_verify_hint');
        const verify = node('button', 'ms-2 underline font-bold text-green-800', ZUJ.t('archive_verify'));
        verify.type = 'button';
        verify.onclick = () => ArchiveUI.openIdentity(refresh);
        status.appendChild(verify);
        return;
      }
      try {
        const data = await ArchiveUI.apiJson('/classroom-api/course-files?code=' + encodeURIComponent(courseCode));
        const files = Array.isArray(data.files) ? data.files : [];
        if (role === 'student' && initialized) {
          files.filter((file) => file.status === 'ready' && !knownIds.has(file.id)).forEach((file) => {
            ZUJ.toast(ZUJ.t('course_file_new', { name: file.fileName }), { info: true, ms: 6000 });
          });
        }
        files.forEach((file) => knownIds.add(file.id));
        initialized = true;
        status.textContent = files.length ? '' : ZUJ.t('course_file_empty');
        renderFiles(files);
      } catch (error) {
        status.textContent = fileError(error);
      }
    }

    function setCourse(info) {
      if (!info || !info.code) return clearCourse();
      courseCode = String(info.code).trim().toLowerCase();
      courseSubject = String(info.subject || '');
      course.textContent = courseSubject ? `${courseSubject} · ${courseCode}` : courseCode;
      container.classList.remove('hidden');
      initialized = false;
      knownIds = new Set();
      list.replaceChildren();
      status.textContent = ZUJ.t('course_file_loading');
      refresh();
      clearInterval(polling);
      polling = setInterval(refresh, 8000);
    }

    function clearCourse() {
      courseCode = '';
      courseSubject = '';
      clearInterval(polling);
      polling = null;
      initialized = false;
      knownIds = new Set();
      list.replaceChildren();
      status.textContent = '';
      container.classList.add('hidden');
    }

    return { setCourse, clear: clearCourse, refresh };
  }

  window.CourseFiles = { mount };
})();
