/* ZUJ Zoom - shared helpers: i18n (AR/EN), session, API, bottom nav + profile sheet */
const ZUJ = {
  lang: (function () { try { return localStorage.getItem('zuj_lang') || 'ar'; } catch (e) { return 'ar'; } })(),

  dict: {
    ar: {
      brand_uni: 'جامعة الزيتونة الأردنية',
      brand_uni_en: 'Al-Zaytoonah University of Jordan',
      login_student: 'تسجيل الدخول كطالب',
      login_teacher: 'تسجيل الدخول كمعلم',
      instant_note: 'دخول فوري بدون رمز تحقق أو بريد تفعيل',
      name_label: 'الاسم الكامل:', name_ph: 'ادخل اسمك الثلاثي',
      email_label: 'البريد الإلكتروني:',
      email_hint_student: 'يشترط البريد الجامعي (@std-zuj.edu.jo)',
      email_hint_teacher: 'بريد المحاضر الرسمي',
      enter_now: 'دخول فوري 🚀',
      other_login_teacher: 'الدخول كمعلم', other_login_student: 'الدخول كطالب',

      err_name_required: 'الرجاء إدخال الاسم الكامل',
      err_email_invalid: 'البريد الإلكتروني غير صالح',
      err_student_domain: 'ممنوع الدخول: يجب استخدام البريد الجامعي للطلاب (@std-zuj.edu.jo)',
      err_teacher_domain: 'البريد الجامعي للطلاب لا يمكن استخدامه للدخول كمعلم',
      err_role_invalid: 'نوع الحساب غير معروف',
      err_unauthorized: 'انتهت الجلسة، الرجاء تسجيل الدخول مجدداً',
      err_forbidden: 'غير مسموح',
      err_code_not_found: 'رمز المحاضرة غير صحيح',
      err_not_your_code: 'هذا الرمز يخص معلماً آخر',
      err_already_live: 'لديك محاضرة جارية بالفعل، أنهِها أولاً',
      err_banned: 'تمت إزالتك من هذه المحاضرة من قبل المعلم',
      err_code_invalid: 'الرمز يجب أن يكون 3-20 حرفاً إنجليزياً صغيراً أو أرقاماً',
      err_code_taken: 'هذا الرمز مستخدم مسبقاً، اختر رمزاً آخر',
      err_subject_required: 'اسم المادة مطلوب',
      err_code_live: 'لا يمكن حذف رمز محاضرته جارية',
      err_photo_invalid: 'الصورة غير صالحة أو كبيرة جداً',
      err_not_found: 'غير موجود',
      err_network: 'تعذر الاتصال بالخادم',
      err_generic: 'حدث خطأ غير متوقع',

      nav_home: 'الرئيسية', nav_history: 'سجل المحاضرات', nav_profile: 'الملف الشخصي', nav_lang: 'English',
      profile_title: 'الملف الشخصي والإعدادات',
      change_photo: 'رفع / تغيير الصورة', remove_photo: 'حذف الصورة',
      language: 'اللغة', logout: 'تسجيل الخروج', close: 'إغلاق',
      uni_email: 'البريد الجامعي', role_student: 'طالب', role_teacher: 'معلم',
      photo_saved: 'تم حفظ الصورة',

      card_join_title: 'الانضمام إلى محاضرة',
      code_label: 'رمز المحاضرة', code_ph: 'مثال: skk7',
      join_btn: 'انضمام', checking: 'جاري التحقق...',
      joined_to: 'أنت منضم إلى', leave_btn: 'مغادرة المحاضرة',

      card_stream: 'البث المباشر للمحاضرة',
      stream_idle_student: 'أدخل رمز المحاضرة للانضمام',
      stream_idle_teacher: 'اختر رمزاً من القائمة واضغط "بدء البث"',
      stream_connecting: 'جاري الاتصال...',
      stream_wait_teacher: 'بانتظار انضمام المعلم...',
      stream_teacher_ready: 'المعلم متصل، جاري تشغيل البث...',
      stream_teacher_away: 'غادر المعلم الغرفة مؤقتاً. بانتظار عودته...',
      stream_teacher_live: 'أنت تبث الآن. فعّل الكاميرا والميكروفون عند الجاهزية.',
      stream_reconnecting: 'انقطع الاتصال، جاري إعادة المحاولة...',
      teacher_stream: 'بث المعلم', preview: 'معاينة',
      mic_on: '🎤 الميكروفون: يعمل', mic_off: '🔇 الميكروفون: مغلق',
      cam_on: '📷 الكاميرا: تعمل', cam_off: '🚫 الكاميرا: مغلقة',
      raise_hand: '✋ رفع اليد', lower_hand: '✋ إنزال اليد',
      share_screen: '🖥️ مشاركة الشاشة', stop_share: '🛑 إيقاف المشاركة',
      fullscreen: '⛶ تكبير الشاشة', exit_fullscreen: 'إغلاق ملء الشاشة',
      audio_output: 'مخرج الصوت', speaker_default: 'السماعة الافتراضية',
      output_unsupported: 'اختيار مخرج الصوت غير مدعوم في هذا المتصفح. استخدم إعدادات الصوت في الجهاز.',
      output_single: 'لا يوجد مخرج صوت إضافي متاح على هذا الجهاز.',
      output_failed: 'تعذر تغيير مخرج الصوت. تحقق من أذونات الجهاز.',
      enable_audio: 'اضغط هنا لتشغيل صوت المحاضرة',
      media_unsupported: 'هذا المتصفح لا يدعم الوصول إلى الكاميرا والميكروفون. استخدم متصفحاً حديثاً عبر اتصال آمن.',
      camera_unavailable: 'تعذر تشغيل الكاميرا؛ يمكنك متابعة المحاضرة بالميكروفون.',
      mic_unavailable: 'تعذر تشغيل الميكروفون؛ يمكنك متابعة المحاضرة بالكاميرا والدردشة.',
      camera_permission: 'لم يُسمح بالوصول إلى الكاميرا. تحقق من أذونات المتصفح والجهاز.',
      mic_permission: 'لم يُسمح بالوصول إلى الميكروفون. تحقق من أذونات المتصفح والجهاز.',
      share_cancelled: 'تم إلغاء مشاركة الشاشة أو رفض الإذن.',
      share_failed: 'تعذرت مشاركة الشاشة. تحقق من أذونات المتصفح ثم حاول مجدداً.',
      share_link_prompt: 'مشاركة الشاشة غير متاحة في هذا المتصفح. الصق رابطاً عاماً للملف أو الصفحة (https:// أو http://) لمشاركته مع الطلاب:',
      share_link_invalid: 'أدخل رابطاً صالحاً يبدأ بـ https:// أو http://',
      resource_shared: 'تمت مشاركة رابط المورد مع الطلاب',
      open_resource: 'فتح المورد',
      annotation: '✏️ قلم الشرح', annotation_on: '✏️ إيقاف القلم', clear_annotation: 'مسح الشرح',
      quality_connecting: 'جودة الاتصال: جارٍ القياس',
      quality_good: 'اتصال جيد', quality_fair: 'اتصال متوسط', quality_poor: 'اتصال ضعيف',
      teacher_raised_hand: 'رفع المعلم يده', teacher_lowered_hand: 'أنزل المعلم يده',
      mute_all: '🔇 كتم الجميع', unmute_all: '🔊 إلغاء كتم الجميع',
      end_stream: '⏹ إنهاء البث',
      end_confirm: 'سيتم إخراج جميع الطلاب وإغلاق الغرفة وحفظ التقرير. هل تريد إنهاء البث؟',
      attendees: 'الحاضرون', lecture_time: 'مدة المحاضرة',
      muted_by_teacher: 'المعلم قام بكتم الميكروفون حالياً',
      toast_muted_all: 'تم كتم جميع الطلاب',
      toast_unmuted_all: 'تم السماح للطلاب بتشغيل الميكروفون',
      toast_you_muted: '🔇 قام المعلم بكتم الميكروفون',
      toast_you_allowed: '🔊 يمكنك الآن تشغيل الميكروفون',
      no_media: 'لم يتم الوصول إلى الكاميرا/الميكروفون. يمكنك المتابعة بالدردشة.',
      student_cams: 'كاميرات الطلاب',

      card_chat: 'الدردشة المباشرة', chat_ph: 'اكتب رسالة...', send: 'إرسال',
      welcome_room: 'مرحباً بك في',
      sys_joined: '{name} انضم إلى المحاضرة',
      sys_left: '{name} غادر المحاضرة',
      sys_kicked: '{name} تمت إزالته من المحاضرة',

      card_people: 'المشاركون',
      no_students: 'لا يوجد طلاب بعد',
      count_line: '{online} متصل / {total} إجمالي',
      offline: 'غير متصل',
      role_badge_teacher: 'المعلم',
      mute: 'كتم', allow_mic: 'السماح بالميكروفون',
      lower_hand_btn: 'إنزال اليد', kick: 'طرد',
      kick_confirm: 'طرد الطالب {name} من المحاضرة؟',
      hand_popup: '✋ {name} رفع يده', done: 'تم',
      export_csv: '⬇️ تصدير CSV',
      hands_short: 'رفع اليد', chats_short: 'رسائل',
      no_data: 'لا توجد بيانات بعد',

      card_codes: 'إدارة رموز المحاضرات',
      codes_hint: 'أنشئ رمزاً دائماً لكل مادة وشعبة، وفعّل البث عندما تكون جاهزاً.',
      subject_label: 'اسم المادة', subject_ph: 'مثال: أساسيات التمريض',
      section_label: 'الشعبة', section_ph: 'مثال: شعبة 10',
      code_opt_label: 'الرمز (اختياري)', code_opt_ph: 'يُنشأ تلقائياً مثل skk7',
      generate: '🎲 توليد',
      save_code: 'حفظ الرمز',
      saved_codes: 'الرموز المحفوظة', no_codes: 'لا توجد رموز بعد',
      code_saved: 'تم حفظ الرمز',
      start_broadcast: '▶ بدء البث', resume_broadcast: '↩ العودة إلى البث',
      delete: 'حذف', delete_confirm: 'حذف الرمز {code}؟',
      copy: 'نسخ', copied: 'تم النسخ',
      live_badge: '● مباشر',
      students_online: '{n} طالب متصل',
      section_word: 'شعبة',

      kicked_msg: 'تمت إزالتك من المحاضرة من قبل المعلم',
      replaced_msg: 'تم فتح هذه المحاضرة من جهاز أو تبويب آخر',
      ended_msg: 'أنهى المعلم البث. شكراً لحضورك',
      back_home: 'حسناً',
      lecture_saved_toast: 'تم إنهاء البث وحفظ تقرير المحاضرة',
      view_report: 'عرض التقرير',

      history_title: 'سجل المحاضرات وتقارير الحضور',
      history_empty: 'لا توجد محاضرات منتهية بعد',
      avg_attendance: 'متوسط الحضور', duration: 'المدة',
      started: 'بدأت', ended_at: 'انتهت',
      students_n: '{n} طالب',
      back: '→ رجوع',
      th_student: 'الطالب', th_attendance: 'نسبة الحضور', th_present: 'مدة الحضور',
      th_first_join: 'أول دخول', th_last_leave: 'آخر خروج', th_joins: 'مرات الدخول',
      th_hands: 'رفع اليد', th_chats: 'الرسائل', th_participation: 'المشاركة',
      sessions_detail: 'تفاصيل الدخول والخروج',
      join_time: 'دخول', leave_time: 'خروج',
      export_csv_report: '⬇️ تصدير التقرير CSV',
      no_attendance: 'لم يحضر أي طالب هذه المحاضرة',
      end_reason_teacher: 'أنهاها المعلم',
      end_reason_teacher_timeout: 'أُنهيت تلقائياً (غياب المعلم)',
      total_participation: 'إجمالي المشاركات',
      status_label: 'الحالة',
      unit_h: 'س', unit_m: 'د', unit_s: 'ث',
      minutes: 'دقائق',
    },

    en: {
      brand_uni: 'Al-Zaytoonah University of Jordan',
      brand_uni_en: 'جامعة الزيتونة الأردنية',
      login_student: 'Student Login',
      login_teacher: 'Teacher Login',
      instant_note: 'Instant access, no verification code or activation email',
      name_label: 'Full name:', name_ph: 'Enter your full name',
      email_label: 'Email:',
      email_hint_student: 'University email required (@std-zuj.edu.jo)',
      email_hint_teacher: 'Official instructor email',
      enter_now: 'Enter now 🚀',
      other_login_teacher: 'Log in as a teacher', other_login_student: 'Log in as a student',

      err_name_required: 'Please enter your full name',
      err_email_invalid: 'Invalid email address',
      err_student_domain: 'Access denied: students must use their university email (@std-zuj.edu.jo)',
      err_teacher_domain: 'A student email cannot be used to log in as a teacher',
      err_role_invalid: 'Unknown account type',
      err_unauthorized: 'Session expired, please log in again',
      err_forbidden: 'Not allowed',
      err_code_not_found: 'Invalid lecture code',
      err_not_your_code: 'This code belongs to another teacher',
      err_already_live: 'You already have a live lecture. End it first',
      err_banned: 'You were removed from this lecture by the teacher',
      err_code_invalid: 'Code must be 3-20 lowercase letters or digits',
      err_code_taken: 'This code is already taken, choose another',
      err_subject_required: 'Subject name is required',
      err_code_live: 'Cannot delete a code whose lecture is live',
      err_photo_invalid: 'Invalid or too large image',
      err_not_found: 'Not found',
      err_network: 'Could not reach the server',
      err_generic: 'Something went wrong',

      nav_home: 'Home', nav_history: 'History', nav_profile: 'Profile', nav_lang: 'العربية',
      profile_title: 'Profile & Settings',
      change_photo: 'Upload / change photo', remove_photo: 'Remove photo',
      language: 'Language', logout: 'Log out', close: 'Close',
      uni_email: 'University email', role_student: 'Student', role_teacher: 'Teacher',
      photo_saved: 'Photo saved',

      card_join_title: 'Join a Class',
      code_label: 'Lecture code', code_ph: 'e.g. skk7',
      join_btn: 'Join', checking: 'Checking...',
      joined_to: 'You are in', leave_btn: 'Leave lecture',

      card_stream: 'Live Lecture Stream',
      stream_idle_student: 'Enter a lecture code to join',
      stream_idle_teacher: 'Pick a code from the list and press "Start broadcast"',
      stream_connecting: 'Connecting...',
      stream_wait_teacher: 'Waiting for the teacher to join...',
      stream_teacher_ready: 'Teacher is here, starting the stream...',
      stream_teacher_away: 'The teacher stepped out. Waiting for their return...',
      stream_teacher_live: 'You are live. Turn on your camera and microphone when ready.',
      stream_reconnecting: 'Connection lost, retrying...',
      teacher_stream: 'Teacher stream', preview: 'Preview',
      mic_on: '🎤 Mic: on', mic_off: '🔇 Mic: off',
      cam_on: '📷 Camera: on', cam_off: '🚫 Camera: off',
      raise_hand: '✋ Raise hand', lower_hand: '✋ Lower hand',
      share_screen: '🖥️ Share screen', stop_share: '🛑 Stop sharing',
      fullscreen: '⛶ Fullscreen', exit_fullscreen: 'Exit fullscreen',
      audio_output: 'Audio output', speaker_default: 'Default speaker',
      output_unsupported: 'Audio output selection is not supported by this browser. Use your device audio settings.',
      output_single: 'No additional audio output is available on this device.',
      output_failed: 'Could not change the audio output. Check device permissions.',
      enable_audio: 'Tap here to enable lecture audio',
      media_unsupported: 'This browser cannot access your camera or microphone. Use a modern browser over a secure connection.',
      camera_unavailable: 'Camera unavailable; you can continue with your microphone.',
      mic_unavailable: 'Microphone unavailable; you can continue with your camera and chat.',
      camera_permission: 'Camera access was denied. Check browser and device permissions.',
      mic_permission: 'Microphone access was denied. Check browser and device permissions.',
      share_cancelled: 'Screen sharing was cancelled or permission was denied.',
      share_failed: 'Could not share the screen. Check browser permissions and try again.',
      share_link_prompt: 'Screen sharing is not available in this browser. Paste a public document or page URL (https:// or http://) to share with students:',
      share_link_invalid: 'Enter a valid link starting with https:// or http://',
      resource_shared: 'The resource link was shared with students',
      open_resource: 'Open resource',
      annotation: '✏️ Annotate', annotation_on: '✏️ Stop annotating', clear_annotation: 'Clear annotations',
      quality_connecting: 'Connection: measuring',
      quality_good: 'Good connection', quality_fair: 'Fair connection', quality_poor: 'Poor connection',
      teacher_raised_hand: 'The instructor raised a hand', teacher_lowered_hand: 'The instructor lowered their hand',
      mute_all: '🔇 Mute all', unmute_all: '🔊 Unmute all',
      end_stream: '⏹ End stream',
      end_confirm: 'All students will be removed, the room closed and the report saved. End the stream?',
      attendees: 'Attendees', lecture_time: 'Lecture time',
      muted_by_teacher: 'The teacher has muted the microphone for now',
      toast_muted_all: 'All students muted',
      toast_unmuted_all: 'Students may now turn their microphones on',
      toast_you_muted: '🔇 The teacher muted your microphone',
      toast_you_allowed: '🔊 You can now turn your microphone on',
      no_media: 'Camera/microphone not available. You can still use the chat.',
      student_cams: 'Student cameras',

      card_chat: 'Live Chat', chat_ph: 'Type a message...', send: 'Send',
      welcome_room: 'Welcome to',
      sys_joined: '{name} joined the lecture',
      sys_left: '{name} left the lecture',
      sys_kicked: '{name} was removed from the lecture',

      card_people: 'Participants',
      no_students: 'No students yet',
      count_line: '{online} online / {total} total',
      offline: 'Offline',
      role_badge_teacher: 'Teacher',
      mute: 'Mute', allow_mic: 'Allow mic',
      lower_hand_btn: 'Lower hand', kick: 'Kick',
      kick_confirm: 'Remove {name} from the lecture?',
      hand_popup: '✋ {name} raised a hand', done: 'Done',
      export_csv: '⬇️ Export CSV',
      hands_short: 'Hands', chats_short: 'Msgs',
      no_data: 'No data yet',

      card_codes: 'Lecture Codes',
      codes_hint: 'Create a permanent code for each subject and section, then start the broadcast when ready.',
      subject_label: 'Subject', subject_ph: 'e.g. Nursing Fundamentals',
      section_label: 'Section', section_ph: 'e.g. Section 10',
      code_opt_label: 'Code (optional)', code_opt_ph: 'Auto-generated, e.g. skk7',
      generate: '🎲 Generate',
      save_code: 'Save code',
      saved_codes: 'Saved codes', no_codes: 'No codes yet',
      code_saved: 'Code saved',
      start_broadcast: '▶ Start broadcast', resume_broadcast: '↩ Back to broadcast',
      delete: 'Delete', delete_confirm: 'Delete code {code}?',
      copy: 'Copy', copied: 'Copied',
      live_badge: '● LIVE',
      students_online: '{n} students online',
      section_word: 'Section',

      kicked_msg: 'You were removed from the lecture by the teacher',
      replaced_msg: 'This lecture was opened from another device or tab',
      ended_msg: 'The teacher ended the stream. Thanks for attending',
      back_home: 'OK',
      lecture_saved_toast: 'Stream ended and the lecture report was saved',
      view_report: 'View report',

      history_title: 'Lecture History & Attendance Reports',
      history_empty: 'No finished lectures yet',
      avg_attendance: 'Avg attendance', duration: 'Duration',
      started: 'Started', ended_at: 'Ended',
      students_n: '{n} students',
      back: '← Back',
      th_student: 'Student', th_attendance: 'Attendance %', th_present: 'Time present',
      th_first_join: 'First join', th_last_leave: 'Last leave', th_joins: 'Joins',
      th_hands: 'Hand raises', th_chats: 'Messages', th_participation: 'Participation',
      sessions_detail: 'Join / leave details',
      join_time: 'Join', leave_time: 'Leave',
      export_csv_report: '⬇️ Export report CSV',
      no_attendance: 'No student attended this lecture',
      end_reason_teacher: 'Ended by teacher',
      end_reason_teacher_timeout: 'Auto-ended (teacher absent)',
      total_participation: 'Total participations',
      status_label: 'Status',
      unit_h: 'h', unit_m: 'm', unit_s: 's',
      minutes: 'minutes',
    },
  },

  t(key, vars) {
    const d = this.dict[this.lang] || this.dict.ar;
    let s = d[key];
    if (s === undefined) s = (this.dict.ar[key] !== undefined ? this.dict.ar[key] : key);
    if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  },
  errText(e) {
    const k = 'err_' + ((e && e.error) || 'generic');
    const s = this.t(k);
    return s === k ? this.t('err_generic') : s;
  },
  setLang(l) {
    try { localStorage.setItem('zuj_lang', l); } catch (e) {}
    location.reload();
  },
  toggleLang() { this.setLang(this.lang === 'ar' ? 'en' : 'ar'); },
  applyI18n(root) {
    (root || document).querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = this.t(el.dataset.i18n); });
    (root || document).querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = this.t(el.dataset.i18nPh); });
  },

  /* ---------- session ---------- */
  token() { try { return localStorage.getItem('zuj_token'); } catch (e) { return null; } },
  user() { try { return JSON.parse(localStorage.getItem('zuj_user')); } catch (e) { return null; } },
  setSession(token, user) {
    localStorage.setItem('zuj_token', token);
    localStorage.setItem('zuj_user', JSON.stringify(user));
  },
  setUser(user) { localStorage.setItem('zuj_user', JSON.stringify(user)); },
  clearSession() { localStorage.removeItem('zuj_token'); localStorage.removeItem('zuj_user'); },
  logout() { this.clearSession(); location.href = '/'; },

  requireRole(role) {
    const u = this.user();
    if (!u || !this.token() || u.role !== role) { location.href = '/login.html?role=' + role; return null; }
    // verify token is still valid (server may have restarted) and refresh avatar
    this.api('GET', '/classroom-api/me').then((r) => this.setUser(r.user)).catch(() => {});
    return u;
  },

  async api(method, url, body) {
    let res;
    try {
      res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (this.token() || '') },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (e) { throw { error: 'network' }; }
    let data = {};
    try { data = await res.json(); } catch (e) {}
    if (res.status === 401) {
      const u = this.user();
      this.clearSession();
      location.href = '/login.html?role=' + (u ? u.role : 'student');
      throw { error: 'unauthorized' };
    }
    if (!res.ok) throw data;
    return data;
  },

  /* ---------- small utilities ---------- */
  esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  fmtDur(sec) {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return (h ? h + this.t('unit_h') + ' ' : '') + m + this.t('unit_m') + ' ' + s + this.t('unit_s');
  },
  locale() { return this.lang === 'ar' ? 'ar-JO' : 'en-GB'; },
  fmtDateTime(ms) { return new Date(ms).toLocaleString(this.locale(), { dateStyle: 'medium', timeStyle: 'short' }); },
  fmtTime(ms) { return new Date(ms).toLocaleTimeString(this.locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }); },

  avatarEl(name, url, size) {
    size = size || 36;
    const d = document.createElement('div');
    d.className = 'rounded-full bg-green-700 text-white font-bold flex items-center justify-center overflow-hidden shrink-0';
    d.style.width = d.style.height = size + 'px';
    d.style.fontSize = Math.round(size * 0.42) + 'px';
    if (url) {
      const img = document.createElement('img');
      img.src = url; img.alt = ''; img.className = 'w-full h-full object-cover';
      img.onerror = () => { img.remove(); d.textContent = (name || '?').trim().charAt(0).toUpperCase(); };
      d.appendChild(img);
    } else d.textContent = (name || '?').trim().charAt(0).toUpperCase();
    return d;
  },

  csvCell(v) {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // neutralise spreadsheet formulas
    return '"' + s.replace(/"/g, '""') + '"';
  },
  downloadCSV(filename, rows) {
    const csv = '﻿' + rows.map((r) => r.map((c) => this.csvCell(c)).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  },

  toast(text, opts) {
    opts = opts || {};
    let box = document.getElementById('toasts');
    if (!box) {
      box = document.createElement('div'); box.id = 'toasts';
      box.className = 'fixed top-3 left-1/2 -translate-x-1/2 z-[70] flex flex-col gap-2 w-[92vw] max-w-md';
      document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = 'bg-white shadow-xl rounded-xl px-4 py-3 flex items-center justify-between gap-3 border-s-4 ' + (opts.info ? 'border-green-700' : 'border-amber-500');
    const span = document.createElement('div'); span.className = 'text-sm font-bold text-gray-800'; span.textContent = text;
    t.appendChild(span);
    (opts.actions || []).forEach((a) => {
      const b = document.createElement('button');
      b.className = 'bg-green-700 text-white text-sm font-bold px-3 py-1.5 rounded-lg hover:bg-green-800';
      b.textContent = a.label;
      b.onclick = () => { a.fn(); t.remove(); };
      t.appendChild(b);
    });
    box.appendChild(t);
    setTimeout(() => t.remove(), opts.ms || 6000);
  },

  headerHTML() {
    return `<header class="bg-green-700 text-white shadow">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <div>
          <div class="text-xl font-bold">ZUJ Zoom</div>
          <div class="text-xs opacity-90">${this.esc(this.t('brand_uni'))} · ${this.esc(this.t('brand_uni_en'))}</div>
        </div>
        <div id="hdrUser" class="flex items-center gap-2 text-sm"></div>
      </div>
    </header>`;
  },

  langBtnHTML(extra) {
    return `<button onclick="ZUJ.toggleLang()" class="${extra || ''} bg-white/90 text-green-700 font-bold text-sm px-3 py-1 rounded-lg border border-green-700 hover:bg-green-50">🌐 ${this.esc(this.t('nav_lang'))}</button>`;
  },

  /* ---------- bottom navigation + profile sheet ---------- */
  mountNav(handlers) {
    handlers = handlers || {};
    const self = this;
    let user = this.user();
    const isTeacher = user.role === 'teacher';

    const nav = document.createElement('nav');
    nav.className = 'fixed bottom-0 inset-x-0 z-40 bg-white border-t shadow-[0_-2px_12px_rgba(0,0,0,.08)]';
    const row = document.createElement('div');
    row.className = 'max-w-3xl mx-auto grid ' + (isTeacher ? 'grid-cols-4' : 'grid-cols-3');
    nav.appendChild(row);

    const btns = {};
    function item(id, iconNode, label, fn) {
      const b = document.createElement('button');
      b.className = 'flex flex-col items-center justify-center gap-0.5 py-2 text-xs font-bold text-gray-500 hover:text-green-700';
      const ic = document.createElement('div'); ic.className = 'h-6 flex items-center text-xl';
      if (typeof iconNode === 'string') ic.textContent = iconNode; else ic.appendChild(iconNode);
      const lb = document.createElement('div'); lb.textContent = label;
      b.append(ic, lb); b.onclick = fn; row.appendChild(b); btns[id] = b; return b;
    }

    item('home', '🏠', this.t('nav_home'), () => { setActive('home'); handlers.onHome && handlers.onHome(); });
    if (isTeacher) item('history', '📊', this.t('nav_history'), () => { setActive('history'); handlers.onHistory && handlers.onHistory(); });
    const profBtn = item('profile', this.avatarEl(user.name, user.avatar, 24), this.t('nav_profile'), openSheet);
    item('lang', '🌐', this.t('nav_lang'), () => this.toggleLang());

    function setActive(id) {
      ['home', 'history'].forEach((k) => {
        if (!btns[k]) return;
        btns[k].classList.toggle('text-green-700', k === id);
        btns[k].classList.toggle('text-gray-500', k !== id);
      });
    }
    setActive('home');

    /* profile sheet */
    const sheet = document.createElement('div');
    sheet.className = 'hidden fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center';
    sheet.innerHTML = `
      <div class="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold text-lg text-green-700">${this.esc(this.t('profile_title'))}</h3>
          <button id="pfClose" class="text-gray-500 text-2xl leading-none px-2" aria-label="close">×</button>
        </div>
        <div class="flex flex-col items-center gap-2 mb-4">
          <div id="pfAvatar"></div>
          <div id="pfName" class="font-bold text-gray-800"></div>
          <span id="pfRole" class="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-bold"></span>
        </div>
        <div class="bg-gray-50 border rounded-lg p-3 mb-4">
          <div class="text-xs text-gray-500">${this.esc(this.t('uni_email'))}</div>
          <div id="pfEmail" dir="ltr" class="font-semibold text-gray-800 break-all text-start"></div>
        </div>
        <div class="flex gap-2 mb-4">
          <label class="flex-1 text-center cursor-pointer bg-green-700 text-white py-2 rounded-lg font-bold text-sm hover:bg-green-800">
            ${this.esc(this.t('change_photo'))}
            <input id="pfFile" type="file" accept="image/*" class="hidden">
          </label>
          <button id="pfRemove" class="px-3 py-2 rounded-lg bg-gray-200 text-gray-700 font-bold text-sm">${this.esc(this.t('remove_photo'))}</button>
        </div>
        <div class="mb-4">
          <div class="text-sm font-bold text-gray-700 mb-1">${this.esc(this.t('language'))}</div>
          <div class="grid grid-cols-2 gap-2">
            <button data-l="ar" class="pfLang py-2 rounded-lg font-bold text-sm">العربية</button>
            <button data-l="en" class="pfLang py-2 rounded-lg font-bold text-sm">English</button>
          </div>
        </div>
        <button id="pfLogout" class="w-full py-2 rounded-lg bg-red-600 text-white font-bold text-sm hover:bg-red-700">${this.esc(this.t('logout'))}</button>
      </div>`;
    document.body.appendChild(sheet);
    document.body.appendChild(nav);
    document.body.style.paddingBottom = '4.5rem';

    const q = (s) => sheet.querySelector(s);
    function paintSheet() {
      user = self.user();
      const av = q('#pfAvatar'); av.innerHTML = '';
      av.appendChild(self.avatarEl(user.name, user.avatar, 88));
      q('#pfName').textContent = user.name;
      q('#pfRole').textContent = self.t(isTeacher ? 'role_teacher' : 'role_student');
      q('#pfEmail').textContent = user.email;
      q('#pfRemove').style.display = user.avatar ? '' : 'none';
      sheet.querySelectorAll('.pfLang').forEach((b) => {
        const on = b.dataset.l === self.lang;
        b.className = 'pfLang py-2 rounded-lg font-bold text-sm ' + (on ? 'bg-green-700 text-white' : 'bg-gray-200 text-gray-700');
        b.onclick = () => { if (!on) self.setLang(b.dataset.l); };
      });
      // refresh nav avatar
      const ic = profBtn.firstChild; ic.innerHTML = ''; ic.appendChild(self.avatarEl(user.name, user.avatar, 24));
      const hu = document.getElementById('hdrUser');
      if (hu) { hu.innerHTML = ''; hu.appendChild(self.avatarEl(user.name, user.avatar, 30)); const sp = document.createElement('span'); sp.className = 'hidden sm:inline'; sp.textContent = user.name; hu.appendChild(sp); }
    }
    function openSheet() { paintSheet(); sheet.classList.remove('hidden'); }
    function closeSheet() { sheet.classList.add('hidden'); }
    q('#pfClose').onclick = closeSheet;
    sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
    q('#pfLogout').onclick = () => self.logout();

    async function savePhoto(photo) {
      try {
        const r = await self.api('POST', '/classroom-api/profile', { photo });
        const u = self.user(); u.avatar = r.avatar; self.setUser(u);
        paintSheet();
        if (photo) self.toast(self.t('photo_saved'), { info: true, ms: 2500 });
      } catch (e) { self.toast(self.errText(e)); }
    }
    q('#pfRemove').onclick = () => savePhoto(null);
    q('#pfFile').onchange = (e) => {
      const f = e.target.files && e.target.files[0]; e.target.value = '';
      if (!f) return;
      const img = new Image();
      const url = URL.createObjectURL(f);
      img.onload = () => {
        const S = 192, c = document.createElement('canvas'); c.width = c.height = S;
        const side = Math.min(img.width, img.height);
        c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S);
        URL.revokeObjectURL(url);
        savePhoto(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); self.toast(self.t('err_photo_invalid')); };
      img.src = url;
    };

    paintSheet();
    return { setActive, openProfile: openSheet };
  },
};

document.documentElement.lang = ZUJ.lang;
document.documentElement.dir = ZUJ.lang === 'ar' ? 'rtl' : 'ltr';
