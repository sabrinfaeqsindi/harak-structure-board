// حِراك 2026–2027
// نسخة تحافظ على بيانات Supabase الحالية وتدعم المسمّى المقترح واسم المسؤول.

const SUPABASE_URL = "https://tbhjnxosplbaidblrwvb.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sVigtvpxR5w8y93N9Y4j0A_poYGzG13";

const categories = ["admin", "specialist", "seasonal", "undecided"];

const params = new URLSearchParams(location.search);
let boardId = params.get("board");

let roles = [];
let supabaseClient = null;
let channel = null;
let saveTimer = null;
let remoteUpdate = false;
let boardReady = false;
let saveInProgress = false;

const $ = id => document.getElementById(id);

const configured =
  SUPABASE_URL.startsWith("https://") &&
  SUPABASE_ANON_KEY.startsWith("sb_publishable_");

// المحافظة على نفس مساحة العمل
if (!boardId) {
  boardId = "harak-iuc746lf";
  history.replaceState({}, "", `?board=${boardId}`);
}

$("boardCode").textContent = boardId;

// اسم المشارك محلي على جهازه
$("personName").value =
  localStorage.getItem("harak-person-name") || "";

$("personName").addEventListener("input", event => {
  localStorage.setItem(
    "harak-person-name",
    event.target.value.trim()
  );
});

// رسائل التنبيه
function notify(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");

  setTimeout(() => {
    $("toast").classList.remove("show");
  }, 2600);
}

// تحديث وقت آخر تعديل
function stamp() {
  $("lastUpdated").textContent =
    "آخر تعديل: " +
    new Date().toLocaleTimeString("ar-SA", {
      hour: "2-digit",
      minute: "2-digit"
    });
}

// حالة الاتصال
function setSyncState(message, state = "") {
  $("syncState").className =
    "sync" + (state ? " " + state : "");

  $("syncState").innerHTML =
    "<i></i> " + message;
}

// تفعيل أو تعطيل أزرار التعديل
function setEditingEnabled(enabled) {
  $("addBtn").disabled = !enabled;

  document.querySelectorAll("[data-add]").forEach(button => {
    button.disabled = !enabled;
  });
}

// إضافة الحقول الجديدة دون حذف أي بيانات قديمة
function normalizeRole(role) {
  return {
    ...role,
    proposedTitle: role.proposedTitle ?? "",
    assignee: role.assignee ?? ""
  };
}

// عرض الأدوار
function render() {
  categories.forEach(category => {
    const container = $("cards-" + category);

    container.innerHTML = "";

    const list = roles
      .filter(role => role.category === category)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

    $("count-" + category).textContent = list.length;

    list.forEach(role => {
      const card = document.createElement("article");

      card.className = "role-card";
      card.draggable = boardReady;
      card.dataset.id = role.id;

      // اسم الدور
      const title = document.createElement("div");

      title.className = "role-title";
      title.textContent = role.title || "";

      card.appendChild(title);

      // المسمّى المقترح
      if (role.proposedTitle) {
        const proposed = document.createElement("div");

        proposed.className = "role-proposed";
        proposed.textContent =
          "المسمّى المقترح: " + role.proposedTitle;

        card.appendChild(proposed);
      }

      // الملاحظات
      if (role.notes) {
        const notes = document.createElement("div");

        notes.className = "role-notes";
        notes.textContent = role.notes;

        card.appendChild(notes);
      }

      // اسم المسؤول
      if (role.assignee) {
        const assignee = document.createElement("div");

        assignee.className = "role-assignee";

        const label = document.createElement("span");
        label.textContent = "المسؤول:";

        const name = document.createElement("strong");
        name.textContent = role.assignee;

        assignee.append(label, name);

        card.appendChild(assignee);
      }

      // زر التعديل
      const tools = document.createElement("div");

      tools.className = "card-tools";

      const edit = document.createElement("button");

      edit.className = "icon-btn";
      edit.title = "تعديل";
      edit.textContent = "✎";
      edit.disabled = !boardReady;

      edit.onclick = () => openEditor(role);

      tools.appendChild(edit);
      card.appendChild(tools);

      // السحب والإفلات
      card.addEventListener("dragstart", event => {
        if (!boardReady) return;

        event.dataTransfer.setData(
          "text/plain",
          role.id
        );

        card.classList.add("dragging");
      });

      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
      });

      container.appendChild(card);
    });
  });
}

