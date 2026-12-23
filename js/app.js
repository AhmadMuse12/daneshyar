import {
  SUBJECTS, LESSONS, QUESTIONS, FLASHCARDS, FORMULAS, ELEMENTS, CONSTANTS, BADGES,
} from "./data.js";
import {
  solveQuadratic, molarMass, convertUnit, leitnerNext, xpLevel,
  formatJalali, toPersianDigits, streakDays, shuffle,
} from "./tools.js";

const STORAGE_KEY = "daneshyar-v1";
const view = document.getElementById("view");
const toastEl = document.getElementById("toast");
const xpPill = document.getElementById("xpPill");

const defaultState = () => ({
  xp: 0,
  readLessons: [],
  quizHistory: [],
  cards: {},
  customCards: [],
  cardReviews: 0,
  tasks: [],
  pomodoro: [],
  activity: [],
  badges: [],
  theme: "dark",
  dailyDone: "",
  goal: 50,
  formulasViewed: [],
  elementsViewed: [],
  questionsAnswered: 0,
  nightSessions: 0,
  xpToday: { date: "", amount: 0 },
});

let state = loadState();
let quizSession = null;
let cardSession = null;
let pomodoroTimer = null;
let deferredInstall = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return { ...defaultState(), ...JSON.parse(raw) };
  } catch {
    return defaultState();
  }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderXpPill();
}
function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
const fa = (value) => toPersianDigits(value);
function subjectById(id) {
  return SUBJECTS.find((s) => s.id === id) || { name: id, icon: "📘", color: "#5b8cff" };
}
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  clearTimeout(toastEl._timer);
  toastEl._timer = setTimeout(() => toastEl.classList.add("hidden"), 3200);
}
function touchActivity() {
  const today = todayKey();
  if (!state.activity.includes(today)) state.activity.push(today);
}
function renderXpPill() {
  const info = xpLevel(state.xp);
  xpPill.textContent = `⭐ ${fa(state.xp)} · سطح ${fa(info.level)}`;
}

const BADGE_RULES = [
  () => state.readLessons.length >= 1,
  () => state.quizHistory.length >= 1,
  () => state.quizHistory.some((q) => q.percent >= 100),
  () => streakDays(state.activity) >= 7,
  () => state.cardReviews >= 50,
  () => SUBJECTS.every((s) => LESSONS.some((l) => l.subject === s.id && state.readLessons.includes(l.id))),
  () => (state.formulasViewed || []).length >= 20,
  () => (state.elementsViewed || []).length >= 10,
  () => (state.questionsAnswered || 0) >= 100,
  () => (state.nightSessions || 0) >= 1,
];
function checkBadges() {
  BADGES.forEach((badge, index) => {
    const rule = BADGE_RULES[index % BADGE_RULES.length];
    if (rule && rule() && !state.badges.includes(badge.id)) {
      state.badges.push(badge.id);
      toast(`🏅 نشان جدید گرفتی: ${badge.icon} ${badge.name}`);
    }
  });
}
function addXP(amount, reason) {
  if (!amount) return;
  const before = xpLevel(state.xp).level;
  state.xp += amount;
  const today = todayKey();
  if (state.xpToday.date !== today) state.xpToday = { date: today, amount: 0 };
  state.xpToday.amount += amount;
  touchActivity();
  const after = xpLevel(state.xp).level;
  checkBadges();
  save();
  toast(`+${fa(amount)} XP ${reason}${after > before ? ` · 🎉 رسیدی به سطح ${fa(after)}` : ""}`);
}

