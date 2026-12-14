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
  const PLAYLIST = { id: "playlist", type: "check", label: "Ouvir a Playlist", hint: "Antes de estudar: todos os áudios já estudados, do 1º ao último, em sequência (aba Playlist)." };
  const MAR = { id: "mar", type: "minutes", label: "Mar de hoje", hint: "Áudio e legenda em inglês (nunca em português). Meta: 60 min (30 ativo + 30 passivo).", target: 60, unit: "min" };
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
// o dia de hoje acompanha o módulo atual (ao avançar ou trocar de fase, a rotina de hoje muda junto)
function syncToday(s) { const d = s.days[todayStr()]; if (d) { d.module = s.cur.module; d.stage = stageOf(s.cur.module).n; } }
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
const lessonTitle = (n, i, l) => (l && l.t) || ((C.LESSON_TITLES || {})[n] || [])[i] || `Aula ${i + 1}`;
const modsLabel = (st) => st.from === st.to ? `Módulo ${st.from}` : `Módulos ${st.from}–${st.to}`;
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

// Mar: vals.mar = total do dia; vals.marP = parte passiva (o resto é ativo)
const marOf = (v) => { const t = Number((v || {}).mar || 0), p = Math.min(t, Number((v || {}).marP || 0)); return { t, p, a: t - p }; };
function setMar(d, a, p) { a = Math.max(0, Math.floor(a) || 0); p = Math.max(0, Math.floor(p) || 0); d.vals.mar = a + p; d.vals.marP = p; }
const MAR_KINDS = [["serie", "📺", "Série/filme"], ["podcast", "🎙️", "Podcast"], ["youtube", "▶️", "YouTube"], ["news", "📰", "Notícias"], ["book", "📚", "Livro c/ áudio"]];
const MAR_SUBS = [["en", "Legenda EN"], ["none", "Sem legenda"]];
const MAR_LVLS = [[1, "1 Facilitado"], [2, "2 TED"], [3, "3 Série+leg"], [4, "4 Nativo"]];

// tempo de estudo (cronômetro): vals.tAula, vals.tAnki, vals.tMina; o Mar vai para vals.mar
const TKINDS = { aula: ["📖", "Aula", "tAula"], marA: ["🌊", "Mar ativo"], marP: ["🎧", "Mar passivo"], anki: ["🃏", "Anki", "tAnki"], mina: ["✍️", "Mineração", "tMina"] };
const studyMin = (v) => ["tAula", "tAnki", "tMina"].reduce((a, k) => a + Number((v || {})[k] || 0), 0);
const studyGoal = (mod) => stageOf(mod).n <= 2 ? 60 : 90;

// frases registradas no app (total e monolíngues = etapa 4 em diante)
function regPhrases() {
  let all = 0, mono = 0;
  for (const d of Object.values(S.days)) { const f = Number((d.vals || {}).frases || 0); all += f; if ((d.stage || 1) >= 4) mono += f; }
  return { all, mono };
}
// cards no Anki: último total informado do Painel + frases registradas depois disso
function ankiCards() {
  const r = regPhrases(), a = S.anki;
  if (!a || a.total == null) return { total: r.all, mono: r.mono, manual: false };
  return { total: Number(a.total) + Math.max(0, r.all - (a.base || 0)), mono: Number(a.mono || 0) + Math.max(0, r.mono - (a.monoBase || 0)), manual: true, date: a.date };
}

function metric(name, stage) {
  const days = Object.values(S.days);
  const inStage = days.filter((d) => d.stage === stage.n);
  const sum = (arr, k) => arr.reduce((a, d) => a + Number((d.vals || {})[k] || 0), 0);
  switch (name) {
    case "modulos": { let c = 0; for (let n = stage.from; n <= stage.to; n++) if ((S.mods[n] && S.mods[n].done) || !hasLessons(n)) c++; return c; }
    case "frases": return sum(inStage, "frases");
    case "frasesTotal": return ankiCards().total;
    case "marH": return sum(inStage, "mar") / 60;
    case "marHTotal": return sum(days, "mar") / 60;
    case "marDias": return inStage.filter((d) => Number((d.vals || {}).mar || 0) > 0).length;
  }
  return 0;
}

function streak() {
  const A = activeSet();
  let d = todayStr();
  if (!A.has(d)) d = addDays(d, -1);
  let n = 0;
  while (A.has(d)) { n++; d = addDays(d, -1); }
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
function update(fn) {
  const before = snap();
  fn(S); persist(); render();
  reward(before, snap());
}

/* ───────────────────────── nuvem (Firebase) ───────────────────────── */
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
async function initCloud(cfg) {
  const [appM, authM, fsM] = await Promise.all([
    import(FB + "firebase-app.js"), import(FB + "firebase-auth.js"), import(FB + "firebase-firestore.js"),
  ]);
  const app = appM.initializeApp(cfg);
  const auth = authM.getAuth(app);
  const db = fsM.initializeFirestore(app, { localCache: fsM.persistentLocalCache({ tabManager: fsM.persistentMultipleTabManager() }) });
  let unsub = null, unsubS = null;
  const shRef = fsM.doc(db, "shared", "app");
  return {
    auth,
    onAuth: (cb) => authM.onAuthStateChanged(auth, cb),
    signIn: (e, p) => authM.signInWithEmailAndPassword(auth, e, p),
    signUp: (e, p) => authM.createUserWithEmailAndPassword(auth, e, p),
    signOut: () => { if (unsub) unsub(); if (unsubS) unsubS(); unsub = unsubS = null; return authM.signOut(auth); },
    saveShared: (data) => fsM.setDoc(shRef, JSON.parse(JSON.stringify(data))),
    watchShared: (cb, onErr) => {
      if (unsubS) unsubS();
      unsubS = fsM.onSnapshot(shRef, (snap) => { if (!snap.metadata.hasPendingWrites) cb(snap.exists() ? snap.data() : null); }, (e) => { unsubS = null; onErr(e); });
    },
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
  } else if (kind === "shstep") {
    const v = shVid(s, shOpen), d = todayStr();
    v.steps ||= {}; v.steps[d] ||= {}; v.steps[d][row.dataset.id] = val;
  } else if (kind === "quiz") {
    const m = ensureMod(s.cur.module);
    m.quiz = val ? (m.quiz || today) : null;
  }
}

const gateGoals = (st) => (C.GOALS[st.n] || []).filter((g) => g.m !== "modulos" && !g.ref);
const goalOk = (g, st) => metric(g.m, st) >= g.t * 0.98;

function advance(force = false) {
  const cur = S.cur.module;
  const stage = stageOf(cur);
  if (!force && cur === stage.to && cur !== C.LAST_MODULE && gateGoals(stage).some((g) => !goalOk(g, stage))) {
    gate = stage.n; render(); return;   // mostra o que falta antes de trocar de fase
  }
  const quizMissing = hasLessons(cur) && !(S.mods[cur] || {}).quiz;
  advancing = true;
  update((s) => {
    const m = ensureMod(cur);
    m.done = todayStr();
    for (const l of m.lessons) l.done ||= todayStr();
    let nx = Math.min(C.LAST_MODULE, cur + 1);
    while (nx < C.LAST_MODULE && !hasLessons(nx)) { ensureMod(nx).done = todayStr(); nx++; }
    s.cur.module = nx;
    syncToday(s);
  });
  advancing = false;
  buzz([20, 40, 20]);
  const next = stageOf(S.cur.module);
  if (next.n !== stage.n || celebrate) { /* a tela de comemoração já apareceu */ }
  else if (cur === C.LAST_MODULE) { toast("Último módulo concluído! 🎉"); burst(); }
  else { toast(`🏁 Módulo ${cur} concluído! +${XPV.module} XP${quizMissing ? " · Não esqueça o questionário no portal 😉" : ""}`); burst(["#fbbf24", stage.color, "#34d399", "#ffffff"]); }
  window.scrollTo(0, 0);
}

/* ───────────────────────── ações (cliques em botões) ───────────────────────── */
function act(name, el) {
  const id = el.dataset.id, i = Number(el.dataset.i);
  switch (name) {
    case "tab": view = id; reading = ""; settingsSub = ""; shOpen = ""; ytEdit = ""; if (id === "today") viewDate = todayStr(); render(); window.scrollTo(0, 0); break;
    case "mtab": methodTab = id; render(); break;
    case "read": reading = id; render(); window.scrollTo(0, 0); break;
    case "sub": settingsSub = id; ytEdit = ""; render(); window.scrollTo(0, 0); break;
    case "shopen": shOpen = id; render(); window.scrollTo(0, 0); break;
    case "shclose": shOpen = ""; render(); window.scrollTo(0, 0); break;
    case "shmanage": view = "settings"; settingsSub = "videos"; shOpen = ""; render(); window.scrollTo(0, 0); break;
    case "shadj": shAdj = !shAdj; render(); break;
    case "shadd": update((s) => { const sh = (s.shadow ||= {}); sh.days ||= {}; const d = todayStr(); sh.days[d] = Math.max(0, Number(sh.days[d] || 0) + Number(el.dataset.n) * 60); }); checkShadowBadges(); buzz(8); break;
    case "shmaster": {
      let on = false;
      update((s) => { const v = shVid(s, shOpen); v.mastered = v.mastered ? null : todayStr(); on = !!v.mastered; });
      if (on) { burst(["#fbbf24", "#f97316", "#ec4899", "#ffffff"]); toast("🏆 Vídeo dominado! Escolha o próximo."); }
      checkShadowBadges(); break;
    }
    case "ytadd": addVideos(); break;
    case "ytmove": setShared((sh) => { const k = sh.videos.findIndex((v) => v.id === id), j = k + Number(el.dataset.n); if (k >= 0 && j >= 0 && j < sh.videos.length) { const [v] = sh.videos.splice(k, 1); sh.videos.splice(j, 0, v); } }); break;
    case "ytedit": ytEdit = id; ytDelArm = false; render(); break;
    case "ytclose": ytEdit = ""; render(); break;
    case "ytsave": {
      const t = (document.getElementById("ye-title") || {}).value, l = (document.getElementById("ye-level") || {}).value;
      const vid = ytEdit; ytEdit = "";
      setShared((sh) => { const v = sh.videos.find((x) => x.id === vid); if (v) { v.title = String(t || "").trim(); v.level = l || ""; } });
      toast("Vídeo atualizado ✅"); break;
    }
    case "ytdel":
      if (!ytDelArm) { ytDelArm = true; el.textContent = "Toque de novo para remover"; el.classList.add("armed"); break; }
      { const vid = ytEdit; ytEdit = ""; ytDelArm = false; setShared((sh) => { sh.videos = sh.videos.filter((x) => x.id !== vid); }); toast("Vídeo removido"); }
      break;
    case "drivesetup": view = "settings"; settingsSub = "drive"; render(); window.scrollTo(0, 0); break;
    case "drivesave": saveDrive(); break;
    case "pscan": driveTried = ""; scanDrive(); break;
    case "fopen": openFolders.has(id) ? openFolders.delete(id) : openFolders.add(id); render(); break;
    case "pfolder": { const f = playables().find((x) => x.id === id); if (f) playList(queueOf([f]), 0, "folder"); break; }   // aula inteira, sem parar
    case "ptrack": { const f = playables().find((x) => x.id === id); if (f && f.files[i]) playList(queueOf([{ ...f, files: [f.files[i]] }]), 0, "one"); break; }   // só esta frase
    case "pgroup": { const fs = playables().filter((f) => f.path.length > 1 && f.path[0] === id); if (fs.length) playList(queueOf(fs), 0, "module"); break; }   // módulo inteiro, aula após aula
    case "pmine": { const L = queueOf(dayList()); if (L.length) playList(L, 0, "mine"); break; }
    case "presume": { const L = queueOf(dayList()); if (L.length) playList(L, Math.max(0, resumeAt(L)), "mine"); break; }
    case "plqmode": setPlq({ mode: id }); buzz(8); break;
    case "ptoggle": if (audioEl.paused) { const p = audioEl.play(); if (p && p.catch) p.catch(() => {}); } else audioEl.pause(); break;
    case "pprev": prevTrack(); break;
    case "pnext": nextTrack(false); break;
    case "pback": audioEl.currentTime = Math.max(0, audioEl.currentTime - 5); break;
    case "pfwd": audioEl.currentTime = Math.min(audioEl.duration || 0, audioEl.currentTime + 5); break;
    case "pstop": stopAudio(); break;
    case "prep": Q.rep = !Q.rep; render(); toast(Q.rep ? "🔁 Repetindo sem parar" : "Repetição desligada"); break;
    case "peek": peek = peek === id ? "" : id; render(); break;
    case "tip": showTip = !showTip; render(); break;
    case "tipok": try { localStorage.setItem(TIP_KEY, "1"); } catch {} showTip = false; render(); break;
    case "celebok": celebrate = null; render(); break;
    case "badge": badgeOpen = id; render(); break;
    case "bar": barSel = barSel === id ? "" : id; render(); break;
    case "allbadges": allBadges = !allBadges; render(); break;
    case "cnt": setCount(Number(id), lessonsOf(Number(id)).length + Number(el.dataset.n)); buzz(8); break;
    case "add": update((s) => {
      const d = ensureDay(viewDate), n = Number(el.dataset.n);
      if (id === "marA" || id === "marP") { const m = marOf(d.vals); id === "marA" ? setMar(d, m.a + n, m.p) : setMar(d, m.a, m.p + n); }
      else d.vals[id] = Math.max(0, Number(d.vals[id] || 0) + n);
    }); buzz(8); break;
    case "date": viewDate = addDays(viewDate, Number(el.dataset.n)); if (viewDate > todayStr()) viewDate = todayStr(); render(); break;
    case "open": update((s) => { const L = ensureMod(s.cur.module).lessons[i]; L.open = !isOpen(s.cur.module, i); }); break;
    case "edit": editing = S.cur.module; ensureMod(editing); render(); break;
    case "closeedit": editing = null; render(); break;
    case "saveedit": saveEdit(); break;
    case "addlesson": update((s) => { ensureMod(s.cur.module).lessons.push({ t: "", done: null, kind: "aula", sub: {} }); }); break;
    case "cal": { const [y, m] = calMonth.split("-").map(Number); const d = new Date(y, m - 1 + Number(el.dataset.n), 1); calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); break; }
    case "openday": viewDate = id; view = "today"; render(); window.scrollTo(0, 0); break;
    case "gatestay": {
      const n = gate; gate = null;
      update((s) => { const m = ensureMod(s.cur.module); m.done ||= todayStr(); for (const l of m.lessons) l.done ||= todayStr(); });
      const st = C.STAGES.find((x) => x.n === n);
      toast(`✅ Módulo concluído. Siga na fase ${st ? st.name : ""}; quando cumprir as metas, deslize de novo para avançar.`);
      break;
    }
    case "gatego": gate = null; advance(true); break;
    case "gateclose": gate = null; render(); break;
    case "martag": update((s) => {
      const d = ensureDay(viewDate); const mi = (d.marInfo ||= {});
      const [k, v] = id.split(":");
      if (k === "kind") { const set = new Set(mi.kinds || []); set.has(v) ? set.delete(v) : set.add(v); mi.kinds = [...set]; }
      else if (k === "sub") mi.sub = mi.sub === v ? "" : v;
      else if (k === "lvl") mi.lvl = mi.lvl === Number(v) ? 0 : Number(v);
    }); buzz(6); break;
    case "tkind":
      if (S.timer && S.timer.kind !== id) { stopTimer(id); }
      else if (!S.timer) { timerKind = id; render(); }
      buzz(6); break;
    case "timer": if (S.timer) stopTimer(); else { update((s) => { s.timer = { start: Date.now(), kind: timerKind }; }); buzz(15); } break;
    case "tadj": timerAdj = !timerAdj; render(); break;
    case "listen": update((s) => { (s.listen ||= {})[todayStr().slice(0, 7)] = Number(id); }); toast("🎧 Autoavaliação registrada. Obrigado!"); break;
    case "listenskip": update((s) => { s.listenSkip = todayStr().slice(0, 7); }); break;
    case "export": exportData(); break;
    case "logout": logout(); break;
  }
}

function stopTimer(nextKind) {
  const t = S.timer;
  let m = Math.round((Date.now() - t.start) / 60000);
  const capped = m > 180; if (capped) m = 180;
  update((s) => {
    if (m >= 1) {
      const d = ensureDay(todayStr());
      if (t.kind === "marA" || t.kind === "marP") { const x = marOf(d.vals); t.kind === "marA" ? setMar(d, x.a + m, x.p) : setMar(d, x.a, x.p + m); }
      else { const k = TKINDS[t.kind][2]; d.vals[k] = Number(d.vals[k] || 0) + m; }
    }
    s.timer = nextKind ? { start: Date.now(), kind: nextKind } : null;
  });
  if (nextKind) timerKind = nextKind;
  buzz(15);
  if (m < 1) toast("Menos de 1 minuto: nada registrado.");
  else toast(capped ? "O cronômetro ficou ligado muito tempo: registrei 3 h. Ajuste se precisar." : `⏱️ ${m} min de ${TKINDS[t.kind][1]} registrados`);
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
  stopAudio(); shOpen = ""; closeDock(); driveTree = null; driveTried = ""; try { driveTree = JSON.parse(localStorage.getItem(TREE_LS)) || null; } catch {}
  session = null; S = null; view = "today"; reading = ""; settingsSub = ""; celebrate = null; badgeOpen = ""; lastView = "";
  if (cloud) renderLogin(); else renderProfiles();
}

/* ───────────────────────── gamificação ─────────────────────────
   Tudo é calculado a partir dos registros (aulas, passos, rotina). Nada novo é salvo. */
const XPV = { step: 10, lesson: 40, lessonPlain: 80, module: 150, phase: 500, check: 15, minute: 1, phrase: 3, fullDay: 25, questWork: 20, questStudy: 10, chest: 50, week: 100, quiz: 30 };
const PACE = 2;   // o método recomenda 1–2 partes por dia: a partir da 3ª aula no mesmo dia, o XP da aula cai pela metade
const TITLES = [["Beginner", "🌱"], ["Curious Mind", "🔎"], ["Good Listener", "🎧"], ["Explorer", "🧭"], ["Bookworm", "📖"], ["Sentence Miner", "⛏️"], ["Deep Diver", "🤿"], ["Wave Rider", "🏄"], ["Navigator", "⛵"], ["Storyteller", "🗣️"], ["Trailblazer", "🗺️"], ["Globetrotter", "🌍"], ["Anki Master", "🃏"], ["Golden Ear", "👂"], ["Almost Native", "🦅"], ["Fluent Speaker", "🏆"], ["Legend", "👑"]];
const xpAt = (L) => 100 * L * (L - 1);
function levelOf(xp) {
  let L = 1; while (xp >= xpAt(L + 1)) L++;
  const t = TITLES[Math.min(L, TITLES.length) - 1], nt = TITLES[Math.min(L + 1, TITLES.length) - 1];
  return { L, title: t[0], emoji: t[1], next: nt, cur: xp - xpAt(L), need: xpAt(L + 1) - xpAt(L), toNext: xpAt(L + 1) - xp };
}
const fmtInt = (n) => Math.round(n).toLocaleString("pt-BR");

// dias com algum estudo: rotina, passos ou aulas
function activeSet() {
  const s = new Set();
  for (const [d, day] of Object.entries(S.days)) if (dayActive(day)) s.add(d);
  for (const m of Object.values(S.mods)) { if (m.quiz) s.add(m.quiz); for (const l of m.lessons || []) { if (l.done) s.add(l.done); for (const v of Object.values(l.sub || {})) if (v) s.add(v); } }
  return s;
}
function runsOf(set) {
  const ds = [...set].sort(); let best = 0, run = 0, prev = null;
  for (const d of ds) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}
const weekStart = (d) => addDays(d, -parseDate(d).getDay());

