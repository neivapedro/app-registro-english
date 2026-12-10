// Diário Vergara 5.0 — acompanhamento individual dos estudos (CIMV 5.0)
const C = window.CIMV;
const $app = document.getElementById("app");

/* ───────────────────────── utilidades ───────────────────────── */
const pad = (n) => String(n).padStart(2, "0");
const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => dateStr(new Date());
const parseDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return dateStr(d); };
const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
const DIAS = ["domingo","segunda","terça","quarta","quinta","sexta","sábado"];
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const br = (s) => { const [, m, d] = s.split("-"); return `${d}/${m}`; };
function relDate(s) {
  const t = todayStr();
  if (s === t) return "hoje";
  if (s === addDays(t, -1)) return "ontem";
  return `${DIAS[parseDate(s).getDay()]}, ${br(s)}`;
}
const fmtNum = (n) => (Math.round(n * 10) / 10).toString().replace(".", ",");
const firstName = (n) => (n || "").split(" ")[0];
const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2800);
}

function burst(colors = ["#0d9488", "#d97706", "#2563eb", "#7c3aed", "#db2777"]) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 80; i++) {
    const s = document.createElement("i");
    s.className = "confetti";
    s.style.background = colors[i % colors.length];
    s.style.left = 50 + (Math.random() - 0.5) * 24 + "vw";
    s.style.setProperty("--dx", (Math.random() - 0.5) * 120 + "vw");
    s.style.setProperty("--dy", -(40 + Math.random() * 45) + "vh");
    s.style.setProperty("--rot", Math.random() * 1440 - 720 + "deg");
    s.style.animationDelay = Math.random() * 160 + "ms";
    if (i % 3 === 0) s.style.borderRadius = "50%";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 2600);
  }
}

/* ───────────────────────── metodologia ───────────────────────── */
const stageOf = (mod) => C.STAGES.find((s) => mod >= s.from && mod <= s.to) || C.STAGES[C.STAGES.length - 1];

// passos de um texto estudado (etapas 1 e 2)
function subSteps(n) {
  const st = stageOf(n).n;
  return st === 1 ? [...C.TEXT_STEPS, C.ANKI_STEP] : [...C.TEXT_STEPS];
}

const textStage = (n) => stageOf(n).n <= 2;   // etapas 1 e 2: cada aula tem os passos do estudo de texto

// Aulas por módulo: quantidade real do portal (content.js).
function defaultCount(n) { return (n in C.KNOWN_LESSONS) ? C.KNOWN_LESSONS[n] : 1; }
const hasLessons = (n) => lessonsOf(n).length > 0;
const isConfirmed = (n) => (n in C.KNOWN_LESSONS) || !!(S.mods[n] && S.mods[n].confirmed);

// Ajusta o tamanho da lista de aulas. Não remove aulas já marcadas.
function resizeLessons(m, size) {
  const L = m.lessons;
  let lastDone = -1;
  L.forEach((l, i) => { if (l.done || Object.keys(l.sub || {}).length || l.t) lastDone = i; });
  size = Math.max(size, lastDone + 1, 0);
  while (L.length < size) L.push({ t: "", done: null, kind: "aula", sub: {} });
  L.length = size;
  if (m.done && !L.every((l) => !!l.done)) m.done = null;
  return size;
}

// Corrige módulos ainda não confirmados que foram criados com a estimativa antiga.
function normalizeState() {
  for (const [k, m] of Object.entries(S.mods)) {
    const n = Number(k);
    if (!Array.isArray(m.lessons) || m.confirmed) continue;
    const want = defaultCount(n);
    if (m.lessons.length !== want) resizeLessons(m, want);
  }
}

function dailyItems(mod) {
  const st = stageOf(mod).n;
  const ANKI = { id: "anki", type: "check", label: "Revisar os cards no Anki", hint: "Mantenha as revisões em dia." };
  const PLAYLIST = { id: "playlist", type: "check", label: "Ouvir a Playlist", hint: "Todos os áudios dos textos, pelo menos 1 vez ao dia." };
  const MAR = { id: "mar", type: "minutes", label: "Mar de hoje", hint: "Áudio e legenda em inglês. Meta: 60 min.", target: 60, unit: "min" };
  const mine = (mono) => ({ id: "frases", type: "count", label: mono ? "Frases monolíngues mineradas" : "Frases mineradas", hint: "Meta: 10 frases i+1 por dia.", target: 10, unit: "frases" });
  switch (st) {
    case 1: return [ANKI, PLAYLIST, { id: "frases", type: "count", label: "Frases adicionadas ao Anki", hint: "Opcional: conta rumo às ~680 da etapa.", target: null, unit: "frases" }];
    case 2: return [ANKI, PLAYLIST, mine(false)];
    case 3: return mod === 15 ? [MAR, ANKI] : [MAR, mine(false), ANKI];
    case 4:
    case 5: return [MAR, mine(true), ANKI];
    default: return [MAR, mine(true), ANKI,
      { id: "output", type: "check", label: "Revisar Output Practice Decks", hint: "Anki: decks de prática ativa." },
      { id: "fala", type: "check", label: "Treinar escrita e fala", hint: "Atividades da etapa / conversa com IA." }];
  }
}

/* ───────────────────────── estado ───────────────────────── */
let S = null;          // estado do usuário logado
let session = null;    // { mode: "local"|"cloud", id, name }
let view = "today";
let viewDate = todayStr();
let calMonth = todayStr().slice(0, 7);
let cloud = null;
let cloudError = "";
let editing = null;    // módulo em edição (lista de aulas)

const newState = () => ({ v: 2, createdAt: todayStr(), cur: { module: 1 }, mods: {}, days: {} });

const blankDay = () => ({ stage: stageOf(S.cur.module).n, module: S.cur.module, checks: {}, vals: {}, note: "" });
const getDay = (date) => S.days[date] || blankDay();
function ensureDay(date) {
  if (!S.days[date]) S.days[date] = blankDay();
  const d = S.days[date];
  d.checks ||= {}; d.vals ||= {};
  return d;
}

// Aulas do módulo: criadas sob demanda com a quantidade estimada.
function ensureMod(n) {
  S.mods[n] ||= {};
  const m = S.mods[n];
  if (!Array.isArray(m.lessons)) {
    const was = m.done || null;   // compatibilidade com a versão anterior
    m.lessons = Array.from({ length: defaultCount(n) }, () => ({ t: "", done: was, kind: "aula", sub: {} }));
    delete m.steps;
  }
  return m;
}
const lessonsOf = (n) => (S.mods[n] && Array.isArray(S.mods[n].lessons)) ? S.mods[n].lessons
  : Array.from({ length: defaultCount(n) }, () => ({ t: "", done: (S.mods[n] && S.mods[n].done) || null, kind: "aula", sub: {} }));
const lessonDone = (l) => !!l.done;
const modProgress = (n) => { const L = lessonsOf(n); return { done: L.filter(lessonDone).length, total: L.length }; };
const modComplete = (n) => { const p = modProgress(n); return p.total > 0 && p.done === p.total; };

function itemValue(item, day) { return item.type === "check" ? !!day.checks[item.id] : Number(day.vals[item.id] || 0); }
function itemDone(item, day) {
  const v = itemValue(item, day);
  if (item.type === "check") return v;
  return item.target ? v >= item.target : v > 0;
}
function dayActive(day) {
  return !!day && (Object.values(day.checks || {}).some(Boolean) || Object.values(day.vals || {}).some((v) => Number(v) > 0));
}
function dailyItemsForDay(day) {
  const st = C.STAGES.find((s) => s.n === day.stage) || stageOf(S.cur.module);
  return dailyItems(day.module || st.from);
}
function dayProgress(date) {
  const day = S.days[date];
  if (!day) return { done: 0, total: 0 };
  const items = dailyItemsForDay(day);
  return { done: items.filter((i) => itemDone(i, day)).length, total: items.length };
}

function metric(name, stage) {
  const days = Object.values(S.days);
  const inStage = days.filter((d) => d.stage === stage.n);
  const sum = (arr, k) => arr.reduce((a, d) => a + Number((d.vals || {})[k] || 0), 0);
  switch (name) {
    case "modulos": { let c = 0; for (let n = stage.from; n <= stage.to; n++) if ((S.mods[n] && S.mods[n].done) || !hasLessons(n)) c++; return c; }
    case "frases": return sum(inStage, "frases");
    case "frasesTotal": return sum(days, "frases");
    case "marH": return sum(inStage, "mar") / 60;
    case "marHTotal": return sum(days, "mar") / 60;
    case "marDias": return inStage.filter((d) => Number((d.vals || {}).mar || 0) > 0).length;
  }
  return 0;
}