// حفظ البيانات في Supabase
async function persist() {
  if (
    remoteUpdate ||
    !boardReady ||
    !supabaseClient
  ) {
    return;
  }

  clearTimeout(saveTimer);

  saveTimer = setTimeout(async () => {
    if (saveInProgress) {
      return;
    }

    saveInProgress = true;

    const snapshot = roles.map(role => ({
      ...role
    }));

    const { error } = await supabaseClient
      .from("harak_boards")
      .upsert({
        id: boardId,
        data: snapshot,
        updated_at: new Date().toISOString()
      });

    saveInProgress = false;

    if (error) {
      notify("تعذر حفظ التعديل: " + error.message);

      setSyncState(
        "مشكلة في الحفظ",
        "error"
      );

      console.error("Save error:", error);

    } else {
      stamp();

      setSyncState(
        "متصل — تحديث مباشر",
        "live"
      );
    }
  }, 350);
}

// تنفيذ التعديل وإعادة العرض
function changed() {
  render();
  persist();
}

// فتح نافذة الدور
function openEditor(role = null, category = "undecided") {
  if (!boardReady) {
    notify("انتظر حتى يتم تحميل بيانات اللوحة.");
    return;
  }

  $("dialogTitle").textContent =
    role ? "تعديل الدور" : "إضافة دور";

  $("roleId").value = role?.id || "";

  $("roleTitle").value =
    role?.title || "";

  $("roleProposedTitle").value =
    role?.proposedTitle || "";

  $("roleAssignee").value =
    role?.assignee || "";

  $("roleCategory").value =
    role?.category || category;

  $("roleNotes").value =
    role?.notes || "";

  $("deleteBtn").hidden = !role;

  $("roleDialog").showModal();
}

// حفظ الدور
$("roleForm").addEventListener("submit", event => {
  if (event.submitter?.value !== "save") {
    return;
  }

  event.preventDefault();

  if (!boardReady) {
    notify(
      "لم يتم تحميل بيانات اللوحة؛ لم يُحفظ أي تغيير."
    );
    return;
  }

  const id = $("roleId").value;

  const existing = id
    ? roles.find(role => role.id === id)
    : null;

  const payload = {
    id: id || crypto.randomUUID(),

    title: $("roleTitle").value.trim(),

    proposedTitle:
      $("roleProposedTitle").value.trim(),

    assignee:
      $("roleAssignee").value.trim(),

    category:
      $("roleCategory").value,

    notes:
      $("roleNotes").value.trim(),

    // المحافظة على ترتيب الدور الحالي
    order: existing
      ? (existing.order ?? 0)
      : Date.now()
  };

  if (!payload.title) {
    return;
  }

  if (id) {
    roles = roles.map(role =>
      role.id === id
        ? { ...role, ...payload }
        : role
    );

  } else {
    roles.push(payload);
  }

  $("roleDialog").close();

  changed();

  notify("تم تحديث اللوحة");
});

// حذف الدور
$("deleteBtn").onclick = () => {
  if (!boardReady) return;

  const id = $("roleId").value;

  if (confirm("هل تريد حذف هذا الدور؟")) {
    roles = roles.filter(role => role.id !== id);

    $("roleDialog").close();

    changed();

    notify("تم حذف الدور");
  }
};

// إضافة دور جديد
$("addBtn").onclick = () => {
  openEditor();
};