function quests(d, g) {
  const day = S.days[d];
  const mod = day && day.module ? day.module : S.cur.module;
  const text = textStage(mod);
  const u = g.units[d] || 0;
  const items = day ? dailyItemsForDay(day) : dailyItems(S.cur.module);
  const dd = day ? items.filter((i) => itemDone(i, day)).length : 0;
  const list = [
    text ? { id: "work", e: "🎯", label: "Faça 3 passos de aula", v: Math.min(u, 3), t: 3, xp: XPV.questWork }
         : { id: "work", e: "🎓", label: "Conclua 1 aula", v: Math.min(Math.floor(u / 3), 1), t: 1, xp: XPV.questWork },
    { id: "routine", e: "✅", label: "Complete a rotina do dia", v: dd, t: items.length, xp: XPV.fullDay },
    { id: "study", e: "🔥", label: "Estude hoje e mantenha a sequência", v: g.active.has(d) ? 1 : 0, t: 1, xp: XPV.questStudy },
  ];
  list.forEach((x) => { x.done = x.t > 0 && x.v >= x.t; });
  return { list, all: list.every((x) => x.done) };
}

function game() {
  const g = { xp: 0, byDay: {}, steps: 0, lessons: 0, mods: 0, phases: [], fullDays: 0, notes: 0, phrases: 0, marMin: 0, marP: 0, units: {}, totalLessons: 0,
    lessonDay: {}, quizzes: 0, kinds: {}, noSubMin: 0, studyMin: 0, rhythmMods: 0 };
  const add = (d, v) => { if (!v) return; g.xp += v; if (d) g.byDay[d] = (g.byDay[d] || 0) + v; };
  const unit = (d, v) => { if (d) g.units[d] = (g.units[d] || 0) + v; };
  for (let n = 1; n <= C.LAST_MODULE; n++) g.totalLessons += lessonsOf(n).length;
  for (const [k, m] of Object.entries(S.mods)) {
    const n = Number(k), L = m.lessons || [];
    const text = textStage(n), steps = text ? subSteps(n) : [];
    const perDay = {};
    for (const l of L) {
      let full = 0;
      if (text) {
        for (const st of steps) { const d = (l.sub || {})[st.id] || l.done; if (d) { add(d, XPV.step); g.steps++; unit(d, 1); } }
        if (l.done) full = XPV.lesson;
      } else if (l.done) { full = XPV.lessonPlain; unit(l.done, 3); }
      if (l.done) {
        g.lessons++;
        const c = (g.lessonDay[l.done] = (g.lessonDay[l.done] || 0) + 1);
        perDay[l.done] = (perDay[l.done] || 0) + 1;
        add(l.done, c > PACE ? full / 2 : full);
      }
    }
    if (m.done && L.length) { add(m.done, XPV.module); g.mods++; }
    if (m.quiz && L.length) { add(m.quiz, XPV.quiz); g.quizzes++; }
    if (text && m.done && L.length >= 2 && L.every(lessonDone) && Object.values(perDay).every((c) => c <= PACE)) g.rhythmMods++;
  }
  for (const st of C.STAGES) {
    let last = null, ok = true, any = false;
    for (let n = st.from; n <= st.to; n++) {
      if (!lessonsOf(n).length) continue;
      any = true; const m = S.mods[n];
      if (!m || !m.done) { ok = false; break; }
      if (!last || m.done > last) last = m.done;
    }
    if (any && ok) { g.phases.push(st.n); add(last, XPV.phase); }
  }
  for (const [d, day] of Object.entries(S.days)) {
    const ch = day.checks || {}, vals = day.vals || {};
    const items = dailyItemsForDay({ ...day, checks: ch, vals });
    for (const it of items) if (it.type === "check" && ch[it.id]) add(d, XPV.check);
    const mar = Number(vals.mar || 0), fr = Number(vals.frases || 0), sm = studyMin(vals);
    add(d, Math.min(mar, 300) * XPV.minute); add(d, fr * XPV.phrase); add(d, Math.min(sm, 300) * XPV.minute);
    g.marMin += mar; g.marP += marOf(vals).p; g.phrases += fr; g.studyMin += sm;
    const mi = day.marInfo || {};
    if (mar > 0) { for (const k of mi.kinds || []) g.kinds[k] = (g.kinds[k] || 0) + 1; if (mi.sub === "none") g.noSubMin += mar; }
    if (dayActive(day) && items.length && items.every((i) => itemDone(i, { checks: ch, vals }))) { add(d, XPV.fullDay); g.fullDays++; }
    if (day.note && day.note.trim()) g.notes++;
  }
  g.active = activeSet();
  for (const d of g.active) {
    const q = quests(d, g);
    for (const x of q.list) if (x.done && x.id !== "routine") add(d, x.xp);
    if (q.all) add(d, XPV.chest);
  }
  const weeks = {};
  for (const d of g.active) (weeks[weekStart(d)] ||= []).push(d);
  for (const ds of Object.values(weeks)) if (ds.length >= 5) { ds.sort(); add(ds[4], XPV.week); }
  g.best = runsOf(g.active);
  g.slowRun = runsOf(new Set(Object.keys(g.lessonDay).filter((d) => g.lessonDay[d] <= PACE)));
  g.cards = ankiCards();
  g.listenMax = Math.max(0, ...Object.values(S.listen || {}).map(Number));
  g.level = levelOf(g.xp);
  return g;
}

// tier: 1 bronze · 2 prata · 3 ouro · 4 diamante
const BADGES = [
  { id: "step1", e: "👣", name: "Primeiro passo", desc: "Marque o primeiro passo de uma aula", tier: 1, v: (g) => g.steps + g.lessons, t: 1 },
  { id: "l1", e: "🎓", name: "Primeira aula", desc: "Conclua 1 aula", tier: 1, v: (g) => g.lessons, t: 1 },
  { id: "l10", e: "📚", name: "Estante cheia", desc: "Conclua 10 aulas", tier: 2, v: (g) => g.lessons, t: 10 },
  { id: "l50", e: "🏛️", name: "Biblioteca", desc: "Conclua 50 aulas", tier: 3, v: (g) => g.lessons, t: 50 },
  { id: "l100", e: "💯", name: "Centenário", desc: "Conclua 100 aulas", tier: 3, v: (g) => g.lessons, t: 100 },
  { id: "lall", e: "👑", name: "Curso completo", desc: "Conclua todas as aulas do curso", tier: 4, v: (g) => g.lessons, t: (g) => g.totalLessons },
  { id: "m1", e: "🧩", name: "Primeiro módulo", desc: "Conclua 1 módulo", tier: 1, v: (g) => g.mods, t: 1 },
  { id: "ph1", e: "🧱", name: "Fundação concluída", desc: "Termine a fase Fundação", tier: 3, v: (g) => +g.phases.includes(1), t: 1 },
  { id: "ph2", e: "⛏️", name: "Mineração concluída", desc: "Termine a fase Mineração", tier: 3, v: (g) => +g.phases.includes(2), t: 1 },
  { id: "ph3", e: "🌊", name: "Mar concluído", desc: "Termine a fase Mar", tier: 3, v: (g) => +g.phases.includes(3), t: 1 },
  { id: "ph4", e: "🔄", name: "Transição concluída", desc: "Termine a fase Transição", tier: 4, v: (g) => +g.phases.includes(4), t: 1 },
  { id: "ph5", e: "🎯", name: "Monolíngue", desc: "Termine a fase Monolíngue", tier: 4, v: (g) => +g.phases.includes(5), t: 1 },
  { id: "ph6", e: "🗣️", name: "Escrita e Fala", desc: "Termine a fase Escrita e Fala", tier: 4, v: (g) => +g.phases.includes(6), t: 1 },
  { id: "slow7", e: "🐢", name: "Devagar e sempre", desc: "7 dias seguidos com 1 ou 2 aulas por dia", tier: 1, v: (g) => g.slowRun, t: 7 },
  { id: "rhythm", e: "🎼", name: "Ritmo do método", desc: "Estude um texto inteiro parte a parte, sem passar de 2 aulas em nenhum dia", tier: 3, v: (g) => g.rhythmMods, t: 1 },
  { id: "quiz10", e: "📋", name: "Autoavaliação em dia", desc: "Marque o questionário em 10 módulos", tier: 2, v: (g) => g.quizzes, t: 10 },
  { id: "s3", e: "🔥", name: "Em chamas", desc: "Estude 3 dias seguidos", tier: 1, v: (g) => g.best, t: 3 },
  { id: "s7", e: "⚡", name: "Semana perfeita", desc: "Estude 7 dias seguidos", tier: 2, v: (g) => g.best, t: 7 },
  { id: "s30", e: "🌟", name: "Hábito de ferro", desc: "Estude 30 dias seguidos", tier: 3, v: (g) => g.best, t: 30 },
  { id: "s100", e: "💎", name: "Imparável", desc: "Estude 100 dias seguidos", tier: 4, v: (g) => g.best, t: 100 },
  { id: "d1", e: "✅", name: "Dia completo", desc: "Complete toda a rotina de um dia", tier: 1, v: (g) => g.fullDays, t: 1 },
  { id: "d10", e: "🗓️", name: "Disciplina", desc: "Complete a rotina em 10 dias", tier: 2, v: (g) => g.fullDays, t: 10 },
  { id: "d50", e: "🏅", name: "Constância", desc: "Complete a rotina em 50 dias", tier: 3, v: (g) => g.fullDays, t: 50 },
  { id: "f100", e: "🃏", name: "Colecionador", desc: "Chegue a 100 frases no Anki", tier: 1, v: (g) => g.cards.total, t: 100 },
  { id: "f680", e: "🧠", name: "Base sólida", desc: "Chegue a 680 frases no Anki (meta da Fundação)", tier: 2, v: (g) => g.cards.total, t: 680 },
  { id: "f2000", e: "🗃️", name: "Baú de frases", desc: "Chegue a 2.000 frases no Anki", tier: 3, v: (g) => g.cards.total, t: 2000 },
  { id: "mar1", e: "🐚", name: "Primeiro mergulho", desc: "1 hora de Mar", tier: 1, v: (g) => g.marMin / 60, t: 1 },
  { id: "mar10", e: "🐠", name: "Peixe na água", desc: "10 horas de Mar", tier: 2, v: (g) => g.marMin / 60, t: 10 },
  { id: "mar100", e: "🐋", name: "Baleia", desc: "100 horas de Mar", tier: 3, v: (g) => g.marMin / 60, t: 100 },
  { id: "nosub", e: "🎧", name: "Sem rodinhas", desc: "Primeira hora de Mar sem legenda", tier: 2, v: (g) => g.noSubMin / 60, t: 1 },
  { id: "explorer", e: "🌍", name: "Explorador", desc: "Faça Mar com 4 tipos de conteúdo", tier: 2, v: (g) => Object.keys(g.kinds).length, t: 4 },
  { id: "listen3", e: "🎖️", name: "Listening nível 3", desc: "Autoavaliação: entendo bem, até sem legenda", tier: 4, v: (g) => g.listenMax >= 3 ? 1 : 0, t: 1 },
  { id: "n5", e: "✍️", name: "Diário de bordo", desc: "Escreva 5 anotações do dia", tier: 1, v: (g) => g.notes, t: 5 },
];
function badgeList(g) {
  return BADGES.map((b) => {
    const t = typeof b.t === "function" ? b.t(g) : b.t;
    const v = b.v(g);
    return { ...b, t, v, got: t > 0 && v >= t, pct: t ? Math.min(100, (v / t) * 100) : 0 };
  });
}

/* ───────────────────────── ilustrações das fases ───────────────────────── */
const SCENES = {
  1: `<rect class="a0" width="160" height="100"/><circle class="acc" cx="128" cy="24" r="11"/>
    <path class="a1" d="M0 78Q40 66 80 76T160 72V100H0z"/><rect class="a2" y="86" width="160" height="14"/>
    <rect class="a3" x="34" y="72" width="22" height="12" rx="2.5"/><rect class="a4" x="58" y="72" width="22" height="12" rx="2.5"/><rect class="a3" x="82" y="72" width="22" height="12" rx="2.5"/><rect class="a4" x="106" y="72" width="22" height="12" rx="2.5"/>
    <rect class="a4" x="46" y="58" width="22" height="12" rx="2.5"/><rect class="a3" x="70" y="58" width="22" height="12" rx="2.5"/><rect class="a4" x="94" y="58" width="22" height="12" rx="2.5"/>
    <rect class="a3" x="58" y="44" width="22" height="12" rx="2.5"/><rect class="a4" x="82" y="44" width="22" height="12" rx="2.5"/>
    <path class="a4s" d="M81 44V22"/><path class="acc" d="M81 22h14l-4 5 4 5H81z"/>
    <path class="a3" d="M18 86c0-8 4-12 10-13-1 6-4 10-10 13zM18 86c0-6-3-9-8-10 1 5 3 8 8 10z"/><path class="a3" d="M146 86c0-7 3-10 8-11-1 5-3 8-8 11z"/>`,
  2: `<rect class="a0" width="160" height="100"/><circle class="acc" cx="30" cy="20" r="8"/>
    <path class="a1" d="M0 82L28 44L50 66L78 30L108 64L132 40L160 70V100H0z"/>
    <path class="a2" d="M0 100V86L40 58L74 88L112 66L160 90V100z"/>
    <path class="a4" d="M64 100V88a13 13 0 0 1 26 0V100z"/><path class="a3" d="M70 100V89a7 7 0 0 1 14 0V100z"/>
    <path class="acc" d="M36 72l5-6 5 6-5 7z"/><path class="acc" d="M118 80l4-5 4 5-4 6z"/><path class="wht" d="M100 52l3-4 3 4-3 5z"/><path class="acc" d="M136 62l3-4 3 4-3 5z"/>
    <path class="wht" d="M46 60l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/><path class="wht" d="M128 70l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/>`,
  3: `<rect class="a0" width="160" height="100"/><circle class="acc" cx="116" cy="32" r="15"/>
    <path class="a4s" d="M24 24q4-4 8 0q4-4 8 0M46 15q3-3 6 0q3-3 6 0"/>
    <path class="a1" d="M0 62Q20 54 40 62T80 62T120 62T160 62V100H0z"/>
    <path class="a4" d="M38 60h32l-6 8H44z"/><path class="wht" d="M55 28v29h15z"/><path class="a4s" d="M54 26v34"/>
    <path class="a2" d="M0 74Q20 66 40 74T80 74T120 74T160 74V100H0z"/>
    <path class="a3" d="M0 86Q20 78 40 86T80 86T120 86T160 86V100H0z"/>`,
  4: `<rect class="a0" width="160" height="100"/><circle class="acc" cx="80" cy="24" r="10"/>
    <rect class="a1" y="82" width="160" height="18"/>
    <path class="a2" d="M0 100V58q22-5 42 3l6 39z"/><path class="a2" d="M160 100V52q-22-5-42 5l-6 43z"/>
    <path class="a4s" d="M42 61L118 57M42 61V42M118 57V38M42 42Q80 66 118 38M62 50v10M80 53v6M98 49v9"/>
    <path class="a4s" d="M16 58V38M144 52V32"/>
    <rect fill="#16a34a" x="16" y="38" width="16" height="11" rx="1.5"/><path fill="#facc15" d="M24 39.5l6 4-6 4-6-4z"/><circle fill="#1d4ed8" cx="24" cy="43.5" r="2"/>
    <rect fill="#ffffff" x="128" y="32" width="16" height="11" rx="1.5"/><path stroke="#dc2626" stroke-width="1.4" d="M128 34.2h16M128 37.5h16M128 40.8h16"/><rect fill="#1e3a8a" x="128" y="32" width="7" height="5.5" rx="1"/>`,
  5: `<rect class="a0" width="160" height="100"/>
    <circle class="wht" cx="20" cy="16" r="1.6"/><circle class="wht" cx="42" cy="30" r="1.1"/><circle class="wht" cx="128" cy="14" r="1.6"/><circle class="wht" cx="148" cy="30" r="1.1"/><circle class="wht" cx="104" cy="10" r="1.1"/>
    <path class="a2" d="M0 100L34 58L64 100z"/><path class="a2" d="M96 100L134 52L160 78V100z"/>
    <path class="a3" d="M24 100L80 26L136 100z"/><path class="wht" d="M80 26L93 43L87 40L80 47L73 40L67 43z"/>
    <path class="a4s" d="M80 26V8"/><path class="acc" d="M80 8h15l-4 4.5 4 4.5H80z"/><rect class="a1" y="92" width="160" height="8"/>`,
  6: `<rect class="a0" width="160" height="100"/>
    <rect class="a2" x="22" y="22" width="70" height="40" rx="14"/><path class="a2" d="M36 58l-6 14 18-12z"/>
    <rect class="a3" x="70" y="44" width="68" height="36" rx="14"/><path class="a3" d="M124 76l8 12-18-10z"/>
    <path class="a4s" d="M36 36h42M36 46h28M84 56h40M84 66h24"/><circle class="acc" cx="136" cy="22" r="7"/>`,
};
const art = (n, cls = "") => `<svg class="art ${cls}" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENES[n] || SCENES[1]}</svg>`;

/* ───────────────────────── recompensas e microinterações ───────────────────────── */
let lastPt = { x: innerWidth / 2, y: innerHeight / 2 };
let celebrated = new Set();   // medalhas já comemoradas nesta sessão
let levelSeen = 1;
let advancing = false;   // a mudança de fase veio do "deslize para concluir"

function snap() {
  const g = game();
  return { g, xp: g.xp, L: g.level.L, stage: stageOf(S.cur.module).n, badges: badgeList(g).filter((b) => b.got).map((b) => b.id), chest: quests(todayStr(), g).all, lessons: g.lessons, todayL: g.lessonDay[todayStr()] || 0 };
}
function resetRewards() { const s = snap(); celebrated = new Set(s.badges); levelSeen = s.L; }

function floatXP(text, x = lastPt.x, y = lastPt.y) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const f = document.createElement("div");
  f.className = "xpfloat"; f.textContent = text;
  f.style.left = Math.max(40, Math.min(innerWidth - 40, x)) + "px"; f.style.top = y - 18 + "px";
  document.body.appendChild(f); setTimeout(() => f.remove(), 1200);
}
function sparkAt(x, y, colors = ["#fbbf24", "#34d399", "#60a5fa", "#f472b6"]) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (let i = 0; i < 14; i++) {
    const s = document.createElement("i");
    const a = (Math.PI * 2 * i) / 14, r = 28 + Math.random() * 26;
    s.className = "spark"; s.style.background = colors[i % colors.length];
    s.style.left = x + "px"; s.style.top = y + "px";
    s.style.setProperty("--dx", Math.cos(a) * r + "px"); s.style.setProperty("--dy", Math.sin(a) * r + "px");
    document.body.appendChild(s); setTimeout(() => s.remove(), 700);
  }
}

