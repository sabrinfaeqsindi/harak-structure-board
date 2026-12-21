// ضع بيانات مشروع Supabase هنا لتفعيل المشاركة والتحديث المباشر.
const SUPABASE_URL = "https://tbhjnxosplbaidblrwvb.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_sVigtvpxR5w8y93N9Y4j0A_poYGzG13";

const initialRoles = [
  ["القيادة والإشراف العام","admin","الإشراف على سير العمل واعتماد التوجهات والقرارات."],
  ["التخطيط وإدارة المشاريع والجدولة","admin","إعداد الخطط والجداول ومتابعة تنفيذ المشاريع."],
  ["تنسيق الفريق وإسناد المهام ومتابعة الإنجاز","admin","توزيع المسؤوليات ومتابعة التقدم والتنسيق الداخلي."],
  ["العلاقات العامة وإدارة الشراكات","admin","التواصل مع الجهات وبناء العلاقات والشراكات."],
  ["إدارة الإعلام والتواصل الاجتماعي والتسويق","admin","إدارة القنوات والمنصات والخطة الإعلامية والتسويقية، وتشمل التغطية الإعلامية للفعاليات."],
  ["إدارة الشؤون الإدارية والتوثيق","admin","تنظيم المراسلات والملفات ومحاضر الاجتماعات والتوثيق."],
  ["إدارة الميزانية والشؤون المالية","admin","إعداد الميزانية ومتابعة المصروفات والإيرادات."],
  ["إدارة شؤون المتطوعين والساعات","admin","متابعة بيانات المتطوعين والساعات والتكريمات."],
  ["الجودة ومراقبة الأداء وقياس الأثر","admin","متابعة مؤشرات الأداء وتقييم النتائج والتحسين."],
  ["الهوية الإبداعية والتصميم والتطوير الرقمي","specialist","دمج التصميم والهوية الإبداعية مع التطوير الرقمي والبرمجة وإدارة المنصة."],
  ["إدارة المحتوى والتحرير العلمي","specialist","دمج كتابة المحتوى والتحرير مع إعداد ومراجعة المحتوى العلمي."],
  ["الإنتاج المرئي والتصوير والمونتاج","specialist","إنتاج الفيديو والتصوير والتحرير المرئي."],
  ["إدارة البيانات والنماذج الرقمية","specialist","دمج إعداد النماذج والاستبيانات الرقمية مع تحليل البيانات وإعداد التقارير."],
  ["تنسيق البرامج والفعاليات","seasonal","تنسيق تنفيذ البرامج والأنشطة والفعاليات."],
  ["إدارة الخدمات اللوجستية والتجهيزات والحجوزات","seasonal","تجهيز الاحتياجات والمواقع والحجوزات والخدمات."],
  ["الاستقبال والتسجيل وإدارة الحضور","seasonal","استقبال المشاركين وتنظيم التسجيل والحضور."],
  ["النقل والتوصيل","seasonal","تنسيق نقل المستلزمات أو التوصيل عند الحاجة."],
  ["الدعم الإداري والميداني للفعاليات","seasonal","مساندة فريق التنفيذ ميدانيًا وإداريًا أثناء الفعاليات."]
].map((r,i)=>({id:crypto.randomUUID(),title:r[0],category:r[1],notes:r[2],order:i}));

const categories = ["admin","specialist","seasonal","undecided"];
const labels = {admin:"إدارية",specialist:"تخصصية تنفيذية",seasonal:"موسمية / فعاليات",undecided:"غير محسوم"};
const params = new URLSearchParams(location.search);
let boardId = params.get("board");
let roles = [];
let supabaseClient = null, channel = null, saveTimer = null, remoteUpdate = false;

const $ = id => document.getElementById(id);
const configured = SUPABASE_URL.startsWith("https://") && !SUPABASE_ANON_KEY.startsWith("PASTE_");

if (!boardId) {
  boardId = "harak-" + Math.random().toString(36).slice(2,10);
  history.replaceState({}, "", `?board=${boardId}`);
}

$("boardCode").textContent = boardId;
$("personName").value = localStorage.getItem("harak-person-name") || "";
$("personName").addEventListener("input", e => localStorage.setItem("harak-person-name",e.target.value.trim()));