function streak() {
  let d = todayStr();
  if (!dayActive(S.days[d])) d = addDays(d, -1);
  let n = 0;
  while (dayActive(S.days[d])) { n++; d = addDays(d, -1); }
  return n;
}

function lastActivity() {
  const t = todayStr();
  const dates = new Set();
  for (const [d, day] of Object.entries(S.days)) if (dayActive(day)) dates.add(d);
  for (const m of Object.values(S.mods)) for (const l of m.lessons || []) { if (l.done) dates.add(l.done); }
  const sorted = [...dates].filter((d) => d <= t).sort();
  if (!sorted.length) return null;
  const last = sorted[sorted.length - 1];
  const parts = [];
  for (const [n, m] of Object.entries(S.mods)) {
    const c = (m.lessons || []).filter((l) => l.done === last).length;
    if (c) parts.push(`Módulo ${n}: ${c} aula${c > 1 ? "s" : ""}`);
  }
  const day = S.days[last];
  if (day) {
    const v = day.vals || {};
    if (Number(v.mar) > 0) parts.push(`Mar ${v.mar} min`);
    if (Number(v.frases) > 0) parts.push(`${v.frases} frases`);
  }
  return { date: last, text: parts.join(" · ") };
}

/* ───────────────────────── armazenamento ───────────────────────── */
const LS = "vergara5:";
const localStore = {
  load: (id) => { try { return JSON.parse(localStorage.getItem(LS + id)); } catch { return null; } },
  save: (id, st) => localStorage.setItem(LS + id, JSON.stringify(st)),
};
let saveTimer = null;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      if (session.mode === "local") localStore.save(session.id, S);
      else await cloud.save(session.id, session.name, S);
    } catch (e) { console.error(e); toast("Não foi possível salvar agora (será reenviado)."); }
  }, 300);
  if (session.mode === "local") localStore.save(session.id, S);
}
function update(fn) { fn(S); persist(); render(); }

/* ───────────────────────── nuvem (Firebase) ───────────────────────── */
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
async function initCloud(cfg) {
  const [appM, authM, fsM] = await Promise.all([
    import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js"),
  ]);
  const app = appM.initializeApp(cfg);
  const auth = authM.getAuth(app);
  const db = fsM.initializeFirestore(app, { localCache: fsM.persistentLocalCache({ tabManager: fsM.persistentMultipleTabManager() }) });
  let unsub = null;
  return {
    auth,
    onAuth: (cb) => authM.onAuthStateChanged(auth, cb),
    signIn: (e, p) => authM.signInWithEmailAndPassword(auth, e, p),
    signUp: (e, p) => authM.createUserWithEmailAndPassword(auth, e, p),
    signOut: () => { if (unsub) unsub(); return authM.signOut(auth); },
    reset: (e) => authM.sendPasswordResetEmail(auth, e),
    save: (uid, name, st) => fsM.setDoc(fsM.doc(db, "users", uid), { name, state: st }),
    watch: (uid, cb) => {
      if (unsub) unsub();
      unsub = fsM.onSnapshot(fsM.doc(db, "users", uid), (snap) => { if (!snap.metadata.hasPendingWrites) cb(snap.exists() ? snap.data() : null); });
    },
  };
}

/* ───────────────────────── marcações ───────────────────────── */
// Aplica um valor (feito / não feito) a uma linha marcável.
function applyRow(s, row, val) {
  const kind = row.dataset.k;
  const today = todayStr();
  if (kind === "lesson") {
    const n = s.cur.module, L = ensureMod(n).lessons[Number(row.dataset.i)];
    if (!L) return;
    L.done = val ? (L.done || today) : null;
    if (val) delete L.open;
    if (textStage(n)) {
      L.sub = {};
      if (val) for (const st of subSteps(n)) L.sub[st.id] = today;
    }
    const m = s.mods[n];
    if (m.done && !m.lessons.every(lessonDone)) m.done = null;
  } else if (kind === "sub") {
    const n = s.cur.module, m = ensureMod(n), L = m.lessons[Number(row.dataset.i)];
    if (!L) return;
    L.sub ||= {};
    if (L.done) { for (const st of subSteps(n)) L.sub[st.id] ||= L.done; }   // aula já concluída: materializa os passos
    if (val) L.sub[row.dataset.id] = today; else delete L.sub[row.dataset.id];
    const all = subSteps(n).every((st) => L.sub[st.id]);
    L.done = all ? today : null;
    if (all) { delete L.open; peek = ""; }
    if (m.done && !m.lessons.every(lessonDone)) m.done = null;
  } else if (kind === "daily") {
    ensureDay(viewDate).checks[row.dataset.id] = val;
  }
}

function advance() {
  const cur = S.cur.module;
  const stage = stageOf(cur);
  if (cur === stage.to) {
    const unmet = (C.GOALS[stage.n] || []).filter((g) => g.m !== "modulos" && metric(g.m, stage) < g.t * 0.98);
    if (unmet.length) {
      const msg = "Você está concluindo a fase " + stage.name + " (etapa " + stage.n + "), mas ainda faltam metas:\n\n" +
        unmet.map((g) => `• ${g.label}: ${fmtNum(metric(g.m, stage))} de ${g.t}`).join("\n") +
        "\n\nA metodologia recomenda cumprir tudo antes de avançar. Avançar mesmo assim?";
      if (!confirm(msg)) { render(); return; }
    }
  }
  update((s) => {
    const m = ensureMod(cur);
    m.done = todayStr();
    for (const l of m.lessons) l.done ||= todayStr();
    let nx = Math.min(C.LAST_MODULE, cur + 1);
    while (nx < C.LAST_MODULE && !hasLessons(nx)) { ensureMod(nx).done = todayStr(); nx++; }
    s.cur.module = nx;
  });
  buzz([20, 40, 20]);
  const next = stageOf(S.cur.module);
  if (next.n !== stage.n) { celebrate = next.n; render(); burst([next.color, PH[next.n].ink, next.color2, "#fbbf24", "#ffffff"]); }
  else if (cur === C.LAST_MODULE) { toast("Último módulo concluído! 🎉"); burst(); }
  else toast(`Módulo ${cur} concluído ✅`);
  window.scrollTo(0, 0);
}

/* ───────────────────────── ações (cliques em botões) ───────────────────────── */
function act(name, el) {
  const id = el.dataset.id, i = Number(el.dataset.i);
  switch (name) {
    case "tab": view = id; reading = ""; settingsSub = ""; if (id === "today") viewDate = todayStr(); render(); window.scrollTo(0, 0); break;
    case "mtab": methodTab = id; render(); break;
    case "read": reading = id; render(); window.scrollTo(0, 0); break;
    case "sub": settingsSub = id; render(); window.scrollTo(0, 0); break;
    case "peek": peek = peek === id ? "" : id; render(); break;
    case "tip": showTip = !showTip; render(); break;
    case "tipok": try { localStorage.setItem(TIP_KEY, "1"); } catch {} showTip = false; render(); break;
    case "celebok": celebrate = 0; render(); window.scrollTo(0, 0); break;
    case "cnt": setCount(Number(id), lessonsOf(Number(id)).length + Number(el.dataset.n)); buzz(8); break;
    case "add": update((s) => { const d = ensureDay(viewDate); d.vals[id] = Math.max(0, Number(d.vals[id] || 0) + Number(el.dataset.n)); }); buzz(8); break;
    case "date": viewDate = addDays(viewDate, Number(el.dataset.n)); if (viewDate > todayStr()) viewDate = todayStr(); render(); break;
    case "open": update((s) => { const L = ensureMod(s.cur.module).lessons[i]; L.open = !isOpen(s.cur.module, i); }); break;
    case "edit": editing = S.cur.module; ensureMod(editing); render(); break;
    case "closeedit": editing = null; render(); break;
    case "saveedit": saveEdit(); break;
    case "addlesson": update((s) => { ensureMod(s.cur.module).lessons.push({ t: "", done: null, kind: "aula", sub: {} }); }); break;
    case "cal": { const [y, m] = calMonth.split("-").map(Number); const d = new Date(y, m - 1 + Number(el.dataset.n), 1); calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); break; }
    case "openday": viewDate = id; view = "today"; render(); window.scrollTo(0, 0); break;
    case "export": exportData(); break;
    case "logout": logout(); break;
  }
}

