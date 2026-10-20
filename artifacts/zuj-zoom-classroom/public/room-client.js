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
        <div class="relative bg-slate-900 rounded-lg overflow-hidden aspect-video">
          <video id="rc-main" autoplay playsinline class="w-full h-full object-contain bg-slate-900"></video>
          <div id="rc-wait" class="absolute inset-0 flex items-center justify-center text-white text-center p-4 bg-slate-900/85 text-sm"><span id="rc-waittext"></span></div>
          <div id="rc-count" class="hidden absolute top-2 end-2 bg-black/65 text-white text-xs font-bold rounded-full px-3 py-1" title="${ZUJ.esc(t('attendees'))}">👥 <span id="rc-countnum">0</span></div>
          <div id="rc-timer" class="hidden absolute top-2 start-2 bg-black/65 text-white text-xs rounded-full px-3 py-1"></div>
          <div id="rc-label" class="absolute bottom-2 end-2 bg-black/55 text-white text-xs rounded px-2 py-1"></div>
          <video id="rc-self" autoplay muted playsinline class="hidden absolute bottom-2 start-2 w-24 sm:w-36 aspect-video rounded-lg border-2 border-white object-cover bg-slate-800"></video>
        </div>
        <div id="rc-controls" class="flex flex-wrap gap-2"></div>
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
        .rc-mini{padding:.2rem .5rem;font-size:.72rem}`;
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
    setIdle();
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
    $('rc-camwrap').classList.add('hidden'); $('rc-cams').innerHTML = '';
    $('rc-chatlog').innerHTML = ''; $('rc-chatin').disabled = true;
    $('rc-people').innerHTML = ''; $('rc-countline').textContent = '';
    lastRoster = null;
  }

  /* ------------------------------------------------------------------ */
  /* Local media + controls                                              */
  /* ------------------------------------------------------------------ */
  async function getMedia() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return null;
    const tries = [{ audio: true, video: true }, { audio: true }, { video: true }];
    for (const c of tries) {
      try { return await navigator.mediaDevices.getUserMedia(c); } catch (e) {}
    }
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
    const mic = $('rc-mic'), cam = $('rc-cam');
    if (mic) {
      mic.textContent = t(micOn ? 'mic_on' : 'mic_off');
      mic.className = 'rc-btn ' + (micOn ? 'rc-green' : 'rc-off');
      mic.disabled = !localStream || !localStream.getAudioTracks().length;
    }
    if (cam) {
      cam.textContent = t(camOn ? 'cam_on' : 'cam_off');
      cam.className = 'rc-btn ' + (camOn ? 'rc-green' : 'rc-off');
      cam.disabled = !localStream || !localStream.getVideoTracks().length;
    }
    const hand = $('rc-hand');
    if (hand) { hand.textContent = t(handUp ? 'lower_hand' : 'raise_hand'); hand.className = 'rc-btn ' + (handUp ? 'rc-amber' : 'rc-off'); }
    const sh = $('rc-share');
    if (sh) { sh.textContent = t(sharing ? 'stop_share' : 'share_screen'); sh.className = 'rc-btn ' + (sharing ? 'rc-red' : 'rc-off'); }
  }

  function toggleMic() {
    if (role === 'student' && muteLock && !micOn) return ZUJ.toast(t('muted_by_teacher'), { info: true, ms: 3000 });
    micOn = !micOn; applyTrackStates(); refreshButtons(); sendMediaState();
  }
  function toggleCam() { camOn = !camOn; applyTrackStates(); refreshButtons(); sendMediaState(); }

  async function toggleShare() {
    if (!sharing) {
      try { screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true }); } catch (e) { return; }
      sharing = true;
      screenStream.getVideoTracks()[0].onended = () => { if (sharing) toggleShare(); };
      $('rc-main').srcObject = screenStream;
    } else {
      sharing = false;
      if (screenStream) screenStream.getTracks().forEach((x) => x.stop());
      screenStream = null;
      $('rc-main').srcObject = localStream;
    }
    Object.values(pcs).forEach((pc) => {
      const tr = pc.getTransceivers().find((x) => x.receiver.track && x.receiver.track.kind === 'video');
      if (tr) tr.sender.replaceTrack(track('video'));
    });
    refreshButtons();
  }

  function buildControls() {
    $('rc-controls').innerHTML = '';
    btn('rc-mic', 'rc-off', toggleMic);
    btn('rc-cam', 'rc-off', toggleCam);
    if (role === 'teacher') {
      btn('rc-share', 'rc-off', toggleShare);
      btn('rc-muteall', 'rc-red', () => { socket.emit('mute-all'); ZUJ.toast(t('toast_muted_all'), { info: true, ms: 2500 }); }).textContent = t('mute_all');
      btn('rc-unmuteall', 'rc-green', () => { socket.emit('unmute-all'); ZUJ.toast(t('toast_unmuted_all'), { info: true, ms: 2500 }); }).textContent = t('unmute_all');
      btn('rc-end', 'rc-red', () => { if (confirm(t('end_confirm'))) socket.emit('end-lecture'); }).textContent = t('end_stream');
    } else {
      btn('rc-hand', 'rc-off', () => { handUp = !handUp; socket.emit('raise-hand', handUp); refreshButtons(); });
    }
    refreshButtons();
  }

  /* ------------------------------------------------------------------ */
  /* WebRTC (teacher is the hub; teacher always initiates)               */
  /* ------------------------------------------------------------------ */
  function signal(to, data) { socket.emit('signal', { to, data }); }

  function makePC(peerId) {
    if (pcs[peerId]) { try { pcs[peerId].close(); } catch (e) {} }
    const pc = new RTCPeerConnection(ICE);
    pcs[peerId] = pc;
    pc.onicecandidate = (e) => { if (e.candidate) signal(peerId, { candidate: e.candidate }); };
    pc.ontrack = (e) => onRemoteStream(peerId, e.streams[0] || new MediaStream([e.track]));
    return pc;
  }

  async function connectToStudent(id, name) {
    const pc = makePC(id);
    pc.studentName = name;
    ['audio', 'video'].forEach((kind) => {
      const tr = pc.addTransceiver(kind, { direction: 'sendrecv' });
      const tk = track(kind);
      if (tk) tr.sender.replaceTrack(tk);
    });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    signal(id, { sdp: pc.localDescription });
  }

  async function answerTeacher(from, sdp) {
    const pc = makePC(from);
    await pc.setRemoteDescription(sdp);
    pc.getTransceivers().forEach((tr) => {
      const kind = tr.receiver.track.kind;
      const lt = localStream && localStream.getTracks().find((x) => x.kind === kind);
      if (lt) { tr.direction = 'sendrecv'; tr.sender.replaceTrack(lt); }
    });
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    signal(from, { sdp: pc.localDescription });
  }

  function onRemoteStream(peerId, stream) {
    if (role === 'student') {
      $('rc-main').srcObject = stream;
      $('rc-wait').classList.add('hidden');
      $('rc-label').textContent = t('teacher_stream');
      $('rc-main').play().catch(() => {});
      return;
    }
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
    const v = tile.querySelector('video'); v.srcObject = stream; v.play().catch(() => {});
    $('rc-camwrap').classList.remove('hidden');
    applyTileVisibility();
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
          if (data.sdp.type === 'offer' && role === 'student') { teacherId = from; await answerTeacher(from, data.sdp); }
          else if (data.sdp.type === 'answer' && pcs[from]) await pcs[from].setRemoteDescription(data.sdp);
        } else if (data.candidate && pcs[from]) await pcs[from].addIceCandidate(data.candidate);
      } catch (e) { console.warn('signal error', e); }
    });

    socket.on('participants', renderParticipants);
    socket.on('roster', renderRoster);
    socket.on('student-joined', ({ id, name }) => { if (role === 'teacher') connectToStudent(id, name); });
    socket.on('student-left', ({ id }) => dropPeer(id));
    socket.on('chat', addChat);
    socket.on('system-msg', (m) => addChat({ system: true, text: t('sys_' + m.key, { name: m.name }) }));

    socket.on('hand-raised', ({ id, name }) => {
      beep();
      ZUJ.toast(t('hand_popup', { name }), { ms: 15000, actions: [{ label: t('done'), fn: () => socket.emit('lower-hand', id) }] });
    });
    socket.on('hand-lowered', () => { handUp = false; refreshButtons(); });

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
    socket.on('lecture-saved', ({ id, summary }) => { ended = true; cleanup(); cb.onSaved && cb.onSaved(id, summary); });
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */
  function cleanup() {
    active = false;
    Object.keys(pcs).forEach(dropPeer);
    [localStream, screenStream].forEach((s) => s && s.getTracks().forEach((x) => x.stop()));
    localStream = null; screenStream = null;
    micOn = camOn = muteLock = handUp = sharing = false;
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
    if (!localStream) ZUJ.toast(t('no_media'), { info: true });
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