function notify(message){
  $("toast").textContent=message; $("toast").classList.add("show");
  setTimeout(()=>$("toast").classList.remove("show"),2200);
}
function stamp(){ $("lastUpdated").textContent="آخر تعديل: "+new Date().toLocaleTimeString("ar-SA",{hour:"2-digit",minute:"2-digit"}); }
function render(){
  categories.forEach(cat=>{
    const container=$("cards-"+cat); container.innerHTML="";
    const list=roles.filter(r=>r.category===cat).sort((a,b)=>(a.order??0)-(b.order??0));
    $("count-"+cat).textContent=list.length;
    list.forEach(role=>{
      const card=document.createElement("article"); card.className="role-card"; card.draggable=true; card.dataset.id=role.id;
      const title=document.createElement("div"); title.className="role-title"; title.textContent=role.title;
      card.appendChild(title);
      if(role.notes){const notes=document.createElement("div");notes.className="role-notes";notes.textContent=role.notes;card.appendChild(notes);}
      const tools=document.createElement("div");tools.className="card-tools";
      const edit=document.createElement("button");edit.className="icon-btn";edit.title="تعديل";edit.textContent="✎";edit.onclick=()=>openEditor(role);
      tools.appendChild(edit);card.appendChild(tools);
      card.addEventListener("dragstart",e=>{e.dataTransfer.setData("text/plain",role.id);card.classList.add("dragging");});
      card.addEventListener("dragend",()=>card.classList.remove("dragging"));
      container.appendChild(card);
    });
  });
}
function persist(){
  if(remoteUpdate)return;
  stamp();
  if(!supabaseClient){
  localStorage.setItem("harak-roles-"+boardId,JSON.stringify(roles));
  return;
}
clearTimeout(saveTimer);
saveTimer=setTimeout(async()=>{
  const {error}=await supabaseClient.from("harak_boards").upsert({
    id:boardId,
    data:roles,
    updated_at:new Date().toISOString()
  });
  if(error)notify("تعذر حفظ التعديل: "+error.message);
  },250);
}
function changed(){render();persist();}
function openEditor(role=null,category="undecided"){
  $("dialogTitle").textContent=role?"تعديل الدور":"إضافة دور";
  $("roleId").value=role?.id||"";
  $("roleTitle").value=role?.title||"";
  $("roleCategory").value=role?.category||category;
  $("roleNotes").value=role?.notes||"";
  $("deleteBtn").hidden=!role;
  $("roleDialog").showModal();
}
$("roleForm").addEventListener("submit",e=>{
  if(e.submitter?.value!=="save")return;
  e.preventDefault();
  const id=$("roleId").value;
  const payload={id:id||crypto.randomUUID(),title:$("roleTitle").value.trim(),category:$("roleCategory").value,notes:$("roleNotes").value.trim(),order:Date.now()};
  if(!payload.title)return;
  if(id)roles=roles.map(r=>r.id===id?{...r,...payload}:r);else roles.push(payload);
  $("roleDialog").close();changed();notify("تم تحديث اللوحة");
});
$("deleteBtn").onclick=()=>{
  const id=$("roleId").value;
  if(confirm("هل تريد حذف هذا الدور؟")){roles=roles.filter(r=>r.id!==id);$("roleDialog").close();changed();}
};
$("addBtn").onclick=()=>openEditor();
document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>openEditor(null,b.dataset.add));

document.querySelectorAll(".column").forEach(col=>{
  col.addEventListener("dragover",e=>{e.preventDefault();col.classList.add("drag-over");});
  col.addEventListener("dragleave",()=>col.classList.remove("drag-over"));
  col.addEventListener("drop",e=>{
    e.preventDefault();col.classList.remove("drag-over");
    const id=e.dataTransfer.getData("text/plain");
    roles=roles.map(r=>r.id===id?{...r,category:col.dataset.category,order:Date.now()}:r);
    changed();
  });
});
$("shareBtn").onclick=async()=>{
  const url=location.href;
  try{await navigator.clipboard.writeText(url);notify("نُسخ الرابط. أرسله إلى يزن.");}
  catch{prompt("انسخ رابط اللوحة:",url);}
};
$("resetBtn").onclick=()=>{
  if(confirm("سيتم استبدال الأدوار الحالية بالقائمة الأولية. هل تريد المتابعة؟")){
    roles=initialRoles.map(r=>({...r,id:crypto.randomUUID()}));changed();notify("أُعيدت القائمة الأولية");
  }
};
async function start(){
  if(configured){
    supabaseClient=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);

    const {data,error}=await supabaseClient
      .from("harak_boards")
      .select("data")
      .eq("id",boardId)
      .maybeSingle();

    if(error){
      notify("تعذر الاتصال؛ تحقق من إعدادات Supabase.");
      roles=initialRoles.map(r=>({...r,id:crypto.randomUUID()}));
    }else if(data?.data){
      roles=data.data;
    }else{
      roles=initialRoles.map(r=>({...r,id:crypto.randomUUID()}));
      const {error:insertError}=await supabaseClient
        .from("harak_boards")
        .upsert({id:boardId,data:roles});

      if(insertError)notify("تعذر إنشاء اللوحة: "+insertError.message);
    }

    channel=supabaseClient
      .channel("board-"+boardId)
      .on("postgres_changes",{
        event:"UPDATE",
        schema:"public",
        table:"harak_boards",
        filter:"id=eq."+boardId
      },payload=>{
        if(payload.new?.data){
          remoteUpdate=true;
          roles=payload.new.data;
          render();
          stamp();
          remoteUpdate=false;
          notify("وصل تحديث من مشارك آخر");
        }
      })
      .subscribe(status=>{
        if(status==="SUBSCRIBED"){
          $("syncState").classList.add("live");
          $("syncState").innerHTML="<i></i> متصل — تحديث مباشر";
        }
      });

  }else{
    const saved=localStorage.getItem("harak-roles-"+boardId);
    roles=saved?JSON.parse(saved):initialRoles.map(r=>({...r,id:crypto.randomUUID()}));
    localStorage.setItem("harak-roles-"+boardId,JSON.stringify(roles));
    $("syncState").innerHTML="<i></i> وضع محلي — يلزم إعداد المشاركة";
  }

  render();
}

start();