/* ---------------- Dashboard ---------------- */
function dailyQuestion() {
  const seed = [...todayKey()].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return QUESTIONS[seed % QUESTIONS.length];
}
function subjectProgress(subjectId) {
  const lessons = LESSONS.filter((l) => l.subject === subjectId);
  const read = lessons.filter((l) => state.readLessons.includes(l.id)).length;
  return { read, total: lessons.length, percent: lessons.length ? Math.round((read / lessons.length) * 100) : 0 };
}
function nextLesson() {
  return LESSONS.find((l) => !state.readLessons.includes(l.id)) || LESSONS[0];
}
function viewDashboard() {
  const info = xpLevel(state.xp);
  const streak = streakDays(state.activity);
  const due = dueCards().length;
  const daily = dailyQuestion();
  const dailyDone = state.dailyDone === todayKey();
  const goalDone = state.xpToday.date === todayKey() ? state.xpToday.amount : 0;
  const next = nextLesson();
  view.innerHTML = `
    <section class="card hero">
      <h1>🎓 دانش‌یار</h1>
      <p class="tagline">آموزش رایگان علوم برای همه؛ بدون ثبت‌نام، بدون اینترنت، برای همیشه رایگان</p>
      <p class="muted">امروز ${esc(formatJalali())} · ${fa(LESSONS.length)} درس · ${fa(QUESTIONS.length)} سؤال آزمون · ${fa(FLASHCARDS.length)} فلش‌کارت</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#/lesson/${esc(next.id)}">▶ ادامه یادگیری: ${esc(next.title)}</a>
        <a class="btn btn-success" href="#/quiz">📝 آزمون بده</a>
        <a class="btn" href="#/cards">🃏 مرور امروز (${fa(due)})</a>
      </div>
    </section>

    <section class="grid grid-4" style="margin-top:16px">
      <div class="card stat-card"><div class="big">⭐ ${fa(state.xp)}</div><div class="muted">امتیاز تجربه (XP)</div>
        <div class="progress" style="margin-top:10px"><i style="width:${Math.round(info.progress * 100)}%"></i></div>
        <div class="muted">سطح ${fa(info.level)} · ${fa(info.current)}/${fa(info.needed)} تا سطح بعد</div></div>
      <div class="card stat-card"><div class="big">🔥 ${fa(streak)}</div><div class="muted">روز زنجیره مطالعه</div></div>
      <div class="card stat-card"><div class="big">🎯 ${fa(goalDone)}/${fa(state.goal)}</div><div class="muted">هدف XP امروز</div>
        <div class="progress" style="margin-top:10px"><i style="width:${Math.min(100, Math.round((goalDone / state.goal) * 100))}%"></i></div></div>
      <div class="card stat-card"><div class="big">🏅 ${fa(state.badges.length)}/${fa(BADGES.length)}</div><div class="muted">نشان‌های گرفته‌شده</div></div>
    </section>

    <h2>📊 پیشرفت درس‌ها</h2>
    <section class="grid grid-3">
      ${SUBJECTS.map((s) => {
        const p = subjectProgress(s.id);
        return `<a class="card subject-card" style="--subject:${esc(s.color)}" href="#/lessons/${esc(s.id)}">
          <div class="icon">${esc(s.icon)}</div><h3>${esc(s.name)}</h3>
          <p class="muted">${esc(s.desc)}</p>
          <div class="progress"><i style="width:${p.percent}%"></i></div>
          <p class="muted">${fa(p.read)} از ${fa(p.total)} درس خوانده شده · ${fa(p.percent)}٪</p></a>`;
      }).join("")}
    </section>

    <h2>🌟 چالش روزانه</h2>
    <section class="card" id="dailyCard">
      <span class="chip">${esc(subjectById(daily.subject).icon)} ${esc(subjectById(daily.subject).name)}</span>
      <h3>${esc(daily.question)}</h3>
      ${dailyDone
        ? `<p class="explain">✅ چالش امروز انجام شد. پاسخ درست: <strong>${esc(daily.options[daily.answer])}</strong><br>${esc(daily.explanation)}</p>`
        : daily.options.map((option, i) =>
            `<button class="btn option-btn" type="button" data-daily="${i}">${fa(i + 1)}. ${esc(option)}</button>`).join("")}
    </section>

    <h2>🏅 نشان‌ها</h2>
    <section class="badge-grid">
      ${BADGES.map((b) => `<div class="card badge ${state.badges.includes(b.id) ? "earned" : ""}">
        <div class="icon">${esc(b.icon)}</div><strong>${esc(b.name)}</strong><p class="muted">${esc(b.desc)}</p></div>`).join("")}
    </section>`;

  view.querySelectorAll("[data-daily]").forEach((button) => {
    button.addEventListener("click", () => {
      const chosen = Number(button.dataset.daily);
      state.dailyDone = todayKey();
      if (chosen === daily.answer) addXP(20, "برای چالش روزانه");
      else { touchActivity(); save(); toast("اشتباه بود؛ توضیحش را بخوان و فردا جبران کن 💪"); }
      viewDashboard();
    });
  });
}

/* ---------------- Lessons ---------------- */
function viewLessons(subjectFilter = "") {
  const lessons = subjectFilter ? LESSONS.filter((l) => l.subject === subjectFilter) : LESSONS;
  view.innerHTML = `
    <h1>📚 درس‌ها</h1>
    <div class="tabs">
      <a class="btn ${!subjectFilter ? "active" : ""}" href="#/lessons">همه</a>
      ${SUBJECTS.map((s) => `<a class="btn ${subjectFilter === s.id ? "active" : ""}" href="#/lessons/${esc(s.id)}">${esc(s.icon)} ${esc(s.name)}</a>`).join("")}
    </div>
    <section class="grid grid-3">
      ${lessons.map((lesson) => {
        const s = subjectById(lesson.subject);
        const read = state.readLessons.includes(lesson.id);
        return `<article class="card lesson-card" style="border-top:5px solid ${esc(s.color)}">
          <span class="chip">${esc(s.icon)} ${esc(s.name)} · ⏱ ${fa(lesson.minutes)} دقیقه ${read ? "· ✅ خوانده‌شده" : ""}</span>
          <h3><a href="#/lesson/${esc(lesson.id)}">${esc(lesson.title)}</a></h3>
          <p class="muted">${esc(lesson.summary)}</p>
          <a class="btn ${read ? "" : "btn-primary"}" href="#/lesson/${esc(lesson.id)}">${read ? "مرور دوباره" : "شروع درس"}</a>
        </article>`;
      }).join("")}
    </section>`;
}
function viewLesson(id) {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) { view.innerHTML = `<div class="card">درس پیدا نشد. <a href="#/lessons">بازگشت</a></div>`; return; }
  const s = subjectById(lesson.subject);
  const read = state.readLessons.includes(lesson.id);
  const sameSubject = LESSONS.filter((l) => l.subject === lesson.subject);
  const next = sameSubject[sameSubject.findIndex((l) => l.id === id) + 1];
  view.innerHTML = `
    <p><a href="#/lessons/${esc(lesson.subject)}">⬅ درس‌های ${esc(s.name)}</a></p>
    <article class="card">
      <span class="chip">${esc(s.icon)} ${esc(s.name)} · ⏱ ${fa(lesson.minutes)} دقیقه</span>
      <h1>${esc(lesson.title)}</h1>
      <p>${esc(lesson.summary)}</p>
      <h2>🎯 نکته‌های کلیدی</h2>
      <ul class="points">${lesson.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
      <h2>∑ فرمول مهم</h2>
      <div class="formula-box">${esc(lesson.formula)}</div>
      <h2>✏️ مثال حل‌شده: ${esc(lesson.example.title)}</h2>
      <ol class="steps">${lesson.example.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>
      <div class="hero-actions" style="justify-content:flex-start">
        ${read
          ? `<span class="chip">✅ این درس را خوانده‌ای</span>`
          : `<button class="btn btn-success" id="markRead" type="button">✅ خواندم (+${fa(30)} XP)</button>`}
        ${next ? `<a class="btn btn-primary" href="#/lesson/${esc(next.id)}">درس بعد: ${esc(next.title)} ⬅</a>` : ""}
        <a class="btn" href="#/quiz">📝 آزمون ${esc(s.name)}</a>
      </div>
    </article>`;
  document.getElementById("markRead")?.addEventListener("click", () => {
    state.readLessons.push(lesson.id);
    addXP(30, "برای تمام‌کردن درس");
    viewLesson(id);
  });
}