function reward(a, b) {
  const gained = b.xp - a.xp;
  if (gained > 0) floatXP(`+${fmtInt(gained)} XP`);
  if (b.lessons > a.lessons) sparkAt(lastPt.x, lastPt.y);
  const phase = advancing && b.stage > a.stage ? b.stage : 0;
  const level = b.L > levelSeen ? b.L : 0;
  const badges = b.badges.filter((id) => !celebrated.has(id));
  badges.forEach((id) => celebrated.add(id));
  if (level) levelSeen = b.L;
  if (phase || level || badges.length) {
    celebrate = { phase, level, badges };
    render();
    const st = stageOf(S.cur.module);
    burst(phase ? [st.color, PH[st.n].ink, st.color2, "#fbbf24", "#ffffff"] : ["#fbbf24", "#f59e0b", st.color, "#ffffff", "#34d399"]);
    buzz([20, 40, 20, 40, 30]);
  } else if (a.todayL <= PACE && b.todayL > PACE && !advancing) {
    toast("🐢 O método recomenda 1–2 partes por dia. Bom estudo, mas sem pressa! 🙂");
  } else if (b.chest && !a.chest) {
    toast("🎁 Baú do dia aberto! +50 XP"); buzz([15, 30, 15]);
  }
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
const ICON = { today: ic("today"), playlist: ic("playlist"), shadow: ic("mic"), progress: ic("progress"), method: ic("method"), history: ic("history"), settings: ic("settings") };

// Cor de texto de cada fase (contraste AA sobre branco) e a versão clara para o modo escuro.
const PH = {
  1: { ink: "#0F766E", inkD: "#2DD4BF", icon: "layers" },
  2: { ink: "#B45309", inkD: "#FBBF24", icon: "pickaxe" },
  3: { ink: "#1D4ED8", inkD: "#60A5FA", icon: "waves" },
  4: { ink: "#6D28D9", inkD: "#A78BFA", icon: "transit" },
  5: { ink: "#BE185D", inkD: "#F472B6", icon: "target" },
  6: { ink: "#4D7C0F", inkD: "#A3E635", icon: "mic" },
};
const tint = (st) => `--c1:${st.color};--c2:${st.color2};--ph-l:${PH[st.n].ink};--ph-d:${PH[st.n].inkD}`;
const phIcon = (st, cls = "") => ic(PH[st.n].icon, cls);

const STEP_UI = {
  audio: { short: "Áudio", e: "🎧", g: 0 },
  video: { short: "Videoaula", e: "🎬", g: 0 },
  linha: { short: "Desvendar", e: "🔍", g: 1 },
  texto_audio: { short: "Praticar", e: "📖", g: 1 },
  so_audio: { short: "Dominar", e: "👂", g: 1 },
  playlist_add: { short: "Playlist", e: "🎵", g: 2 },
  anki_frases: { short: "Anki", e: "🃏", g: 2 },
};
const STEP_GROUPS = ["Antes da aula", "Método", "Registrar"];
const DAILY_EMOJI = { anki: "🃏", playlist: "🎵", mar: "🌊", frases: "✍️", output: "🧠", fala: "🗣️" };
const TIER = ["", "bronze", "prata", "ouro", "diamante"];

/* estado só de interface (não vai para os dados) */
let showTip = false;      // dica de como marcar aberta pelo botão ?
let peek = "";            // passo com a dica aberta (ⓘ)
let methodTab = "course"; // aba Método: "course" | "method"
let reading = "";         // texto aberto na tela de leitura
let settingsSub = "";     // subtela dos Ajustes
let celebrate = null;     // { phase, level, badges } — tela de comemoração
let badgeOpen = "";       // medalha aberta na folha de detalhes
let barSel = "";          // dia selecionado no gráfico de XP
let allBadges = false;    // mostrar todas as medalhas
let lastView = "";
let G = null;             // números do jogo calculados no último render
let gate = null;          // fase com metas pendentes (aviso antes de trocar de fase)
let timerKind = "aula";   // o que o cronômetro vai contar
let timerAdj = false;     // mostrar ajuste manual do tempo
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

function ring(pct, label, sub, key = "", cls = "") {
  const r = 34, c = 2 * Math.PI * r, p = clamp(pct), f = from(key, p);
  const off = (x) => (c * (1 - x / 100)).toFixed(2);
  const pop = f < 100 && p >= 100 ? "pop" : "";
  return `<div class="ring ${cls} ${p >= 100 ? "full" : ""} ${pop}"><svg viewBox="0 0 80 80" aria-hidden="true"><circle class="rt" cx="40" cy="40" r="${r}"/><circle class="rp" cx="40" cy="40" r="${r}" stroke-dasharray="${c.toFixed(2)}" style="stroke-dashoffset:${off(f)}" ${f !== p ? `data-to="${off(p)}"` : ""}/></svg><div><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</div></div>`;
}

function miniRing(k, n) {
  const r = 8, c = 2 * Math.PI * r;
  return `<svg class="mring" viewBox="0 0 20 20" aria-label="${k} de ${n} passos"><circle class="rt" cx="10" cy="10" r="${r}"/><circle class="rp" cx="10" cy="10" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - k / n)).toFixed(2)}"/></svg>`;
}

const CHECK = `<span class="hit"><span class="box"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span></span>`;
const emo = (e, cls = "") => `<span class="emo ${cls}" aria-hidden="true">${e}</span>`;

// linha marcável (toque, arraste para a direita ou arraste sobre a bolinha)
function row({ k, id = "", i = "", done, title, lead = "", hint = "", extra = "", right = "", cls = "", tag = "" }) {
  return `<div class="swipe ${done ? "done" : ""} ${cls}" data-k="${k}" data-id="${esc(id)}" data-i="${i}" data-s="${done ? 1 : 0}" role="checkbox" aria-checked="${done}" tabindex="0">
    ${CHECK}${lead}
    <span class="txt"><b>${esc(title)}${tag}</b>${hint ? `<small>${hint}</small>` : ""}${extra}</span>
    ${right}
  </div>`;
}

function numRow(item, day) {
  const v = Number(day.vals[item.id] || 0);
  const done = itemDone(item, day);
  const step = item.type === "minutes" ? 5 : 1;
  const chips = item.type === "minutes" ? [15, 30, 60] : [5, 10];
  const xp = item.type === "minutes" ? `+${XPV.minute} XP/min` : `+${XPV.phrase} XP/frase`;
  return `<div class="numrow ${done ? "done" : ""}">
    <div class="nhead">
      <span class="box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span>
      ${emo(DAILY_EMOJI[item.id] || "✍️")}
      <span class="txt"><b>${esc(item.label)}</b><small>${item.hint ? esc(item.hint) : ""} <em class="xpin">${xp}</em></small></span>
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

const avatar = (cls = "") => `<span class="avatar ${cls}">${esc((session.name || "?").charAt(0))}</span>`;
const lvPill = (L) => `<span class="lvpill">${L}</span>`;

function top(title, sub, right = "") {
  return `<header class="top"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${right}</header>`;
}

function medal(b, size = "") {
  return `<span class="medal t${b.tier} ${b.got ? "got" : "locked"} ${size}" aria-hidden="true"><span class="mface">${b.e}</span>${b.got ? "" : `<span class="lock">🔒</span>`}</span>`;
}

/* ───────────────────────── telas ───────────────────────── */
const firstOpen = (n) => lessonsOf(n).findIndex((l) => !lessonDone(l));
function isOpen(n, i) { const l = lessonsOf(n)[i]; return l.open !== undefined ? !!l.open : i === firstOpen(n); }

function stepsBlock(cur, i, l, steps) {
  const has = (id) => !!l.done || !!(l.sub || {})[id];
  const nextId = (steps.find((st) => !has(st.id)) || {}).id;
  let html = "", g = -1;
  steps.forEach((st) => {
    const u = STEP_UI[st.id] || { short: st.label, e: "▪️", g: 1 };
    if (u.g !== g) { g = u.g; html += `<p class="glabel">${STEP_GROUPS[g]}</p>`; }
    const key = `${i}:${st.id}`;
    const isNext = st.id === nextId;
    const showHint = true;   // a descrição de cada passo fica sempre visível
    const right = has(st.id) ? `<span class="xpmini">+${XPV.step}</span>` : "";
    html += row({ k: "sub", i, id: st.id, done: has(st.id), title: u.short, lead: emo(u.e, "sm"), cls: `sub ${isNext ? "next" : ""}`, right, tag: isNext ? `<span class="nexttag">Agora · +${XPV.step} XP</span>` : "",
      hint: showHint ? `<span class="full">${esc(st.label)}.</span> ${esc(st.hint)}` : "" });
  });
  return `<div class="steps">${html}</div>`;
}

function lessonThumb(i, l, k, n, text) {
  const pct = l.done ? 100 : text && n ? (k / n) * 100 : 0;
  return `<span class="lthumb ${l.done ? "done" : k ? "going" : ""}" style="--lp:${pct}%"><b>${pad(i + 1)}</b>${l.done ? `<i>⭐</i>` : ""}</span>`;
}

function lessonCard() {
  const cur = S.cur.module;
  const L = lessonsOf(cur);
  const p = modProgress(cur);
  const text = textStage(cur);
  const steps = text ? subSteps(cur) : [];
  const note = C.MODULE_NOTES[cur] || "";
  const mod = S.mods[cur] || {};
  const stage = stageOf(cur), nxSt = C.STAGES.find((x) => x.n === stage.n + 1);
  const held = !!mod.done && cur === stage.to && cur !== C.LAST_MODULE;   // concluído, aguardando as metas da fase
  const rows = L.map((l, i) => {
    const title = lessonTitle(cur, i, l);
    const doneTxt = l.done ? `Feito ${relDate(l.done)}` : "";
    const won = l.done ? `<span class="xpchip">⭐ +${text ? XPV.lesson + steps.length * XPV.step : XPV.lessonPlain}</span>` : "";
    if (!text) return row({ k: "lesson", i, done: lessonDone(l), title, lead: lessonThumb(i, l, 0, 0, false), hint: doneTxt || `Vale +${XPV.lessonPlain} XP`, cls: "tl", right: won });
    const has = (id) => !!l.done || !!(l.sub || {})[id];
    const k = steps.filter((st) => has(st.id)).length;
    const open = isOpen(cur, i);
    const right = `<span class="acts">${won}${!l.done && k ? miniRing(k, steps.length) : ""}<button class="chevbtn ${open ? "on" : ""}" data-act="open" data-i="${i}" aria-expanded="${open}" aria-label="${open ? "Fechar" : "Mostrar"} os passos da ${esc(title)}">${ic("chev")}</button></span>`;
    let html = row({ k: "lesson", i, done: lessonDone(l), title, right, lead: lessonThumb(i, l, k, steps.length, true), cls: `tl ${open ? "isopen" : ""}`,
      hint: l.done ? doneTxt : (k ? `${k} de ${steps.length} passos${steps.length - k <= 2 ? " · falta pouco! 💪" : ""}` : `${steps.length} passos · +${XPV.lesson + steps.length * XPV.step} XP`) });
    if (open) html += stepsBlock(cur, i, l, steps);
    return html;
  }).join("");
  const next = L.findIndex((l) => !lessonDone(l));
  const left = p.total - p.done;
  const coach = (!tipSeen() || showTip) ? `<div class="coach">${emo("💡")}<div><p>${text
    ? "Cada aula só fica <b>verde</b> quando todos os passos estiverem feitos. Cada passo vale <b>+10 XP</b>. Toque na aula para abrir os passos; arraste a linha para a direita para marcar a aula inteira."
    : "Toque na bolinha, arraste a linha para a direita ou deslize o dedo sobre as bolinhas para marcar várias de uma vez. Cada aula vale <b>+80 XP</b>."}</p>
    <button class="textbtn" data-act="tipok">Entendi</button></div></div>` : "";
  return `
  <section class="card lessons">
    <div class="cardhead">
      <span class="cardemo">${stageOf(cur).emoji}</span>
      <div><h3>Aulas do módulo ${cur}</h3><p class="sub">${p.total === 0 ? "Este módulo não tem aulas" : left === 0 ? "Todas concluídas! 🎉" : left === 1 ? `Só falta 1 aula · ${esc(lessonTitle(cur, next, L[next]))}` : `Próxima: ${esc(lessonTitle(cur, next, L[next]))} · faltam ${left}`}</p></div>
      <span class="count ${p.total && p.done === p.total ? "ok" : ""}">${p.done}/${p.total}</span>
      <button class="iconbtn" data-act="tip" aria-label="Como marcar">${ic("help")}</button>
    </div>
    ${coach}
    ${isConfirmed(cur) ? "" : `<p class="band">${emo("📝", "xs")}<span>${p.total} aulas é uma estimativa. Confira no portal e ajuste em Editar aulas ou em Ajustes → Aulas por módulo.</span></p>`}
    ${note ? `<p class="band">${emo("💡", "xs")}<span>${esc(note)}</span></p>` : ""}
    <div class="group">${rows}</div>
    <div class="cardfoot">
      <button class="textbtn" data-act="addlesson">${ic("plus")}Aula</button>
      <button class="textbtn" data-act="edit">${ic("edit")}Editar aulas</button>
    </div>
    ${p.total ? `<div class="group quizgroup">${row({ k: "quiz", id: "quiz", done: !!mod.quiz, title: "Questionário do módulo respondido", lead: emo("📝"),
      hint: `Opcional · no portal, ao fim do módulo. <em class="xpin">+${XPV.quiz} XP</em>` })}</div>` : ""}
    ${held ? `<p class="band">${emo("✅", "xs")}<span>Módulo concluído. Quando cumprir as metas da fase ${esc(stage.name)}, deslize para seguir para ${nxSt ? `${nxSt.emoji} ${esc(nxSt.name)}` : "a próxima fase"}.</span></p>` : `<p class="modxp">🏁 Concluir o módulo vale <b>+${XPV.module} XP</b></p>`}
    ${modComplete(cur) ? slider(cur === C.LAST_MODULE ? "Deslize para concluir o curso" : held ? `Deslize para ir à fase ${nxSt ? nxSt.name : "seguinte"}` : `Deslize para concluir o módulo ${cur}`) : ""}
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
  return `<button class="journey" data-act="tab" data-id="method" aria-label="Ver as ${C.STAGES.length} fases do curso">
    <span class="segs">${C.STAGES.map((st) => {
      const pct = st.n < cur.n ? 100 : st.n > cur.n ? 0 : stagePct(st);
      return `<span class="seg-i ${st.n === cur.n ? "now" : st.n < cur.n ? "past" : ""}"><em>${st.n < cur.n ? "✅" : st.emoji}</em><i><u style="width:${pct}%"></u></i></span>`;
    }).join("")}</span>
    <span class="jl"><span>Fase ${cur.n} de ${C.STAGES.length}</span>${nx ? `<span>Depois: <b>${nx.emoji} ${esc(nx.name)}</b> ${ic("right")}</span>` : `<span>Fase final 🏔️ ${ic("right")}</span>`}</span>
  </button>`;
}

function weekStrip() {
  const t = todayStr(), ws = weekStart(t);
  let n = 0;
  const cells = Array.from({ length: 7 }, (_, k) => {
    const d = addDays(ws, k), on = G.active.has(d), fut = d > t;
    if (on) n++;
    return `<span class="wd ${on ? "on" : ""} ${d === t ? "today" : ""} ${fut ? "fut" : ""}"><i>${on ? "🔥" : fut ? "" : "·"}</i><small>${"DSTQQSS"[k]}</small></span>`;
  }).join("");
  return { html: `<div class="week">${cells}</div>`, n };
}

function gameCard() {
  const lv = G.level, xpToday = G.byDay[todayStr()] || 0;
  const wk = weekStrip();
  return `<section class="card gamecard">
    <div class="lvrow">
      <button class="lvbadge" data-act="tab" data-id="progress" aria-label="Nível ${lv.L}: ver progresso"><b>${lv.L}</b><small>nível</small></button>
      <div class="lvinfo">
        <p class="lvtitle"><span>${lv.emoji}</span> ${lv.title}</p>
        ${bar((lv.cur / lv.need) * 100, "xp", "xp")}
        <p class="sub">${fmtInt(lv.cur)} / ${fmtInt(lv.need)} XP · faltam ${fmtInt(lv.toNext)} para ${lv.next[1]}</p>
      </div>
      <span class="xptoday ${xpToday ? "on" : ""}"><span>⭐</span><b>+${fmtInt(xpToday)}</b><small>XP hoje</small></span>
    </div>
    ${wk.html}
    <p class="weekline ${wk.n >= 5 ? "won" : ""}">${wk.n >= 5 ? "🏆 Desafio da semana vencido! <b>+100 XP</b>" : `🏆 Desafio da semana: estude 5 dias · <b>${wk.n}/5</b> · +100 XP`}</p>
  </section>`;
}

function questCard() {
  const q = quests(todayStr(), G);
  const done = q.list.filter((x) => x.done).length;
  return `<section class="card quests">
    <div class="cardhead"><span class="cardemo">🎯</span><div><h3>Missões de hoje</h3><p class="sub">Complete as 3 e abra o baú</p></div><span class="count ${q.all ? "ok" : ""}">${done}/3</span></div>
    <div class="qlist">${q.list.map((x) => `<div class="quest ${x.done ? "done" : ""}">
      ${emo(x.e)}
      <div class="qtxt"><b>${x.label}</b>${bar(x.t ? (x.v / x.t) * 100 : 0, x.done ? "ok" : "", "q" + x.id)}<small>${x.v}/${x.t}</small></div>
      <span class="qxp">${x.done ? "✓ " : ""}+${x.xp} XP</span>
    </div>`).join("")}</div>
    <div class="chest ${q.all ? "open" : ""}"><span class="chesticon">${q.all ? "🎉" : "🎁"}</span><div><b>${q.all ? "Baú aberto!" : "Baú do dia"}</b><small>${q.all ? `+${XPV.chest} XP de bônus conquistados` : `Complete as missões para ganhar +${XPV.chest} XP`}</small></div></div>
  </section>`;
}

const fmtClock = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)); return `${pad(Math.floor(t / 3600))}:${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}`; };
const fmtMin = (m) => m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ""}` : `${m} min`;

function stepper(id, v, label, step = 5) {
  return `<div class="stepper sm">
    <button class="stp" data-act="add" data-id="${id}" data-n="-${step}" aria-label="${esc(label)}: menos ${step}" ${v <= 0 ? "disabled" : ""}>${ic("minus")}</button>
    <input type="number" inputmode="numeric" min="0" step="1" value="${v}" data-field="${id}" aria-label="${esc(label)} (min)">
    <button class="stp" data-act="add" data-id="${id}" data-n="${step}" aria-label="${esc(label)}: mais ${step}">${ic("plus")}</button>
  </div>`;
}

function timerCard(day) {
  const st = stageOf(S.cur.module).n;
  const kinds = Object.keys(TKINDS).filter((k) => (k === "marA" || k === "marP") ? st >= 3 : k === "mina" ? st >= 2 : true);
  const running = S.timer, kind = running ? running.kind : (kinds.includes(timerKind) ? timerKind : kinds[0]);
  const v = day.vals || {}, mar = marOf(v);
  const total = studyMin(v) + mar.t, goal = studyGoal(S.cur.module);
  const parts = [["📖", v.tAula], ["🃏", v.tAnki], ["✍️", v.tMina], ["🌊", mar.t]].filter(([, x]) => Number(x) > 0).map(([e, x]) => `${e} ${x}`);
  return `<section class="card timer ${running ? "run" : ""}">
    <div class="cardhead"><span class="cardemo">⏱️</span><div><h3>Estudo de hoje</h3><p class="sub">Meta da fase: ${fmtMin(goal)} por dia</p></div><span class="count ${total >= goal ? "ok" : ""}">${fmtMin(total)}</span></div>
    ${bar((total / goal) * 100, total >= goal ? "ok" : "", "study")}
    <div class="tkinds">${kinds.map((k) => `<button class="tchip ${k === kind ? "on" : ""}" data-act="tkind" data-id="${k}" aria-pressed="${k === kind}">${TKINDS[k][0]} ${TKINDS[k][1]}</button>`).join("")}</div>
    <div class="tctl">
      <button class="tbtn ${running ? "stop" : ""}" data-act="timer">${running ? "■ Parar" : "▶ Iniciar"}</button>
      <span class="clock" data-clock>${running ? fmtClock(Date.now() - running.start) : "00:00:00"}</span>
    </div>
    <p class="tsum">${parts.length ? parts.join(" min · ") + " min" : "Toque em Iniciar quando começar a estudar."} <button class="textbtn" data-act="tadj">${timerAdj ? "Fechar ajuste" : "Ajustar"}</button></p>
    ${timerAdj ? `<div class="tadj">${[["tAula", "📖 Aula"], ["tAnki", "🃏 Anki"], ["tMina", "✍️ Mineração"]].filter(([k]) => k !== "tMina" || st >= 2).map(([k, lb]) => `<div class="marline"><span class="ml">${lb}</span>${stepper(k, Number(v[k] || 0), lb)}</div>`).join("")}
      <p class="foot">O tempo de Mar se ajusta no item “Mar de hoje”.</p></div>` : ""}
  </section>`;
}

const LISTEN = [[1, "Entendo quase nada"], [2, "Entendo em parte"], [3, "Entendo bem, até sem legenda"], [4, "Entendo com naturalidade"]];
function listenCard() {
  const mk = todayStr().slice(0, 7);
  if (stageOf(S.cur.module).n < 3 || (S.listen || {})[mk] || S.listenSkip === mk) return "";
  return `<section class="card listen">
    <div class="cardhead"><span class="cardemo">🎧</span><div><h3>Como está seu listening?</h3><p class="sub">Autoavaliação de ${MESES[Number(mk.slice(5)) - 1]} · os 4 níveis do curso</p></div></div>
    <div class="lvls">${LISTEN.map(([n, t]) => `<button class="lvl" data-act="listen" data-id="${n}"><b>Nível ${n}</b><small>${t}</small></button>`).join("")}</div>
    <p class="foot">A maioria fica um bom tempo no nível 2. Passar do 2 para o 3 costuma levar anos. 💪</p>
    <button class="textbtn" data-act="listenskip">Agora não</button>
  </section>`;
}

function marRow(item, day) {
  const m = marOf(day.vals), done = itemDone(item, day);
  const mi = day.marInfo || {};
  const tag = (key, val, label, on) => `<button class="tchip sm ${on ? "on" : ""}" data-act="martag" data-id="${key}:${val}" aria-pressed="${on}">${label}</button>`;
  return `<div class="numrow marrow ${done ? "done" : ""}">
    <div class="nhead">
      <span class="box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span>
      ${emo(DAILY_EMOJI.mar)}
      <span class="txt"><b>${esc(item.label)}</b><small>${esc(item.hint)} <em class="xpin">+${XPV.minute} XP/min</em></small></span>
    </div>
    <div class="meter">${bar((m.t / item.target) * 100, done ? "ok" : "", "d:mar")}<span><b>${m.t}</b> / ${item.target} min</span></div>
    <div class="marline"><span class="ml"><i class="dot a"></i>Ativo<small>atenção total</small></span>${stepper("marA", m.a, "Mar ativo")}</div>
    <div class="marline"><span class="ml"><i class="dot p"></i>Passivo<small>fazendo outra coisa</small></span>${stepper("marP", m.p, "Mar passivo")}</div>
    ${m.t > 0 ? `<div class="mtags">
      <p class="tlab">O que você viu? <small>(opcional)</small></p>
      <div class="tkinds">${MAR_KINDS.map(([k, e, lb]) => tag("kind", k, `${e} ${lb}`, (mi.kinds || []).includes(k))).join("")}</div>
      <p class="tlab">Legenda</p><div class="tkinds">${MAR_SUBS.map(([k, lb]) => tag("sub", k, lb, mi.sub === k)).join("")}</div>
      <p class="tlab">Nível do conteúdo</p><div class="tkinds">${MAR_LVLS.map(([k, lb]) => tag("lvl", k, lb, mi.lvl === k)).join("")}</div>
    </div>` : ""}
  </div>`;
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
  const hr = now.getHours();
  const hello = hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite";

  let pend = "";
  const yest = addDays(todayStr(), -1);
  if (isToday && S.days[yest] && dayActive(S.days[yest])) {
    const yd = S.days[yest];
    const miss = dailyItemsForDay(yd).filter((i) => !itemDone(i, yd));
    if (miss.length) pend = `<p class="band">${emo("⏳", "xs")}<span>Ontem ficou faltando: ${miss.map((m) => esc(m.label)).join(", ")}.</span></p>`;
  }
  const dailyDone = items.filter((i) => itemDone(i, day)).length;
  const studiedToday = G.active.has(todayStr());

  return `
  ${top(`${hello}, ${esc(firstName(session.name))} ${hr < 18 ? "👋" : "🌙"}`, `${cap(DIAS[now.getDay()])}, ${now.getDate()} de ${MESES[now.getMonth()]}`,
    `<div class="topr"><span class="streak ${sk ? "" : "off"} ${studiedToday ? "lit" : ""}" title="Dias seguidos estudando"><span class="flame">🔥</span><b>${sk}</b></span><button class="avbtn" data-act="tab" data-id="settings" aria-label="Perfil de ${esc(session.name)}, nível ${G.level.L}">${avatar()}${lvPill(G.level.L)}</button></div>`)}

  <section class="hero" style="${tint(stage)}">
    <span class="heroart">${art(stage.n, "mono")}</span>
    <div class="herotxt">
      <p class="phase-name"><span class="pemo">${stage.emoji}</span><b>${esc(stage.name)}</b><span>Etapa ${stage.n}</span></p>
      <p class="big">Módulo ${cur} <span>de ${C.LAST_MODULE}</span></p>
      <p class="last">${last ? `Último estudo: <b>${relDate(last.date)}</b>${last.text ? ` · ${esc(last.text)}` : ""}` : "Nada registrado ainda. Bora começar! 🚀"}</p>
    </div>
    ${ring(p.total ? (p.done / p.total) * 100 : 0, `${p.done}/${p.total}`, "aulas", "hero")}
    ${journey()}
  </section>

  ${gameCard()}
  ${listenCard()}

  <div class="cols">
  <div>${lessonCard()}</div>
  <div>
  ${isToday ? timerCard(day) : ""}
  ${questCard()}
  <section class="card">
    <div class="cardhead"><span class="cardemo">📅</span><div><h3>Rotina ${isToday ? "de hoje" : `de ${relDate(viewDate)}`}</h3><p class="sub">${dailyDone === items.length && items.length ? "Tudo feito! Mandou bem 💪" : "O que repetir todo dia"}</p></div><span class="count ${items.length && dailyDone === items.length ? "ok" : ""}">${dailyDone}/${items.length}</span></div>
    <div class="datenav">
      <button class="iconbtn" data-act="date" data-n="-1" aria-label="Dia anterior">${ic("left")}</button>
      <span>${isToday ? "Hoje" : cap(`${DIAS[parseDate(viewDate).getDay()]}, ${br(viewDate)}`)}</span>
      <button class="iconbtn" data-act="date" data-n="1" ${isToday ? "disabled" : ""} aria-label="Próximo dia">${ic("right")}</button>
    </div>
    ${pend}
    <div class="group">
      ${items.map((it) => it.type === "check"
        ? row({ k: "daily", id: it.id, done: !!day.checks[it.id], title: it.label, lead: emo(DAILY_EMOJI[it.id] || "✅"), hint: `${esc(it.hint)} <em class="xpin">+${XPV.check} XP</em>` })
        : it.id === "mar" ? marRow(it, day) : numRow(it, day)).join("")}
    </div>
    <label class="notelabel">✍️ Anotação do dia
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
    <h3>✏️ Aulas do módulo ${n}</h3>
    <p class="sub">Cole os títulos das aulas como aparecem no portal, <b>uma por linha</b>. As aulas já marcadas continuam marcadas, na mesma ordem.</p>
    <textarea id="ed-titles" rows="9" placeholder="Aula 01 - Comece aqui&#10;Aula 02 - …">${has ? esc(L.map((l) => l.t).join("\n")) : ""}</textarea>
    <label class="notelabel">Ou só informe a quantidade de aulas
      <input id="ed-count" type="number" inputmode="numeric" min="1" max="200" value="${L.length}">
    </label>
    <button class="primary" data-act="saveedit">Salvar</button>
    <button class="secondary" data-act="closeedit">Cancelar</button>
  </div>`;
}

function badgeSheet() {
  const b = badgeList(G).find((x) => x.id === badgeOpen);
  if (!b) return "";
  const fmtV = (v) => fmtNum(Math.min(v, b.t));
  return `<div class="sheetbg" data-act="badge" data-id=""></div>
  <div class="sheet badgesheet" role="dialog" aria-label="Medalha ${esc(b.name)}">
    <div class="grab"></div>
    ${medal(b, "xl")}
    <p class="over">Medalha de ${TIER[b.tier]}</p>
    <h2>${esc(b.name)}</h2>
    <p class="sub">${esc(b.desc)}</p>
    ${b.got ? `<p class="gotline">✅ Conquistada!</p>` : `<div class="bprog">${bar(b.pct, "", "")}<span>${fmtV(b.v)} / ${fmtNum(b.t)}</span></div>`}
    <button class="secondary" data-act="badge" data-id="">Fechar</button>
  </div>`;
}

function xpChart() {
  const t = todayStr();
  const days = Array.from({ length: 14 }, (_, k) => addDays(t, k - 13));
  const vals = days.map((d) => G.byDay[d] || 0);
  const max = Math.max(60, ...vals);
  const total = vals.reduce((a, b) => a + b, 0);
  const best = vals.indexOf(Math.max(...vals));
  const sel = barSel && days.includes(barSel) ? barSel : "";
  return `<section class="card chart">
    <div class="cardhead"><span class="cardemo">📈</span><div><h3>XP por dia</h3><p class="sub">Últimos 14 dias · ${fmtInt(total)} XP</p></div></div>
    <div class="cols14" role="img" aria-label="XP por dia nos últimos 14 dias: ${days.map((d, k) => `${br(d)} ${vals[k]}`).join(", ")}">
      ${days.map((d, k) => {
        const v = vals[k], h = v ? Math.max(6, (v / max) * 100) : 0;
        const lab = (d === sel) || (!sel && (d === t || (k === best && v > 0)));
        return `<button class="col ${d === t ? "today" : ""} ${d === sel ? "sel" : ""}" data-act="bar" data-id="${d}" title="${cap(relDate(d))}: ${v} XP" aria-label="${cap(relDate(d))}: ${v} XP">
          <span class="cbar">${lab ? `<em>${fmtInt(v)}</em>` : ""}<i style="height:${h}%"></i></span><small>${"DSTQQSS"[parseDate(d).getDay()]}</small></button>`;
      }).join("")}
    </div>
  </section>`;
}

const daysAgo = (d) => Math.round((parseDate(todayStr()) - parseDate(d)) / 864e5);

function ankiCard() {
  const c = G.cards, a = S.anki || {};
  const ago = c.manual ? daysAgo(c.date) : null;
  return `<section class="card anki">
    <div class="cardhead"><span class="cardemo">🃏</span><div><h3>Cards no Anki</h3><p class="sub">${c.manual ? `Painel atualizado ${ago === 0 ? "hoje" : ago === 1 ? "ontem" : `há ${ago} dias`} · + frases registradas depois` : "Informe o total que aparece no Painel do Anki"}</p></div></div>
    ${c.manual && ago > 30 ? `<p class="band">${emo("⏰", "xs")}<span>Faz mais de 30 dias: confira o total no Anki e atualize.</span></p>` : ""}
    <div class="ankirow">
      <label>Total no Painel<input type="number" inputmode="numeric" min="0" value="${a.total ?? ""}" placeholder="${c.total}" data-field="ankiTotal"></label>
      <label>Monolíngues<input type="number" inputmode="numeric" min="0" value="${a.mono ?? ""}" placeholder="${c.mono}" data-field="ankiMono"></label>
    </div>
    <p class="foot">Como ver: Anki → Painel → nome do baralho do curso; o total aparece no topo.</p>
    <div class="goal"><span class="gemo">🗃️</span><span>Rumo a ${C.ANKI_TARGET.toLocaleString("pt-BR")} cards</span><b>${fmtInt(c.total)}</b></div>${bar((c.total / C.ANKI_TARGET) * 100, "", "ank1")}
    <div class="goal"><span class="gemo">🇬🇧</span><span>Rumo a ${C.ANKI_MONO_TARGET.toLocaleString("pt-BR")} monolíngues</span><b>${fmtInt(c.mono)}</b></div>${bar((c.mono / C.ANKI_MONO_TARGET) * 100, "", "ank2")}
  </section>`;
}

function marCard() {
  if (!G.marMin) return "";
  const a = (G.marMin - G.marP) / 60, p = G.marP / 60, pa = G.marMin ? ((G.marMin - G.marP) / G.marMin) * 100 : 0;
  const kinds = MAR_KINDS.filter(([k]) => G.kinds[k]).map(([k, e, lb]) => `<span class="tchip sm on">${e} ${lb} · ${G.kinds[k]} ${G.kinds[k] === 1 ? "dia" : "dias"}</span>`).join("");
  return `<section class="card marcard">
    <div class="cardhead"><span class="cardemo">🌊</span><div><h3>Seu Mar</h3><p class="sub">${fmtNum(G.marMin / 60)} h no total${G.noSubMin ? ` · ${fmtNum(G.noSubMin / 60)} h sem legenda` : ""}</p></div></div>
    <div class="stack" role="img" aria-label="Ativo ${fmtNum(a)} horas, passivo ${fmtNum(p)} horas"><i class="a" style="width:${pa}%"></i><i class="p" style="width:${100 - pa}%"></i></div>
    <p class="legend mlegend"><span><i class="dot a"></i>Ativo ${fmtNum(a)} h</span><span><i class="dot p"></i>Passivo ${fmtNum(p)} h</span><span class="mut">O método sugere metade de cada.</span></p>
    ${kinds ? `<div class="tkinds">${kinds}</div>` : ""}
  </section>`;
}

function listenProgress() {
  const L = S.listen || {};
  const mk = todayStr().slice(0, 7);
  if (stageOf(S.cur.module).n < 3 && !Object.keys(L).length) return "";
  const months = Object.keys(L).sort().slice(-6);
  return `<section class="card listen">
    <div class="cardhead"><span class="cardemo">🎧</span><div><h3>Listening</h3><p class="sub">Autoavaliação mensal · 4 níveis do curso</p></div></div>
    ${months.length ? `<div class="lhist">${months.map((k) => `<span class="${k === mk ? "now" : ""}"><b class="l${L[k]}">${L[k]}</b><small>${MESES[Number(k.slice(5)) - 1].slice(0, 3)}</small></span>`).join("")}</div>` : ""}
    <p class="tlab">Este mês</p>
    <div class="lvls">${LISTEN.map(([n, t]) => `<button class="lvl ${L[mk] === n ? "on" : ""}" data-act="listen" data-id="${n}"><b>Nível ${n}</b><small>${t}</small></button>`).join("")}</div>
  </section>`;
}

// "Você hoje × há 3 meses": o tutorial pede para se comparar só com você mesmo (contra o platô)
function snapshotAt(cut) {
  let aulas = 0;
  for (const m of Object.values(S.mods || {})) for (const l of (m.lessons || [])) if (l && l.done && l.done <= cut) aulas++;
  let frases = 0, mar = 0;
  const on = new Set();
  for (const [d, x] of Object.entries(S.days || {})) {
    if (d > cut || !x) continue;
    const v = x.vals || {};
    const active = Object.values(x.checks || {}).some(Boolean) || Object.values(v).some((n) => Number(n) > 0);
    if (!active) continue;
    frases += Number(v.frases || 0); mar += Number(v.mar || 0); on.add(d);
  }
  for (const m of Object.values(S.mods || {})) {
    for (const l of (m.lessons || [])) {
      if (!l || l.done > cut) continue;
      if (l.done) on.add(l.done);
      for (const d of Object.values(l.sub || {})) if (d && d <= cut) on.add(d);   // passos feitos também contam como dia de estudo
    }
  }
  const first = [...on].sort()[0] || "";
  return { aulas, frases, mar: mar / 60, dias: on.size, first };
}
function compareCard() {
  const t = todayStr(), cut = addDays(t, -90);
  const now = snapshotAt(t), then = snapshotAt(cut);
  if (!now.dias && !now.aulas) return "";
  const rows = [["📚", "Aulas concluídas", then.aulas, now.aulas, fmtInt], ["⛏️", "Frases mineradas", then.frases, now.frases, fmtInt], ["🌊", "Horas de Mar", then.mar, now.mar, (x) => `${fmtNum(x)}h`], ["🗓️", "Dias estudados", then.dias, now.dias, fmtInt]];
  const started = now.first && now.first > cut;
  return `<section class="card cmp">
    <div class="cardhead"><span class="cardemo">📈</span><div><h3>Você hoje × há 3 meses</h3><p class="sub">Compare-se só com você mesmo. Sentir que parou (o platô) é normal.</p></div></div>
    <div class="cmphead"><span></span><small>${started ? "início" : br(cut)}</small><small>hoje</small><small></small></div>
    ${rows.map(([e, l, a, b, f]) => { const d = b - a; return `<div class="cmprow"><span>${emo(e, "xs")}${l}</span><b class="was">${f(a)}</b><b>${f(b)}</b><em class="${d > 0 ? "up" : ""}">${d > 0 ? `+${f(d)}` : "—"}</em></div>`; }).join("")}
    <p class="foot">${started ? `Você começou a registrar em ${br(now.first)}: tudo isso veio desde então. 👏` : "Cada aula estudada e treinada é inglês que entrou na sua cabeça."}</p>
  </section>`;
}

function renderProgress() {
  const cur = stageOf(S.cur.module);
  const lv = G.level;
  const marTotal = G.marMin / 60;
  const marDays = Object.values(S.days).filter((d) => Number((d.vals || {}).mar || 0) > 0).length;
  const sk = streak();
  let aulasFeitas = 0, aulasTotal = 0;
  for (let n = 1; n <= C.LAST_MODULE; n++) { const p = modProgress(n); aulasFeitas += p.done; aulasTotal += p.total; }
  const pctAll = aulasTotal ? (aulasFeitas / aulasTotal) * 100 : 0;
  const bl = badgeList(G);
  const got = bl.filter((b) => b.got).length;
  const order = [...bl].sort((a, b) => (b.got - a.got) || (b.pct - a.pct));

  const tile = (e, val, count, label, sub, extra = "") => `<div class="tile">
    <span class="temo">${e}</span><b ${count != null ? `data-count="${count}"` : ""}>${val}</b><span class="tlab">${label}</span><small>${sub}</small>${extra}</div>`;

  const timeline = C.STAGES.map((st) => {
    let al = 0, at = 0, mods = 0;
    for (let n = st.from; n <= st.to; n++) { const p = modProgress(n); al += p.done; at += p.total; if (p.total) mods++; }
    const past = G.phases.includes(st.n) || S.cur.module > st.to;
    const now = st.n === cur.n;
    const state = now ? "now" : past ? "ok" : "";
    const goals = (C.GOALS[st.n] || []).filter((g) => g.m !== "modulos");
    return `<details class="tl-item tint ${state}" style="${tint(st)}" ${now ? "open" : ""}>
      <summary>
        <span class="node">${art(st.n)}${past && !now ? `<i class="nodeok">✓</i>` : ""}</span>
        <span class="tl-main">
          <span class="tl-head"><b class="phase">${st.emoji} ${esc(st.name)}</b><span class="tl-meta">${al}/${at} aulas</span></span>
          <small>Etapa ${st.n} · ${st.from === st.to ? `módulo ${st.from}` : `${mods} módulos (${st.from}–${st.to})`} · ${st.months}</small>
          ${bar(at ? (al / at) * 100 : 0, past ? "ok" : "", "st" + st.n)}
        </span>
      </summary>
      <div class="tl-body">
        ${now ? `<span class="here">📍 Você está aqui</span>` : past ? `<span class="here ok">🏅 Fase concluída · +${XPV.phase} XP</span>` : `<span class="here off">🔒 +${XPV.phase} XP ao concluir</span>`}
        <p class="sub">${esc(st.resumo)}${st.vocab ? ` Vocabulário ao fim da fase: ~${st.vocab.toLocaleString("pt-BR")} palavras.` : ""}</p>
        ${goals.map((g) => {
          const v = metric(g.m, st);
          const ok = v >= g.t * 0.98;
          return `<div class="goal ${ok ? "ok" : ""}"><span class="gemo">${ok ? "✅" : "🎯"}</span><span>${esc(g.label)}</span><b>${fmtNum(v)}${g.unit || ""} / ${g.t}${g.unit || ""}</b></div>${bar((v / g.t) * 100, ok ? "ok" : "", `g${st.n}${g.m}`)}`;
        }).join("")}
      </div>
    </details>`;
  }).join("");

  return `
  ${top("Progresso", `${esc(session.name)} · ${lv.emoji} ${lv.title}`)}
  <section class="lvhero" style="${tint(cur)}">
    <span class="heroart">${art(cur.n, "mono")}</span>
    <div class="lvbig"><span class="hex"><b data-count="${lv.L}">${lv.L}</b><small>nível</small></span></div>
    <div class="lvtext">
      <p class="over">Seu nível</p>
      <h2>${lv.emoji} ${lv.title}</h2>
      ${bar((lv.cur / lv.need) * 100, "xp light", "xpP")}
      <p class="lvsub"><b data-count="${G.xp}">${fmtInt(G.xp)}</b> XP no total · faltam ${fmtInt(lv.toNext)} para ${lv.next[1]} ${lv.next[0]}</p>
    </div>
  </section>
  <div class="tiles">
    ${tile("📚", `${aulasFeitas}`, aulasFeitas, "Aulas concluídas", `de ${aulasTotal} · ${Math.round(pctAll)}% do curso`, bar(pctAll, "", "all"))}
    ${tile("🔥", `${sk}`, sk, "Sequência", `recorde: ${G.best} ${G.best === 1 ? "dia" : "dias"}`)}
    ${tile("🃏", fmtInt(G.cards.total), null, "Cards no Anki", `meta ${C.ANKI_TARGET.toLocaleString("pt-BR")}${G.cards.manual ? "" : " · pelas frases registradas"}`, bar((G.cards.total / C.ANKI_TARGET) * 100, "", "anki"))}
    ${tile("🌊", `${fmtNum(marTotal)}h`, null, "Horas de Mar", `${marDays} ${marDays === 1 ? "dia" : "dias"} com Mar · ref. 2.000 h`, bar((marTotal / 2000) * 100, "", "mar"))}
  </div>
  ${compareCard()}
  ${ankiCard()}
  ${marCard()}
  ${listenProgress()}
  ${xpChart()}
  <h2 class="sect">🏅 Conquistas <small>${got} de ${bl.length}</small></h2>
  <section class="card medals">
    ${bar((got / bl.length) * 100, "gold", "medals")}
    <div class="mgrid">${(allBadges ? order : order.slice(0, Math.max(6, got + 3))).map((b) => `<button class="mcell ${b.got ? "got" : ""}" data-act="badge" data-id="${b.id}" aria-label="${esc(b.name)}${b.got ? ", conquistada" : `, ${Math.round(b.pct)}%`}">
      ${medal(b)}<b>${esc(b.name)}</b>${b.got ? `<small>${TIER[b.tier]}</small>` : `<span class="mprog"><i style="width:${b.pct}%"></i></span>`}</button>`).join("")}</div>
    ${order.length > Math.max(6, got + 3) ? `<button class="textbtn more" data-act="allbadges">${allBadges ? "Mostrar menos" : `Ver todas as ${bl.length} medalhas`} ${ic(allBadges ? "chev" : "chev", allBadges ? "up" : "")}</button>` : ""}
  </section>
  <h2 class="sect">🗺️ Jornada</h2>
  <section class="card timeline">${timeline}</section>
  ${badgeOpen ? badgeSheet() : ""}`;
}

function readerView() {
  const M = window.METHOD;
  const [type, id] = reading.split(":");
  let over = "", title = "", lead = "", body = "", style = "", banner = "";
  if (type === "stage") {
    const st = C.STAGES.find((s) => s.n === Number(id));
    let aulas = 0; for (let n = st.from; n <= st.to; n++) aulas += lessonsOf(n).length;
    over = `Etapa ${st.n} · ${modsLabel(st)} · ${aulas} aulas · ${st.months}`;
    title = `${st.emoji} ${esc(st.name)}`; lead = esc(st.resumo); body = M.STAGE_TEXT[st.n] || ""; style = tint(st); banner = art(st.n);
  } else {
    const x = M.METHOD.find((m) => m.id === id) || (M.BASES || []).find((m) => m.id === id);
    if (!x) { reading = ""; return renderMethod(); }
    over = (M.BASES || []).includes(x) ? "Fundamentos do método" : "Método Mairo Vergara"; title = `${x.icon} ${esc(x.title)}`; lead = esc(x.summary); body = x.html;
  }
  return `<div class="reader tint" style="${style}">
    <button class="back" data-act="read" data-id="">${ic("left")}Método</button>
    ${banner ? `<div class="banner">${banner}</div>` : ""}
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
    <button role="tab" class="${methodTab === "course" ? "on" : ""}" aria-selected="${methodTab === "course"}" data-act="mtab" data-id="course">🗺️ O curso</button>
    <button role="tab" class="${methodTab === "method" ? "on" : ""}" aria-selected="${methodTab === "method"}" data-act="mtab" data-id="method">🧠 O método</button>
  </div>`;
  if (methodTab === "course") {
    return `${top("Método", "Curso Mairo Vergara 5.0")}${seg}
    <section class="card prose intro">${M.COURSE_INTRO}</section>
    <h2 class="sect">As ${C.STAGES.length} fases</h2>
    <div class="phasecards">
      ${C.STAGES.map((st) => {
        let aulas = 0; for (let n = st.from; n <= st.to; n++) aulas += lessonsOf(n).length;
        const pct = stagePct(st), past = st.n < cur.n, now = st.n === cur.n;
        return `<button class="phcard tint ${now ? "now" : ""} ${past ? "past" : ""}" style="${tint(st)}" data-act="read" data-id="stage:${st.n}">
          <span class="phart">${art(st.n)}${now ? `<span class="here">📍 Atual</span>` : past ? `<span class="here ok">✅ Concluída</span>` : ""}</span>
          <span class="phbody"><b class="phase">${st.emoji} ${esc(st.name)}</b><small>Etapa ${st.n} · ${modsLabel(st)} · ${aulas} aulas · ${st.months}</small>${bar(pct, past ? "ok" : "", "ph" + st.n)}</span>
        </button>`;
      }).join("")}
    </div>`;
  }
  return `${top("Método", "Curso Mairo Vergara 5.0")}${seg}
    <p class="sub pad">As fases do estudo de cada texto aparecem nos passos de cada aula: <b>🔍 Desvendar</b> (linha a linha), <b>📖 Praticar</b> (ler + ouvir) e <b>👂 Dominar</b> (só áudio).</p>
    <section class="card tips">
      <div class="cardhead"><span class="cardemo">💡</span><div><h3>Dicas do método</h3><p class="sub">Orientações da central de ajuda do curso</p></div></div>
      <ul class="tiplist">${(M.TIPS || []).map(([e, t]) => `<li>${emo(e, "sm")}<span>${esc(t)}</span></li>`).join("")}</ul>
    </section>
    <h2 class="sect">📚 Fundamentos</h2>
    <div class="mcards">
      ${(M.BASES || []).map((x, k) => `<button class="mcard" data-act="read" data-id="m:${x.id}" style="--k:${k}">
        <span class="mico">${x.icon}</span><span class="txt"><b>${esc(x.title)}</b><small>${esc(x.summary)}</small></span>${ic("right", "go")}</button>`).join("")}
    </div>
    <h2 class="sect">🛠️ As técnicas</h2>
    <div class="mcards">
      ${M.METHOD.map((x, k) => `<button class="mcard" data-act="read" data-id="m:${x.id}" style="--k:${k}">
        <span class="mico">${x.icon}</span><span class="txt"><b>${esc(x.title)}</b><small>${esc(x.summary)}</small></span>${ic("right", "go")}</button>`).join("")}
    </div>`;
}

function renderHistory() {
  const [y, m] = calMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const t = todayStr();
  let cells = "", mDays = 0, mXp = 0, mFull = 0;
  for (let i = 0; i < first.getDay(); i++) cells += `<span></span>`;
  for (let d = 1; d <= days; d++) {
    const ds = `${y}-${pad(m)}-${pad(d)}`;
    const p = dayProgress(ds);
    const active = G.active.has(ds);
    const full = dayActive(S.days[ds]) && p.total && p.done === p.total;
    if (active) mDays++; if (full) mFull++; mXp += G.byDay[ds] || 0;
    const cls = full ? "full" : active ? "part" : "";
    cells += `<button class="cal ${cls} ${ds === t ? "today" : ""}" data-act="openday" data-id="${ds}" ${ds > t ? "disabled" : ""} aria-label="${d} de ${MESES[m - 1]}${full ? ", rotina completa" : active ? ", estudou" : ""}">${d}${full ? "<i>🔥</i>" : ""}</button>`;
  }
  const recent = [...G.active].filter((d) => d <= t).sort().reverse().slice(0, 14);
  return `
  ${top("Histórico", "Toque num dia para ver ou corrigir")}
  <div class="mstats">
    <div><span>📅</span><b>${mDays}</b><small>dias de estudo</small></div>
    <div><span>⭐</span><b>${fmtInt(mXp)}</b><small>XP no mês</small></div>
    <div><span>✅</span><b>${mFull}</b><small>rotinas completas</small></div>
  </div>
  <section class="card">
    <div class="cardhead">
      <button class="iconbtn" data-act="cal" data-n="-1" aria-label="Mês anterior">${ic("left")}</button>
      <h3 class="center">${cap(MESES[m - 1])} ${y}</h3>
      <button class="iconbtn" data-act="cal" data-n="1" aria-label="Próximo mês">${ic("right")}</button>
    </div>
    <div class="calgrid">${["D","S","T","Q","Q","S","S"].map((x) => `<b>${x}</b>`).join("")}${cells}</div>
    <p class="legend"><i class="full"></i>Rotina completa <i class="part"></i>Estudou</p>
  </section>
  <h2 class="sect">Últimos dias</h2>
  ${recent.length ? `<div class="card group navlist">${recent.map((ds) => {
      const day = S.days[ds] || { vals: {} }; const p = dayProgress(ds); const v = day.vals || {};
      const full = dayActive(S.days[ds]) && p.total && p.done === p.total;
      const st = G.units[ds] || 0;
      const parts = [];
      if (p.total) parts.push(`${p.done}/${p.total} da rotina`);
      if (st) parts.push(`${st} ${st === 1 ? "passo" : "passos"} de aula`);
      const mm = marOf(v), sm = studyMin(v);
      if (sm) parts.push(`⏱️ ${sm} min de estudo`);
      if (mm.t) parts.push(`Mar ${mm.t} min${mm.p ? ` (${mm.p} passivo)` : ""}`);
      if (Number(v.frases)) parts.push(`${v.frases} frases`);
      if (day.note) parts.push(esc(day.note));
      return `<button class="navrow" data-act="openday" data-id="${ds}">
        ${emo(full ? "🔥" : "📘")}
        <span class="txt"><b>${cap(relDate(ds))}</b><small>${parts.join(" · ")}</small></span><span class="xpchip">+${fmtInt(G.byDay[ds] || 0)} XP</span>${ic("right", "go")}</button>`;
    }).join("")}</div>` : `<section class="card empty"><span class="bigemo">🌱</span><p>Nada registrado ainda.<br>Os dias que você estudar aparecem aqui.</p></section>`}`;
}

function countsView() {
  return `<div class="reader">
    <button class="back" data-act="sub" data-id="">${ic("left")}Ajustes</button>
    <h1 class="rtitle">📚 Aulas por módulo</h1>
    <p class="sub">Confira no portal quantas aulas cada módulo tem. Aulas que você já marcou nunca são apagadas.</p>
    ${C.STAGES.map((st) => `<h2 class="sect tint" style="${tint(st)}"><span class="phase">${st.emoji} ${esc(st.name)}</span><small>${modsLabel(st).toLowerCase()}</small></h2>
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
  if (settingsSub === "videos") return videosView();
  if (settingsSub === "drive") return driveView();
  const st = stageOf(S.cur.module);
  const opts = [];
  for (let n = 1; n <= C.LAST_MODULE; n++) if (hasLessons(n)) opts.push(`<option value="${n}" ${n === S.cur.module ? "selected" : ""}>${stageOf(n).name} — Módulo ${n} (${lessonsOf(n).length} aulas)</option>`);
  let total = 0; for (let n = 1; n <= C.LAST_MODULE; n++) total += lessonsOf(n).length;
  const cloudMode = session.mode === "cloud";
  const lv = G.level;
  const got = badgeList(G).filter((b) => b.got).length;
  return `
  ${top("Ajustes", "")}
  <section class="card profile" style="${tint(st)}">
    <span class="avwrap">${avatar("lg")}${lvPill(lv.L)}</span>
    <div><b>${esc(session.name)}</b><small>${lv.emoji} ${lv.title} · ${fmtInt(G.xp)} XP · 🏅 ${got}</small><small>${ic(cloudMode ? "cloud" : "phone")}${cloudMode ? "Sincronizado na nuvem" : "Modo local (só neste aparelho)"}</small></div>
  </section>

  <p class="glabel">Estudo</p>
  <div class="card group">
    <label class="setrow">
      ${emo("📍")}
      <span class="txt"><b>Módulo atual</b><small>${st.emoji} ${esc(st.name)} — Módulo ${S.cur.module}</small></span>${ic("right", "go")}
      <select class="cover" data-field="module" aria-label="Módulo atual">${opts.join("")}</select>
    </label>
    <button class="setrow" data-act="sub" data-id="counts">
      ${emo("📚")}
      <span class="txt"><b>Aulas por módulo</b><small>${total} aulas em ${C.LAST_MODULE} módulos</small></span>${ic("right", "go")}
    </button>
  </div>
  <p class="foot">Use “Módulo atual” se precisar corrigir onde você está. Nada do que foi registrado é apagado.</p>

  <p class="glabel">Treinos extras</p>
  <div class="card group">
    <button class="setrow" data-act="sub" data-id="videos">${emo("🎬")}<span class="txt"><b>Vídeos de shadowing</b><small>${SH.videos.length} ${SH.videos.length === 1 ? "vídeo" : "vídeos"} · adicione links do YouTube</small></span>${ic("right", "go")}</button>
    <button class="setrow" data-act="sub" data-id="drive">${emo("🎵")}<span class="txt"><b>Playlist (Google Drive)</b><small>${driveReady() ? "Configurada ✅" : "Ainda não configurada"}</small></span>${ic("right", "go")}</button>
  </div>
  <p class="foot">Os vídeos e a pasta da Playlist são os mesmos para você e a Karoline. O progresso é de cada um.</p>

  <p class="glabel">Dados</p>
  <div class="card group">
    <button class="setrow" data-act="export">${emo("💾")}<span class="txt"><b>Exportar meus dados</b></span></button>
    <label class="setrow">${emo("📥")}<span class="txt"><b>Importar backup</b></span><input type="file" accept="application/json" data-field="import" hidden></label>
  </div>
  <p class="foot">O backup é um arquivo com todos os seus registros.</p>

  <p class="glabel">Sobre</p>
  <div class="card group">
    <button class="setrow" data-act="tab" data-id="method">${emo("🧠")}<span class="txt"><b>Como funciona o método</b></span>${ic("right", "go")}</button>
    <button class="setrow" data-act="tab" data-id="progress">${emo("🏅")}<span class="txt"><b>Níveis e conquistas</b><small>Passo +${XPV.step} · aula +${XPV.lesson} · módulo +${XPV.module} · fase +${XPV.phase} XP</small></span>${ic("right", "go")}</button>
  </div>
  <p class="foot">Cada módulo tem várias aulas. Na Fundação e na Mineração, cada aula tem os passos do estudo do texto (áudio, vídeo, Desvendar, Praticar, Dominar, Playlist e, na Fundação, Anki) e só fica verde com todos feitos. O XP e as medalhas são calculados a partir do que você marca.</p>

  <p class="glabel">Conta</p>
  <div class="card group">
    <button class="setrow ${cloudMode ? "danger" : ""}" data-act="logout">${emo(cloudMode ? "🚪" : "👥")}<span class="txt"><b>${cloudMode ? "Sair da conta" : "Trocar de perfil"}</b></span></button>
  </div>`;
}

function celebrateView() {
  const c = celebrate;
  const st = c.phase ? C.STAGES.find((s) => s.n === c.phase) : stageOf(S.cur.module);
  const bl = badgeList(G).filter((b) => c.badges.includes(b.id));
  const lv = levelOf(G.xp);
  let head = "", over = "", title = "", text = "";
  if (c.phase) {
    head = `<div class="cart">${art(st.n)}</div>`;
    over = `Nova fase · Etapa ${st.n}`; title = `Bem-vindo à fase ${st.emoji} ${esc(st.name)}`; text = `${esc(st.resumo)}<br><b>${modsLabel(st)} · ${st.months}</b>`;
  } else if (c.level) {
    head = `<span class="hex big"><b>${c.level}</b><small>nível</small></span>`;
    over = "Subiu de nível!"; title = `${lv.emoji} ${lv.title}`; text = `Você chegou ao nível ${c.level}. Continue assim! Faltam ${fmtInt(lv.toNext)} XP para ${lv.next[1]} ${lv.next[0]}.`;
  } else {
    head = bl.length === 1 ? medal(bl[0], "xl") : `<div class="mrow">${bl.map((b) => medal(b, "lg")).join("")}</div>`;
    over = bl.length === 1 ? `Medalha de ${TIER[bl[0].tier]}` : "Novas conquistas";
    title = bl.length === 1 ? esc(bl[0].name) : `${bl.length} medalhas desbloqueadas!`;
    text = bl.length === 1 ? esc(bl[0].desc) : bl.map((b) => esc(b.name)).join(" · ");
  }
  const extras = [];
  if ((c.phase) && c.level) extras.push(`<span class="cpill">⬆️ Nível ${c.level} · ${lv.emoji} ${lv.title}</span>`);
  if ((c.phase || c.level) && bl.length) extras.push(...bl.map((b) => `<span class="cpill">${b.e} ${esc(b.name)}</span>`));
  return `<div class="celebrate tint" style="${tint(st)}" role="dialog" aria-label="${title.replace(/<[^>]+>/g, "")}">
    <div class="rays"></div>
    <div class="cbox">
      ${head}
      <p class="over">${over}</p>
      <h2>${title}</h2>
      <p>${text}</p>
      ${extras.length ? `<div class="pills">${extras.join("")}</div>` : ""}
      <button class="primary" data-act="celebok">${c.phase ? "Começar 🚀" : "Continuar 🎉"}</button>
    </div>
  </div>`;
}

function gateSheet() {
  const st = C.STAGES.find((x) => x.n === gate);
  if (!st) return "";
  const nx = C.STAGES.find((x) => x.n === st.n + 1);
  const rows = gateGoals(st).map((g) => {
    const v = metric(g.m, st), ok = goalOk(g, st);
    return `<div class="goal ${ok ? "ok" : ""}"><span class="gemo">${ok ? "✅" : "⏳"}</span><span>${esc(g.label)}</span><b>${fmtNum(v)}${g.unit || ""} / ${g.t.toLocaleString("pt-BR")}${g.unit || ""}</b></div>${bar((v / g.t) * 100, ok ? "ok" : "", "")}`;
  }).join("");
  return `<div class="sheetbg" data-act="gateclose"></div>
  <div class="sheet gatesheet tint" style="${tint(st)}" role="dialog" aria-label="Antes de sair da fase ${esc(st.name)}">
    <div class="grab"></div>
    <h3>${st.emoji} Antes de sair da fase ${esc(st.name)}</h3>
    <p class="sub">O método recomenda cumprir as metas da fase antes de avançar${nx ? ` para ${nx.emoji} ${esc(nx.name)}` : ""}:</p>
    <div class="goal ok"><span class="gemo">✅</span><span>Aulas ${st.from === st.to ? `do módulo ${st.from}` : `dos módulos ${st.from}–${st.to}`}</span><b>ok</b></div>
    ${rows}
    <button class="primary" data-act="gatestay">Continuar na fase ${esc(st.name)}</button>
    <button class="secondary" data-act="gatego">Avançar mesmo assim</button>
  </div>`;
}

function shell(inner, enter) {
  const tabs = [["today", "Hoje"], ["playlist", "Playlist"], ["shadow", "Shadowing"], ["progress", "Progresso"], ["method", "Método"], ["history", "Histórico"], ["settings", "Ajustes"]];
  const docked = view === "shadow" && shOpen && SH.videos.some((v) => v.id === shOpen);
  return `<main class="v-${view} ${enter ? "enter" : ""} ${Q.i >= 0 ? "hasmini" : ""} ${docked ? "docked" : ""}">${inner}</main>
  ${miniPlayer()}
  <nav><div>${tabs.map(([id, lb]) => `<button class="${view === id ? "on" : ""}" data-act="tab" data-id="${id}" ${view === id ? 'aria-current="page"' : ""}><span class="pill">${ICON[id]}</span><span>${lb}</span></button>`).join("")}</div></nav>
  ${gate ? gateSheet() : ""}
  ${celebrate ? celebrateView() : ""}`;
}

function countUp(el) {
  const to = Number(el.dataset.count), t0 = performance.now(), dur = 700;
  if (!to || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmtInt(to * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function render() {
  if (!session || !S) return;
  G = game();
  const fn = { today: renderToday, playlist: renderPlaylist, shadow: renderShadow, progress: renderProgress, method: renderMethod, history: renderHistory, settings: renderSettings }[view] || renderToday;
  const key = view + reading + settingsSub + shOpen;
  const enter = key !== lastView; lastView = key;
  const keep = window.scrollY;
  const kept = [...document.querySelectorAll(".sheet textarea, .sheet input")].map((e) => e.value);
  document.documentElement.style.cssText = tint(stageOf(S.cur.module));
  $app.innerHTML = shell(fn(), enter);
  [...document.querySelectorAll(".sheet textarea, .sheet input")].forEach((e, i) => { if (kept[i] != null) e.value = kept[i]; });
  window.scrollTo(0, keep);
  syncDock(); updateMini(); refreshShadowClock();
  // anima anéis e barras do valor anterior até o novo
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $app.querySelectorAll("[data-to]").forEach((e) => { e.style.strokeDashoffset = e.dataset.to; });
    $app.querySelectorAll("[data-w]").forEach((e) => { e.style.width = e.dataset.w + "%"; });
  }));
  if (enter) $app.querySelectorAll("[data-count]").forEach(countUp);
  if ($app.querySelector(".ring.pop")) buzz([15, 30, 15]);
}

/* ───────────────────────── entrada (perfil / login) ───────────────────────── */
function startSession(sess, state) {
  session = sess;
  S = state || newState();
  S.days ||= {}; S.mods ||= {}; S.cur ||= { module: 1 };
  normalizeState();
  view = "today"; viewDate = todayStr(); editing = null; celebrate = null; badgeOpen = ""; gate = null; timerAdj = false; shOpen = ""; ytEdit = "";
  if (sess.mode === "local") initSharedLocal();
  resetShadowSeen();
  timerKind = S.timer ? S.timer.kind : stageOf(S.cur.module).n >= 3 ? "marA" : "aula";
  resetRewards();
  if (session.mode === "local") localStore.save(session.id, S);
  render();
}

function entryHead(sub) {
  return `<img class="logo" src="icons/logo.png" alt="" width="88" height="88">
    <h1>Diário Vergara 5.0</h1>
    <p class="sub">${sub}</p>
    <div class="entry-phases">${C.STAGES.map((st, k) => `<span class="tint" style="${tint(st)};--k:${k}">${art(st.n)}<b>${esc(st.name)}</b></span>`).join("")}</div>`;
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
  SH = loadSharedLocal() || SH_DEFAULT();
  cloud.watchShared(onSharedSnap, onSharedErr);
  let first = true;
  cloud.watch(user.uid, (data) => {
    if (!data) { if (first) { first = false; renderLogin("", true); } return; }
    const editingField = document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
    if (first) { first = false; startSession({ mode: "cloud", id: user.uid, name: data.name }, data.state); }
    else if (!editingField && !drag && !editing) { S = data.state; S.days ||= {}; S.mods ||= {}; normalizeState(); resetRewards(); resetShadowSeen(); render(); }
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
  lastPt = { x: e.clientX, y: e.clientY };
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
  if (a && S) { if (a.closest("summary")) e.preventDefault();   /* botão dentro do título do módulo não abre/fecha a lista */ act(a.dataset.act, a); return; }
  const p = e.target.closest("[data-profile]");
  if (p) { const name = C.PROFILES[Number(p.dataset.profile)]; const id = name.split(" ")[0].toLowerCase(); localStorage.setItem(LS + "last", id); startSession({ mode: "local", id, name }, localStore.load(id)); return; }
  const pn = e.target.closest("[data-pickname]");
  if (pn) { const name = C.PROFILES[Number(pn.dataset.pickname)]; session = { mode: "cloud", id: pendingUser.uid, name }; S = newState(); resetRewards(); resetShadowSeen(); persist(); render(); return; }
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
  else if (f === "plqN") setPlq({ n: Number(el.value) });
  else if (f === "plqMod") setPlq({ mod: el.value });
  else if (f === "plqFrom" || f === "plqTo") {
    const all = playables(), q = plq(), cur = dayList();
    const from = f === "plqFrom" ? el.value : (q.from || (cur[0] || {}).id || ""), to = f === "plqTo" ? el.value : (q.to || (cur[cur.length - 1] || {}).id || "");
    const a = all.findIndex((x) => x.id === from), b = all.findIndex((x) => x.id === to);
    setPlq(a > b && b >= 0 ? { from: to, to: from } : { from, to });   // se inverter, o app acerta a ordem
  }
  else if (f === "module") update((s) => { s.cur.module = Number(el.value); syncToday(s); toast(`Agora no módulo ${el.value}`); });
  else if (f === "marA" || f === "marP") update((s) => { const d = ensureDay(viewDate), m = marOf(d.vals), v = Number(el.value); f === "marA" ? setMar(d, v, m.p) : setMar(d, m.a, v); });
  else if (f === "ankiTotal" || f === "ankiMono") update((s) => {
    const r = regPhrases(), cur = ankiCards(), a = (s.anki ||= {});
    const v = el.value === "" ? null : Math.max(0, Math.floor(Number(el.value) || 0));
    if (f === "ankiTotal") { a.total = v; a.base = r.all; if (a.mono == null) { a.mono = cur.mono; } a.monoBase = r.mono; }
    else { a.mono = v ?? 0; a.monoBase = r.mono; if (a.total == null) { a.total = cur.total; a.base = r.all; } }
    a.date = todayStr();
    if (a.total == null) s.anki = null;
    toast("🃏 Total do Anki atualizado");
  });
  else if (f === "import") {
    const file = el.files[0]; if (!file) return;
    file.text().then((t) => {
      try {
        const data = JSON.parse(t);
        if (!data.state || !data.state.days) throw new Error("arquivo inválido");
        if (!confirm("Substituir TODOS os seus registros atuais pelo backup?")) return;
        S = data.state; persist(); resetRewards(); resetShadowSeen(); render(); toast("Backup importado ✅");
      } catch { toast("Arquivo de backup inválido."); }
    });
  } else {
    update((s) => { ensureDay(viewDate).vals[f] = Math.max(0, Math.floor(Number(el.value) || 0)); });
  }
});

/* ───────────────────────── dados compartilhados (os dois perfis) ─────────────────────────
   Vídeos de shadowing e configuração da Playlist ficam num documento comum:
   na nuvem em shared/app (Firestore); no modo local em vergara5:shared. */
const SHARED_LS = LS + "shared", SHARED_PENDING = LS + "sharedPending";
const SH_DEFAULT = () => ({
  videos: [
    { id: "ZS4TmqRH4kU", start: 0, title: "Improve English Fluency with Real Life English Sentences | B2 English Shadowing Practice", ch: "English Fluency Teacher", level: "B2", by: "", at: "2026-12-10" },
    { id: "nw6e6jgfPi8", start: 0, title: "Improve English Listening with Shadowing Practice | Repeat After Me Twice", ch: "English Fluency Teacher", level: "", by: "", at: "2026-12-10" },
  ],
  drive: {},
});
let SH = SH_DEFAULT();
let sharedErr = "";        // erro de permissão na nuvem (regras do Firestore ainda não atualizadas)
function cleanShared(x) { const o = x && typeof x === "object" ? x : SH_DEFAULT(); o.videos = Array.isArray(o.videos) ? o.videos.filter((v) => v && v.id) : []; o.drive = o.drive && typeof o.drive === "object" ? o.drive : {}; return o; }
function loadSharedLocal() { try { const j = JSON.parse(localStorage.getItem(SHARED_LS)); return j ? cleanShared(j) : null; } catch { return null; } }
function initSharedLocal() { SH = loadSharedLocal() || SH_DEFAULT(); }
function mergeShared(base, extra) {
  const out = cleanShared(JSON.parse(JSON.stringify(base)));
  const ids = new Set(out.videos.map((v) => v.id));
  for (const v of (extra.videos || [])) if (!ids.has(v.id)) out.videos.push(v);
  for (const [k, v] of Object.entries(extra.drive || {})) if (v && !out.drive[k]) out.drive[k] = v;
  return out;
}
function setShared(fn) {
  const next = cleanShared(JSON.parse(JSON.stringify(SH)));
  fn(next);
  SH = cleanShared(next);
  render();
  if (!session || session.mode === "local" || !cloud) { localStorage.setItem(SHARED_LS, JSON.stringify(SH)); return; }
  cloud.saveShared(SH).then(() => { if (sharedErr) { sharedErr = ""; render(); } }, (e) => {
    sharedErr = (e && e.code) || "erro";
    localStorage.setItem(SHARED_LS, JSON.stringify(SH)); localStorage.setItem(SHARED_PENDING, "1");
    render();
  });
}
function onSharedSnap(data) {
  sharedErr = "";
  let next = data ? cleanShared(data) : SH_DEFAULT();
  if (localStorage.getItem(SHARED_PENDING)) {   // o que foi salvo só neste aparelho enquanto as regras não deixavam
    const local = loadSharedLocal();
    localStorage.removeItem(SHARED_PENDING);
    if (local) { next = mergeShared(next, local); cloud.saveShared(next).catch(() => {}); }
  }
  SH = next;
  const typing = document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
  if (S && !typing) render();
}
function onSharedErr(e) {
  sharedErr = (e && e.code) || "erro";
  SH = loadSharedLocal() || SH;
  if (S) render();
}
function sharedBanner() {
  if (!sharedErr) return "";
  return `<p class="band warn">${emo("⚠️", "xs")}<span>${sharedErr === "permission-denied"
    ? "A nuvem ainda não aceita a biblioteca compartilhada: falta atualizar as regras do Firestore (passo a passo que te mandei). Enquanto isso, o que você adiciona fica salvo só neste aparelho e é enviado sozinho quando as regras forem atualizadas."
    : "Não foi possível sincronizar a biblioteca compartilhada agora. O que você adiciona fica salvo neste aparelho."}</span></p>`;
}

/* ───────────────────────── Shadowing (YouTube) ───────────────────────── */
function ytParse(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  if (/^[\w-]{11}$/.test(s)) return { id: s, start: 0 };
  let u; try { u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s); } catch { return null; }
  const h = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  let id = "";
  if (h === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (h === "youtube.com" || h === "youtube-nocookie.com") id = u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/) || [])[1] || "";
  if (!/^[\w-]{11}$/.test(id)) return null;
  const t = u.searchParams.get("t") || u.searchParams.get("start") || "";
  const m = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  const start = m ? (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0) : 0;
  return { id, start };
}
const ytThumb = (id) => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const ytWatch = (v) => `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ""}`;
async function ytInfo(id) {
  const url = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  for (const ep of [`https://www.youtube.com/oembed?format=json&url=${url}`, `https://noembed.com/embed?url=${url}`]) {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
      const r = await fetch(ep, { signal: ctl.signal }); clearTimeout(t);
      if (!r.ok) continue;
      const j = await r.json();
      if (j && j.title) return { title: String(j.title), ch: String(j.author_name || "") };
    } catch {}
  }
  return null;
}