// أزرار الإضافة داخل الأقسام
document.querySelectorAll("[data-add]").forEach(button => {
  button.onclick = () => {
    openEditor(null, button.dataset.add);
  };
});

// تفعيل السحب والإفلات للأقسام
document.querySelectorAll(".column").forEach(column => {

  column.addEventListener("dragover", event => {
    if (!boardReady) return;

    event.preventDefault();

    column.classList.add("drag-over");
  });

  column.addEventListener("dragleave", () => {
    column.classList.remove("drag-over");
  });

  column.addEventListener("drop", event => {
    if (!boardReady) return;

    event.preventDefault();

    column.classList.remove("drag-over");

    const id =
      event.dataTransfer.getData("text/plain");

    roles = roles.map(role =>
      role.id === id
        ? {
            ...role,
            category: column.dataset.category,
            order: Date.now()
          }
        : role
    );

    changed();
  });
});

// نسخ رابط المشاركة
$("shareBtn").onclick = async () => {
  const url = location.href;

  try {
    await navigator.clipboard.writeText(url);

    notify("نُسخ رابط اللوحة. أرسله إلى يزن.");

  } catch {
    prompt("انسخ رابط اللوحة:", url);
  }
};

// تحميل البيانات والاتصال المباشر
async function start() {

  setEditingEnabled(false);

  if (!configured || !window.supabase) {

    setSyncState(
      "تعذر إعداد الاتصال",
      "error"
    );

    notify(
      "لم يتم الاتصال بقاعدة البيانات. لم نحمّل قائمة بديلة."
    );

    render();

    return;
  }

  supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );

  const { data, error } = await supabaseClient
    .from("harak_boards")
    .select("data, updated_at")
    .eq("id", boardId)
    .maybeSingle();

  // إذا حدث خطأ، لا نستبدل البيانات
  if (error) {

    setSyncState(
      "تعذر تحميل البيانات",
      "error"
    );

    notify(
      "تعذر تحميل بيانات اللوحة من Supabase. لم يتم استبدالها."
    );

    console.error("Supabase load error:", error);

    render();

    return;
  }

  // لا ننشئ أدوارًا أولية إذا لم نجد اللوحة
  if (!data || !Array.isArray(data.data)) {

    setSyncState(
      "لم يتم العثور على بيانات اللوحة",
      "error"
    );

    notify(
      "لم نعثر على بيانات لهذه اللوحة؛ أوقفنا التهيئة التلقائية حمايةً للتعديلات السابقة."
    );

    render();

    return;
  }

  // تحميل نفس البيانات الموجودة في قاعدة البيانات
  roles = data.data.map(normalizeRole);

  boardReady = true;

  setEditingEnabled(true);

  render();

  if (data.updated_at) {
    $("lastUpdated").textContent =
      "آخر تحديث: " +
      new Date(data.updated_at).toLocaleTimeString(
        "ar-SA",
        {
          hour: "2-digit",
          minute: "2-digit"
        }
      );
  }

  setSyncState(
    "تم تحميل البيانات — جارٍ تفعيل التحديث المباشر",
    ""
  );

  // الاستماع إلى تحديثات المشاركين الآخرين
  channel = supabaseClient
    .channel("board-" + boardId)

    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "harak_boards",
        filter: "id=eq." + boardId
      },

      payload => {

        if (
          payload.new?.data &&
          Array.isArray(payload.new.data)
        ) {

          remoteUpdate = true;

          roles = payload.new.data.map(normalizeRole);

          render();

          stamp();

          remoteUpdate = false;

          notify("وصل تحديث من مشارك آخر");
        }
      }
    )

    .subscribe(status => {

      if (status === "SUBSCRIBED") {

        setSyncState(
          "متصل — تحديث مباشر",
          "live"
        );

      } else if (
        status === "CHANNEL_ERROR" ||
        status === "TIMED_OUT"
      ) {

        setSyncState(
          "انقطع التحديث المباشر",
          "error"
        );
      }
    });
}

// بدء التطبيق
start();