/* ---------------- Quiz ---------------- */
function viewQuizSetup() {
  const history = [...state.quizHistory].reverse().slice(0, 10);
  view.innerHTML = `
    <h1>📝 آزمون و تمرین</h1>
    <p class="muted">${fa(QUESTIONS.length)} سؤال چهارگزینه‌ای با پاسخ تشریحی از هر پنج درس.</p>
    <section class="card">
      <label for="quizSubject">درس</label>
      <select id="quizSubject">
        <option value="">همه درس‌ها</option>
        ${SUBJECTS.map((s) => `<option value="${esc(s.id)}">${esc(s.icon)} ${esc(s.name)}</option>`).join("")}
      </select>
      <label for="quizCount">تعداد سؤال</label>
      <select id="quizCount">
        <option value="10">۱۰ سؤال</option><option value="20">۲۰ سؤال</option>
        <option value="30">۳۰ سؤال</option><option value="50">۵۰ سؤال (شبیه کنکور)</option>
      </select>
      <label for="quizMode">حالت</label>
      <select id="quizMode">
        <option value="practice">تمرینی — بازخورد فوری و توضیح</option>
        <option value="exam">آزمونی — زمان‌دار، نتیجه در پایان</option>
      </select>
      <p style="margin-top:16px"><button class="btn btn-primary btn-block" id="startQuiz" type="button">🚀 شروع</button></p>
    </section>
    ${history.length ? `<h2>📈 تاریخچه آزمون‌ها</h2><section class="card"><div class="table-wrap"><table>
      <thead><tr><th>تاریخ</th><th>حالت</th><th>درست</th><th>درصد</th></tr></thead>
      <tbody>${history.map((h) => `<tr><td>${esc(h.date)}</td><td>${h.mode === "exam" ? "آزمونی" : "تمرینی"}</td>
        <td>${fa(h.correct)}/${fa(h.total)}</td><td>${fa(h.percent)}٪</td></tr>`).join("")}</tbody></table></div></section>` : ""}`;
  document.getElementById("startQuiz").addEventListener("click", () => {
    const subject = document.getElementById("quizSubject").value;
    const count = Number(document.getElementById("quizCount").value);
    const mode = document.getElementById("quizMode").value;
    const pool = subject ? QUESTIONS.filter((q) => q.subject === subject) : QUESTIONS;
    quizSession = {
      mode,
      questions: shuffle(pool).slice(0, Math.min(count, pool.length)),
      index: 0,
      answers: [],
      startedAt: Date.now(),
      secondsLeft: Math.min(count, pool.length) * 60,
      timer: null,
    };
    if (mode === "exam") {
      quizSession.timer = setInterval(() => {
        quizSession.secondsLeft -= 1;
        const el = document.getElementById("examTimer");
        if (el) el.textContent = `⏱ ${fa(Math.floor(quizSession.secondsLeft / 60))}:${fa(String(quizSession.secondsLeft % 60).padStart(2, "0"))}`;
        if (quizSession.secondsLeft <= 0) finishQuiz();
      }, 1000);
    }
    renderQuizQuestion();
  });
}
function renderQuizQuestion() {
  const session = quizSession;
  const question = session.questions[session.index];
  const s = subjectById(question.subject);
  view.innerHTML = `
    <p class="muted">سؤال ${fa(session.index + 1)} از ${fa(session.questions.length)}
      ${session.mode === "exam" ? `· <span id="examTimer">⏱ ${fa(Math.floor(session.secondsLeft / 60))}:${fa(String(session.secondsLeft % 60).padStart(2, "0"))}</span>` : ""}</p>
    <div class="progress"><i style="width:${Math.round((session.index / session.questions.length) * 100)}%"></i></div>
    <section class="card" style="margin-top:16px">
      <span class="chip">${esc(s.icon)} ${esc(s.name)}</span>
      <h2>${esc(question.question)}</h2>
      <div id="options">
        ${question.options.map((option, i) =>
          `<button class="btn option-btn" type="button" data-option="${i}">${fa(i + 1)}. ${esc(option)}</button>`).join("")}
      </div>
      <div id="feedback"></div>
    </section>`;
  view.querySelectorAll("[data-option]").forEach((button) => {
    button.addEventListener("click", () => {
      const chosen = Number(button.dataset.option);
      session.answers[session.index] = chosen;
      if (session.mode === "exam") {
        session.index += 1;
        if (session.index >= session.questions.length) finishQuiz();
        else renderQuizQuestion();
        return;
      }
      const correct = chosen === question.answer;
      view.querySelectorAll("[data-option]").forEach((btn) => {
        btn.disabled = true;
        const i = Number(btn.dataset.option);
        if (i === question.answer) btn.classList.add("correct");
        else if (i === chosen) btn.classList.add("wrong");
      });
      document.getElementById("feedback").innerHTML = `
        <p class="explain">${correct ? "✅ آفرین، درست بود!" : "❌ اشتباه بود."}<br>${esc(question.explanation)}</p>
        <button class="btn btn-primary" id="nextQuestion" type="button">
          ${session.index + 1 >= session.questions.length ? "دیدن نتیجه" : "سؤال بعد ⬅"}</button>`;
      document.getElementById("nextQuestion").addEventListener("click", () => {
        session.index += 1;
        if (session.index >= session.questions.length) finishQuiz();
        else renderQuizQuestion();
      });
    });
  });
}
function finishQuiz() {
  const session = quizSession;
  if (!session) return;
  clearInterval(session.timer);
  const correct = session.questions.filter((q, i) => session.answers[i] === q.answer).length;
  const total = session.questions.length;
  const percent = total ? Math.round((correct / total) * 100) : 0;
  state.quizHistory.push({
    date: formatJalali(), mode: session.mode, correct, total, percent,
  });
  state.questionsAnswered = (state.questionsAnswered || 0) + total;
  addXP(correct * 5 + (session.mode === "exam" ? 20 : 0), "برای آزمون");
  const wrong = session.questions
    .map((q, i) => ({ q, chosen: session.answers[i] }))
    .filter(({ q, chosen }) => chosen !== q.answer);
  quizSession = null;
  view.innerHTML = `
    <section class="card hero">
      <h1>${percent >= 80 ? "🏆 عالی بود!" : percent >= 50 ? "💪 خوب بود!" : "🌱 ادامه بده!"}</h1>
      <div class="stat-card"><div class="big">${fa(percent)}٪</div>
      <p class="muted">${fa(correct)} پاسخ درست از ${fa(total)} سؤال</p></div>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#/quiz">آزمون دوباره</a>
        <a class="btn" href="#/cards">مرور با فلش‌کارت</a>
        <a class="btn" href="#/">خانه</a>
      </div>
    </section>
    ${wrong.length ? `<h2>🔍 مرور پاسخ‌های اشتباه</h2>${wrong.map(({ q, chosen }) => `
      <section class="card" style="margin:12px 0">
        <span class="chip">${esc(subjectById(q.subject).icon)} ${esc(subjectById(q.subject).name)}</span>
        <h3>${esc(q.question)}</h3>
        <p>❌ پاسخ تو: ${chosen === undefined ? "بدون پاسخ" : esc(q.options[chosen])}</p>
        <p>✅ پاسخ درست: <strong>${esc(q.options[q.answer])}</strong></p>
        <p class="explain">${esc(q.explanation)}</p>
      </section>`).join("")}` : `<p class="explain">🎉 هیچ پاسخ اشتباهی نداشتی!</p>`}`;
}