function addVideos() {
  const box = document.getElementById("yt-links"), tEl = document.getElementById("yt-title"), lEl = document.getElementById("yt-level");
  const lines = (box ? box.value : "").split(/[\s,]+/).map((x) => x.trim()).filter(Boolean);
  if (!lines.length) { toast("Cole pelo menos um link do YouTube."); return; }
  const have = new Set(SH.videos.map((v) => v.id));
  const add = [], bad = [], dup = [];
  for (const l of lines) {
    const p = ytParse(l);
    if (!p) { bad.push(l); continue; }
    if (have.has(p.id) || add.some((a) => a.id === p.id)) { dup.push(p.id); continue; }
    add.push(p);
  }
  const title = tEl ? tEl.value.trim() : "", level = lEl ? lEl.value : "";
  if (add.length) {
    setShared((sh) => { for (const p of add) sh.videos.unshift({ id: p.id, start: p.start, title: add.length === 1 ? title : "", ch: "", level, by: firstName(session.name), at: todayStr() }); });
    if (box) box.value = ""; if (tEl) tEl.value = "";
    for (const p of add) ytInfo(p.id).then((info) => {
      if (!info) return;
      const cur = SH.videos.find((v) => v.id === p.id);
      if (cur && (!cur.title || !cur.ch)) setShared((sh) => { const v = sh.videos.find((x) => x.id === p.id); if (v) { if (!v.title) v.title = info.title; if (!v.ch) v.ch = info.ch; } });
    });
  }
  const msg = [];
  if (add.length) msg.push(`${add.length} ${add.length === 1 ? "vídeo adicionado" : "vídeos adicionados"} ✅`);
  if (dup.length) msg.push(`${dup.length} já ${dup.length === 1 ? "estava" : "estavam"} na lista`);
  if (bad.length) msg.push(`${bad.length} ${bad.length === 1 ? "link inválido" : "links inválidos"}`);
  toast(msg.join(" · "));
}

