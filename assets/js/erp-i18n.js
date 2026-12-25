/**
 * Sahara Motors ERP - Centralized Arabic (AR / RTL) & English (EN / LTR) Localization Engine
 * Lossless Text-Node + Attribute Translator with Pattern Matching & MutationObserver
 */
(function (window, document) {
    'use strict';

    var STORAGE_KEY = 'erp_lang';
    var FONT_LINK_ID = 'saharaCairoFontLink';

    // Exact Phrase Dictionary (Normalized lowercase keys -> Arabic)
    var AR_DICT = {};

    function addTranslations(map) {
        if (!map || typeof map !== 'object') return;
        Object.keys(map).forEach(function (k) {
            var norm = normalizeKey(k);
            if (norm) AR_DICT[norm] = map[k];
        });
    }

    function normalizeKey(str) {
        return String(str || '')
            .replace(/\u00a0/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    // Phase 1 Core Dictionary: Shell, Sidebar, Topbar, Omnisearch, Login, Notifications, Admin & RBAC
    addTranslations({
        // --- Sidebar Menu & Submenus ---
        'dashboard': 'لوحة التحكم',
        'vehicle management': 'إدارة المركبات',
        'create new': 'إنشاء جديد',
        'vehicle list': 'قائمة المركبات',
        'vehicles list': 'قائمة المركبات',
        'add new vehicle': 'إضافة مركبة جديدة',
        'customer & leads': 'العملاء والمهتمون',
        'customers & leads': 'العملاء والمهتمون',
        'customer registration': 'تسجيل عميل',
        'customer list': 'قائمة العملاء',
        'lead list': 'قائمة المهتمين',
        'leads list': 'قائمة المهتمين',
        'sales & delivery': 'المبيعات والتسليم',
        'sale list': 'سجل المبيعات',
        'ads management': 'إدارة الإعلانات',
        'advertisement list': 'قائمة الإعلانات',
        'accounts': 'الحسابات',
        'accounts & treasury': 'الحسابات والخزينة',
        'expenses': 'المصروفات',
        'expense list': 'سجل المصروفات',
        'bank & cash': 'البنوك والنقد',
        'payroll & comm.': 'الرواتب والعمولات',
        'insurance': 'التأمين والمرور',
        'add insurance detail': 'إضافة بوليصة تأمين',
        'view insurance': 'عرض التأمين',
        'staff & payroll': 'الموظفون والرواتب',
        'salesperson list': 'قائمة الموظفين',
        'gov. reports': 'التقارير الحكومية',
        'gov. reports (20)': 'التقارير الحكومية (20)',
        'statutory reports (20)': 'التقارير المالية (20)',
        'saved archive': 'الأرشيف المحفوظ',
        'admin': 'إدارة النظام',
        'admin controls': 'إدارة النظام',
        'admin & security': 'الإدارة والأمان',
        'user & role access': 'المستخدمون والصلاحيات',
        'approval queue': 'قائمة الموافقات',
        'approval queue (maker-checker)': 'قائمة الموافقات (صانع - مدقق)',
        'switch account': 'تبديل الحساب',
        'log out': 'تسجيل الخروج',
        'sign out': 'تسجيل الخروج',

        // --- Top Navbar, Notifications Dropdown & Footer ---
        'search anything...': 'ابحث في النظام...',
        'toggle sidebar': 'إظهار / إخفاء القائمة',
        'approvals & notifications': 'الموافقات والإشعارات',
        'notifications & approvals': 'الإشعارات والموافقات',
        'mark all read': 'تحديد الكل كمقروء',
        'mark all as read': 'تحديد الكل كمقروء',
        'notification center': 'مركز الإشعارات',
        'notification center →': '← مركز الإشعارات',
        'erp quick help & support': 'المساعدة والدعم السريع',
        'switch english / arabic ui': 'تبديل اللغة (عربي / إنجليزي)',
        'system alerts': 'تنبيهات النظام',
        'no new alerts': 'لا توجد تنبيهات جديدة',
        'all caught up! no pending approvals or system notifications.': 'كل شيء محدّث! لا توجد موافقات معلقة أو إشعارات جديدة.',
        'review': 'مراجعة',
        'new': 'جديد',
        'notification': 'إشعار',
        'approval required': 'مطلوب موافقة',
        'sahara motors w.l.l.': 'سيارات الصحراء ذ.م.م',
        'sahara motors': 'سيارات الصحراء',

        // --- Roles ---
        'super admin': 'المدير العام',
        'accountant': 'محاسب',
        'sales manager': 'مدير المبيعات',
        'sales executive': 'مسؤول مبيعات',
        'showroom clerk': 'موظف المعرض',
        'external auditor': 'مدقق خارجي',
        'external auditor (read-only)': 'مدقق خارجي (قراءة فقط)',
        'super admin (all menus & crud)': 'المدير العام (كافة القوائم والصلاحيات)',
        'role': 'الدور',
        'role:': 'الدور:',
        'status': 'الحالة',
        'status:': 'الحالة:',
        'module:': 'القسم:',

        // --- Help Modal ---
        'sahara motors erp help': 'دليل المساعدة السريعة - نظام سيارات الصحراء',
        'got it': 'حسناً',
        'sahara motors w.l.l. — quick navigation & shortcuts:': 'شركة سيارات الصحراء ذ.م.م — التنقل السريع والاختصارات:',

        // --- Omnisearch ---
        'quick actions': 'إجراءات سريعة',
        'action': 'إجراء',
        'navigate': 'تنقل',
        'select': 'اختيار',
        'close': 'إغلاق',
        'sahara motors omnisearch': 'البحث الشامل - سيارات الصحراء',
        'create inventory / park & sale entry': 'إدخال مركبة مخزون أو عرض وبيع',
        'new sales invoice': 'فاتورة بيع جديدة',
        'generate sales agreement & invoice': 'إنشاء عقد وفاتورة بيع',
        'new customer profile': 'ملف عميل جديد',
        'register buyer cpr/cr details': 'تسجيل بيانات العميل (البطاقة الذكية / السجل)',
        'record operating expense': 'تسجيل مصروف تشغيلي',
        'vehicle refurbishment & showroom overheads': 'تجهيز المركبات ومصاريف المعرض',
        'statutory reports hub': 'مركز التقارير الرسمية',
        '20 bahrain moic, nbr vat & audit reports': '20 تقريراً لوزارة الصناعة والتجارة وضريبة القيمة المضافة',
        'maker-checker pending approval queue': 'طلبات الموافقة المعلقة (صانع - مدقق)',
        'try searching by vehicle vin, stock #, customer cpr, phone, or report name.': 'جرّب البحث برقم الشاصي أو رقم المخزون أو البطاقة الذكية أو الهاتف أو اسم التقرير.',

        // --- Login Page ---
        'enterprise resource planning • kingdom of bahrain': 'نظام تخطيط موارد المؤسسات • مملكة البحرين',
        'sign in': 'تسجيل الدخول',
        'signing in...': 'جاري تسجيل الدخول...',
        'enter your username and password to continue.': 'أدخل اسم المستخدم وكلمة المرور للمتابعة.',
        'username or email': 'اسم المستخدم أو البريد الإلكتروني',
        'enter username or email': 'أدخل اسم المستخدم أو البريد الإلكتروني',
        'password': 'كلمة المرور',
        'enter password': 'أدخل كلمة المرور',
        'show / hide password': 'إظهار / إخفاء كلمة المرور',
        'authorized showroom personnel only': 'للموظفين المصرح لهم في المعرض فقط',
        'forgot password?': 'نسيت كلمة المرور؟',
        'login failed.': 'فشل تسجيل الدخول.',
        'self-service reset is disabled for security. contact your super admin (admin -> users) to reset your password.': 'تم تعطيل إعادة التعيين الذاتي لدواعي الأمان. تواصل مع المدير العام (الإدارة -> المستخدمين) لإعادة تعيين كلمة المرور.',

        // --- Notification Center Page ---
        'system-wide real-time alerts, policy & passing expiry warnings, and lead follow-up reminders.': 'تنبيهات فورية على مستوى النظام، تحذيرات انتهاء التأمين والفحص الفني، وتذكيرات متابعة العملاء.',
        'insurance reminder': 'تذكير انتهاء التأمين',
        'vehicle document expiry': 'انتهاء مستند المركبة',
        'park & sale agreement expiry': 'انتهاء اتفاقية العرض والبيع',
        'lead follow-up due': 'موعد متابعة عميل مهتم',
        'delivery reminder': 'تذكير التسليم',
        'ad re-post reminder': 'تذكير إعادة نشر إعلان',
        'unsold vehicle alert': 'تنبيه مركبة غير مباعة',
        'vat filing reminder': 'تذكير إقرار ضريبة القيمة المضافة',
        'salary payment reminder': 'تذكير صرف الرواتب',
        'no notifications': 'لا توجد إشعارات',
        'no notifications available.': 'لا توجد إشعارات متاحة.',
        'no active alerts': 'لا توجد تنبيهات نشطة',
        'cr:': 'السجل التجاري:',
        'vat:': 'الرقم الضريبي:',
        'already has an active login account:': 'يمتلك حساب دخول نشط بالفعل:',
        'too many failed login attempts. account locked for 15 minutes.': 'محاولات دخول فاشلة متكررة. تم قفل الحساب لمدة 15 دقيقة.',
        'account is suspended. contact super admin.': 'الحساب موقوف. تواصل مع المدير العام.',
        'invalid credentials.': 'بيانات الدخول غير صحيحة.',

        // --- Admin Users Directory (admin-users.html) ---
        'user & role access control': 'إدارة المستخدمين والصلاحيات',
        'create staff logins, select authorized menus first, assign crud permissions, and configure maker-checker approval rules.': 'إنشاء حسابات الموظفين، تحديد القوائم المصرح بها، وتعيين صلاحيات الإدخال والتعديل وقواعد الموافقات.',
        'audit log trail': 'سجل التدقيق والعمليات',
        'create user login': 'إنشاء حساب مستخدم',
        'total user logins': 'إجمالي الحسابات',
        'registered staff accounts': 'حسابات الموظفين المسجلة',
        'active accounts': 'الحسابات النشطة',
        'full dashboard access': 'صلاحية دخول كاملة',
        'suspended accounts': 'الحسابات الموقوفة',
        'login access blocked': 'تم حظر تسجيل الدخول',
        'super admins': 'المدراء العامون',
        'master controllers': 'الصلاحية العليا للنظام',
        'all roles': 'جميع الأدوار',
        'all statuses': 'جميع الحالات',
        'active': 'نشط',
        'suspended': 'موقوف',
        'search by name, username, email, role...': 'ابحث بالاسم، اسم المستخدم، البريد، أو الدور...',
        'user id': 'رقم المستخدم',
        'full name': 'الاسم الكامل',
        'username': 'اسم المستخدم',
        'role preset': 'القالب الوظيفي',
        'permitted menus': 'القوائم المصرحة',
        'maker-checker gated': 'خاضع للموافقة',
        'last login': 'آخر دخول',
        'actions': 'الإجراءات',
        'showing 0 of 0 entries': 'عرض 0 من 0 سجل',
        'user page navigation': 'تصفح صفحات المستخدمين',
        'linked staff member': 'موظف مرتبط',
        'system audit trail': 'سجل تدقيق النظام',
        'filter by actor, module, event or summary...': 'تصفية حسب المنفذ، القسم، الحدث أو الملخص...',
        'export csv': 'تصدير CSV',
        'timestamp': 'الوقت والتاريخ',
        'actor': 'المنفذ',
        'module': 'القسم',
        'event / summary': 'الحدث / الملخص',
        'no audit events recorded yet.': 'لم يتم تسجيل أي أحداث تدقيق بعد.',
        'super admin only': 'للمدير العام فقط',
        'you do not have access to user & role access.': 'ليست لديك صلاحية الوصول إلى إدارة المستخدمين.',
        'you do not have access to this page.': 'ليست لديك صلاحية الوصول إلى هذه الصفحة.',
        'none': 'لا يوجد',
        'all menus': 'كافة القوائم',
        'view': 'عرض',
        'edit': 'تعديل',
        'delete': 'حذف',

        // --- Admin User Form (admin-user-form.html) ---
        'set up a new user account with menu access and crud permissions.': 'إعداد حساب مستخدم جديد مع تحديد القوائم والصلاحيات.',
        'back to users': 'العودة إلى المستخدمين',
        'account details': 'تفاصيل الحساب',
        'employee selection, credentials and role access template': 'اختيار الموظف، بيانات الدخول وقالب الصلاحيات',
        'select employee (staff directory)': 'اختر الموظف (دليل الموظفين)',
        'auto-fills name, email, username & role': 'تعبئة تلقائية للاسم والبريد واسم المستخدم والدور',
        'manual entry': 'إدخال يدوي',
        'switch to manual data entry': 'التبديل إلى الإدخال اليدوي',
        '-- choose employee to create login account --': '-- اختر موظفاً لإنشاء حساب دخول --',
        'selecting an employee instantly links their staff record, auto-populates their full name, official email, suggested username, and matches their role permissions.': 'اختيار الموظف يربط سجله تلقائياً ويعبئ الاسم الكامل والبريد الرسمي واسم المستخدم المقترح وصلاحيات دوره.',
        'this employee already has a login account.': 'هذا الموظف يمتلك حساب دخول بالفعل.',
        'view existing account': 'عرض الحساب الحالي',
        'employee name': 'اسم الموظف',
        'designation • sahara motors w.l.l.': 'المسمى الوظيفي • سيارات الصحراء ذ.م.م',
        'active staff': 'موظف نشط',
        'email address': 'البريد الإلكتروني',
        'e.g. ahmed al-mahmoud': 'مثال: أحمد المحمود',
        'e.g. ahmed.mahmoud': 'مثال: ahmed.mahmoud',
        'enter password (min 6 chars)': 'أدخل كلمة المرور (6 أحرف على الأقل)',
        'leave blank to keep existing password.': 'اتركه فارغاً للإبقاء على كلمة المرور الحالية.',
        'role preset template': 'قالب الصلاحيات المسبق',
        'selecting a role auto-fills permissions below — you can customize further.': 'اختيار الدور يعبئ الصلاحيات أدناه تلقائياً — يمكنك تخصيصها لاحقاً.',
        'account status': 'حالة الحساب',
        'step 1: select menus • step 2: configure crud & approval': 'الخطوة 1: اختر القوائم • الخطوة 2: ضبط الصلاحيات والموافقات',
        'toggle sidebar menus, then customize read/write/delete rights and maker-checker gating.': 'فعّل قوائم الشريط الجانبي ثم خصص صلاحيات القراءة والتعديل والحذف وموافقات المدقق.',
        'enable all': 'تفعيل الكل',
        'disable all': 'تعطيل الكل',
        'special authority: sales executive reassignment': 'صلاحية خاصة: إعادة تعيين مسؤول المبيعات',
        'after initial form creation, changing assigned sales executive on leads, customers, vehicles, and sales is restricted to super admin unless granted here.': 'بعد إنشاء السجل، يقتصر تغيير مسؤول المبيعات على المدير العام في المهتمين والعملاء والمركبات والمبيعات ما لم تُمنح الصلاحية هنا.',
        'allow reassignment': 'السماح بإعادة التعيين',
        'cancel': 'إلغاء',
        'save user access': 'حفظ صلاحيات المستخدم',
        'update user access': 'تحديث صلاحيات المستخدم',
        'required fields missing': 'حقول مطلوبة ناقصة',
        'please fill full name, username, role, and status.': 'يرجى تعبئة الاسم الكامل، اسم المستخدم، الدور، والحالة.',
        'password required': 'كلمة المرور مطلوبة',
        'please enter a password (at least 4 characters) for the new user.': 'يرجى إدخال كلمة مرور (4 أحرف على الأقل) للمستخدم الجديد.',
        'saved!': 'تم الحفظ!',
        'user access configuration saved successfully.': 'تم حفظ إعدادات وصلاحيات المستخدم بنجاح.',
        'save failed': 'فشل الحفظ',
        'user not found': 'المستخدم غير موجود',
        'read': 'قراءة',
        'create': 'إنشاء',
        'export': 'تصدير',
        'approve': 'موافقة',
        'reject': 'رفض',
        'require maker-checker approval': 'يتطلب موافقة المدير العام',

        // --- Admin User Detail (admin-user-detail.html) ---
        'user access control': 'التحكم بصلاحيات المستخدم',
        'user profile & activity': 'ملف المستخدم وسجل النشاط',
        'back to user directory': 'العودة إلى دليل المستخدمين',
        'loading...': 'جاري التحميل...',
        'edit user & rights': 'تعديل المستخدم والصلاحيات',
        'change password': 'تغيير كلمة المرور',
        'suspend account': 'إيقاف الحساب',
        'activate account': 'تفعيل الحساب',
        'total login sessions': 'إجمالي جلسات الدخول',
        'last: never': 'آخر دخول: لا يوجد',
        'account state': 'حالة الحساب',
        'logout: -': 'خروج: -',
        'authorized menus': 'القوائم المصرحة',
        '0 actions gated': '0 إجراءات خاضعة للموافقة',
        'assigned role': 'الدور المعيّن',
        'created: -': 'تاريخ الإنشاء: -',
        'profile & permissions': 'الملف الشخصي والصلاحيات',
        'login & logout history': 'سجل الدخول والخروج',
        'activity & audit trail': 'سجل النشاط والتدقيق',
        'account specifications': 'بيانات الحساب',
        'role template': 'قالب الدور',
        'account created': 'تاريخ الإنشاء',
        'created by': 'أنشئ بواسطة',
        'password status': 'حالة كلمة المرور',
        'encrypted (sha-256)': 'مشفرة (SHA-256)',
        'linked employee': 'الموظف المرتبط',
        'direct / system user': 'مستخدم نظام مباشر',
        'authorized sidebar menu': 'قوائم النظام المصرحة',
        'summary of menus accessible in the sidebar, with fine-grained create, edit, delete rights and maker-checker gating.': 'ملخص القوائم المتاحة في القائمة الجانبية مع تفاصيل صلاحيات الإضافة والتعديل والحذف والموافقة.',
        'modify access': 'تعديل الصلاحيات',
        'complete login & logout history': 'السجل الكامل للدخول والخروج',
        'full audit of all sign-ins, sign-outs, session durations, client ip addresses, and device fingerprints.': 'تدقيق كامل لجميع عمليات الدخول والخروج ومدة الجلسات وعناوين IP والأجهزة.',
        'refresh': 'تحديث',
        'session id': 'رقم الجلسة',
        'login time': 'وقت الدخول',
        'logout time': 'وقت الخروج',
        'duration': 'المدة',
        'ip address': 'عنوان IP',
        'device / browser': 'الجهاز / المتصفح',
        'session status': 'حالة الجلسة',
        'all modules': 'جميع الأقسام',
        'action logs performed by this user': 'سجل العمليات المنفذة بواسطة هذا المستخدم',
        'immutable record of operations executed specifically by this user account.': 'سجل غير قابل للتعديل للعمليات التي نفذها هذا الحساب.',
        'filter by action, record id, or keywords...': 'تصفية حسب الإجراء، رقم السجل، أو الكلمات المفتاحية...',
        'event id': 'رقم الحدث',
        'action type': 'نوع الإجراء',
        'target record': 'السجل المستهدف',
        'action summary & details': 'ملخص وتفاصيل الإجراء',
        'showing 0 of 0 events': 'عرض 0 من 0 حدث',
        'activity page navigation': 'تصفح سجل النشاط',
        'change user password': 'تغيير كلمة مرور المستخدم',
        'user account:': 'حساب المستخدم:',
        'new password': 'كلمة المرور الجديدة',
        'must be at least 6 characters long.': 'يجب أن تتكون من 6 أحرف على الأقل.',
        'confirm new password': 'تأكيد كلمة المرور الجديدة',
        'enter new password (min 6 chars)': 'أدخل كلمة المرور الجديدة (6 أحرف على الأقل)',
        're-enter new password': 'أعد إدخال كلمة المرور الجديدة',
        'update password': 'تحديث كلمة المرور',
        'user not specified': 'لم يتم تحديد المستخدم',
        'please select a user from the directory.': 'يرجى اختيار مستخدم من الدليل.',
        'currently active': 'نشط حالياً',
        'passwords do not match': 'كلمتا المرور غير متطابقتين',
        'please ensure both password fields match.': 'يرجى التأكد من تطابق حقلي كلمة المرور.',
        'password updated!': 'تم تحديث كلمة المرور!',
        'update failed': 'فشل التحديث',
        'action denied': 'إجراء مرفوض',
        'delete user account permanently?': 'حذف حساب المستخدم نهائياً؟',
        'yes, delete permanently': 'نعم، احذف نهائياً',
        'user deleted': 'تم حذف المستخدم',
        'account has been removed from the system.': 'تمت إزالة الحساب من النظام.',
        'delete failed': 'فشل الحذف',
        'success': 'ناجح',
        'denied': 'مرفوض',
        'locked': 'مقفل',

        // --- Admin Approvals & Review (admin-approvals.html, admin-review.html) ---
        'maker-checker approval queue': 'قائمة موافقات الصانع والمدقق',
        'review sensitive requests submitted by dealership staff. actions only take effect once approved by super admin.': 'مراجعة الطلبات الحساسة المقدمة من موظفي المعرض. لا تُنفذ الإجراءات إلا بعد موافقة المدير العام.',
        'refresh queue': 'تحديث القائمة',
        'pending approvals': 'الموافقات المعلقة',
        'awaiting super admin': 'بانتظار المدير العام',
        'approved actions': 'الطلبات الموافق عليها',
        'executed & applied': 'تم تنفيذها وتطبيقها',
        'rejected requests': 'الطلبات المرفوضة',
        'declined with feedback': 'مرفوضة مع ذكر السبب',
        'total submissions': 'إجمالي الطلبات',
        'all maker submissions': 'كافة طلبات الموظفين',
        'pending only': 'المعلقة فقط',
        'pending': 'معلق',
        'approved': 'موافق عليه',
        'rejected': 'مرفوض',
        'search by requester, action, record id, details...': 'ابحث بمقدم الطلب، الإجراء، رقم السجل، أو التفاصيل...',
        'req id': 'رقم الطلب',
        'date & time': 'التاريخ والوقت',
        'requested by': 'مقدم الطلب',
        'action': 'الإجراء',
        'summary & details': 'الملخص والتفاصيل',
        'decision': 'القرار',
        'showing 0 to 0 of 0 entries': 'عرض 0 إلى 0 من أصل 0 سجل',
        'approval page navigation': 'تصفح صفحات الموافقات',
        'review pending action': 'مراجعة إجراء معلق',
        'request reference': 'مرجع الطلب',
        'submission timestamp': 'تاريخ ووقت التقديم',
        'submitted by': 'مقدم من',
        'module & action': 'القسم والإجراء',
        'action summary': 'ملخص الإجراء',
        'proposed change payload (json):': 'بيانات التغيير المقترحة (JSON):',
        'super admin note (optional for approval, required for rejection):': 'ملاحظة المدير العام (اختيارية للموافقة، إلزامية للرفض):',
        'e.g. approved per phone confirmation / missing invoice copy': 'مثال: تمت الموافقة هاتفياً / تنقص نسخة الفاتورة',
        'reject request': 'رفض الطلب',
        'approve & apply': 'موافقة وتنفيذ',
        'review approval request': 'مراجعة طلب الموافقة',
        'inspect the submitted action details and approve or reject.': 'فحص تفاصيل الطلب المقدم والموافقة عليه أو رفضه.',
        'back to queue': 'العودة إلى القائمة',
        'request information': 'معلومات الطلب',
        'submitted action details and context': 'تفاصيل وسياق الإجراء المقدم',
        'proposed change payload': 'بيانات التغيير المقترحة',
        'json data of the requested change — review carefully before deciding': 'بيانات JSON للتغيير المطلوب — راجعها بعناية قبل اتخاذ القرار',
        'super admin decision': 'قرار المدير العام',
        'approve or reject this request. approval immediately applies the action.': 'وافق أو ارفض هذا الطلب. الموافقة تنفذ الإجراء فوراً.',
        'super admin note': 'ملاحظة المدير العام',
        '(optional for approval, required for rejection)': '(اختيارية للموافقة، وإلزامية للرفض)',
        'e.g. approved per phone confirmation / missing invoice — requires document upload first': 'مثال: تمت الموافقة هاتفياً / تنقص الفاتورة — يرجى رفع المستند أولاً',
        'rejection reason required': 'سبب الرفض مطلوب',
        'please enter a brief note explaining why this request was rejected.': 'يرجى كتابة ملاحظة توضح سبب رفض هذا الطلب.',
        'please enter a note explaining why this request was rejected.': 'يرجى كتابة ملاحظة توضح سبب رفض هذا الطلب.',
        'request approved & applied': 'تمت الموافقة وتنفيذ الطلب',
        'request rejected': 'تم رفض الطلب',
        'action failed': 'فشل الإجراء',
        'access restricted': 'وصول مقيد',
        'you do not have permission to access the maker-checker approval queue.': 'ليست لديك صلاحية الوصول إلى قائمة الموافقات.',
        'missing request id': 'معرّف الطلب مفقود',
        'request not found': 'الطلب غير موجود',
        'this approval request no longer exists.': 'لم يعد طلب الموافقة هذا موجوداً.',
        'the decision has already been made for this request.': 'تم اتخاذ القرار بشأن هذا الطلب مسبقاً.',
        'review note': 'ملاحظة المراجعة',
        'breadcrumb': 'مسار التنقل',
        'permissions:': 'الصلاحيات:',
        'view queue': 'عرض القائمة',
        'view (read)': 'عرض (قراءة)',
        'export / print': 'تصدير / طباعة',
        'maker-checker:': 'صانع - مدقق:',
        'edit needs approval': 'التعديل يتطلب موافقة',
        'delete needs approval': 'الحذف يتطلب موافقة',
        'all staff directory employees have login accounts': 'جميع موظفي الدليل لديهم حسابات دخول بالفعل',
        'direct account (non-staff)': 'حساب مباشر (غير مرتبط بموظف)',
        'approve requests': 'الموافقة على الطلبات',
        'reject requests': 'رفض الطلبات',
        'menu item is hidden from staff sidebar.': 'عنصر القائمة مخفي عن الشريط الجانبي للموظف.',
        'direct execute': 'تنفيذ مباشر',
        'no login sessions recorded yet for this user.': 'لم يتم تسجيل جلسات دخول لهذا المستخدم بعد.',
        'active now': 'نشط الآن',
        'in progress': 'قيد العمل',
        'logged out': 'تم تسجيل الخروج',
        'active session': 'جلسة نشطة',
        'blocked attempt': 'محاولة محظورة',
        'no details provided': 'لا توجد تفاصيل إضافية',
        'approval requested:': 'طلب موافقة:',
        'requested to': 'طلب تنفيذ',
        'changed values (diff):': 'القيم المعدّلة:',
        'rejection reason:': 'سبب الرفض:',
        'approval note:': 'ملاحظة الموافقة:',
        'no activities recorded for this user matching filters.': 'لا توجد أنشطة مسجلة لهذا المستخدم تطابق التصفية.',
        'no approval requests match the selected filters.': 'لا توجد طلبات موافقة تطابق التصفية المحددة.',
        'no users found matching your filters.': 'لم يتم العثور على مستخدمين يطابقون التصفية.',
        'pending approval': 'بانتظار الموافقة',
        '< prev': '< السابق',
        'next >': 'التالي >'
    });

    // Parameterized Dynamic String Patterns
    var PAGE_TITLE_AR_SUFFIXES = {
        'erp dashboard': 'لوحة التحكم الرئيسية',
        'sign in': 'تسجيل الدخول',
        'notification center': 'مركز الإشعارات',
        'user & role access': 'المستخدمون والصلاحيات',
        'user access form': 'نموذج صلاحيات المستخدم',
        'user profile & activity details': 'ملف المستخدم وسجل النشاط',
        'approval queue': 'قائمة الموافقات',
        'review approval request': 'مراجعة طلب الموافقة',
        'vehicles': 'المركبات',
        'vehicle registration': 'تسجيل مركبة',
        'customers': 'العملاء',
        'customer registration': 'تسجيل عميل',
        'leads': 'المهتمون',
        'sales': 'المبيعات',
        'vehicle sale': 'بيع مركبة',
        'accounting dashboard': 'لوحة المحاسبة',
        'bank & cash': 'البنوك والنقد',
        'expenses': 'المصروفات',
        'expense list': 'سجل المصروفات',
        'insurance': 'التأمين',
        'payroll': 'الرواتب والعمولات',
        'reports hub': 'التقارير الحكومية',
        'staff': 'الموظفون',
        'vehicle stock registration': 'تسجيل مخزون مركبة',
        'vehicles directory': 'دليل المركبات',
        'customer & lead registration': 'تسجيل العملاء والمهتمين',
        'customer directory': 'دليل العملاء',
        'leads directory': 'دليل المهتمين',
        'vehicle sales & delivery': 'مبيعات المركبات والتسليم',
        'sales records': 'سجل المبيعات',
        'dual accounting & vat hub': 'مركز المحاسبة المزدوجة والضريبة',
        'bank & cash treasury': 'خزينة البنوك والنقد',
        'account transactions & treasury': 'حسابات المعاملات والخزينة',
        'transaction ledger & vat control': 'دفتر المعاملات وضريبة القيمة المضافة',
        'record daily expense & payouts': 'تسجيل المصروفات والمدفوعات اليومية',
        'expense & disbursement ledger': 'دفتر المصروفات والمدفوعات',
        'erp dashboard - vat module': 'وحدة ضريبة القيمة المضافة',
        'erp dashboard - view vat records': 'سجلات ضريبة القيمة المضافة',
        'insurance policy registration': 'تسجيل بوليصة تأمين',
        'insurance policy directory': 'دليل بوالص التأمين',
        'advertisement & campaign registration': 'تسجيل الإعلانات والحملات',
        'campaign management': 'إدارة الحملات الإعلانية',
        'staff & hr registration': 'تسجيل الموظفين والموارد البشرية',
        'staff & salesperson directory': 'دليل الموظفين والمبيعات',
        'employee details & hr dossier': 'ملف الموظف والموارد البشرية',
        'monthly staff payroll & commission': 'رواتب وعمولات الموظفين الشهرية',
        'government & statutory reports center': 'مركز التقارير الحكومية والرسمية',
        'executive reports directory': 'دليل التقارير التنفيذية',
        'record master details': 'التفاصيل الكاملة للسجل'
    };

    // Phase 3 Dictionary: Accounts, Bank, Transactions, Expenses, VAT, Insurance, Ads, Staff, Payroll, 20 Gov Reports & Record Detail
    addTranslations({
        // --- Financial Accounting & Ledger Hub (accounting-dashboard.html) ---
        'financial accounting & ledger hub': 'مركز المحاسبة المالية ودفاتر الأستاذ',
        'sahara motors w.l.l. • kingdom of bahrain • commercial vehicle sales, margin accounting & consignor settlements.': 'سيارات الصحراء ذ.م.م • مملكة البحرين • مبيعات المركبات التجارية ومحاسبة الهامش وتسويات المودعين.',
        'executive vault active': 'الخزينة التنفيذية مفعلة',
        'lock (esc)': 'قفل (ESC)',
        'emergency panic lock (or press esc)': 'قفل طوارئ فوري (أو اضغط ESC)',
        'new vehicle sale': 'بيع مركبة جديدة',
        'petty cash': 'الصندوق النثري',
        'internal realized profit': 'الربح المحقق الداخلي',
        'our account': 'حساب المعرض',
        'after owner reserve & vehicle prep costs': 'بعد مستحقات المالك ومصاريف تجهيز المركبة',
        'taxable sales margin': 'هامش المبيعات الخاضع للضريبة',
        'vat margin scheme': 'نظام هامش الربح الضريبي',
        'calculated margin on vehicle supplies': 'الهامش المحتسب على توريدات المركبات',
        'vat output (10%)': 'ضريبة المخرجات (10%)',
        'standard rate': 'النسبة الأساسية',
        'tax collected on qualifying margin supply': 'الضريبة المحصلة على توريدات الهامش المؤهلة',
        'consignor liabilities': 'التزامات المودعين',
        'outstanding balance due to car owners': 'الرصيد المتبقي المستحق لمالكي السيارات',
        'petty cash in till': 'رصيد الصندوق النثري',
        'running till': 'الصندوق الجاري',
        'fuel, traffic fees, daily imprest records': 'الوقود، رسوم المرور، والسجلات النثرية اليومية',
        'executive commercial p&l': 'الأرباح والخسائر التجارية التنفيذية',
        '1. vehicle sales & vat ledger': '1. دفتر مبيعات المركبات وضريبة القيمة المضافة',
        '2. consignor settlements': '2. تسويات المودعين (عرض وبيع)',
        '3. petty cash & overheads': '3. الصندوق النثري والمصاريف الثابتة',
        'internal business ledger (our purposes)': 'دفتر الأعمال الداخلي (الأرباح الفعلية)',
        'direct tracking of gross sales, owner reserved payouts, preparation expenses, and true company net profit.': 'تتبع مباشر لإجمالي المبيعات ومستحقات الملاك ومصاريف التجهيز وصافي ربح الشركة الفعلي.',
        'entry id': 'رقم القيد',
        'vehicle / reg': 'المركبة / اللوحة',
        'buyer': 'المشتري',
        'sold price': 'سعر البيع',
        'for owner / consignor': 'للمالك / المودع',
        'net profit': 'صافي الربح',
        'profit + vat': 'الربح + الضريبة',
        'payment': 'الدفع',
        'vehicle sales & vat ledger': 'دفتر مبيعات المركبات وضريبة القيمة المضافة',
        'showroom vehicle sales, profit margin scheme & statutory 10% vat • kingdom of bahrain': 'مبيعات سيارات المعرض ونظام هامش الربح وضريبة 10% • مملكة البحرين',
        'for owner': 'للمالك',
        'addition ex': 'إضافة إضافية',
        'incl vat (margin + 10%)': 'شامل الضريبة (الهامش + 10%)',
        'consignor owner settlements (park & sale payables)': 'تسويات ملاك السيارات (مستحقات العرض والبيع)',
        'track disbursements owed to customer car owners after deducting showroom prep charges.': 'تتبع المستحقات الواجب صرفها لملاك السيارات بعد خصم تكاليف التجهيز.',
        'settlement id': 'رقم التسوية',
        'consignor (owner)': 'المودع (المالك)',
        'cpr / contact': 'البطاقة الذكية / الهاتف',
        'agreed reserve': 'المبلغ المتفق عليه',
        'deductions': 'الخصومات',
        'net payable': 'الصافي المستحق',
        'balance due': 'الرصيد المتبقي',
        'petty cash & monthly overheads register': 'سجل الصندوق النثري والمصاريف الشهرية الثابتة',
        'imprest till register, commercial showroom lease facility, and recurring monthly expenses.': 'سجل العهدة النقدية، إيجار المعرض التجاري، والمصاريف التشغيلية الشهرية.',
        'petty cash register (imprest till)': 'سجل الصندوق النثري (العهدة)',
        'daily petrol, stationery, and traffic charges': 'الوقود اليومي والقرطاسية ورسوم المرور',
        'new entry': 'قيد جديد',
        'purpose / recipient': 'الغرض / المستفيد',
        'cash in': 'وارد نقدي',
        'cash out': 'صادر نقدي',
        'balance': 'الرصيد',
        'monthly operating overheads': 'المصاريف التشغيلية الشهرية',
        'fixed showroom commitments': 'التزامات المعرض الثابتة',
        'showroom rent': 'إيجار المعرض',
        'commercial lease facility': 'عقد الإيجار التجاري',
        'staff salaries': 'رواتب الموظفين',
        'showroom sales and management staff': 'موظفو المبيعات والإدارة في المعرض',
        'tamkeen support': 'دعم تمكين',
        'government labour agent fees': 'رسوم العمل الحكومية',
        'ewa utility bill': 'فاتورة الكهرباء والماء (EWA)',
        'electricity & water authority': 'هيئة الكهرباء والماء',
        'lmra monthly fees': 'رسوم هيئة تنظيم سوق العمل (LMRA)',
        'labour market regulatory authority': 'هيئة تنظيم سوق العمل',
        'total monthly overheads': 'إجمالي المصاريف الشهرية',
        'dual-ledger reconciliation': 'مطابقة الدفاتر المزدوجة',
        'side-by-side accounting audit': 'تدقيق محاسبي متوازي',
        'log petty cash transaction': 'تسجيل حركة الصندوق النثري',
        'transaction type': 'نوع المعاملة',
        'cash out / disbursed (expense)': 'صادر نقدي / مصروف',
        'cash in / imprest replenishment': 'وارد نقدي / تغذية العهدة',
        'amount (bhd)': 'المبلغ (د.ب)',
        'purpose / particulars': 'الغرض / التفاصيل',
        'received by / paid to': 'استلم بواسطة / صُرف إلى',
        'save transaction': 'حفظ المعاملة',
        'search across current ledger...': 'ابحث في الدفتر الحالي...',
        'search across vehicle sales & vat ledger...': 'ابحث في دفتر مبيعات المركبات والضريبة...',
        'search across consignor settlements ledger...': 'ابحث في دفتر تسويات المودعين...',
        'search across petty cash & overheads...': 'ابحث في الصندوق النثري والمصاريف...',
        'search across executive p&l ledger...': 'ابحث في دفتر الأرباح والخسائر...',
        'from date': 'من تاريخ',
        'to date': 'إلى تاريخ',
        'reset date filter': 'إعادة تعيين التاريخ',
        'no internal sales transactions recorded yet.': 'لا توجد معاملات مبيعات داخلية مسجلة بعد.',
        'no statutory vat entries found.': 'لم يتم العثور على قيود ضريبة مضافة رسمية.',
        'no consignment owner settlements pending.': 'لا توجد تسويات ملاك معلقة.',
        'no petty cash records found.': 'لا توجد سجلات للصندوق النثري.',
        'paid in full': 'مدفوع بالكامل',
        'petty cash updated': 'تم تحديث الصندوق النثري',
        'disburse payment': 'صرف دفعة',
        'view settlement voucher': 'عرض سند التسوية',
        'disburse owner settlement': 'صرف تسوية المالك',
        'confirm payout': 'تأكيد الصرف',
        'print official receipt': 'طباعة الإيصال الرسمي',
        'ledger exported successfully': 'تم تصدير الدفتر بنجاح',
        'official vehicle sales & vat ledger exported as excel workbook.': 'تم تصدير دفتر مبيعات المركبات والضريبة كملف إكسل.',
        'benefit pay (online)': 'بنفت باي (إلكتروني)',
        'bank cheque / wire': 'شيك / تحويل بنكي',
        'cash handover (petty cash till)': 'تسليم نقدي (من الصندوق)',
        'benefitpay corporate - 39112233': 'بنفت باي للشركات - 39112233',
        'ahli united bank (aub) - a/c 441029': 'البنك الأهلي المتحد - حساب 441029',
        'national bank of bahrain (nbb) - a/c 1002345': 'بنك البحرين الوطني - حساب 1002345',
        'bank of bahrain & kuwait (bbk) - a/c 991204': 'بنك البحرين والكويت - حساب 991204',

        // --- Bank & Cash Treasury (bank-cash.html) ---
        'bank & cash treasury': 'خزينة البنوك والنقد',
        'live balances across bahrain banks, benefitpay, and showroom petty cash till synced with sales, expenses, settlements & payroll.': 'أرصدة حية عبر البنوك البحرينية وبنفت باي وصندوق المعرض متزامنة مع المبيعات والمصروفات والتسويات والرواتب.',
        'opening balances': 'الأرصدة الافتتاحية',
        'deposit / transfer': 'إيداع / تحويل',
        'record entry': 'تسجيل قيد',
        'total liquid treasury': 'إجمالي السيولة النقدية',
        'showroom cash & petty till': 'نقد المعرض والصندوق النثري',
        'bank & benefitpay accounts': 'حسابات البنوك وبنفت باي',
        "today's net cashflow": 'صافي التدفق النقدي لليوم',
        'all accounts': 'جميع الحسابات',
        'showroom cash till': 'صندوق المعرض النقدي',
        'ahli united bank (aub)': 'البنك الأهلي المتحد (AUB)',
        'national bank of bahrain (nbb)': 'بنك البحرين الوطني (NBB)',
        'bank of bahrain & kuwait (bbk)': 'بنك البحرين والكويت (BBK)',
        'benefitpay corporate': 'بنفت باي للشركات',
        'all erp modules': 'جميع أقسام النظام',
        'vehicle sales': 'مبيعات المركبات',
        'to account (destination)': 'إلى الحساب (الوجهة)',
        'transfer date': 'تاريخ التحويل',
        'bank deposit slip / reference': 'إيصال الإيداع البنكي / المرجع',
        'remarks / narration': 'البيان / الملاحظات',
        'confirm transfer': 'تأكيد التحويل',
        'record direct bank / cash entry': 'تسجيل قيد بنكي أو نقدي مباشر',
        'account / vault': 'الحساب / الخزينة',
        'flow direction': 'اتجاه التدفق',
        'deposit / inflow (+)': 'إيداع / وارد (+)',
        'withdrawal / charge (-)': 'سحب / مصروف (-)',
        'entry date': 'تاريخ القيد',
        'counterparty / bank': 'الطرف المقابل / البنك',
        'reference no.': 'رقم المرجع',
        'particulars / description': 'التفاصيل / الوصف',
        'save entry': 'حفظ القيد',
        'configure opening balances': 'ضبط الأرصدة الافتتاحية',
        'set starting bank statement and cash drawer opening balances before live transactions:': 'حدد الأرصدة الافتتاحية لكشوف البنوك والصندوق النقدي قبل الحركات الحية:',
        'update balances': 'تحديث الأرصدة',
        'negative balance / overdraft warning:': 'تحذير رصيد سالب / سحب على المكشوف:',
        'verify opening balance or inter-bank transfer': 'تحقق من الرصيد الافتتاحي أو التحويل بين الحسابات',
        'overdraft': 'سحب على المكشوف',
        'no bank or cash transactions found matching your filters.': 'لم يتم العثور على حركات بنكية أو نقدية تطابق التصفية.',
        'ref / id': 'المرجع / الرقم',
        'account': 'الحساب',
        'source module': 'القسم المصدر',
        'party': 'الطرف',
        'particulars': 'التفاصيل',
        'mode': 'الوسيلة',
        'reference': 'المرجع',
        'inflow (bhd)': 'وارد (د.ب)',
        'outflow (bhd)': 'صادر (د.ب)',
        'delete treasury record?': 'حذف سجل الخزينة؟',
        'deleted': 'تم الحذف',
        'treasury record removed.': 'تمت إزالة سجل الخزينة.',
        'no data': 'لا توجد بيانات',
        'there are no bank or cash entries to export.': 'لا توجد قيود بنكية أو نقدية للتصدير.',
        'transfer recorded': 'تم تسجيل التحويل',
        'entry saved': 'تم حفظ القيد',
        'balances updated': 'تم تحديث الأرصدة',
        'opening account balances saved.': 'تم حفظ الأرصدة الافتتاحية للحسابات.',
        'search ref, party, bank, particulars...': 'ابحث بالمرجع، الطرف، البنك، التفاصيل...',

        // --- Account Transactions & VAT Control ---
        'accounts & vat control center': 'مركز التحكم بالحسابات والضريبة',
        'daily cash/bank, receivable/payable, vat return and audit control.': 'التدفق النقدي والبنكي اليومي، الذمم، الإقرارات الضريبية والرقابة.',
        'daily cash flow': 'التدفق النقدي اليومي',
        'daily bank flow': 'التدفق البنكي اليومي',
        'receivable': 'ذمم مدينة (لنا)',
        'payable': 'ذمم دائنة (علينا)',
        'vat collected (output)': 'ضريبة محصلة (مخرجات)',
        'vat paid (input)': 'ضريبة مدفوعة (مدخلات)',
        'vat payable': 'صافي الضريبة المستحقة',
        'net loss': 'صافي الخسارة',
        'total revenue': 'إجمالي الإيرادات',
        'record transaction': 'تسجيل معاملة',
        'transaction id': 'رقم المعاملة',
        'related module': 'القسم المرتبط',
        'select module': 'اختر القسم',
        'transaction': 'معاملة',
        'related record': 'السجل المرتبط',
        'select record': 'اختر السجل',
        'method': 'الطريقة',
        'bank': 'بنك',
        'vat (bhd)': 'الضريبة (د.ب)',
        'reference id': 'رقم المرجع',
        'description': 'الوصف',
        'proof document': 'مستند الإثبات',
        'vat return register': 'سجل الإقرارات الضريبية',
        'return id': 'رقم الإقرار',
        'filing date': 'تاريخ التقديم',
        'period from': 'الفترة من',
        'period to': 'الفترة إلى',
        'output vat': 'ضريبة المخرجات',
        'input vat': 'ضريبة المدخلات',
        'net vat': 'صافي الضريبة',
        'draft': 'مسودة',
        'filed': 'تم التقديم',
        'audit file': 'ملف التدقيق',
        'save vat return': 'حفظ الإقرار الضريبي',
        'transaction ledger & vat control': 'دفتر المعاملات وضريبة القيمة المضافة',
        'general ledger audit trail, multi-installment credit/debit records, and vat returns filing register.': 'سجل تدقيق الأستاذ العام، حركات الدائن والمدين، وسجل تقديم إقرارات الضريبة.',
        'show vat return register': 'عرض سجل الإقرارات الضريبية',
        'hide register': 'إخفاء السجل',
        'vat return filing register': 'سجل تقديم إقرارات ضريبة القيمة المضافة',
        'national bureau for revenue (nbr) quarterly filing history & input/output tax summary.': 'سجل الإقرارات الربع سنوية للجهاز الوطني للإيرادات وملخص ضريبة المخرجات والمدخلات.',
        'proof doc': 'مستند الإثبات',
        'ref id': 'المرجع',

        // --- Expenses & Payouts (expenses.html, expense-tables.html) ---
        'daily expense & payout registration': 'تسجيل المصروفات والمدفوعات اليومية',
        'record vehicle preparation repairs, vendor bills, multiple installment disbursements, and operating overheads.': 'تسجيل تكاليف تجهيز المركبات، فواتير الموردين، الدفعات المتعددة، والمصاريف التشغيلية.',
        'view expense ledger': 'عرض دفتر المصروفات',
        '1. expense classification & purpose': '1. تصنيف المصروف والغرض',
        'vehicle direct cost': 'تكلفة مباشرة للمركبة',
        'repairs, bodywork, passing, detailing': 'إصلاحات، سمكرة، فحص مرور، تلميع',
        'showroom overhead': 'مصروف تشغيلي للمعرض',
        'rent, ewa utilities, fuel, staff pantry': 'الإيجار، الكهرباء والماء، الوقود، الضيافة',
        'direct payout / person': 'صرف مباشر / لشخص',
        'consignor advance, staff commission, refund': 'دفعة لمودع، عمولة موظف، استرداد',
        'voucher reference #': 'رقم مرجع السند #',
        'expense date': 'تاريخ المصروف',
        'expense category': 'فئة المصروف',
        '2. vehicle stock association & landed cost impact': '2. ربط المركبة وأثر التكلفة',
        'target inventory vehicle': 'المركبة المستهدفة بالمخزون',
        'select vehicle to capitalize repair expenses into stock landed cost or consignor settlement.': 'اختر المركبة لإضافة مصاريف الصيانة إلى تكلفتها أو تسوية المودع.',
        'cost allocation policy': 'سياسة توزيع التكلفة',
        'showroom landed cost (own inventory)': 'إضافة لتكلفة مخزون المعرض',
        'consignor deduction (park & sale settlement)': 'خصم من مستحقات المودع (عرض وبيع)',
        '3. payee / supplier & bill reference': '3. المستفيد / المورد ومرجع الفاتورة',
        'payee / vendor name': 'اسم المستفيد / المورد',
        'payee phone / mobile': 'هاتف المستفيد / الجوال',
        'payee cpr / cr / trn': 'البطاقة الذكية / السجل / الرقم الضريبي للمستفيد',
        'vendor tax invoice / bill #': 'رقم الفاتورة الضريبية للمورد #',
        'bahrain vat treatment (nbr)': 'المعاملة الضريبية في البحرين (NBR)',
        'standard 10% vat (claimable input tax)': 'ضريبة قياسية 10% (مدخلات قابلة للاسترداد)',
        '0% zero-rated / exempt / government fee': '0% صفري / معفى / رسوم حكومية',
        '4. financial amounts & tax calculation (bhd 3 decimals)': '4. المبالغ المالية واحتساب الضريبة (3 خانات عشرية)',
        'net expense amount (bhd)': 'صافي مبلغ المصروف (د.ب)',
        'input vat amount (10% bhd)': 'مبلغ ضريبة المدخلات 10% (د.ب)',
        'total bill amount (bhd)': 'إجمالي مبلغ الفاتورة (د.ب)',
        '5. payment disbursement & multi-installment schedule': '5. الصرف وجدول الأقساط المتعددة',
        'supports full, partial advances, and multiple installments': 'يدعم السداد الكامل، الدفعات المقدمة، والأقساط المتعددة',
        'payment status policy': 'سياسة حالة الدفع',
        'full payment (paid in full today)': 'دفع كامل (مسدد بالكامل اليوم)',
        'partial / advance payment (pay in installments)': 'دفع جزئي / مقدم (على دفعات)',
        'due / unpaid bill (pay later)': 'فاتورة مستحقة / غير مدفوعة (الدفع لاحقاً)',
        'amount paid / disbursed now (bhd)': 'المبلغ المدفوع / المصروف الآن (د.ب)',
        'remaining balance due (bhd)': 'الرصيد المتبقي المستحق (د.ب)',
        'disbursement mode': 'طريقة الصرف',
        'petty cash till (showroom cashier)': 'الصندوق النثري (أمين صندوق المعرض)',
        'benefitpay qr / mobile': 'بنفت باي (QR / الجوال)',
        'cheque payout': 'صرف بشيك',
        'corporate debit/credit card': 'بطاقة خصم / ائتمان الشركة',
        'cheque / transaction reference': 'رقم الشيك / مرجع التحويل',
        'disbursed / paid by': 'صُرف بواسطة',
        '6. operational remarks & bill document upload': '6. الملاحظات التشغيلية ورفع الفاتورة',
        'expense description & particulars': 'وصف وتفاصيل المصروف',
        'attach scanned bill / invoice / receipt': 'إرفاق صورة الفاتورة / الإيصال',
        'attach physical vendor bill or receipt slip for auditing (pdf, png, jpg accepted).': 'أرفق فاتورة المورد أو إيصال الدفع للتدقيق (PDF, PNG, JPG).',
        'review & save expense': 'مراجعة وحفظ المصروف',
        'expense & disbursement voucher audit preview': 'معاينة تدقيق سند المصروف والصرف',
        'confirm voucher classification, vat input tax, and multi-installment schedule before saving.': 'تأكد من تصنيف السند وضريبة المدخلات وجدول الدفعات قبل الحفظ.',
        'confirm & save expense voucher': 'تأكيد وحفظ سند المصروف',
        'daily expense & payout ledger': 'دفتر المصروفات والمدفوعات اليومية',
        'audit trail for vehicle overhaul costs, multi-installment vendor disbursements, and operating overheads.': 'سجل تدقيق لتكاليف صيانة المركبات ومدفوعات الموردين والمصاريف التشغيلية.',
        'total invoiced / bill': 'إجمالي الفواتير',
        'total disbursed / paid': 'إجمالي المدفوع / المصروف',
        'outstanding due balance': 'الرصيد المستحق المتبقي',
        'claimable input vat (10%)': 'ضريبة المدخلات المستردة (10%)',
        'vehicle direct': 'مباشر على المركبة',
        'direct payout': 'صرف مباشر',
        'record expense': 'تسجيل مصروف',
        'partial (due)': 'جزئي (متبقي)',
        'unpaid / due': 'غير مدفوع / مستحق',
        'unpaid (due)': 'غير مدفوع (مستحق)',
        'show:': 'عرض:',
        'voucher / date': 'السند / التاريخ',
        'payee / vendor': 'المستفيد / المورد',
        'category': 'الفئة',
        'target vehicle': 'المركبة المستهدفة',
        'total bill': 'إجمالي الفاتورة',
        'paid amount': 'المبلغ المدفوع',
        'expense & disbursement voucher statement': 'كشف سند المصروف والمدفوعات',
        'complete voucher audit record including multi-installment disbursement timeline.': 'سجل تدقيق السند الكامل شاملاً دفعات الصرف المتعددة.',
        'print voucher': 'طباعة السند',
        'record next installment payment': 'تسجيل دفعة القسط التالي',
        'voucher id:': 'رقم السند:',
        'payee / vendor:': 'المستفيد / المورد:',
        'previously paid:': 'المدفوع سابقاً:',
        'remaining due:': 'المتبقي المستحق:',
        'installment amount to disburse (bhd)': 'مبلغ الدفعة المراد صرفه (د.ب)',
        'corporate card': 'بطاقة الشركة',
        'bank account': 'الحساب البنكي',
        'cheque # or bank transaction reference': 'رقم الشيك أو مرجع التحويل البنكي',
        'disbursed by': 'صُرف بواسطة',
        'installment note / remarks': 'ملاحظة القسط',
        'save & disburse payment': 'حفظ وصرف الدفعة',
        'no expense or payout records found': 'لم يتم العثور على سجلات مصروفات أو مدفوعات',
        'try adjusting your search criteria, type scenario, or date filters.': 'جرّب تعديل معايير البحث أو نوع المصروف أو التواريخ.',
        'consignor payout': 'صرف للمودع',
        'expense voucher recorded!': 'تم تسجيل سند المصروف!',
        'record another': 'تسجيل آخر',
        'installment recorded!': 'تم تسجيل الدفعة!',

        // --- VAT Module & Tables (vat.html, vat-tables.html) ---
        'create add vat': 'إضافة سجل ضريبة القيمة المضافة',
        'calculate quarterly vat submissions, margins, and upload documentation.': 'احتساب الإقرارات الربع سنوية وهوامش الربح ورفع المستندات.',
        'view vat details': 'عرض تفاصيل الضريبة',
        'quick master data lookup (auto-fill form)': 'بحث سريع من البيانات الرئيسية (تعبئة تلقائية)',
        'select existing customer profile': 'اختر ملف عميل حالي',
        '-- choose customer --': '-- اختر العميل --',
        'select a profile to auto-fill customer details below.': 'اختر ملفاً لتعبئة بيانات العميل أدناه تلقائياً.',
        '1. customer & company information': '1. معلومات العميل والشركة',
        'vat record id': 'رقم سجل الضريبة',
        'customer / company name': 'اسم العميل / الشركة',
        'cpr number / vat number': 'البطاقة الذكية / الرقم الضريبي',
        'contact number': 'رقم التواصل',
        'e-mail address': 'البريد الإلكتروني',
        '2. quarterly period & deadlines': '2. الفترة الربع سنوية والمواعيد النهائية',
        'period start date': 'تاريخ بداية الفترة',
        'period end date': 'تاريخ نهاية الفترة',
        'filing quarter (auto-generated)': 'الربع الضريبي (تلقائي)',
        'submission month (auto-generated)': 'شهر التقديم (تلقائي)',
        '3. financial specifications & computations': '3. المواصفات والحسابات المالية',
        'total purchase amount (bhd)': 'إجمالي مبلغ المشتريات (د.ب)',
        'total sales amount (bhd)': 'إجمالي مبلغ المبيعات (د.ب)',
        'profit margin (bhd)': 'هامش الربح (د.ب)',
        'profit margin (%)': 'هامش الربح (%)',
        'full margin (%)': 'الهامش الكامل (%)',
        'vat amount (bhd)': 'مبلغ الضريبة (د.ب)',
        'output vat calculated at the standard rate.': 'ضريبة المخرجات المحتسبة بالنسبة القياسية.',
        'submitted': 'تم التقديم',
        'document attachment': 'مرفق المستند',
        'upload invoice receipt or filing records (pdf/image).': 'ارفع إيصال الفاتورة أو مستندات الإقرار (PDF/صورة).',
        'remarks / notes': 'ملاحظات',
        'save vat details': 'حفظ تفاصيل الضريبة',
        'filing deadlines approaching or overdue!': 'موعد تقديم الضريبة يقترب أو متأخر!',
        'one or more of your active vat returns has exceeded its submission quarter deadline. please finalize submissions immediately.': 'تجاوز واحد أو أكثر من الإقرارات الضريبية موعد التقديم الربع سنوي. يرجى استكمال التقديم فوراً.',
        'search register': 'بحث في السجل',
        'date range': 'نطاق التاريخ',
        'filing quarter': 'الربع الضريبي',
        'all quarters': 'جميع الأرباع',
        'q1 (jan - mar)': 'الربع الأول (يناير - مارس)',
        'q2 (apr - jun)': 'الربع الثاني (أبريل - يونيو)',
        'q3 (jul - sep)': 'الربع الثالث (يوليو - سبتمبر)',
        'q4 (oct - dec)': 'الربع الرابع (أكتوبر - ديسمبر)',
        'vat registry ledger': 'سجل ضريبة القيمة المضافة',
        'add vat record': 'إضافة سجل ضريبي',
        'vat id': 'رقم الضريبة',
        'customer / cpr': 'العميل / البطاقة',
        'quarter & dates': 'الربع والتواريخ',
        'purchases': 'المشتريات',
        'sales': 'المبيعات',
        'doc': 'المستند',
        'full vat record specifications (landscape)': 'المواصفات الكاملة لسجل الضريبة',
        'print vat record': 'طباعة سجل الضريبة',

        // --- Insurance Module (insurance.html, insurance-tables.html) ---
        'vehicle insurance policy registration': 'تسجيل بوليصة تأمين مركبة',
        'register and manage vehicle insurance policies with auto calculations, provider commissions & expiry tracking': 'تسجيل وإدارة بوالص تأمين المركبات مع الحسابات التلقائية وعمولات الشركات وتتبع الانتهاء',
        'view insurance policies': 'عرض بوالص التأمين',
        'select existing customer': 'اختر عميلاً مسجلاً',
        'select existing vehicle': 'اختر مركبة مسجلة',
        '-- choose vehicle --': '-- اختر المركبة --',
        'select a stock vehicle to auto-fill technical details below.': 'اختر مركبة من المخزون لتعبئة التفاصيل الفنية أدناه تلقائياً.',
        '1. customer & policy identification': '1. تعريف العميل والبوليصة',
        'internal record id': 'رقم السجل الداخلي',
        'insurance policy number': 'رقم بوليصة التأمين',
        'cpr number': 'رقم البطاقة الذكية',
        '2. vehicle specifications': '2. مواصفات المركبة',
        'registration number': 'رقم التسجيل / اللوحة',
        'chassis / vin number': 'رقم الشاصي (VIN)',
        'seat capacity': 'سعة المقاعد',
        '3. policy coverage & expiry controls': '3. تغطية البوليصة وضوابط الانتهاء',
        'insurance co': 'شركة التأمين',
        '-- choose provider --': '-- اختر شركة التأمين --',
        'expired': 'منتهي الصلاحية',
        'start date': 'تاريخ البدء',
        'auto-calculates 1-year policy coverage.': 'يحسب تغطية سنة واحدة تلقائياً.',
        'insurance end date': 'تاريخ انتهاء التأمين',
        'tracked separately from insurance.': 'يُتتبع بشكل منفصل عن التأمين.',
        'document attachment (pdf/jpg/png)': 'مرفق الوثيقة (PDF/JPG/PNG)',
        'upload policy scan for verification.': 'ارفع صورة البوليصة للتحقق.',
        'automated expiry alerts': 'تنبيهات الانتهاء التلقائية',
        '90 days reminder': 'تذكير قبل 90 يوماً',
        '30 days reminder': 'تذكير قبل 30 يوماً',
        '10 days reminder (urgent)': 'تذكير قبل 10 أيام (عاجل)',
        'automatically pushes alerts to the notification center and highlights expiring policies in the registry.': 'يرسل تنبيهات تلقائية إلى مركز الإشعارات ويميز البوالص القريبة من الانتهاء.',
        '4. premium & commission breakdown': '4. تفاصيل القسط والعمولة',
        'gross premium (bhd)': 'إجمالي القسط (د.ب)',
        'vehicle insured value (bhd)': 'قيمة المركبة المؤمن عليها (د.ب)',
        'net payable to company (bhd)': 'الصافي المستحق للشركة (د.ب)',
        'commission rate (%)': 'نسبة العمولة (%)',
        'commission amount (bhd)': 'مبلغ العمولة (د.ب)',
        'save insurance policy': 'حفظ بوليصة التأمين',
        'policy directory': 'دليل بوالص التأمين',
        'track vehicle insurance policies, underwriter coverage, gdt inspection dates & commission earnings.': 'تتبع بوالص تأمين المركبات، التغطية، مواعيد فحص المرور وأرباح العمولات.',
        'add new policy': 'إضافة بوليصة جديدة',
        'provider:': 'الشركة:',
        'all providers': 'جميع الشركات',
        'sort:': 'ترتيب:',
        'expiring soonest': 'ينتهي قريباً',
        'expiring latest': 'ينتهي لاحقاً',
        'policy id': 'رقم البوليصة',
        'vehicle info': 'بيانات المركبة',
        'expiry date': 'تاريخ الانتهاء',
        'net amount': 'المبلغ الصافي',
        'document': 'المستند',
        'full policy specification (landscape record)': 'المواصفات الكاملة للبوليصة',
        'print policy': 'طباعة البوليصة',
        'no matching insurance policies found in registry.': 'لم يتم العثور على بوالص تأمين مطابقة في السجل.',
        'unlinked customer': 'عميل غير مرتبط',
        'unlinked — assign vehicle': 'غير مرتبط — عيّن مركبة',
        'delete policy?': 'حذف البوليصة؟',
        'yes, delete permanent': 'نعم، حذف نهائي',

        // --- Advertisement & Campaigns (advertisement.html, advertisement-tables.html) ---
        'advertisement & campaign registration': 'تسجيل الإعلانات والحملات',
        'platform tracking, multi-channel broadcast, re-ad scheduling & conversion analytics': 'تتبع المنصات، النشر متعدد القنوات، جدولة إعادة النشر وتحليلات التحويل',
        'view campaign list': 'عرض قائمة الحملات',
        'active ads': 'الإعلانات النشطة',
        'expired ads': 'الإعلانات المنتهية',
        'repost required': 'مطلوب إعادة النشر',
        'platforms active': 'المنصات النشطة',
        'sold conv. rate': 'نسبة التحويل للبيع',
        '1. general ad & vehicle campaign details': '1. التفاصيل العامة للحملة والمركبة',
        'ad campaign id': 'رقم الحملة الإعلانية',
        'vehicle stock no / name': 'رقم مخزون / اسم المركبة',
        'select vehicle stock': 'اختر مخزون المركبة',
        'ad display name': 'اسم العرض الإعلاني',
        'ad start date': 'تاريخ بدء الإعلان',
        'ad expiry date': 'تاريخ انتهاء الإعلان',
        'next repost date': 'تاريخ إعادة النشر القادم',
        'ad status': 'حالة الإعلان',
        'posted': 'منشور',
        'sold (close ad)': 'مباع (إغلاق الإعلان)',
        'sold (closed)': 'مباع (مغلق)',
        'responsible marketer (staff directory)': 'المسوّق المسؤول (دليل الموظفين)',
        'select staff marketer': 'اختر المسوّق المسؤول',
        'ad budget / paid amount (bhd)': 'ميزانية الإعلان / المبلغ المدفوع (د.ب)',
        '2. select advertising platforms': '2. اختيار منصات الإعلان',
        'click to select all channels where this campaign will be syndicated:': 'انقر لاختيار جميع القنوات التي سيتم نشر الحملة عليها:',
        '3. campaign remarks & creative parameters': '3. ملاحظات الحملة وإعدادات المحتوى',
        'campaign remarks / notes': 'ملاحظات الحملة',
        'save & launch advertisement': 'حفظ وإطلاق الإعلان',
        'reset form': 'إعادة تعيين النموذج',
        'campaign management': 'إدارة الحملات الإعلانية',
        'create, track and manage marketing campaigns across platforms.': 'إنشاء وتتبع وإدارة الحملات التسويقية عبر المنصات.',
        'add campaign': 'إضافة حملة',
        'all platforms': 'جميع المنصات',
        'all staff': 'جميع الموظفين',
        'active & legacy campaign records': 'سجلات الحملات النشطة والسابقة',
        'all current and past marketing campaigns in one place.': 'جميع الحملات التسويقية الحالية والسابقة في مكان واحد.',
        'ad id': 'رقم الإعلان',
        'campaign title': 'عنوان الحملة',
        'dates (start / expiry)': 'التواريخ (البدء / الانتهاء)',
        'repost date': 'تاريخ إعادة النشر',
        'platforms': 'المنصات',
        'budget (bhd)': 'الميزانية (د.ب)',
        'leads / cpl / roi': 'المهتمون / التكلفة / العائد',
        'close details': 'إغلاق التفاصيل',
        'edit advertisement details': 'تعديل تفاصيل الإعلان',
        'assigned staff (responsible)': 'الموظف المسؤول',
        'ad budget (bhd)': 'ميزانية الإعلان (د.ب)',
        'selected advertising platforms': 'المنصات الإعلانية المختارة',
        'performance metrics & conversion': 'مؤشرات الأداء والتحويل',
        'total views': 'إجمالي المشاهدات',
        'inquiries': 'الاستفسارات',
        'whatsapp clicks': 'نقرات واتساب',
        'campaign remarks': 'ملاحظات الحملة',
        'save changes': 'حفظ التغييرات',
        'no campaign records found': 'لا توجد سجلات حملات',
        'there are no campaigns matching your current filters.': 'لا توجد حملات تطابق التصفية الحالية.',
        'mark as sold': 'تحديد كمباع',
        'mark as sold?': 'تحديد كمباع؟',
        'yes, mark as sold': 'نعم، حدد كمباع',

        // --- Staff, HR Dossier & Payroll (salesperson.html, salesperson-tables.html, staff-details.html, payroll.html) ---
        'staff & hr registration': 'تسجيل الموظفين والموارد البشرية',
        'register staff profiles, compensation slabs, volume commission tiers & residency details': 'تسجيل ملفات الموظفين، هيكل الرواتب، شرائح عمولة المبيعات وبيانات الإقامة',
        'view staff directory': 'عرض دليل الموظفين',
        '1. staff profile & core identity': '1. الملف الشخصي والهوية للموظف',
        'staff id': 'رقم الموظف',
        'staff name': 'اسم الموظف',
        'role / designation': 'المسمى الوظيفي',
        'select role': 'اختر الوظيفة',
        'showroom coordinator': 'منسق المعرض',
        'mechanic': 'ميكانيكي',
        'driver': 'سائق',
        'bahrain address': 'العنوان في البحرين',
        'office': 'مكتب',
        'shop': 'محل',
        '2. compensation, salary & volume commission': '2. الرواتب والبدلات وعمولات المبيعات',
        'basic salary (bhd)': 'الراتب الأساسي (د.ب)',
        'monthly allowance (bhd)': 'البدلات الشهرية (د.ب)',
        'sio contribution (company paid bhd)': 'مساهمة التأمينات SIO (على الشركة - د.ب)',
        'commission structure': 'هيكل العمولة',
        'tiered slabs based on cars sold (volume)': 'شرائح متدرجة حسب عدد السيارات المباعة',
        'fixed amount per car (bhd)': 'مبلغ ثابت لكل سيارة (د.ب)',
        'percentage of dealer profit (%)': 'نسبة من ربح المعرض (%)',
        'fixed commission value': 'قيمة العمولة الثابتة',
        'cars sold volume slabs (per car commission incentive)': 'شرائح عمولة حجم المبيعات (لكل سيارة)',
        'tiered volume system': 'نظام الشرائح المتدرجة',
        'tier 1: up to 5 cars (1 – 5)': 'الشريحة 1: حتى 5 سيارات (1 - 5)',
        'tier 2: 6 to 10 cars (6 – 10)': 'الشريحة 2: 6 إلى 10 سيارات (6 - 10)',
        'tier 3: above 10 cars (11+)': 'الشريحة 3: أكثر من 10 سيارات (11+)',
        '3. employment timeline & status': '3. الجدول الوظيفي والحالة',
        'joining date': 'تاريخ الانضمام',
        'employment status': 'حالة التوظيف',
        'inactive': 'غير نشط',
        'terminated': 'منتهي الخدمة',
        'medical / sick leave': 'إجازة مرضية / طبية',
        'medical': 'طبي',
        'runaway': 'هروب / تغيب',
        'payroll month': 'شهر الراتب',
        'salary due date': 'تاريخ استحقاق الراتب',
        '4. visa, residency & bank accounts': '4. التأشيرة والإقامة والحساب البنكي',
        'visa number': 'رقم التأشيرة',
        'rp (residence permit) expiry date': 'تاريخ انتهاء الإقامة (RP)',
        'bank name': 'اسم البنك',
        'iban number': 'رقم الآيبان (IBAN)',
        'register staff': 'تسجيل الموظف',
        'view payslip': 'عرض قسيمة الراتب',
        'salary payslip': 'قسيمة الراتب',
        'print payslip': 'طباعة قسيمة الراتب',
        'add sales record': 'إضافة سجل مبيعات',
        'select staff': 'اختر الموظف',
        'sale amount (bhd)': 'مبلغ البيع (د.ب)',
        'profit amount (bhd)': 'مبلغ الربح (د.ب)',
        'save & calculate commission': 'حفظ واحتساب العمولة',
        'staff & hr directory': 'دليل الموظفين والموارد البشرية',
        'comprehensive staff directory, employment status, commission models, and monthly payroll disbursement status.': 'دليل شامل للموظفين، حالة التوظيف، نظام العمولات، وحالة صرف الرواتب الشهرية.',
        'basic salary': 'الراتب الأساسي',
        'net salary': 'صافي الراتب',
        'salary due': 'استحقاق الراتب',
        'payroll status': 'حالة الراتب',
        'employee dossier': 'ملف الموظف الكامل',
        'edit profile': 'تعديل الملف',
        'print dossier': 'طباعة الملف',
        'back to directory': 'العودة للدليل',
        'employee record not found': 'لم يتم العثور على سجل الموظف',
        'return to staff directory': 'العودة إلى دليل الموظفين',
        'net fixed salary': 'صافي الراتب الثابت',
        'cars sold (this month)': 'السيارات المباعة (هذا الشهر)',
        'month commission earned': 'عمولة الشهر المكتسبة',
        'rp / visa expiry': 'انتهاء الإقامة / التأشيرة',
        'profile & identity': 'الملف الشخصي والهوية',
        'salary, bank & residency': 'الراتب والبنك والإقامة',
        'payroll history': 'سجل الرواتب',
        '1. personnel, identity & contact information': '1. البيانات الشخصية والهوية والتواصل',
        '2. compensation, commission & targets': '2. الرواتب والعمولات والأهداف',
        '3. banking, iban & bahrain residency compliance': '3. الحساب البنكي والآيبان والإقامة بالبحرين',
        'residency status': 'حالة الإقامة',
        '4. monthly payroll & salary disbursal history': '4. سجل الرواتب الشهرية والصرف',
        'open payroll module': 'فتح وحدة الرواتب',
        '5. vehicle sales handled by employee': '5. مبيعات المركبات المنجزة بواسطة الموظف',
        'monthly staff payroll & commission': 'رواتب وعمولات الموظفين الشهرية',
        'automated bahrain wps-compliant salary processing, volume-tier commissions, disbursal vouchers, and ledger integration.': 'معالجة آلية للرواتب متوافقة مع نظام حماية الأجور (WPS) في البحرين مع العمولات والقيود المحاسبية.',
        'staff directory': 'دليل الموظفين',
        'total net payroll': 'إجمالي صافي الرواتب',
        'month': 'الشهر',
        'cars under tier slabs': 'سيارات ضمن الشرائح',
        'disbursal status': 'حالة الصرف',
        'period:': 'الفترة:',
        'disburse all': 'صرف للجميع',
        'pending payment': 'بانتظار الصرف',
        'disbursed (paid)': 'تم الصرف (مدفوع)',
        'medical / sick': 'إجازة مرضية',
        'monthly staff payroll ledger': 'دفتر رواتب الموظفين الشهري',
        'staff member': 'الموظف',
        'role / status': 'الوظيفة / الحالة',
        'cars sold': 'السيارات المباعة',
        'commission': 'العمولة',
        'allowances': 'البدلات',
        'sio (co. paid) / ded.': 'التأمينات (الشركة) / الخصم',
        'disbursal details': 'تفاصيل الصرف',
        'process salary disbursal': 'إجراء صرف الراتب',
        'payment method': 'طريقة الدفع',
        'bank transfer (iban / wps)': 'تحويل بنكي (IBAN / WPS)',
        'cash (showroom cash drawer)': 'نقداً (صندوق المعرض)',
        'company cheque': 'شيك الشركة',
        'payment date': 'تاريخ الدفع',
        'reference / voucher no.': 'رقم المرجع / السند',
        'post debit entry to accounting ledger & expenses automatically': 'ترحيل قيد مدين تلقائياً إلى دفتر الأستاذ والمصروفات',
        'confirm & disburse': 'تأكيد وصرف',
        'disburse all pending salaries': 'صرف جميع الرواتب المعلقة',
        'total pending staff': 'إجمالي الموظفين المعلقين',
        'total payout required': 'إجمالي المبلغ المطلوب صرفه',
        'payment disbursal method': 'طريقة صرف الرواتب',
        'bulk bank transfer (wps)': 'تحويل بنكي جماعي (WPS)',
        'cash payout': 'صرف نقدي',
        'disbursal date': 'تاريخ الصرف',
        'batch reference': 'مرجع الدفعة الجماعية',
        'confirm bulk disbursal': 'تأكيد الصرف الجماعي',
        'monthly vehicles sold breakdown': 'تفاصيل السيارات المباعة خلال الشهر',
        'vehicle description': 'وصف المركبة',
        'no staff records found matching your filters.': 'لا توجد سجلات موظفين تطابق التصفية.',
        'no staff records found for this period. please add staff in staff directory.': 'لا توجد سجلات موظفين لهذه الفترة. أضف موظفاً في دليل الموظفين.',
        'salary disbursed successfully!': 'تم صرف الراتب بنجاح!',
        'batch payout complete!': 'تم الصرف الجماعي بنجاح!',
        'official payment voucher': 'سند صرف رسمي',
        'official salary payslip': 'قسيمة راتب رسمية',
        'earnings component': 'عناصر الاستحقاق',
        'deductions & statutory': 'الاستقطاعات والالتزامات القانونية',
        'monthly allowances': 'البدلات الشهرية',
        'gross earnings': 'إجمالي المستحقات',
        'sio social insurance (company paid)': 'التأمينات الاجتماعية SIO (مدفوعة من الشركة)',
        'salary advances / loans': 'سلف / قروض الراتب',
        'unpaid leave / other deductions': 'إجازات غير مدفوعة / خصومات أخرى',
        'total deductions': 'إجمالي الاستقطاعات',
        'net salary payable': 'صافي الراتب المستحق',
        'delete staff member?': 'حذف سجل الموظف؟',

        // --- 20 Statutory & Government Reports (reports-hub.html, reports-hub.js, report-tables.html) ---
        'official statutory & audit report': 'تقرير رسمي وقانوني معتمد للتدقيق',
        'currency: bahraini dinar (bhd)': 'العملة: الدينار البحريني (د.ب)',
        'government & statutory reports': 'التقارير الحكومية والرسمية',
        'save snapshot': 'حفظ نسخة',
        'print official pdf': 'طباعة PDF رسمي',
        'year': 'السنة',
        'all ownership': 'جميع الملكيات',
        'own stock only': 'مخزون المعرض فقط',
        'park & sale (consignment)': 'عرض وبيع (أمانة)',
        'paid / settled': 'مدفوع / مسوّى',
        'currency: bhd (0.000)': 'العملة: دينار بحريني (0.000)',
        'financial statements': 'القوائم المالية',
        'inventory & valuation': 'المخزون والتقييم',
        'reports & compliance': 'التقارير والامتثال',
        'receivables & assets': 'الذمم والأصول',
        'statutory & audit': 'التقارير القانونية والتدقيق',
        '1. balance sheet': '1. الميزانية العمومية',
        '2. profit & loss statement': '2. قائمة الأرباح والخسائر',
        '3. trial balance': '3. ميزان المراجعة',
        '4. general ledger': '4. دفتر الأستاذ العام',
        '5. cash flow statement': '5. قائمة التدفقات النقدية',
        '6. vehicle stock register': '6. سجل مخزون المركبات',
        '7. closing vehicle inventory valuation': '7. تقييم مخزون المركبات الختامي',
        '8. vehicle-wise profitability': '8. ربحية كل مركبة',
        '9. vehicle purchase register': '9. سجل مشتريات المركبات',
        '10. vehicle sales register': '10. سجل مبيعات المركبات',
        '11. consignment vehicle register': '11. سجل مركبات الأمانة (العرض والبيع)',
        '12. dealer settlement statement': '12. كشف تسوية الملاك والمودعين',
        '13. refurbishment cost report': '13. تقرير تكاليف تجهيز وصيانة المركبات',
        '14. customer receivable outstanding': '14. أرصدة الذمم المستحقة للعملاء',
        '15. fixed asset & depreciation register': '15. سجل الأصول الثابتة والإهلاك',
        '16. vat / tax & reconciliation': '16. تقرير ومطابقة ضريبة القيمة المضافة',
        '17. payroll & hr summary': '17. ملخص الرواتب والموارد البشرية',
        '18. bank reconciliation': '18. مطابقة الحسابات البنكية',
        '19. financial year movement (p&l)': '19. حركات السنة المالية والإيضاحات',
        '20. prior year adjustment report': '20. تقرير تسويات السنوات السابقة والتدقيق',
        'total assets': 'إجمالي الأصول',
        'total liabilities': 'إجمالي الالتزامات',
        'owner equity & retained': 'حقوق الملكية والأرباح المبقاة',
        'balance check': 'فحص التوازن',
        'gross profit': 'مجمل الربح',
        'total opex (incl. co. sio)': 'المصاريف التشغيلية (شاملاً SIO)',
        'net profit / (loss)': 'صافي الربح / (الخسارة)',
        'active ledger accounts': 'الحسابات النشطة',
        'total debits': 'إجمالي المدين',
        'total credits': 'إجمالي الدائن',
        'trial difference': 'فرق الميزان',
        'journal postings': 'قيود اليومية',
        'total debit volume': 'إجمالي الحركة المدينة',
        'total credit volume': 'إجمالي الحركة الدائنة',
        'net period movement': 'صافي حركة الفترة',
        'operating inflows': 'التدفقات التشغيلية الداخلة',
        'operating outflows': 'التدفقات التشغيلية الخارجة',
        'net operating flow': 'صافي التدفق التشغيلي',
        'closing liquidity': 'السيولة الختامية',
        'available units': 'الوحدات المتاحة',
        'own stock book value': 'القيمة الدفترية لمخزون المعرض',
        'consignment display': 'معروض بالأمانة',
        'valuation method': 'طريقة التقييم',
        'total vehicles': 'إجمالي المركبات',
        'available stock': 'المخزون المتاح',
        'sold vehicles': 'المركبات المباعة',
        'own stock value (avail.)': 'قيمة المخزون المتاح',
        'sold units': 'الوحدات المباعة',
        'gross sales value': 'إجمالي قيمة المبيعات',
        'total net profit': 'إجمالي صافي الربح',
        'avg margin': 'متوسط الهامش',
        'own purchases': 'مشتريات المعرض',
        'total purchase price': 'إجمالي سعر الشراء',
        'purchase vat': 'ضريبة المشتريات',
        'total landed cost': 'إجمالي التكلفة الإجمالية',
        'total sales invoices': 'إجمالي فواتير المبيعات',
        'total invoice value': 'إجمالي قيمة الفواتير',
        'total collected': 'إجمالي المحصّل',
        'receivables due': 'الذمم المستحقة',
        'consigned vehicles': 'مركبات الأمانة',
        'total agreed reserves': 'إجمالي المبالغ المتفق عليها للملاك',
        'on showroom display': 'معروضة في المعرض',
        'sold consignments': 'الأمانات المباعة',
        'total settlements': 'إجمالي التسويات',
        'total net payable': 'إجمالي الصافي المستحق',
        'disbursed to owners': 'المصروف للملاك',
        'owner balance due': 'الرصيد المتبقي للملاك',
        'workshop vouchers': 'سندات الورشة والتجهيز',
        'net prep cost': 'صافي تكلفة التجهيز',
        'vendor balance due': 'الرصيد المتبقي للموردين',
        'open accounts': 'الحسابات المفتوحة',
        'customer receivables (ar)': 'ذمم العملاء المدينة (AR)',
        'vendor & owner payables (ap)': 'ذمم الموردين والملاك الدائنة (AP)',
        'net ar - ap position': 'صافي المركز (لنا - علينا)',
        'registered assets': 'الأصول المسجلة',
        'gross asset cost': 'التكلفة الإجمالية للأصول',
        'accumulated depreciation': 'مجمع الإهلاك',
        'net book value': 'صافي القيمة الدفترية',
        'taxable margin base': 'وعاء الهامش الضريبي',
        'claimable input vat': 'ضريبة المدخلات القابلة للاسترداد',
        'net vat due to nbr': 'صافي الضريبة المستحقة للجهاز الوطني',
        'payroll records': 'سجلات الرواتب',
        'total net paid to staff': 'إجمالي الصافي المدفوع للموظفين',
        'company-paid sio': 'التأمينات المدفوعة من الشركة',
        'total employer cost': 'إجمالي تكلفة صاحب العمل',
        'treasury accounts': 'حسابات الخزينة',
        'erp book balance': 'الرصيد الدفتري في النظام',
        'bank statement total': 'إجمالي كشف البنك',
        'net variance': 'صافي الفارق',
        'entity cr': 'السجل التجاري',
        'nbr vat reg.': 'الرقم الضريبي NBR',
        'currency standard': 'معيار العملة',
        'statutory notes': 'الإيضاحات الرسمية',
        'adjusting journals': 'قيود التسوية',
        'total debit adjusted': 'إجمالي المدين المعدل',
        'total credit adjusted': 'إجمالي الدائن المعدل',
        'audit status': 'حالة التدقيق',
        'add showroom fixed asset': 'إضافة أصل ثابت للمعرض',
        'asset description': 'وصف الأصل',
        'workshop equipment': 'معدات الورشة',
        'it & computers': 'أجهزة تقنية وحواسيب',
        'showroom furniture': 'أثاث المعرض',
        'leasehold improvement': 'تحسينات المبنى المستأجر',
        'company service vehicle': 'سيارة خدمة للشركة',
        'original cost (bhd)': 'التكلفة الأصلية (د.ب)',
        'annual depreciation (%)': 'نسبة الإهلاك السنوي (%)',
        'save fixed asset': 'حفظ الأصل الثابت',
        'add year-end audit adjustment': 'إضافة قيد تسوية نهاية السنة',
        'journal date': 'تاريخ القيد',
        'adjustment type': 'نوع التسوية',
        'accrued expense': 'مصروف مستحق',
        'prepaid expense': 'مصروف مدفوع مقدماً',
        'depreciation charge': 'مصروف إهلاك',
        'bad debt provision': 'مخصص ديون مشكوك فيها',
        'inventory write-down': 'تخفيض قيمة المخزون',
        'debit account': 'الحساب المدين',
        'credit account': 'الحساب الدائن',
        'audit narration': 'شرح القيد التدقيقي',
        'post journal entry': 'ترحيل قيد اليومية',
        'bank statement balances': 'أرصدة كشوف البنوك',
        'update reconciliation': 'تحديث المطابقة',
        'edit statutory notes metadata': 'تعديل بيانات الإيضاحات الرسمية',
        'entity legal name': 'الاسم القانوني للشركة',
        'cr number': 'رقم السجل التجاري',
        'nbr vat number': 'الرقم الضريبي NBR',
        'fiscal year': 'السنة المالية',
        'external auditor': 'المدقق الخارجي',
        'save notes': 'حفظ الإيضاحات',
        'snapshot archived!': 'تم أرشفة اللقطة بنجاح!',
        'no records match the selected filters for this report.': 'لا توجد سجلات تطابق التصفية المحددة لهذا التقرير.',
        'no rows available to export for this report.': 'لا توجد صفوف متاحة للتصدير في هذا التقرير.',
        'executive reports directory': 'دليل التقارير التنفيذية',
        'generated audit summaries, sales performance reports, inventory valuations, and operational analytics.': 'ملخصات التدقيق، تقارير أداء المبيعات، تقييمات المخزون، والتحليلات التشغيلية.',
        'report id': 'رقم التقرير',
        'related': 'المرتبط',
        'summary': 'الملخص',

        // --- Report Table Column Headers ---
        'section': 'القسم',
        'account head': 'بند الحساب',
        'line item': 'البند',
        'code': 'الرمز',
        'account name': 'اسم الحساب',
        'group': 'المجموعة',
        'debit (bhd)': 'مدين (د.ب)',
        'credit (bhd)': 'دائن (د.ب)',
        'voucher / ref': 'السند / المرجع',
        'narration': 'البيان',
        'running bal': 'الرصيد التراكمي',
        'activity': 'النشاط',
        'cash flow description': 'وصف التدفق النقدي',
        'flow type': 'نوع التدفق',
        'ownership': 'الملكية',
        'in-date': 'تاريخ الدخول',
        'aging': 'عمر المخزون',
        'purchase / res.': 'الشراء / المتفق',
        'prep cost': 'تكلفة التجهيز',
        'book value (bhd)': 'القيمة الدفترية (د.ب)',
        'vin': 'رقم الشاصي',
        'plate': 'اللوحة',
        'cost / res.': 'التكلفة / المتفق',
        'prep': 'التجهيز',
        'landed': 'التكلفة الإجمالية',
        'target': 'المستهدف',
        'invoice': 'الفاتورة',
        'cost / owner': 'التكلفة / المالك',
        'prep exp': 'مصاريف التجهيز',
        'margin %': 'الهامش %',
        'seller / source': 'البائع / المصدر',
        'purchase price': 'سعر الشراء',
        'landed cost': 'التكلفة الإجمالية',
        'buyer & cpr': 'المشتري والبطاقة',
        'salesperson': 'الموظف',
        'total': 'الإجمالي',
        'consignor owner': 'المالك المودع',
        'owner cpr': 'بطاقة المالك',
        'owner name': 'اسم المالك',
        'cpr': 'البطاقة الذكية',
        'reserve': 'المبلغ المتفق',
        'voucher': 'السند',
        'allocation': 'التوزيع',
        'workshop / vendor': 'الورشة / المورد',
        'net': 'الصافي',
        'party type': 'نوع الطرف',
        'cpr / cr / phone': 'البطاقة / السجل / الهاتف',
        'ref no': 'رقم المرجع',
        'doc date': 'تاريخ المستند',
        'outstanding (bhd)': 'المستحق (د.ب)',
        'asset id': 'رقم الأصل',
        'cost (bhd)': 'التكلفة (د.ب)',
        'dep. rate': 'معدل الإهلاك',
        'accum. dep.': 'مجمع الإهلاك',
        'vat classification': 'التصنيف الضريبي',
        'invoice / bill': 'الفاتورة',
        'gross': 'الإجمالي',
        'taxable base': 'الوعاء الخاضع',
        'nbr scheme': 'نظام NBR',
        'period': 'الفترة',
        'employee name': 'اسم الموظف',
        'basic': 'الأساسي',
        'other ded.': 'خصومات أخرى',
        'net paid (staff)': 'الصافي المدفوع',
        'sio (co. paid)': 'التأمينات (الشركة)',
        'opening': 'الرصيد الافتتاحي',
        'inflows (+)': 'الواردات (+)',
        'outflows (-)': 'الصادرات (-)',
        'erp book bal': 'الرصيد الدفتري',
        'statement bal': 'رصيد البنك',
        'variance': 'الفارق',
        'note no': 'رقم الإيضاح',
        'disclosure title': 'عنوان الإيضاح',
        'accounting policy & statutory disclosure': 'السياسة المحاسبية والإيضاح القانوني',
        'journal id': 'رقم القيد',

        // --- Record Master Detail (record-detail.html) ---
        'back to table': 'العودة إلى الجدول',
        'records': 'السجلات',
        'record details': 'تفاصيل السجل',
        'print voucher': 'طباعة المستند',
        'edit record': 'تعديل السجل',
        'loading record...': 'جاري تحميل السجل...',
        'record': 'سجل',
        'sahara motors w.l.l. master file': 'الملف الرئيسي - سيارات الصحراء ذ.م.م',
        'official registry verification': 'توثيق السجل الرسمي',
        'authorized & audited': 'معتمد ومدقق',
        'total amount / value': 'إجمالي المبلغ / القيمة',
        'gross value': 'القيمة الإجمالية',
        'agreed cost / owner reserve': 'التكلفة / المبلغ المتفق عليه للمالك',
        'base acquisition value': 'قيمة الاستحواذ الأساسية',
        'taxable margin / fees': 'الهامش الخاضع / الرسوم',
        'service margin / fees': 'هامش الخدمة / الرسوم',
        'net result / vat output': 'صافي النتيجة / ضريبة المخرجات',
        'statutory tax / net margin': 'الضريبة القانونية / صافي الهامش',
        'certified corporate accounting record:': 'سجل محاسبي معتمد للشركة:',
        'document verified under kingdom of bahrain ministry of industry and commerce & national bureau for revenue statutory standards.': 'مستند موثق وفق معايير وزارة الصناعة والتجارة والجهاز الوطني للإيرادات في مملكة البحرين.',
        'prepared by (accountant)': 'أُعد بواسطة (المحاسب)',
        'signature & stamp': 'التوقيع والختم',
        'approved by (super admin)': 'اعتماد (المدير العام)',
        'executive authorization': 'الاعتماد التنفيذي',
        'received / acknowledged by': 'استُلِم / أُقِر بواسطة',
        'client / consignor signature': 'توقيع العميل / المودع',
        'transaction & invoicing profile': 'ملف المعاملة والفواتير',
        'vehicle & asset specifications': 'مواصفات المركبة والأصل',
        'customer & consignor profiles': 'ملفات العميل والمودع',
        'commercial & statutory accounting breakdown': 'التحليل التجاري والمحاسبي القانوني',
        'record not found': 'السجل غير موجود',
        'no record parameters provided or session expired.': 'لم يتم تحديد مرجع السجل أو انتهت الجلسة.',
        'notice': 'تنبيه',
        'download': 'تحميل',
        'no details recorded': 'لا توجد تفاصيل مسجلة'
    });

    // Phase 2 Dictionary: Dashboard, Vehicles, Customers, Leads & Sales
    addTranslations({
        // --- Dashboard (index.html) ---
        'business overview': 'نظرة عامة على الأعمال',
        'real-time tracking of your showroom performance.': 'متابعة فورية لأداء المعرض.',
        'all months (2026)': 'جميع الأشهر (2026)',
        'january 2026': 'يناير 2026',
        'february 2026': 'فبراير 2026',
        'march 2026': 'مارس 2026',
        'april 2026': 'أبريل 2026',
        'may 2026': 'مايو 2026',
        'june 2026': 'يونيو 2026',
        'july 2026': 'يوليو 2026',
        'august 2026': 'أغسطس 2026',
        'september 2026': 'سبتمبر 2026',
        'october 2026': 'أكتوبر 2026',
        'november 2026': 'نوفمبر 2026',
        'december 2026': 'ديسمبر 2026',
        'custom range': 'نطاق مخصص',
        'start date': 'تاريخ البدء',
        'end date': 'تاريخ الانتهاء',
        'to': 'إلى',
        'print overview': 'طباعة التقرير',
        'add vehicle': 'إضافة مركبة',
        'new lead': 'مهتم جديد',
        'record sale': 'تسجيل عملية بيع',
        'launch ad campaign': 'إطلاق حملة إعلانية',
        'vehicle stock': 'مخزون المركبات',
        'in stock': 'في المخزون',
        'active campaigns': 'الحملات النشطة',
        'total leads': 'إجمالي المهتمين',
        '● active follow-ups': '● متابعات نشطة',
        'pending deliveries': 'التسليمات المعلقة',
        '● sales': '● المبيعات',
        'handover due': 'بانتظار التسليم',
        'revenue growth': 'نمو الإيرادات',
        'sales graph': 'مؤشر المبيعات',
        'lead funnel': 'مسار المهتمين',
        'new': 'جديد',
        'follow-up': 'متابعة',
        'negotiation': 'تفاوض',
        'converted': 'تم التحويل',
        'overdue follow-ups': 'متابعات متأخرة',
        'leads from online ads': 'عملاء من الإعلانات الإلكترونية',
        'active ad campaigns & marketing performance': 'الحملات الإعلانية النشطة وأداء التسويق',
        'multi-channel vehicle promotion syndication, lead attribution & repost tracking.': 'نشر إعلانات المركبات عبر المنصات، تتبع العملاء وإعادة النشر.',
        'launch campaign': 'إطلاق حملة',
        'view all campaigns': 'عرض كل الحملات',
        'campaign & vehicle': 'الحملة والمركبة',
        'stock no': 'رقم المخزون',
        'platforms syndicated': 'المنصات المنشور بها',
        'budget': 'الميزانية',
        'leads generated': 'العملاء الناتجون',
        'status / repost': 'الحالة / إعادة النشر',
        'recent transactions': 'أحدث المعاملات',
        'view full history': 'عرض السجل الكامل',
        'txn id': 'رقم المعاملة',
        'date': 'التاريخ',
        'type': 'النوع',
        'amount': 'المبلغ',
        'credit': 'دائن',
        'debit': 'مدين',
        'upcoming follow-ups': 'المتابعات القادمة',
        'open leads': 'المهتمون النشطون',
        'lead id': 'رقم المهتم',
        'customer': 'العميل',
        'overdue': 'متأخر',
        'module performance': 'كفاءة استكمال البيانات',
        'vehicle data completion': 'اكتمال بيانات المركبات',
        'customer profile completion': 'اكتمال ملفات العملاء',
        'lead follow-up closure': 'إغلاق متابعات المهتمين',
        'active ad showroom coverage': 'تغطية الإعلانات للمعرض',
        'recent alerts activity': 'أحدث التنبيهات',
        'open center': 'فتح المركز',
        'no recent alerts': 'لا توجد تنبيهات حديثة',
        'alerts for insurance, follow-ups, and deliveries will appear here automatically.': 'ستظهر تنبيهات التأمين والمتابعات والتسليم هنا تلقائياً.',
        'no advertising campaigns found for the selected period.': 'لا توجد حملات إعلانية في الفترة المحددة.',
        'no transactions recorded for the selected period.': 'لا توجد معاملات مسجلة في الفترة المحددة.',
        'no upcoming follow-ups scheduled for the selected period.': 'لا توجد متابعات مجدولة في الفترة المحددة.',
        'completed': 'مكتمل',
        'repost due': 'مستحق إعادة النشر',
        '● active': '● نشط',
        'view campaign record': 'عرض سجل الحملة',

        // --- Shared Filters, Actions & Pagination ---
        'all': 'الكل',
        'all status': 'جميع الحالات',
        'reset': 'إعادة تعيين',
        'reset filters': 'إعادة تعيين التصفية',
        'export excel': 'تصدير إكسل',
        'search records across all fields...': 'ابحث في جميع الحقول...',
        'dd-mm-yyyy': 'يوم-شهر-سنة',
        'clear dates': 'مسح التواريخ',
        'page navigation': 'تصفح الصفحات',
        '< previous': '< السابق',
        'next >': 'التالي >',
        'paid': 'مدفوع',
        'partial': 'مدفوع جزئياً',
        'due': 'مستحق',
        'available': 'متاح',
        'sold': 'مباع',
        'reserved': 'محجوز',
        'returned': 'مرتجع',
        'own stock': 'مخزون المعرض',
        'park & sale': 'عرض وبيع',
        'park and sale': 'عرض وبيع',
        'own source': 'شراء مباشر (ملك المعرض)',
        'high': 'مرتفعة',
        'medium': 'متوسطة',
        'low': 'منخفضة',
        'status:': 'الحالة:',
        'source:': 'المصدر:',
        'priority:': 'الأولوية:',
        'date:': 'التاريخ:',
        'type:': 'النوع:',
        'kyc:': 'التحقق:',
        'scenario:': 'النوع:',
        'bhd': 'د.ب',

        // --- Vehicle Registration & Directory ---
        'vehicle stock registration': 'تسجيل مخزون مركبة',
        'register vehicle stock inventory, technical specifications, and procurement cost records.': 'تسجيل مخزون المركبات، المواصفات الفنية، وسجلات تكلفة الشراء.',
        'view vehicle inventory': 'عرض قائمة المركبات',
        'core vehicle identity & technical specifications': 'الهوية الأساسية للمركبة والمواصفات الفنية',
        'vehicle id': 'رقم المركبة',
        'vehicle plate number': 'رقم لوحة المركبة',
        'plate no (or unregistered)': 'رقم اللوحة (أو غير مسجلة)',
        'chassis / vin': 'رقم الشاصي (VIN)',
        '17-digit chassis / vin': 'رقم الشاصي المكون من 17 خانة',
        'engine no': 'رقم المحرك',
        'engine number': 'رقم المحرك',
        'enter engine number': 'أدخل رقم المحرك',
        'engine size (cc)': 'سعة المحرك (سي سي)',
        'eg: 1500, 2000, 3500': 'مثال: 1500، 2000، 3500',
        'mileage (km)': 'الممشى (كم)',
        'enter mileage': 'أدخل الممشى',
        'make': 'الشركة المصنعة',
        '-- select make --': '-- اختر الشركة --',
        'type custom vehicle make': 'اكتب اسم الشركة المصنعة',
        'model': 'الموديل',
        '-- select model --': '-- اختر الموديل --',
        'type custom vehicle model': 'اكتب اسم الموديل',
        'variant': 'الفئة / الطراز',
        'eg: le, se, xle, gxr': 'مثال: LE، SE، XLE، GXR',
        'year': 'سنة الصنع',
        'color': 'اللون',
        'eg: white, black, silver': 'مثال: أبيض، أسود، فضي',
        'fuel type': 'نوع الوقود',
        'select fuel type': 'اختر نوع الوقود',
        'petrol': 'بنزين',
        'diesel': 'ديزل',
        'electric': 'كهربائي',
        'hybrid': 'هجين (هايبرد)',
        'transmission': 'ناقل الحركة',
        'select transmission': 'اختر ناقل الحركة',
        'automatic': 'أوتوماتيك',
        'manual': 'عادي',
        'classification': 'التصنيف',
        'used': 'مستعملة',
        'source': 'المصدر',
        'select source': 'اختر المصدر',
        'target selling price (bhd)': 'سعر البيع المستهدف (د.ب)',
        'target selling price': 'سعر البيع المستهدف',
        'min floor price (bhd)': 'أدنى سعر للبيع (د.ب)',
        'entry date': 'تاريخ الدخول',
        'vehicle condition': 'حالة المركبة',
        'good': 'جيدة',
        'excellent (agency maintained)': 'ممتازة (صيانة وكالة)',
        'excellent': 'ممتازة',
        'fair': 'مقبولة',
        'needs paint / mechanical': 'تحتاج صبغ / ميكانيك',
        'needs work': 'تحتاج صيانة',
        'keys count': 'عدد المفاتيح',
        '2 keys (original + spare)': 'مفتاحان (أصلي + احتياطي)',
        '1 key only': 'مفتاح واحد فقط',
        '3 keys / keyless card': '3 مفاتيح / بطاقة ذكية',
        'no key': 'بدون مفتاح',
        'location': 'الموقع',
        '-- select bahrain location --': '-- اختر الموقع في البحرين --',
        'assigned salesperson': 'مسؤول المبيعات المعين',
        '-- select assigned salesperson --': '-- اختر مسؤول المبيعات --',
        'vehicle status': 'حالة المركبة',
        'select existing seller / owner (auto-fills details)': 'اختر بائعاً / مالكاً مسجلاً (تعبئة تلقائية)',
        '+ new seller': '+ بائع جديد',
        '-- walk-in / new owner (enter details below) --': '-- عميل مباشر / مالك جديد (أدخل البيانات أدناه) --',
        'pick a registered seller from customer crm to auto-fill name, cpr, phone, and linked customer.': 'اختر بائعاً مسجلاً لتعبئة الاسم والبطاقة الذكية والهاتف تلقائياً.',
        'owner / consignor name': 'اسم المالك / المودِع',
        'owner cpr / cr number': 'رقم البطاقة الذكية / السجل للمالك',
        'owner contact phone': 'هاتف تواصل المالك',
        'agreed amount for owner (bhd)': 'المبلغ المتفق عليه للمالك (د.ب)',
        'purchased from (supplier / seller)': 'تم الشراء من (المورد / البائع)',
        'seller cr / cpr no.': 'السجل / البطاقة الذكية للبائع',
        'seller / supplier phone': 'هاتف البائع / المورد',
        'purchase date': 'تاريخ الشراء',
        'purchase price (bhd)': 'سعر الشراء (د.ب)',
        'vat percentage (%)': 'نسبة الضريبة (%)',
        'vat amount': 'مبلغ الضريبة',
        'purchase payment status': 'حالة سداد الشراء',
        'paid (full payment)': 'مدفوع (بالكامل)',
        'partial payment (installments)': 'مدفوع جزئياً (أقساط)',
        'unpaid / credit': 'غير مدفوع / آجل',
        'paid amount now (bhd)': 'المبلغ المدفوع الآن (د.ب)',
        'pay full': 'دفع الكل',
        'purchase balance due (bhd)': 'الرصيد المتبقي للشراء (د.ب)',
        'sold car details': 'تفاصيل السيارة المباعة',
        'customer details': 'بيانات العميل',
        'select customer': 'اختر العميل',
        'invoice number': 'رقم الفاتورة',
        'vat details': 'تفاصيل الضريبة',
        'profit calculation': 'احتساب الربح',
        'payment status': 'حالة الدفع',
        'returned car details': 'تفاصيل السيارة المرتجعة',
        'return reason': 'سبب الإرجاع',
        'select reason': 'اختر السبب',
        'customer cancelled': 'إلغاء من العميل',
        'finance issue': 'مشكلة تمويل',
        'defect found': 'عيب فني',
        'disagreement on terms': 'عدم الاتفاق على الشروط',
        'condition report': 'تقرير الفحص والحالة',
        'describe vehicle condition...': 'صف حالة المركبة...',
        're-stock status': 'حالة إعادة الإدراج للمخزون',
        'park & sale (consignment) agreement': 'اتفاقية العرض والبيع (الأمانة)',
        'commission agreement': 'اتفاقية العمولة',
        'commission type': 'نوع العمولة',
        'percentage (%)': 'نسبة مئوية (%)',
        'fixed amount': 'مبلغ ثابت',
        'commission value': 'قيمة العمولة',
        'park & sale terms & consignment duration': 'شروط العرض والبيع ومدة التفويض',
        'insurance details': 'بيانات التأمين',
        'provider': 'شركة التأمين',
        '-- choose bahrain insurance company --': '-- اختر شركة تأمين بحرينية --',
        'type of cover': 'نوع التغطية',
        '-- choose cover --': '-- اختر التغطية --',
        'third party': 'طرف ثالث',
        'gold': 'ذهبي',
        'platinum': 'بلاتيني',
        'silver': 'فضي',
        'comprehensive': 'شامل',
        'insurance expiry date': 'تاريخ انتهاء التأمين',
        'gdt passing expiry date': 'تاريخ انتهاء فحص المرور',
        'legal status': 'الحالة القانونية',
        'auto-calculated from validity': 'تُحسب تلقائياً حسب الصلاحية',
        '📅 enter insurance expiry date': '📅 أدخل تاريخ انتهاء التأمين',
        'documentation': 'المستندات والملفات',
        'allowed: pdf, jpg, png • max 10mb per file': 'المسموح: PDF, JPG, PNG • الحد الأقصى 10 ميجابايت للملف',
        'vehicle rc': 'ملكية المركبة (RC)',
        'official registration card': 'بطاقة التسجيل الرسمية',
        '0 files': '0 ملفات',
        'customer id / consignor': 'هوية العميل / المالك',
        'link registered client or consignor': 'ربط العميل أو المالك المسجل',
        'insurance documents': 'وثائق التأمين',
        'policy copy or cover note': 'نسخة البوليصة أو إشعار التغطية',
        'invoice & billing': 'الفواتير والمستندات المالية',
        'purchase invoice, customs, or gate pass': 'فاتورة الشراء أو الجمارك أو تصريح الخروج',
        'vehicle condition images & videos': 'صور وفيديوهات حالة المركبة',
        'images & mp4/mov videos • max 30mb': 'صور وفيديو MP4/MOV • الحد الأقصى 30 ميجابايت',
        'review & create vehicle': 'مراجعة وحفظ المركبة',
        'vehicle stock registration audit preview': 'معاينة تدقيق تسجيل المركبة',
        'review vehicle identity, commercial source pricing, and documentation before saving.': 'راجع هوية المركبة والتسعير والمستندات قبل الحفظ.',
        'edit information': 'تعديل البيانات',
        'confirm & create vehicle record': 'تأكيد وإنشاء سجل المركبة',
        'bulk import csv/excel': 'استيراد جماعي CSV/Excel',
        'vehicle': 'المركبة',
        'stock / reg': 'المخزون / اللوحة',
        'prices (bhd)': 'الأسعار (د.ب)',
        'no vehicles found matching the selected filter criteria.': 'لا توجد مركبات تطابق معايير التصفية المحددة.',
        'click to view complete vehicle master': 'انقر لعرض ملف المركبة الكامل',
        'sell this vehicle': 'بيع هذه المركبة',
        'view vehicle details': 'عرض تفاصيل المركبة',
        'insurance policy': 'بوليصة التأمين',
        'book test drive / reserve': 'حجز تجربة قيادة / حجز مركبة',
        'syndicate to dubizzle / opensooq / website': 'نشر في دوبيزل / السوق المفتوح / الموقع',
        'booking action': 'إجراء الحجز',
        'schedule showroom test drive (keep available)': 'جدولة تجربة قيادة بالمعرض (تبقى متاحة)',
        'reserve vehicle with deposit (lock inventory)': 'حجز المركبة بعربون (قفل المخزون)',
        'customer name': 'اسم العميل',
        'phone number': 'رقم الهاتف',
        'date / expiry': 'التاريخ / الانتهاء',
        'booking deposit (bhd)': 'مبلغ العربون (د.ب)',
        'save booking': 'حفظ الحجز',
        'save syndication status': 'حفظ حالة النشر',
        'ready-to-post bilingual listing copy': 'نص إعلان ثنائي اللغة جاهز للنشر',
        'new target selling price (bhd)': 'سعر البيع المستهدف الجديد (د.ب)',
        'apply new price': 'تطبيق السعر الجديد',
        'download sample csv template': 'تحميل نموذج CSV',
        'import vehicles': 'استيراد المركبات',
        'uploaded documents & media': 'المستندات والوسائط المرفوعة',
        'delete vehicle & related records?': 'حذف المركبة والسجلات المرتبطة؟',
        'yes, delete all': 'نعم، احذف الكل',
        'related records that will also be deleted:': 'السجلات المرتبطة التي سيتم حذفها أيضاً:',
        'auto-calculated': 'يُحسب تلقائياً',
        'auto-generated': 'يُنشأ تلقائياً',
        'mandatory information required': 'معلومات إلزامية مطلوبة',
        'database save failed': 'فشل الحفظ في قاعدة البيانات',
        'unsupported file format': 'صيغة ملف غير مدعومة',
        'select valid files': 'اختر ملفات صالحة',
        'file size limit exceeded': 'تم تجاوز الحد الأقصى لحجم الملف',
        'understood': 'مفهوم',
        'current on file': 'ملف محفوظ حالياً',
        'add staff via staff & payroll module first.': 'أضف الموظف أولاً من قسم الموظفين والرواتب.',

        // --- Bahrain Locations & Insurance Companies ---
        'salmaniya - manama (main showroom)': 'السلمانية - المنامة (المعرض الرئيسي)',
        'manama': 'المنامة',
        'seef': 'السيف',
        'sanabis': 'السنابس',
        'juffair': 'الجفير',
        'adliya': 'العدلية',
        'diplomatic area': 'المنطقة الدبلوماسية',
        'hoora': 'الحورة',
        'gudaibiya': 'القضيبية',
        'zinj': 'الزنج',
        'mahooz': 'الماحوز',
        'umm al hassam': 'أم الحصم',
        'muharraq': 'المحرق',
        'amwaj islands': 'جزر أمواج',
        'diyar al muharraq': 'ديار المحرق',
        'busaiteen': 'البسيتين',
        'arad': 'عراد',
        'hidd': 'الحد',
        'riffa': 'الرفاع',
        'east riffa': 'الرفاع الشرقي',
        'west riffa': 'الرفاع الغربي',
        'isa town': 'مدينة عيسى',
        'salmabad': 'سلماباد',
        'tubli': 'توبلي',
        'sitra': 'سترة',
        'hamad town': 'مدينة حمد',
        "a'ali": 'عالي',
        'saar': 'سار',
        'janabiya': 'الجنبية',
        'budaiya': 'البديع',
        'diraz': 'الدراز',
        'barbar': 'باربار',
        'sanad': 'سند',
        'jurdab': 'جرداب',
        'zallaq': 'الزلاق',
        'askar': 'عسكر',
        'jaw': 'جو',
        'showroom yard / workshop': 'ساحة المعرض / الورشة',
        'gig bahrain (gulf insurance group)': 'جي آي جي البحرين (مجموعة الخليج للتأمين)',
        'bni (bahrain national insurance)': 'البحرين الوطنية للتأمين (BNI)',
        'solidarity bahrain': 'سوليدرتي البحرين',
        'bkic (bahrain kuwait insurance)': 'البحرينية الكويتية للتأمين (BKIC)',
        'snic insurance': 'شركة SNIC للتأمين',
        'takaful international': 'تكافل الدولية',
        'axa gulf / gig': 'أكسا الخليج / GIG',
        'medgulf bahrain': 'ميدغلف البحرين',
        'al hilal life / takaful': 'الهلال لايف / تكافل',
        'other': 'أخرى',

        // --- Customer & Lead Registration & Directories ---
        'vehicles directory': 'دليل المركبات',
        'customer & lead registration': 'تسجيل العملاء والمهتمين',
        'customer directory': 'دليل العملاء',
        'leads directory': 'دليل المهتمين',
        'sales records': 'سجل المبيعات',
        'register and manage buyer/seller profiles, cpr verification, sales pipeline requirements, and linked showroom stock.': 'تسجيل وإدارة ملفات البائعين والمشترين والتحقق من البطاقة الذكية ومتطلبات المبيعات والمخزون المرتبط.',
        'view customer directory': 'عرض دليل العملاء',
        '1. core customer profile & identity': '1. الملف الأساسي والهوية للعميل',
        'quick lead / enquiry mode (address & cpr optional — only name & phone needed)': 'وضع استفسار سريع (العنوان والبطاقة اختياريان — الاسم والهاتف فقط)',
        'uncheck for full kyc contract registration': 'أزل التحديد للتسجيل الكامل لبيانات العقد والتحقق',
        'customer id': 'رقم العميل',
        'customer cpr number': 'رقم البطاقة الذكية للعميل',
        'enter customer cpr number (optional for enquiry)': 'أدخل رقم البطاقة الذكية (اختياري للاستفسار)',
        'customer type': 'نوع العميل',
        'buyer (looking to buy a car)': 'مشتري (يرغب بشراء سيارة)',
        'seller (looking to sell / consign car)': 'بائع (يرغب ببيع / عرض سيارة)',
        'vat registration status': 'حالة التسجيل الضريبي',
        'not registered': 'غير مسجل',
        'registered': 'مسجل',
        'vat number': 'الرقم الضريبي',
        'enter vat number': 'أدخل الرقم الضريبي',
        'buyer id / cpr document upload': 'رفع بطاقة الهوية / الذكية للمشتري',
        'optional upload for buyer customer profile.': 'رفع اختياري لملف العميل المشتري.',
        'ownership / vehicle registration upload': 'رفع ملكية المركبة',
        'upload car rc / title document for seller.': 'ارفع بطاقة تسجيل السيارة للبائع.',
        '2. lead inquiry & vehicle requirements': '2. تفاصيل الاستفسار ومتطلبات المركبة',
        'directly registers prospective buyer/seller lead requirements into the sales pipeline with a unique, collision-secured lead id.': 'يسجل متطلبات العميل المحتمل مباشرة في مسار المبيعات برقم متابعة فريد.',
        'lead id (auto-generated)': 'رقم المهتم (تلقائي)',
        'lead source': 'مصدر المهتم',
        'showroom walk-in': 'زيارة المعرض',
        'whatsapp inquiry': 'استفسار واتساب',
        'direct phone call': 'مكالمة هاتفية مباشرة',
        'instagram / social media': 'إنستغرام / تواصل اجتماعي',
        'dubizzle / classifieds': 'دوبيزل / إعلانات مبوبة',
        'website portal': 'الموقع الإلكتروني',
        'customer reference': 'توصية عميل',
        'select salesperson': 'اختر مسؤول المبيعات',
        'next follow-up date': 'تاريخ المتابعة القادم',
        'buyer requirements: car inquiry & budget': 'متطلبات المشتري: السيارة والميزانية',
        'interested vehicle (make / model / year)': 'السيارة المطلوبة (النوع / الموديل / السنة)',
        'target budget (bhd)': 'الميزانية المستهدفة (د.ب)',
        'payment mode preference': 'طريقة الدفع المفضلة',
        'cash / full payment': 'نقداً / دفع كامل',
        'bank auto loan / finance': 'تمويل بنكي / قرض سيارة',
        'direct company installment': 'تقسيط مباشر عبر المعرض',
        'match currently available showroom stock (optional)': 'مطابقة سيارة متاحة في المعرض (اختياري)',
        'select vehicle stock no (optional)': 'اختر رقم مخزون السيارة (اختياري)',
        'matched vehicle details': 'تفاصيل السيارة المطابقة',
        'seller vehicle details: what car does the customer want to sell?': 'تفاصيل سيارة البائع: ما السيارة التي يرغب العميل ببيعها؟',
        'car to sell (make & model)': 'السيارة المعروضة للبيع (النوع والموديل)',
        'manufacture year': 'سنة الصنع',
        'plate number': 'رقم اللوحة',
        'expected price (bhd)': 'السعر المتوقع (د.ب)',
        'preferred arrangement': 'نوع الاتفاق المفضل',
        'park & sale (consignment - showroom sells on commission)': 'عرض وبيع (أمانة - المعرض يبيع بعمولة)',
        'direct buyout (showroom purchases car immediately)': 'شراء فوري من المعرض',
        'trade-in exchange for another car': 'استبدال بسيارة أخرى',
        'car condition / passing status': 'حالة السيارة والفحص الفني',
        '3. address & location details': '3. تفاصيل العنوان والموقع',
        'building no.': 'رقم المبنى',
        'road no.': 'رقم الطريق',
        'block no.': 'رقم المجمع',
        'property type': 'نوع العقار',
        'flat': 'شقة',
        'villa': 'فيلا',
        'area / city': 'المنطقة / المدينة',
        '-- select bahrain area --': '-- اختر المنطقة في البحرين --',
        'additional notes': 'ملاحظات إضافية',
        'additional notes about customer...': 'ملاحظات إضافية حول العميل...',
        'save customer profile': 'حفظ ملف العميل',
        'manage and track customer master profiles, commercial contacts, cpr identity, and kyc verification.': 'إدارة وتتبع ملفات العملاء، جهات الاتصال التجارية، البطاقة الذكية والتحقق.',
        'register customer': 'تسجيل عميل',
        'all types': 'جميع الأنواع',
        'buyer': 'مشتري',
        'seller': 'بائع',
        'both': 'كلاهما',
        'all kyc status': 'كل حالات التحقق',
        '✅ verified': '✅ موثق',
        '⏳ pending': '⏳ قيد الانتظار',
        '❌ rejected': '❌ مرفوض',
        'cpr / id number': 'رقم البطاقة / الهوية',
        'contact info': 'بيانات التواصل',
        'type / vat': 'النوع / الضريبة',
        'kyc status': 'حالة التحقق',
        'search customer name, cpr, phone, email, id...': 'ابحث باسم العميل، البطاقة، الهاتف، البريد، المعرف...',
        'customer page navigation': 'تصفح صفحات العملاء',
        'no customers found matching the search and filters.': 'لا يوجد عملاء يطابقون البحث والتصفية.',
        'view details': 'عرض التفاصيل',
        'customer details': 'تفاصيل العميل',
        'profile & kyc identification': 'الملف الشخصي والتحقق من الهوية',
        'contact & commercial tax data': 'بيانات التواصل والضريبة التجارية',
        'delete customer?': 'حذف العميل؟',
        'yes, delete': 'نعم، احذف',
        'track showroom inquiries, buyer budgets, trade-in consignments, and sales pipeline conversion.': 'متابعة استفسارات المعرض، ميزانيات المشترين، سيارات الاستبدال ونسبة الإغلاق.',
        'register customer & lead': 'تسجيل عميل ومهتم',
        'contacted': 'تم التواصل',
        'follow up': 'متابعة',
        'test drive / inspection': 'تجربة قيادة / فحص',
        'lost': 'مفقود',
        'customer & contact': 'العميل والتواصل',
        'lead type': 'نوع المهتم',
        'inquiry / offered vehicle': 'الاستفسار / السيارة المعروضة',
        'budget / expected (bhd)': 'الميزانية / المتوقع (د.ب)',
        'follow-up date': 'تاريخ المتابعة',
        'assigned staff': 'الموظف المسؤول',
        'unassigned': 'غير معيّن',
        'unassigned (select salesperson)': 'غير معيّن (اختر مسؤول المبيعات)',
        'search lead id, customer, phone, vehicle, staff...': 'ابحث برقم المهتم، العميل، الهاتف، المركبة، الموظف...',
        'lead page navigation': 'تصفح صفحات المهتمين',
        'update lead pipeline status & remarks': 'تحديث حالة المهتم والملاحظات',
        'lead pipeline status': 'حالة مسار المهتم',
        'new inquiry': 'استفسار جديد',
        'contacted / details sent': 'تم التواصل / إرسال التفاصيل',
        'follow up needed': 'يحتاج متابعة',
        'test drive / inspection scheduled': 'تم جدولة تجربة قيادة / فحص',
        'under price negotiation': 'قيد التفاوض على السعر',
        'converted / won deal': 'تم التحويل / صفقة ناجحة',
        'lost / inactive': 'ملغي / غير نشط',
        'closed': 'مغلق',
        'only super admin (or delegated user) can reassign after creation.': 'يقتصر تغيير المسؤول بعد الإنشاء على المدير العام (أو من لديه الصلاحية).',
        'lead notes & customer remarks': 'ملاحظات المهتم وتعليقات العميل',
        'document all client touchpoints, test drive feedback, or reasons for status change.': 'وثّق جميع نقاط التواصل، انطباع تجربة القيادة، أو أسباب تغيير الحالة.',
        'activity & follow-up timeline': 'سجل النشاط والمتابعات',
        'no activity recorded yet.': 'لم يتم تسجيل أي نشاط بعد.',
        'update status & remarks': 'تحديث الحالة والملاحظات',
        'whatsapp template': 'قالب رسالة واتساب',
        'update status & activity log': 'تحديث الحالة وسجل المتابعة',
        'lead details': 'تفاصيل المهتم',
        'delete lead?': 'حذف سجل المهتم؟',
        'lead updated!': 'تم تحديث المهتم!',
        'no leads found matching the selected status or search filter.': 'لا يوجد مهتمون يطابقون التصفية أو البحث المحدد.',

        // --- Vehicle Sale Wizard & Sales Directory ---
        'vehicle sale agreement & invoice entry': 'عقد بيع مركبة وإدخال الفاتورة',
        'register vehicle sales transactions, calculate vat and profit margins, and generate sales documentation.': 'تسجيل معاملات بيع المركبات، احتساب الضريبة وهامش الربح، وإصدار مستندات البيع.',
        'view sales records': 'عرض سجل المبيعات',
        '1. transaction identity & sale scenario': '1. هوية المعاملة ونوع البيع',
        'sale id': 'رقم البيع',
        'sale date': 'تاريخ البيع',
        'auto-credits tiered car sale commission': 'تُحتسب عمولة البيع تلقائياً',
        'select vehicle sale scenario': 'اختر نوع عملية البيع',
        'park and sale (customer consignment car)': 'عرض وبيع (سيارة عميل بالأمانة)',
        'selling on behalf of vehicle owner. system tracks agreed owner payout and generates owner settlement.': 'البيع بالنيابة عن مالك السيارة مع تتبع مستحقات المالك وتسويتها.',
        'own vehicle sale (sahara motors inventory)': 'بيع مركبة المعرض (مخزون سيارات الصحراء)',
        'selling showroom-owned vehicle stock. tracks purchase cost, inventory capital, and gross commercial margin.': 'بيع سيارة مملوكة للمعرض مع تتبع تكلفة الشراء والهامش التجاري.',
        '2. selection lookups & vehicle sourcing': '2. اختيار المركبة والمشتري ومصدر السيارة',
        'quick lookup: existing vehicle record': 'بحث سريع: اختيار مركبة من المخزون',
        'choose consignment vehicle...': 'اختر مركبة...',
        'choose existing vehicle...': 'اختر مركبة حالية...',
        '+ manual entry': '+ إدخال يدوي',
        'quick lookup: existing customer / buyer': 'بحث سريع: اختيار عميل / مشتري مسجل',
        '+ new customer': '+ عميل جديد',
        'choose existing customer...': 'اختر عميلاً مسجلاً...',
        'choose existing customer': 'اختر عميلاً مسجلاً',
        'agreed owner amount (bhd)': 'المبلغ المتفق عليه للمالك (د.ب)',
        'net reserve payout payable to consignor.': 'صافي المبلغ المستحق لمالك السيارة.',
        'supplier / purchased from': 'المورد / تم الشراء من',
        'company purchase cost (bhd)': 'تكلفة الشراء على الشركة (د.ب)',
        'inventory asset cost recorded in company purchase register.': 'تكلفة أصل المخزون المسجلة في سجل المشتريات.',
        '3. vehicle & buyer specifications': '3. مواصفات المركبة وبيانات المشتري',
        'vehicle stock no': 'رقم مخزون المركبة',
        'vehicle make & model': 'نوع وموديل المركبة',
        'plate / registration no': 'رقم اللوحة / التسجيل',
        'buyer full name': 'اسم المشتري الكامل',
        'buyer cpr / cr number': 'رقم البطاقة الذكية / السجل للمشتري',
        'buyer phone number': 'رقم هاتف المشتري',
        '4. pricing, bahrain vat & commercial breakdown': '4. التسعير، ضريبة القيمة المضافة البحرينية والتحليل المالي',
        'vehicle sold price (bhd)': 'سعر بيع المركبة (د.ب)',
        'negotiated base vehicle sale amount.': 'مبلغ البيع الأساسي المتفق عليه.',
        'taxable margin (bhd)': 'الهامش الخاضع للضريبة (د.ب)',
        'auto-calculated on margin when sold price is entered.': 'يُحسب تلقائياً على هامش الربح عند إدخال سعر البيع.',
        'output vat (10%) (bhd)': 'ضريبة المخرجات 10% (د.ب)',
        '10% on taxable margin amount.': '10% من قيمة هامش الربح الخاضع للضريبة.',
        'transfer fee (bhd)': 'رسوم نقل الملكية (د.ب)',
        'traffic directorate deed fee (optional).': 'رسوم إدارة المرور لنقل الملكية (اختياري).',
        'for owner (reserve) (bhd)': 'للمالك (صافي الأمانة) (د.ب)',
        'net reserve payout owed to vehicle owner.': 'صافي المبلغ المستحق لمالك السيارة.',
        'vehicle prep expenses (bhd)': 'مصاريف تجهيز المركبة (د.ب)',
        'detailing, repairs, mechanical.': 'التلميع، الإصلاحات، والصيانة.',
        'total contract value (bhd)': 'إجمالي قيمة العقد (د.ب)',
        'sold price + vat + transfer fee.': 'سعر البيع + الضريبة + رسوم التحويل.',
        'advance paid (bhd)': 'الدفعة المقدمة (د.ب)',
        'initial booking deposit paid or full payment.': 'العربون المدفوع أو الدفع الكامل.',
        'balance due (bhd)': 'الرصيد المتبقي (د.ب)',
        'total value minus advance.': 'إجمالي القيمة مطروحاً منها المقدم.',
        'collect balance (bhd)': 'تحصيل المتبقي (د.ب)',
        'settle full': 'سداد الكل',
        'record new payment toward remaining balance.': 'تسجيل دفعة جديدة من الرصيد المتبقي.',
        'customer part-exchange / trade-in vehicle': 'مركبة استبدال / مقايضة من العميل',
        'enable if buyer is trading in an existing car toward this purchase': 'فعّل إذا كان المشتري يستبدل سيارة ضمن هذه الصفقة',
        'trade-in make / model / year': 'سيارة الاستبدال (النوع / الموديل / السنة)',
        'plate no.': 'رقم اللوحة',
        'trade-in allowance (bhd)': 'قيمة تثمين الاستبدال (د.ب)',
        'appraised condition': 'الحالة المقدرة',
        'auto-add trade-in to inventory stock': 'إضافة سيارة الاستبدال تلقائياً للمخزون',
        'net cash payable after trade-in': 'صافي المبلغ المطلوب بعد الاستبدال',
        'live vat & statutory margin preview': 'معاينة فورية للضريبة وهامش الربح القانوني',
        'bahrain nbr compliant': 'متوافق مع الجهاز الوطني للإيرادات',
        '1. our account (internal p&l)': '1. حساب المعرض (الأرباح والخسائر)',
        'gross sold price:': 'إجمالي سعر البيع:',
        'less agreed for owner:': 'ناقص المستحق للمالك:',
        'transfer margin (fee - exp):': 'صافي رسوم التحويل:',
        'vehicle prep expenses:': 'مصاريف تجهيز المركبة:',
        'internal net profit:': 'صافي الربح الداخلي:',
        'net profit incl. vat (10%):': 'صافي الربح شاملاً الضريبة (10%):',
        'government vat (nbr return)': 'الضريبة الحكومية (إقرار الجهاز الوطني)',
        'declared taxable margin:': 'الهامش الخاضع للضريبة المصرح به:',
        '10% output vat payable:': 'ضريبة المخرجات المستحقة 10%:',
        'addition ex (for owner):': 'إضافات (للمالك):',
        'statutory margin:': 'الهامش القانوني:',
        '5. payment mode & delivery logistics': '5. طريقة الدفع وترتيبات التسليم',
        'payment mode': 'طريقة الدفع',
        'benefit pay (electronic transfer)': 'بنفت باي (تحويل إلكتروني)',
        'benefitpay': 'بنفت باي',
        'cash': 'نقداً',
        'bank transfer (wire)': 'تحويل بنكي',
        'bank transfer': 'تحويل بنكي',
        'bank cheque': 'شيك بنكي',
        'cheque': 'شيك',
        'credit card': 'بطاقة ائتمان',
        'auto financing / loan': 'تمويل بنكي / قرض سيارة',
        'receipt type': 'نوع الإيصال',
        'advance (deposit)': 'دفعة مقدمة (عربون)',
        'full payment (settled)': 'دفع كامل (مسدد)',
        'auto-locked default': 'تلقائي حسب الدفع',
        'bank auto-finance, emi & approval tracking': 'تفاصيل التمويل البنكي والأقساط والموافقة',
        'finance bank': 'البنك الممول',
        '-- select bahrain bank --': '-- اختر البنك البحريني --',
        'national bank of bahrain (nbb)': 'بنك البحرين الوطني (NBB)',
        'ahli united bank (aub)': 'البنك الأهلي المتحد (AUB)',
        'bank of bahrain & kuwait (bbk)': 'بنك البحرين والكويت (BBK)',
        'bahrain islamic bank (bisb)': 'بنك البحرين الإسلامي (BisB)',
        'kuwait finance house (kfh)': 'بيت التمويل الكويتي (KFH)',
        'al salam bank': 'مصرف السلام',
        'khaleeji bank': 'المصرف الخليجي',
        'ithmaar bank': 'بنك الإثمار',
        'tashilat / bcfc': 'تسهيلات البحرين (BCFC)',
        'other finance co.': 'شركة تمويل أخرى',
        'approval status': 'حالة الموافقة',
        'pending bank review': 'بانتظار مراجعة البنك',
        'pre-approved': 'موافقة مبدئية',
        'lpo issued (ready)': 'تم إصدار أمر الشراء (LPO)',
        'bank disbursed': 'تم صرف التمويل',
        'lpo / approval ref no.': 'رقم مرجع الموافقة / LPO',
        'down payment (bhd)': 'الدفعة الأولى (د.ب)',
        'loan tenure (months)': 'مدة التمويل (أشهر)',
        '12 months (1 yr)': '12 شهراً (سنة)',
        '24 months (2 yrs)': '24 شهراً (سنتان)',
        '36 months (3 yrs)': '36 شهراً (3 سنوات)',
        '48 months (4 yrs)': '48 شهراً (4 سنوات)',
        '60 months (5 yrs)': '60 شهراً (5 سنوات)',
        '72 months (6 yrs)': '72 شهراً (6 سنوات)',
        '84 months (7 yrs)': '84 شهراً (7 سنوات)',
        'profit / interest rate (% p.a.)': 'نسبة الفائدة / الربح (% سنوياً)',
        'financed principal (bhd)': 'مبلغ التمويل الصافي (د.ب)',
        'est. monthly emi (bhd)': 'القسط الشهري التقديري (د.ب)',
        'sale status': 'حالة البيع',
        'cancelled': 'ملغي',
        'pending balance': 'رصيد معلق',
        'delivery status': 'حالة التسليم',
        'scheduled': 'مجدول',
        'delivered': 'تم التسليم',
        'on hold': 'قيد الانتظار',
        'delivery date': 'تاريخ التسليم',
        'delivery incharge staff': 'موظف مسؤول التسليم',
        '-- select delivery incharge --': '-- اختر مسؤول التسليم --',
        'staff assigned for vehicle inspection & delivery handover.': 'الموظف المكلف بفحص المركبة وتسليمها للعميل.',
        'remarks': 'ملاحظات',
        'additional remarks about the sale': 'ملاحظات إضافية حول البيع',
        'insurance policy details': 'تفاصيل بوليصة التأمين',
        'insurance company': 'شركة التأمين',
        'select company': 'اختر الشركة',
        'policy number': 'رقم البوليصة',
        'policy expiry date': 'تاريخ انتهاء البوليصة',
        'delivery checklist': 'قائمة فحص التسليم',
        'verify issued documents and handover requirements': 'تأكد من المستندات الصادرة ومتطلبات التسليم',
        'invoice signed': 'تم توقيع الفاتورة',
        'payment cleared': 'تم تأكيد السداد',
        'insurance issued': 'تم إصدار التأمين',
        'rc transfer initiated': 'تم بدء نقل الملكية',
        'agreement': 'العقد',
        'delivery note': 'مذكرة التسليم',
        'vehicle condition certificate': 'شهادة حالة المركبة',
        'next: review & confirm': 'التالي: المراجعة والتأكيد',
        'step 1': 'الخطوة 1',
        'step 2 — review & confirm': 'الخطوة 2 — المراجعة والتأكيد',
        'read-only preview — no changes after this point': 'معاينة للقراءة فقط — راجع قبل الحفظ النهائي',
        'sale scenario': 'نوع البيع',
        'vehicle details': 'تفاصيل المركبة',
        'make / model': 'النوع / الموديل',
        'plate no': 'رقم اللوحة',
        'acquisition cost': 'تكلفة الاستحواذ',
        'buyer / customer': 'المشتري / العميل',
        'name': 'الاسم',
        'cpr / id': 'البطاقة / الهوية',
        'phone': 'الهاتف',
        'nationality': 'الجنسية',
        'consignor / owner': 'المالك / المودِع',
        'agreed payout': 'المستحق للمالك',
        'pricing summary (bhd)': 'ملخص التسعير (د.ب)',
        'sold price': 'سعر البيع',
        'taxable margin': 'الهامش الخاضع للضريبة',
        'vat (10%)': 'الضريبة (10%)',
        'transfer fee': 'رسوم التحويل',
        'less: trade-in allowance': 'ناقص: قيمة الاستبدال',
        'total contract value': 'إجمالي قيمة العقد',
        'net payable after trade-in': 'الصافي المطلوب بعد الاستبدال',
        'advance paid': 'المدفوع مقدماً',
        'auto finance': 'التمويل البنكي',
        'delivery & assignment': 'التسليم والتعيين',
        'delivery incharge': 'مسؤول التسليم',
        'back to edit': 'العودة للتعديل',
        'create sale record': 'إنشاء سجل البيع',
        'manage and track all vehicle sales and deliveries.': 'إدارة وتتبع جميع مبيعات المركبات وعمليات التسليم.',
        'total sales': 'إجمالي المبيعات',
        'total value': 'إجمالي القيمة',
        'full table': 'الجدول الكامل',
        'sidebar': 'العرض الجانبي',
        '+new sale': '+ بيع جديد',
        'sale id': 'رقم البيع',
        'scenario': 'النوع',
        'invoice no': 'رقم الفاتورة',
        'sale date': 'تاريخ البيع',
        'person name': 'اسم العميل',
        'mobile number': 'رقم الجوال',
        'invoice id': 'رقم الفاتورة',
        'click any sale in the table to view its invoice & payment history': 'انقر على أي عملية بيع في الجدول لعرض الفاتورة وسجل المدفوعات',
        'no sales records found.': 'لم يتم العثور على سجلات مبيعات.',
        'no sales records found matching the selected filter.': 'لم يتم العثور على مبيعات تطابق التصفية المحددة.',
        'record payment': 'تسجيل دفعة',
        'delivery & client handover checklist': 'قائمة التسليم وتسليم العميل',
        'payment transaction history': 'سجل معاملات الدفع',
        'receipt no': 'رقم الإيصال',
        'amount paid': 'المبلغ المدفوع',
        'total paid:': 'إجمالي المدفوع:',
        'record customer payment': 'تسجيل دفعة عميل',
        'total invoiced': 'إجمالي الفاتورة',
        'already paid': 'المدفوع مسبقاً',
        'receipt number': 'رقم الإيصال',
        'payment date': 'تاريخ الدفع',
        'payment amount (bhd)': 'مبلغ الدفع (د.ب)',
        'pay full balance': 'دفع الرصيد كاملاً',
        'final settlement': 'تسوية نهائية',
        'installment payment': 'دفعة قسط',
        'part payment': 'دفعة جزئية',
        'transaction ref / cheque no': 'مرجع التحويل / رقم الشيك',
        'notes / remarks': 'ملاحظات',
        'remaining balance:': 'الرصيد المتبقي:',
        'print receipt voucher': 'طباعة سند القبض',
        'print bahrain tax invoice': 'طباعة الفاتورة الضريبية البحرينية',
        'invoice fully paid': 'الفاتورة مدفوعة بالكامل',
        'payment recorded!': 'تم تسجيل الدفعة!',
        'done': 'تم',
        'are you sure?': 'هل أنت متأكد؟',
        'this sale record will be deleted permanently!': 'سيتم حذف سجل البيع هذا نهائياً!',
        'delete sale record?': 'حذف سجل البيع؟',
        'sale record created successfully!': 'تم إنشاء سجل البيع بنجاح!',
        'sale record updated successfully!': 'تم تحديث سجل البيع بنجاح!',
        'save failed': 'فشل الحفظ',

        // --- Phase 4: Validation Messages, Modals & Document Labels ---
        'this field is required.': 'هذا الحقل مطلوب.',
        'enter a valid bahrain phone number (8 digits, e.g. +973 3312 3456).': 'أدخل رقم هاتف بحريني صحيح (8 أرقام، مثال: +973 3312 3456).',
        'enter a valid email address (e.g. name@example.com).': 'أدخل عنوان بريد إلكتروني صحيح (مثال: name@example.com).',
        'enter a valid 9-digit bahrain cpr number.': 'أدخل رقم بطاقة ذكية بحرينية صحيح مكون من 9 أرقام.',
        'enter a valid bahrain plate number (up to 6 digits).': 'أدخل رقم لوحة بحريني صحيح (حتى 6 أرقام).',
        'enter a valid mileage in km (whole number, e.g. 19859).': 'أدخل قراءة عداد صحيحة بالكيلومتر (رقم صحيح، مثال: 19859).',
        'enter a valid engine size in cc (whole number, e.g. 1500).': 'أدخل سعة محرك صحيحة بالـ CC (مثال: 1500).',
        'enter a valid 22-character bahrain iban (starts with bh).': 'أدخل رقم آيبان بحريني صحيح مكون من 22 خانة (يبدأ بـ BH).',
        'enter a valid number.': 'أدخل رقماً صحيحاً.',
        'enter a valid date.': 'أدخل تاريخاً صحيحاً.',
        'sales receipt voucher & contract': 'سند قبض المبيعات والعقد',
        'bahrain official': 'معتمد في البحرين',
        'print receipt': 'طباعة الإيصال',
        'sahara motors w.l.l. • kingdom of bahrain nbr compliant system': 'سيارات الصحراء ذ.م.م • نظام متوافق مع الجهاز الوطني للإيرادات بالبحرين',
        'error': 'خطأ',
        'all paid!': 'مدفوعة بالكامل!',
        'there are no pending staff salaries to disburse for this month.': 'لا توجد رواتب معلقة للصرف لهذا الشهر.',
        'install app': 'تثبيت التطبيق',
        'install mobile / desktop app': 'تثبيت التطبيق على الجوال أو الكمبيوتر',
        'powered by': 'تطوير وتشغيل:',
        'developed by': 'تطوير:',
        'developed by dhanam technologies': 'تم التطوير بواسطة شركة دانام تكنولوجيز',
        'no internet connection': 'لا يوجد اتصال بالإنترنت',
        'retry connection': 'إعادة الاتصال',
        'view-only mode': 'وضع العرض فقط'
    });

    var PATTERN_RULES = [
        {
            re: /^Showing (\d+) to (\d+) of (\d+) entries \(Total: (\d+)\)$/i,
            ar: function (m) { return 'عرض ' + m[1] + ' إلى ' + m[2] + ' من أصل ' + m[3] + ' سجل (الإجمالي: ' + m[4] + ')'; }
        },
        {
            re: /^Showing (\d+) to (\d+) of (\d+) entries$/i,
            ar: function (m) { return 'عرض ' + m[1] + ' إلى ' + m[2] + ' من أصل ' + m[3] + ' سجل'; }
        },
        {
            re: /^Showing (\d+) of (\d+) entries$/i,
            ar: function (m) { return 'عرض ' + m[1] + ' من أصل ' + m[2] + ' سجل'; }
        },
        {
            re: /^Showing (\d+) of (\d+) events$/i,
            ar: function (m) { return 'عرض ' + m[1] + ' من أصل ' + m[2] + ' حدث'; }
        },
        {
            re: /^(\d+)\s+Pending$/i,
            ar: function (m) { return m[1] + ' بانتظار الموافقة'; }
        },
        {
            re: /^Pending Approvals \((\d+)\)$/i,
            ar: function (m) { return 'موافقات معلقة (' + m[1] + ')'; }
        },
        {
            re: /^(\d+)\s+Users?$/i,
            ar: function (m) { return m[1] === '1' ? 'مستخدم 1' : (m[1] + ' مستخدمين'); }
        },
        {
            re: /^(\d+)\s+actions? gated$/i,
            ar: function (m) { return m[1] + ' إجراءات خاضعة للموافقة'; }
        },
        {
            re: /^Edit User:\s*(.+)$/i,
            ar: function (m) { return 'تعديل المستخدم: ' + m[1]; }
        },
        {
            re: /^Action Logs Performed by (.+)$/i,
            ar: function (m) { return 'سجل العمليات المنفذة بواسطة ' + m[1]; }
        },
        {
            re: /^Manage permissions and account settings for (.+)$/i,
            ar: function (m) { return 'إدارة الصلاحيات وإعدادات الحساب لـ ' + m[1]; }
        },
        {
            re: /^Review:\s*(.+)$/i,
            ar: function (m) { return 'مراجعة الطلب: ' + m[1]; }
        },
        {
            re: /^No matches found for ["'](.+)["']$/i,
            ar: function (m) { return 'لم يتم العثور على نتائج لـ "' + m[1] + '"'; }
        },
        {
            re: /^Created:\s*(.+)$/i,
            ar: function (m) { return 'تاريخ الإنشاء: ' + (m[1] === '-' ? '-' : m[1]); }
        },
        {
            re: /^Last:\s*(.+)$/i,
            ar: function (m) { return 'آخر دخول: ' + (m[1] === 'Never' ? 'لا يوجد' : m[1]); }
        },
        {
            re: /^Logout:\s*(.+)$/i,
            ar: function (m) { return 'خروج: ' + m[1]; }
        },
        {
            re: /^ID:\s*(.+)$/i,
            ar: function (m) { return 'المعرّف: ' + m[1]; }
        },
        {
            re: /^Staff:\s*(.+)$/i,
            ar: function (m) { return 'الموظف: ' + m[1]; }
        },
        {
            re: /^CPR:\s*(.+)$/i,
            ar: function (m) { return 'البطاقة الذكية: ' + m[1]; }
        },
        {
            re: /^By:\s*(.+?)\s*•\s*Target:\s*(.+)$/i,
            ar: function (m) { return 'بواسطة: ' + m[1] + ' • السجل: ' + m[2]; }
        },
        {
            re: /^No user matches reference (.+)$/i,
            ar: function (m) { return 'لا يوجد مستخدم يطابق المرجع ' + m[1]; }
        },
        {
            re: /^(Suspend|Activate) User Account\?$/i,
            ar: function (m) { return (m[1].toLowerCase() === 'suspend' ? 'إيقاف' : 'تفعيل') + ' حساب المستخدم؟'; }
        },
        {
            re: /^Yes,\s*(Suspend|Activate)$/i,
            ar: function (m) { return 'نعم، ' + (m[1].toLowerCase() === 'suspend' ? 'إيقاف' : 'تفعيل'); }
        },
        {
            re: /^Account (Suspended|Activated)$/i,
            ar: function (m) { return m[1].toLowerCase() === 'suspended' ? 'تم إيقاف الحساب' : 'تم تفعيل الحساب'; }
        },
        {
            re: /^Are you sure you want to delete ([^?]+)\? This cannot be undone\.$/i,
            ar: function (m) { return 'هل أنت متأكد من حذف ' + m[1] + ' نهائياً؟ لا يمكن التراجع عن هذا الإجراء.'; }
        },
        {
            re: /^Password for (.+) has been changed and encrypted\.$/i,
            ar: function (m) { return 'تم تغيير وتشفير كلمة المرور للحساب ' + m[1] + ' بنجاح.'; }
        },
        {
            re: /^(.+) insurance (expired|expires in \d+ day\(s\))$/i,
            ar: function (m) {
                var expMatch = m[2].match(/(\d+)/);
                return 'تأمين المركبة ' + m[1] + (expMatch ? (' ينتهي خلال ' + expMatch[1] + ' يوم') : ' منتهي الصلاحية');
            }
        },
        {
            re: /^Invalid username or password\. (\d+) attempt\(s\) remaining\.$/i,
            ar: function (m) { return 'اسم المستخدم أو كلمة المرور غير صحيحة. متبقي ' + m[1] + ' محاولات.'; }
        },
        {
            re: /^Too many failed login attempts\. Try again in (\d+) minute\(s\)\.$/i,
            ar: function (m) { return 'محاولات دخول فاشلة متكررة. حاول مجدداً بعد ' + m[1] + ' دقيقة.'; }
        },
        {
            re: /^(\d+)\s+Units?$/i,
            ar: function (m) { return m[1] + ' مركبة'; }
        },
        {
            re: /^(\d+)\s+Campaigns?$/i,
            ar: function (m) { return m[1] + ' حملات'; }
        },
        {
            re: /^(\d+)\s+Enquiries$/i,
            ar: function (m) { return m[1] + ' استفسارات'; }
        },
        {
            re: /^(\d+)\s+Leads?$/i,
            ar: function (m) { return m[1] + ' مهتمين'; }
        },
        {
            re: /^(\d+)\s+Sales?$/i,
            ar: function (m) { return m[1] + ' مبيعات'; }
        },
        {
            re: /^(\d+)\s+Vehicles?$/i,
            ar: function (m) { return m[1] + ' مركبات'; }
        },
        {
            re: /^(\d+)\s+Customers?$/i,
            ar: function (m) { return m[1] + ' عملاء'; }
        },
        {
            re: /^●\s*BHD\s+([\d.,]+)\s*•\s*(\d+)\s+Leads$/i,
            ar: function (m) { return '● ' + m[1] + ' د.ب • ' + m[2] + ' مهتمين'; }
        },
        {
            re: /^([+\-●]*\s*)BHD\s+([\d.,]+)$/i,
            ar: function (m) { return m[1] + m[2] + ' د.ب'; }
        },
        {
            re: /^([+\-]?\d[\d.,]*)\s*BHD$/i,
            ar: function (m) { return m[1] + ' د.ب'; }
        },
        {
            re: /^●\s*(\d+)\s+Active Follow-ups$/i,
            ar: function (m) { return '● ' + m[1] + ' متابعات نشطة'; }
        },
        {
            re: /^(\d+)d in stock$/i,
            ar: function (m) { return m[1] + ' يوم في المخزون'; }
        },
        {
            re: /^Aging\s+(\d+)d\s*[—\-]\s*Adjust Price$/i,
            ar: function (m) { return 'تجاوزت ' + m[1] + ' يوماً — تعديل السعر'; }
        },
        {
            re: /^Editing Vehicle:\s*(.+)$/i,
            ar: function (m) { return 'تعديل المركبة: ' + m[1]; }
        },
        {
            re: /^Editing Customer Profile:\s*(.+)$/i,
            ar: function (m) { return 'تعديل ملف العميل: ' + m[1]; }
        },
        {
            re: /^Editing Sales Record:\s*(.+)$/i,
            ar: function (m) { return 'تعديل سجل البيع: ' + m[1]; }
        },
        {
            re: /^Vehicle Master:\s*(.+)$/i,
            ar: function (m) { return 'ملف المركبة: ' + m[1]; }
        },
        {
            re: /^Lead Dossier:\s*(.+)$/i,
            ar: function (m) { return 'ملف المهتم: ' + m[1]; }
        },
        {
            re: /^Customer Details:\s*(.+)$/i,
            ar: function (m) { return 'تفاصيل العميل: ' + m[1]; }
        },
        {
            re: /^Test Drive \/ Reserve:\s*(.+)$/i,
            ar: function (m) { return 'تجربة قيادة / حجز: ' + m[1]; }
        },
        {
            re: /^(\d+)\s+files?$/i,
            ar: function (m) { return m[1] + ' ملفات'; }
        },
        {
            re: /^(\d+)\s+(Entries|Vouchers|Records|Policies|Reports|Fields)$/i,
            ar: function (m) {
                var w = m[2].toLowerCase();
                var map = { entries: 'قيود', vouchers: 'سندات', records: 'سجلات', policies: 'بوالص', reports: 'تقارير', fields: 'حقول' };
                return m[1] + ' ' + (map[w] || m[2]);
            }
        },
        {
            re: /^(\d+)\s+Staff(?:\s+Members)?$/i,
            ar: function (m) { return m[1] + ' موظفين'; }
        },
        {
            re: /^(\d+)\s+Cars$/i,
            ar: function (m) { return m[1] + ' سيارات'; }
        },
        {
            re: /^(\d+)\s+Installments Recorded$/i,
            ar: function (m) { return 'تم تسجيل ' + m[1] + ' دفعات'; }
        },
        {
            re: /^Total Internal Profit:\s*BHD\s+([\d.,-]+)$/i,
            ar: function (m) { return 'إجمالي الربح الداخلي: ' + m[1] + ' د.ب'; }
        },
        {
            re: /^Total VAT \(10%\):\s*BHD\s+([\d.,-]+)$/i,
            ar: function (m) { return 'إجمالي الضريبة (10%): ' + m[1] + ' د.ب'; }
        },
        {
            re: /^Balance Due:\s*BHD\s+([\d.,-]+)$/i,
            ar: function (m) { return 'الرصيد المتبقي: ' + m[1] + ' د.ب'; }
        },
        {
            re: /^Basic:\s*([\d.,]+)\s*BHD$/i,
            ar: function (m) { return 'الأساسي: ' + m[1] + ' د.ب'; }
        },
        {
            re: /^(.+?)\s+—\s+Campaign Full Details$/i,
            ar: function (m) { return m[1] + ' — التفاصيل الكاملة للحملة'; }
        },
        {
            re: /^Payslip\s*-\s*(.+)$/i,
            ar: function (m) { return 'قسيمة الراتب - ' + m[1]; }
        },
        {
            re: /^Enter a valid 4-digit year \(1950[–-](\d+)\)\.$/i,
            ar: function (m) { return 'أدخل سنة صحيحة من 4 أرقام (1950-' + m[1] + ').'; }
        },
        {
            re: /^Value must be at least ([\d.-]+)\.$/i,
            ar: function (m) { return 'يجب أن تكون القيمة على الأقل ' + m[1] + '.'; }
        },
        {
            re: /^Value must be at most ([\d.-]+)\.$/i,
            ar: function (m) { return 'يجب أن لا تتجاوز القيمة ' + m[1] + '.'; }
        }
    ];

    function translateText(raw) {
        if (raw == null) return raw;
        var str = String(raw);
        if (!/[A-Za-z]/.test(str)) return str;

        var trimmed = str.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        if (!trimmed) return str;

        // Preserve leading/trailing single whitespace
        var leadMatch = str.match(/^(\s*)/);
        var trailMatch = str.match(/(\s*)$/);
        var lead = leadMatch ? leadMatch[1] : '';
        var trail = trailMatch ? trailMatch[1] : '';

        // Strip trailing required * or : cleanly and re-attach
        var suffix = '';
        var core = trimmed;
        if (core.endsWith(' *')) {
            suffix = ' *';
            core = core.slice(0, -2).trim();
        } else if (core.endsWith('*') && core.length > 1) {
            suffix = '*';
            core = core.slice(0, -1).trim();
        } else if (core.endsWith(':') && core.length > 1 && !AR_DICT[core.toLowerCase()]) {
            suffix = ':';
            core = core.slice(0, -1).trim();
        }

        var key = normalizeKey(core);
        if (AR_DICT[key]) {
            return lead + AR_DICT[key] + suffix + trail;
        }

        for (var i = 0; i < PATTERN_RULES.length; i++) {
            var m = trimmed.match(PATTERN_RULES[i].re);
            if (m) {
                return lead + PATTERN_RULES[i].ar(m) + trail;
            }
        }

        return str;
    }

    function getLang() {
        try {
            return localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en';
        } catch (e) {
            return 'en';
        }
    }

    function isArabic() {
        return getLang() === 'ar';
    }

    function t(text, arFallback) {
        if (!isArabic()) return text;
        var out = translateText(text);
        if (out === text && arFallback) return arFallback;
        return out;
    }

    // WeakMap tracking original English and last written Arabic for each Text Node
    var _origTextMap = new WeakMap();
    var _lastArTextMap = new WeakMap();
    var _isTranslating = false;
    var _observer = null;
    var _mutateTimer = null;

    var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, KBD: 1, TEXTAREA: 1, SVG: 1 };

    function shouldSkipElement(el) {
        if (!el || el.nodeType !== 1) return false;
        if (SKIP_TAGS[el.tagName]) return true;
        if (el.id === 'topbarLangToggle' || el.id === 'loginLangToggle') return true;
        if (el.hasAttribute && el.hasAttribute('data-no-i18n')) return true;
        if (el.closest && el.closest('[data-no-i18n], pre, code, kbd, svg')) return true;
        // Preserve email/code monospaced handles like @username unless it looks like normal sentence text
        return false;
    }

    function translateNodeList(root, targetLang) {
        if (!root) return;
        var toAr = targetLang === 'ar';
        var doc = root.ownerDocument || document;

        // 1. Translate Attributes (placeholder, title, aria-label, submit/button input values)
        if (root.querySelectorAll) {
            var attrEls = root.querySelectorAll('[placeholder], [title], [aria-label], input[type="submit"], input[type="button"], input[type="reset"]');
            for (var i = 0; i < attrEls.length; i++) {
                var el = attrEls[i];
                if (SKIP_TAGS[el.tagName] || (el.hasAttribute && el.hasAttribute('data-no-i18n'))) continue;

                ['placeholder', 'title', 'aria-label'].forEach(function (attr) {
                    var val = el.getAttribute(attr);
                    if (!val) return;
                    var enAttrName = 'data-i18n-en-' + attr;
                    var arAttrName = 'data-i18n-ar-' + attr;
                    var savedEn = el.getAttribute(enAttrName);
                    var savedAr = el.getAttribute(arAttrName);
                    if (toAr) {
                        if ((!savedEn || val !== savedAr) && /[A-Za-z]/.test(val)) {
                            el.setAttribute(enAttrName, val);
                            savedEn = val;
                        }
                        var origVal = savedEn || val;
                        var trVal = translateText(origVal);
                        if (trVal && trVal !== origVal) {
                            el.setAttribute(arAttrName, trVal);
                            if (val !== trVal) el.setAttribute(attr, trVal);
                        }
                    } else if (savedEn) {
                        if (val !== savedEn) el.setAttribute(attr, savedEn);
                    }
                });

                if (el.tagName === 'INPUT' && (el.type === 'submit' || el.type === 'button' || el.type === 'reset')) {
                    var v = el.value;
                    if (v) {
                        var btnEn = el.getAttribute('data-i18n-en-val');
                        var btnAr = el.getAttribute('data-i18n-ar-val');
                        if (toAr) {
                            if ((!btnEn || v !== btnAr) && /[A-Za-z]/.test(v)) {
                                el.setAttribute('data-i18n-en-val', v);
                                btnEn = v;
                            }
                            var ov = btnEn || v;
                            var tv = translateText(ov);
                            if (tv && tv !== ov) {
                                el.setAttribute('data-i18n-ar-val', tv);
                                if (v !== tv) el.value = tv;
                            }
                        } else if (btnEn && v !== btnEn) {
                            el.value = btnEn;
                        }
                    }
                }
            }
        }

        // 2. Walk Text Nodes (including <option> text cleanly)
        var walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var nodes = [];
        var node;
        while ((node = walker.nextNode())) {
            nodes.push(node);
        }

        for (var j = 0; j < nodes.length; j++) {
            var tn = nodes[j];
            var parent = tn.parentElement;
            if (!parent || shouldSkipElement(parent)) continue;

            var current = tn.nodeValue;
            if (!current || !current.trim()) continue;

            if (toAr) {
                var lastAr = _lastArTextMap.get(tn);
                // Record or refresh original English text if dynamically updated in English
                if (!_origTextMap.has(tn) || (current !== lastAr && /[A-Za-z]/.test(current))) {
                    _origTextMap.set(tn, current);
                }
                var orig = _origTextMap.get(tn) || current;
                var translated = translateText(orig);
                if (translated && translated !== orig) {
                    _lastArTextMap.set(tn, translated);
                    if (current !== translated) tn.nodeValue = translated;
                }
            } else {
                var savedOrig = _origTextMap.get(tn);
                if (savedOrig != null && current !== savedOrig) {
                    tn.nodeValue = savedOrig;
                }
            }
        }
    }

    function translateDocumentTitle(targetLang) {
        if (!document.title) return;
        var docEl = document.documentElement;
        var savedEn = docEl.getAttribute('data-i18n-doc-title-en');
        var savedAr = docEl.getAttribute('data-i18n-doc-title-ar');
        if (!savedEn || (targetLang === 'ar' && /[A-Za-z]/.test(document.title) && document.title !== savedAr)) {
            docEl.setAttribute('data-i18n-doc-title-en', document.title);
            savedEn = document.title;
        }
        var enTitle = savedEn || document.title;
        if (targetLang === 'ar') {
            var translatedTitle = enTitle;
            var m = enTitle.match(/^Sahara Motors(?: ERP)?\s*-\s*(.+)$/i);
            var mPipe = !m ? enTitle.match(/^(.+?)\s*\|\s*Sahara Motors(?: ERP)?$/i) : null;
            if (m) {
                var suffixKey = m[1].trim().toLowerCase();
                var suffixAr = PAGE_TITLE_AR_SUFFIXES[suffixKey] || translateText(m[1].trim());
                translatedTitle = 'سيارات الصحراء ERP - ' + suffixAr;
            } else if (mPipe) {
                var prefixKey = mPipe[1].trim().toLowerCase();
                var prefixAr = PAGE_TITLE_AR_SUFFIXES[prefixKey] || translateText(mPipe[1].trim());
                translatedTitle = prefixAr + ' | سيارات الصحراء ERP';
            } else {
                translatedTitle = translateText(enTitle);
            }
            docEl.setAttribute('data-i18n-doc-title-ar', translatedTitle);
            document.title = translatedTitle;
        } else {
            document.title = enTitle;
        }
    }

    function ensureArabicFont(targetLang) {
        if (targetLang !== 'ar' || !document.head) return;
        if (!document.getElementById(FONT_LINK_ID)) {
            var link = document.createElement('link');
            link.id = FONT_LINK_ID;
            link.rel = 'stylesheet';
            link.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap';
            document.head.appendChild(link);
        }
    }

    function setupObserver() {
        if (_observer || typeof MutationObserver === 'undefined' || !document.body) return;
        _observer = new MutationObserver(function () {
            if (_isTranslating || !isArabic()) return;
            if (_mutateTimer) clearTimeout(_mutateTimer);
            _mutateTimer = setTimeout(function () {
                _mutateTimer = null;
                if (!_isTranslating && isArabic() && document.body) {
                    runTranslation(document.body, 'ar');
                }
            }, 25);
        });
        _observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true
        });
    }

    function runTranslation(root, targetLang) {
        if (_isTranslating) return;
        _isTranslating = true;
        try {
            translateNodeList(root || document.body, targetLang);
        } finally {
            _isTranslating = false;
        }
    }

    function applyLanguage(lang) {
        var targetLang = (lang === 'ar') ? 'ar' : 'en';
        try { localStorage.setItem(STORAGE_KEY, targetLang); } catch (e) {}

        document.documentElement.lang = targetLang;
        document.documentElement.dir = targetLang === 'ar' ? 'rtl' : 'ltr';

        ensureArabicFont(targetLang);
        translateDocumentTitle(targetLang);

        var toggleBtn = document.getElementById('topbarLangToggle');
        if (toggleBtn) toggleBtn.textContent = targetLang === 'ar' ? 'EN' : 'AR';

        var mobToggleBtn = document.getElementById('mobileLangToggle');
        if (mobToggleBtn) mobToggleBtn.textContent = targetLang === 'ar' ? 'EN' : 'AR';

        var loginToggleBtn = document.getElementById('loginLangToggle');
        if (loginToggleBtn) loginToggleBtn.textContent = targetLang === 'ar' ? 'English' : 'عربي';

        if (document.body) {
            runTranslation(document.body, targetLang);
            if (targetLang === 'ar') setupObserver();
        }
        try {
            window.dispatchEvent(new CustomEvent('erp-lang-changed', { detail: { lang: targetLang } }));
        } catch (e) {}
    }

    function toggleLanguage() {
        applyLanguage(isArabic() ? 'en' : 'ar');
    }

    // Apply direction immediately on script parse to minimize layout flash
    var initialLang = getLang();
    document.documentElement.lang = initialLang;
    document.documentElement.dir = initialLang === 'ar' ? 'rtl' : 'ltr';

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            applyLanguage(getLang());
        });
    } else {
        applyLanguage(initialLang);
    }

    window.SaharaI18n = {
        getLang: getLang,
        isArabic: isArabic,
        t: t,
        translateText: translateText,
        translateSubtree: function (el) { runTranslation(el || document.body, getLang()); },
        applyLanguage: applyLanguage,
        toggleLanguage: toggleLanguage,
        registerDict: addTranslations
    };
})(window, document);