/* ---------------- Flashcards ---------------- */
function allCards() {
  return [...FLASHCARDS, ...state.customCards];
}
function dueCards() {
  const now = Date.now();
  return allCards().filter((card) => {
    const record = state.cards[card.id];
    return !record || record.due <= now;
  });
}
function viewCards() {
  const due = dueCards();
  const boxes = [1, 2, 3, 4, 5].map(
    (box) => allCards().filter((c) => (state.cards[c.id]?.box || 1) === box).length
  );
  view.innerHTML = `
    <h1>🃏 فلش‌کارت لایتنر</h1>
    <p class="muted">مرور فاصله‌دار: هر کارت که بلد باشی دیرتر برمی‌گردد؛ هر کارت که بلد نباشی زودتر.</p>
    <section class="grid grid-4">
      <div class="card stat-card"><div class="big">${fa(due.length)}</div><div class="muted">کارت آماده مرور امروز</div></div>
      <div class="card stat-card"><div class="big">${fa(allCards().length)}</div><div class="muted">کل کارت‌ها</div></div>
      <div class="card stat-card"><div class="big">${fa(state.cardReviews)}</div><div class="muted">مرور انجام‌شده</div></div>
      <div class="card stat-card"><div class="big">${boxes.map(fa).join(" · ")}</div><div class="muted">کارت‌ها در جعبه‌های ۱ تا ۵</div></div>
    </section>
    <section class="card" style="margin-top:16px">
      ${due.length
        ? `<button class="btn btn-primary btn-block" id="startCards" type="button">🚀 شروع مرور (${fa(due.length)} کارت)</button>`
        : `<p class="explain">🎉 همه کارت‌های امروز مرور شده‌اند. فردا دوباره سر بزن!</p>`}
    </section>
    <h2>➕ کارت خودت را بساز</h2>
    <section class="card">
      <label for="cardFront">روی کارت (سؤال)</label>
      <input id="cardFront" type="text" placeholder="مثلاً: واحد نیرو چیست؟">
      <label for="cardBack">پشت کارت (پاسخ)</label>
      <input id="cardBack" type="text" placeholder="نیوتن (N)">
      <label for="cardSubject">درس</label>
      <select id="cardSubject">${SUBJECTS.map((s) => `<option value="${esc(s.id)}">${esc(s.icon)} ${esc(s.name)}</option>`).join("")}</select>
      <p style="margin-top:14px"><button class="btn btn-success" id="addCard" type="button">افزودن کارت</button></p>
    </section>
    <h2>💾 پشتیبان کارت‌ها</h2>
    <section class="card">
      <div class="hero-actions" style="justify-content:flex-start">
        <button class="btn" id="exportCards" type="button">⬇ خروجی JSON</button>
        <label class="btn" for="importCards" style="margin:0">⬆ ورود JSON</label>
        <input id="importCards" type="file" accept="application/json" class="hidden">
      </div>
    </section>`;
  document.getElementById("startCards")?.addEventListener("click", () => {
    cardSession = { queue: shuffle(due), index: 0, known: 0 };
    renderCard();
  });
  document.getElementById("addCard").addEventListener("click", () => {
    const front = document.getElementById("cardFront").value.trim();
    const back = document.getElementById("cardBack").value.trim();
    const subject = document.getElementById("cardSubject").value;
    if (!front || !back) { toast("هر دو طرف کارت را بنویس."); return; }
    state.customCards.push({ id: `custom-${Date.now()}`, subject, front, back });
    touchActivity(); save(); toast("کارتت اضافه شد 🃏"); viewCards();
  });
  document.getElementById("exportCards").addEventListener("click", () => {
    downloadJson("daneshyar-cards.json", { customCards: state.customCards, cards: state.cards });
  });
  document.getElementById("importCards").addEventListener("change", async (event) => {
    try {
      const data = JSON.parse(await event.target.files[0].text());
      if (Array.isArray(data.customCards)) state.customCards = data.customCards;
      if (data.cards && typeof data.cards === "object") state.cards = data.cards;
      save(); toast("کارت‌ها وارد شدند ✅"); viewCards();
    } catch { toast("فایل معتبر نیست."); }
  });
}
function renderCard() {
  const session = cardSession;
  if (!session || session.index >= session.queue.length) {
    view.innerHTML = `<section class="card hero"><h1>🎉 مرور تمام شد!</h1>
      <p class="muted">${fa(session?.known || 0)} کارت را بلد بودی از ${fa(session?.queue.length || 0)} کارت.</p>
      <div class="hero-actions"><a class="btn btn-primary" href="#/cards">بازگشت به فلش‌کارت‌ها</a>
      <a class="btn" href="#/">خانه</a></div></section>`;
    cardSession = null;
    return;
  }
  const card = session.queue[session.index];
  const s = subjectById(card.subject);
  const box = state.cards[card.id]?.box || 1;
  view.innerHTML = `
    <p class="muted">کارت ${fa(session.index + 1)} از ${fa(session.queue.length)} · جعبه ${fa(box)}</p>
    <div class="flashcard" id="flashcard" role="button" tabindex="0" aria-label="برای دیدن پاسخ کلیک کن">
      <div class="flashcard-inner">
        <div class="flash-face"><span class="chip">${esc(s.icon)} ${esc(s.name)}</span>${esc(card.front)}
          <small class="muted">برای دیدن پاسخ کلیک کن</small></div>
        <div class="flash-face flash-back"><span class="chip">✅ پاسخ</span>${esc(card.back)}</div>
      </div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <button class="btn btn-danger" id="cardUnknown" type="button">😕 بلد نبودم</button>
      <button class="btn btn-success" id="cardKnown" type="button">😎 بلد بودم</button>
    </div>`;
  const flip = () => document.getElementById("flashcard").classList.toggle("flipped");
  document.getElementById("flashcard").addEventListener("click", flip);
  document.getElementById("flashcard").addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
  });
  const answer = (known) => {
    state.cards[card.id] = leitnerNext(box, known);
    state.cardReviews += 1;
    if (known) { session.known += 1; addXP(2, "برای مرور کارت"); }
    else { touchActivity(); save(); }
    session.index += 1;
    renderCard();
  };
  document.getElementById("cardKnown").addEventListener("click", () => answer(true));
  document.getElementById("cardUnknown").addEventListener("click", () => answer(false));
}