// progresso de cada pessoa (S.shadow): { days: {data: segundos}, videos: {id: {secs, days:{data:1}, mastered, steps:{data:{in,sh,out}}}} }
const SH_GOAL = 15;   // minutos por dia (10–15 min rendem mais que uma sessão longa)
function shStats() {
  const sh = S.shadow || {}, days = sh.days || {}, vids = sh.videos || {};
  const on = new Set(Object.keys(days).filter((d) => days[d] >= 60));
  let d = todayStr(); if (!on.has(d)) d = addDays(d, -1);
  let streak = 0; while (on.has(d)) { streak++; d = addDays(d, -1); }
  const total = Object.values(days).reduce((a, b) => a + Number(b || 0), 0);
  return {
    on, streak, best: runsOf(on), total, today: Number(days[todayStr()] || 0), daysCount: on.size,
    goalDays: Object.values(days).filter((s) => s >= SH_GOAL * 60).length,
    mastered: Object.values(vids).filter((v) => v && v.mastered).length,
  };
}
const SH_BADGES = [
  { id: "sh1", e: "🎙️", name: "Primeiro treino", desc: "Treine shadowing por pelo menos 1 minuto", tier: 1, v: (s) => s.daysCount, t: 1 },
  { id: "shgoal", e: "🎯", name: "Meta do dia", desc: `Faça ${SH_GOAL} minutos num dia`, tier: 1, v: (s) => s.goalDays, t: 1 },
  { id: "shs3", e: "🔥", name: "Embalado", desc: "3 dias seguidos de shadowing", tier: 1, v: (s) => s.best, t: 3 },
  { id: "shs7", e: "🗓️", name: "Semana de sombra", desc: "7 dias seguidos de shadowing", tier: 2, v: (s) => s.best, t: 7 },
  { id: "shs30", e: "🌟", name: "Sombra fiel", desc: "30 dias seguidos de shadowing", tier: 3, v: (s) => s.best, t: 30 },
  { id: "shh1", e: "⏱️", name: "1 hora", desc: "1 hora de shadowing no total", tier: 1, v: (s) => s.total / 3600, t: 1 },
  { id: "shh5", e: "⏳", name: "5 horas", desc: "5 horas de shadowing no total", tier: 2, v: (s) => s.total / 3600, t: 5 },
  { id: "shh20", e: "🏅", name: "20 horas", desc: "20 horas de shadowing no total", tier: 3, v: (s) => s.total / 3600, t: 20 },
  { id: "shm1", e: "🏆", name: "Primeiro dominado", desc: "Marque 1 vídeo como dominado", tier: 2, v: (s) => s.mastered, t: 1 },
  { id: "shm5", e: "👑", name: "Cinco dominados", desc: "Marque 5 vídeos como dominados", tier: 4, v: (s) => s.mastered, t: 5 },
];
const shBadgeList = (s) => SH_BADGES.map((b) => { const v = b.v(s); return { ...b, v, got: v >= b.t, pct: Math.min(100, (v / b.t) * 100) }; });
let shSeen = new Set();
function resetShadowSeen() { shSeen = new Set(shBadgeList(shStats()).filter((b) => b.got).map((b) => b.id)); }
function checkShadowBadges() {
  const fresh = shBadgeList(shStats()).filter((b) => b.got && !shSeen.has(b.id));
  if (!fresh.length) return;
  fresh.forEach((b) => shSeen.add(b.id));
  toast(`🏅 Medalha de shadowing: ${fresh.map((b) => `${b.e} ${b.name}`).join(" · ")}`);
  sparkAt(innerWidth / 2, innerHeight / 3); buzz([15, 30, 15]);
}
function shVid(s, id) { const sh = (s.shadow ||= {}); sh.videos ||= {}; return (sh.videos[id] ||= {}); }
function addShadowSecs(id, sec) {
  if (!S || !id || sec <= 0) return;
  const d = todayStr(), sh = (S.shadow ||= {});
  sh.days ||= {}; sh.days[d] = Number(sh.days[d] || 0) + sec;
  const v = shVid(S, id); v.secs = Number(v.secs || 0) + sec; v.days ||= {}; v.days[d] = 1;
  persist(); refreshShadowClock(); checkShadowBadges();
}
const fmtDur = (sec) => { if (sec > 0 && sec < 60) return `${Math.round(sec)} s`; const m = Math.round(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? pad(m % 60) : ""}` : `${m} min`; };

// player do YouTube: fica fora do #app para não recarregar o vídeo a cada atualização da tela
let shOpen = "";           // vídeo aberto
let shAdj = false;         // ajuste manual dos minutos de hoje
let ytPlayer = null, ytApi = null, ytT0 = 0, ytCountable = true;
const dock = () => document.getElementById("ytdock");
function loadYT() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApi) return ytApi;
  ytApi = new Promise((res, rej) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (typeof prev === "function") prev(); res(window.YT); };
    const sc = document.createElement("script");
    sc.src = "https://www.youtube.com/iframe_api"; sc.async = true;
    sc.onerror = () => { ytApi = null; rej(new Error("yt")); };
    document.head.appendChild(sc);
    setTimeout(() => { if (!(window.YT && window.YT.Player)) { ytApi = null; rej(new Error("timeout")); } }, 12000);
  });
  return ytApi;
}
function flushYT(cap = 120) {
  if (!ytT0) return;
  const sec = Math.min(cap, Math.round((Date.now() - ytT0) / 1000));
  ytT0 = 0;
  if (sec > 0 && dock() && dock().dataset.vid) addShadowSecs(dock().dataset.vid, sec);
}
function onYTState(e) {
  if (e.data === 1) { if (!ytT0) ytT0 = Date.now(); if (!audioEl.paused) audioEl.pause(); }
  else flushYT();
}
function openDock(v) {
  const d = dock(); if (!d) return;
  d.dataset.vid = v.id; d.hidden = false; ytCountable = true;
  d.innerHTML = `<button class="back" data-act="shclose">${ic("left")}Shadowing</button><div class="ytwrap"><div id="ytp"></div></div>`;
  const plain = () => {
    const el = document.getElementById("ytp");
    if (!el || d.dataset.vid !== v.id) return;
    el.outerHTML = `<iframe src="https://www.youtube.com/embed/${v.id}?playsinline=1&rel=0${v.start ? `&start=${v.start}` : ""}" title="${esc(v.title || "Vídeo do YouTube")}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    ytCountable = false; render();
  };
  loadYT().then((YT) => {
    if (d.dataset.vid !== v.id || !document.getElementById("ytp")) return;
    try {
      ytPlayer = new YT.Player("ytp", { videoId: v.id, playerVars: { playsinline: 1, rel: 0, start: v.start || 0 }, events: { onStateChange: onYTState } });
    } catch { plain(); }
  }).catch(plain);
}
function closeDock() {
  const d = dock(); if (!d || !d.dataset.vid) return;
  flushYT();
  try { if (ytPlayer && ytPlayer.destroy) ytPlayer.destroy(); } catch {}
  ytPlayer = null; d.innerHTML = ""; d.hidden = true; delete d.dataset.vid;
}
function syncDock() {
  const want = view === "shadow" && shOpen ? SH.videos.find((v) => v.id === shOpen) : null;
  if (view === "shadow" && shOpen && !want) shOpen = "";   // o vídeo foi removido da biblioteca
  const d = dock(); if (!d) return;
  if (!want) { closeDock(); return; }
  if (d.dataset.vid !== want.id) { closeDock(); openDock(want); }
}
function refreshShadowClock() {
  const el = document.querySelector("[data-shclock]");
  if (!el || !S) return;
  const v = (((S.shadow || {}).videos || {})[shOpen]) || {};
  const live = ytT0 ? Math.min(120, Math.round((Date.now() - ytT0) / 1000)) : 0;
  const today = Number(((S.shadow || {}).days || {})[todayStr()] || 0) + live;
  el.textContent = `${fmtClock(today * 1000)} hoje · ${fmtDur(Number(v.secs || 0) + live)} neste vídeo`;
}
setInterval(() => {
  if (ytT0 && Date.now() - ytT0 >= 30000) { flushYT(); if (ytPlayer && ytPlayer.getPlayerState && ytPlayer.getPlayerState() === 1) ytT0 = Date.now(); }
  refreshShadowClock();
}, 1000);
document.addEventListener("visibilitychange", () => { if (document.hidden) { flushYT(); } else if (ytPlayer && ytPlayer.getPlayerState && ytPlayer.getPlayerState() === 1 && !ytT0) ytT0 = Date.now(); });

