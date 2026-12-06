const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const STORE = "dabao4u_mvp_v3";
const SESSION_KEY = "dabao4u_session";
const ADMIN_KEY = "dabao4u_admin_session";
const VERIFY_KEY = "dabao4u_verify";
const DEMO_PASSWORD = "demo1234";
const ADMIN_USER = "admin";
const ADMIN_PASS = "admin123";
const RUNNER_DEPOSIT = 20; // RM — demonstration only, no real payment
const initial = {
  users:{}, mode:"buyer", savings:0,
  trips:[
    {id:"T1001",runner:"Aiman",store:"Lotus's Bukit Beruang",area:"Bukit Beruang",when:"Today, 6:30 PM",slots:3,fee:3.00,returnTime:"7:30 PM",note:"Groceries and household items",active:true,runnerEmail:"aiman@student.mmu.edu.my"},
    {id:"T1002",runner:"Mei Ling",store:"99 Speedmart",area:"Taman Bukit Beruang",when:"Today, 7:00 PM",slots:2,fee:2.50,returnTime:"8:00 PM",note:"Can get snacks and drinks",active:true,runnerEmail:"meiling@student.mmu.edu.my"},
    {id:"T1003",runner:"Daniel",store:"Bukit Beruang Food Street",area:"Bukit Beruang",when:"Today, 8:00 PM",slots:4,fee:2.00,returnTime:"8:45 PM",note:"Mamak / dinner pickup",active:true,runnerEmail:"daniel@student.mmu.edu.my"}
  ],
  orders:[
    {id:"D4001",buyer:"Sarah",buyerEmail:"sarah@student.mmu.edu.my",runner:"Aiman",runnerEmail:"aiman@student.mmu.edu.my",store:"Lotus's Bukit Beruang",items:"Milk x1, bread x1",notes:"Any brand is okay",fee:3,method:"DuitNow",status:"Accepted",date:"Today",receipt:null,allowSubs:true},
    {id:"D4002",buyer:"Sarah",buyerEmail:"sarah@student.mmu.edu.my",runner:"Mei Ling",runnerEmail:"meiling@student.mmu.edu.my",store:"99 Speedmart",items:"Mineral water x2",notes:"Cold if available",fee:2.5,method:"Cash",status:"Requested",date:"Today",receipt:null,allowSubs:true}
  ],
  notifications:[]
};
let db = load();
let activePage = "home";
let orderFilter = "all";
let adminTab = "overview";
let signupRole = "buyer"; // which sign-up form is shown

