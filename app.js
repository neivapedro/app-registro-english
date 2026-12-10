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

function burst() {
  const em = ["🎉", "✨", "🌟", "💚", "🎊"];
  for (let i = 0; i < 26; i++) {
    const s = document.createElement("span");
    s.className = "confetti";
    s.textContent = em[i % em.length];
    s.style.left = 50 + (Math.random() - 0.5) * 30 + "vw";
    s.style.setProperty("--dx", (Math.random() - 0.5) * 120 + "vw");
    s.style.setProperty("--dy", -(30 + Math.random() * 50) + "vh");
    s.style.setProperty("--rot", Math.random() * 720 - 360 + "deg");
    s.style.animationDelay = Math.random() * 120 + "ms";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1700);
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
  burst(); buzz([20, 40, 20]);
  const next = stageOf(S.cur.module);
  if (next.n !== stage.n) toast(`${next.emoji} Bem-vindo à fase ${next.name}! 🎉`);
  else if (cur === C.LAST_MODULE) toast("Último módulo concluído! 🎉");
  else toast(`Módulo ${cur} concluído ✅`);
  window.scrollTo(0, 0);
}

/* ───────────────────────── ações (cliques em botões) ───────────────────────── */
function act(name, el) {
  const id = el.dataset.id, i = Number(el.dataset.i);
  switch (name) {
    case "tab": view = id; if (id === "today") viewDate = todayStr(); render(); window.scrollTo(0, 0); break;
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
  session = null; S = null; view = "today";
  if (cloud) renderLogin(); else renderProfiles();
}

/* ───────────────────────── componentes ───────────────────────── */
const ICON = {
  today: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
  progress: '<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V5M19 20v-7"/></svg>',
  history: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/></svg>',
  method: '<svg viewBox="0 0 24 24"><path d="M12 6.5C10 5 7 4.7 4.5 5v12c2.5-.3 5.5 0 7.5 1.5 2-1.5 5-1.8 7.5-1.5V5C17 4.7 14 5 12 6.5zM12 6.5v12"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M8 10l4 4 4-4"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M12 6.5C10 5 7 4.7 4.5 5v12c2.5-.3 5.5 0 7.5 1.5 2-1.5 5-1.8 7.5-1.5V5C17 4.7 14 5 12 6.5zM12 6.5v12"/></svg>',
};

function bar(pct, cls = "") {
  return `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
}

function ring(pct, label, sub) {
  const r = 34, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, pct));
  return `<div class="ring"><svg viewBox="0 0 80 80"><circle class="rt" cx="40" cy="40" r="${r}"/><circle class="rp" cx="40" cy="40" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p / 100)}"/></svg><div><b>${label}</b><small>${sub}</small></div></div>`;
}

// linha marcável (toque, arraste para a direita ou arraste sobre a bolinha)
function row({ k, id = "", i = "", done, title, hint = "", extra = "", right = "", cls = "" }) {
  return `<div class="swipe ${done ? "done" : ""} ${cls}" data-k="${k}" data-id="${esc(id)}" data-i="${i}" data-s="${done ? 1 : 0}" role="checkbox" aria-checked="${done}" tabindex="0">
    <span class="hit"><span class="box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span></span>
    <span class="txt"><b>${esc(title)}</b>${hint ? `<small>${esc(hint)}</small>` : ""}${extra}</span>
    ${right}
  </div>`;
}

function numRow(item, day) {
  const v = Number(day.vals[item.id] || 0);
  const done = itemDone(item, day);
  const chips = item.type === "minutes" ? [15, 30, 60] : [1, 5, 10];
  return `<div class="numrow ${done ? "done" : ""}">
    <span class="hit"><span class="box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span></span>
    <span class="txt"><b>${esc(item.label)}</b>${item.hint ? `<small>${esc(item.hint)}</small>` : ""}
      <span class="numctl">
        <input type="number" inputmode="numeric" min="0" step="1" value="${v}" data-field="${item.id}" aria-label="${esc(item.label)}">
        <em>${item.unit}${item.target ? ` / ${item.target}` : ""}</em>
        ${chips.map((n) => `<button class="chip" data-act="add" data-id="${item.id}" data-n="${n}">+${n}</button>`).join("")}
        <button class="chip ghost" data-act="add" data-id="${item.id}" data-n="-1" aria-label="menos 1">−1</button>
      </span>
    </span>
  </div>`;
}