const SH_STEPS = [["in", "👂", "Input", "Ouvir e entender o trecho (com legenda em inglês)"], ["sh", "🗣️", "Shadowing", "Falar junto, imitando ritmo, entonação e pausas"], ["out", "💬", "Output", "Falar sozinho: frases suas com as expressões do vídeo"]];

function shadowPlayerView(v) {
  const p = (((S.shadow || {}).videos || {})[v.id]) || {};
  const st = ((p.steps || {})[todayStr()]) || {};
  const nDays = Object.keys(p.days || {}).length;
  return `
  <div class="shinfo">
    <h1 class="shtitle">${esc(v.title || "Vídeo do YouTube")}</h1>
    <p class="sub">${[v.ch, v.level ? `Nível ${v.level}` : ""].filter(Boolean).map(esc).join(" · ")}</p>
    <p class="shclock">⏱️ <span data-shclock>—</span></p>
    ${ytCountable ? "" : `<p class="band">${emo("ℹ️", "xs")}<span>Não deu para contar o tempo automaticamente neste vídeo. Ajuste os minutos de hoje na aba Shadowing.</span></p>`}
    <a class="textbtn ytlink" href="${ytWatch(v)}" target="_blank" rel="noopener">${ic("right")}Abrir no app do YouTube</a>
  </div>
  <section class="card">
    <div class="cardhead"><span class="cardemo">🎯</span><div><h3>Treino de hoje</h3></div></div>
    <div class="group">${SH_STEPS.filter(([k]) => k === "sh").map(([k, e, t, h]) => row({ k: "shstep", id: k, done: !!st[k], title: t, lead: emo(e), hint: esc(h) })).join("")}</div>
  </section>
  <section class="card">
    <div class="cardhead"><span class="cardemo">📈</span><div><h3>Seu progresso neste vídeo</h3><p class="sub">${nDays ? `Treinado em ${nDays} ${nDays === 1 ? "dia" : "dias"} · ${fmtDur(Number(p.secs || 0))}` : "Primeiro treino com este vídeo"}</p></div></div>
    <p class="sub">Fique no mesmo vídeo por alguns dias. Quando conseguir acompanhar o trecho todo com naturalidade, marque como dominado.</p>
    <button class="${p.mastered ? "secondary" : "primary"}" data-act="shmaster">${p.mastered ? `✅ Dominado em ${br(p.mastered)} · desmarcar` : "🏆 Marcar como dominado"}</button>
  </section>`;
}

