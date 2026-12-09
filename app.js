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
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const br = (s) => { const [y, m, d] = s.split("-"); return `${d}/${m}`; };
function relDate(s) {
  const t = todayStr();
  if (s === t) return "hoje";
  if (s === addDays(t, -1)) return "ontem";
  if (s === addDays(t, 1)) return "amanhã";
  return `${DIAS[parseDate(s).getDay()]}, ${br(s)}`;
}
const fmtNum = (n) => (Math.round(n * 10) / 10).toString().replace(".", ",");
const firstName = (n) => (n || "").split(" ")[0];

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2800);
}

/* ───────────────────────── metodologia ───────────────────────── */
const stageOf = (mod) => C.STAGES.find((s) => mod >= s.from && mod <= s.to) || C.STAGES[C.STAGES.length - 1];

function moduleSteps(mod) {
  const st = stageOf(mod).n;
  if (st === 1) return [...C.TEXT_STEPS, C.ANKI_STEP];
  if (st === 2) return [...C.TEXT_STEPS];
  return [C.AULAS_STEP];
}

function dailyItems(mod) {
  const st = stageOf(mod).n;
  const ANKI = { id: "anki", type: "check", label: "Revisar os cards no Anki", hint: "Mantenha as revisões em dia." };
  const PLAYLIST = { id: "playlist", type: "check", label: "Ouvir a Playlist", hint: "Todos os áudios dos textos, pelo menos 1 vez ao dia." };
  const MAR = { id: "mar", type: "minutes", label: "Mar de hoje", hint: "Áudio e legenda em inglês. Meta: 60 min.", target: 60, unit: "min" };
  const mine = (mono) => ({ id: "frases", type: "count", label: mono ? "Frases monolíngues mineradas" : "Frases mineradas", hint: "Meta: 10 frases i+1 por dia.", target: 10, unit: "frases" });
  switch (st) {
    case 1: return [ANKI, PLAYLIST, { id: "frases", type: "count", label: "Frases adicionadas ao Anki", hint: "Opcional: serve para contar rumo às ~680 da etapa.", target: null, unit: "frases" }];
    case 2: return [ANKI, PLAYLIST, mine(false)];
    case 3: return mod === 15 ? [MAR, ANKI] : [MAR, mine(false), ANKI];
    case 4:
    case 5: return [MAR, mine(true), ANKI];
    default: return [MAR, mine(true), ANKI,
      { id: "output", type: "check", label: "Revisar Output Practice Decks", hint: "Anki: decks de prática ativa." },
      { id: "fala", type: "check", label: "Treinar escrita e fala", hint: "Atividades da etapa / conversa com IA." }];
  }
}

const allStepDefs = () => [...C.TEXT_STEPS, C.ANKI_STEP, C.AULAS_STEP];
const stepLabel = (id) => (allStepDefs().find((s) => s.id === id) || { label: id }).label;

/* ───────────────────────── estado ───────────────────────── */
let S = null;          // estado do usuário logado
let session = null;    // { mode: "local"|"cloud", id, name }
let view = "today";
let viewDate = todayStr();
let calMonth = todayStr().slice(0, 7);
let cloud = null;      // módulo da nuvem (quando configurado)
let cloudError = "";

const newState = () => ({ v: 1, createdAt: todayStr(), cur: { module: 1 }, mods: {}, days: {} });

const blankDay = () => ({ stage: stageOf(S.cur.module).n, module: S.cur.module, checks: {}, vals: {}, note: "" });
function getDay(date) { return S.days[date] || blankDay(); }
function ensureDay(date) {
  if (!S.days[date]) S.days[date] = blankDay();
  const d = S.days[date];
  d.checks ||= {}; d.vals ||= {};
  return d;
}
function getMod(n) { return S.mods[n] || { steps: {}, done: null }; }
function ensureMod(n) { S.mods[n] ||= { steps: {}, done: null }; S.mods[n].steps ||= {}; return S.mods[n]; }

