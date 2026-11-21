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
      enter_now: 'دخول فوري',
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
      nav_overview: 'ملخص', nav_attendance: 'حضور', nav_schedule: 'جدول المحاضرات', nav_courses: 'إدارة المواد',
      nav_archive: 'أرشيف المحاضرات',
      welcome_student: 'مرحباً بعودتك', welcome_teacher: 'مساحة التدريس', dashboard_intro: 'كل ما تحتاجه لمتابعة التعلم في مكان واحد.',
      live_rooms_title: 'محاضرات مفتوحة الآن', live_rooms_empty: 'لا توجد محاضرات مباشرة حالياً. ستظهر هنا عند بدء بث من أحد المدرسين.',
      refresh: 'تحديث', attendance_title: 'سجل حضوري', attendance_empty: 'لا توجد سجلات حضور مرتبطة بحسابك بعد.',
      attendance_count: 'محاضرة مسجلة', attendance_rate: 'متوسط الحضور', attendance_detail: 'تفاصيل المشاركة',
      schedule_title: 'جدول المحاضرات', schedule_note: 'المواعيد المستقبلية غير متاحة حالياً. يمكنك الانضمام إلى المحاضرات المفتوحة أدناه.',
      history_student_title: 'سجل التعلم', join_live: 'انضم للمحاضرة', opened_at: 'بدأت في', online_count: '{n} متصل',
      participation_label: 'المشاركة', joins_label: 'مرات الانضمام', handraises_label: 'رفع اليد', chats_label: 'الرسائل',
      greeting_teacher: 'مرحباً، {name}', teacher_subtitle: 'أدر محاضراتك وتابع حضور طلابك.',
      role_student_note: 'تابع محاضراتك المباشرة وسجل حضورك', role_teacher_note: 'أنشئ قاعاتك وابدأ البث لطلابك',
      login_title: 'مساحة تعليمية واحدة، من أي مكان', login_description: 'أدخل بياناتك الجامعية للمتابعة إلى قاعتك.',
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
      annotation: 'قلم الشرح', annotation_on: 'إيقاف القلم', clear_annotation: 'مسح الشرح',
      annotation_pen: 'قلم', annotation_eraser: 'ممحاة', annotation_color: 'لون القلم', annotation_width: 'سماكة الخط',
      color_coral: 'مرجاني', color_green: 'أخضر', color_gold: 'ذهبي', color_blue: 'أزرق',
      width_fine: 'رفيع', width_medium: 'متوسط', width_bold: 'عريض',
      quality_connecting: 'جودة الاتصال: جارٍ القياس',
      quality_good: 'اتصال جيد', quality_fair: 'اتصال متوسط', quality_poor: 'اتصال ضعيف',
      archive_title: 'أرشيف المحاضرات', archive_intro: 'تسجيلات المقررات التي تدرّسها أو حضرتها.',
      archive_verify: 'التحقق من هوية الأرشيف', archive_verify_hint: 'تحقق من بريدك الجامعي قبل فتح التسجيلات.',
      archive_identity_mismatch: 'استخدم البريد نفسه الذي سجلت به في القاعة.',
      archive_loading: 'جارٍ تحميل التسجيلات...', archive_empty: 'لا توجد تسجيلات منشورة لهذا الحساب بعد.',
      archive_load_failed: 'تعذر تحميل الأرشيف. حاول التحديث.', archive_refresh: 'تحديث الأرشيف',
      archive_play: 'تشغيل التسجيل', archive_download: 'تنزيل التسجيل', archive_chapters: 'فصول المحاضرة',
      archive_retry_file: 'اختر التسجيل لإعادة الرفع', archive_failed_upload: 'تعذر رفع التسجيل. أعد المحاولة أو اختر الملف المحفوظ.',
      archive_uploading_incomplete: 'الرفع غير مكتمل. أعد اختيار الملف المحلي للمتابعة.',
      course_files_title: 'ملفات المحاضرة',
      course_files_hint: 'مشاركة ملفات المادة مع طلابها فقط.',
      course_file_drop: 'اسحب الملفات إلى هنا أو اخترها من جهازك',
      course_file_limits: 'PDF وPowerPoint وWord وملفات المراجع النصية · الحد الأقصى 100 ميغابايت',
      course_file_choose: 'اختيار الملفات',
      course_file_empty: 'لا توجد ملفات مشتركة لهذا المقرر بعد.',
      course_file_loading: 'جارٍ تحميل ملفات المقرر...',
      course_file_rejected: 'نوع الملف غير مدعوم. اختر PDF أو PowerPoint أو Word أو ملفاً نصياً.',
      course_file_too_large: 'حجم الملف يتجاوز الحد الأقصى البالغ 100 ميغابايت.',
      course_file_uploading: 'جارٍ رفع الملف...',
      course_file_progress: 'نسبة الرفع: {percent}٪',
      course_file_uploaded: 'اكتمل الرفع وأصبح الملف متاحاً للطلاب.',
      course_file_upload_failed: 'تعذر رفع الملف. تحقق من الاتصال وحاول مجدداً.',
      course_file_retry: 'إعادة المحاولة',
      course_file_incomplete: 'الرفع غير مكتمل؛ اختر الملف نفسه للمتابعة.',
      course_file_download: 'تنزيل الملف',
      course_file_downloading: 'جارٍ تجهيز التنزيل...',
      course_file_new: 'ملف جديد للمحاضرة: {name}',
      course_file_storage_missing: 'التخزين السحابي غير جاهز. أنشئ حاوية App Storage ثم أعد المحاولة.',
      course_file_access_denied: 'لا تملك صلاحية الوصول إلى ملفات هذا المقرر.',
      course_file_already_ready: 'تم نشر هذا الملف مسبقاً.',
      course_file_upload_mismatch: 'الملف المرفوع لا يطابق الاسم أو الحجم المتوقع.',
      course_file_retry_mismatch: 'اختر الملف الأصلي نفسه بالحجم والنوع نفسيهما لإعادة الرفع.',
      record_start: '⏺ تسجيل المحاضرة', record_stop: '⏹ إيقاف التسجيل',
      record_verify_first: 'تحقق من هوية الأرشيف أولاً، ثم ابدأ التسجيل.',
      record_add_chapter: '＋ فصل', record_chapter_prompt: 'اكتب عنوان هذا الفصل:',
      record_status_idle: 'التسجيل متوقف', record_status_starting: 'جارٍ بدء التسجيل...',
      record_status_live: 'جاري التسجيل', record_status_stopped: 'تم إيقاف التسجيل؛ سينشر بعد إنهاء المحاضرة.',
      record_status_uploading: 'جارٍ رفع التسجيل إلى الأرشيف...',
      record_status_retry: 'تعذر النشر. بقي التسجيل في هذه الصفحة لإعادة المحاولة.',
      record_status_storage: 'التخزين السحابي غير جاهز. أنشئ حاوية App Storage ثم أعد المحاولة.',
      record_status_published: 'تم نشر التسجيل في أرشيف المقرر.',
      record_status_unsupported: 'التسجيل غير مدعوم في هذا المتصفح؛ تستمر القاعة بشكل طبيعي.',
      record_status_too_large: 'حجم التسجيل أكبر من الحد المسموح. أوقف التسجيل وحاول بجودة أو مدة أقل.',
      record_retry_upload: 'إعادة محاولة الرفع', recording_notice: 'يتم تسجيل هذه المحاضرة ونشرها في أرشيف المقرر.',
      recording_chapter_started: 'بداية المحاضرة', recording_share_started: 'بدء مشاركة الشاشة',
      recording_share_stopped: 'إيقاف مشاركة الشاشة', record_auth_opened: 'أكمل التحقق من الهوية في النافذة الجديدة ثم أعد المحاولة.',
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
      enter_now: 'Enter now',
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
      nav_overview: 'Overview', nav_attendance: 'Attendance', nav_schedule: 'Schedule', nav_courses: 'Course codes',
      nav_archive: 'Lecture archive',
      welcome_student: 'Welcome back', welcome_teacher: 'Teaching workspace', dashboard_intro: 'Everything you need to keep learning moving.',
      live_rooms_title: 'Open lectures now', live_rooms_empty: 'No live lectures right now. Rooms appear here when a teacher starts broadcasting.',
      refresh: 'Refresh', attendance_title: 'My attendance', attendance_empty: 'No attendance records are linked to your account yet.',
      attendance_count: 'Lectures attended', attendance_rate: 'Average attendance', attendance_detail: 'Participation details',
      schedule_title: 'Lecture schedule', schedule_note: 'Future class times are not available yet. Join any open lecture below.',
      history_student_title: 'Learning history', join_live: 'Join lecture', opened_at: 'Started', online_count: '{n} online',
      participation_label: 'Participation', joins_label: 'Joins', handraises_label: 'Hand raises', chats_label: 'Messages',
      greeting_teacher: 'Welcome, {name}', teacher_subtitle: 'Manage lectures and follow student attendance.',
      role_student_note: 'Join live lectures and follow your attendance', role_teacher_note: 'Create rooms and broadcast to your students',
      login_title: 'One learning space, wherever you are', login_description: 'Use your university details to continue to your classroom.',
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
      annotation: 'Annotate', annotation_on: 'Stop annotating', clear_annotation: 'Clear annotations',
      annotation_pen: 'Pen', annotation_eraser: 'Eraser', annotation_color: 'Pen color', annotation_width: 'Stroke width',
      color_coral: 'Coral', color_green: 'Green', color_gold: 'Gold', color_blue: 'Blue',
      width_fine: 'Fine', width_medium: 'Medium', width_bold: 'Bold',
      quality_connecting: 'Connection: measuring',
      quality_good: 'Good connection', quality_fair: 'Fair connection', quality_poor: 'Poor connection',
      archive_title: 'Lecture archive', archive_intro: 'Recordings for courses you teach or have attended.',
      archive_verify: 'Verify archive identity', archive_verify_hint: 'Verify your university email before opening recordings.',
      archive_identity_mismatch: 'Use the same email address as your classroom account.',
      archive_loading: 'Loading recordings...', archive_empty: 'No published recordings are available for this account yet.',
      archive_load_failed: 'Could not load the archive. Try refreshing.', archive_refresh: 'Refresh archive',
      archive_play: 'Play recording', archive_download: 'Download recording', archive_chapters: 'Lecture chapters',
      archive_retry_file: 'Choose recording to retry upload', archive_failed_upload: 'Upload failed. Retry or select the saved file.',
      archive_uploading_incomplete: 'Upload is incomplete. Select the local file to resume.',
      course_files_title: 'Lecture files',
      course_files_hint: 'Share course files with its students only.',
      course_file_drop: 'Drop files here or choose them from your device',
      course_file_limits: 'PDF, PowerPoint, Word and text references · 100 MB maximum',
      course_file_choose: 'Choose files',
      course_file_empty: 'No files have been shared for this course yet.',
      course_file_loading: 'Loading course files...',
      course_file_rejected: 'Unsupported file type. Choose PDF, PowerPoint, Word or a text reference.',
      course_file_too_large: 'The file exceeds the 100 MB limit.',
      course_file_uploading: 'Uploading file...',
      course_file_progress: 'Upload progress: {percent}%',
      course_file_uploaded: 'Upload complete; the file is available to students.',
      course_file_upload_failed: 'Could not upload the file. Check the connection and retry.',
      course_file_retry: 'Retry upload',
      course_file_incomplete: 'Upload is incomplete; select the same file to continue.',
      course_file_download: 'Download file',
      course_file_downloading: 'Preparing download...',
      course_file_new: 'New lecture file: {name}',
      course_file_storage_missing: 'Cloud storage is not ready. Create an App Storage bucket, then retry.',
      course_file_access_denied: 'You do not have access to files for this course.',
      course_file_already_ready: 'This file has already been published.',
      course_file_upload_mismatch: 'Uploaded file does not match the expected name or size.',
      course_file_retry_mismatch: 'Choose the original file with the same size and type to retry.',
      record_start: '⏺ Record lecture', record_stop: '⏹ Stop recording',
      record_verify_first: 'Verify your archive identity before recording.',
      record_add_chapter: '＋ Chapter', record_chapter_prompt: 'Enter a title for this chapter:',
      record_status_idle: 'Recording is off', record_status_starting: 'Starting recording...',
      record_status_live: 'Recording live', record_status_stopped: 'Recording stopped; it will publish when the lecture ends.',
      record_status_uploading: 'Uploading recording to the archive...',
      record_status_retry: 'Could not publish. The recording is kept in this page for retry.',
      record_status_storage: 'Cloud storage is not ready. Create an App Storage bucket, then retry.',
      record_status_published: 'Recording published to the course archive.',
      record_status_unsupported: 'Recording is not supported in this browser; the classroom is still available.',
      record_status_too_large: 'Recording is over the size limit. Stop and try a shorter or lower-quality recording.',
      record_retry_upload: 'Retry upload', recording_notice: 'This lecture is being recorded and will be published to its course archive.',
      recording_chapter_started: 'Lecture started', recording_share_started: 'Screen sharing started',
      recording_share_stopped: 'Screen sharing stopped', record_auth_opened: 'Complete identity verification in the new window, then try again.',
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
    return `<header class="zuj-header">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <div class="flex items-center gap-3">
          <a href="/" aria-label="ZUJ Zoom home" class="role-mark" style="width:42px;height:42px;border-radius:13px;font-weight:800;text-decoration:none">Z</a>
          <div>
            <div class="text-lg font-bold leading-tight">ZUJ Zoom</div>
            <div class="text-xs text-gray-500">${this.esc(this.t('brand_uni'))}</div>
          </div>
        </div>
        <div id="hdrUser" class="flex items-center gap-2 text-sm"></div>
      </div>
    </header>`;
  },

  langBtnHTML(extra) {
    return `<button onclick="ZUJ.toggleLang()" class="${extra || ''} bg-white/90 text-green-700 font-bold text-sm px-3 py-1 rounded-lg border border-green-700 hover:bg-green-50"><svg class="inline-block align-middle me-1" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/></svg>${this.esc(this.t('nav_lang'))}</button>`;
  },

  /* ---------- bottom navigation + profile sheet ---------- */
  mountNav(handlers) {
    handlers = handlers || {};
    const self = this;
    let user = this.user();
    const isTeacher = user.role === 'teacher';
    const items = isTeacher
      ? [['home','nav_overview','home'],['attendance','nav_attendance','attendance'],['schedule','nav_schedule','schedule'],['history','nav_history','history'],['archive','nav_archive','archive']]
      : [['home','nav_overview','home'],['attendance','nav_attendance','attendance'],['schedule','nav_schedule','schedule'],['history','nav_history','history'],['archive','nav_archive','archive']];
    const iconPaths = {
      home:'<path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/>',
      attendance:'<path d="M8 4h8"/><path d="M7 3h10v4H7z"/><path d="M6 5H4v16h16V5h-2"/><path d="m8 13 2 2 5-5"/>',
      schedule:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="m9 15 2 2 4-4"/>',
      history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
      archive:'<path d="M3 5h18v4H3z"/><path d="M5 9v11h14V9"/><path d="M10 13h4"/>',
    };
    const desktop = document.createElement('aside');
    desktop.className = 'zuj-sidebar';
    desktop.setAttribute('aria-label',this.t('nav_home'));
    const label = document.createElement('div'); label.className='zuj-sidebar-label'; label.textContent=isTeacher?this.t('role_teacher'):this.t('role_student');
    desktop.appendChild(label);
    const mobile = document.createElement('nav'); mobile.className='zuj-bottom-nav'; mobile.setAttribute('aria-label',this.t('nav_home'));
    const btns = {};
    function makeItem(id, labelKey) {
      const b = document.createElement('button');
      b.type='button'; b.className='zuj-nav-item'; b.dataset.nav=id;
      const ic=document.createElement('span');ic.className='zuj-nav-icon';ic.setAttribute('aria-hidden','true');
      ic.innerHTML='<svg viewBox="0 0 24 24">'+iconPaths[id]+'</svg>';
      const lb=document.createElement('span');lb.textContent=self.t(labelKey);b.append(ic,lb);
      const fn=handlers['on'+id.charAt(0).toUpperCase()+id.slice(1)];
      b.onclick=()=>{setActive(id);if(fn)fn();};
      desktop.appendChild(b);
      const mb=b.cloneNode(true);mb.onclick=b.onclick;mobile.appendChild(mb);
      btns[id]=[b,mb];return b;
    }
    items.forEach(([id,key])=>makeItem(id,key));
    const tools=document.createElement('div');tools.className='zuj-sidebar-profile';
    const profBtn=document.createElement('button');profBtn.type='button';profBtn.className='zuj-nav-item';profBtn.append(this.avatarEl(user.name,user.avatar,30));
    const profLabel=document.createElement('span');profLabel.textContent=this.t('nav_profile');profBtn.appendChild(profLabel);profBtn.onclick=openSheet;
    const langBtn=document.createElement('button');langBtn.type='button';langBtn.className='zuj-nav-item';langBtn.textContent=this.t('nav_lang');langBtn.onclick=()=>this.toggleLang();
    tools.append(profBtn,langBtn);desktop.appendChild(tools);
    const headerUser = document.getElementById('hdrUser');
    let headerProfileButton = null, headerProfileName = null;
    if (headerUser) {
      headerProfileButton = document.createElement('button');
      headerProfileButton.type = 'button';
      headerProfileButton.className = 'zuj-header-action';
      headerProfileButton.setAttribute('aria-label', this.t('nav_profile'));
      headerProfileButton.onclick = openSheet;
      const headerAvatar = self.avatarEl(user.name, user.avatar, 30);
      headerAvatar.classList.add('zuj-avatar');
      headerProfileName = document.createElement('span');
      headerProfileName.className = 'hidden sm:inline';
      headerProfileName.textContent = user.name;
      headerProfileButton.append(headerAvatar, headerProfileName);
      const headerLanguage = document.createElement('button');
      headerLanguage.type = 'button';
      headerLanguage.className = 'zuj-header-action';
      headerLanguage.textContent = this.t('nav_lang');
      headerLanguage.setAttribute('aria-label', this.t('nav_lang'));
      headerLanguage.onclick = () => self.toggleLang();
      headerUser.replaceChildren(headerProfileButton, headerLanguage);
    }

    function setActive(id) {
      Object.keys(btns).forEach((k)=>btns[k].forEach((b)=>b.classList.toggle('is-active',k===id)));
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
    const main=document.querySelector('.zuj-layout');
    if(main)main.insertBefore(desktop,main.firstChild);else document.body.appendChild(desktop);
    document.body.appendChild(mobile);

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
      const existing=profBtn.querySelector('.zuj-avatar');if(existing)existing.remove();
      const avatar=self.avatarEl(user.name,user.avatar,30);avatar.classList.add('zuj-avatar');profBtn.insertBefore(avatar,profLabel);
      if (headerProfileButton && headerProfileName) {
        const headerOldAvatar = headerProfileButton.querySelector('.zuj-avatar');
        if (headerOldAvatar) headerOldAvatar.remove();
        const headerNewAvatar = self.avatarEl(user.name, user.avatar, 30);
        headerNewAvatar.classList.add('zuj-avatar');
        headerProfileButton.insertBefore(headerNewAvatar, headerProfileName);
        headerProfileName.textContent = user.name;
      }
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