function saveEdit() {
  const n = editing;
  const titles = document.getElementById("ed-titles").value.split("\n").map((x) => x.trim()).filter(Boolean);
  const count = Math.max(1, Math.min(200, Math.floor(Number(document.getElementById("ed-count").value) || 0)));
  update((s) => {
    const m = ensureMod(n);
    const old = m.lessons;
    const size = titles.length || count;
    m.lessons = Array.from({ length: size }, (_, i) => {
      const o = old[i] || { done: null, kind: "aula", sub: {} };
      return { ...o, t: titles[i] || (titles.length ? "" : o.t || "") };
    });
    m.confirmed = true;
    if (m.done && !m.lessons.every(lessonDone)) m.done = null;
  });
  editing = null; render();
  toast("Lista de aulas atualizada ✅");
}

function setCount(n, value) {
  const want = Math.max(0, Math.min(200, Math.floor(Number(value) || 0)));
  let got = want;
  update((s) => { const m = ensureMod(n); got = resizeLessons(m, want); m.confirmed = true; });
  toast(got === want ? `Módulo ${n}: ${got} aulas ✅` : `Módulo ${n}: ficou com ${got} (há aulas marcadas além de ${want})`);
}

function exportData() {
  const blob = new Blob([JSON.stringify({ name: session.name, exportedAt: new Date().toISOString(), state: S }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `vergara-${session.name.split(" ")[0].toLowerCase()}-${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function logout() {
  if (session.mode === "cloud") await cloud.signOut();
  else { localStorage.removeItem(LS + "last"); }
  session = null; S = null; view = "today"; reading = ""; settingsSub = ""; celebrate = 0;
  if (cloud) renderLogin(); else renderProfiles();
}

/* ───────────────────────── visual: ícones (traço 2 px) e cores das fases ───────────────────────── */
const wave = (y) => `M2 ${y}c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2`;
const P = {
  check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  left: '<path d="M15 6l-6 6 6 6"/>',
  today: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.7"/>',
  progress: '<path d="M5 20v-8M12 20V5M19 20v-5"/>',
  history: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  method: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>',
  layers: '<path d="M12 2.5l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 16.5l9 5 9-5"/>',
  pickaxe: '<path d="M14.5 9.5L4 20"/><path d="M12.8 7.8l3.4 3.4"/><path d="M8.5 4.4Q19.6 1.4 19.6 15.5"/>',
  waves: `<path d="${wave(7)}"/><path d="${wave(13)}"/><path d="${wave(19)}"/>`,
  transit: '<path d="M8 3L4 7l4 4"/><path d="M4 7h16"/><path d="M16 21l4-4-4-4"/><path d="M20 17H4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  pen: '<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
  video: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  ear: '<path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0"/><path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4"/>',
  playlist: '<path d="M21 15V6"/><circle cx="18.5" cy="17.5" r="2.5"/><path d="M12 12H3M16 6H3M12 18H3"/>',
  cards: '<rect x="3" y="7" width="14" height="14" rx="2.5"/><path d="M7 3h11.5A2.5 2.5 0 0 1 21 5.5V17"/>',
  text: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 8.5h8M8 12.5h5"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11.5" rx="3"/><path d="M19 10.5v.5a7 7 0 0 1-14 0v-.5M12 18v3.5"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4.5M12 8h.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.3a3 3 0 0 1 5.7 1.2c0 2-2.9 2.6-2.9 4.2"/><path d="M12 17.6h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  edit: '<path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  upload: '<path d="M12 15V3M7 8l5-5 5 5M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4.1a4 4 0 0 1 0 7.8M22 21a7 7 0 0 0-4-6.3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
  phone: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18h2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/>',
  circle: '<circle cx="12" cy="12" r="8.5"/>',
  checkc: '<circle cx="12" cy="12" r="9"/><path d="M8 12.3l2.7 2.7L16 9.7"/>',
};
const ic = (name, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ""}</svg>`;
const ICON = { today: ic("today"), progress: ic("progress"), method: ic("method"), history: ic("history"), settings: ic("settings") };

// Cor de texto de cada fase (contraste AA sobre branco) e a versão clara para o modo escuro.
const PH = {
  1: { ink: "#0F766E", inkD: "#2DD4BF", icon: "layers" },
  2: { ink: "#B45309", inkD: "#FBBF24", icon: "pickaxe" },
  3: { ink: "#1D4ED8", inkD: "#60A5FA", icon: "waves" },
  4: { ink: "#6D28D9", inkD: "#A78BFA", icon: "transit" },
  5: { ink: "#BE185D", inkD: "#F472B6", icon: "target" },
};
const tint = (st) => `--c1:${st.color};--c2:${st.color2};--ph-l:${PH[st.n].ink};--ph-d:${PH[st.n].inkD}`;
const phIcon = (st, cls = "") => ic(PH[st.n].icon, cls);

const STEP_UI = {
  audio: { short: "Áudio", icon: "headphones", g: 0 },
  video: { short: "Videoaula", icon: "video", g: 0 },
  linha: { short: "Desvendar", icon: "search", g: 1 },
  texto_audio: { short: "Praticar", icon: "method", g: 1 },
  so_audio: { short: "Dominar", icon: "ear", g: 1 },
  playlist_add: { short: "Playlist", icon: "playlist", g: 2 },
  anki_frases: { short: "Anki", icon: "cards", g: 2 },
};
const STEP_GROUPS = ["Antes da aula", "Método", "Registrar"];
const DAILY_ICON = { anki: "cards", playlist: "playlist", mar: "waves", frases: "text", output: "cards", fala: "mic" };
const METHOD_ICON = { desvendar: "search", praticar: "method", dominar: "ear", srs: "cards", mining: "pickaxe", bidirecional: "transit", shadowing: "mic", ciclo: "repeat" };

/* estado só de interface (não vai para os dados) */
let showTip = false;      // dica de como marcar aberta pelo botão ?
let peek = "";            // passo com a dica aberta (ⓘ)
let methodTab = "course"; // aba Método: "course" | "method"
let reading = "";         // texto aberto na tela de leitura
let settingsSub = "";     // subtela dos Ajustes
let celebrate = 0;        // fase recém-iniciada (tela de boas-vindas)
const TIP_KEY = "vergara5:ui:tip";
const tipSeen = () => { try { return localStorage.getItem(TIP_KEY) === "1"; } catch { return true; } };

// valores anteriores de anéis e barras, para animar a transição
const anim = new Map();
const clamp = (p) => Math.max(0, Math.min(100, p || 0));
function from(key, p) { if (!key) return p; const f = anim.has(key) ? anim.get(key) : p; anim.set(key, p); return f; }

function bar(pct, cls = "", key = "") {
  const p = clamp(pct), f = from(key, p);
  return `<div class="bar ${cls}"><i style="width:${f}%" ${f !== p ? `data-w="${p}"` : ""}></i></div>`;
}

function ring(pct, label, sub, key = "") {
  const r = 34, c = 2 * Math.PI * r, p = clamp(pct), f = from(key, p);
  const off = (x) => (c * (1 - x / 100)).toFixed(2);
  const pop = f < 100 && p >= 100 ? "pop" : "";
  return `<div class="ring ${p >= 100 ? "full" : ""} ${pop}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="rt" cx="40" cy="40" r="${r}"/><circle class="rp" cx="40" cy="40" r="${r}" stroke-dasharray="${c.toFixed(2)}" style="stroke-dashoffset:${off(f)}" ${f !== p ? `data-to="${off(p)}"` : ""}/></svg><div><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</div></div>`;
}

function miniRing(k, n) {
  const r = 8, c = 2 * Math.PI * r;
  return `<svg class="mring" viewBox="0 0 20 20" aria-label="${k} de ${n} passos"><circle class="rt" cx="10" cy="10" r="${r}"/><circle class="rp" cx="10" cy="10" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - k / n)).toFixed(2)}"/></svg>`;
}

const CHECK = `<span class="hit"><span class="box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span></span>`;

// linha marcável (toque, arraste para a direita ou arraste sobre a bolinha)
function row({ k, id = "", i = "", done, title, icon = "", hint = "", extra = "", right = "", cls = "" }) {
  return `<div class="swipe ${done ? "done" : ""} ${cls}" data-k="${k}" data-id="${esc(id)}" data-i="${i}" data-s="${done ? 1 : 0}" role="checkbox" aria-checked="${done}" tabindex="0">
    ${CHECK}
    <span class="txt"><b>${icon ? ic(icon, "lead") : ""}<span>${esc(title)}</span></b>${hint ? `<small>${hint}</small>` : ""}${extra}</span>
    ${right}
  </div>`;
}

function numRow(item, day) {
  const v = Number(day.vals[item.id] || 0);
  const done = itemDone(item, day);
  const step = item.type === "minutes" ? 5 : 1;
  const chips = item.type === "minutes" ? [15, 30, 60] : [5, 10];
  return `<div class="numrow ${done ? "done" : ""}">
    <div class="nhead">
      <span class="box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span>
      <span class="txt"><b>${ic(DAILY_ICON[item.id] || "text", "lead")}<span>${esc(item.label)}</span></b>${item.hint ? `<small>${esc(item.hint)}</small>` : ""}</span>
    </div>
    ${item.target ? `<div class="meter">${bar((v / item.target) * 100, done ? "ok" : "", "d:" + item.id)}<span><b>${v}</b> / ${item.target} ${item.unit}</span></div>` : ""}
    <div class="numctl">
      <div class="stepper">
        <button class="stp" data-act="add" data-id="${item.id}" data-n="-${step}" aria-label="menos ${step}" ${v <= 0 ? "disabled" : ""}>${ic("minus")}</button>
        <input type="number" inputmode="numeric" min="0" step="1" value="${v}" data-field="${item.id}" aria-label="${esc(item.label)} (${item.unit})">
        <button class="stp" data-act="add" data-id="${item.id}" data-n="${step}" aria-label="mais ${step}">${ic("plus")}</button>
      </div>
      <span class="unit">${item.unit}</span>
      <span class="quick">${chips.map((n) => `<button class="chip" data-act="add" data-id="${item.id}" data-n="${n}">+${n}</button>`).join("")}</span>
    </div>
  </div>`;
}

function slider(label) {
  return `<div class="slide" data-slide><span class="label">${esc(label)}</span><span class="thumb" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></div>`;
}

const avatar = (cls = "", attrs = "") => `<span class="avatar ${cls}" ${attrs}>${esc((session.name || "?").charAt(0))}</span>`;

function top(title, sub, right = "") {
  return `<header class="top"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${right}</header>`;
}

/* ───────────────────────── telas ───────────────────────── */
const firstOpen = (n) => lessonsOf(n).findIndex((l) => !lessonDone(l));
function isOpen(n, i) { const l = lessonsOf(n)[i]; return l.open !== undefined ? !!l.open : i === firstOpen(n); }

function stepsBlock(cur, i, l, steps) {
  const has = (id) => !!l.done || !!(l.sub || {})[id];
  const nextId = (steps.find((st) => !has(st.id)) || {}).id;
  let html = "", g = -1;
  steps.forEach((st) => {
    const u = STEP_UI[st.id] || { short: st.label, icon: "circle", g: 1 };
    if (u.g !== g) { g = u.g; html += `<p class="glabel">${STEP_GROUPS[g]}</p>`; }
    const key = `${i}:${st.id}`;
    const showHint = st.id === nextId || peek === key;
    const right = st.id === nextId ? "" : `<button class="tipbtn ${peek === key ? "on" : ""}" data-act="peek" data-id="${key}" aria-label="Dica: ${esc(st.label)}">${ic("info")}</button>`;
    html += row({ k: "sub", i, id: st.id, done: has(st.id), title: u.short, icon: u.icon, cls: `sub ${st.id === nextId ? "next" : ""}`, right,
      hint: showHint ? `<span class="full">${esc(st.label)}.</span> ${esc(st.hint)}` : "" });
  });
  return `<div class="steps">${html}</div>`;
}

function lessonCard() {
  const cur = S.cur.module;
  const L = lessonsOf(cur);
  const p = modProgress(cur);
  const text = textStage(cur);
  const steps = text ? subSteps(cur) : [];
  const note = C.MODULE_NOTES[cur] || "";
  const rows = L.map((l, i) => {
    const title = l.t || `Aula ${i + 1}`;
    const doneTxt = l.done ? `Feito ${relDate(l.done)}` : "";
    if (!text) return row({ k: "lesson", i, done: lessonDone(l), title, hint: doneTxt, cls: "tl" });
    const has = (id) => !!l.done || !!(l.sub || {})[id];
    const k = steps.filter((st) => has(st.id)).length;
    const open = isOpen(cur, i);
    const right = `<span class="acts">${!l.done && k ? miniRing(k, steps.length) : ""}<button class="chevbtn ${open ? "on" : ""}" data-act="open" data-i="${i}" aria-expanded="${open}" aria-label="${open ? "Fechar" : "Mostrar"} os passos da ${esc(title)}">${ic("chev")}</button></span>`;
    let html = row({ k: "lesson", i, done: lessonDone(l), title, right, cls: `tl ${open ? "isopen" : ""}`,
      hint: l.done ? doneTxt : (k ? `${k} de ${steps.length} passos` : "") });
    if (open) html += stepsBlock(cur, i, l, steps);
    return html;
  }).join("");
  const next = L.findIndex((l) => !lessonDone(l));
  const coach = (!tipSeen() || showTip) ? `<div class="coach">${ic("sparkle")}<div><p>${text
    ? "Cada aula só fica <b>verde</b> quando todos os passos estiverem feitos. Toque na aula para abrir os passos; arraste a linha para a direita para marcar a aula inteira."
    : "Toque na bolinha, arraste a linha para a direita ou deslize o dedo sobre as bolinhas para marcar várias de uma vez."}</p>
    <button class="textbtn" data-act="tipok">Entendi</button></div></div>` : "";
  return `
  <section class="card lessons">
    <div class="cardhead">
      <div><h3>Aulas do módulo ${cur}</h3><p class="sub">${p.total === 0 ? "Este módulo não tem aulas" : p.total - p.done === 0 ? "Todas as aulas concluídas" : `Próxima: ${esc(L[next].t || `Aula ${next + 1}`)}`}</p></div>
      <span class="count ${p.total && p.done === p.total ? "ok" : ""}">${p.done}/${p.total}</span>
      <button class="iconbtn" data-act="tip" aria-label="Como marcar">${ic("help")}</button>
    </div>
    ${coach}
    ${isConfirmed(cur) ? "" : `<p class="band">${ic("info")}<span>${p.total} aulas é uma estimativa. Confira no portal e ajuste em Editar aulas ou em Ajustes → Aulas por módulo.</span></p>`}
    ${note ? `<p class="band">${ic("info")}<span>${esc(note)}</span></p>` : ""}
    <div class="group">${rows}</div>
    <div class="cardfoot">
      <button class="textbtn" data-act="addlesson">${ic("plus")}Aula</button>
      <button class="textbtn" data-act="edit">${ic("edit")}Editar aulas</button>
    </div>
    ${modComplete(cur) ? slider(cur === C.LAST_MODULE ? "Deslize para concluir o curso" : `Deslize para concluir o módulo ${cur}`) : ""}
  </section>`;
}

function stagePct(st) {
  if (S.cur.module > st.to) return 100;
  let a = 0, t = 0;
  for (let n = st.from; n <= st.to; n++) { const p = modProgress(n); a += p.done; t += p.total; }
  return t ? (a / t) * 100 : 0;
}

function journey() {
  const cur = stageOf(S.cur.module);
  const nx = C.STAGES.find((s) => s.n === cur.n + 1);
  return `<button class="journey" data-act="tab" data-id="method" aria-label="Ver as 5 fases do curso">
    <span class="segs">${C.STAGES.map((st) => {
      const pct = st.n < cur.n ? 100 : st.n > cur.n ? 0 : stagePct(st);
      return `<i class="${st.n === cur.n ? "now" : ""}" title="${esc(st.name)}"><u style="width:${pct}%"></u></i>`;
    }).join("")}</span>
    <span class="jl"><span>Fase ${cur.n} de 5</span>${nx ? `<span>Depois: <b>${esc(nx.name)}</b> ${ic("right")}</span>` : `<span>Fase final ${ic("right")}</span>`}</span>
  </button>`;
}

function renderToday() {
  const cur = S.cur.module;
  const stage = stageOf(cur);
  const last = lastActivity();
  const sk = streak();
  const day = getDay(viewDate);
  const items = S.days[viewDate] ? dailyItemsForDay(day) : dailyItems(cur);
  const isToday = viewDate === todayStr();
  const p = modProgress(cur);
  const now = new Date();

  let pend = "";
  const yest = addDays(todayStr(), -1);
  if (isToday && S.days[yest] && dayActive(S.days[yest])) {
    const yd = S.days[yest];
    const miss = dailyItemsForDay(yd).filter((i) => !itemDone(i, yd));
    if (miss.length) pend = `<p class="band">${ic("info")}<span>Ontem ficou faltando: ${miss.map((m) => esc(m.label)).join(", ")}.</span></p>`;
  }
  const dailyDone = items.filter((i) => itemDone(i, day)).length;

  return `
  ${top(`Olá, ${esc(firstName(session.name))}`, `${cap(DIAS[now.getDay()])}, ${now.getDate()} de ${MESES[now.getMonth()]}`,
    `<div class="topr">${sk >= 1 ? `<span class="streak" title="Dias seguidos estudando">${ic("flame")}<b>${sk}</b></span>` : ""}<button class="avbtn" data-act="tab" data-id="settings" aria-label="Perfil de ${esc(session.name)}">${avatar()}</button></div>`)}

  <section class="hero" style="${tint(stage)}">
    <span class="wm">${phIcon(stage)}</span>
    <div class="herotxt">
      <p class="phase-name">${phIcon(stage)}<b>${esc(stage.name)}</b><span>Etapa ${stage.n}</span></p>
      <p class="big">Módulo ${cur} <span>de ${C.LAST_MODULE}</span></p>
      <p class="last">${last ? `Último estudo: <b>${relDate(last.date)}</b>${last.text ? ` · ${esc(last.text)}` : ""}` : "Nada registrado ainda. Vamos começar!"}</p>
    </div>
    ${ring(p.total ? (p.done / p.total) * 100 : 0, `${p.done}/${p.total}`, "aulas", "hero")}
    ${journey()}
  </section>

  <div class="cols">
  <div>${lessonCard()}</div>
  <div>
  <section class="card">
    <div class="cardhead"><div><h3>Rotina ${isToday ? "de hoje" : `de ${relDate(viewDate)}`}</h3><p class="sub">${esc(stage.name)} · o que repetir todo dia</p></div><span class="count ${items.length && dailyDone === items.length ? "ok" : ""}">${dailyDone}/${items.length}</span></div>
    <div class="datenav">
      <button class="iconbtn" data-act="date" data-n="-1" aria-label="Dia anterior">${ic("left")}</button>
      <span>${isToday ? "Hoje" : cap(`${DIAS[parseDate(viewDate).getDay()]}, ${br(viewDate)}`)}</span>
      <button class="iconbtn" data-act="date" data-n="1" ${isToday ? "disabled" : ""} aria-label="Próximo dia">${ic("right")}</button>
    </div>
    ${pend}
    <div class="group">
      ${items.map((it) => it.type === "check"
        ? row({ k: "daily", id: it.id, done: !!day.checks[it.id], title: it.label, icon: DAILY_ICON[it.id], hint: esc(it.hint) })
        : numRow(it, day)).join("")}
    </div>
    <label class="notelabel">Anotação do dia
      <textarea data-field="note" rows="2" placeholder="Ex.: texto difícil, série que assisti…">${esc(day.note)}</textarea>
    </label>
  </section>
  </div>
  </div>
  ${editing ? editSheet() : ""}`;
}

function editSheet() {
  const n = editing, L = ensureMod(n).lessons;
  const has = L.some((l) => l.t);
  return `<div class="sheetbg" data-act="closeedit"></div>
  <div class="sheet" role="dialog" aria-label="Editar aulas do módulo ${n}">
    <div class="grab"></div>
    <h3>Aulas do módulo ${n}</h3>
    <p class="sub">Cole os títulos das aulas como aparecem no portal, <b>uma por linha</b>. As aulas já marcadas continuam marcadas, na mesma ordem.</p>
    <textarea id="ed-titles" rows="9" placeholder="Aula 01 - Comece aqui&#10;Aula 02 - …">${has ? esc(L.map((l) => l.t).join("\n")) : ""}</textarea>
    <label class="notelabel">Ou só informe a quantidade de aulas
      <input id="ed-count" type="number" inputmode="numeric" min="1" max="200" value="${L.length}">
    </label>
    <button class="primary" data-act="saveedit">Salvar</button>
    <button class="secondary" data-act="closeedit">Cancelar</button>
  </div>`;
}

function renderProgress() {
  const cur = stageOf(S.cur.module);
  const ankiTotal = metric("frasesTotal", cur);
  const marTotal = metric("marHTotal", cur);
  const marDays = Object.values(S.days).filter((d) => Number((d.vals || {}).mar || 0) > 0).length;
  const sk = streak();
  let aulasFeitas = 0, aulasTotal = 0;
  for (let n = 1; n <= C.LAST_MODULE; n++) { const p = modProgress(n); aulasFeitas += p.done; aulasTotal += p.total; }
  const pctAll = aulasTotal ? (aulasFeitas / aulasTotal) * 100 : 0;

  const tile = (icon, val, label, sub, pct, key) => `<div class="tile">
    <span class="tlab">${ic(icon)}${label}</span><b>${val}</b><small>${sub}</small>${pct != null ? bar(pct, "", key) : ""}</div>`;

  const timeline = C.STAGES.map((st) => {
    let al = 0, at = 0, mods = 0;
    for (let n = st.from; n <= st.to; n++) { const p = modProgress(n); al += p.done; at += p.total; if (p.total) mods++; }
    const past = S.cur.module > st.to || (at > 0 && al === at);
    const now = st.n === cur.n;
    const state = now ? "now" : past ? "ok" : "";
    const goals = (C.GOALS[st.n] || []).filter((g) => g.m !== "modulos");
    return `<details class="tl-item tint ${state}" style="${tint(st)}" ${now ? "open" : ""}>
      <summary>
        <span class="node">${past && !now ? ic("check") : phIcon(st)}</span>
        <span class="tl-main">
          <span class="tl-head"><b class="phase">${esc(st.name)}</b><span class="tl-meta">${al}/${at} aulas</span></span>
          <small>Etapa ${st.n} · ${mods} módulos (${st.from}–${st.to}) · ${st.months}</small>
          ${bar(at ? (al / at) * 100 : 0, past ? "ok" : "", "st" + st.n)}
        </span>
      </summary>
      <div class="tl-body">
        ${now ? `<span class="here">Você está aqui</span>` : ""}
        <p class="sub">${esc(st.resumo)}${st.vocab ? ` Vocabulário ao fim da fase: ~${st.vocab.toLocaleString("pt-BR")} palavras.` : ""}</p>
        ${goals.map((g) => {
          const v = metric(g.m, st);
          const ok = v >= g.t * 0.98;
          return `<div class="goal ${ok ? "ok" : ""}">${ic(ok ? "checkc" : "circle")}<span>${esc(g.label)}</span><b>${fmtNum(v)}${g.unit || ""} / ${g.t}${g.unit || ""}</b></div>${bar((v / g.t) * 100, ok ? "ok" : "", `g${st.n}${g.m}`)}`;
        }).join("")}
      </div>
    </details>`;
  }).join("");

  return `
  ${top("Progresso", esc(session.name))}
  <section class="card overview" style="${tint(cur)}">
    ${ring(pctAll, `${Math.round(pctAll)}%`, "do curso", "all")}
    <div><p class="over">Aulas concluídas</p><p class="bignum">${aulasFeitas} <span>de ${aulasTotal}</span></p><p class="sub">${esc(cur.name)} · Módulo ${S.cur.module} de ${C.LAST_MODULE}</p></div>
  </section>
  <div class="tiles">
    ${tile("cards", fmtNum(ankiTotal), "Frases no Anki", `meta ${C.ANKI_TARGET.toLocaleString("pt-BR")}`, (ankiTotal / C.ANKI_TARGET) * 100, "anki")}
    ${tile("waves", `${fmtNum(marTotal)}<i>h</i>`, "Horas de Mar", "referência 2.000 h", (marTotal / 2000) * 100, "mar")}
    ${tile("history", marDays, "Dias com Mar", marDays === 1 ? "dia registrado" : "dias registrados", null)}
    ${tile("flame", sk, "Sequência", sk === 1 ? "dia seguido" : "dias seguidos", null)}
  </div>
  <h2 class="sect">Jornada</h2>
  <section class="card timeline">${timeline}</section>`;
}

function readerView() {
  const M = window.METHOD;
  const [type, id] = reading.split(":");
  let over = "", title = "", lead = "", body = "", style = "";
  if (type === "stage" && id === "6") {
    over = "Etapa 6 · opcional"; title = "Escrita e fala"; body = M.STAGE6;
  } else if (type === "stage") {
    const st = C.STAGES.find((s) => s.n === Number(id));
    let aulas = 0; for (let n = st.from; n <= st.to; n++) aulas += lessonsOf(n).length;
    over = `Etapa ${st.n} · Módulos ${st.from}–${st.to} · ${aulas} aulas · ${st.months}`;
    title = `${phIcon(st)}${esc(st.name)}`; lead = esc(st.resumo); body = M.STAGE_TEXT[st.n] || ""; style = tint(st);
  } else {
    const x = M.METHOD.find((m) => m.id === id);
    over = "Método Mairo Vergara"; title = `${ic(METHOD_ICON[x.id] || "method")}${esc(x.title)}`; lead = esc(x.summary); body = x.html;
  }
  return `<div class="reader tint" style="${style}">
    <button class="back" data-act="read" data-id="">${ic("left")}Método</button>
    <p class="over">${over}</p>
    <h1 class="rtitle">${title}</h1>
    ${lead ? `<p class="rlead">${lead}</p>` : ""}
    <article class="prose">${body}</article>
  </div>`;
}

function renderMethod() {
  if (reading) return readerView();
  const M = window.METHOD;
  const cur = stageOf(S.cur.module);
  const seg = `<div class="seg" role="tablist">
    <button role="tab" class="${methodTab === "course" ? "on" : ""}" aria-selected="${methodTab === "course"}" data-act="mtab" data-id="course">O curso</button>
    <button role="tab" class="${methodTab === "method" ? "on" : ""}" aria-selected="${methodTab === "method"}" data-act="mtab" data-id="method">O método</button>
  </div>`;
  const nav = (attrs, iconHtml, title, sub, badge = "", cls = "") => `<button class="navrow ${cls}" ${attrs}>
    <span class="icbox">${iconHtml}</span><span class="txt"><b>${title}</b><small>${sub}</small></span>${badge}${ic("right", "go")}</button>`;
  if (methodTab === "course") {
    return `${top("Método", "Curso Mairo Vergara 5.0")}${seg}
    <section class="card prose intro">${M.COURSE_INTRO}</section>
    <h2 class="sect">As 5 fases</h2>
    <div class="card group navlist">
      ${C.STAGES.map((st) => {
        let aulas = 0; for (let n = st.from; n <= st.to; n++) aulas += lessonsOf(n).length;
        return `<div class="tint" style="${tint(st)}">${nav(`data-act="read" data-id="stage:${st.n}"`, phIcon(st), `<span class="phase">${esc(st.name)}</span>`,
          `Etapa ${st.n} · Módulos ${st.from}–${st.to} · ${aulas} aulas · ${st.months}`, st.n === cur.n ? `<span class="here">Atual</span>` : "")}</div>`;
      }).join("")}
      ${nav(`data-act="read" data-id="stage:6"`, ic("pen"), "Escrita e fala", "Etapa 6 · opcional, depois da fluência")}
    </div>`;
  }
  return `${top("Método", "Curso Mairo Vergara 5.0")}${seg}
    <p class="sub pad">As fases do estudo de cada texto aparecem nos passos de cada aula: <b>Desvendar</b> (linha a linha), <b>Praticar</b> (ler + ouvir) e <b>Dominar</b> (só áudio).</p>
    <div class="card group navlist">
      ${M.METHOD.map((x) => nav(`data-act="read" data-id="m:${x.id}"`, ic(METHOD_ICON[x.id] || "method"), esc(x.title), esc(x.summary), "", "clamp")).join("")}
    </div>`;
}

function renderHistory() {
  const [y, m] = calMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const t = todayStr();
  let cells = "";
  for (let i = 0; i < first.getDay(); i++) cells += `<span></span>`;
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`;
    const p = dayProgress(ds);
    const active = dayActive(S.days[ds]);
    const cls = !active ? "" : p.total && p.done === p.total ? "full" : "part";
    cells += `<button class="cal ${cls} ${ds === t ? "today" : ""}" data-act="openday" data-id="${ds}" ${ds > t ? "disabled" : ""} aria-label="${d} de ${MESES[m - 1]}${cls === "full" ? ", rotina completa" : cls === "part" ? ", parcial" : ""}">${d}</button>`;
  }
  const recent = Object.keys(S.days).filter((d) => dayActive(S.days[d])).sort().reverse().slice(0, 14);
  return `
  ${top("Histórico", "Toque num dia para ver ou corrigir")}
  <section class="card">
    <div class="cardhead">
      <button class="iconbtn" data-act="cal" data-n="-1" aria-label="Mês anterior">${ic("left")}</button>
      <h3>${cap(MESES[m - 1])} ${y}</h3>
      <button class="iconbtn" data-act="cal" data-n="1" aria-label="Próximo mês">${ic("right")}</button>
    </div>
    <div class="calgrid">${["D","S","T","Q","Q","S","S"].map((x) => `<b>${x}</b>`).join("")}${cells}</div>
    <p class="legend"><i class="full"></i>Rotina completa <i class="part"></i>Parcial</p>
  </section>
  <h2 class="sect">Últimos dias</h2>
  ${recent.length ? `<div class="card group navlist">${recent.map((ds) => {
      const day = S.days[ds]; const p = dayProgress(ds); const v = day.vals || {};
      const full = p.total && p.done === p.total;
      return `<button class="navrow" data-act="openday" data-id="${ds}">
        <span class="icbox ${full ? "ok" : ""}">${ic(full ? "check" : "history")}</span>
        <span class="txt"><b>${cap(relDate(ds))}</b><small>${p.done}/${p.total} itens${Number(v.mar) ? ` · Mar ${v.mar} min` : ""}${Number(v.frases) ? ` · ${v.frases} frases` : ""}${day.note ? ` · ${esc(day.note)}` : ""}</small></span>${ic("right", "go")}</button>`;
    }).join("")}</div>` : `<section class="card empty">${ic("history")}<p>Nada registrado ainda.<br>Os dias que você estudar aparecem aqui.</p></section>`}`;
}

function countsView() {
  return `<div class="reader">
    <button class="back" data-act="sub" data-id="">${ic("left")}Ajustes</button>
    <h1 class="rtitle">Aulas por módulo</h1>
    <p class="sub">Confira no portal quantas aulas cada módulo tem. Aulas que você já marcou nunca são apagadas.</p>
    ${C.STAGES.map((st) => `<h2 class="sect tint" style="${tint(st)}"><span class="phase">${phIcon(st)}${esc(st.name)}</span><small>módulos ${st.from}–${st.to}</small></h2>
      <div class="card group">${Array.from({ length: st.to - st.from + 1 }, (_, k) => {
        const n = st.from + k, v = lessonsOf(n).length;
        return `<div class="setrow cnt"><span class="txt"><b>Módulo ${n}</b>${isConfirmed(n) ? "" : `<small class="est">estimado</small>`}</span>
          <div class="stepper sm">
            <button class="stp" data-act="cnt" data-id="${n}" data-n="-1" aria-label="Menos uma aula no módulo ${n}" ${v <= 0 ? "disabled" : ""}>${ic("minus")}</button>
            <input type="number" inputmode="numeric" min="0" max="200" value="${v}" data-field="count:${n}" aria-label="Aulas do módulo ${n}">
            <button class="stp" data-act="cnt" data-id="${n}" data-n="1" aria-label="Mais uma aula no módulo ${n}">${ic("plus")}</button>
          </div></div>`;
      }).join("")}</div>`).join("")}
  </div>`;
}

function renderSettings() {
  if (settingsSub === "counts") return countsView();
  const st = stageOf(S.cur.module);
  const opts = [];
  for (let n = 1; n <= C.LAST_MODULE; n++) if (hasLessons(n)) opts.push(`<option value="${n}" ${n === S.cur.module ? "selected" : ""}>${stageOf(n).name} — Módulo ${n} (${lessonsOf(n).length} aulas)</option>`);
  let total = 0; for (let n = 1; n <= C.LAST_MODULE; n++) total += lessonsOf(n).length;
  const cloudMode = session.mode === "cloud";
  return `
  ${top("Ajustes", "")}
  <section class="card profile" style="${tint(st)}">
    ${avatar("lg")}
    <div><b>${esc(session.name)}</b><small>${ic(cloudMode ? "cloud" : "phone")}${cloudMode ? "Sincronizado na nuvem" : "Modo local (só neste aparelho)"}</small></div>
  </section>

  <p class="glabel">Estudo</p>
  <div class="card group">
    <label class="setrow">
      <span class="icbox">${ic("pin")}</span>
      <span class="txt"><b>Módulo atual</b><small>${esc(st.name)} — Módulo ${S.cur.module}</small></span>${ic("right", "go")}
      <select class="cover" data-field="module" aria-label="Módulo atual">${opts.join("")}</select>
    </label>
    <button class="setrow" data-act="sub" data-id="counts">
      <span class="icbox">${ic("list")}</span>
      <span class="txt"><b>Aulas por módulo</b><small>${total} aulas em ${C.LAST_MODULE} módulos</small></span>${ic("right", "go")}
    </button>
  </div>
  <p class="foot">Use “Módulo atual” se precisar corrigir onde você está. Nada do que foi registrado é apagado.</p>

  <p class="glabel">Dados</p>
  <div class="card group">
    <button class="setrow" data-act="export"><span class="icbox">${ic("download")}</span><span class="txt"><b>Exportar meus dados</b></span></button>
    <label class="setrow"><span class="icbox">${ic("upload")}</span><span class="txt"><b>Importar backup</b></span><input type="file" accept="application/json" data-field="import" hidden></label>
  </div>
  <p class="foot">O backup é um arquivo com todos os seus registros.</p>

  <p class="glabel">Sobre</p>
  <div class="card group">
    <button class="setrow" data-act="tab" data-id="method"><span class="icbox">${ic("method")}</span><span class="txt"><b>Como funciona o método</b></span>${ic("right", "go")}</button>
  </div>
  <p class="foot">Cada módulo tem várias aulas. Na Fundação e na Mineração, cada aula tem os passos do estudo do texto (áudio, vídeo, Desvendar, Praticar, Dominar, Playlist e, na Fundação, Anki) e só fica verde com todos feitos.</p>

  <p class="glabel">Conta</p>
  <div class="card group">
    <button class="setrow ${cloudMode ? "danger" : ""}" data-act="logout"><span class="icbox">${ic(cloudMode ? "logout" : "users")}</span><span class="txt"><b>${cloudMode ? "Sair da conta" : "Trocar de perfil"}</b></span></button>
  </div>`;
}

function celebrateView() {
  const st = C.STAGES.find((s) => s.n === celebrate);
  if (!st) return "";
  return `<div class="celebrate tint" style="${tint(st)}" role="dialog" aria-label="Nova fase: ${esc(st.name)}">
    <div class="cbox">
      <span class="cicon">${phIcon(st)}</span>
      <p class="over">Nova fase · Etapa ${st.n}</p>
      <h2>Bem-vindo à fase ${esc(st.name)}</h2>
      <p>${esc(st.resumo)}</p>
      <p class="meta">Módulos ${st.from}–${st.to} · ${st.months}</p>
      <button class="primary" data-act="celebok">Começar</button>
    </div>
  </div>`;
}

function shell(inner) {
  const tabs = [["today", "Hoje"], ["progress", "Progresso"], ["method", "Método"], ["history", "Histórico"], ["settings", "Ajustes"]];
  return `<main class="v-${view}">${inner}</main>
  <nav><div>${tabs.map(([id, lb]) => `<button class="${view === id ? "on" : ""}" data-act="tab" data-id="${id}" ${view === id ? 'aria-current="page"' : ""}><span class="pill">${ICON[id]}</span><span>${lb}</span></button>`).join("")}</div></nav>
  ${celebrate ? celebrateView() : ""}`;
}

function render() {
  if (!session || !S) return;
  const fn = { today: renderToday, progress: renderProgress, method: renderMethod, history: renderHistory, settings: renderSettings }[view];
  const keep = window.scrollY;
  const kept = [...document.querySelectorAll(".sheet textarea, .sheet input")].map((e) => e.value);
  document.documentElement.style.cssText = tint(stageOf(S.cur.module));
  $app.innerHTML = shell(fn());
  [...document.querySelectorAll(".sheet textarea, .sheet input")].forEach((e, i) => { if (kept[i] != null) e.value = kept[i]; });
  window.scrollTo(0, keep);
  // anima anéis e barras do valor anterior até o novo
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $app.querySelectorAll("[data-to]").forEach((e) => { e.style.strokeDashoffset = e.dataset.to; });
    $app.querySelectorAll("[data-w]").forEach((e) => { e.style.width = e.dataset.w + "%"; });
  }));
  if ($app.querySelector(".ring.pop")) buzz([15, 30, 15]);
}

/* ───────────────────────── entrada (perfil / login) ───────────────────────── */
function startSession(sess, state) {
  session = sess;
  S = state || newState();
  S.days ||= {}; S.mods ||= {}; S.cur ||= { module: 1 };
  normalizeState();
  view = "today"; viewDate = todayStr(); editing = null;
  if (session.mode === "local") localStore.save(session.id, S);
  render();
}

function entryHead(sub) {
  return `<img class="logo" src="icons/logo.png" alt="" width="88" height="88">
    <h1>Diário Vergara 5.0</h1>
    <p class="sub">${sub}</p>
    <div class="entry-phases">${C.STAGES.map((st) => `<span class="tint" style="${tint(st)}">${phIcon(st)}${esc(st.name)}</span>`).join("")}</div>`;
}

const profileBtn = (p, i, attr) => `<button class="pcard" ${attr}="${i}"><span class="avatar">${esc(p.charAt(0))}</span><b>${esc(p)}</b>${ic("right", "go")}</button>`;

function renderProfiles() {
  document.documentElement.style.cssText = "";
  $app.innerHTML = `<main class="center">
    ${entryHead("Quem vai estudar agora?")}
    <div class="plist">${C.PROFILES.map((p, i) => profileBtn(p, i, "data-profile")).join("")}</div>
    <p class="foot">Modo local: os dados ficam salvos só neste aparelho. Para sincronizar, configure o Firebase (veja o README).</p>
  </main>`;
}

function renderLogin(msg = "", pickName = false) {
  document.documentElement.style.cssText = "";
  $app.innerHTML = `<main class="center">
    ${entryHead(pickName ? "Primeiro acesso: quem é você?" : "Entre para continuar de onde parou")}
    ${pickName ? `<div class="plist">${C.PROFILES.map((p, i) => profileBtn(p, i, "data-pickname")).join("")}</div>` : `
      <form id="login">
        <input type="email" name="email" placeholder="E-mail" autocomplete="username" required>
        <input type="password" name="password" placeholder="Senha (mín. 6 caracteres)" autocomplete="current-password" minlength="6" required>
        <button class="primary" type="submit" data-mode="in">Entrar</button>
        <button class="secondary" type="submit" data-mode="up">Criar conta (primeiro acesso)</button>
        <button class="linkbtn" type="button" data-reset>Esqueci a senha</button>
      </form>`}
    <p class="msg">${esc(msg || cloudError)}</p>
  </main>`;
}

const ERR = {
  "auth/invalid-credential": "E-mail ou senha incorretos.",
  "auth/wrong-password": "E-mail ou senha incorretos.",
  "auth/user-not-found": "Conta não encontrada. Use “Criar conta”.",
  "auth/email-already-in-use": "Esse e-mail já tem conta. Use “Entrar”.",
  "auth/weak-password": "Senha muito curta (mínimo 6 caracteres).",
  "auth/invalid-email": "E-mail inválido.",
  "auth/network-request-failed": "Sem internet. Tente novamente.",
  "auth/too-many-requests": "Muitas tentativas. Aguarde um pouco.",
  "auth/operation-not-allowed": "Cadastro por e-mail/senha não está ativado no Firebase.",
};

let pendingUser = null;
async function afterAuth(user) {
  if (!user) { session = null; S = null; renderLogin(); return; }
  pendingUser = user;
  let first = true;
  cloud.watch(user.uid, (data) => {
    if (!data) { if (first) { first = false; renderLogin("", true); } return; }
    const editingField = document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
    if (first) { first = false; startSession({ mode: "cloud", id: user.uid, name: data.name }, data.state); }
    else if (!editingField && !drag && !editing) { S = data.state; S.days ||= {}; S.mods ||= {}; normalizeState(); render(); }
  });
}

/* ───────────────────────── gestos: tocar, arrastar, pintar, deslizar ───────────────────────── */
let drag = null;   // gesto em andamento numa linha
let slide = null;  // gesto no controle "deslize para concluir"

function paintRow(row, val) {
  row.classList.toggle("done", val);
  row.setAttribute("aria-checked", val);
}

document.addEventListener("pointerdown", (e) => {
  if (!S) return;
  const th = e.target.closest(".thumb");
  if (th) {
    const track = th.parentElement, max = track.clientWidth - th.offsetWidth - 8;
    slide = { th, track, x: e.clientX, max, id: e.pointerId };
    track.classList.add("active");
    e.preventDefault();
    return;
  }
  const row = e.target.closest(".swipe");
  if (!row) return;
  const onBox = !!e.target.closest(".hit");
  if (e.target.closest("button, a, input, textarea, select") && !onBox) return;
  drag = { row, x: e.clientX, y: e.clientY, onBox, mode: null, start: row.dataset.s === "1", painted: new Map(), w: row.offsetWidth };
});

document.addEventListener("pointermove", (e) => {
  if (slide) {
    const dx = Math.max(0, Math.min(slide.max, e.clientX - slide.x));
    slide.dx = dx;
    slide.th.style.transform = `translateX(${dx}px)`;
    slide.track.style.setProperty("--p", dx / slide.max);
    return;
  }
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (drag.onBox) {
    // pintar: arrastar sobre as bolinhas marca (ou desmarca) várias linhas
    if (!drag.mode && Math.hypot(dx, dy) > 6) {
      drag.mode = "paint";
      drag.val = !drag.start;
      drag.painted.set(drag.row, drag.val); paintRow(drag.row, drag.val); buzz(6);
    }
    if (drag.mode === "paint") {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const r = el && el.closest(".swipe");
      if (r && r.dataset.k === drag.row.dataset.k && !drag.painted.has(r)) { drag.painted.set(r, drag.val); paintRow(r, drag.val); buzz(6); }
    }
    return;
  }
  if (!drag.mode) {
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) { drag.mode = "swipe"; drag.row.classList.add("dragging"); }
    else if (Math.abs(dy) > 10) { drag = null; return; }   // é rolagem da página
  }
  if (drag.mode === "swipe") {
    const lim = drag.w * 0.9;
    const x = Math.max(-lim, Math.min(lim, dx));
    drag.row.style.setProperty("--dx", x + "px");
    drag.row.style.setProperty("--p", Math.min(1, Math.abs(x) / (drag.w * 0.35)));
    drag.row.classList.toggle("towards-on", x > 0);
    drag.row.classList.toggle("towards-off", x < 0);
    drag.dx = x;
  }
});

function endPointer(e, cancelled) {
  if (slide) {
    const s = slide; slide = null;
    s.track.classList.remove("active");
    const full = !cancelled && s.dx >= s.max * 0.92;
    if (full) { s.th.style.transform = `translateX(${s.max}px)`; buzz(25); advance(); }
    else { s.th.style.transform = ""; s.track.style.setProperty("--p", 0); }
    return;
  }
  if (!drag) return;
  const d = drag; drag = null;
  const row = d.row;
  row.classList.remove("dragging", "towards-on", "towards-off");
  row.style.removeProperty("--dx"); row.style.removeProperty("--p");
  if (cancelled) { d.painted.forEach((_, r) => paintRow(r, r.dataset.s === "1")); return; }
  if (d.mode === "paint") {
    update((s) => d.painted.forEach((val, r) => applyRow(s, r, val)));
    return;
  }
  if (d.mode === "swipe") {
    const need = d.w * 0.35;
    if (d.dx > need && !d.start) { buzz(15); update((s) => applyRow(s, row, true)); }
    else if (d.dx < -need && d.start) { buzz(15); update((s) => applyRow(s, row, false)); }
    return;
  }
  // toque simples
  buzz(10);
  if (row.dataset.k === "lesson" && textStage(S.cur.module) && !d.onBox) { act("open", row); return; }   // abre/fecha os passos
  update((s) => applyRow(s, row, !d.start));
}
document.addEventListener("pointerup", (e) => endPointer(e, false));
document.addEventListener("pointercancel", (e) => endPointer(e, true));

// teclado (acessibilidade)
document.addEventListener("keydown", (e) => {
  const row = e.target.closest && e.target.closest(".swipe");
  if (row && S && (e.key === " " || e.key === "Enter") && e.target === row) {
    e.preventDefault();
    update((s) => applyRow(s, row, row.dataset.s !== "1"));
  }
});

/* ───────────────────────── eventos ───────────────────────── */
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-act]");
  if (a && S) { act(a.dataset.act, a); return; }
  const p = e.target.closest("[data-profile]");
  if (p) { const name = C.PROFILES[Number(p.dataset.profile)]; const id = name.split(" ")[0].toLowerCase(); localStorage.setItem(LS + "last", id); startSession({ mode: "local", id, name }, localStore.load(id)); return; }
  const pn = e.target.closest("[data-pickname]");
  if (pn) { const name = C.PROFILES[Number(pn.dataset.pickname)]; session = { mode: "cloud", id: pendingUser.uid, name }; S = newState(); persist(); render(); return; }
  if (e.target.closest("[data-reset]")) {
    const em = document.querySelector("#login [name=email]").value.trim();
    if (!em) { renderLogin("Digite seu e-mail e toque em “Esqueci a senha”."); return; }
    cloud.reset(em).then(() => renderLogin("Enviamos um e-mail para redefinir a senha."), (er) => renderLogin(ERR[er.code] || er.message));
  }
});

document.addEventListener("submit", async (e) => {
  if (e.target.id !== "login") return;
  e.preventDefault();
  const f = e.target;
  const mode = (e.submitter && e.submitter.dataset.mode) || "in";
  f.querySelectorAll("button").forEach((b) => (b.disabled = true));
  try {
    const fn = mode === "up" ? cloud.signUp : cloud.signIn;
    await fn(f.email.value.trim(), f.password.value);
  } catch (er) { renderLogin(ERR[er.code] || er.message); }
});

document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-field]");
  if (!el || !S) return;
  const f = el.dataset.field;
  if (f === "note") update((s) => { ensureDay(viewDate).note = el.value; });
  else if (f.startsWith("count:")) setCount(Number(f.slice(6)), Number(el.value));
  else if (f === "module") update((s) => { s.cur.module = Number(el.value); toast(`Agora no módulo ${el.value}`); });
  else if (f === "import") {
    const file = el.files[0]; if (!file) return;
    file.text().then((t) => {
      try {
        const data = JSON.parse(t);
        if (!data.state || !data.state.days) throw new Error("arquivo inválido");
        if (!confirm("Substituir TODOS os seus registros atuais pelo backup?")) return;
        S = data.state; persist(); render(); toast("Backup importado ✅");
      } catch { toast("Arquivo de backup inválido."); }
    });
  } else {
    update((s) => { ensureDay(viewDate).vals[f] = Math.max(0, Math.floor(Number(el.value) || 0)); });
  }
});

/* ───────────────────────── inicialização ───────────────────────── */
async function boot() {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  const cfg = window.FIREBASE_CONFIG;
  if (cfg && cfg.apiKey) {
    try {
      cloud = await initCloud(cfg);
      cloud.onAuth(afterAuth);
      return;
    } catch (e) {
      console.error(e);
      cloudError = "Sem conexão com a nuvem. Verifique a internet e recarregue.";
      renderLogin();
      return;
    }
  }
  renderProfiles();
}
boot();