/* ================= Storage ================= */
function load(){
  try{
    const raw=JSON.parse(localStorage.getItem(STORE))||structuredClone(initial);
    raw.users=raw.users||{};
    db_initialSeed(raw);
    db_migrate(raw);
    return raw;
  }catch{
    const raw=structuredClone(initial);
    db_initialSeed(raw);
    db_migrate(raw);
    return raw;
  }
}
function db_initialSeed(raw){
  // Seed lecturer demo accounts once (shared demo password, like the lecturer's version)
  if(!raw.users["junhao@student.mmu.edu.my"]){
    raw.users["junhao@student.mmu.edu.my"]={name:"Jun Hao",email:"junhao@student.mmu.edu.my",studentId:"STU2026001",uni:"Multimedia University",salt:null,pwHash:null,demo:true,deactivated:false,joined:"Today",capabilities:["buyer","runner"],mode:"buyer",depositStatus:"not-required",verified:true};
    raw.users["aisyah@student.mmu.edu.my"]={name:"Aisyah",email:"aisyah@student.mmu.edu.my",studentId:"STU2026002",uni:"Multimedia University",salt:null,pwHash:null,demo:true,deactivated:false,joined:"Today",capabilities:["buyer","runner"],mode:"runner",depositStatus:"demo-acknowledged",verified:true};
    raw.users["sarah@student.mmu.edu.my"]={name:"Sarah",email:"sarah@student.mmu.edu.my",studentId:"STU2026003",uni:"Multimedia University",salt:null,pwHash:null,demo:true,deactivated:false,joined:"Today",capabilities:["buyer"],mode:"buyer",depositStatus:"not-required",verified:true};
    raw.users["aiman@student.mmu.edu.my"]={name:"Aiman",email:"aiman@student.mmu.edu.my",studentId:"STU2026004",uni:"Multimedia University",salt:null,pwHash:null,demo:true,deactivated:false,joined:"Today",capabilities:["buyer","runner"],mode:"runner",depositStatus:"demo-acknowledged",verified:true};
  }
}
// Bring older stored data up to the new account shape without losing anything.
function db_migrate(raw){
  for(const u of Object.values(raw.users)){
    if(!u.capabilities)u.capabilities=u.mode==="runner"?["buyer","runner"]:["buyer"];
    if(!u.mode)u.mode=u.capabilities.includes("runner")?"runner":"buyer";
    if(!u.depositStatus)u.depositStatus=u.capabilities.includes("runner")?"demo-acknowledged":"not-required";
    if(u.verified===undefined)u.verified=!!u.demo;
  }
  // Tag seed orders/trips with emails so ownership checks work on old data.
  for(const o of raw.orders||[]){
  if(o.buyerEmail===undefined){
    const b=Object.values(raw.users).find(u=>u.name===o.buyer);
    o.buyerEmail=b?b.email:"";
  }

  if(o.runnerEmail===undefined){
    const r=Object.values(raw.users).find(u=>u.name===o.runner);
    o.runnerEmail=r?r.email:"";
  }

  // Preserve existing accepted orders during migration.
  if(o.runnerAccepted===undefined){
    o.runnerAccepted=!!(o.runnerEmail && o.status!=="Requested");
  }

  // Older orders remain valid, but have no address until updated.
  if(o.deliveryAddress===undefined)o.deliveryAddress="";
  if(o.deliveryInstructions===undefined)o.deliveryInstructions="";
}
  for(const t of raw.trips||[]){
    if(t.runnerEmail===undefined){const r=Object.values(raw.users).find(u=>u.name===t.runner);t.runnerEmail=r?r.email:""}
  }
}
function save(){localStorage.setItem(STORE,JSON.stringify(db));render()}
function money(n){return "RM "+Number(n||0).toFixed(2)}
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(msg){const el=$("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400)}
function empty(msg,icon="📭"){return `<div class="empty-state"><span>${icon}</span>${msg}</div>`}
function statusClass(s){return s.replaceAll(" ","-")}

/* ================= Auth (ported from lecturer's version) ================= */
async function hashPw(pw,salt){
  const data=new TextEncoder().encode(`${salt}:${pw}`);
  try{
    const buf=await crypto.subtle.digest("SHA-256",data);
    return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
  }catch{ // insecure origin / file:// fallback for demo
    let h=2166136261;for(const b of data)h=Math.imul(h^b,16777619);return "fnv"+(h>>>0).toString(16);
  }
}
function uniName(email){
  const d=(email.split("@")[1]||"").toLowerCase();
  if(d.endsWith("mmu.edu.my"))return "Multimedia University";
  if(d.endsWith("utar.my"))return "UTAR";
  if(d.endsWith(".edu.my"))return "Malaysian university";
  if(d.endsWith(".edu"))return "University";
  return d;
}
function validStudentEmail(email){
  const d=(email.split("@")[1]||"").toLowerCase();
  if(!d.includes("."))return false;
  return d.endsWith(".edu.my")||d.endsWith(".edu")||d.endsWith("1utar.my");
}
function issueCode(email){
  const code=String(Math.floor(100000+Math.random()*900000));
  db.verifications=db.verifications||{};
  db.verifications[email]={code,exp:Date.now()+10*60e3,tries:0};
  return code;
}

/* -------- Registration: separate Buyer / Runner paths -------- */
async function register(f){
  const name=String(f.get("name")||"").trim();
  const email=String(f.get("email")||"").trim().toLowerCase();
  const studentId=String(f.get("studentId")||"").trim();
  const password=String(f.get("password")||"");
  const role=f.get("role")==="runner"?"runner":"buyer";
  const agree=f.get("agree")==="on";
  const depositAck=role==="runner"&&f.get("depositAck")==="on";
  if(name.length<2)throw new Error("Please enter your name.");
  if(!validStudentEmail(email))throw new Error("Use your university student email, e.g. you@student.mmu.edu.my.");
  if(String(password||"").length<8)throw new Error("Password needs at least 8 characters.");
  if(!studentId)throw new Error("Please enter your student ID.");
  if(!agree)throw new Error("Please agree to the Terms & Conditions and Privacy Policy.");
  if(db.users[email])throw new Error("That email already has an account. Log in instead.");
  if(role==="runner"&&!depositAck)throw new Error("Please tick the RM20 deposit acknowledgement to continue.");
  const salt=Math.random().toString(36).slice(2,10);
  db.users[email]={
    name:name.slice(0,60),email,studentId:studentId.slice(0,20),uni:uniName(email),
    salt,pwHash:await hashPw(password,salt),demo:false,deactivated:false,
    joined:new Date().toISOString().slice(0,10),
    capabilities:role==="runner"?["buyer","runner"]:["buyer"],
    mode:"buyer",
    depositStatus:role==="runner"?"demo-acknowledged":"not-required", // demo only — no real payment
    verified:false,
    legalAccepted:new Date().toISOString()
  };
  const code=issueCode(email);
  save();
  return {email,code};
}
function resendCode(email){
  if(!db.users[email])throw new Error("Sign up first.");
  const code=issueCode(email);save();return code;
}
function verifyEmail(email,code){
  const v=(db.verifications||{})[email],u=db.users[email];
  if(!v||!u)throw new Error("No pending verification. Please sign up again.");
  if(Date.now()>v.exp)throw new Error("That code expired. Tap \"Resend code\".");
  if(v.tries>=5)throw new Error("Too many wrong tries. Tap \"Resend code\" for a new one.");
  if(String(code).trim()!==v.code){v.tries++;save();throw new Error(`Wrong code. ${5-v.tries} tries left.`)}
  delete db.verifications[email];
  u.verified=true;
  save();
}
async function login(f){
  const email=String(f.get("email")||"").trim().toLowerCase();
  const password=String(f.get("password")||"");
  const u=db.users[email];
  if(!u)throw new Error("Email or password is wrong.");
  if(u.deactivated)throw new Error("This account has been deactivated by an admin.");
  // Demo students share the demo password; real sign-ups use their salted hash (lecturer logic)
  const ok=u.demo?password===DEMO_PASSWORD:(u.pwHash&&await hashPw(password,u.salt)===u.pwHash);
  if(!ok)throw new Error("Email or password is wrong.");
  if(!u.verified){
    const code=issueCode(email);save();
    showVerify(email,code);
    throw new Error("Please verify your email first — we've shown a fresh code.");
  }
  sessionStorage.setItem(SESSION_KEY,email);
  db.mode=u.capabilities.includes("runner")?u.mode:"buyer";
  return u;
}
function currentUser(){
  try{const email=sessionStorage.getItem(SESSION_KEY);const u=email?db.users[email]:null;return u&&!u.deactivated?u:null}catch{return null}
}
function logout(){
  sessionStorage.removeItem(SESSION_KEY);
  showAuth();
  toast("Signed out. See you soon!");
}
function showAuth(){
  $("#appView").classList.add("hidden");
  $("#adminView").classList.add("hidden");
  $("#authView").classList.remove("hidden");
  window.scrollTo(0,0);
}
function showApp(){
  $("#authView").classList.add("hidden");
  $("#adminView").classList.add("hidden");
  $("#appView").classList.remove("hidden");
}
function requireUser(){
  const u=currentUser();
  if(!u){showAuth();return null}
  return u;
}

/* ================= Permission layer (single source of truth) ================= */
// Every order/trip action goes through these guards, and the UI renders
// buttons from the same checks, so nothing is shown that the guard would reject.
function isRunnerMode(){const u=currentUser();return !!u&&db.mode==="runner"&&u.capabilities.includes("runner")}
function isBuyerMode(){const u=currentUser();return !!u&&db.mode==="buyer"&&u.capabilities.includes("buyer")}
function orderBuyerEmail(o){return o.buyerEmail||(o.owner===true&&currentUser()?.email)||""}
function canCreateOrder(){return isBuyerMode()}
function canAcceptOrder(o){
  const u=currentUser();if(!u)return false;
  if(db.mode!=="runner")return false;                    // Buyer mode can never accept
  if(!u.capabilities.includes("runner"))return false;    // account must have runner capability
  if(o.status!=="Requested")return false;                // only open orders
  if(orderBuyerEmail(o)===u.email)return false;          // never accept your own order
  if(o.runnerEmail&&o.runnerEmail!==u.email)return false;// already assigned to another runner
  return true;
}
function canUploadReceipt(o){
  const u=currentUser();if(!u)return false;
  return db.mode==="runner"&&o.runnerEmail===u.email&&o.status==="Accepted";
}
function canProgressOrder(o){
  const u=currentUser();if(!u)return false;
  return db.mode==="runner"&&o.runnerEmail===u.email&&["Accepted","Purchased","On the Way"].includes(o.status);
}
function canConfirmOrder(o){
  const u=currentUser();if(!u)return false;
  return orderBuyerEmail(o)===u.email&&o.status==="On the Way";
}
function canViewOrderDetails(o){
  const u=currentUser();
  if(!u)return false;

  const isBuyer=orderBuyerEmail(o)===u.email;
  const isAssignedRunner=
    db.mode==="runner" &&
    u.capabilities.includes("runner") &&
    o.runnerEmail===u.email &&
    o.runnerAccepted===true;

  return isBuyer||isAssignedRunner;
}
function canViewBasicOrderDetails(o){
  const u=currentUser();
  if(!u)return false;

  const isBuyer=orderBuyerEmail(o)===u.email;
  const isAcceptedRunner=canViewOrderDetails(o);
  const isAvailableRunner=canAcceptOrder(o);

  return isBuyer||isAcceptedRunner||isAvailableRunner;
}
function canCancelOrder(o){
  const u=currentUser();
  return !!u &&
    isBuyerMode() &&
    orderBuyerEmail(o)===u.email &&
    o.status==="Requested";
}
function canDeclineOrder(o){
  const u=currentUser();
  return !!u &&
    isRunnerMode() &&
    o.runnerEmail===u.email &&
    ["Requested","Accepted"].includes(o.status);
}
function visibleOrders(){
  const u=currentUser();if(!u)return [];
  if(db.mode==="runner"){
    // Runner mode: open requests I could accept + orders assigned to me only.
    return db.orders.filter(o=>canAcceptOrder(o)||o.runnerEmail===u.email);
  }
  // Buyer mode: only my own orders.
  return db.orders.filter(o=>orderBuyerEmail(o)===u.email);
}
function visibleTrips(){
  const u=currentUser();if(!u)return [];
  return db.trips.filter(t=>t.active&&t.runnerEmail!==u.email);
}

/* ================= Auth UI ================= */
function switchAuthTab(which){
  const isLogin=which==="login";
  $("#tabLogin").classList.toggle("active",isLogin);
  $("#tabRegister").classList.toggle("active",!isLogin);
  $("#loginForm").classList.toggle("hidden",!isLogin);
  $("#registerWrap").classList.toggle("hidden",isLogin);
  $("#authHeading").textContent=isLogin?"Welcome back 👋":"Join Dabao4U 🎉";
  $("#authSub").textContent=isLogin?"Log in to dabao with fellow students on campus.":"Create your student account in seconds.";
}
function switchSignupRole(role){
  signupRole=role==="runner"?"runner":"buyer";
  $("#signupBuyerBtn").classList.toggle("active",signupRole==="buyer");
  $("#signupRunnerBtn").classList.toggle("active",signupRole==="runner");
  $("#runnerSignupFields").classList.toggle("hidden",signupRole!=="runner");
  $("#roleInput").value=signupRole;
  $("#registerForm .auth-submit").textContent=signupRole==="runner"?"Agree & create runner account":"Create buyer account";
}

/* -------- Legal modals: exact lecturer content -------- */
function openLegal(which){
  const isTerms=which==="terms";
  openModal(isTerms?"Terms & Conditions":"Privacy Policy",isTerms?TERMS_HTML_LECTURER:PRIVACY_HTML_LECTURER,isTerms?"LEGAL — TERMS":"LEGAL — PRIVACY");
}
function bindLegalLinks(){
  $$("[data-legal]").forEach(a=>a.onclick=e=>{e.preventDefault();openLegal(a.dataset.legal)});
}

function showVerify(email,code){
  sessionStorage.setItem(VERIFY_KEY,JSON.stringify({email,code}));
  openModal("Verify your email",`
    <p class="muted" style="margin-bottom:12px">We sent a 6-digit code to <b>${escapeHTML(email)}</b>. It expires in 10 minutes.</p>
    <div class="info-strip verify-strip"><span>📧</span><div><b>Demo build — no email server yet.</b><p>Your verification code: <b class="code-big">${code}</b></p></div></div>
    <p class="verify-error hidden" id="verifyError"></p>
    <form id="verifyForm"><div class="field"><label>Verification code</label><input name="code" inputmode="numeric" maxlength="6" placeholder="6-digit code" required></div>
    <div class="form-actions"><button type="button" class="secondary-btn" id="resendCodeBtn">Resend code</button><button class="primary-btn">Verify & continue</button></div></form>`,"ACCOUNT VERIFICATION");
  $("#resendCodeBtn").onclick=()=>{
    const newCode=resendCode(email);
    sessionStorage.setItem(VERIFY_KEY,JSON.stringify({email,code:newCode}));
    document.querySelector(".code-big").textContent=newCode;
    $("#verifyError").classList.add("hidden");
    toast("New code sent.");
  };
  $("#verifyForm").onsubmit=e=>{
    e.preventDefault();
    const errEl=$("#verifyError");
    try{
      verifyEmail(email,new FormData(e.target).get("code"));
      // Success: close the verification tab/modal and continue into the app.
      sessionStorage.removeItem(VERIFY_KEY);
      if($("#modal").open)closeModal();
      sessionStorage.setItem(SESSION_KEY,email);
      activePage="home";
      showApp();render();window.scrollTo(0,0);
      toast(`Welcome, ${db.users[email].name.split(" ")[0]}! Account verified.`);
    }catch(err){
      // Failure: keep the tab open, show the error inline, allow retry.
      errEl.textContent=err.message||"Verification failed.";
      errEl.classList.remove("hidden");
    }
  };
}
$("#tabLogin").onclick=()=>switchAuthTab("login");
$("#tabRegister").onclick=()=>switchAuthTab("register");
$("#gotoRegister").onclick=e=>{e.preventDefault();switchAuthTab("register")};
$("#gotoLogin").onclick=e=>{e.preventDefault();switchAuthTab("login")};
$("#signupBuyerBtn").onclick=()=>switchSignupRole("buyer");
$("#signupRunnerBtn").onclick=()=>switchSignupRole("runner");
$("#registerForm").onsubmit=async e=>{
  e.preventDefault();
  try{
    const {email,code}=await register(new FormData(e.target));
    e.target.reset();switchSignupRole("buyer");showVerify(email,code);
    toast("Account created! Verify your email.");
  }catch(err){toast(err.message||"Registration failed.")}
};
$("#loginForm").onsubmit=async e=>{
  e.preventDefault();
  try{
    const u=await login(new FormData(e.target));
    activePage="home";
    showApp();render();window.scrollTo(0,0);
    toast(`Welcome back, ${u.name.split(" ")[0]}!`);
  }catch(err){toast(err.message||"Login failed.")}
};
$("#registerForm").addEventListener("input",e=>{
  if(e.target.name!=="email")return;
  const hint=$("#emailHint");const v=e.target.value.trim();
  const ok=validStudentEmail(v);
  hint.textContent=ok?`✓ ${uniName(v)}`:v.includes("@")&&v.split("@")[1]?.includes(".")?"This is not a recognised university email.":"Must be a university address, e.g. ending in .edu.my";
  hint.classList.toggle("ok",ok);
  hint.classList.toggle("bad",!ok&&v.includes("@")&&v.split("@")[1]?.includes("."));
});

/* Demo accounts (lecturer style: one-tap demo login chips) */
function renderDemoChips(){
  const box=$("#demoChips");
  if(!box)return;
  const demos=Object.values(db.users).filter(u=>u.demo);
  box.innerHTML=`
    <p class="eyebrow">HACKATHON DEMO</p>
    <p class="muted">Jump in as a seeded student. Password for all demo accounts: <b>demo1234</b></p>
    <div class="chips-row">
      ${demos.map(u=>`<button class="chip-btn" data-demo="${escapeHTML(u.email)}">${u.mode==="runner"?"🏃":"🙋"} ${escapeHTML(u.name)} · ${u.mode}</button>`).join("")}
    </div>
    <button class="text-btn admin-link" id="adminLinkBtn">🔐 Admin login → (user: admin · pass: admin123)</button>`;
  $$("[data-demo]").forEach(b=>b.onclick=()=>{
    const u=db.users[b.dataset.demo];
    if(u.deactivated){toast("This account has been deactivated by an admin.");return}
    sessionStorage.setItem(SESSION_KEY,u.email);
    db.mode=u.mode==="runner"&&u.capabilities.includes("runner")?"runner":"buyer";
    activePage="home";
    showApp();render();window.scrollTo(0,0);
    toast(`Signed in as ${u.name.split(" ")[0]} (demo)`);
  });
  $("#adminLinkBtn").onclick=()=>showAdminLogin();
}

/* ================= Admin ================= */
function showAdminLogin(){
  openModal("Admin login",`
    <p class="muted" style="margin-bottom:12px">Restricted area — Dabao4U platform administration.</p>
    <form id="adminLoginForm">
      <div class="field"><label>Admin username</label><input name="username" placeholder="admin" required></div>
      <div class="field"><label>Password</label><input name="password" type="password" placeholder="Admin password" required></div>
      <div class="form-actions"><button type="button" class="secondary-btn" id="cancelForm">Cancel</button><button class="primary-btn">Log in as admin</button></div>
    </form>`,"ADMIN ACCESS");
  $("#cancelForm").onclick=closeModal;
  $("#adminLoginForm").onsubmit=e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    if(String(f.get("username")).trim()!==ADMIN_USER||String(f.get("password"))!==ADMIN_PASS){toast("Wrong admin credentials.");return}
    sessionStorage.setItem(ADMIN_KEY,"1");
    closeModal();
    showAdmin();
    toast("Welcome, Admin.");
  };
}
function adminAuthed(){try{return sessionStorage.getItem(ADMIN_KEY)==="1"}catch{return false}}
function showAdmin(){
  $("#authView").classList.add("hidden");
  $("#appView").classList.add("hidden");
  $("#adminView").classList.remove("hidden");
  renderAdmin();
  window.scrollTo(0,0);
}
function adminLogout(){
  sessionStorage.removeItem(ADMIN_KEY);
  showAuth();
  toast("Admin signed out.");
}
function renderAdmin(){
  const users=Object.values(db.users);
  const orders=db.orders;
  const trips=db.trips.filter(t=>t.active);
  const stats={
    users:users.filter(u=>!u.deactivated).length,
    sessions:(sessionStorage.getItem(SESSION_KEY)?1:0), // session tracking is per-tab in this demo
    orders:orders.length,
    completed:orders.filter(o=>o.status==="Delivered").length,
    pending:orders.filter(o=>["Requested","Accepted","Purchased","On the Way"].includes(o.status)).length,
    trips:trips.length
  };
  $("#adminStats").innerHTML=`
    <article class="stat-card blue"><span class="stat-icon">👥</span><div><strong>${stats.users}</strong><small>Active users</small></div></article>
    <article class="stat-card green"><span class="stat-icon">🧾</span><div><strong>${stats.orders}</strong><small>Total orders</small></div></article>
    <article class="stat-card lilac"><span class="stat-icon">🛵</span><div><strong>${stats.trips}</strong><small>Live trips</small></div></article>`;
  $("#adminOverview").innerHTML=`
    <div class="admin-grid">
      <div class="detail-list"><b>Orders breakdown</b><br>Pending (Requested → On the Way): <b>${stats.pending}</b><br>Completed (Delivered): <b>${stats.completed}</b><br>Cancelled: <b>${orders.filter(o=>o.status==="Cancelled").length}</b></div>
      <div class="detail-list"><b>Sessions</b><br>Active user sessions on this device: <b>${stats.sessions}</b><br><span class="muted">Session tracking is per-tab in this demo build — real analytics need a backend.</span></div>
      <div class="detail-list"><b>TXT data files</b><br><span class="muted">Open the "Data files" tab to view and download users.txt and buyer_earnings.txt.</span></div>
    </div>`;
  const q=($("#adminUserSearch").value||"").toLowerCase();
  const filtered=users.filter(u=>!q||u.name.toLowerCase().includes(q)||u.email.toLowerCase().includes(q));
  $("#adminUsers").innerHTML=filtered.length?filtered.map(u=>`
    <article class="order-card"><div class="order-main"><div class="store-icon">${u.deactivated?"🚫":"👤"}</div><div><b>${escapeHTML(u.name)}${u.demo?' <span class="pill blue-pill">demo</span>':""}</b><p>${escapeHTML(u.email)}<br>${escapeHTML(u.studentId||"—")} · ${escapeHTML(u.uni||"")} · joined ${escapeHTML(u.joined||"—")} · ${(u.capabilities||["buyer"]).join("+")} · deposit: ${escapeHTML(u.depositStatus||"—")}${u.verified?"":" · unverified"}</p></div></div><div class="trip-meta"><span class="status ${u.deactivated?"Delivered":"Accepted"}">${u.deactivated?"Deactivated":"Active"}</span><button class="small-btn ${u.deactivated?"green":""}" data-toggle-user="${escapeHTML(u.email)}">${u.deactivated?"Activate":"Deactivate"}</button></div></article>`).join(""):empty("No users match your search.");
  $("#adminOrders").innerHTML=orders.length?orders.slice().reverse().map(o=>`
    <article class="order-card"><div class="order-main"><div class="store-icon">🧾</div><div><b>${escapeHTML(o.id)} · ${escapeHTML(o.store)}</b><p>${escapeHTML(o.items)}<br>Buyer: ${escapeHTML(o.buyer)} · Runner: ${escapeHTML(o.runner||"Unassigned")}</p></div></div><div class="trip-meta"><span class="status ${statusClass(o.status)}">${escapeHTML(o.status)}</span><strong>${money(o.fee)}</strong>${["Requested","Accepted","Purchased","On the Way"].includes(o.status)?`<button class="small-btn" data-cancel-order="${escapeHTML(o.id)}">Cancel</button>`:""}</div></article>`).join(""):empty("No orders placed yet.");
  $("#adminTrips").innerHTML=trips.length?trips.map(t=>`
    <article class="trip-card"><div class="trip-main"><div class="store-icon">🛒</div><div><b>${escapeHTML(t.store)}</b><p>📍 ${escapeHTML(t.area)} · ${escapeHTML(t.when)}<br>👤 ${escapeHTML(t.runner)} · ${t.slots} slots left</p></div></div><div class="trip-meta"><strong>${money(t.fee)} tip</strong><small>Back by ${escapeHTML(t.returnTime)}</small><button class="small-btn" data-end-trip="${escapeHTML(t.id)}">End trip</button></div></article>`).join(""):empty("No active trips right now.","🛵");
  $("#adminFiles").textContent=buildUsersTxt();
  $("#adminEarningsFile").textContent=buildBuyerEarningsTxt();
  $$("[data-toggle-user]").forEach(b=>b.onclick=()=>{
    const u=db.users[b.dataset.toggleUser];
    u.deactivated=!u.deactivated;
    if(u.deactivated&&sessionStorage.getItem(SESSION_KEY)===u.email)sessionStorage.removeItem(SESSION_KEY);
    db.notifications.unshift(`Admin ${u.deactivated?"deactivated":"reactivated"} account ${u.email}.`);
    renderAdmin();toast(`User ${u.deactivated?"deactivated":"activated"}.`);
  });
  $$("[data-cancel-order]").forEach(b=>b.onclick=()=>{
    const o=db.orders.find(x=>x.id===b.dataset.cancelOrder);
    if(o){o.status="Cancelled";renderAdmin();toast(`Order ${o.id} cancelled.`)}
  });
  $$("[data-end-trip]").forEach(b=>b.onclick=()=>{
    const t=db.trips.find(x=>x.id===b.dataset.endTrip);
    if(t){t.active=false;renderAdmin();toast("Trip ended.")}
  });
  $("#downloadUsersTxt").onclick=()=>downloadTxt("users.txt",buildUsersTxt());
  $("#downloadEarningsTxt").onclick=()=>downloadTxt("buyer_earnings.txt",buildBuyerEarningsTxt());
}
function downloadTxt(name,content){
  const blob=new Blob([content],{type:"text/plain"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=name;a.click();
  URL.revokeObjectURL(a.href);
}

/* ================= TXT data files (users.txt / buyer_earnings.txt) ================= */
// This is a browser-only demo with no server filesystem, so the records a
// server would write to users.txt / buyer_earnings.txt are generated here and
// downloadable from the Admin console. No passwords, hashes, codes or payment
// data are ever included, and the files are never served from a public URL.
function buildUsersTxt(){
  const lines=["# Dabao4U users.txt — generated "+new Date().toISOString(),
    "# Fields: userId|fullName|studentId|email|contactNumber|capabilities|currentMode|verified|depositStatus|registeredDate",
    "# Passwords and verification codes are never stored in this file."];
  for(const u of Object.values(db.users)){
    lines.push([u.email,u.name,u.studentId||"-","-",(u.capabilities||[]).join("/"),u.mode||"buyer",u.verified?"yes":"no",u.depositStatus||"-",u.joined||"-"].join("|"));
  }
  return lines.join("\n");
}
function buyerEarningsRecords(){
  // One record per delivered order, derived from actual completed orders —
  // never random and never incremented on refresh; keyed by orderId so
  // duplicates are impossible.
  const seen=new Set();
  const recs=[];
  for(const o of db.orders){
    if(o.status!=="Delivered")continue;
    const email=orderBuyerEmail(o);
    if(!email||seen.has(o.id))continue;
    seen.add(o.id);
    const buyer=db.users[email];
    const savings=Math.max(0,Math.round((o.fee+2)*100)/100); // existing formula from Angel's confirm flow
    recs.push({orderId:o.id,userEmail:email,userName:buyer?buyer.name:o.buyer,amount:savings,date:o.date||"-"});
  }
  return recs;
}
function buildBuyerEarningsTxt(){
  const lines=["# Dabao4U buyer_earnings.txt — generated "+new Date().toISOString(),
    "# Fields: recordId|userEmail|orderId|savingsAmountRM|date",
    "# One record per delivered order; duplicates are impossible because each order appears once."];
  buyerEarningsRecords().forEach((r,i)=>lines.push([`E${String(i+1).padStart(4,"0")}`,r.userEmail,r.orderId,r.amount.toFixed(2),r.date].join("|")));
  return lines.join("\n");
}

/* ================= Merchant promotions (display only — no direct ordering) ================= */
const MERCHANTS=[
  {name:"Makan Corner Café",category:"Café · Western & local",desc:"Student-friendly café with rice bowls, toast and kopi.",area:"Bukit Beruang",distance:"~0.8 km",hours:"8:00 AM – 9:00 PM",promo:"10% off before 11 AM",emoji:"☕"},
  {name:"Dapur Kampus",category:"Malay kitchen",desc:"Home-style nasi campur and sup, popular lunch spot.",area:"Jalan Ayer Keroh Lama",distance:"~1.2 km",hours:"10:30 AM – 6:00 PM",promo:"Lunch set RM6.90",emoji:"🍛"},
  {name:"Crispy Bites Express",category:"Fried chicken · Fast food",desc:"Crispy chicken, fries and combo meals for late-night study.",area:"Bukit Beruang",distance:"~0.9 km",hours:"11:00 AM – 11:00 PM",promo:"2pc combo RM9.90",emoji:"🍗"},
  {name:"Nasi Aroma Kitchen",category:"Nasi lemak · Mamak",desc:"Aromatic nasi lemak and mamak favourites near campus.",area:"Taman Bukit Beruang",distance:"~1.5 km",hours:"7:00 AM – 12:00 AM",promo:"Free teh tarik with RM10 order",emoji:"🍚"},
  {name:"FreshMart Mini",category:"Supermarket",desc:"Groceries, fresh produce and household essentials.",area:"Bukit Beruang",distance:"~1.0 km",hours:"9:00 AM – 10:00 PM",promo:"Weekly student deals",emoji:"🛒"},
  {name:"Daily Needs Express",category:"Convenience store",desc:"Snacks, drinks and everyday essentials, late hours.",area:"Jalan Bukit Beruang",distance:"~0.6 km",hours:"8:00 AM – 12:00 AM",promo:"Open till midnight",emoji:"🏪"},
  {name:"Campus Grocery Hub",category:"Grocery · Bulk buy",desc:"Bulk staples and shared-house groceries at student prices.",area:"Bukit Beruang",distance:"~1.8 km",hours:"9:00 AM – 9:00 PM",promo:"Bulk rice & eggs deals",emoji:"🧺"},
  {name:"SmartSave Mini Market",category:"Mini market",desc:"Budget-friendly mini market for quick top-up trips.",area:"Taman Bukit Beruang",distance:"~1.3 km",hours:"8:30 AM – 10:30 PM",promo:"Save more, spend less",emoji:"🛍"}
];
function merchantHTML(){
  return `<p class="merchant-note">Sample promotional listings for the hackathon demo — these businesses are illustrative, not confirmed partners. Browse the options, then place your order through Dabao4U runners as usual.</p>
  <div class="merchant-grid">
  ${MERCHANTS.map(m=>`
    <article class="merchant-card">
      <div class="merchant-banner">${m.emoji}</div>
      <div class="merchant-body">
        <b>${escapeHTML(m.name)}</b>
        <p class="merchant-cat">${escapeHTML(m.category)}</p>
        <p class="merchant-desc">${escapeHTML(m.desc)}</p>
        <p class="merchant-meta">📍 ${escapeHTML(m.area)} · ${escapeHTML(m.distance)}<br>🕘 ${escapeHTML(m.hours)}</p>
        <span class="pill blue-pill">${escapeHTML(m.promo)}</span>
      </div>
    </article>`).join("")}
  </div>`;
}

/* ================= Render ================= */
function render(){
  const user=requireUser();
  if(!user)return;
  const runnerMode=db.mode==="runner"&&user.capabilities.includes("runner");
  $("#userName").textContent=user.name.split(" ")[0];
  $("#profileAvatar").textContent=user.name[0].toUpperCase();
  $("#profileBtn").textContent=user.name[0].toUpperCase();
  $("#profileName").textContent=user.name;
  $("#profileEmail").textContent=user.email+(user.uni?` · ${user.uni}`:"");
  $("#profileStudentId").textContent=user.studentId||"Student ID";
  $("#activeCount").textContent=visibleOrders().filter(o=>!["Delivered","Cancelled"].includes(o.status)).length;
  $("#runnerCount").textContent=db.trips.filter(t=>t.active).length;
  $("#profileOrderCount").textContent=db.orders.filter(o=>orderBuyerEmail(o)===user.email).length;
  $("#profileTripCount").textContent=db.trips.filter(t=>t.active&&t.runnerEmail===user.email).length;
  // Mode switch highlight + panel visibility
  $$(".mode-btn[data-mode]").forEach(b=>b.classList.toggle("active",b.dataset.mode===db.mode));
  $("#buyerPanel").classList.toggle("hidden",runnerMode);
  $("#runnerPanel").classList.toggle("hidden",!runnerMode);
  // Estimated savings is not a Buyer Mode feature — shown only in Runner mode context.
  $("#savedCountCard").classList.toggle("hidden",!runnerMode);
  $("#profileSavingsCard").classList.toggle("hidden",!runnerMode);
  $("#merchantsSection").innerHTML=merchantHTML();
  $("#buyerTrips").innerHTML=tripHTML(visibleTrips().slice(0,3),true);
  $("#myTrips").innerHTML=tripHTML(db.trips.filter(t=>t.active&&t.runnerEmail===user.email),false);
  const incoming=db.orders.filter(o=>canAcceptOrder(o));
  $("#runnerRequests").innerHTML=incoming.length?incoming.map(orderHTML).join(""):empty("No new requests right now.","✨");
  const orders=visibleOrders().slice().reverse();
  $("#ordersList").innerHTML=renderFiltered(orders);
  $("#allTrips").innerHTML=tripHTML(visibleTrips(),true);
  $("#pageMyTrips").innerHTML=tripHTML(db.trips.filter(t=>t.active&&t.runnerEmail===user.email),false);
  const liveCount=visibleTrips().length;
  $("#tripCount").textContent=`${liveCount} live`;
  $("#notificationDot").style.display=db.notifications.length?"block":"none";
  $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===activePage));
  $$(".page").forEach(p=>p.classList.toggle("hidden",p.id!=="page-"+activePage));
  bindDynamic();
}
function renderFiltered(orders){
  let list=orders;
  if(orderFilter==="active")list=orders.filter(o=>!["Delivered","Cancelled"].includes(o.status));
  if(orderFilter==="Delivered")list=orders.filter(o=>o.status==="Delivered");
  return list.length?list.map(orderHTML).join(""):empty("No orders here yet.","🧾");
}
function tripHTML(trips,showJoin){
 if(!trips.length)return empty("No trips available yet. Try broadcasting one!","🛵");
 return trips.map(t=>`<article class="trip-card"><div class="trip-main"><div class="store-icon">🛒</div><div><b>${escapeHTML(t.store)}</b><p>📍 ${escapeHTML(t.area)} · ${escapeHTML(t.when)}<br>👤 ${escapeHTML(t.runner)} · ${t.slots} slots available</p></div></div><div class="trip-meta"><strong>${money(t.fee)} tip</strong><small>Back by ${escapeHTML(t.returnTime)}</small>${showJoin?`<button class="small-btn" data-join="${t.id}">Request</button>`:`<button class="small-btn green" data-endtrip="${t.id}">End trip</button>`}</div></article>`).join("");
}
function orderHTML(o){
  let actions="";

  if(canAcceptOrder(o)){
    actions+=`<button class="small-btn" data-accept="${escapeHTML(o.id)}">Accept</button>`;
  }

  if(canUploadReceipt(o)){
    actions+=`<button class="small-btn" data-progress="${escapeHTML(o.id)}">Mark purchased</button>`;
  }else if(canProgressOrder(o)){
    actions+=`<button class="small-btn" data-progress="${escapeHTML(o.id)}">${o.status==="Purchased"?"On the way":"Delivered"}</button>`;
  }

  if(canConfirmOrder(o)){
    actions+=`<button class="small-btn green" data-confirm="${escapeHTML(o.id)}">Order Received</button>`;
  }

  if(canCancelOrder(o)){
    actions+=`<button class="small-btn" data-cancel="${escapeHTML(o.id)}">Cancel order</button>`;
  }

  if(canDeclineOrder(o)){
    actions+=`<button class="small-btn" data-decline="${escapeHTML(o.id)}">Decline</button>`;
  }

  const detailsButton=canViewBasicOrderDetails(o)
    ? `<button class="small-btn" data-detail="${escapeHTML(o.id)}">Details</button>`
    : "";

  return `
    <article class="order-card">
      <div class="order-main">
        <div class="store-icon">🧾</div>
        <div>
          <b>${escapeHTML(o.store)}</b>
          <p>
            ${escapeHTML(o.items)}<br>
            ${escapeHTML(o.id)}
          </p>
        </div>
      </div>
      <div class="trip-meta">
        <span class="status ${statusClass(o.status)}">${escapeHTML(o.status)}</span>
        <strong>${money(o.fee)}</strong>
        ${actions}
        ${detailsButton}
      </div>
    </article>`;
}
function bindDynamic(){
 $$("[data-join]").forEach(b=>b.onclick=()=>openOrderForTrip(b.dataset.join));
 $$("[data-accept]").forEach(b=>b.onclick=()=>acceptOrder(b.dataset.accept));
 $$("[data-cancel]").forEach(b=>b.onclick=()=>cancelOrder(b.dataset.cancel));
 $$("[data-decline]").forEach(b=>b.onclick=()=>declineOrder(b.dataset.decline));
 $$("[data-progress]").forEach(b=>b.onclick=()=>progressOrder(b.dataset.progress));
 $$("[data-confirm]").forEach(b=>b.onclick=()=>confirmOrder(b.dataset.confirm));
 $$("[data-detail]").forEach(b=>b.onclick=()=>showOrder(b.dataset.detail));
 $$("[data-denied]").forEach(b=>b.onclick=()=>toast("This order's details are private to its buyer and assigned runner."));
 $$("[data-endtrip]").forEach(b=>b.onclick=()=>{const t=db.trips.find(x=>x.id===b.dataset.endtrip);if(t&&t.runnerEmail===currentUser()?.email){t.active=false;save();toast("Trip ended.")}});
}

/* ================= Modal helpers ================= */
function openModal(title,html,eyebrow="DABAO4U"){
 $("#modalTitle").textContent=title;$("#modalEyebrow").textContent=eyebrow;$("#modalBody").innerHTML=html;$("#modal").showModal();
}
function closeModal(){$("#modal").close()}

/* ================= New order (with allowSubs option) ================= */
function deliveryAddressFields(){
  return `
    <div class="field">
      <label>Delivery Address *</label>
      <textarea
        name="deliveryAddress"
        placeholder="e.g. MMU Melaka, Hostel Block A, Room 205"
        required
        minlength="5"
        maxlength="500"
      ></textarea>
      <small class="auth-hint">
        Include building, block, floor and room number where applicable.
      </small>
    </div>
    <div class="field">
      <label>Additional Delivery Instructions (Optional)</label>
      <textarea
        name="deliveryInstructions"
        placeholder="e.g. Please call me when you arrive."
        maxlength="500"
      ></textarea>
    </div>`;
}
const swapToggle=(checked)=>`
 <label class="swap-toggle"><input type="checkbox" name="allowSubs" ${checked?"checked":""}><span class="swap-track"><span class="swap-thumb"></span></span>
 <span class="swap-text"><b>OK to swap out-of-stock items with a similar one (same price)</b><small>Your runner can pick the closest alternative if your item is unavailable.</small></span></label>`;

function openNewOrder(){
 if(!canCreateOrder()){toast("Switch to Buyer mode to create an order.");return}
 openModal("Create shopping request",`<form id="orderForm">
 <div class="field"><label>Store or destination</label><input name="store" placeholder="e.g. Lotus's Bukit Beruang" required></div>
 <div class="field"><label>Items and quantities</label><textarea name="items" placeholder="e.g. 2 nasi lemak, 1 iced Milo" required></textarea></div>
 ${deliveryAddressFields()}
 <div class="field"><label>Dietary, brand or shopping notes</label><input name="notes" placeholder="e.g. No onion, any brand"></div>
 ${swapToggle(true)}
 <div class="form-grid"><div class="field"><label>Proposed delivery tip (RM)</label><input name="fee" type="number" min="0" step=".50" value="3.00" required></div>
 <div class="field"><label>Payment method</label><select name="method"><option>DuitNow</option><option>Cash</option><option>Bank transfer</option></select></div></div>
 <div class="form-actions"><button type="button" class="secondary-btn" id="cancelForm">Cancel</button><button class="primary-btn">Send request</button></div></form>`);
 $("#cancelForm").onclick=closeModal;
 $("#orderForm").onsubmit=e=>{
  e.preventDefault();
  const u=currentUser();

  if(!canCreateOrder()||!u){
    toast("Only buyers can create orders.");
    return;
  }

  const f=new FormData(e.target);
  const deliveryAddress=String(f.get("deliveryAddress")||"").trim();
  const deliveryInstructions=String(f.get("deliveryInstructions")||"").trim();

  if(deliveryAddress.length<5){
    toast("Please enter your complete delivery address.");
    return;
  }

  db.orders.push({
    id:"D"+Date.now().toString().slice(-6),
    buyer:u.name,
    buyerEmail:u.email,
    runner:"",
    runnerEmail:"",
    store:f.get("store"),
    items:f.get("items"),
    notes:f.get("notes"),
    deliveryAddress,
    deliveryInstructions,
    fee:+f.get("fee"),
    method:f.get("method"),
    status:"Requested",
    date:"Today",
    receipt:null,
    allowSubs:f.get("allowSubs")==="on"
  });

  db.notifications.unshift("Your request has been posted.");
  save();
  closeModal();
  switchPage("orders");
  toast("Request sent!");
};
}

/* ================= Trips ================= */
function openNewTrip(){
 if(!isRunnerMode()){toast("Switch to Runner mode to broadcast a trip.");return}
 openModal("Broadcast a shopping trip",`<form id="tripForm">
 <div class="field"><label>Store / destination</label><input name="store" placeholder="e.g. 99 Speedmart" required></div>
 <div class="field"><label>Shopping area</label><input name="area" placeholder="e.g. Bukit Beruang" required></div>
 <div class="form-grid"><div class="field"><label>Available order slots</label><input name="slots" type="number" min="1" max="20" value="3" required></div><div class="field"><label>Suggested tip (RM)</label><input name="fee" type="number" min="0" step=".50" value="3" required></div></div>
 <div class="form-grid"><div class="field"><label>Departure</label><input name="when" placeholder="Today, 6:30 PM" required></div><div class="field"><label>Estimated return</label><input name="returnTime" placeholder="7:30 PM" required></div></div>
 <div class="field"><label>What can you buy?</label><input name="note" placeholder="Groceries, food, essentials..."></div>
 <div class="form-actions"><button type="button" class="secondary-btn" id="cancelForm">Cancel</button><button class="primary-btn green">Broadcast trip</button></div></form>`);
 $("#cancelForm").onclick=closeModal;
 $("#tripForm").onsubmit=e=>{e.preventDefault();const u=currentUser();if(!isRunnerMode()||!u){toast("Only runners can broadcast trips.");return}const f=new FormData(e.target);db.trips.push({id:"T"+Date.now().toString().slice(-6),runner:u.name,runnerEmail:u.email,store:f.get("store"),area:f.get("area"),when:f.get("when"),slots:+f.get("slots"),fee:+f.get("fee"),returnTime:f.get("returnTime"),note:f.get("note"),active:true});db.notifications.unshift("Your shopping trip is now live.");save();closeModal();switchPage("trips");toast("Trip broadcast successfully!")};
}
function openOrderForTrip(id){
 if(!canCreateOrder()){toast("Switch to Buyer mode to request from a trip.");return}
 const t=db.trips.find(x=>x.id===id);if(!t)return;
 if(t.runnerEmail===currentUser()?.email){toast("This is your own trip — you can't order from yourself.");return}
 openModal("Request from this runner",`<p class="muted" style="margin-bottom:14px">Shopping with <b>${escapeHTML(t.runner)}</b> at <b>${escapeHTML(t.store)}</b>.</p><form id="joinForm"><div class="field"><label>What do you need?</label><textarea name="items" placeholder="List items and quantities" required></textarea></div>${deliveryAddressFields()}<div class="field"><label>Notes / preferences</label><input name="notes" placeholder="Brand, size, dietary notes"></div>${swapToggle(true)}<div class="form-grid"><div class="field"><label>Your delivery tip (RM)</label><input name="fee" type="number" min="0" step=".50" value="${t.fee}" required></div><div class="field"><label>Payment</label><select name="method"><option>DuitNow</option><option>Cash</option><option>Bank transfer</option></select></div></div><div class="form-actions"><button type="button" class="secondary-btn" id="cancelForm">Cancel</button><button class="primary-btn">Send request</button></div></form>`);
 $("#cancelForm").onclick=closeModal;
 $("#joinForm").onsubmit=e=>{
  e.preventDefault();

  const u=currentUser();

  if(!canCreateOrder()||!u){
    toast("Only buyers can send requests.");
    return;
  }

  const f=new FormData(e.target);
  const deliveryAddress=String(f.get("deliveryAddress")||"").trim();
  const deliveryInstructions=String(f.get("deliveryInstructions")||"").trim();

  if(deliveryAddress.length<5){
    toast("Please enter your complete delivery address.");
    return;
  }

  db.orders.push({
    id:"D"+Date.now().toString().slice(-6),
    buyer:u.name,
    buyerEmail:u.email,
    runner:t.runner,
    runnerEmail:t.runnerEmail,
    store:t.store,
    items:f.get("items"),
    notes:f.get("notes"),
    deliveryAddress,
    deliveryInstructions,
    fee:+f.get("fee"),
    method:f.get("method"),
    status:"Requested",
    date:"Today",
    receipt:null,
    tripId:id,
    allowSubs:f.get("allowSubs")==="on"
  });

  t.slots=Math.max(0,t.slots-1);
  db.notifications.unshift("Your request was sent to "+t.runner+".");
  save();
  closeModal();
  switchPage("orders");
  toast("Request sent to runner!");
};
}

/* ================= Order flow (guarded) ================= */
function acceptOrder(id){
 const o=db.orders.find(x=>x.id===id);if(!o)return;
 // Re-verify every rule at the action site, not just in the UI.
 if(!canAcceptOrder(o)){toast("You can't accept this order (check your mode, ownership and availability).");return}
 // Atomic accept: status check + assignment in one synchronous pass, so two
 // runners clicking at once cannot both claim the same order.
 if(o.status!=="Requested"){toast("Order was just taken by another runner.");render();return}
 o.status="Accepted";
 o.runnerEmail=currentUser().email;
 o.runner=currentUser().name;
 o.runnerAccepted=true;
 db.notifications.unshift(`You accepted order ${o.id}.`);
 save();toast("Order accepted.");
}
function cancelOrder(id){
  const o=db.orders.find(x=>x.id===id);
  if(!o)return;

  if(!canCancelOrder(o)){
    toast("You can only cancel your own order before a runner accepts it.");
    return;
  }

  if(!confirm("Are you sure you want to cancel this order?"))return;

  o.status="Cancelled";

  db.notifications.unshift(
    `Buyer cancelled order ${o.id}.`
  );

  save();
  toast("Order cancelled.");
}

function declineOrder(id){
  const o=db.orders.find(x=>x.id===id);
  if(!o)return;

  if(!canDeclineOrder(o)){
    toast("You cannot decline this order at its current stage.");
    return;
  }

  if(!confirm("Are you sure you want to decline this order?"))return;

  const previousRunner=o.runner;

  o.status="Requested";
  o.runner="";
  o.runnerEmail="";
  o.runnerAccepted=false;

  db.notifications.unshift(
    `Runner ${previousRunner} declined order ${o.id}. The order is available again.`
  );

  db.notifications.unshift(
    `Your order ${o.id} is available for another runner.`
  );

  save();
  toast("Order declined. Other runners can now accept it.");
}
function progressOrder(id){
 const o=db.orders.find(x=>x.id===id);if(!o)return;
 if(!canProgressOrder(o)){toast("Only the assigned runner in Runner mode can update this order.");return}
 if(o.status==="Accepted"){openReceiptUpload(o);return}
 const next={"Purchased":"On the Way","On the Way":"Delivered"}[o.status];if(next){o.status=next;db.notifications.unshift(`${o.id} is now ${next}.`);save();toast("Order updated: "+next)}
}
function openReceiptUpload(o){
 if(!canUploadReceipt(o)){toast("Only the assigned runner can upload this receipt.");return}
 openModal("Upload store receipt",`<p class="muted">Attach a photo of the physical store receipt for order ${escapeHTML(o.id)}. This helps the buyer verify the purchase.</p><form id="receiptForm"><div class="field" style="margin-top:15px"><label>Receipt image</label><input type="file" name="receipt" accept="image/*" required></div><div id="receiptPreview"></div><div class="form-actions"><button type="button" class="secondary-btn" id="cancelForm">Cancel</button><button class="primary-btn">Upload & mark purchased</button></div></form>`);
 $("#cancelForm").onclick=closeModal;
 const file=$("#receiptForm input");
 file.onchange=()=>{const f=file.files[0];if(f){const img=document.createElement("img");img.className="receipt-preview";img.src=URL.createObjectURL(f);$("#receiptPreview").replaceChildren(img)}};
 $("#receiptForm").onsubmit=e=>{e.preventDefault();
  if(!canUploadReceipt(o)){toast("Receipt upload not allowed.");closeModal();return}
  const f=file.files[0];if(!f)return;const reader=new FileReader();
  reader.onload=()=>{o.receipt=reader.result;o.status="Purchased";db.notifications.unshift(`Receipt uploaded for ${o.id}.`);save();closeModal();toast("Receipt uploaded.")};
  reader.readAsDataURL(f)};
}
function confirmOrder(id){
 const o=db.orders.find(x=>x.id===id);if(!o)return;
 if(!canConfirmOrder(o)){toast("Only the buyer can confirm delivery once the order is on the way.");return}
 o.status="Delivered";
 // The delivered order becomes one deduped record in buyer_earnings.txt
 // (see buyerEarningsRecords) — refreshing can never inflate it.
 db.notifications.unshift(`You confirmed delivery for ${id}.`);
 save();toast("Delivery confirmed. Thank you!");
}
function showOrder(id){
  const o=db.orders.find(x=>x.id===id);
  if(!o)return;

  if(!canViewBasicOrderDetails(o)){
    toast("You are not allowed to view this order.");
    return;
  }

  const u=currentUser();
  const mine=orderBuyerEmail(o)===u.email;
  const acceptedRunner=canViewOrderDetails(o);

  const deliveryHTML=(mine||acceptedRunner)?`
    <div class="detail-list" style="margin-top:12px">
      <b>📍 Delivery Address</b><br>
      ${escapeHTML(o.deliveryAddress||"No delivery address provided.")}
      <br><br>
      <b>Additional Delivery Instructions</b><br>
      ${escapeHTML(o.deliveryInstructions||"No additional instructions.")}
    </div>
  `:`
    <div class="info-strip" style="margin-top:12px">
      <span>🔒</span>
      <div>
        <b>Delivery address is private</b>
        <p>Accept this order to view the delivery address and instructions.</p>
      </div>
    </div>
  `;

  openModal("Order details",`
    <div class="detail-list">
      <b>${escapeHTML(o.store)}</b><br>
      Order: ${escapeHTML(o.id)}<br>
      Buyer: ${escapeHTML(o.buyer)}<br>
      Runner: ${escapeHTML(o.runner||"Not assigned")}<br>
      Items: ${escapeHTML(o.items)}<br>
      Notes: ${escapeHTML(o.notes||"None")}<br>
      Substitutes: ${o.allowSubs?"✓ Similar item OK if out of stock (same price)":"✗ Ask before substituting"}<br>
      Tip: ${money(o.fee)}<br>
      Payment: ${escapeHTML(o.method)}<br>
      Status: ${escapeHTML(o.status)}
    </div>

    ${deliveryHTML}

    ${o.receipt
      ? `<img class="receipt-preview" src="${o.receipt}" alt="Uploaded receipt">`
      : "<p class='muted'>No receipt uploaded yet.</p>"}
  `);
}

/* ================= Profile & settings ================= */
function openEditProfile(){
 const u=currentUser();if(!u)return;
 openModal("Edit profile",`<form id="profileForm"><div class="field"><label>Display name</label><input name="name" value="${escapeHTML(u.name)}" required></div><div class="field"><label>University email</label><input type="email" value="${escapeHTML(u.email)}" disabled><small class="auth-hint">Your login email cannot be changed.</small></div><div class="field"><label>Student ID (demo)</label><input value="${escapeHTML(u.studentId||"")}" disabled></div><p class="muted">Demo profile only. Real student verification requires a secure authentication backend.</p><div class="form-actions"><button type="button" class="secondary-btn" id="cancelForm">Cancel</button><button class="primary-btn">Save profile</button></div></form>`);
 $("#cancelForm").onclick=closeModal;
 $("#profileForm").onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);u.name=String(f.get("name")).trim()||u.name;save();closeModal();toast("Profile saved.")};
}
function openSettings(){
 openModal("Settings",`
  <div class="settings-group">
   <p class="eyebrow">ACCOUNT PREFERENCES</p>
   <label class="swap-toggle settings-toggle"><input type="checkbox" id="prefNotif" checked><span class="swap-track"><span class="swap-thumb"></span></span><span class="swap-text"><b>Order notifications</b><small>Alerts when a runner accepts or updates your order</small></span></label>
   <label class="swap-toggle settings-toggle"><input type="checkbox" id="prefLive"><span class="swap-track"><span class="swap-thumb"></span></span><span class="swap-text"><b>Live trip updates</b><small>Auto-refresh available runner trips</small></span></label>
   <div class="field"><label>Preferred payment method</label><select id="prefPayment"><option>DuitNow</option><option>Cash</option><option>Bank transfer</option></select></div>
  </div>
  <div class="settings-group">
   <p class="eyebrow">DEMO</p>
   <button type="button" class="secondary-btn settings-btn" id="resetDemo">Reset demo data</button>
  </div>
  <button type="button" class="primary-btn danger-btn settings-btn" id="logoutBtn">Sign out</button>`);
 $("#logoutBtn").onclick=()=>{closeModal();logout()};
 $("#resetDemo").onclick=()=>{if(confirm("Reset all Dabao4U demo data? You will be signed out.")){localStorage.removeItem(STORE);sessionStorage.clear();location.reload()}};
}
function showNotifications(){openModal("Notifications",db.notifications.length?db.notifications.slice(0,12).map(n=>`<div class="detail-list">🔔 ${escapeHTML(n)}</div>`).join(""):`<div class="empty-state"><span>🔔</span>You're all caught up!</div>`);db.notifications=[];save()}