function renderShadow() {
  const v = shOpen && SH.videos.find((x) => x.id === shOpen);
  if (v) return shadowPlayerView(v);
  const s = shStats();
  const bl = shBadgeList(s), got = bl.filter((b) => b.got).length;
  const t = todayStr(), ws = weekStart(t);
  const week = Array.from({ length: 7 }, (_, k) => { const d = addDays(ws, k), on = s.on.has(d), fut = d > t; return `<span class="wd ${on ? "on" : ""} ${d === t ? "today" : ""} ${fut ? "fut" : ""}"><i>${on ? "🎙️" : fut ? "" : "·"}</i><small>${"DSTQQSS"[k]}</small></span>`; }).join("");
  const prog = (S.shadow || {}).videos || {};
  const vids = SH.videos.map((x) => {
    const p = prog[x.id] || {}, nd = Object.keys(p.days || {}).length;
    return `<button class="vcard ${p.mastered ? "mastered" : ""}" data-act="shopen" data-id="${esc(x.id)}">
      <span class="vthumb"><img src="${ytThumb(x.id)}" alt="" loading="lazy" referrerpolicy="no-referrer"><i class="play">▶</i>${p.mastered ? `<em class="vbadge">✅ Dominado</em>` : nd ? `<em class="vbadge">🗓️ ${nd} ${nd === 1 ? "dia" : "dias"}</em>` : `<em class="vbadge new">Novo</em>`}</span>
      <span class="vtxt"><b>${esc(x.title || "Vídeo do YouTube")}</b><small>${[x.level ? `Nível ${x.level}` : "", p.secs ? `⏱️ ${fmtDur(p.secs)}` : "", x.ch].filter(Boolean).map(esc).join(" · ")}</small></span>
    </button>`;
  }).join("");
  return `
  ${top("Shadowing", "Ouça, imite, fale")}
  ${sharedBanner()}
  <section class="shhero">
    <div class="shstats">
      <div><b>${s.streak}</b><small>🔥 dias seguidos</small></div>
      <div><b>${Math.floor(s.today / 60)}<em>/${SH_GOAL}</em></b><small>⏱️ min hoje</small></div>
      <div><b>${fmtNum(s.total / 3600)}h</b><small>⏳ no total</small></div>
      <div><b>${s.mastered}</b><small>🏆 dominados</small></div>
    </div>
    ${bar((s.today / (SH_GOAL * 60)) * 100, s.today >= SH_GOAL * 60 ? "ok light" : "light", "shtoday")}
    <div class="week">${week}</div>
    <p class="shadj"><button class="textbtn" data-act="shadj">${shAdj ? "Fechar ajuste" : "Ajustar minutos de hoje"}</button></p>
    ${shAdj ? `<div class="marline"><span class="ml">Minutos de hoje</span><div class="stepper sm">
      <button class="stp" data-act="shadd" data-n="-5" aria-label="Menos 5 minutos" ${s.today <= 0 ? "disabled" : ""}>${ic("minus")}</button>
      <input type="number" value="${Math.floor(s.today / 60)}" readonly aria-label="Minutos de shadowing hoje">
      <button class="stp" data-act="shadd" data-n="5" aria-label="Mais 5 minutos">${ic("plus")}</button></div></div>` : ""}
  </section>
  <details class="card howto">
    <summary><span class="cardemo">🧭</span><span><b>Como treinar</b><small>os 5 passos do método e dicas</small></span>${ic("chev")}</summary>
    <ol class="steplist">
      <li><b>📄 Um texto com áudio:</b> de preferência curto e que você já estudou e domina.</li>
      <li><b>👂 Ler e ouvir:</b> algumas vezes, prestando muita atenção na entonação e na pronúncia.</li>
      <li><b>📖🗣️ Falar junto lendo:</b> leia junto com o narrador, imitando ritmo e entonação, até quase decorar.</li>
      <li><b>🗣️ Falar junto sem ler:</b> fale com o narrador, na mesma velocidade, várias e várias vezes.</li>
      <li><b>🎤 Falar sozinho:</b> sem ler e sem ouvir, com a mesma velocidade, entonação, ritmo e pronúncia.</li>
    </ol>
    <ul class="tiplist">
      <li>${emo("✂️", "sm")}<span>Trechos curtos: de 30 segundos a 1 minuto. Use a barra do vídeo para voltar.</span></li>
      <li>${emo("📅", "sm")}<span>Fique no mesmo vídeo por alguns dias.</span></li>
      <li>${emo("🧠", "sm")}<span>Não repita sem entender: compreenda antes de imitar.</span></li>
      <li>${emo("🎭", "sm")}<span>Imite, não só repita: ligações, reduções e a "música" da frase.</span></li>
      <li>${emo("⏱️", "sm")}<span>10 a 15 minutos por dia rendem mais que uma sessão longa por semana. Se estiver rápido, diminua a velocidade na engrenagem do player.</span></li>
    </ul>
  </details>
  <section class="card shaulas">
    <div class="cardhead"><span class="cardemo">🎧</span><div><h3>Shadowing com as suas aulas</h3><p class="sub">O método indica um texto que você já estudou e domina: os áudios das suas aulas são ideais.</p></div></div>
    <ol class="steplist">
      <li>Na Playlist, abra a aula e toque no ▶ dela (ou numa frase).</li>
      <li>No player, ligue o <b>🔁 Repetir</b> para treinar sem parar.</li>
    </ol>
    <button class="secondary" data-act="tab" data-id="playlist">Abrir a Playlist</button>
  </section>
  <h2 class="sect">🎬 Vídeos <small>${SH.videos.length}</small><button class="textbtn sectbtn" data-act="shmanage">${ic("plus")}Adicionar</button></h2>
  ${SH.videos.length ? `<div class="vgrid">${vids}</div>` : `<section class="card empty"><span class="bigemo">🎬</span><p>Nenhum vídeo ainda.<br>Adicione links do YouTube em Ajustes.</p><button class="primary" data-act="shmanage">Adicionar vídeos</button></section>`}
  <h2 class="sect">🏅 Medalhas do shadowing <small>${got} de ${bl.length}</small></h2>
  <section class="card medals"><div class="mgrid">${bl.map((b) => `<div class="mcell ${b.got ? "got" : ""}" title="${esc(b.desc)}">${medal(b)}<b>${esc(b.name)}</b>${b.got ? `<small>${TIER[b.tier]}</small>` : `<span class="mprog"><i style="width:${b.pct}%"></i></span>`}<small class="mdesc">${esc(b.desc)}</small></div>`).join("")}</div></section>`;
}