/* ---------------- Formulas ---------------- */
function viewFormulas() {
  state.formulasViewed = [...new Set([...(state.formulasViewed || []), ...FORMULAS.map((f) => f.id)])];
  checkBadges(); save();
  view.innerHTML = `
    <h1>∑ برگه فرمول‌ها</h1>
    <div class="no-print" style="display:flex;gap:10px;flex-wrap:wrap">
      <input id="formulaSearch" type="search" placeholder="🔎 جست‌وجوی فرمول…" style="flex:1;min-width:220px">
      <button class="btn btn-primary" id="printFormulas" type="button">🖨 چاپ برگه فرمول</button>
    </div>
    <div id="formulaList"></div>`;
  const render = (query = "") => {
    const q = query.trim();
    const filtered = FORMULAS.filter((f) =>
      !q || f.title.includes(q) || f.formula.includes(q) || f.desc.includes(q));
    document.getElementById("formulaList").innerHTML = SUBJECTS.map((s) => {
      const items = filtered.filter((f) => f.subject === s.id);
      if (!items.length) return "";
      return `<h2>${esc(s.icon)} ${esc(s.name)}</h2><section class="grid grid-2">
        ${items.map((f) => `<article class="card"><h3>${esc(f.title)}</h3>
          <div class="formula-box">${esc(f.formula)}</div><p class="muted">${esc(f.desc)}</p></article>`).join("")}
      </section>`;
    }).join("") || `<p class="card">فرمولی پیدا نشد.</p>`;
  };
  render();
  document.getElementById("formulaSearch").addEventListener("input", (e) => render(e.target.value));
  document.getElementById("printFormulas").addEventListener("click", () => window.print());
}