function slider(label) {
  return `<div class="slide" data-slide><span class="label">${esc(label)}</span><span class="thumb" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></div>`;
}

/* ───────────────────────── telas ───────────────────────── */
const firstOpen = (n) => lessonsOf(n).findIndex((l) => !lessonDone(l));
function isOpen(n, i) { const l = lessonsOf(n)[i]; return l.open !== undefined ? !!l.open : i === firstOpen(n); }

function lessonCard() {
  const cur = S.cur.module;
  const stage = stageOf(cur);
  const L = lessonsOf(cur);
  const p = modProgress(cur);
  const text = textStage(cur);
  const steps = text ? subSteps(cur) : [];
  const note = C.MODULE_NOTES[cur] || "";
  const rows = L.map((l, i) => {
    const title = l.t || `Aula ${i + 1}`;
    if (!text) return row({ k: "lesson", i, done: lessonDone(l), title, extra: l.done ? `<small class="when">feito ${relDate(l.done)}</small>` : "" });
    const has = (id) => !!l.done || !!(l.sub || {})[id];
    const k = steps.filter((st) => has(st.id)).length;
    const open = isOpen(cur, i);
    const right = `<span class="acts"><span class="frac">${k}/${steps.length}</span><button class="mini ${open ? "on" : ""}" data-act="open" data-i="${i}" aria-label="Mostrar passos">${ICON.chev}</button></span>`;
    let html = row({ k: "lesson", i, done: lessonDone(l), title, hint: l.done ? "" : (k ? `${k} de ${steps.length} passos feitos` : "Toque para ver os passos"), right,
      extra: l.done ? `<small class="when">feito ${relDate(l.done)}</small>` : "", cls: "tl" });
    if (open) {
      html += `<div class="subs">${steps.map((st, j) => row({ k: "sub", i, id: st.id, done: has(st.id), title: `${j + 1}. ${st.label}`, hint: st.hint, cls: "sub" })).join("")}</div>`;
    }
    return html;
  }).join("");
  const next = L.findIndex((l) => !lessonDone(l));
  return `
  <section class="card">
    <div class="cardhead">
      <div><h3>Módulo ${cur} · aulas</h3><p class="muted">${p.total - p.done === 0 ? "Todas as aulas concluídas" : `Próxima: ${esc(L[next].t || `Aula ${next + 1}`)}`}</p></div>
      <span class="count">${p.done}/${p.total}</span>
    </div>
    ${bar(p.total ? (p.done / p.total) * 100 : 0, p.done === p.total ? "ok" : "")}
    ${isConfirmed(cur) ? "" : `<p class="note">⚠️ ${p.total} aulas é uma estimativa. Confira no portal e acerte em ✏️ Editar aulas ou em Ajustes → Aulas por módulo.</p>`}
    ${note ? `<p class="note">💡 ${esc(note)}</p>` : ""}
    <p class="tip">${text ? "Cada aula só fica verde quando todos os passos dela estiverem feitos. Toque na aula para abrir os passos; arraste a linha para a direita para marcar a aula inteira." : "Toque, arraste a linha para a direita ou deslize o dedo sobre as bolinhas para marcar várias."}</p>
    <div class="list">${rows}</div>
    <div class="cardfoot">
      <button class="chip" data-act="addlesson">＋ Aula</button>
      <button class="chip" data-act="edit">✏️ Editar aulas</button>
    </div>
    ${modComplete(cur) ? slider(cur === C.LAST_MODULE ? "Deslize para concluir o curso" : `Deslize para concluir o módulo ${cur}`) : ""}
  </section>`;
}