/* ================= Navigation ================= */
function switchPage(page){
 activePage=page;
 $$(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
 $$(".page").forEach(p=>p.classList.toggle("hidden",p.id!=="page-"+page));
 window.scrollTo(0,0);
 render();
}

/* ================= Static bindings ================= */
function bindStatic(){
 // Mode switch: Buyer / Runner — only accounts with the capability can switch.
 $$(".mode-btn[data-mode]").forEach(b=>b.onclick=()=>{
   const u=currentUser();if(!u)return;
   const target=b.dataset.mode;
   if(target==="runner"&&!u.capabilities.includes("runner")){toast("Your account is buyer-only. Runner sign-up adds runner capabilities.");return}
   if(target==="buyer"&&!u.capabilities.includes("buyer")){toast("Your account doesn't have buyer capabilities.");return}
   db.mode=target;u.mode=target;save();toast(db.mode==="runner"?"Runner mode on — earn while you're out.":"Buyer mode on.");
 });
 $$(".nav-item").forEach(b=>b.onclick=()=>switchPage(b.dataset.page));
 $$("[data-nav]").forEach(b=>b.onclick=()=>switchPage(b.dataset.nav));
 $("#newOrderBtn").onclick=openNewOrder;$("#newOrderBtn2").onclick=openNewOrder;
 $("#newTripBtn").onclick=openNewTrip;$("#newTripBtn2").onclick=openNewTrip;
 $("#profileBtn").onclick=()=>switchPage("profile");
 $("#editProfileBtn").onclick=openEditProfile;
 $("#settingsBtn").onclick=openSettings;
 $("#notificationBtn").onclick=showNotifications;
 $("#closeModal").onclick=closeModal;
 $("#adAction").onclick=()=>{switchPage("trips");toast("Sponsored deal — find a runner heading to Lotus's!")};
 $$("#orderFilters .filter-chip").forEach(b=>b.onclick=()=>{orderFilter=b.dataset.filter;$$("#orderFilters .filter-chip").forEach(x=>x.classList.toggle("on",x===b));render()});
 $("#adminUserSearch").addEventListener("input",renderAdmin);
 $("#adminTabs").addEventListener("click",e=>{
   const b=e.target.closest("[data-admin-tab]");if(!b)return;
   adminTab=b.dataset.adminTab;
   $$("#adminTabs .filter-chip").forEach(x=>x.classList.toggle("on",x===b));
   $("#adminOverviewWrap").classList.toggle("hidden",adminTab!=="overview");
   $("#adminUsersWrap").classList.toggle("hidden",adminTab!=="users");
   $("#adminOrdersWrap").classList.toggle("hidden",adminTab!=="orders");
   $("#adminTripsWrap").classList.toggle("hidden",adminTab!=="trips");
   $("#adminFilesWrap").classList.toggle("hidden",adminTab!=="files");
 });
 $("#adminLogoutBtn").onclick=adminLogout;
 $("#adminExitBtn").onclick=adminLogout;
 $("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))closeModal()});
}

/* ================= Live refresh (Live Runner Trips) ================= */
setInterval(()=>{
 if(document.hidden||$("#modal").open)return;
 if(!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName)){
   if(currentUser())render();
   if(adminAuthed()&&!$("#adminView").classList.contains("hidden"))renderAdmin();
 }
},20000);
window.addEventListener("storage",e=>{if(e.key===STORE){db=load();if(currentUser())render();if(adminAuthed())renderAdmin()}});

/* ================= Boot ================= */
bindStatic();
bindLegalLinks();
switchSignupRole("buyer");
renderDemoChips();
if(adminAuthed()){showAdmin()}
else if(currentUser()){showApp();render()}
else showAuth();
if("serviceWorker" in navigator && location.protocol!=="file:"){window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}))}
