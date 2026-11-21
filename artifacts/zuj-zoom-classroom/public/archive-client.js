/* Course archive UI. Dynamic labels and user-controlled values use textContent. */
(function () {
  const t = (key) => ZUJ.t(key);
  const $ = (id) => document.getElementById(id);
  const authUrl = '/classroom-api/archive-auth/login?returnTo=%2Farchive-auth-complete.html';

  function authHeaders() {
    return { Authorization: 'Bearer ' + (ZUJ.token() || '') };
  }

  async function checkIdentity() {
    const response = await fetch('/classroom-api/archive-auth/me', {
      headers: authHeaders(),
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('archive_auth_status_failed');
    return response.json();
  }

  function openIdentity(onVerified) {
    const opened = window.open(authUrl, '_blank', 'noopener,noreferrer');
    if (!opened) ZUJ.toast(t('record_auth_opened'), { info: true, ms: 6000 });
    if (typeof onVerified !== 'function') return;
    let attempts = 0;
    const timer = window.setInterval(async () => {
      attempts += 1;
      try {
        const identity = await checkIdentity();
        if (identity.authenticated && identity.emailMatches) {
          window.clearInterval(timer);
          onVerified(identity);
        }
      } catch (e) {}
      if (attempts >= 120) window.clearInterval(timer);
    }, 1500);
  }

  async function apiJson(path, method, body) {
    const response = await fetch(path, {
      method: method || 'GET',
      headers: Object.assign({ 'Content-Type': 'application/json' }, authHeaders()),
      credentials: 'same-origin',
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let data = {};
    try { data = await response.json(); } catch (e) {}
    if (!response.ok) throw Object.assign(new Error(data.error || 'archive_error'), { status: response.status });
    return data;
  }

  function text(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = value;
    return element;
  }

  function uploadFile(url, file, contentType, progress) {
    return new Promise((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('PUT', url, true);
      request.withCredentials = false;
      request.setRequestHeader('Content-Type', contentType);
      request.upload.onprogress = (event) => {
        if (event.lengthComputable && typeof progress === 'function') {
          progress(Math.round((event.loaded / event.total) * 100));
        }
      };
      request.onload = () => {
        if (request.status >= 200 && request.status < 300) resolve();
        else reject(new Error('archive_upload_failed'));
      };
      request.onerror = () => reject(new Error('archive_upload_failed'));
      request.onabort = () => reject(new Error('archive_upload_failed'));
      request.send(file);
    });
  }

  async function retryUpload(recording, file, progress) {
    if (Number(file.size) !== Number(recording.fileSizeBytes)) throw new Error('archive_file_size_mismatch');
    const upload = await apiJson(
      '/classroom-api/archives/' + encodeURIComponent(recording.id) + '/retry-upload',
      'POST',
    );
    await uploadFile(upload.uploadURL, file, recording.contentType, progress);
    await apiJson('/classroom-api/archives/' + encodeURIComponent(recording.id) + '/complete', 'POST', {});
  }

  function renderRecording(recording, role, refresh) {
    const card = text('article', 'archive-recording-card rounded-2xl border border-green-100 bg-white p-4 shadow-sm');
    const header = text('div', 'flex flex-wrap items-start justify-between gap-3');
    const title = text('h3', 'font-bold text-gray-800', recording.title || recording.code);
    const details = text(
      'p',
      'mt-1 text-xs text-gray-500',
      `${recording.code} · ${ZUJ.fmtDateTime(recording.startedAt)} · ${ZUJ.fmtDur(Math.round(recording.durationMs / 1000))}`,
    );
    const titleWrap = text('div', 'min-w-0');
    titleWrap.append(title, details);
    const badge = text(
      'span',
      'rounded-full px-2.5 py-1 text-xs font-bold ' +
        (recording.status === 'ready' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'),
      recording.status === 'ready' ? t('archive_play') : t('archive_uploading_incomplete'),
    );
    header.append(titleWrap, badge);
    card.appendChild(header);

    if (recording.status === 'ready') {
      const video = document.createElement('video');
      video.className = 'mt-3 hidden w-full rounded-xl bg-slate-950';
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.setAttribute('aria-label', recording.title || t('archive_play'));
      video.src = '/classroom-api/archives/' + encodeURIComponent(recording.id) + '/stream';

      const play = text('button', 'mt-3 rounded-xl bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800', t('archive_play'));
      play.type = 'button';
      play.onclick = () => {
        video.classList.remove('hidden');
        video.play().catch(() => {});
      };
      const download = text('a', 'ms-2 mt-3 inline-flex rounded-xl border border-green-700 px-4 py-2 text-sm font-bold text-green-800 hover:bg-green-50', t('archive_download'));
      download.href = '/classroom-api/archives/' + encodeURIComponent(recording.id) + '/stream?download=1';
      download.rel = 'nofollow';
      card.append(play, download, video);

      if (Array.isArray(recording.chapters) && recording.chapters.length) {
        const heading = text('h4', 'mt-4 text-sm font-bold text-green-800', t('archive_chapters'));
        const chapters = text('div', 'mt-2 flex flex-wrap gap-2');
        recording.chapters.forEach((chapter) => {
          if (!chapter || !Number.isFinite(chapter.atMs) || typeof chapter.title !== 'string') return;
          const jump = text(
            'button',
            'rounded-lg border border-green-100 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-900 hover:bg-green-100',
            `${ZUJ.fmtDur(Math.floor(chapter.atMs / 1000))} · ${chapter.title}`,
          );
          jump.type = 'button';
          jump.onclick = () => {
            video.classList.remove('hidden');
            video.currentTime = chapter.atMs / 1000;
            video.play().catch(() => {});
          };
          chapters.appendChild(jump);
        });
        card.append(heading, chapters);
      }
      return card;
    }

    if (role === 'teacher') {
      const progress = document.createElement('progress');
      progress.className = 'mt-3 h-2 w-full accent-green-700';
      progress.max = 100;
      progress.value = 0;
      const status = text('p', 'mt-2 text-xs text-amber-800', t('archive_uploading_incomplete'));
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/webm,video/mp4,.webm,.mp4';
      input.className = 'sr-only';
      const retry = text('button', 'mt-3 rounded-xl border border-green-700 px-4 py-2 text-sm font-bold text-green-800 hover:bg-green-50', t('archive_retry_file'));
      retry.type = 'button';
      retry.onclick = () => input.click();
      input.onchange = async () => {
        const file = input.files && input.files[0];
        input.value = '';
        if (!file) return;
        retry.disabled = true;
        status.textContent = t('record_status_uploading');
        try {
          await retryUpload(recording, file, (value) => { progress.value = value; });
          status.textContent = t('record_status_published');
          await refresh();
        } catch (error) {
          status.textContent = t(error.message === 'archive_file_size_mismatch' ? 'archive_failed_upload' : 'archive_failed_upload');
          retry.disabled = false;
        }
      };
      card.append(progress, status, input, retry);
    }
    return card;
  }

  function mount({ role, container }) {
    if (!container) throw new Error('Archive container is required');
    container.replaceChildren();
    const heading = text('div', 'mb-4 flex flex-wrap items-start justify-between gap-3');
    const headingText = text('div');
    headingText.append(
      text('h2', 'text-xl font-bold text-green-800', t('archive_title')),
      text('p', 'mt-1 text-sm text-gray-500', t('archive_intro')),
    );
    const refreshButton = text('button', 'rounded-xl border border-green-700 px-3 py-2 text-sm font-bold text-green-800 hover:bg-green-50', t('archive_refresh'));
    refreshButton.type = 'button';
    heading.append(headingText, refreshButton);
    const status = text('p', 'mb-3 text-sm text-gray-500');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const list = text('div', 'grid gap-3 md:grid-cols-2');
    container.append(heading, status, list);

    async function refresh() {
      list.replaceChildren();
      status.textContent = t('archive_loading');
      refreshButton.disabled = true;
      try {
        const identity = await checkIdentity();
        if (!identity.authenticated) {
          status.textContent = t('archive_verify_hint');
          const verify = text('button', 'rounded-xl bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800', t('archive_verify'));
          verify.type = 'button';
          verify.onclick = () => openIdentity(refresh);
          list.appendChild(verify);
          return;
        }
        if (!identity.emailMatches) {
          status.textContent = t('archive_identity_mismatch');
          const verify = text('button', 'rounded-xl bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800', t('archive_verify'));
          verify.type = 'button';
          verify.onclick = async () => {
            await fetch('/classroom-api/archive-auth/logout', { method: 'POST', credentials: 'same-origin' });
            openIdentity(refresh);
          };
          list.appendChild(verify);
          return;
        }
        const data = await apiJson('/classroom-api/archives');
        if (!Array.isArray(data.recordings) || !data.recordings.length) {
          status.textContent = t('archive_empty');
          return;
        }
        status.textContent = '';
        data.recordings.forEach((recording) => list.appendChild(renderRecording(recording, role, refresh)));
      } catch (error) {
        status.textContent = t('archive_load_failed');
        const retry = text('button', 'ms-2 underline font-bold text-green-800', t('archive_refresh'));
        retry.type = 'button';
        retry.onclick = refresh;
        status.appendChild(retry);
      } finally {
        refreshButton.disabled = false;
      }
    }

    refreshButton.onclick = refresh;
    refresh();
    return { refresh, checkIdentity, openIdentity };
  }

  window.ArchiveUI = { mount, checkIdentity, openIdentity, apiJson, uploadFile };
})();
