<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>هيكلة فريق حِراك</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css" />
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
</head>
<body>
  <header class="topbar">
    <div>
      <div class="eyebrow">حِراك 2026 — 2027</div>
      <h1>مساحة بناء الهيكلة</h1>
      <p>رتّبوا الأدوار، ناقشوا توزيعها، ووصلوا إلى هيكلة واضحة.</p>
    </div>
    <div class="top-actions">
      <span id="syncState" class="sync"><i></i> وضع محلي</span>
      <button class="btn secondary" id="shareBtn">نسخ رابط المشاركة</button>
      <button class="btn primary" id="addBtn">＋ إضافة دور</button>
    </div>
  </header>

  <main class="page">
    <section class="toolbar">
      <div class="room">
        <span class="room-label">مساحة العمل</span>
        <strong id="boardCode">مساحة خاصة بهذا الجهاز</strong>
      </div>
      <div class="toolbar-actions">
        <label class="name-field">اسم المشارك
          <input id="personName" maxlength="24" placeholder="اكتب اسمك" />
        </label>
        <button class="btn ghost" id="resetBtn">إعادة الترتيب الأولي</button>
      </div>
    </section>

    <section class="intro">
      <div>
        <h2>رتّبوا الأدوار حسب طبيعة عملها</h2>
        <p>اسحب الدور إلى القسم المناسب. يمكنكم تعديل الاسم أو التفاصيل، وإضافة أدوار جديدة.</p>
      </div>
      <div class="hint">⠿ اسحب البطاقة لنقلها بين الأقسام</div>
    </section>

    <section class="board" id="board">
      <div class="column" data-category="admin">
        <div class="column-head"><div><span class="dot teal"></span><h3>الأدوار الإدارية</h3></div><span class="count" id="count-admin">0</span></div>
        <p class="column-desc">التخطيط، الإدارة، التنسيق، الإشراف والمتابعة المستمرة.</p>
        <div class="cards" id="cards-admin"></div>
        <button class="add-inline" data-add="admin">＋ إضافة دور إداري</button>
      </div>
      <div class="column" data-category="specialist">
        <div class="column-head"><div><span class="dot purple"></span><h3>التخصصية التنفيذية</h3></div><span class="count" id="count-specialist">0</span></div>
        <p class="column-desc">مهام تخصصية تنتج مخرجات واضحة أو تتطلب مهارة محددة.</p>
        <div class="cards" id="cards-specialist"></div>
        <button class="add-inline" data-add="specialist">＋ إضافة دور تخصصي</button>
      </div>
      <div class="column" data-category="seasonal">
        <div class="column-head"><div><span class="dot lime"></span><h3>الموسمية والفعاليات</h3></div><span class="count" id="count-seasonal">0</span></div>
        <p class="column-desc">مهام تُفعّل عند تنفيذ فعالية أو برنامج أو نشاط محدد.</p>
        <div class="cards" id="cards-seasonal"></div>
        <button class="add-inline" data-add="seasonal">＋ إضافة دور موسمي</button>
      </div>
      <div class="column undecided" data-category="undecided">
        <div class="column-head"><div><span class="dot gray"></span><h3>غير محسوم</h3></div><span class="count" id="count-undecided">0</span></div>
        <p class="column-desc">أدوار نحتاج مناقشة تصنيفها أو نطاقها قبل اعتمادها.</p>
        <div class="cards" id="cards-undecided"></div>
        <button class="add-inline" data-add="undecided">＋ إضافة للمراجعة</button>
      </div>
    </section>

    <footer>
      <span>مساحة تشاركية للنقاش — لا تعتمد الهيكلة النهائية إلا بعد المراجعة.</span>
      <span id="lastUpdated">لم تُجرَ تعديلات بعد</span>
    </footer>
  </main>

  <dialog id="roleDialog">
    <form method="dialog" id="roleForm">
      <div class="dialog-head">
        <div><span class="eyebrow">بطاقة الدور</span><h2 id="dialogTitle">إضافة دور</h2></div>
        <button class="close" value="cancel" aria-label="إغلاق">×</button>
      </div>
      <input type="hidden" id="roleId">
      <label>اسم الدور<input id="roleTitle" required maxlength="90" placeholder="مثال: إدارة شؤون المتطوعين والساعات"></label>
      <label>التصنيف
        <select id="roleCategory">
          <option value="admin">إدارية</option>
          <option value="specialist">تخصصية تنفيذية</option>
          <option value="seasonal">موسمية / فعاليات</option>
          <option value="undecided">غير محسوم</option>
        </select>
      </label>
      <label>ملاحظات أو مهام أساسية<textarea id="roleNotes" rows="3" placeholder="اكتب نطاق الدور أو المهام التي تندرج تحته..."></textarea></label>
      <div class="dialog-actions">
        <button type="button" class="btn danger" id="deleteBtn" hidden>حذف الدور</button>
        <span></span>
        <button class="btn secondary" value="cancel">إلغاء</button>
        <button class="btn primary" id="saveBtn" value="save">حفظ الدور</button>
      </div>
    </form>
  </dialog>

  <div id="toast" class="toast" role="status"></div>
  <script src="app.js"></script>
</body>
</html>
