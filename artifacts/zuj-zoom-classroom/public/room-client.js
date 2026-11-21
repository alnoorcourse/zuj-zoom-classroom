/* ZUJ Zoom - live room module shared by the student and teacher pages.
   Renders the Stream / Chat / Participants cards and handles Socket.io + WebRTC. */
const Room = (function () {
  const t = (k, v) => ZUJ.t(k, v);
  const $ = (id) => document.getElementById(id);
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

  let role = 'student', user = null;
  let socket = null, info = null, active = false;
  const pcs = {};
  let localStream = null, screenStream = null;
  let micOn = false, camOn = false, muteLock = false, handUp = false, sharing = false;
  let teacherId = null, lastRoster = null, ended = false;
  let qualityTimer = null, fullscreenFallback = false, annotationEnabled = false, annotationErasing = false;
  let annotationColor = '#f04438', annotationWidth = 0.005;
  let hideOverlayTimer = null, outputDeviceIndex = 0, annotationSegments = [];
  let mediaRecorder = null, recordStream = null, recordCanvas = null, recordContext = null;
  let recordAudioContext = null, recordAudioDestination = null, recordAudioSources = new Map();
  let courseFileHub = null;
  let recordDrawFrame = 0, recordTimer = null, recordStartedAt = 0, recordEndedAt = 0, recordDurationMs = 0;
  let recordChunks = [], recordBlob = null, recordMimeType = '', recordChapters = [];
  let recordState = 'idle', recordId = null, recordUploadBusy = false, recordHistoryId = null;
  const cb = {};

  /* ------------------------------------------------------------------ */
  /* Markup                                                              */
  /* ------------------------------------------------------------------ */
  function mount(grid, r, callbacks) {
    role = r; user = ZUJ.user(); Object.assign(cb, callbacks || {});
    const card = 'bg-white rounded-xl shadow border-t-4 border-green-700';
    grid.className = 'grid gap-4 lg:grid-cols-3';
    grid.innerHTML = `
      <section id="card-stream" class="${card} lg:col-span-2 lg:row-span-2 p-3 flex flex-col gap-3">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h2 class="font-bold text-green-700">🎥 ${ZUJ.esc(t('card_stream'))}</h2>
          <div id="rc-meta" class="text-xs text-gray-500 font-semibold"></div>
        </div>
        <div id="rc-player" class="relative bg-slate-900 rounded-lg overflow-hidden aspect-video">
          <video id="rc-main" autoplay playsinline class="w-full h-full object-contain bg-slate-900"></video>
          <canvas id="rc-annotation" class="absolute inset-0 w-full h-full pointer-events-none"></canvas>
          <div id="rc-wait" class="absolute inset-0 flex items-center justify-center text-white text-center p-4 bg-slate-900/85 text-sm"><span id="rc-waittext"></span></div>
          <div id="rc-count" class="hidden absolute top-2 end-2 bg-black/65 text-white text-xs font-bold rounded-full px-3 py-1" title="${ZUJ.esc(t('attendees'))}">👥 <span id="rc-countnum">0</span></div>
          <div id="rc-timer" class="hidden absolute top-2 start-2 bg-black/65 text-white text-xs rounded-full px-3 py-1"></div>
          <div id="rc-label" class="absolute bottom-2 end-2 bg-black/55 text-white text-xs rounded px-2 py-1"></div>
          <div class="absolute top-2 start-1/2 -translate-x-1/2 bg-black/45 text-white/60 text-[10px] tracking-widest px-2 py-1 rounded pointer-events-none">ZUJ ZOOM</div>
          <div id="rc-record-indicator" class="hidden absolute top-10 end-2 bg-red-600/90 text-white text-[11px] font-bold rounded-full px-2.5 py-1 shadow-lg" aria-live="polite">● REC <span id="rc-record-clock">00:00</span></div>
          <div id="rc-quality" class="absolute top-2 start-2 bg-black/65 text-white text-[11px] rounded-full px-2 py-1 flex items-center gap-1" aria-live="polite">
            <span id="rc-quality-dot" class="w-2 h-2 rounded-full bg-gray-400"></span><span id="rc-quality-text">${ZUJ.esc(t('quality_connecting'))}</span>
          </div>
          <video id="rc-self" autoplay muted playsinline class="hidden absolute bottom-2 start-2 w-24 sm:w-36 aspect-video rounded-lg border-2 border-white object-cover bg-slate-800"></video>
          <div id="rc-overlay" class="absolute inset-x-2 bottom-2 flex flex-wrap justify-center gap-1.5 transition-opacity duration-300">
            <button id="rc-fullscreen" class="rc-btn rc-mini rc-dark" type="button" aria-label="${ZUJ.esc(t('fullscreen'))}">${ZUJ.esc(t('fullscreen'))}</button>
            <button id="rc-overlay-mic" class="rc-btn rc-mini rc-off" type="button"></button>
            <button id="rc-overlay-cam" class="rc-btn rc-mini rc-off" type="button"></button>
            <button id="rc-overlay-hand" class="rc-btn rc-mini rc-off hidden" type="button"></button>
            <button id="rc-audio-out" class="rc-btn rc-mini rc-dark hidden" type="button"></button>
            <div id="rc-annotation-tools" class="annotation-tools hidden" role="group" aria-label="${ZUJ.esc(t('annotation'))}">
              <button id="rc-annotate" class="rc-btn rc-mini rc-dark" type="button" aria-label="${ZUJ.esc(t('annotation'))}" title="${ZUJ.esc(t('annotation'))}" aria-pressed="false"><svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z"/><path d="m14 7 3 3"/></svg></button>
              <button id="rc-eraser" class="rc-btn rc-mini rc-dark" type="button" aria-label="${ZUJ.esc(t('annotation_eraser'))}" title="${ZUJ.esc(t('annotation_eraser'))}" aria-pressed="false"><svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 15 9-10a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-8 8H8l-4-4a2 2 0 0 1 0-1Z"/><path d="m8 20 8-9"/></svg></button>
              <label class="sr-only" for="rc-annotation-color">${ZUJ.esc(t('annotation_color'))}</label>
              <input id="rc-annotation-color" type="color" value="#f04438" aria-label="${ZUJ.esc(t('annotation_color'))}" title="${ZUJ.esc(t('annotation_color'))}">
              <label class="sr-only" for="rc-annotation-width">${ZUJ.esc(t('annotation_width'))}</label>
              <select id="rc-annotation-width" aria-label="${ZUJ.esc(t('annotation_width'))}"><option value="0.003">${ZUJ.esc(t('width_fine'))}</option><option value="0.005" selected>${ZUJ.esc(t('width_medium'))}</option><option value="0.008">${ZUJ.esc(t('width_bold'))}</option></select>
              <button id="rc-clear-annotation" class="rc-btn rc-mini rc-dark" type="button" aria-label="${ZUJ.esc(t('clear_annotation'))}" title="${ZUJ.esc(t('clear_annotation'))}"><svg class="tool-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"/></svg></button>
            </div>
          </div>
        </div>
        <div id="rc-controls" class="flex flex-wrap gap-2"></div>
        <div id="rc-record-panel" class="hidden rounded-xl border border-amber-200 bg-amber-50 p-3" role="status" aria-live="polite">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span id="rc-record-status-text" class="text-sm font-semibold text-amber-900"></span>
            <button id="rc-record-retry" class="hidden rc-btn rc-mini rc-green" type="button"></button>
          </div>
          <progress id="rc-record-progress" class="hidden mt-2 h-2 w-full accent-green-700" max="100" value="0"></progress>
        </div>
        <div id="rc-filehub"></div>
        <div id="rc-camwrap" class="hidden">
          <h3 class="text-sm font-bold text-green-700 mb-1">${ZUJ.esc(t('student_cams'))}</h3>
          <div id="rc-cams" class="grid grid-cols-2 sm:grid-cols-4 gap-2"></div>
        </div>
      </section>

      <section id="card-chat" class="${card} flex flex-col h-80">
        <h2 class="font-bold text-green-700 px-3 pt-3 pb-2">💬 ${ZUJ.esc(t('card_chat'))}</h2>
        <div id="rc-chatlog" class="flex-1 overflow-y-auto px-3 space-y-2 text-sm"></div>
        <form id="rc-chatform" class="p-2 border-t flex gap-2">
          <input id="rc-chatin" maxlength="500" autocomplete="off" disabled placeholder="${ZUJ.esc(t('chat_ph'))}" class="flex-1 min-w-0 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-600 outline-none text-sm disabled:bg-gray-100">
          <button class="rc-btn rc-green">${ZUJ.esc(t('send'))}</button>
        </form>
      </section>

      <section id="card-people" class="${card} flex flex-col max-h-[30rem]">
        <div class="px-3 pt-3 pb-2 flex items-center justify-between gap-2 flex-wrap">
          <h2 class="font-bold text-green-700">👥 ${ZUJ.esc(t('card_people'))}</h2>
          <span id="rc-countline" class="text-xs text-gray-500"></span>
        </div>
        <div id="rc-peoplebar" class="hidden px-3 pb-2"><button id="rc-csv" class="rc-btn rc-green">${ZUJ.esc(t('export_csv'))}</button></div>
        <div id="rc-people" class="flex-1 overflow-y-auto p-2 space-y-2 text-sm min-h-[8rem]"></div>
      </section>`;

    if (!$('rc-style')) {
      const st = document.createElement('style'); st.id = 'rc-style';
      st.textContent = `.rc-btn{padding:.45rem .85rem;border-radius:.6rem;font-weight:700;font-size:.82rem;transition:.15s}
        .rc-btn:disabled{opacity:.5;cursor:not-allowed}
        .rc-green{background:#15803d;color:#fff}.rc-green:hover{background:#166534}
        .rc-off{background:#e5e7eb;color:#374151}.rc-off:hover{background:#d1d5db}
        .rc-red{background:#dc2626;color:#fff}.rc-red:hover{background:#b91c1c}
        .rc-amber{background:#f59e0b;color:#fff}
        .rc-dark{background:rgba(15,23,42,.88);color:#fff}.rc-dark:hover{background:rgba(30,41,59,.98)}
        .rc-mini{padding:.2rem .5rem;font-size:.72rem}
        #rc-player:fullscreen{width:100vw;height:100vh;aspect-ratio:auto;border-radius:0}
        #rc-player:fullscreen #rc-main{object-fit:contain}
        body.rc-fullscreen-open{overflow:hidden}
        #rc-player.rc-fullscreen-fallback{position:fixed;inset:0;z-index:9999;width:100vw;height:100dvh;aspect-ratio:auto;border-radius:0}
        #rc-player.rc-fullscreen-fallback #rc-main{object-fit:contain}
        #rc-player.rc-fullscreen-fallback #rc-overlay{padding-bottom:env(safe-area-inset-bottom)}
        #rc-annotation{z-index:8}
        #rc-overlay{z-index:12}
        #rc-wait{z-index:5}
        #rc-quality,#rc-count,#rc-timer,#rc-label,#rc-self{z-index:10}`;
      document.head.appendChild(st);
    }
    if (!$('rc-blocker')) {
      const b = document.createElement('div');
      b.id = 'rc-blocker';
      b.className = 'hidden fixed inset-0 z-[60] bg-green-900/95 text-white flex-col items-center justify-center gap-4 p-6 text-center';
      b.innerHTML = '<div id="rc-blockmsg" class="text-xl font-bold"></div><button id="rc-blockok" class="bg-white text-green-700 font-bold px-6 py-2 rounded-lg"></button>';
      document.body.appendChild(b);
      $('rc-blockok').onclick = () => { b.classList.add('hidden'); b.classList.remove('flex'); };
    }

    $('rc-chatform').onsubmit = (e) => {
      e.preventDefault();
      const v = $('rc-chatin').value.trim();
      if (!v || !socket) return;
      socket.emit('chat', v); $('rc-chatin').value = '';
    };
    if (role === 'teacher') {
      $('rc-peoplebar').classList.remove('hidden');
      $('rc-csv').onclick = exportLiveCSV;
    }
    $('rc-fullscreen').onclick = toggleFullscreen;
    $('rc-overlay-mic').onclick = toggleMic;
    $('rc-overlay-cam').onclick = toggleCam;
    $('rc-overlay-hand').onclick = () => {
      handUp = !handUp;
      if (socket) socket.emit(role === 'student' ? 'raise-hand' : 'teacher-hand', handUp);
      refreshButtons();
    };
    $('rc-audio-out').onclick = switchAudioOutput;
    $('rc-annotate').onclick = toggleAnnotation;
    $('rc-eraser').onclick = toggleEraser;
    $('rc-clear-annotation').onclick = clearAnnotations;
    $('rc-annotation-color').oninput = (e) => { annotationColor = e.target.value; annotationErasing = false; updateAnnotationControls(); };
    $('rc-annotation-width').onchange = (e) => { annotationWidth = Number(e.target.value); };
    $('rc-player').addEventListener('pointermove', revealOverlay);
    $('rc-player').addEventListener('touchstart', revealOverlay, { passive: true });
    window.addEventListener('resize', resizeAnnotationCanvas);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('keydown', onFullscreenKey);
    $('rc-annotation').addEventListener('pointerdown', startAnnotation);
    $('rc-annotation').addEventListener('pointermove', moveAnnotation);
    $('rc-annotation').addEventListener('pointerup', stopAnnotation);
    $('rc-annotation').addEventListener('pointercancel', stopAnnotation);
    $('rc-record-retry').onclick = retryPendingRecording;
    courseFileHub = window.CourseFiles ? CourseFiles.mount($('rc-filehub'), role) : null;
    setIdle();
    requestAnimationFrame(resizeAnnotationCanvas);
  }

  function block(msg) {
    $('rc-blockmsg').textContent = msg;
    $('rc-blockok').textContent = t('back_home');
    $('rc-blocker').classList.remove('hidden'); $('rc-blocker').classList.add('flex');
  }

  function setWait(text) {
    $('rc-wait').classList.remove('hidden');
    $('rc-waittext').textContent = text;
  }

  function setIdle() {
    setWait(t(role === 'teacher' ? 'stream_idle_teacher' : 'stream_idle_student'));
    $('rc-main').srcObject = null;
    $('rc-self').classList.add('hidden'); $('rc-self').srcObject = null;
    $('rc-count').classList.add('hidden'); $('rc-timer').classList.add('hidden');
    $('rc-label').textContent = ''; $('rc-meta').textContent = '';
    $('rc-controls').innerHTML = '';
    $('rc-overlay-hand').classList.remove('hidden');
    $('rc-audio-out').classList.toggle('hidden', role !== 'student');
    $('rc-audio-out').textContent = t('audio_output');
    $('rc-annotation-tools').classList.toggle('hidden', role !== 'teacher');
    $('rc-overlay-mic').disabled = $('rc-overlay-cam').disabled = $('rc-overlay-hand').disabled = !active;
    $('rc-audio-out').disabled = !active;
    $('rc-annotate').disabled = $('rc-clear-annotation').disabled = !active;
    $('rc-eraser').disabled = $('rc-annotation-color').disabled = $('rc-annotation-width').disabled = !active;
    updateRecordingButtons();
    $('rc-quality-dot').className = 'w-2 h-2 rounded-full bg-gray-400';
    $('rc-quality-text').textContent = t('quality_connecting');
    annotationEnabled = false; annotationErasing = false; annotationSegments = [];
    drawAnnotations();
    updateAnnotationControls();
    $('rc-camwrap').classList.add('hidden'); $('rc-cams').innerHTML = '';
    $('rc-chatlog').innerHTML = ''; $('rc-chatin').disabled = true;
    $('rc-people').innerHTML = ''; $('rc-countline').textContent = '';
    lastRoster = null;
  }

  /* ------------------------------------------------------------------ */
  /* Local media + controls                                              */
  /* ------------------------------------------------------------------ */
  const AUDIO_CONSTRAINTS = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  };

  async function getMedia() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      ZUJ.toast(t('media_unsupported'), { info: true, ms: 6000 });
      return null;
    }
    let lastError = null;
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: AUDIO_CONSTRAINTS,
        video: { facingMode: 'user' },
      });
    } catch (error) {
      lastError = error;
    }
    // A denied or unavailable camera should not prevent a microphone-only join.
    try {
      const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: AUDIO_CONSTRAINTS, video: false });
      ZUJ.toast(t('camera_unavailable'), { info: true, ms: 5000 });
      return audioOnly;
    } catch (error) {
      lastError = error;
    }
    // Likewise, allow video when the user has no microphone or denied its permission.
    try {
      const videoOnly = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user' } });
      ZUJ.toast(t('mic_unavailable'), { info: true, ms: 5000 });
      return videoOnly;
    } catch (error) {
      lastError = error;
    }
    console.warn('Could not acquire classroom media:', lastError && lastError.name);
    ZUJ.toast(t('no_media'), { info: true, ms: 6000 });
    return null;
  }
  function track(kind) {
    const s = sharing && kind === 'video' ? screenStream : localStream;
    return s ? s.getTracks().find((x) => x.kind === kind) || null : null;
  }
  function applyTrackStates() {
    if (!localStream) return;
    localStream.getAudioTracks().forEach((x) => (x.enabled = micOn));
    localStream.getVideoTracks().forEach((x) => (x.enabled = camOn));
  }
  function sendMediaState() { if (socket && role === 'student') socket.emit('media-state', { mic: micOn, cam: camOn }); }

  function btn(id, cls, fn) {
    const b = document.createElement('button');
    b.id = id; b.className = 'rc-btn ' + cls; b.onclick = fn;
    $('rc-controls').appendChild(b); return b;
  }
  function refreshButtons() {
    ['rc-mic', 'rc-overlay-mic'].forEach((id) => {
      const mic = $(id);
      if (!mic) return;
      mic.textContent = t(micOn ? 'mic_on' : 'mic_off');
      mic.className = 'rc-btn ' + (id === 'rc-overlay-mic' ? 'rc-mini ' : '') + (micOn ? 'rc-green' : 'rc-off');
      mic.disabled = !active;
    });
    ['rc-cam', 'rc-overlay-cam'].forEach((id) => {
      const cam = $(id);
      if (!cam) return;
      cam.textContent = t(camOn ? 'cam_on' : 'cam_off');
      cam.className = 'rc-btn ' + (id === 'rc-overlay-cam' ? 'rc-mini ' : '') + (camOn ? 'rc-green' : 'rc-off');
      cam.disabled = !active;
    });
    ['rc-hand', 'rc-overlay-hand'].forEach((id) => {
      const hand = $(id);
      if (hand) {
        hand.textContent = t(handUp ? 'lower_hand' : 'raise_hand');
        hand.className = 'rc-btn ' + (id === 'rc-overlay-hand' ? 'rc-mini ' : '') + (handUp ? 'rc-amber' : 'rc-off');
        hand.disabled = !active;
      }
    });
    $('rc-audio-out').disabled = !active;
    $('rc-annotate').disabled = $('rc-clear-annotation').disabled = !active;
    $('rc-eraser').disabled = $('rc-annotation-color').disabled = $('rc-annotation-width').disabled = !active;
    updateRecordingButtons();
    const sh = $('rc-share');
    if (sh) { sh.textContent = t(sharing ? 'stop_share' : 'share_screen'); sh.className = 'rc-btn ' + (sharing ? 'rc-red' : 'rc-off'); }
    updateAnnotationControls();
  }

  async function ensureMediaTrack(kind) {
    if (localStream && localStream.getTracks().some((x) => x.kind === kind && x.readyState === 'live')) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      ZUJ.toast(t('media_unsupported'), { info: true });
      return false;
    }
    let acquired;
    try {
      acquired = await navigator.mediaDevices.getUserMedia(kind === 'audio'
        ? { audio: AUDIO_CONSTRAINTS, video: false }
        : { audio: false, video: { facingMode: 'user' } });
    } catch (error) {
      console.warn('Media permission or device error:', kind, error && error.name);
      ZUJ.toast(t(kind === 'audio' ? 'mic_permission' : 'camera_permission'), { info: true, ms: 6000 });
      return false;
    }
    if (!localStream) localStream = new MediaStream();
    acquired.getTracks().forEach((newTrack) => {
      localStream.addTrack(newTrack);
      newTrack.enabled = false;
      if (!(role === 'teacher' && sharing && newTrack.kind === 'video')) Object.values(pcs).forEach((pc) => {
        const transceiver = pc.getTransceivers().find((tr) => tr.receiver.track && tr.receiver.track.kind === newTrack.kind);
        if (transceiver) {
          transceiver.direction = 'sendrecv';
          transceiver.sender.replaceTrack(newTrack).catch((e) => console.warn('replaceTrack failed', e));
          if (pc.remoteDescription) renegotiate(pc);
        }
      });
    });
    if (recordAudioContext) addRecordingAudioStream(acquired);
    if (role === 'teacher') {
      $('rc-self').srcObject = localStream;
      $('rc-self').classList.remove('hidden');
      if (!sharing) $('rc-main').srcObject = localStream;
    }
    refreshButtons();
    return true;
  }

  async function toggleMic() {
    if (role === 'student' && muteLock && !micOn) return ZUJ.toast(t('muted_by_teacher'), { info: true, ms: 3000 });
    if (!localStream || !localStream.getAudioTracks().some((x) => x.readyState === 'live')) {
      if (!await ensureMediaTrack('audio')) return;
    }
    micOn = !micOn; applyTrackStates(); refreshButtons(); sendMediaState();
  }
  async function toggleCam() {
    if (!localStream || !localStream.getVideoTracks().some((x) => x.readyState === 'live')) {
      if (!await ensureMediaTrack('video')) return;
    }
    camOn = !camOn; applyTrackStates(); refreshButtons(); sendMediaState();
  }

  async function toggleShare() {
    if (!sharing) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        return shareResourceFallback();
      }
      try {
        screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: { ideal: 15, max: 30 } },
          audio: true,
        });
      } catch (error) {
        if (error && error.name === 'NotAllowedError') ZUJ.toast(t('share_cancelled'), { info: true, ms: 3500 });
        else if (error && (error.name === 'NotSupportedError' || error.name === 'TypeError')) {
          try {
            screenStream = await navigator.mediaDevices.getDisplayMedia({
              video: { frameRate: { ideal: 15, max: 30 } },
              audio: false,
            });
          } catch (fallbackError) {
            if (fallbackError && fallbackError.name === 'NotAllowedError') {
              ZUJ.toast(t('share_cancelled'), { info: true, ms: 3500 });
            } else {
              return shareResourceFallback();
            }
          }
        }
        else {
          console.warn('Screen sharing failed:', error && error.name);
          ZUJ.toast(t('share_failed'), { info: true, ms: 5000 });
        }
        if (!screenStream) return;
      }
      if (!screenStream || !screenStream.getVideoTracks().length) {
        if (screenStream) screenStream.getTracks().forEach((x) => x.stop());
        screenStream = null;
        return ZUJ.toast(t('share_failed'), { info: true, ms: 5000 });
      }
      sharing = true;
      screenStream.getVideoTracks()[0].onended = () => { if (sharing) toggleShare(); };
      $('rc-main').srcObject = screenStream;
      if (recordAudioContext) addRecordingAudioStream(screenStream);
      addRecordingChapter(t('recording_share_started'));
    } else {
      sharing = false;
      if (screenStream) screenStream.getTracks().forEach((x) => x.stop());
      screenStream = null;
      $('rc-main').srcObject = localStream;
      addRecordingChapter(t('recording_share_stopped'));
    }
    Object.values(pcs).forEach((pc) => {
      const tr = pc.getTransceivers().find((x) => x.receiver.track && x.receiver.track.kind === 'video');
      if (tr) tr.sender.replaceTrack(track('video')).catch((e) => console.warn('Screen track swap failed', e));
    });
    refreshButtons();
  }

  const MAX_RECORDING_BYTES = 3 * 1024 * 1024 * 1024;
  const RECORD_STATUS_KEYS = {
    starting: 'record_status_starting',
    recording: 'record_status_live',
    stopped: 'record_status_stopped',
    uploading: 'record_status_uploading',
    retry: 'record_status_retry',
    published: 'record_status_published',
    unsupported: 'record_status_unsupported',
    tooLarge: 'record_status_too_large',
    storage: 'record_status_storage',
    idle: 'record_status_idle',
  };

  function setRecordState(next) {
    recordState = next;
    const panel = $('rc-record-panel');
    const indicator = $('rc-record-indicator');
    if (!panel || !indicator) return;
    panel.classList.toggle('hidden', next === 'idle' || next === 'recording');
    indicator.classList.toggle('hidden', next !== 'recording');
    const label = $('rc-record-status-text');
    if (label) label.textContent = t(RECORD_STATUS_KEYS[next] || 'record_status_idle');
    const retry = $('rc-record-retry');
    if (retry) {
      retry.classList.toggle('hidden', !(['retry', 'storage'].includes(next) && !!recordBlob && !!recordHistoryId));
      retry.textContent = t('record_retry_upload');
    }
    const progress = $('rc-record-progress');
    if (progress) {
      progress.classList.toggle('hidden', next !== 'uploading' && next !== 'retry');
      if (next !== 'retry') progress.value = 0;
    }
    updateRecordingButtons();
  }

  function updateRecordingButtons() {
    const button = $('rc-record');
    const chapter = $('rc-chapter');
    if (button) {
      const isRecording = recordState === 'recording' || recordState === 'starting';
      button.textContent = t(isRecording ? 'record_stop' : 'record_start');
      button.className = 'rc-btn ' + (isRecording ? 'rc-red' : 'rc-off');
      button.disabled = !active || recordUploadBusy || recordState === 'starting' || !!recordBlob && !isRecording;
    }
    if (chapter) chapter.disabled = !active || recordState !== 'recording';
  }

  async function updateRecordingIdentityButton() {
    const button = $('rc-record-auth');
    if (!button) return;
    if (!active || !window.ArchiveUI) {
      button.classList.remove('hidden');
      button.disabled = !window.ArchiveUI;
      return;
    }
    try {
      const identity = await ArchiveUI.checkIdentity();
      const email = String(user && user.email || '').trim().toLowerCase();
      const verified = identity.authenticated && identity.emailMatches &&
        String(identity.email || '').trim().toLowerCase() === email;
      button.classList.toggle('hidden', verified);
      button.disabled = verified;
    } catch (error) {
      button.classList.remove('hidden');
      button.disabled = false;
    }
  }

  function openRecordingIdentity() {
    if (!window.ArchiveUI) return ZUJ.toast(t('archive_load_failed'), { info: true, ms: 5000 });
    ArchiveUI.openIdentity(() => {
      updateRecordingIdentityButton();
      ZUJ.toast(t('archive_verify_hint'), { info: true, ms: 3000 });
    });
  }

  function addRecordingAudioStream(stream) {
    if (!recordAudioContext || !recordAudioDestination || !stream) return;
    stream.getAudioTracks().forEach((audioTrack) => {
      if (audioTrack.readyState !== 'live' || recordAudioSources.has(audioTrack.id)) return;
      try {
        const source = recordAudioContext.createMediaStreamSource(new MediaStream([audioTrack]));
        const gain = recordAudioContext.createGain();
        gain.gain.value = 0.9;
        source.connect(gain).connect(recordAudioDestination);
        recordAudioSources.set(audioTrack.id, { source, gain });
      } catch (error) {
        console.warn('Could not mix a lecture audio track:', error && error.name);
      }
    });
  }

  function drawRecordingVideo(video, x, y, width, height, cover) {
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
    const sourceRatio = video.videoWidth / video.videoHeight;
    const targetRatio = width / height;
    let sx = 0, sy = 0, sw = video.videoWidth, sh = video.videoHeight;
    if (cover) {
      if (sourceRatio > targetRatio) {
        sw = video.videoHeight * targetRatio;
        sx = (video.videoWidth - sw) / 2;
      } else {
        sh = video.videoWidth / targetRatio;
        sy = (video.videoHeight - sh) / 2;
      }
      recordContext.drawImage(video, sx, sy, sw, sh, x, y, width, height);
    } else {
      const scale = Math.min(width / video.videoWidth, height / video.videoHeight);
      const drawWidth = video.videoWidth * scale;
      const drawHeight = video.videoHeight * scale;
      recordContext.drawImage(video, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
    }
  }

  function drawRecordingFrame() {
    if (!recordContext || recordState !== 'recording') return;
    const canvas = recordCanvas;
    recordContext.fillStyle = '#0b1220';
    recordContext.fillRect(0, 0, canvas.width, canvas.height);
    drawRecordingVideo($('rc-main'), 0, 0, canvas.width, canvas.height, !sharing);
    if (sharing && camOn && localStream && localStream.getVideoTracks().some((track) => track.readyState === 'live')) {
      const width = 420, height = 236, x = canvas.width - width - 38, y = canvas.height - height - 90;
      recordContext.fillStyle = '#ffffff';
      recordContext.fillRect(x - 5, y - 5, width + 10, height + 10);
      drawRecordingVideo($('rc-self'), x, y, width, height, true);
    }
    recordContext.fillStyle = 'rgba(5, 20, 14, 0.58)';
    recordContext.fillRect(28, canvas.height - 58, 400, 34);
    recordContext.fillStyle = '#ffffff';
    recordContext.font = '600 22px system-ui, sans-serif';
    recordContext.fillText('ZUJ Zoom · Lecture Recording', 42, canvas.height - 35);
    recordDrawFrame = requestAnimationFrame(drawRecordingFrame);
  }

  function supportedRecordingType() {
    if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
    return ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
      .find((type) => MediaRecorder.isTypeSupported(type)) || '';
  }

  async function startRecording() {
    if (!window.ArchiveUI || !window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream ||
        !window.AudioContext && !window.webkitAudioContext) {
      setRecordState('unsupported');
      return ZUJ.toast(t('record_status_unsupported'), { info: true, ms: 6000 });
    }
    if (!active || role !== 'teacher') return;
    if (!recordHistoryId) recordHistoryId = null;
    setRecordState('starting');
    try {
      const identity = await ArchiveUI.checkIdentity();
      if (!identity.authenticated || !identity.emailMatches ||
          String(identity.email || '').trim().toLowerCase() !== String(user.email || '').trim().toLowerCase()) {
        setRecordState('idle');
        ZUJ.toast(t('record_verify_first'), { info: true, ms: 6000 });
        updateRecordingIdentityButton();
        return;
      }
      recordMimeType = supportedRecordingType();
      if (!recordMimeType) throw new Error('unsupported');
      recordCanvas = document.createElement('canvas');
      recordCanvas.width = 1920;
      recordCanvas.height = 1080;
      recordContext = recordCanvas.getContext('2d');
      if (!recordContext) throw new Error('unsupported');
      const videoStream = recordCanvas.captureStream(30);
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      recordAudioContext = new AudioContextClass();
      await recordAudioContext.resume();
      recordAudioDestination = recordAudioContext.createMediaStreamDestination();
      recordAudioSources = new Map();
      addRecordingAudioStream(localStream);
      addRecordingAudioStream(screenStream);
      Object.values(pcs).forEach((peer) => addRecordingAudioStream(peer.remoteStream));
      recordStream = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...recordAudioDestination.stream.getAudioTracks(),
      ]);
      recordChunks = [];
      recordBlob = null;
      recordId = null;
      recordStartedAt = Date.now();
      recordEndedAt = 0;
      recordDurationMs = 0;
      recordChapters = [{ title: t('recording_chapter_started'), atMs: 0 }];
      const options = { mimeType: recordMimeType, videoBitsPerSecond: 5_000_000, audioBitsPerSecond: 128_000 };
      mediaRecorder = new MediaRecorder(recordStream, options);
      let byteCount = 0;
      mediaRecorder.ondataavailable = (event) => {
        if (!event.data || !event.data.size || recordState === 'tooLarge') return;
        if (byteCount + event.data.size > MAX_RECORDING_BYTES) {
          setRecordState('tooLarge');
          if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
          return;
        }
        byteCount += event.data.size;
        recordChunks.push(event.data);
      };
      mediaRecorder.onerror = () => {
        setRecordState('unsupported');
        ZUJ.toast(t('record_status_unsupported'), { info: true, ms: 6000 });
      };
      mediaRecorder.onstop = () => {
        if (recordState !== 'tooLarge') {
          recordBlob = new Blob(recordChunks, { type: recordMimeType.split(';')[0] || 'video/webm' });
          recordEndedAt = Date.now();
          recordDurationMs = Math.max(0, recordEndedAt - recordStartedAt);
          if (recordBlob.size > MAX_RECORDING_BYTES) {
            recordBlob = null;
            setRecordState('tooLarge');
          } else {
            setRecordState('stopped');
          }
        }
        mediaRecorder = null;
        clearInterval(recordTimer);
        recordTimer = null;
        cancelAnimationFrame(recordDrawFrame);
        recordDrawFrame = 0;
        recordAudioSources.forEach(({ source, gain }) => {
          try { source.disconnect(); gain.disconnect(); } catch (error) {}
        });
        recordAudioSources.clear();
        if (recordAudioContext) recordAudioContext.close().catch(() => {});
        recordAudioContext = null;
        recordAudioDestination = null;
        recordStream = null;
        recordContext = null;
        recordCanvas = null;
      };
      drawRecordingFrame();
      mediaRecorder.start(10000);
      setRecordState('recording');
      clearInterval(recordTimer);
      recordTimer = setInterval(() => {
        const seconds = Math.floor((Date.now() - recordStartedAt) / 1000);
        const clock = $('rc-record-clock');
        if (clock) clock.textContent = ZUJ.fmtDur(seconds);
      }, 1000);
    } catch (error) {
      console.warn('Lecture recording could not start:', error && error.name);
      setRecordState('unsupported');
      stopRecordingResources();
      ZUJ.toast(t('record_status_unsupported'), { info: true, ms: 6000 });
    }
  }

  function stopRecordingResources() {
    clearInterval(recordTimer);
    recordTimer = null;
    cancelAnimationFrame(recordDrawFrame);
    recordDrawFrame = 0;
    if (recordStream) recordStream.getTracks().forEach((track) => track.stop());
    recordAudioSources.forEach(({ source, gain }) => {
      try { source.disconnect(); gain.disconnect(); } catch (error) {}
    });
    recordAudioSources.clear();
    if (recordAudioContext) recordAudioContext.close().catch(() => {});
    recordAudioContext = null;
    recordAudioDestination = null;
    recordStream = null;
    recordContext = null;
    recordCanvas = null;
  }

  function stopRecording() {
    if (!mediaRecorder || mediaRecorder.state === 'inactive') return Promise.resolve(recordBlob);
    const recorder = mediaRecorder;
    return new Promise((resolve) => {
      recorder.addEventListener('stop', () => resolve(recordBlob), { once: true });
      try { recorder.stop(); } catch (error) { resolve(recordBlob); }
    });
  }

  async function toggleRecording() {
    if (recordState === 'recording') {
      await stopRecording();
      return;
    }
    if (recordBlob) return ZUJ.toast(t('record_status_retry'), { info: true, ms: 5000 });
    startRecording();
  }

  function addRecordingChapter(title) {
    if (recordState !== 'recording' || !recordStartedAt) return;
    const safeTitle = String(title || '').trim().slice(0, 100);
    if (!safeTitle) return;
    recordChapters.push({ title: safeTitle, atMs: Math.max(0, Date.now() - recordStartedAt) });
  }

  function addManualChapter() {
    if (recordState !== 'recording') return;
    const title = window.prompt(t('record_chapter_prompt'));
    if (title && title.trim()) addRecordingChapter(title);
  }

  async function uploadRecording(historyId) {
    if (!recordBlob || !historyId || recordUploadBusy) return;
    recordHistoryId = historyId;
    recordUploadBusy = true;
    setRecordState('uploading');
    try {
      const contentType = recordBlob.type.startsWith('video/mp4') ? 'video/mp4' : 'video/webm';
      const metadata = {
        historyId,
        contentType,
        fileSizeBytes: recordBlob.size,
        durationMs: recordDurationMs,
        startedAt: recordStartedAt,
        endedAt: recordEndedAt || Date.now(),
        chapters: recordChapters,
      };
      const upload = await ArchiveUI.apiJson('/classroom-api/archives', 'POST', metadata);
      recordId = upload.recordingId;
      const progress = $('rc-record-progress');
      await ArchiveUI.uploadFile(upload.uploadURL, recordBlob, upload.contentType || contentType, (value) => {
        if (progress) progress.value = value;
      });
      await ArchiveUI.apiJson('/classroom-api/archives/' + encodeURIComponent(recordId) + '/complete', 'POST', {});
      recordBlob = null;
      recordId = null;
      recordHistoryId = null;
      recordChunks = [];
      setRecordState('published');
      if (window.ArchiveUI && cb.onArchivePublished) cb.onArchivePublished();
    } catch (error) {
      console.warn('Lecture archive upload failed:', error && error.message);
      setRecordState(error && error.message === 'archive_storage_unavailable' ? 'storage' : 'retry');
    } finally {
      recordUploadBusy = false;
      updateRecordingButtons();
    }
  }

  function retryPendingRecording() {
    if (recordBlob && recordHistoryId) uploadRecording(recordHistoryId);
  }

  async function endLecture() {
    if (!socket || !confirm(t('end_confirm'))) return;
    const endButton = $('rc-end');
    if (endButton) endButton.disabled = true;
    if (mediaRecorder && mediaRecorder.state !== 'inactive') await stopRecording();
    if (socket) socket.emit('end-lecture');
  }

  function shareResourceFallback() {
    const url = window.prompt(t('share_link_prompt'));
    if (url === null) return;
    let parsed;
    try { parsed = new URL(url.trim()); } catch (e) {}
    if (!parsed || !['http:', 'https:'].includes(parsed.protocol)) {
      ZUJ.toast(t('share_link_invalid'), { info: true, ms: 5000 });
      return;
    }
    if (socket) socket.emit('share-resource', { url: parsed.href });
    ZUJ.toast(t('resource_shared'), { info: true, ms: 3000 });
  }

  async function switchAudioOutput() {
    const video = $('rc-main');
    if (!video || typeof video.setSinkId !== 'function') {
      ZUJ.toast(t('output_unsupported'), { info: true, ms: 5000 });
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
      ZUJ.toast(t('output_unsupported'), { info: true, ms: 5000 });
      return;
    }
    try {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
      if (devices.length < 2) {
        ZUJ.toast(t('output_single'), { info: true, ms: 4000 });
        return;
      }
      const current = video.sinkId || '';
      const currentIndex = devices.findIndex((d) => d.deviceId === current || (!current && d.deviceId === 'default'));
      outputDeviceIndex = (currentIndex + 1) % devices.length;
      const next = devices[outputDeviceIndex];
      await video.setSinkId(next.deviceId);
      const label = next.label || t(next.deviceId === 'default' ? 'speaker_default' : 'audio_output');
      $('rc-audio-out').textContent = t('audio_output') + ': ' + label;
    } catch (error) {
      console.warn('Audio output selection failed:', error && error.name);
      ZUJ.toast(t('output_failed'), { info: true, ms: 5000 });
    }
  }

  function toggleFullscreen() {
    const player = $('rc-player');
    if (document.fullscreenElement === player || fullscreenFallback) {
      if (document.fullscreenElement && document.exitFullscreen) {
        try { Promise.resolve(document.exitFullscreen()).catch(() => {}); } catch (e) {}
      }
      player.classList.remove('rc-fullscreen-fallback');
      document.body.classList.remove('rc-fullscreen-open');
      fullscreenFallback = false;
      $('rc-fullscreen').textContent = t('fullscreen');
      return;
    }
    if (player.requestFullscreen) {
      let request;
      try { request = player.requestFullscreen(); } catch (e) {}
      Promise.resolve(request).then(() => {
        $('rc-fullscreen').textContent = t('exit_fullscreen');
      }).catch(() => {
        fullscreenFallback = true;
        player.classList.add('rc-fullscreen-fallback');
        document.body.classList.add('rc-fullscreen-open');
        $('rc-fullscreen').textContent = t('exit_fullscreen');
      });
    } else {
      // iOS Safari does not consistently support fullscreen on arbitrary containers.
      fullscreenFallback = true;
      player.classList.add('rc-fullscreen-fallback');
      document.body.classList.add('rc-fullscreen-open');
      $('rc-fullscreen').textContent = t('exit_fullscreen');
    }
  }
  function onFullscreenChange() {
    const activeFullscreen = document.fullscreenElement === $('rc-player');
    if (!activeFullscreen && !fullscreenFallback) $('rc-fullscreen').textContent = t('fullscreen');
    else $('rc-fullscreen').textContent = t('exit_fullscreen');
    resizeAnnotationCanvas();
  }
  function onFullscreenKey(event) {
    if (event.key === 'Escape' && fullscreenFallback) {
      fullscreenFallback = false;
      $('rc-player').classList.remove('rc-fullscreen-fallback');
      document.body.classList.remove('rc-fullscreen-open');
      $('rc-fullscreen').textContent = t('fullscreen');
    }
  }
  function revealOverlay() {
    const overlay = $('rc-overlay');
    if (!overlay) return;
    overlay.classList.remove('opacity-0');
    clearTimeout(hideOverlayTimer);
    if (document.fullscreenElement === $('rc-player') || fullscreenFallback) {
      hideOverlayTimer = setTimeout(() => {
        if (!annotationEnabled && !overlay.matches(':focus-within')) overlay.classList.add('opacity-0');
      }, 4500);
    }
  }

  function updateAnnotationControls() {
    const canvas = $('rc-annotation'), button = $('rc-annotate');
    if (!canvas || !button) return;
    button.title = t(annotationEnabled ? 'annotation_on' : 'annotation');
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',String(annotationEnabled && !annotationErasing));
    button.className = 'rc-btn rc-mini ' + (annotationEnabled && !annotationErasing ? 'rc-amber' : 'rc-dark');
    const eraser=$('rc-eraser');
    eraser.classList.toggle('rc-amber',annotationEnabled&&annotationErasing);
    eraser.setAttribute('aria-pressed',String(annotationErasing));
    canvas.style.pointerEvents = role === 'teacher' && annotationEnabled ? 'auto' : 'none';
    canvas.style.cursor = role === 'teacher' && annotationEnabled ? (annotationErasing ? 'cell' : 'crosshair') : 'default';
    if (annotationEnabled) revealOverlay();
  }
  function toggleAnnotation() {
    if (role !== 'teacher') return;
    if (annotationEnabled && !annotationErasing) annotationEnabled = false;
    else { annotationEnabled = true; annotationErasing = false; }
    if (!annotationEnabled) annotationErasing = false;
    updateAnnotationControls();
    refreshButtons();
  }
  function toggleEraser() {
    if (role !== 'teacher') return;
    annotationEnabled = true;
    annotationErasing = !annotationErasing;
    updateAnnotationControls();
    refreshButtons();
  }
  function resizeAnnotationCanvas() {
    const canvas = $('rc-annotation');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawAnnotations();
  }
  function drawAnnotations() {
    const canvas = $('rc-annotation');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!canvas.width || !canvas.height) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    annotationSegments.forEach((segment) => {
      ctx.globalCompositeOperation = segment.color === '#000000' ? 'destination-out' : 'source-over';
      ctx.beginPath();
      ctx.moveTo(segment.x1 * rect.width, segment.y1 * rect.height);
      ctx.lineTo(segment.x2 * rect.width, segment.y2 * rect.height);
      ctx.strokeStyle = segment.color || '#f04438';
      ctx.lineWidth = (segment.width || 0.004) * Math.min(rect.width, rect.height);
      ctx.lineCap = 'round';
      ctx.stroke();
    });
  }
  let annotationPointer = null;
  function canvasPoint(event) {
    const rect = $('rc-annotation').getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  }
  function startAnnotation(event) {
    if (role !== 'teacher' || !annotationEnabled || !socket) return;
    event.preventDefault();
    annotationPointer = { ...canvasPoint(event) };
    $('rc-annotation').setPointerCapture(event.pointerId);
  }
  function moveAnnotation(event) {
    if (annotationPointer === null || !annotationEnabled) return;
    const point = canvasPoint(event);
    const segment = {
      type: 'stroke', x1: annotationPointer.x, y1: annotationPointer.y,
      x2: point.x, y2: point.y, color: annotationErasing ? '#000000' : annotationColor,
      width: annotationErasing ? Math.max(0.015, annotationWidth) : annotationWidth,
    };
    annotationPointer = point;
    addAnnotationSegment(segment);
    if (socket) socket.emit('annotation', segment);
  }
  function stopAnnotation(event) {
    if (event && $('rc-annotation').hasPointerCapture(event.pointerId)) $('rc-annotation').releasePointerCapture(event.pointerId);
    annotationPointer = null;
  }
  function addAnnotationSegment(segment) {
    annotationSegments.push(segment);
    if (annotationSegments.length > 1500) annotationSegments.splice(0, annotationSegments.length - 1500);
    drawAnnotations();
  }
  function clearAnnotations() {
    annotationSegments = [];
    drawAnnotations();
    if (socket && role === 'teacher') socket.emit('annotation', { type: 'clear' });
  }

  function qualityState(label, color) {
    $('rc-quality-dot').className = 'w-2 h-2 rounded-full ' + color;
    $('rc-quality-text').textContent = label;
  }
  async function updateConnectionQuality() {
    const peers = Object.values(pcs);
    if (!peers.length) return qualityState(t('quality_connecting'), 'bg-gray-400');
    const values = await Promise.all(peers.map(async (pc) => {
      try {
        const stats = await pc.getStats();
        let rtt = null, loss = 0;
        stats.forEach((row) => {
          if (row.type === 'candidate-pair' && (row.selected || (row.nominated && row.state === 'succeeded'))) {
            if (typeof row.currentRoundTripTime === 'number') rtt = row.currentRoundTripTime * 1000;
          }
          if (row.type === 'remote-inbound-rtp' && typeof row.fractionLost === 'number') loss = Math.max(loss, row.fractionLost);
        });
        return { rtt, loss, state: pc.connectionState };
      } catch (e) { return { rtt: null, loss: 0, state: pc.connectionState }; }
    }));
    const connected = values.filter((v) => v.state === 'connected' || v.state === 'completed');
    if (!connected.length) {
      const connecting = values.some((v) => v.state === 'new' || v.state === 'connecting');
      return qualityState(t(connecting ? 'quality_connecting' : 'quality_poor'), connecting ? 'bg-gray-400' : 'bg-red-500');
    }
    const rtts = connected.map((v) => v.rtt).filter((n) => n !== null);
    const rtt = rtts.length ? Math.max(...rtts) : null;
    const loss = Math.max(...connected.map((v) => v.loss));
    const ms = rtt === null ? '—' : Math.round(rtt) + ' ms';
    if ((rtt !== null && rtt > 600) || loss > 0.1) qualityState(t('quality_poor') + ' · ' + ms, 'bg-red-500');
    else if ((rtt !== null && rtt > 250) || loss > 0.03) qualityState(t('quality_fair') + ' · ' + ms, 'bg-amber-400');
    else qualityState(t('quality_good') + ' · ' + ms, 'bg-green-500');
  }
  function startQualityMonitor() {
    clearInterval(qualityTimer);
    updateConnectionQuality();
    qualityTimer = setInterval(updateConnectionQuality, 2500);
  }

  function buildControls() {
    $('rc-controls').innerHTML = '';
    btn('rc-mic', 'rc-off', toggleMic);
    btn('rc-cam', 'rc-off', toggleCam);
    if (role === 'teacher') {
      btn('rc-record-auth', 'rc-off', openRecordingIdentity).textContent = t('archive_verify');
      btn('rc-record', 'rc-red', toggleRecording).textContent = t('record_start');
      btn('rc-chapter', 'rc-off', addManualChapter).textContent = t('record_add_chapter');
      btn('rc-share', 'rc-off', toggleShare);
      btn('rc-muteall', 'rc-red', () => { socket.emit('mute-all'); ZUJ.toast(t('toast_muted_all'), { info: true, ms: 2500 }); }).textContent = t('mute_all');
      btn('rc-unmuteall', 'rc-green', () => { socket.emit('unmute-all'); ZUJ.toast(t('toast_unmuted_all'), { info: true, ms: 2500 }); }).textContent = t('unmute_all');
      btn('rc-end', 'rc-red', endLecture).textContent = t('end_stream');
    } else {
      btn('rc-hand', 'rc-off', () => { handUp = !handUp; socket.emit('raise-hand', handUp); refreshButtons(); });
    }
    refreshButtons();
    updateRecordingIdentityButton();
  }

  /* ------------------------------------------------------------------ */
  /* WebRTC (teacher is the hub and the preferred offerer)                */
  /* ------------------------------------------------------------------ */
  function signal(to, data) { socket.emit('signal', { to, data }); }

  function makePC(peerId, replaceExisting) {
    if (pcs[peerId] && !replaceExisting) return pcs[peerId];
    if (pcs[peerId]) dropPeer(peerId);
    const pc = new RTCPeerConnection(ICE);
    pcs[peerId] = pc;
    pc.peerId = peerId;
    pc.pendingCandidates = [];
    pc.remoteStream = new MediaStream();
    pc.renegotiateRequested = false;
    pc.onicecandidate = (e) => { if (e.candidate) signal(peerId, { candidate: e.candidate }); };
    pc.ontrack = (e) => {
      if (!pc.remoteStream.getTracks().some((track) => track.id === e.track.id)) pc.remoteStream.addTrack(e.track);
      onRemoteStream(peerId, pc.remoteStream);
    };
    pc.onconnectionstatechange = updateConnectionQuality;
    pc.onsignalingstatechange = () => {
      if (role === 'teacher' && pc.signalingState === 'stable' && pc.pendingRenegotiate) {
        pc.pendingRenegotiate = false;
        renegotiate(pc);
      }
    };
    return pc;
  }

  async function connectToStudent(id, name) {
    try {
      const pc = makePC(id, true);
      pc.studentName = name;
      for (const kind of ['audio', 'video']) {
        const tr = pc.addTransceiver(kind, { direction: 'sendrecv' });
        const tk = track(kind);
        if (tk) await tr.sender.replaceTrack(tk);
      }
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      signal(id, { sdp: pc.localDescription });
      startQualityMonitor();
    } catch (error) {
      console.warn('Could not connect to student:', error);
      dropPeer(id);
    }
  }

  async function answerOffer(from, sdp) {
    const pc = makePC(from);
    await pc.setRemoteDescription(sdp);
    pc.renegotiateRequested = false;
    await flushIceCandidates(pc);
    pc.getTransceivers().forEach((tr) => {
      const kind = tr.receiver.track && tr.receiver.track.kind;
      if (!kind) return;
      const lt = localStream && localStream.getTracks().find((x) => x.kind === kind);
      tr.direction = lt ? 'sendrecv' : 'recvonly';
      if (lt) tr.sender.replaceTrack(lt).catch((e) => console.warn('Local track attach failed', e));
    });
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    signal(from, { sdp: pc.localDescription });
    startQualityMonitor();
  }

  async function flushIceCandidates(pc) {
    const queued = pc.pendingCandidates.splice(0);
    for (const candidate of queued) {
      try { await pc.addIceCandidate(candidate); } catch (e) { console.warn('ICE candidate rejected', e); }
    }
  }

  async function addIceCandidate(pc, candidate) {
    if (!pc.remoteDescription) {
      pc.pendingCandidates.push(candidate);
      return;
    }
    await pc.addIceCandidate(candidate);
  }

  async function renegotiate(pc) {
    if (!pc) return;
    if (role === 'student') {
      if (socket && pc.remoteDescription && !pc.renegotiateRequested) {
        pc.renegotiateRequested = true;
        socket.emit('renegotiate-request');
      }
      return;
    }
    if (pc.signalingState !== 'stable' || pc.makingOffer) {
      pc.pendingRenegotiate = true;
      return;
    }
    try {
      pc.makingOffer = true;
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      signal(pc.peerId, { sdp: pc.localDescription });
    } catch (error) {
      console.warn('Renegotiation failed:', error);
    } finally {
      pc.makingOffer = false;
    }
  }

  function onRemoteStream(peerId, stream) {
    if (role === 'student') {
      $('rc-main').srcObject = stream;
      $('rc-wait').classList.add('hidden');
      $('rc-label').textContent = t('teacher_stream');
      playMedia($('rc-main'));
      return;
    }
    if (recordAudioContext) addRecordingAudioStream(stream);
    let audio = document.getElementById('audio-' + peerId);
    if (!audio) {
      audio = document.createElement('audio');
      audio.id = 'audio-' + peerId;
      audio.autoplay = true;
      audio.playsInline = true;
      audio.className = 'rc-peer-audio absolute w-px h-px overflow-hidden opacity-0 pointer-events-none';
      $('card-stream').appendChild(audio);
    }
    audio.srcObject = new MediaStream(stream.getAudioTracks());
    if (stream.getAudioTracks().length) playMedia(audio);

    if (!stream.getVideoTracks().length) return;
    let tile = document.getElementById('tile-' + peerId);
    if (!tile) {
      tile = document.createElement('div');
      tile.id = 'tile-' + peerId;
      tile.className = 'relative bg-slate-900 rounded-lg overflow-hidden aspect-video';
      const v = document.createElement('video'); v.autoplay = true; v.playsInline = true; v.className = 'w-full h-full object-cover';
      const nm = document.createElement('div'); nm.className = 'absolute bottom-0 inset-x-0 bg-black/55 text-white text-[11px] px-1 truncate';
      nm.textContent = (pcs[peerId] && pcs[peerId].studentName) || '';
      tile.append(v, nm);
      tile.style.display = 'none';
      $('rc-cams').appendChild(tile);
    }
    const v = tile.querySelector('video');
    v.srcObject = new MediaStream(stream.getVideoTracks());
    playMedia(v);
    $('rc-camwrap').classList.remove('hidden');
    applyTileVisibility();
  }
  function playMedia(element) {
    if (!element || !element.play) return;
    element.play().catch(() => {
      let enable = $('rc-enable-audio');
      if (!enable) {
        enable = btn('rc-enable-audio', 'rc-amber', async () => {
          const media = [$('rc-main'), ...document.querySelectorAll('.rc-peer-audio')];
          await Promise.all(media.filter(Boolean).map((el) => el.play().catch(() => {})));
          enable.remove();
        });
      }
      enable.textContent = t('enable_audio');
    });
  }
  function applyTileVisibility() {
    if (!lastRoster) return;
    lastRoster.students.forEach((s) => {
      const tile = s.id && document.getElementById('tile-' + s.id);
      if (tile) tile.style.display = s.cam && s.online ? '' : 'none';
    });
  }
  function dropPeer(id) {
    if (pcs[id]) { try { pcs[id].close(); } catch (e) {} delete pcs[id]; }
    const tile = document.getElementById('tile-' + id); if (tile) tile.remove();
    const audio = document.getElementById('audio-' + id); if (audio) { audio.srcObject = null; audio.remove(); }
    updateConnectionQuality();
  }

  /* ------------------------------------------------------------------ */
  /* Chat                                                                */
  /* ------------------------------------------------------------------ */
  function addChat(m) {
    const d = document.createElement('div');
    if (m.system) { d.className = 'text-center text-xs text-gray-400'; d.textContent = m.text; }
    else {
      const mine = m.name === user.name && m.role === user.role;
      d.className = 'rounded-lg px-3 py-2 ' + (m.role === 'teacher' ? 'bg-green-100 border border-green-300' : mine ? 'bg-green-50' : 'bg-gray-100');
      const h = document.createElement('div'); h.className = 'text-xs font-bold text-green-700';
      h.textContent = (m.role === 'teacher' ? '👨‍🏫 ' : '') + m.name;
      const b = document.createElement('div'); b.className = 'break-words'; b.textContent = m.text;
      d.append(h, b);
    }
    const log = $('rc-chatlog'); log.appendChild(d); log.scrollTop = log.scrollHeight;
  }

  /* ------------------------------------------------------------------ */
  /* Participants (student view) / roster with stats (teacher view)      */
  /* ------------------------------------------------------------------ */
  function renderParticipants(p) {
    $('rc-countnum').textContent = p.count;
    $('rc-count').classList.remove('hidden');
    if (role !== 'student') return;
    $('rc-countline').textContent = p.count + ' ' + t('attendees');
    const box = $('rc-people'); box.innerHTML = '';
    p.list.forEach((x) => {
      const row = document.createElement('div');
      row.className = 'flex items-center gap-2 p-2 rounded-lg border ' + (x.hand ? 'border-amber-400 bg-amber-50' : 'border-gray-200') + (x.online ? '' : ' opacity-50');
      row.appendChild(ZUJ.avatarEl(x.name, x.avatar, 32));
      const nm = document.createElement('div'); nm.className = 'flex-1 min-w-0';
      const n1 = document.createElement('div'); n1.className = 'font-bold truncate'; n1.textContent = x.name;
      nm.appendChild(n1);
      if (x.role === 'teacher') {
        const bd = document.createElement('span'); bd.className = 'text-[10px] bg-green-700 text-white px-1.5 py-0.5 rounded-full'; bd.textContent = t('role_badge_teacher');
        nm.appendChild(bd);
      }
      row.appendChild(nm);
      const st = document.createElement('div'); st.className = 'text-sm whitespace-nowrap';
      st.textContent = x.role === 'teacher' ? (x.online ? '🟢' : '⚪') : (x.hand ? '✋ ' : '') + (x.mic ? '🎤' : '🔇') + (x.cam ? '📷' : '🚫');
      row.appendChild(st);
      box.appendChild(row);
    });
  }

  function renderRoster(r) {
    lastRoster = r;
    $('rc-timer').classList.remove('hidden');
    $('rc-timer').textContent = '⏱ ' + t('lecture_time') + ' ' + ZUJ.fmtDur(r.elapsedSec);
    const online = r.students.filter((s) => s.online).length;
    $('rc-countline').textContent = t('count_line', { online, total: r.students.length });
    const box = $('rc-people'); box.innerHTML = '';
    if (!r.students.length) {
      const e = document.createElement('div'); e.className = 'text-center text-gray-400 text-xs p-4'; e.textContent = t('no_students'); box.appendChild(e);
      return;
    }
    r.students.slice().sort((a, b) => (b.hand - a.hand) || (b.online - a.online) || a.name.localeCompare(b.name)).forEach((s) => {
      const row = document.createElement('div');
      row.className = 'border rounded-lg p-2 ' + (s.hand ? 'border-amber-400 bg-amber-50' : 'border-gray-200') + (s.online ? '' : ' opacity-70');

      const top = document.createElement('div'); top.className = 'flex items-center gap-2';
      top.appendChild(ZUJ.avatarEl(s.name, s.avatar, 32));
      const nm = document.createElement('div'); nm.className = 'flex-1 min-w-0';
      const n1 = document.createElement('div'); n1.className = 'font-bold truncate'; n1.textContent = (s.hand ? '✋ ' : '') + s.name;
      const n2 = document.createElement('div'); n2.className = 'text-[11px] text-gray-400 truncate'; n2.dir = 'ltr'; n2.textContent = s.email;
      nm.append(n1, n2);
      const st = document.createElement('div'); st.className = 'text-xs whitespace-nowrap';
      st.textContent = s.online ? ((s.mic ? '🎤' : '🔇') + (s.cam ? '📷' : '🚫') + ' 🟢') : '⚪ ' + t('offline');
      top.append(nm, st); row.appendChild(top);

      const bar = document.createElement('div'); bar.className = 'mt-2 h-2 bg-gray-200 rounded-full overflow-hidden';
      const fill = document.createElement('div');
      fill.className = 'h-full ' + (s.percent >= 75 ? 'bg-green-600' : s.percent >= 50 ? 'bg-amber-500' : 'bg-red-500');
      fill.style.width = s.percent + '%'; bar.appendChild(fill); row.appendChild(bar);

      const info2 = document.createElement('div'); info2.className = 'mt-1 text-xs text-gray-600 flex flex-wrap gap-x-3';
      info2.textContent = s.percent + '% · ' + ZUJ.fmtDur(s.presentSec) + ' · ✋ ' + s.handRaises + ' · 💬 ' + s.chats;
      row.appendChild(info2);

      if (s.online) {
        const acts = document.createElement('div'); acts.className = 'mt-2 flex flex-wrap gap-1';
        const mb = document.createElement('button');
        mb.className = 'rc-btn rc-mini ' + (s.locked ? 'rc-green' : 'rc-off');
        mb.textContent = t(s.locked ? 'allow_mic' : 'mute');
        mb.onclick = () => socket.emit('mute-student', { id: s.id, mute: !s.locked });
        acts.appendChild(mb);
        if (s.hand) {
          const lb = document.createElement('button'); lb.className = 'rc-btn rc-mini rc-off'; lb.textContent = t('lower_hand_btn');
          lb.onclick = () => socket.emit('lower-hand', s.id); acts.appendChild(lb);
        }
        const kb = document.createElement('button'); kb.className = 'rc-btn rc-mini rc-red'; kb.textContent = t('kick');
        kb.onclick = () => { if (confirm(t('kick_confirm', { name: s.name }))) socket.emit('kick', s.id); };
        acts.appendChild(kb);
        row.appendChild(acts);
      }
      box.appendChild(row);
    });
    applyTileVisibility();
  }

  function exportLiveCSV() {
    if (!lastRoster || !lastRoster.students.length) return ZUJ.toast(t('no_data'), { info: true, ms: 2500 });
    const rows = [[t('th_student'), t('uni_email'), t('status_label'), t('minutes'), t('th_present'), t('th_attendance'), t('th_hands'), t('th_chats')]];
    lastRoster.students.forEach((s) => rows.push([
      s.name, s.email, s.online ? '✓' : t('offline'),
      (s.presentSec / 60).toFixed(1), ZUJ.fmtDur(s.presentSec), s.percent, s.handRaises, s.chats,
    ]));
    ZUJ.downloadCSV('attendance-live-' + (info ? info.code : 'room') + '-' + new Date().toISOString().slice(0, 10) + '.csv', rows);
  }

  function beep() {
    try {
      const c = new (window.AudioContext || window.webkitAudioContext)();
      const o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.15;
      o.start(); setTimeout(() => { o.stop(); c.close(); }, 250);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* Socket                                                              */
  /* ------------------------------------------------------------------ */
  function bindSocket(code, firstAck) {
    let joined = false;

    function doJoin() {
      socket.emit('join', { token: ZUJ.token(), code }, (res) => {
        if (!res || !res.ok) {
          if (!joined) { const err = res || { error: 'generic' }; cleanup(); firstAck(err); }
          else { cleanup(); block(ZUJ.errText(res)); cb.onLeave && cb.onLeave('error'); }
          return;
        }
        info = res; muteLock = !!res.locked || !!res.muteLock;
        if (courseFileHub) courseFileHub.setCourse(res);
        $('rc-meta').textContent = res.subject + (res.section ? ' · ' + t('section_word') + ' ' + res.section : '') + ' · ' + res.code;
        $('rc-chatin').disabled = false;
        if (!joined) {
          joined = true;
          buildControls();
          addChat({ system: true, text: t('welcome_room') + ' ' + res.subject });
          if (role === 'teacher') {
            setWait(t('stream_teacher_live'));
            if (localStream) {
              $('rc-self').srcObject = localStream; $('rc-self').classList.remove('hidden');
              $('rc-main').srcObject = localStream; $('rc-main').muted = true;
              $('rc-wait').classList.add('hidden');
            }
            $('rc-label').textContent = t('preview');
          } else {
            setWait(t(res.teacher ? 'stream_teacher_ready' : 'stream_wait_teacher'));
            if (res.teacher) teacherId = res.teacher.id;
          }
          firstAck({ ok: true, info: res });
        }
        sendMediaState();
      });
    }

    socket.on('connect', doJoin);
    socket.on('disconnect', () => { if (!ended && active) setWait(t('stream_reconnecting')); });

    socket.on('signal', async ({ from, data }) => {
      try {
        if (data.sdp) {
          if (data.sdp.type === 'offer') {
            if (role === 'student') teacherId = from;
            await answerOffer(from, data.sdp);
          } else if (data.sdp.type === 'answer' && pcs[from]) {
            await pcs[from].setRemoteDescription(data.sdp);
            await flushIceCandidates(pcs[from]);
            startQualityMonitor();
          }
        } else if (data.candidate) {
          const pc = pcs[from] || makePC(from);
          await addIceCandidate(pc, data.candidate);
        }
      } catch (e) { console.warn('signal error', e); }
    });

    socket.on('participants', renderParticipants);
    socket.on('roster', renderRoster);
    socket.on('student-joined', ({ id, name }) => { if (role === 'teacher') connectToStudent(id, name); });
    socket.on('renegotiate-student', ({ id }) => { if (role === 'teacher' && pcs[id]) renegotiate(pcs[id]); });
    socket.on('student-left', ({ id }) => dropPeer(id));
    socket.on('chat', addChat);
    socket.on('system-msg', (m) => addChat({ system: true, text: t('sys_' + m.key, { name: m.name }) }));
    socket.on('shared-resource', ({ url }) => {
      try {
        const parsed = new URL(url);
        if (!['http:', 'https:'].includes(parsed.protocol)) return;
        ZUJ.toast(t('resource_shared'), {
          ms: 15000,
          actions: [{ label: t('open_resource'), fn: () => window.open(parsed.href, '_blank', 'noopener,noreferrer') }],
        });
      } catch (e) {}
    });
    socket.on('annotation', (segment) => {
      if (role !== 'student' || !segment) return;
      if (segment.type === 'clear') {
        annotationSegments = [];
        drawAnnotations();
      } else if (segment.type === 'stroke' && [segment.x1,segment.y1,segment.x2,segment.y2,segment.width].every(Number.isFinite) &&
          [segment.x1,segment.y1,segment.x2,segment.y2].every((n)=>n>=0&&n<=1) &&
          typeof segment.color === 'string' && /^#[0-9a-f]{6}$/i.test(segment.color)) {
        addAnnotationSegment(segment);
      }
    });

    socket.on('hand-raised', ({ id, name }) => {
      beep();
      ZUJ.toast(t('hand_popup', { name }), { ms: 15000, actions: [{ label: t('done'), fn: () => socket.emit('lower-hand', id) }] });
    });
    socket.on('hand-lowered', () => { handUp = false; refreshButtons(); });
    socket.on('teacher-hand', ({ up }) => {
      if (role === 'student') ZUJ.toast(t(up ? 'teacher_raised_hand' : 'teacher_lowered_hand'), { info: true, ms: 2500 });
    });

    socket.on('lock-state', ({ locked, forceOff }) => {
      muteLock = !!locked;
      if (forceOff) {
        micOn = false; applyTrackStates(); sendMediaState();
        ZUJ.toast(t('toast_you_muted'), { info: true });
      } else if (!locked) ZUJ.toast(t('toast_you_allowed'), { info: true });
      refreshButtons();
    });

    socket.on('teacher-ready', ({ id }) => { if (role === 'student') { teacherId = id; if (!$('rc-main').srcObject) setWait(t('stream_teacher_ready')); } });
    socket.on('teacher-left', () => {
      if (role !== 'student') return;
      if (teacherId) dropPeer(teacherId);
      $('rc-main').srcObject = null; setWait(t('stream_teacher_away')); $('rc-label').textContent = '';
    });

    socket.on('kicked', () => { ended = true; cleanup(); block(t('kicked_msg')); cb.onLeave && cb.onLeave('kicked'); });
    socket.on('replaced', () => { ended = true; cleanup(); block(t('replaced_msg')); cb.onLeave && cb.onLeave('replaced'); });
    socket.on('lecture-ended', () => { ended = true; cleanup(); block(t('ended_msg')); cb.onLeave && cb.onLeave('ended'); });
    socket.on('lecture-saved', async ({ id, summary }) => {
      ended = true;
      if (mediaRecorder && mediaRecorder.state !== 'inactive') await stopRecording();
      cleanup();
      if (id && recordBlob) await uploadRecording(id);
      cb.onSaved && cb.onSaved(id, summary);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */
  function cleanup() {
    active = false;
    if (courseFileHub) courseFileHub.clear();
    clearInterval(qualityTimer); qualityTimer = null;
    clearTimeout(hideOverlayTimer); hideOverlayTimer = null;
    Object.keys(pcs).forEach(dropPeer);
    [localStream, screenStream].forEach((s) => s && s.getTracks().forEach((x) => x.stop()));
    localStream = null; screenStream = null;
    micOn = camOn = muteLock = handUp = sharing = false;
    annotationEnabled = false; annotationPointer = null; annotationSegments = [];
    fullscreenFallback = false;
    $('rc-player').classList.remove('rc-fullscreen-fallback');
    document.body.classList.remove('rc-fullscreen-open');
    if (document.fullscreenElement === $('rc-player') && document.exitFullscreen) {
      try { Promise.resolve(document.exitFullscreen()).catch(() => {}); } catch (e) {}
    }
    teacherId = null; info = null;
    if (socket) { socket.removeAllListeners(); socket.disconnect(); socket = null; }
    $('rc-main').muted = false;
    setIdle();
  }

  async function join(code) {
    if (active) cleanup();
    active = true; ended = false;
    setWait(t('stream_connecting'));
    localStream = await getMedia();
    applyTrackStates();
    return new Promise((resolve) => {
      socket = io();
      bindSocket(code, resolve);
    });
  }

  function leave() {
    if (!active) return;
    ended = true; cleanup();
    cb.onLeave && cb.onLeave('left');
  }

  return { mount, join, leave, isActive: () => active, info: () => info };
})();