function phaseStrip(clickable = true) {
  const cur = stageOf(S.cur.module);
  return `<div class="phases">${C.STAGES.map((st) => {
    const done = S.cur.module > st.to || metric("modulos", st) === st.to - st.from + 1;
    const now = st.n === cur.n;
    return `<button class="ph ${now ? "now" : ""} ${done && !now ? "ok" : ""}" style="--c1:${st.color}" ${clickable ? `data-act="tab" data-id="method"` : ""}>
      <span>${done && !now ? "✅" : st.emoji}</span><b>${esc(st.name)}</b><small>Mód. ${st.from}–${st.to}</small></button>`;
  }).join("")}</div>`;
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
    if (miss.length) pend = `<p class="pend">Ontem ficou faltando: ${miss.map((m) => esc(m.label)).join(", ")}.</p>`;
  }
  const dailyDone = items.filter((i) => itemDone(i, day)).length;

  return `
  <header class="top">
    <div><h1>Olá, ${esc(firstName(session.name))} 👋</h1><p>${cap(DIAS[now.getDay()])}, ${now.getDate()} de ${MESES[now.getMonth()]}</p></div>
    <div class="streak" title="Dias seguidos estudando">🔥 <b>${sk}</b></div>
  </header>

  <section class="hero" style="--c1:${stage.color};--c2:${stage.color2}">
    <div class="herotxt">
      <small>Onde você parou · Etapa ${stage.n}</small>
      <h2 class="phase">${stage.emoji} ${esc(stage.name)}</h2>
      <p class="big">Módulo ${cur} <span>de ${C.LAST_MODULE}</span></p>
    </div>
    ${ring(p.total ? (p.done / p.total) * 100 : 0, `${p.done}/${p.total}`, "aulas")}
    <p class="muted">${last ? `Último estudo: <b>${relDate(last.date)}</b>${last.text ? ` — ${esc(last.text)}` : ""}` : "Você ainda não registrou nada. Vamos começar! 🚀"}</p>
    ${pend}
  </section>
  ${phaseStrip()}

  ${lessonCard()}

  <section class="card">
    <div class="cardhead"><h3>Rotina ${isToday ? "de hoje" : `de ${relDate(viewDate)}`}</h3><span class="count">${dailyDone}/${items.length}</span></div>
    <div class="datenav">
      <button class="chip" data-act="date" data-n="-1" aria-label="dia anterior">◀</button>
      <span>${isToday ? "Hoje" : cap(`${DIAS[parseDate(viewDate).getDay()]}, ${br(viewDate)}`)}</span>
      <button class="chip" data-act="date" data-n="1" ${isToday ? "disabled" : ""} aria-label="próximo dia">▶</button>
    </div>
    ${bar(items.length ? (dailyDone / items.length) * 100 : 0, dailyDone === items.length ? "ok" : "")}
    <div class="list">
      ${items.map((it) => it.type === "check"
        ? row({ k: "daily", id: it.id, done: !!day.checks[it.id], title: it.label, hint: it.hint })
        : numRow(it, day)).join("")}
    </div>
    <label class="notelabel">Anotação do dia
      <textarea data-field="note" rows="2" placeholder="Ex.: texto difícil, série que assisti…">${esc(day.note)}</textarea>
    </label>
  </section>
  ${editing ? editSheet() : ""}`;
}