let ytEdit = "";   // vídeo em edição (folha)
let ytDelArm = false;
function videosView() {
  const lv = ["A1", "A2", "B1", "B2", "C1", "C2"];
  return `<div class="reader">
    <button class="back" data-act="sub" data-id="">${ic("left")}Ajustes</button>
    <h1 class="rtitle">🎬 Vídeos de shadowing</h1>
    <p class="sub">Cole links do YouTube (pode ser vários, um por linha). Eles aparecem na aba Shadowing na hora, para você e a Karoline.</p>
    ${sharedBanner()}
    <section class="card form">
      <label class="notelabel">Links do YouTube<textarea id="yt-links" rows="3" placeholder="https://www.youtube.com/watch?v=…&#10;https://youtu.be/…"></textarea></label>
      <label class="notelabel">Título (opcional, para 1 link)<input id="yt-title" type="text" placeholder="Se deixar vazio, o app busca o título do vídeo"></label>
      <label class="notelabel">Nível (opcional)<select id="yt-level"><option value="">—</option>${lv.map((x) => `<option>${x}</option>`).join("")}</select></label>
      <button class="primary" data-act="ytadd">${ic("plus")}Adicionar</button>
    </section>
    <h2 class="sect">Na biblioteca <small>${SH.videos.length}</small></h2>
    ${SH.videos.length ? `<div class="card group navlist">${SH.videos.map((v, k) => `<div class="setrow vrow">
      <img class="vmini" src="${ytThumb(v.id)}" alt="" loading="lazy" referrerpolicy="no-referrer">
      <span class="txt"><b>${esc(v.title || "Vídeo do YouTube")}</b><small>${[v.level ? `Nível ${v.level}` : "", v.by ? `por ${v.by}` : "", v.at ? br(v.at) : ""].filter(Boolean).map(esc).join(" · ")}</small></span>
      <span class="vacts">
        <button class="iconbtn" data-act="ytmove" data-id="${esc(v.id)}" data-n="-1" aria-label="Subir" ${k === 0 ? "disabled" : ""}>${ic("chev", "up")}</button>
        <button class="iconbtn" data-act="ytmove" data-id="${esc(v.id)}" data-n="1" aria-label="Descer" ${k === SH.videos.length - 1 ? "disabled" : ""}>${ic("chev")}</button>
        <button class="iconbtn" data-act="ytedit" data-id="${esc(v.id)}" aria-label="Editar">${ic("edit")}</button>
      </span></div>`).join("")}</div>` : `<section class="card empty"><p>Nenhum vídeo na biblioteca.</p></section>`}
    ${ytEdit ? ytEditSheet() : ""}
  </div>`;
}
function ytEditSheet() {
  const v = SH.videos.find((x) => x.id === ytEdit); if (!v) return "";
  const lv = ["A1", "A2", "B1", "B2", "C1", "C2"];
  return `<div class="sheetbg" data-act="ytclose"></div>
  <div class="sheet" role="dialog" aria-label="Editar vídeo">
    <div class="grab"></div>
    <h3>✏️ Editar vídeo</h3>
    <label class="notelabel">Título<input id="ye-title" type="text" value="${esc(v.title)}"></label>
    <label class="notelabel">Nível<select id="ye-level"><option value="">—</option>${lv.map((x) => `<option ${v.level === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
    <button class="primary" data-act="ytsave">Salvar</button>
    <button class="secondary danger" data-act="ytdel">Remover da biblioteca</button>
    <button class="secondary" data-act="ytclose">Cancelar</button>
  </div>`;
}

/* ───────────────────────── Playlist (áudios no Google Drive) ─────────────────────────
   A pasta fica compartilhada como "qualquer pessoa com o link" e o app lê com uma chave
   de API do Google (grátis, sem cartão). Os áudios tocam direto do Drive. */
const audioEl = new Audio();
audioEl.preload = "auto";
const TREE_LS = LS + "drivetree", DURS_LS = LS + "durs";
let driveTree = null;      // { folder, at, root }
let driveScan = null;      // { done, total } enquanto lê o Drive
let driveErr = "";
let driveTried = "";       // pasta já atualizada nesta sessão
let openGroups = new Set(), openFolders = new Set();
let Q = { list: [], i: -1, kind: "", errs: 0 };
let durs = {};
try { driveTree = JSON.parse(localStorage.getItem(TREE_LS)) || null; } catch {}
try { durs = JSON.parse(localStorage.getItem(DURS_LS)) || {}; } catch {}

function driveFolderId(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/\/folders\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/);
  if (m) return m[1];
  return /^[\w-]{10,}$/.test(s) ? s : "";
}
const driveReady = () => !!(SH.drive && SH.drive.key && SH.drive.folder);
const AUDIO_RE = /\.(mp3|m4a|mp4|aac|wav|ogg|oga|opus|webm|flac)$/i;
const isAudio = (f) => /^(audio|video)\//.test(f.mimeType || "") || AUDIO_RE.test(f.name || "");
const natSort = (a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true, sensitivity: "base" });
const audioUrl = (id) => `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(SH.drive.key)}`;
const trackName = (n) => String(n || "").replace(AUDIO_RE, "");

async function gdrive(params) {
  const u = new URL("https://www.googleapis.com/drive/v3/files");
  for (const [k, v] of Object.entries({ ...params, key: SH.drive.key })) u.searchParams.set(k, v);
  let r;
  try { r = await fetch(u); } catch { throw Object.assign(new Error("rede"), { status: 0 }); }
  if (!r.ok) {
    let msg = ""; try { msg = (await r.json()).error.message || ""; } catch {}
    throw Object.assign(new Error(msg), { status: r.status });
  }
  return r.json();
}
async function listChildren(id) {
  const out = []; let pt = "";
  do {
    const j = await gdrive({ q: `'${id}' in parents and trashed = false`, fields: "nextPageToken,files(id,name,mimeType,size,videoMediaMetadata(durationMillis))", pageSize: "1000", supportsAllDrives: "true", includeItemsFromAllDrives: "true", ...(pt ? { pageToken: pt } : {}) });
    out.push(...(j.files || [])); pt = j.nextPageToken || "";
  } while (pt);
  return out;
}
function driveErrMsg(e) {
  const st = e && e.status, m = (e && e.message) || "";
  if (st === 0) return "Sem internet agora. Tente de novo quando estiver conectado.";
  if (st === 400 && /key/i.test(m)) return "A chave da API não é válida. Confira se copiou a chave inteira.";
  if (st === 403 && /not been used|disabled|API has not/i.test(m)) return "A Google Drive API não está ativada no projeto da chave. Ative em APIs e serviços → Biblioteca → Google Drive API.";
  if (st === 403 && /referer|referrer|blocked/i.test(m)) return "A chave tem restrição de site que não inclui este endereço. Confira as restrições da chave.";
  if (st === 403) return "Sem permissão para ler a pasta. Confira se ela está compartilhada como “Qualquer pessoa com o link”.";
  if (st === 404) return "Pasta não encontrada. Confira o link da pasta e se ela está compartilhada como “Qualquer pessoa com o link”.";
  return `Não foi possível ler o Drive (${st || "erro"}${m ? `: ${m}` : ""}).`;
}
async function scanDrive() {
  if (!driveReady() || driveScan) return;
  const folder = SH.drive.folder;
  driveErr = ""; driveScan = { done: 0, total: 1 }; driveTried = folder; render();
  try {
    const root = { id: folder, name: "", folders: [], files: [] };
    // várias pastas lidas em paralelo (cada pasta é uma chamada à API)
    const queue = [[root, 0]];
    await new Promise((resolve, reject) => {
      let active = 0, failed = false;
      const pump = () => {
        if (failed) return;
        if (!queue.length && !active) { resolve(); return; }
        while (active < 6 && queue.length) {
          const [node, depth] = queue.shift();
          active++;
          listChildren(node.id).then((kids) => {
            for (const k of kids) {
              if (k.mimeType === "application/vnd.google-apps.folder") {
                if (depth < 5) { const n = { id: k.id, name: k.name, folders: [], files: [] }; node.folders.push(n); queue.push([n, depth + 1]); driveScan.total++; }
              } else if (isAudio(k)) node.files.push({ id: k.id, name: k.name, size: Number(k.size || 0), ms: Number((k.videoMediaMetadata || {}).durationMillis || 0) });
            }
            node.folders.sort(natSort); node.files.sort(natSort);
            driveScan.done++; active--;
            const el = document.querySelector("[data-scan]"); if (el) el.textContent = `${driveScan.done}/${driveScan.total}`;
            pump();
          }, (e) => { failed = true; reject(e); });
        }
      };
      pump();
    });
    if (SH.drive.folder !== folder) return;   // a pasta mudou enquanto lia
    driveTree = { folder, at: Date.now(), root };
    try { localStorage.setItem(TREE_LS, JSON.stringify(driveTree)); } catch {}
    const n = playables().reduce((a, f) => a + f.files.length, 0);
    toast(n ? `🎵 ${n} áudios encontrados` : "Nenhum áudio encontrado nessa pasta.");
  } catch (e) {
    driveErr = driveErrMsg(e);
  } finally {
    driveScan = null; render();
    if (driveReady() && SH.drive.folder !== folder) setTimeout(scanDrive, 0);   // trocou de pasta no meio da leitura
  }
}
// pastas que têm áudios, com o caminho a partir da pasta principal
function playables() {
  const out = [];
  if (!driveTree || !driveTree.root || driveTree.folder !== SH.drive.folder) return out;
  const walk = (node, path) => {
    if (node.files.length) out.push({ id: node.id, name: node.name || "Pasta principal", path, files: node.files });
    for (const f of node.folders) walk(f, [...path, f.name]);
  };
  walk(driveTree.root, []);
  return out;
}
const trackSecs = (f) => durs[f.id] || (f.ms ? f.ms / 1000 : 0) || (f.size ? f.size / 16000 : 30);
const fmtTime = (s) => { s = Math.max(0, Math.floor(s || 0)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

// playlist do dia: tudo o que foi subido, sempre do 1º áudio da 1ª aula até o último da última aula
// (ou um recorte escolhido no filtro). Cada pessoa tem o seu filtro (S.plq) e o ponto onde parou (S.plpos).
const PLQ_LAST = [3, 5, 10, 15, 20, 30, 50, 100];
const plq = () => ({ mode: "all", n: 10, mod: "", from: "", to: "", ...(S.plq || {}) });
const folderLabel = (f) => (f.path.length ? f.path.join(" · ") : f.name);
const plMods = (all) => [...new Set(all.filter((f) => f.path.length > 1).map((f) => f.path[0]))];
function dayList() {
  const all = playables(), q = plq();
  if (!all.length) return [];
  if (q.mode === "last") return all.slice(-Math.max(1, Number(q.n) || 10));
  if (q.mode === "module") { const mods = plMods(all), m = mods.includes(q.mod) ? q.mod : mods[0]; const fs = all.filter((f) => f.path.length > 1 && f.path[0] === m); return fs.length ? fs : all; }
  if (q.mode === "range") {
    let a = all.findIndex((f) => f.id === q.from), b = all.findIndex((f) => f.id === q.to);
    if (a < 0) a = 0; if (b < 0) b = all.length - 1; if (a > b) [a, b] = [b, a];
    return all.slice(a, b + 1);
  }
  return all;
}
const plSig = () => JSON.stringify(plq());
function resumeAt(list) {   // frase onde parou, se ela ainda faz parte da playlist de hoje
  const p = S.plpos; if (!p || p.sig !== plSig()) return -1;
  const k = list.findIndex((t) => t.id === p.id);
  return k > 0 ? k : -1;
}
function setPlq(patch) { update((s) => { s.plq = { ...plq(), ...patch }; }); }
function playList(list, i = 0, kind = "") {
  if (!list.length) return;
  Q = { list, i: Math.max(0, Math.min(i, list.length - 1)), kind, errs: 0, rep: kind !== "mine" && !!Q.rep };
  loadTrack(true);
}
function loadTrack(play) {
  const t = Q.list[Q.i]; if (!t) return;
  audioEl.src = audioUrl(t.id);
  if (play) { const p = audioEl.play(); if (p && p.catch) p.catch(() => {}); }
  if (Q.kind === "mine" && S) { S.plpos = { id: t.id, sig: plSig(), at: todayStr() }; persist(); }   // guarda onde parou
  if (ytPlayer && ytPlayer.pauseVideo) { try { ytPlayer.pauseVideo(); } catch {} }
  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: trackName(t.name), artist: t.path.join(" · ") || "Playlist", album: "Diário Vergara", artwork: [{ src: "icons/icon-512.png", sizes: "512x512", type: "image/png" }] });
    } catch {}
  }
  render();
}
function nextTrack(auto) {
  if (Q.i < Q.list.length - 1) { Q.i++; loadTrack(true); return; }
  if (auto && Q.rep && Q.kind !== "mine" && Q.errs < 3) { Q.i = 0; loadTrack(true); return; }   // 🔁 repetir (shadowing, praticar)
  if (auto) {
    const kind = Q.kind;
    Q = { list: [], i: -1, kind: "", errs: 0 }; audioEl.removeAttribute("src"); audioEl.load(); render();
    if (kind === "mine") { S.plpos = null; persist(); finishPlaylist(); }
    else if (kind === "module") toast("🎵 Fim do módulo");
    else if (kind === "folder") toast("🎵 Fim da aula");
  }
}
function prevTrack() {
  if (audioEl.currentTime > 3 || Q.i === 0) { audioEl.currentTime = 0; return; }
  Q.i--; loadTrack(true);
}
function stopAudio() { audioEl.pause(); Q = { list: [], i: -1, kind: "", errs: 0 }; audioEl.removeAttribute("src"); audioEl.load(); render(); }
function finishPlaylist() {
  const items = S.days[todayStr()] ? dailyItemsForDay(S.days[todayStr()]) : dailyItems(S.cur.module);
  if (items.some((i) => i.id === "playlist") && !getDay(todayStr()).checks.playlist) {
    update((s) => { ensureDay(todayStr()).checks.playlist = true; });
    toast("🎵 Playlist do dia concluída! Marquei “Ouvir a Playlist” na rotina ✅");
  } else toast("🎵 Playlist concluída! 👏");
  burst(["#fbbf24", "#34d399", "#60a5fa", "#ffffff"]);
}
function queueOf(folders) {
  const list = [];
  for (const f of folders) for (const t of f.files) list.push({ id: t.id, name: t.name, path: f.path.length ? f.path : [f.name] });
  return list;
}
audioEl.addEventListener("ended", () => nextTrack(true));
audioEl.addEventListener("play", () => { Q.errs = 0; updateMini(); });
audioEl.addEventListener("pause", updateMini);
audioEl.addEventListener("timeupdate", updateMini);
audioEl.addEventListener("loadedmetadata", () => {
  const t = Q.list[Q.i];
  if (t && isFinite(audioEl.duration) && audioEl.duration > 0) { durs[t.id] = Math.round(audioEl.duration); try { localStorage.setItem(DURS_LS, JSON.stringify(durs)); } catch {} }
  updateMini();
});
audioEl.addEventListener("error", () => {
  if (Q.i < 0 || !audioEl.getAttribute("src")) return;
  const t = Q.list[Q.i];
  Q.errs++;
  toast(`Não foi possível tocar “${trackName(t && t.name)}”. ${navigator.onLine ? "Confira o compartilhamento da pasta." : "Sem internet."}`);
  if (Q.errs >= 3 || !navigator.onLine) { audioEl.pause(); render(); return; }
  setTimeout(() => nextTrack(true), 600);   // pula o que falhou; se era o último, encerra a lista
});
if ("mediaSession" in navigator) {
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch {} };
  h("play", () => audioEl.play()); h("pause", () => audioEl.pause());
  h("previoustrack", () => prevTrack()); h("nexttrack", () => nextTrack(false));
  h("seekbackward", () => { audioEl.currentTime = Math.max(0, audioEl.currentTime - 5); });
  h("seekforward", () => { audioEl.currentTime = Math.min(audioEl.duration || 0, audioEl.currentTime + 5); });
}
function updateMini() {
  const m = document.getElementById("mini"); if (!m) return;
  const d = isFinite(audioEl.duration) ? audioEl.duration : 0, c = audioEl.currentTime || 0;
  const r = document.getElementById("mpbar"); if (r && !r.matches(":active")) { r.max = d || 1; r.value = c; r.style.setProperty("--p", d ? (c / d) * 100 + "%" : "0%"); }
  const cur = document.getElementById("mpcur"); if (cur) cur.textContent = fmtTime(c);
  const du = document.getElementById("mpdur"); if (du) du.textContent = d ? fmtTime(d) : "–:––";
  const pb = document.getElementById("mpplay"); if (pb) { pb.innerHTML = audioEl.paused ? PLAY_SVG : PAUSE_SVG; pb.setAttribute("aria-label", audioEl.paused ? "Tocar" : "Pausar"); }
}
const PLAY_SVG = `<svg viewBox="0 0 24 24" class="fill"><path d="M8 5.5v13l10.5-6.5z"/></svg>`;
const PAUSE_SVG = `<svg viewBox="0 0 24 24" class="fill"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>`;
function miniPlayer() {
  if (Q.i < 0 || !Q.list[Q.i]) return "";
  const t = Q.list[Q.i];
  return `<div class="mini" id="mini" role="region" aria-label="Player da Playlist">
    <div class="mtop"><span class="memo">🎵</span><span class="mtxt"><b>${esc(trackName(t.name))}</b><small>${esc(t.path.join(" · "))} · ${Q.i + 1}/${Q.list.length}</small></span>${Q.kind !== "mine" ? `<button class="iconbtn mrep ${Q.rep ? "on" : ""}" data-act="prep" aria-pressed="${!!Q.rep}" aria-label="Repetir sem parar">${ic("repeat")}</button>` : ""}<button class="iconbtn mclose" data-act="pstop" aria-label="Fechar o player">✕</button></div>
    <input type="range" id="mpbar" min="0" max="1" step="0.1" value="0" aria-label="Posição do áudio">
    <div class="mctl"><span id="mpcur">0:00</span>
      <button class="mbtn" data-act="pprev" aria-label="Anterior"><svg viewBox="0 0 24 24" class="fill"><path d="M7 6h2v12H7zM20 6v12l-9-6z"/></svg></button>
      <button class="mbtn" data-act="pback" aria-label="Voltar 5 segundos">−5s</button>
      <button class="mbtn big" id="mpplay" data-act="ptoggle" aria-label="Pausar">${audioEl.paused ? PLAY_SVG : PAUSE_SVG}</button>
      <button class="mbtn" data-act="pfwd" aria-label="Avançar 5 segundos">+5s</button>
      <button class="mbtn" data-act="pnext" aria-label="Próximo"><svg viewBox="0 0 24 24" class="fill"><path d="M15 6h2v12h-2zM4 6v12l9-6z"/></svg></button>
      <span id="mpdur">–:––</span></div>
  </div>`;
}
document.addEventListener("input", (e) => {
  if (e.target.id === "mpbar") { const v = Number(e.target.value); if (isFinite(v)) audioEl.currentTime = v; e.target.style.setProperty("--p", audioEl.duration ? (v / audioEl.duration) * 100 + "%" : "0%"); }
});
document.addEventListener("toggle", (e) => {
  const g = e.target && e.target.dataset && e.target.dataset.grp;
  if (g) { if (e.target.open) openGroups.add(g); else openGroups.delete(g); }
}, true);

function renderPlaylist() {
  if (!driveReady()) return `${top("Playlist", "Os áudios das aulas, todo dia")}
    ${sharedBanner()}
    <section class="card empty"><span class="bigemo">🎵</span><p>Conecte a pasta do Google Drive com os áudios das aulas.<br>É grátis e é feito uma vez só, por você; a Karoline já recebe pronto.</p>
    <button class="primary" data-act="drivesetup">Configurar a Playlist</button></section>`;
  if (driveTried !== SH.drive.folder && !driveScan && (!driveTree || driveTree.folder !== SH.drive.folder || Date.now() - driveTree.at > 6 * 3600e3)) setTimeout(scanDrive, 0);
  const all = playables();
  const q = plq(), list = dayList(), L = queueOf(list), mods = plMods(all);
  const daySecs = list.reduce((a, f) => a + f.files.reduce((b, t) => b + trackSecs(t), 0), 0);
  const rk = resumeAt(L);
  const modes = [["all", "Tudo"], ["last", "Últimas aulas"], ...(mods.length ? [["module", "Um módulo"]] : []), ["range", "De… até…"]];
  const opt = (v, label, sel) => `<option value="${esc(v)}" ${sel ? "selected" : ""}>${esc(label)}</option>`;
  const nOpts = [...new Set([...PLQ_LAST.filter((x) => x < all.length), Number(q.n) || 10])].sort((a, b) => a - b);
  const modSel = mods.includes(q.mod) ? q.mod : mods[0];
  const fromId = list.length ? list[0].id : "", toId = list.length ? list[list.length - 1].id : "";
  const playingMine = Q.i >= 0 && Q.kind === "mine";
  const playing = Q.i >= 0 ? Q.list[Q.i].id : "";
  const groups = [];
  for (const f of all) {
    const g = f.path.length > 1 ? f.path[0] : "";
    let gr = groups.find((x) => x.name === g);
    if (!gr) groups.push(gr = { name: g, items: [] });
    gr.items.push(f);
  }
  const folderRow = (f) => {
    const open = openFolders.has(f.id), secs = f.files.reduce((a, t) => a + trackSecs(t), 0);
    const label = f.path.length > 1 ? f.path.slice(1).join(" · ") : f.name;
    return `<div class="frow">
      <button class="fplay" data-act="pfolder" data-id="${esc(f.id)}" aria-label="Tocar ${esc(label)}"><svg viewBox="0 0 24 24" class="fill"><path d="M8 5.5v13l10.5-6.5z"/></svg></button>
      <button class="fname" data-act="fopen" data-id="${esc(f.id)}" aria-expanded="${open}"><b>${esc(label)}</b><small>${f.files.length} ${f.files.length === 1 ? "áudio" : "áudios"} · ≈ ${fmtTime(secs)}</small></button>
    </div>
    ${open ? `<ol class="tracks">${f.files.map((t, k) => `<li class="${t.id === playing ? "now" : ""}"><button class="tplay" data-act="ptrack" data-id="${esc(f.id)}" data-i="${k}"><span class="tn">${k + 1}</span><span class="tt">${esc(trackName(t.name))}</span><span class="td">${fmtTime(trackSecs(t))}</span></button><a class="iconbtn tdl" href="${audioUrl(t.id)}" target="_blank" rel="noopener" download="${esc(t.name)}" aria-label="Baixar ${esc(t.name)}">${ic("download")}</a></li>`).join("")}</ol>` : ""}`;
  };
  const scanning = driveScan ? `<p class="band">${emo("🔄", "xs")}<span>Lendo as pastas do Drive… <b data-scan>${driveScan.done}/${driveScan.total}</b></span></p>` : "";
  return `
  ${top("Playlist", "Os áudios das aulas, todo dia")}
  ${sharedBanner()}
  ${all.length ? `<section class="card myplay">
    <div class="cardhead"><span class="cardemo">🎧</span><div><h3>Playlist do dia</h3><p class="sub">${L.length} áudios · ≈ ${fmtDur(daySecs)}</p></div></div>
    <p class="plrange"><span>${esc(folderLabel(list[0]))}</span><i>→</i><span>${esc(folderLabel(list[list.length - 1]))}</span></p>
    <p class="pllab">O que ouvir</p>
    <div class="plmodes" role="group" aria-label="O que ouvir">${modes.map(([k, l]) => `<button class="pmode ${q.mode === k ? "on" : ""}" data-act="plqmode" data-id="${k}" aria-pressed="${q.mode === k}">${l}</button>`).join("")}</div>
    ${q.mode === "last" ? `<label class="plopt"><span>Ouvir as últimas</span><select data-field="plqN" aria-label="Quantas aulas">${nOpts.map((x) => opt(x, `${x} aulas`, x === Number(q.n))).join("")}</select></label>` : ""}
    ${q.mode === "module" && mods.length ? `<label class="plopt"><span>Módulo</span><select data-field="plqMod">${mods.map((m) => opt(m, m, m === modSel)).join("")}</select></label>` : ""}
    ${q.mode === "range" ? `<label class="plopt"><span>De</span><select data-field="plqFrom">${all.map((f) => opt(f.id, folderLabel(f), f.id === fromId)).join("")}</select></label>
      <label class="plopt"><span>Até</span><select data-field="plqTo">${all.map((f) => opt(f.id, folderLabel(f), f.id === toId)).join("")}</select></label>` : ""}
    ${playingMine ? `<p class="band">${emo("🎧", "xs")}<span>Tocando a playlist do dia: frase ${Q.i + 1} de ${Q.list.length}.</span></p>`
      : rk > 0 ? `<button class="primary" data-act="presume">${PLAY_SVG}Continuar de onde parei</button>
      <p class="plres">Frase ${rk + 1} de ${L.length} · ${esc(L[rk].path.join(" · "))}</p>
      <button class="secondary" data-act="pmine">↺ Começar do início</button>`
      : `<button class="primary" data-act="pmine">${PLAY_SVG}Ouvir a playlist do dia</button>`}
    <p class="foot">Toca tudo em sequência, sem parar: da 1ª frase da 1ª aula até a última frase da última aula que você subiu. Se parar no meio, o app guarda onde parou. Ao terminar, “Ouvir a Playlist” é marcado na rotina.</p>
  </section>` : ""}
  <h2 class="sect">📚 Todas as aulas <small>${all.length}</small><button class="textbtn sectbtn" data-act="pscan" ${driveScan ? "disabled" : ""}>${ic("repeat")}Atualizar</button></h2>
  <p class="howplay">▶ <b>Tudo</b> no módulo: todas as aulas seguidas · ▶ na aula: a aula inteira · toque numa frase: só ela</p>
  ${scanning}
  ${driveErr ? `<p class="band warn">${emo("⚠️", "xs")}<span>${esc(driveErr)}</span></p>` : ""}
  ${all.length ? groups.map((gr) => gr.name
    ? `<details class="card fgroup" data-grp="${esc(gr.name)}" ${openGroups.has(gr.name) ? "open" : ""}><summary><b>${esc(gr.name)}</b><small>${gr.items.length} ${gr.items.length === 1 ? "aula" : "aulas"} · ${gr.items.reduce((a, f) => a + f.files.length, 0)} áudios</small><button class="gplay" data-act="pgroup" data-id="${esc(gr.name)}" aria-label="Tocar ${esc(gr.name)} inteiro"><svg viewBox="0 0 24 24" class="fill"><path d="M8 5.5v13l10.5-6.5z"/></svg>Tudo</button>${ic("chev")}</summary><div class="flist">${gr.items.map(folderRow).join("")}</div></details>`
    : `<section class="card fgroup"><div class="flist">${gr.items.map(folderRow).join("")}</div></section>`).join("")
    : driveScan ? "" : `<section class="card empty"><span class="bigemo">📂</span><p>Nenhum áudio encontrado ainda.<br>Confira a pasta em Ajustes → Playlist e toque em Atualizar.</p></section>`}
  ${driveTree && driveTree.folder === SH.drive.folder ? `<p class="foot">Lista atualizada ${relTime(driveTree.at)}. Colocou áudios novos no Drive? Toque em Atualizar.</p>` : ""}`;
}
function relTime(ms) { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "agora" : m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : `há ${Math.round(m / 1440)} dias`; }

function driveView() {
  const d = SH.drive || {};
  return `<div class="reader">
    <button class="back" data-act="sub" data-id="">${ic("left")}Ajustes</button>
    <h1 class="rtitle">🎵 Playlist (Google Drive)</h1>
    <p class="sub">Feito uma vez, por você. A configuração vale para você e a Karoline.</p>
    ${sharedBanner()}
    <section class="card form">
      <label class="notelabel">Link da pasta do Google Drive<input id="drv-folder" type="url" inputmode="url" placeholder="https://drive.google.com/drive/folders/…" value="${esc(d.folderUrl || d.folder || "")}"></label>
      <label class="notelabel">Chave da API do Google<input id="drv-key" type="text" autocomplete="off" spellcheck="false" placeholder="AIza…" value="${esc(d.key || "")}"></label>
      <button class="primary" data-act="drivesave">Salvar e ler os áudios</button>
      ${driveErr ? `<p class="band warn">${emo("⚠️", "xs")}<span>${esc(driveErr)}</span></p>` : ""}
      ${driveReady() && driveTree && driveTree.folder === d.folder ? `<p class="foot">✅ ${playables().reduce((a, f) => a + f.files.length, 0)} áudios em ${playables().length} pastas · atualizado ${relTime(driveTree.at)}</p>` : ""}
    </section>
    <details class="card howto">
      <summary><span class="cardemo">🧭</span><span><b>Passo a passo</b><small>pasta no Drive + chave grátis</small></span>${ic("chev")}</summary>
      <ol class="steplist">
        <li>No Google Drive, crie uma pasta (ex.: <b>Playlist Vergara</b>) e coloque dentro as pastas dos módulos e aulas com os áudios.</li>
        <li>Na pasta principal: <b>Compartilhar → Acesso geral → Qualquer pessoa com o link (Leitor)</b>. Copie o link.</li>
        <li>Abra <b>console.cloud.google.com</b> com sua conta, escolha o projeto <b>vergara-diario</b>.</li>
        <li><b>APIs e serviços → Biblioteca</b> → procure <b>Google Drive API</b> → <b>Ativar</b>.</li>
        <li><b>APIs e serviços → Credenciais → Criar credenciais → Chave de API</b>. Copie a chave (começa com AIza).</li>
        <li>Recomendado: em <b>Restrições da chave</b>, restrinja a API à <b>Google Drive API</b>.</li>
        <li>Cole o link da pasta e a chave aqui em cima e toque em <b>Salvar</b>.</li>
      </ol>
      <p class="foot">Nada disso pede cartão. Para incluir áudios novos depois, é só colocar no Drive e tocar em Atualizar na aba Playlist.</p>
    </details>
  </div>`;
}
function saveDrive() {
  const fUrl = (document.getElementById("drv-folder") || {}).value || "", key = ((document.getElementById("drv-key") || {}).value || "").trim();
  const folder = driveFolderId(fUrl);
  if (!folder) { toast("Link da pasta inválido. Copie o link de compartilhamento da pasta."); return; }
  if (!/^[\w-]{20,}$/.test(key)) { toast("Chave da API inválida. Ela começa com AIza…"); return; }
  setShared((sh) => { sh.drive = { folder, folderUrl: fUrl.trim(), key }; });
  driveErr = ""; driveTried = "";
  scanDrive();
}

setInterval(() => {
  const el = S && S.timer && document.querySelector("[data-clock]");
  if (el) el.textContent = fmtClock(Date.now() - S.timer.start);
}, 1000);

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