function itemValue(item, day) { return item.type === "check" ? !!day.checks[item.id] : Number(day.vals[item.id] || 0); }
function itemDone(item, day) {
  const v = itemValue(item, day);
  if (item.type === "check") return v;
  return item.target ? v >= item.target : v > 0;
}
function dayActive(day) {
  return !!day && (Object.values(day.checks || {}).some(Boolean) || Object.values(day.vals || {}).some((v) => Number(v) > 0));
}
function dayProgress(date) {
  const day = S.days[date];
  if (!day) return { done: 0, total: 0 };
  const items = dailyItemsForDay(day);
  return { done: items.filter((i) => itemDone(i, day)).length, total: items.length };
}
// itens da rotina conforme a etapa registrada no dia
function dailyItemsForDay(day) {
  const st = C.STAGES.find((s) => s.n === day.stage) || stageOf(S.cur.module);
  return dailyItems(day.module || st.from);
}

/* métricas para metas */
function metric(name, stage) {
  const days = Object.values(S.days);
  const inStage = days.filter((d) => d.stage === stage.n);
  const sum = (arr, k) => arr.reduce((a, d) => a + Number((d.vals || {})[k] || 0), 0);
  switch (name) {
    case "modulos": { let c = 0; for (let n = stage.from; n <= stage.to; n++) if (getMod(n).done) c++; return c; }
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
  for (const m of Object.values(S.mods)) for (const d of Object.values(m.steps || {})) dates.add(d);
  const sorted = [...dates].filter((d) => d <= t).sort();
  if (!sorted.length) return null;
  const last = sorted[sorted.length - 1];
  const parts = [];
  for (const [n, m] of Object.entries(S.mods)) {
    const ids = Object.entries(m.steps || {}).filter(([, d]) => d === last).map(([id]) => stepLabel(id));
    if (ids.length) parts.push(`Módulo ${n}: ${ids.length > 2 ? ids.length + " passos" : ids.join(", ")}`);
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
  if (session.mode === "local") localStore.save(session.id, S); // grava já no local, sem esperar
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
    // assina o documento; chama cb(data|null) a cada mudança vinda do servidor
    watch: (uid, cb) => {
      if (unsub) unsub();
      unsub = fsM.onSnapshot(fsM.doc(db, "users", uid), (snap) => { if (!snap.metadata.hasPendingWrites) cb(snap.exists() ? snap.data() : null); });
    },
  };
}

/* ───────────────────────── ações ───────────────────────── */
function act(name, el) {
  const id = el.dataset.id;
  switch (name) {
    case "tab": view = id; if (id === "today") viewDate = todayStr(); render(); window.scrollTo(0, 0); break;
    case "step": update((s) => {
      const m = ensureMod(s.cur.module);
      if (m.steps[id]) delete m.steps[id]; else m.steps[id] = todayStr();
      if (m.done && !moduleSteps(s.cur.module).every((x) => m.steps[x.id])) m.done = null;
    }); break;
    case "check": update((s) => { const d = ensureDay(viewDate); d.checks[id] = !d.checks[id]; }); break;
    case "add": update((s) => { const d = ensureDay(viewDate); d.vals[id] = Math.max(0, Number(d.vals[id] || 0) + Number(el.dataset.n)); }); break;
    case "date": viewDate = addDays(viewDate, Number(el.dataset.n)); if (viewDate > todayStr()) viewDate = todayStr(); render(); break;
    case "advance": advance(); break;
    case "cal": { const [y, m] = calMonth.split("-").map(Number); const d = new Date(y, m - 1 + Number(el.dataset.n), 1); calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; render(); break; }
    case "openday": viewDate = id; view = "today"; render(); window.scrollTo(0, 0); break;
    case "export": exportData(); break;
    case "logout": logout(); break;
  }
}

function advance() {
  const cur = S.cur.module;
  const stage = stageOf(cur);
  if (cur === stage.to) {
    const unmet = (C.GOALS[stage.n] || []).filter((g) => g.m !== "modulos" && metric(g.m, stage) < g.t * 0.98);
    if (unmet.length) {
      const msg = "Você está concluindo a etapa " + stage.n + " (" + stage.name + "), mas ainda faltam metas:\n\n" +
        unmet.map((g) => `• ${g.label}: ${fmtNum(metric(g.m, stage))} de ${g.t}`).join("\n") +
        "\n\nA metodologia recomenda cumprir tudo antes de avançar. Avançar mesmo assim?";
      if (!confirm(msg)) return;
    }
  }
  update((s) => {
    const m = ensureMod(cur);
    m.done = todayStr();
    for (const st of moduleSteps(cur)) m.steps[st.id] ||= todayStr();
    s.cur.module = Math.min(C.LAST_MODULE, cur + 1);
  });
  const next = stageOf(S.cur.module);
  if (next.n !== stage.n) toast(`Nova etapa: ${next.n} – ${next.name} 🎉`);
  else if (cur === C.LAST_MODULE) toast("Último módulo concluído! 🎉");
  else toast(`Módulo ${cur} concluído ✅`);
  window.scrollTo(0, 0);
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

/* ───────────────────────── telas ───────────────────────── */
function bar(pct, cls = "") {
  return `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
}

function checkRow(attrs, done, label, hint, extra = "") {
  return `<button class="row ${done ? "done" : ""}" ${attrs}>
    <span class="box">${done ? "✓" : ""}</span>
    <span class="txt"><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ""}${extra}</span>
  </button>`;
}

function numRow(item, day) {
  const v = Number(day.vals[item.id] || 0);
  const done = itemDone(item, day);
  const chips = item.type === "minutes" ? [15, 30, 60] : [1, 5, 10];
  return `<div class="row numrow ${done ? "done" : ""}">
    <span class="box">${done ? "✓" : ""}</span>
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

function renderToday() {
  const cur = S.cur.module;
  const stage = stageOf(cur);
  const steps = moduleSteps(cur);
  const mod = getMod(cur);
  const doneCount = steps.filter((x) => mod.steps[x.id]).length;
  const allDone = doneCount === steps.length;
  const last = lastActivity();
  const sk = streak();
  const day = getDay(viewDate);
  const items = S.days[viewDate] ? dailyItemsForDay(day) : dailyItems(cur);
  const isToday = viewDate === todayStr();

  // pendências de ontem
  let pend = "";
  const yest = addDays(todayStr(), -1);
  if (isToday && S.days[yest] && dayActive(S.days[yest])) {
    const yd = S.days[yest];
    const miss = dailyItemsForDay(yd).filter((i) => !itemDone(i, yd));
    if (miss.length) pend = `<p class="pend">Ontem ficou faltando: ${miss.map((m) => esc(m.label)).join(", ")}.</p>`;
  }

  const hasNote = MODULE_NOTE(cur);
  const dailyDone = items.filter((i) => itemDone(i, day)).length;

  return `
  <header class="top">
    <div><h1>Olá, ${esc(firstName(session.name))} 👋</h1><p>${DIAS[new Date().getDay()][0].toUpperCase() + DIAS[new Date().getDay()].slice(1)}, ${new Date().getDate()} de ${MESES[new Date().getMonth()]}</p></div>
    <div class="streak" title="Dias seguidos estudando">🔥 ${sk}</div>
  </header>

  <section class="card hero">
    <small>Onde você parou</small>
    <h2>Etapa ${stage.n} · ${esc(stage.name)}</h2>
    <p class="big">Módulo ${cur} <span>de ${C.LAST_MODULE}</span></p>
    <p class="muted">${last ? `Último estudo: <b>${relDate(last.date)}</b>${last.text ? ` — ${esc(last.text)}` : ""}` : "Você ainda não registrou nada. Vamos começar! 🚀"}</p>
    ${pend}
  </section>

  <section class="card">
    <div class="cardhead"><h3>Módulo ${cur}</h3><span class="count">${doneCount}/${steps.length}</span></div>
    ${bar((doneCount / steps.length) * 100)}
    ${hasNote ? `<p class="note">💡 ${esc(hasNote)}</p>` : ""}
    <div class="list">
      ${steps.map((x, i) => checkRow(`data-act="step" data-id="${x.id}"`, !!mod.steps[x.id], stage.n <= 2 ? `${i + 1}. ${x.label}` : x.label, x.hint,
        mod.steps[x.id] ? `<small class="when">feito ${relDate(mod.steps[x.id])}</small>` : "")).join("")}
    </div>
    ${allDone ? `<button class="primary" data-act="advance">${cur === C.LAST_MODULE ? "Concluir último módulo ✅" : `Concluir módulo ${cur} e ir para o ${cur + 1} →`}</button>` : ""}
  </section>

  <section class="card">
    <div class="cardhead">
      <h3>Rotina ${isToday ? "de hoje" : `de ${relDate(viewDate)}`}</h3>
      <span class="count">${dailyDone}/${items.length}</span>
    </div>
    <div class="datenav">
      <button class="chip" data-act="date" data-n="-1" aria-label="dia anterior">◀</button>
      <span>${isToday ? "Hoje" : `${DIAS[parseDate(viewDate).getDay()]}, ${br(viewDate)}`}</span>
      <button class="chip" data-act="date" data-n="1" ${isToday ? "disabled" : ""} aria-label="próximo dia">▶</button>
    </div>
    ${bar((dailyDone / items.length) * 100)}
    <div class="list">
      ${items.map((it) => it.type === "check"
        ? checkRow(`data-act="check" data-id="${it.id}"`, !!day.checks[it.id], it.label, it.hint)
        : numRow(it, day)).join("")}
    </div>
    <label class="notelabel">Anotação do dia
      <textarea data-field="note" rows="2" placeholder="Ex.: texto difícil, série que assisti…">${esc(day.note)}</textarea>
    </label>
  </section>`;
}
const MODULE_NOTE = (n) => C.MODULE_NOTES[n] || "";

function renderProgress() {
  const cur = stageOf(S.cur.module);
  const ankiTotal = metric("frasesTotal", cur);
  const marTotal = metric("marHTotal", cur);
  const marDays = Object.values(S.days).filter((d) => Number((d.vals || {}).mar || 0) > 0).length;

  const stageCards = C.STAGES.map((st) => {
    const done = metric("modulos", st);
    const total = st.to - st.from + 1;
    const state = done === total ? "ok" : st.n === cur.n ? "now" : S.cur.module > st.to ? "ok" : "";
    const goals = st.n === cur.n || done > 0 ? (C.GOALS[st.n] || []) : [];
    return `<div class="stage ${state}">
      <div class="cardhead"><h3>${state === "ok" ? "✅ " : ""}Etapa ${st.n} · ${esc(st.name)}</h3><span class="count">${done}/${total} mód.</span></div>
      <p class="muted">Módulos ${st.from}–${st.to} · ${st.months}</p>
      ${bar((done / total) * 100, state === "ok" ? "ok" : "")}
      ${st.n === cur.n ? `<p class="muted">${esc(st.resumo)}</p>` : ""}
      ${goals.filter((g) => g.m !== "modulos").map((g) => {
        const v = metric(g.m, st);
        const ok = v >= g.t * 0.98;
        return `<div class="goal ${ok ? "ok" : ""}"><span>${ok ? "✅" : "▫️"} ${esc(g.label)}</span><b>${fmtNum(v)}${g.unit ? g.unit : ""} / ${g.t}${g.unit ? g.unit : ""}</b></div>${bar((v / g.t) * 100, ok ? "ok" : "")}`;
      }).join("")}
    </div>`;
  }).join("");

  return `
  <header class="top"><div><h1>Progresso</h1><p>${esc(session.name)}</p></div></header>
  <section class="card">
    <h3>Visão geral</h3>
    <div class="goal"><span>🃏 Frases no Anki (registradas)</span><b>${fmtNum(ankiTotal)} / ${C.ANKI_TARGET}</b></div>${bar((ankiTotal / C.ANKI_TARGET) * 100)}
    <div class="goal"><span>🌊 Horas de Mar (referência)</span><b>${fmtNum(marTotal)}h / 2000h</b></div>${bar((marTotal / 2000) * 100)}
    <div class="goal"><span>📅 Dias com Mar</span><b>${marDays}</b></div>
    <div class="goal"><span>🔥 Sequência atual</span><b>${streak()} dia(s)</b></div>
  </section>
  ${stageCards}`;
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
      <h3>${MESES[m - 1]} ${y}</h3>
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
        <b>${relDate(ds)}</b>
        <span>${p.done}/${p.total} itens${Number(v.mar) ? ` · Mar ${v.mar} min` : ""}${Number(v.frases) ? ` · ${v.frases} frases` : ""}</span>
        ${day.note ? `<small>${esc(day.note)}</small>` : ""}
      </button>`;
    }).join("") : `<p class="muted">Nada registrado ainda.</p>`}
  </section>`;
}

function renderSettings() {
  const opts = [];
  for (let n = 1; n <= C.LAST_MODULE; n++) opts.push(`<option value="${n}" ${n === S.cur.module ? "selected" : ""}>Módulo ${n} — Etapa ${stageOf(n).n} (${esc(stageOf(n).name)})</option>`);
  return `
  <header class="top"><div><h1>Ajustes</h1><p>${esc(session.name)} · ${session.mode === "cloud" ? "☁️ sincronizado na nuvem" : "📱 modo local (só neste aparelho)"}</p></div></header>
  <section class="card">
    <h3>Módulo atual</h3>
    <p class="muted">Use se precisar corrigir onde você está (não apaga nada registrado).</p>
    <select data-field="module">${opts.join("")}</select>
  </section>
  <section class="card">
    <h3>Backup</h3>
    <p class="muted">Baixa um arquivo com todos os seus registros.</p>
    <button class="secondary" data-act="export">Exportar meus dados</button>
    <label class="secondary filebtn">Importar backup<input type="file" accept="application/json" data-field="import" hidden></label>
  </section>
  <section class="card">
    <h3>Como funciona</h3>
    <p class="muted">Etapas 1–2: texto com áudio (áudio → vídeo → linha a linha → texto+áudio → só áudio) + Anki + Playlist. Etapa 3 em diante: Mar + mineração + Anki.</p>
  </section>
  <button class="secondary danger" data-act="logout">${session.mode === "cloud" ? "Sair da conta" : "Trocar de perfil"}</button>`;
}

function shell(inner) {
  const tabs = [["today", "✅", "Hoje"], ["progress", "📊", "Progresso"], ["history", "🗓️", "Histórico"], ["settings", "⚙️", "Ajustes"]];
  return `<main>${inner}</main>
  <nav>${tabs.map(([id, ic, lb]) => `<button class="${view === id ? "on" : ""}" data-act="tab" data-id="${id}"><span>${ic}</span>${lb}</button>`).join("")}</nav>`;
}

function render() {
  if (!session || !S) return;
  const fn = { today: renderToday, progress: renderProgress, history: renderHistory, settings: renderSettings }[view];
  const keep = window.scrollY;
  $app.innerHTML = shell(fn());
  window.scrollTo(0, keep);
}

/* ───────────────────────── entrada (perfil / login) ───────────────────────── */
function startSession(sess, state) {
  session = sess;
  S = state || newState();
  S.days ||= {}; S.mods ||= {}; S.cur ||= { module: 1 };
  view = "today"; viewDate = todayStr();
  if (session.mode === "local") localStore.save(session.id, S);
  render();
}

function renderProfiles() {
  $app.innerHTML = `<main class="center">
    <div class="logo">📘</div>
    <h1>Diário Vergara 5.0</h1>
    <p class="muted">Quem vai estudar agora?</p>
    ${C.PROFILES.map((p, i) => `<button class="primary" data-profile="${i}">${esc(p)}</button>`).join("")}
    <p class="muted small">Modo local: os dados ficam salvos só neste aparelho. Para sincronizar, configure o Firebase (veja o README).</p>
  </main>`;
}

function renderLogin(msg = "", pickName = false) {
  $app.innerHTML = `<main class="center">
    <div class="logo">📘</div>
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
    const editing = document.activeElement && ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName);
    if (first) { first = false; startSession({ mode: "cloud", id: user.uid, name: data.name }, data.state); }
    else if (!editing) { S = data.state; S.days ||= {}; S.mods ||= {}; render(); }
  });
}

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
  const btns = f.querySelectorAll("button"); btns.forEach((b) => (b.disabled = true));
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