/* ---------------- Tools ---------------- */
function viewTools(tab = "quadratic") {
  const tabs = [
    ["quadratic", "🧮 حل معادله"], ["periodic", "⚛️ جدول تناوبی"],
    ["molar", "🧪 جرم مولی"], ["convert", "🔁 تبدیل واحد"], ["constants", "🌌 ثابت‌ها"],
  ];
  view.innerHTML = `
    <h1>🧰 ابزارهای علمی</h1>
    <div class="tabs">${tabs.map(([id, label]) =>
      `<a class="btn ${tab === id ? "active" : ""}" href="#/tools/${id}">${label}</a>`).join("")}</div>
    <div id="toolBody"></div>`;
  const body = document.getElementById("toolBody");
  if (tab === "quadratic") {
    body.innerHTML = `<section class="card">
      <h2>حل معادله درجه دو ax² + bx + c = 0</h2>
      <div class="grid grid-3">
        <div><label for="qa">a</label><input id="qa" type="number" value="2" step="any"></div>
        <div><label for="qb">b</label><input id="qb" type="number" value="3" step="any"></div>
        <div><label for="qc">c</label><input id="qc" type="number" value="-5" step="any"></div>
      </div>
      <p style="margin-top:14px"><button class="btn btn-primary" id="solveBtn" type="button">حل کن</button></p>
      <div id="solveOut"></div></section>`;
    const solve = () => {
      const a = Number(document.getElementById("qa").value);
      const b = Number(document.getElementById("qb").value);
      const c = Number(document.getElementById("qc").value);
      const result = solveQuadratic(a, b, c);
      document.getElementById("solveOut").innerHTML =
        `<ol class="steps">${result.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
    };
    document.getElementById("solveBtn").addEventListener("click", solve);
    solve();
  } else if (tab === "periodic") {
    body.innerHTML = `<section class="card">
      <h2>جدول تناوبی (${fa(ELEMENTS.length)} عنصر)</h2>
      <p class="muted">روی هر عنصر کلیک کن تا مشخصاتش را ببینی.</p>
      <div class="periodic" id="periodicGrid"></div>
      <div id="elementDetail"></div></section>`;
    const grid = document.getElementById("periodicGrid");
    const colors = ["#5b8cff", "#22c55e", "#f59e0b", "#ef4444", "#9333ea", "#14b8a6", "#ec4899", "#eab308"];
    const categories = [...new Set(ELEMENTS.map((e) => e.category))];
    ELEMENTS.forEach((element) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "element";
      // لانتانیدها و اکتینیدها (به‌جز La و Ac) در دو ردیف جدا زیر جدول اصلی می‌نشینند
      if (element.group === null) {
        const fStart = element.period === 6 ? 58 : 90;
        button.style.gridColumn = 3 + (element.n - fStart);
        button.style.gridRow = element.period + 3;
      } else {
        button.style.gridColumn = element.group;
        button.style.gridRow = element.period;
      }
      button.style.borderTop = `4px solid ${colors[categories.indexOf(element.category) % colors.length]}`;
      button.innerHTML = `<small>${fa(element.n)}</small><strong>${esc(element.symbol)}</strong>`;
      button.setAttribute("aria-label", `${element.name} ${element.symbol}`);
      button.addEventListener("click", () => {
        state.elementsViewed = [...new Set([...(state.elementsViewed || []), element.n])];
        checkBadges(); save();
        grid.querySelectorAll(".element").forEach((el) => el.classList.remove("selected"));
        button.classList.add("selected");
        document.getElementById("elementDetail").innerHTML = `
          <div class="explain"><strong>${esc(element.symbol)} — ${esc(element.name)}</strong><br>
          عدد اتمی: ${fa(element.n)} · جرم اتمی: ${fa(element.mass)} u · دسته: ${esc(element.category)} ·
          ${element.group === null ? "بلوک f" : `گروه ${fa(element.group)}`} · دوره ${fa(element.period)}</div>`;
      });
      grid.appendChild(button);
    });
  } else if (tab === "molar") {
    body.innerHTML = `<section class="card">
      <h2>جرم مولی ترکیب شیمیایی</h2>
      <label for="formulaInput">فرمول شیمیایی</label>
      <input id="formulaInput" type="text" value="H2SO4" dir="ltr" style="text-align:left">
      <p class="kbd-hint">مثال: H2O · CO2 · Ca(OH)2 · C6H12O6</p>
      <p><button class="btn btn-primary" id="molarBtn" type="button">حساب کن</button></p>
      <div id="molarOut"></div></section>`;
    const run = () => {
      const out = document.getElementById("molarOut");
      try {
        const result = molarMass(document.getElementById("formulaInput").value);
        out.innerHTML = `<div class="formula-box">M(${esc(result.pretty)}) ≈ ${fa(result.total)} g/mol</div>
          <div class="table-wrap"><table><thead><tr><th>عنصر</th><th>تعداد</th><th>جرم اتمی</th><th>سهم</th></tr></thead>
          <tbody>${result.breakdown.map((row) => `<tr><td>${esc(row.element)}</td><td>${fa(row.count)}</td>
            <td>${fa(row.mass)}</td><td>${fa(row.subtotal)} g/mol</td></tr>`).join("")}</tbody></table></div>`;
      } catch (error) {
        out.innerHTML = `<p class="explain">⚠️ ${esc(error.message)}</p>`;
      }
    };
    document.getElementById("molarBtn").addEventListener("click", run);
    run();
  } else if (tab === "convert") {
    const units = [
      ["mm", "میلی‌متر"], ["cm", "سانتی‌متر"], ["m", "متر"], ["km", "کیلومتر"],
      ["in", "اینچ"], ["ft", "فوت"], ["mi", "مایل"], ["mg", "میلی‌گرم"], ["g", "گرم"],
      ["kg", "کیلوگرم"], ["t", "تن"], ["lb", "پوند"], ["c", "سانتی‌گراد °C"],
      ["f", "فارنهایت °F"], ["k", "کلوین K"], ["m/s", "متر بر ثانیه"], ["km/h", "کیلومتر بر ساعت"],
      ["mph", "مایل بر ساعت"], ["s", "ثانیه"], ["min", "دقیقه"], ["h", "ساعت"],
      ["day", "روز"], ["ml", "میلی‌لیتر"], ["l", "لیتر"], ["m3", "متر مکعب"],
    ];
    const options = (selected) => units.map(([value, label]) =>
      `<option value="${value}" ${value === selected ? "selected" : ""}>${label} (${value})</option>`).join("");
    body.innerHTML = `<section class="card">
      <h2>تبدیل واحد</h2>
      <div class="grid grid-3">
        <div><label for="convValue">مقدار</label><input id="convValue" type="number" value="36" step="any"></div>
        <div><label for="convFrom">از</label><select id="convFrom">${options("km/h")}</select></div>
        <div><label for="convTo">به</label><select id="convTo">${options("m/s")}</select></div>
      </div>
      <p style="margin-top:14px"><button class="btn btn-primary" id="convBtn" type="button">تبدیل کن</button></p>
      <div id="convOut"></div></section>`;
    const run = () => {
      const out = document.getElementById("convOut");
      const value = Number(document.getElementById("convValue").value);
      const from = document.getElementById("convFrom").value;
      const to = document.getElementById("convTo").value;
      try {
        const result = convertUnit(value, from, to);
        out.innerHTML = `<div class="formula-box">${fa(value)} ${esc(from)} = ${fa(Number(result.toPrecision(10)))} ${esc(to)}</div>`;
      } catch (error) {
        out.innerHTML = `<p class="explain">⚠️ ${esc(error.message)}</p>`;
      }
    };
    document.getElementById("convBtn").addEventListener("click", run);
    run();
  } else {
    body.innerHTML = `<section class="grid grid-3">
      ${CONSTANTS.map((c) => `<article class="card stat-card">
        <div class="big" dir="ltr">${esc(c.symbol)}</div><strong>${esc(c.name)}</strong>
        <div class="formula-box" style="font-size:18px">${esc(c.value)} ${esc(c.unit)}</div></article>`).join("")}
    </section>`;
  }
}

/* ---------------- Planner + Pomodoro ---------------- */
function viewPlanner() {
  const tasks = state.tasks;
  view.innerHTML = `
    <h1>🍅 تمرکز و برنامه مطالعه</h1>
    <p class="muted">امروز ${esc(formatJalali())}</p>
    <section class="grid grid-2">
      <article class="card">
        <h2>⏱ تایمر پومودورو</h2>
        <div class="timer-big" id="pomoTime">۲۵:۰۰</div>
        <label for="pomoMinutes">مدت تمرکز (دقیقه)</label>
        <select id="pomoMinutes">
          <option value="15">۱۵ دقیقه</option><option value="25" selected>۲۵ دقیقه</option>
          <option value="45">۴۵ دقیقه</option><option value="60">۶۰ دقیقه</option>
        </select>
        <div class="hero-actions">
          <button class="btn btn-success" id="pomoStart" type="button">▶ شروع تمرکز</button>
          <button class="btn btn-danger" id="pomoStop" type="button">⏹ توقف</button>
        </div>
        <p class="muted">جلسه‌های تمرکز انجام‌شده: ${fa(state.pomodoro.length)} ·
          مجموع ${fa(state.pomodoro.reduce((sum, p) => sum + p.minutes, 0))} دقیقه</p>
      </article>
      <article class="card">
        <h2>✅ برنامه مطالعه</h2>
        <div style="display:flex;gap:8px">
          <input id="taskInput" type="text" placeholder="مثلاً: حل ۲۰ تست فیزیک">
          <button class="btn btn-primary" id="addTask" type="button">افزودن</button>
        </div>
        <div id="taskList" style="margin-top:12px">
          ${tasks.length ? tasks.map((task) => `
            <div class="task-row">
              <input type="checkbox" data-task="${esc(task.id)}" ${task.done ? "checked" : ""} aria-label="انجام شد">
              <span class="${task.done ? "done" : ""}" style="flex:1">${esc(task.title)}</span>
              <small class="muted">${esc(task.date)}</small>
              <button class="btn btn-ghost" type="button" data-del-task="${esc(task.id)}" aria-label="حذف">🗑</button>
            </div>`).join("") : `<p class="muted">هنوز کاری نداری؛ اولین برنامه‌ات را بنویس.</p>`}
        </div>
      </article>
    </section>`;
  let remaining = 25 * 60;
  let sessionMinutes = 25;
  const timeEl = document.getElementById("pomoTime");
  const renderTime = () => {
    timeEl.textContent = `${fa(Math.floor(remaining / 60))}:${fa(String(remaining % 60).padStart(2, "0"))}`;
  };
  document.getElementById("pomoMinutes").addEventListener("change", (e) => {
    sessionMinutes = Number(e.target.value);
    remaining = sessionMinutes * 60;
    renderTime();
  });
  document.getElementById("pomoStart").addEventListener("click", () => {
    clearInterval(pomodoroTimer);
    toast("🍅 تمرکز شروع شد؛ گوشی را کنار بگذار!");
    pomodoroTimer = setInterval(() => {
      remaining -= 1;
      renderTime();
      if (remaining <= 0) {
        clearInterval(pomodoroTimer);
        state.pomodoro.push({ date: formatJalali(), minutes: sessionMinutes });
        const hour = new Date().getHours();
        if (hour >= 21 || hour < 5) state.nightSessions = (state.nightSessions || 0) + 1;
        addXP(sessionMinutes, "برای جلسه تمرکز");
        toast("🎉 جلسه تمرکز تمام شد؛ کمی استراحت کن.");
        viewPlanner();
      }
    }, 1000);
  });
  document.getElementById("pomoStop").addEventListener("click", () => {
    clearInterval(pomodoroTimer);
    toast("تایمر متوقف شد.");
  });
  document.getElementById("addTask").addEventListener("click", () => {
    const input = document.getElementById("taskInput");
    const title = input.value.trim();
    if (!title) return;
    state.tasks.push({ id: `task-${Date.now()}`, title, done: false, date: formatJalali() });
    touchActivity(); save(); viewPlanner();
  });
  view.querySelectorAll("[data-task]").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const task = state.tasks.find((t) => t.id === checkbox.dataset.task);
      if (!task) return;
      task.done = checkbox.checked;
      if (task.done) addXP(10, "برای انجام کار برنامه");
      else save();
      viewPlanner();
    });
  });
  view.querySelectorAll("[data-del-task]").forEach((button) => {
    button.addEventListener("click", () => {
      state.tasks = state.tasks.filter((t) => t.id !== button.dataset.delTask);
      save(); viewPlanner();
    });
  });
}

/* ---------------- Search ---------------- */
function viewSearch() {
  view.innerHTML = `
    <h1>🔎 جست‌وجوی سراسری</h1>
    <input id="globalSearch" type="search" placeholder="مثلاً: مشتق، pH، فتوسنتز، زلزله…" autofocus>
    <div id="searchResults" style="margin-top:16px">
      <p class="muted">در درس‌ها، فرمول‌ها و سؤال‌ها جست‌وجو می‌شود.</p>
    </div>`;
  const input = document.getElementById("globalSearch");
  input.addEventListener("input", () => {
    const q = input.value.trim();
    const out = document.getElementById("searchResults");
    if (q.length < 2) { out.innerHTML = `<p class="muted">حداقل دو حرف بنویس.</p>`; return; }
    const lessons = LESSONS.filter((l) =>
      l.title.includes(q) || l.summary.includes(q) || l.points.some((p) => p.includes(q)));
    const formulas = FORMULAS.filter((f) =>
      f.title.includes(q) || f.formula.includes(q) || f.desc.includes(q));
    const questions = QUESTIONS.filter((item) =>
      item.question.includes(q) || item.explanation.includes(q)).slice(0, 10);
    out.innerHTML = `
      ${lessons.length ? `<h2>📚 درس‌ها</h2>${lessons.map((l) =>
        `<a class="card search-result" href="#/lesson/${esc(l.id)}">${esc(subjectById(l.subject).icon)} <strong>${esc(l.title)}</strong><br>
         <span class="muted">${esc(l.summary)}</span></a>`).join("")}` : ""}
      ${formulas.length ? `<h2>∑ فرمول‌ها</h2>${formulas.map((f) =>
        `<article class="card" style="margin:10px 0"><strong>${esc(f.title)}</strong>
         <div class="formula-box">${esc(f.formula)}</div><p class="muted">${esc(f.desc)}</p></article>`).join("")}` : ""}
      ${questions.length ? `<h2>📝 سؤال‌ها</h2>${questions.map((item) =>
        `<article class="card" style="margin:10px 0"><span class="chip">${esc(subjectById(item.subject).name)}</span>
         <p>${esc(item.question)}</p><p class="explain">✅ ${esc(item.options[item.answer])} — ${esc(item.explanation)}</p></article>`).join("")}` : ""}
      ${!lessons.length && !formulas.length && !questions.length
        ? `<p class="card">چیزی پیدا نشد؛ کلمه دیگری امتحان کن.</p>` : ""}`;
  });
}

/* ---------------- Settings ---------------- */
function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
function viewSettings() {
  view.innerHTML = `
    <h1>⚙️ تنظیمات</h1>
    <section class="card">
      <h2>🎨 ظاهر</h2>
      <button class="btn" id="themeToggle" type="button">
        ${state.theme === "dark" ? "☀️ تم روشن" : "🌙 تم تیره"}</button>
      <label for="goalInput">هدف XP روزانه</label>
      <input id="goalInput" type="number" min="10" step="10" value="${esc(state.goal)}">
      <p style="margin-top:12px"><button class="btn btn-primary" id="saveGoal" type="button">ذخیره هدف</button></p>
    </section>
    <section class="card" style="margin-top:16px">
      <h2>💾 پشتیبان پیشرفت</h2>
      <p class="muted">همه پیشرفتت فقط روی همین دستگاه ذخیره می‌شود؛ برای انتقال به دستگاه دیگر خروجی بگیر.</p>
      <div class="hero-actions" style="justify-content:flex-start">
        <button class="btn" id="exportAll" type="button">⬇ خروجی همه پیشرفت</button>
        <label class="btn" for="importAll" style="margin:0">⬆ ورود پیشرفت</label>
        <input id="importAll" type="file" accept="application/json" class="hidden">
      </div>
    </section>
    <section class="card" style="margin-top:16px">
      <h2>🗑 بازنشانی</h2>
      <p class="muted">همه XP، درس‌های خوانده‌شده، کارت‌ها و برنامه‌ها پاک می‌شوند.</p>
      <button class="btn btn-danger" id="resetAll" type="button">پاک‌کردن همه پیشرفت</button>
    </section>`;
  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("saveGoal").addEventListener("click", () => {
    state.goal = Math.max(10, Number(document.getElementById("goalInput").value) || 50);
    save(); toast("هدف روزانه ذخیره شد 🎯");
  });
  document.getElementById("exportAll").addEventListener("click", () => {
    downloadJson("daneshyar-progress.json", state);
  });
  document.getElementById("importAll").addEventListener("change", async (event) => {
    try {
      const data = JSON.parse(await event.target.files[0].text());
      state = { ...defaultState(), ...data };
      applyTheme(); save(); toast("پیشرفتت وارد شد ✅"); viewSettings();
    } catch { toast("فایل معتبر نیست."); }
  });
  document.getElementById("resetAll").addEventListener("click", () => {
    if (!confirm("مطمئنی؟ همه پیشرفتت پاک می‌شود.")) return;
    const theme = state.theme;
    state = { ...defaultState(), theme };
    save(); toast("همه پیشرفت پاک شد."); location.hash = "#/";
  });
}

/* ---------------- Shell / router ---------------- */
function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  document.getElementById("themeBtn").textContent = state.theme === "dark" ? "☀️" : "🌙";
}
function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  applyTheme(); save();
  if (location.hash.startsWith("#/settings")) viewSettings();
}
document.getElementById("themeBtn").addEventListener("click", toggleTheme);

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstall = event;
  document.getElementById("installBtn").classList.remove("hidden");
});
document.getElementById("installBtn").addEventListener("click", async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  await deferredInstall.userChoice;
  deferredInstall = null;
  document.getElementById("installBtn").classList.add("hidden");
});

function router() {
  clearInterval(pomodoroTimer);
  if (quizSession?.timer) clearInterval(quizSession.timer);
  const hash = location.hash.replace(/^#\/?/, "");
  const [route, param] = hash.split("/");
  document.querySelectorAll(".mainnav a").forEach((link) => {
    const key = link.dataset.route;
    link.classList.toggle("active",
      key === route || (key === "dashboard" && !route) ||
      (key === "lessons" && route === "lesson"));
  });
  window.scrollTo({ top: 0 });
  if (!route) viewDashboard();
  else if (route === "lessons") viewLessons(param || "");
  else if (route === "lesson") viewLesson(param);
  else if (route === "quiz") viewQuizSetup();
  else if (route === "cards") viewCards();
  else if (route === "formulas") viewFormulas();
  else if (route === "tools") viewTools(param || "quadratic");
  else if (route === "planner") viewPlanner();
  else if (route === "search") viewSearch();
  else if (route === "settings") viewSettings();
  else viewDashboard();
  view.focus({ preventScroll: true });
}
window.addEventListener("hashchange", router);

applyTheme();
renderXpPill();
router();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