function editSheet() {
  const n = editing, L = ensureMod(n).lessons;
  const has = L.some((l) => l.t);
  return `<div class="sheetbg" data-act="closeedit"></div>
  <div class="sheet" role="dialog" aria-label="Editar aulas do módulo ${n}">
    <div class="grab"></div>
    <h3>Aulas do módulo ${n}</h3>
    <p class="muted">Cole aqui os títulos das aulas como aparecem no portal, <b>uma por linha</b>. O app usa a lista para você marcar uma a uma. As aulas já marcadas continuam marcadas, na mesma ordem.</p>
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
  let aulasFeitas = 0, aulasTotal = 0;
  for (let n = 1; n <= C.LAST_MODULE; n++) { const p = modProgress(n); aulasFeitas += p.done; aulasTotal += p.total; }

  const stageCards = C.STAGES.map((st) => {
    const done = metric("modulos", st);
    const total = st.to - st.from + 1;
    let al = 0, at = 0;
    for (let n = st.from; n <= st.to; n++) { const p = modProgress(n); al += p.done; at += p.total; }
    const state = done === total ? "ok" : st.n === cur.n ? "now" : S.cur.module > st.to ? "ok" : "";
    const goals = st.n === cur.n || done > 0 ? (C.GOALS[st.n] || []) : [];
    return `<div class="card stage ${state}" style="--c1:${st.color}">
      <div class="cardhead"><h3 class="phase">${state === "ok" ? "✅" : st.emoji} ${esc(st.name)}</h3><span class="count">${done}/${total} mód.</span></div>
      <p class="muted">Etapa ${st.n} · Módulos ${st.from}–${st.to} · ${st.months} · ${al}/${at} aulas${st.vocab ? ` · ~${st.vocab.toLocaleString("pt-BR")} palavras` : ""}</p>
      ${bar(at ? (al / at) * 100 : 0, state === "ok" ? "ok" : "")}
      ${st.n === cur.n ? `<p class="muted">${esc(st.resumo)}</p>` : ""}
      ${goals.filter((g) => g.m !== "modulos").map((g) => {
        const v = metric(g.m, st);
        const ok = v >= g.t * 0.98;
        return `<div class="goal ${ok ? "ok" : ""}"><span>${ok ? "✅" : "▫️"} ${esc(g.label)}</span><b>${fmtNum(v)}${g.unit || ""} / ${g.t}${g.unit || ""}</b></div>${bar((v / g.t) * 100, ok ? "ok" : "")}`;
      }).join("")}
    </div>`;
  }).join("");

  return `
  <header class="top"><div><h1>Progresso</h1><p>${esc(session.name)}</p></div></header>
  <section class="card overview">
    ${ring(aulasTotal ? (aulasFeitas / aulasTotal) * 100 : 0, `${aulasFeitas}`, `de ${aulasTotal} aulas`)}
    <div class="goal"><span>🃏 Frases no Anki (registradas)</span><b>${fmtNum(ankiTotal)} / ${C.ANKI_TARGET}</b></div>${bar((ankiTotal / C.ANKI_TARGET) * 100)}
    <div class="goal"><span>🌊 Horas de Mar (referência)</span><b>${fmtNum(marTotal)}h / 2000h</b></div>${bar((marTotal / 2000) * 100)}
    <div class="goal"><span>📅 Dias com Mar</span><b>${marDays}</b></div>
    <div class="goal"><span>🔥 Sequência atual</span><b>${streak()} dia(s)</b></div>
  </section>
  ${stageCards}`;
}

function renderMethod() {
  const M = window.METHOD;
  const cur = stageOf(S.cur.module);
  return `
  <header class="top"><div><h1>Método</h1><p>Curso Mairo Vergara 5.0</p></div></header>
  ${phaseStrip(false)}
  <section class="card prose">
    <h3>O curso em 5 fases</h3>
    ${M.COURSE_INTRO}
    ${C.STAGES.map((st) => {
      let aulas = 0; for (let n = st.from; n <= st.to; n++) aulas += lessonsOf(n).length;
      return `<details class="phasebox" style="--c1:${st.color}" ${st.n === cur.n ? "open" : ""}>
        <summary><span class="phase">${st.emoji} ${esc(st.name)}</span><small>Etapa ${st.n} · Módulos ${st.from}–${st.to} · ${aulas} aulas · ${st.months}</small></summary>
        <p><b>${esc(st.resumo)}</b></p>${M.STAGE_TEXT[st.n] || ""}
      </details>`;
    }).join("")}
    ${M.STAGE6}
  </section>
  <section class="card prose">
    <h3>Método Mairo Vergara</h3>
    <p class="muted">As fases do estudo de cada texto aparecem nos passos de cada aula: <b>Desvendar</b> (linha a linha), <b>Praticar</b> (ler + ouvir) e <b>Dominar</b> (só áudio).</p>
    ${M.METHOD.map((x) => `<details class="mbox" id="m-${x.id}">
      <summary><span>${x.icon}</span><b>${esc(x.title)}</b></summary>
      <p class="resumo"><b>Resumo:</b> ${esc(x.summary)}</p>
      ${x.html}
    </details>`).join("")}
  </section>`;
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
    cells += `<button class="cal ${cls} ${ds === t ? "today" : ""}" data-act="openday" data-id="${ds}" ${ds > t ? "disabled" : ""}>${d}</button>`;
  }
  const recent = Object.keys(S.days).filter((d) => dayActive(S.days[d])).sort().reverse().slice(0, 14);
  return `
  <header class="top"><div><h1>Histórico</h1><p>Toque num dia para ver ou corrigir</p></div></header>
  <section class="card">
    <div class="cardhead">
      <button class="chip" data-act="cal" data-n="-1" aria-label="mês anterior">◀</button>
      <h3>${cap(MESES[m - 1])} ${y}</h3>
      <button class="chip" data-act="cal" data-n="1" aria-label="próximo mês">▶</button>
    </div>
    <div class="calgrid">${["D","S","T","Q","Q","S","S"].map((x) => `<b>${x}</b>`).join("")}${cells}</div>
    <p class="legend"><i class="full"></i> rotina completa <i class="part"></i> parcial</p>
  </section>
  <section class="card">
    <h3>Últimos dias</h3>
    ${recent.length ? recent.map((ds) => {
      const day = S.days[ds]; const p = dayProgress(ds); const v = day.vals || {};
      return `<button class="hist" data-act="openday" data-id="${ds}">
        <b>${cap(relDate(ds))}</b>
        <span>${p.done}/${p.total} itens${Number(v.mar) ? ` · Mar ${v.mar} min` : ""}${Number(v.frases) ? ` · ${v.frases} frases` : ""}</span>
        ${day.note ? `<small>${esc(day.note)}</small>` : ""}
      </button>`;
    }).join("") : `<p class="muted">Nada registrado ainda.</p>`}
  </section>`;
}

function renderSettings() {
  const opts = [];
  for (let n = 1; n <= C.LAST_MODULE; n++) if (hasLessons(n)) opts.push(`<option value="${n}" ${n === S.cur.module ? "selected" : ""}>${stageOf(n).name} — Módulo ${n} (${lessonsOf(n).length} aulas)</option>`);
  return `
  <header class="top"><div><h1>Ajustes</h1><p>${esc(session.name)} · ${session.mode === "cloud" ? "☁️ sincronizado na nuvem" : "📱 modo local (só neste aparelho)"}</p></div></header>
  <section class="card">
    <h3>Módulo atual</h3>
    <p class="muted">Use se precisar corrigir onde você está (não apaga nada registrado).</p>
    <select data-field="module">${opts.join("")}</select>
  </section>
  <section class="card">
    <h3>Aulas por módulo</h3>
    <p class="muted">Confira no portal quantas aulas cada módulo tem e ajuste aqui. Os marcados com “estimado” ainda não foram confirmados. Aulas que você já marcou nunca são apagadas.</p>
    ${C.STAGES.map((st) => `<details ${st.n === stageOf(S.cur.module).n ? "open" : ""}><summary>${st.emoji} ${esc(st.name)} <small>· módulos ${st.from}–${st.to}</small></summary><div class="countgrid">${
      Array.from({ length: st.to - st.from + 1 }, (_, k) => { const n = st.from + k; return `<label class="${isConfirmed(n) ? "" : "est"}"><span>Módulo ${n}${isConfirmed(n) ? "" : " <i>estimado</i>"}</span><input type="number" inputmode="numeric" min="1" max="200" value="${lessonsOf(n).length}" min="0" data-field="count:${n}"></label>`; }).join("")
    }</div></details>`).join("")}
  </section>
  <section class="card">
    <h3>Backup</h3>
    <p class="muted">Baixa um arquivo com todos os seus registros.</p>
    <button class="secondary" data-act="export">Exportar meus dados</button>
    <label class="secondary filebtn">Importar backup<input type="file" accept="application/json" data-field="import" hidden></label>
  </section>
  <section class="card">
    <h3>Como funciona</h3>
    <p class="muted">Cada módulo tem várias aulas. Nas etapas 1 e 2, cada aula tem 7 passos (áudio, vídeo, linha a linha, texto + áudio, só áudio, Playlist e Anki) e só fica verde com todos feitos. O curso tem 314 aulas; ajuste a quantidade de cada módulo em “Aulas por módulo”, acima.</p>
  </section>
  <button class="secondary danger" data-act="logout">${session.mode === "cloud" ? "Sair da conta" : "Trocar de perfil"}</button>`;
}

function shell(inner) {
  const tabs = [["today", "Hoje"], ["progress", "Progresso"], ["method", "Método"], ["history", "Histórico"], ["settings", "Ajustes"]];
  return `<main>${inner}</main>
  <nav>${tabs.map(([id, lb]) => `<button class="${view === id ? "on" : ""}" data-act="tab" data-id="${id}">${ICON[id]}<span>${lb}</span></button>`).join("")}</nav>`;
}

function render() {
  if (!session || !S) return;
  const fn = { today: renderToday, progress: renderProgress, method: renderMethod, history: renderHistory, settings: renderSettings }[view];
  const keep = window.scrollY;
  const kept = [...document.querySelectorAll(".sheet textarea, .sheet input")].map((e) => e.value);
  $app.innerHTML = shell(fn());
  [...document.querySelectorAll(".sheet textarea, .sheet input")].forEach((e, i) => { if (kept[i] != null) e.value = kept[i]; });
  window.scrollTo(0, keep);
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

function renderProfiles() {
  $app.innerHTML = `<main class="center">
    <img class="logo" src="icons/logo.png" alt="" width="96" height="96">
    <h1>Diário Vergara 5.0</h1>
    <p class="muted">Quem vai estudar agora?</p>
    ${C.PROFILES.map((p, i) => `<button class="primary" data-profile="${i}">${esc(p)}</button>`).join("")}
    <p class="muted small">Modo local: os dados ficam salvos só neste aparelho. Para sincronizar, configure o Firebase (veja o README).</p>
  </main>`;
}

function renderLogin(msg = "", pickName = false) {
  $app.innerHTML = `<main class="center">
    <img class="logo" src="icons/logo.png" alt="" width="96" height="96">
    <h1>Diário Vergara 5.0</h1>
    ${pickName ? `
      <p class="muted">Primeiro acesso: quem é você?</p>
      ${C.PROFILES.map((p, i) => `<button class="primary" data-pickname="${i}">${esc(p)}</button>`).join("")}
    ` : `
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
  else if (f.startsWith("count:")) {
    const n = Number(f.slice(6));
    const want = Math.max(0, Math.min(200, Math.floor(Number(el.value) || 0)));
    let got = want;
    update((s) => { const m = ensureMod(n); got = resizeLessons(m, want); m.confirmed = true; });
    toast(got === want ? `Módulo ${n}: ${got} aulas ✅` : `Módulo ${n}: ficou com ${got} (há aulas marcadas além de ${want})`);
  }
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
