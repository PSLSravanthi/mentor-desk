/* ===== MentorDesk app: routing, rendering, and API-backed personalization ===== */

// ---------- Helpers ----------
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function scoreColor(score) {
  return score >= 75 ? "var(--good)" : score >= 50 ? "var(--warn)" : "var(--bad)";
}

function gaugeHTML(score, label) {
  const C = 2 * Math.PI * 52;
  const offset = C - (score / 100) * C;
  return `<div class="gauge">
    <svg viewBox="0 0 120 120">
      <circle class="g-bg" cx="60" cy="60" r="52"></circle>
      <circle class="g-val" cx="60" cy="60" r="52" stroke="${scoreColor(score)}"
        stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"></circle>
    </svg>
    <div class="gauge-label"><strong>${score}</strong><span>${esc(label)}</span></div>
  </div>`;
}

function barHTML(label, value) {
  return `<div class="bar-row">
    <div class="bar-head"><span>${esc(label)}</span><span>${value}%</span></div>
    <div class="bar-track"><div class="bar-fill" style="width:${value}%;background:${scoreColor(value)}"></div></div>
  </div>`;
}

function loadingCard(msg) { return `<div class="placeholder-box"><p>${esc(msg || "Loading…")}</p></div>`; }
function errorCard(msg) { return `<div class="result-card"><h3>🙁 Something went wrong</h3><p style="color:var(--ink-soft);font-size:14px">${esc(msg)}</p></div>`; }

// ---------- SPA routing ----------
const ROUTES = ["home", "interview-prep", "company-prep", "answer-coach", "ats-score", "resume-tailor", "login", "onboarding"];
const PROTECTED = ["interview-prep", "company-prep", "answer-coach", "ats-score", "resume-tailor", "onboarding"];
let pendingRoute = null; // where to go after a login triggered by a redirect

function navigate() {
  let route = location.hash.replace(/^#\//, "") || "home";
  if (!ROUTES.includes(route)) route = "home";
  if (PROTECTED.includes(route) && !currentUser) {
    pendingRoute = route === "onboarding" ? null : route;
    route = "login";
  } else if (route === "login" && currentUser) {
    route = "home";
  } else if (PROTECTED.includes(route) && route !== "onboarding" && currentUser && !currentUser.hasProfile) {
    route = "onboarding"; // profile not set up yet — finish it first
  }
  if (window.speechSynthesis) window.speechSynthesis.cancel();

  // saved resume flows into the resume tools automatically
  if (currentUser && currentProfile && currentProfile.resume) {
    if (route === "ats-score" && !$("#atsResume").value.trim()) $("#atsResume").value = currentProfile.resume;
    if (route === "resume-tailor" && !$("#tailorResume").value.trim()) $("#tailorResume").value = currentProfile.resume;
  }

  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  const page = $("#page-" + route);
  if (page) page.classList.add("active");
  document.querySelectorAll(".main-nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === route));
  $("#mainNav").classList.remove("open");
  $("#navToggle").classList.remove("open");
  $("#navToggle").setAttribute("aria-expanded", "false");

  if (route === "interview-prep") { renderChips(); renderQuestions(); }
  else if (route === "company-prep") { $("#companyDetail").hidden = true; $("#companyHome").hidden = false; renderCompanyGrid(); }

  window.scrollTo({ top: 0 });
}

window.addEventListener("hashchange", navigate);

$("#navToggle").addEventListener("click", () => {
  const nav = $("#mainNav"), btn = $("#navToggle");
  const open = nav.classList.toggle("open");
  btn.classList.toggle("open", open);
  btn.setAttribute("aria-expanded", String(open));
});

// ---------- Auth (real accounts via the MentorDesk API — see js/api.js) ----------
let currentUser = null;    // { id, name, email, provider, hasProfile }
let currentProfile = null; // { resume, role, domain, level, companies, skills, updatedAt }

function firstName() { return currentUser ? currentUser.name.split(/\s+/)[0] : ""; }

function isAuthExpired(err) { return err instanceof Api.ApiError && err.status === 401; }

function handleSessionExpired() {
  Api.clearToken();
  currentUser = null;
  currentProfile = null;
  invalidateCoachingBlock();
  updateAuthUI();
  pendingRoute = (location.hash.replace(/^#\//, "") || null);
  location.hash = "#/login";
  navigate();
}

async function refreshCurrentProfile() {
  if (!currentUser || !currentUser.hasProfile) { currentProfile = null; return; }
  try { currentProfile = await Api.getProfile(); }
  catch { currentProfile = null; }
}

async function initSession() {
  const token = Api.getToken();
  if (!token) return;
  try {
    currentUser = await Api.me();
    await refreshCurrentProfile();
  } catch {
    Api.clearToken();
    currentUser = null;
    currentProfile = null;
  }
}

function logout() {
  Api.clearToken();
  currentUser = null;
  currentProfile = null;
  invalidateCoachingBlock();
  ["#atsResume", "#atsJd", "#tailorResume", "#tailorJd", "#answerText", "#answerQuestion"].forEach((s) => { $(s).value = ""; });
  updateAuthUI();
  applyProfileDefaults();
  location.hash = "#/";
}

let authMode = "signin";
function setAuthMode(mode) {
  authMode = mode;
  $("#tabSignin").classList.toggle("active", mode === "signin");
  $("#tabSignup").classList.toggle("active", mode === "signup");
  $("#nameField").hidden = mode !== "signup";
  $("#authSubmit").textContent = mode === "signin" ? "Sign in" : "Create account";
  $("#authError").textContent = "";
}
$("#tabSignin").addEventListener("click", () => setAuthMode("signin"));
$("#tabSignup").addEventListener("click", () => setAuthMode("signup"));

async function completeLogin(authResponse) {
  Api.setToken(authResponse.token);
  currentUser = authResponse.user;
  await refreshCurrentProfile();
  invalidateCoachingBlock();
  updateAuthUI();
  applyProfileDefaults();
  prefillOnboarding();
  const dest = currentUser.hasProfile ? (pendingRoute || "") : "onboarding";
  pendingRoute = null;
  location.hash = "#/" + dest;
  navigate();
}

$("#authForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#authName").value.trim();
  const email = $("#authEmail").value.trim();
  const pass = $("#authPass").value;
  const err = (msg) => { $("#authError").textContent = msg; };
  $("#authError").textContent = "";
  $("#authSubmit").disabled = true;
  try {
    const resp = authMode === "signup" ? await Api.register(name, email, pass) : await Api.login(email, pass);
    $("#authPass").value = "";
    await completeLogin(resp);
  } catch (ex) {
    err(ex.message);
  } finally {
    $("#authSubmit").disabled = false;
  }
});

// ---------- Social sign-in (simulated OAuth — swap in real client IDs to go live) ----------
let socialProvider = null;

function toggleSocialPanel(open) {
  $("#socialPanel").hidden = !open;
  ["#socialBtns", "#authDivider", "#authForm", "#authFootnote"].forEach((s) => { $(s).hidden = open; });
  document.querySelector(".auth-tabs").hidden = open;
  $("#socialError").textContent = "";
}

function openSocialPanel(provider) {
  socialProvider = provider;
  const label = provider === "google" ? "Google" : "LinkedIn";
  $("#socialTitle").innerHTML = `Continue with <strong>${label}</strong> <span class="demo-pill">demo</span>`;
  $("#socialEmailLabel").textContent = provider === "google" ? "Your Gmail address" : "Your LinkedIn email";
  $("#socialEmail").placeholder = provider === "google" ? "you@gmail.com" : "you@example.com";
  toggleSocialPanel(true);
  $("#socialName").focus();
}

$("#googleBtn").addEventListener("click", () => openSocialPanel("google"));
$("#linkedinBtn").addEventListener("click", () => openSocialPanel("linkedin"));
$("#socialCancel").addEventListener("click", () => toggleSocialPanel(false));

$("#socialContinue").addEventListener("click", async () => {
  const name = $("#socialName").value.trim();
  const email = $("#socialEmail").value.trim();
  const err = (msg) => { $("#socialError").textContent = msg; };
  $("#socialError").textContent = "";
  $("#socialContinue").disabled = true;
  try {
    const resp = await Api.socialLogin(name, email, socialProvider);
    toggleSocialPanel(false);
    await completeLogin(resp);
  } catch (ex) {
    err(ex.message);
  } finally {
    $("#socialContinue").disabled = false;
  }
});

// ---------- Onboarding / preferences ----------
let obSelectedCompanies = [];

function buildOnboardingControls() {
  $("#obDomain").innerHTML = DOMAIN_LIST.map((d) => `<option value="${d.id}">${esc(d.label)}</option>`).join("");
  $("#obCompanies").innerHTML = COMPANY_LIST.map((c) =>
    `<button type="button" class="chip-btn" data-ob-company="${c.id}">${c.emoji} ${esc(c.name)}</button>`).join("");
}

$("#obCompanies").addEventListener("click", (e) => {
  const chip = e.target.closest("[data-ob-company]");
  if (!chip) return;
  const id = chip.dataset.obCompany;
  if (obSelectedCompanies.includes(id)) obSelectedCompanies = obSelectedCompanies.filter((x) => x !== id);
  else obSelectedCompanies.push(id);
  chip.classList.toggle("active");
});

function prefillOnboarding() {
  const p = currentProfile;
  obSelectedCompanies = p ? [...p.companies] : [];
  $("#obResume").value = p ? p.resume : "";
  $("#obRole").value = p ? p.role : "";
  $("#obDomain").value = p ? p.domain : "behavioral";
  $("#obLevel").value = p ? p.level : "mid";
  document.querySelectorAll("[data-ob-company]").forEach((chip) =>
    chip.classList.toggle("active", obSelectedCompanies.includes(chip.dataset.obCompany)));
}

$("#obSampleBtn").addEventListener("click", async () => {
  const s = await loadSamples();
  $("#obResume").value = s.resume;
});

$("#obSaveBtn").addEventListener("click", async () => {
  const resume = $("#obResume").value.trim();
  const role = $("#obRole").value.trim();
  const err = (msg) => { $("#obError").textContent = msg; };
  $("#obError").textContent = "";
  $("#obSaveBtn").disabled = true;
  try {
    currentProfile = await Api.saveProfile({
      resume, role,
      domain: $("#obDomain").value,
      level: $("#obLevel").value,
      companies: [...obSelectedCompanies]
    });
    currentUser = { ...currentUser, hasProfile: true };
    invalidateCoachingBlock();
    updateAuthUI();
    applyProfileDefaults();
    const dest = pendingRoute || "";
    pendingRoute = null;
    location.hash = "#/" + dest;
    navigate();
  } catch (ex) {
    if (isAuthExpired(ex)) return handleSessionExpired();
    err(ex.message);
  } finally {
    $("#obSaveBtn").disabled = false;
  }
});

// ---------- Personalization ----------
function updateAuthUI() {
  document.querySelectorAll(".nav-auth-item").forEach((el) => el.remove());
  const nav = $("#mainNav");
  if (currentUser) {
    nav.insertAdjacentHTML("beforeend",
      `<a href="#/onboarding" data-link data-route="onboarding" class="nav-auth-item nav-user" title="Edit your preferences">👤 ${esc(firstName())}</a>
       <a href="#" class="nav-auth-item" id="logoutLink">Log out</a>`);
    $("#logoutLink").addEventListener("click", (e) => { e.preventDefault(); logout(); });
  } else {
    nav.insertAdjacentHTML("beforeend", `<a href="#/login" data-link data-route="login" class="nav-auth-item nav-user">Sign in</a>`);
  }
  const strip = $("#profileStrip");
  if (currentUser && currentProfile) {
    const comps = currentProfile.companies.map((id) => (COMPANY_LIST.find((c) => c.id === id) || {}).name).filter(Boolean);
    strip.hidden = false;
    strip.innerHTML = `👋 Welcome back, <strong>${esc(firstName())}</strong> — preparing for <strong>${esc(currentProfile.role)}</strong>${comps.length ? ` at ${esc(comps.slice(0, 3).join(", "))}` : ""} · <a href="#/onboarding" data-link>Edit preferences</a>`;
  } else if (currentUser) {
    strip.hidden = false;
    strip.innerHTML = `👋 Hi <strong>${esc(firstName())}</strong> — <a href="#/onboarding" data-link>finish setting up your profile</a> to personalize every question for you.`;
  } else {
    strip.hidden = true;
  }
}

/* The per-question tailored coaching block, driven by the user's profile (server-computed). */
function renderCoachingBlockHtml(block) {
  if (!currentUser) {
    return `<h5>✨ Make it yours</h5><p><a href="#/login" data-link>Sign in</a> and add your resume + target role to get this question tailored to you.</p>`;
  }
  if (!block || !block.hasProfile) {
    return `<h5>✨ Make it yours</h5><p><a href="#/onboarding" data-link>Finish your profile</a> to get this question tailored to your resume and target role.</p>`;
  }
  return `
    <h5>${esc(block.headline)}</h5>
    <p>${esc(block.note)}</p>
    <h5>Your answer skeleton</h5>
    <ul>
      <li><strong>Situation:</strong> ${esc(block.situation)}</li>
      <li><strong>Task:</strong> ${esc(block.task)}</li>
      <li><strong>Action:</strong> ${esc(block.action)}</li>
      <li><strong>Result:</strong> ${esc(block.result)}</li>
    </ul>`;
}

let coachingBlockCache = null;
function invalidateCoachingBlock() { coachingBlockCache = null; }

async function getCoachingBlockHtml() {
  if (!currentUser) return renderCoachingBlockHtml(null);
  if (coachingBlockCache) return coachingBlockCache;
  try {
    const block = await Api.getCoachingBlock();
    coachingBlockCache = renderCoachingBlockHtml(block);
  } catch (ex) {
    if (isAuthExpired(ex)) { handleSessionExpired(); return renderCoachingBlockHtml(null); }
    coachingBlockCache = renderCoachingBlockHtml({ hasProfile: false });
  }
  return coachingBlockCache;
}

/* Reset the app's defaults to match (or forget) the signed-in user's preferences. */
function applyProfileDefaults() {
  currentSection = "all";
  if (currentUser && currentProfile) {
    currentDomain = currentProfile.domain;
    currentLevel = currentProfile.level;
  } else {
    currentDomain = "behavioral";
    currentLevel = "all";
  }
  $("#levelSelect").value = currentLevel;
  const note = $("#prepFriendly");
  if (currentUser && currentProfile) {
    const dLabel = ((DOMAIN_LIST.find((d) => d.id === currentProfile.domain) || {}).label || "").split(" (")[0];
    note.hidden = false;
    note.innerHTML = `You've got this, ${esc(firstName())}! 💪 We've queued up <strong>${esc(dLabel)}</strong> questions at your level, plus <strong>technical questions built from your resume</strong>. Use the focus areas to switch between technical, behavioural, and leadership practice.`;
  } else if (currentUser) {
    note.hidden = false;
    note.innerHTML = `Hi ${esc(firstName())}! 👋 <a href="#/onboarding" data-link>Finish your profile</a> and we'll build a technical section straight from your resume.`;
  } else {
    note.hidden = true;
  }
  renderChips();
}

// ---------- Home: domain strip ----------
function renderDomainStrip() {
  $("#domainStrip").innerHTML = DOMAIN_LIST.map(
    (d) => `<button class="domain-pill" data-domain="${d.id}">${esc(d.label)}</button>`
  ).join("");
}
$("#domainStrip").addEventListener("click", (e) => {
  const pill = e.target.closest(".domain-pill");
  if (!pill) return;
  currentDomain = pill.dataset.domain;
  location.hash = "#/interview-prep";
  renderChips();
  renderQuestions();
});

// ---------- Interview Prep ----------
let currentDomain = "behavioral";
let currentLevel = "all";
let currentSection = "all";

function renderChips() {
  $("#domainChips").innerHTML = DOMAIN_LIST.map(
    (d) => `<button class="chip-btn ${d.id === currentDomain ? "active" : ""}" data-domain="${d.id}">${esc(d.label)}</button>`
  ).join("");
  $("#sectionChips").innerHTML = SECTION_LIST.map(
    (s) => `<button class="chip-btn ${s.id === currentSection ? "active" : ""}" data-section="${s.id}">${esc(s.label)}</button>`
  ).join("");
}

function questionCardHTML(q, domainTag, coachBlockHtml) {
  const mine = q.fromResume;
  return `
    <div class="q-card">
      <button class="q-head" aria-expanded="false">
        <span class="q-tags">
          <span class="tag ${mine ? "tag-mine" : "tag-domain"}">${mine ? "⭐ From your resume" : esc(domainTag)}</span>
          <span class="tag tag-type">${esc(q.type)}</span>
          <span class="tag tag-${q.level}">${esc(q.level)}</span>
        </span>
        <span class="q-text">${esc(q.text)}</span>
        <span class="q-caret">▾</span>
      </button>
      <div class="q-body">
        <h5>A strong answer covers</h5>
        <ul>${q.covers.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
        <h5>Common pitfall</h5>
        <p>${esc(q.pitfall)}</p>
        ${coachBlockHtml}
        <div class="q-practice">
          <button type="button" class="btn btn-ghost btn-small" data-say="${esc(q.text)}">🔊 Listen</button>
          <a class="btn btn-primary btn-small" href="#/answer-coach" data-link data-practice="${esc(q.text)}">🎤 Practice with mic →</a>
        </div>
      </div>
    </div>`;
}

async function renderQuestions() {
  $("#questionList").innerHTML = loadingCard("Finding the right questions for you…");
  $("#qCount").textContent = "";

  let result;
  try {
    result = await Api.getQuestions(currentDomain, currentLevel, currentSection);
  } catch (ex) {
    if (isAuthExpired(ex)) return handleSessionExpired();
    $("#questionList").innerHTML = errorCard(ex.message);
    return;
  }

  const { questions, levelRelaxed, fromResumeCount } = result;
  const total = questions.length;
  $("#qCount").textContent = total
    ? `${total} question${total === 1 ? "" : "s"}${currentUser ? ` picked for you, ${firstName()}` : ""}${fromResumeCount ? ` — ${fromResumeCount} built from your resume ⭐` : ""}${levelRelaxed ? " (showing all levels for this focus area)" : ""}`
    : "";

  if (!total) {
    $("#questionList").innerHTML = `<div class="placeholder-box"><p>Nothing in this focus area for this domain yet — try another combination. You're covering great ground! 💛</p></div>`;
    return;
  }

  const domainLabel = ((DOMAIN_LIST.find((d) => d.id === currentDomain) || {}).label || "").split(" (")[0];
  const coachBlock = await getCoachingBlockHtml();
  $("#questionList").innerHTML = questions.map((q) => questionCardHTML(q, domainLabel, coachBlock)).join("");
}

$("#sectionChips").addEventListener("click", (e) => {
  const chip = e.target.closest("[data-section]");
  if (!chip) return;
  currentSection = chip.dataset.section;
  renderChips();
  renderQuestions();
});

/* Shared delegation: read-aloud buttons, practice links, and question-card toggles
   (used by both Interview Prep and Company Prep). */
document.addEventListener("click", (e) => {
  const say = e.target.closest("[data-say]");
  if (say) { e.preventDefault(); speak(say.dataset.say); return; }
  const practice = e.target.closest("[data-practice]");
  if (practice) {
    $("#answerQuestion").value = practice.dataset.practice;
    setTimeout(() => speak("Here's your question. " + practice.dataset.practice), 250);
    return; // the anchor's href navigates to the Answer Coach
  }
  const head = e.target.closest(".q-head");
  if (head) {
    const card = head.closest(".q-card");
    const open = card.classList.toggle("open");
    head.setAttribute("aria-expanded", String(open));
  }
});

$("#domainChips").addEventListener("click", (e) => {
  const chip = e.target.closest(".chip-btn");
  if (!chip) return;
  currentDomain = chip.dataset.domain;
  renderChips();
  renderQuestions();
});

$("#levelSelect").addEventListener("change", (e) => {
  currentLevel = e.target.value;
  renderQuestions();
});

// ---------- Voice: text-to-speech ----------
function speak(text) {
  if (!window.speechSynthesis || !text) return false;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
  return true;
}

// ---------- Voice: speech recognition (mic) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
let recog = null, listening = false, dictBase = "";

function setVoiceStatus(msg, recording) {
  const el = $("#voiceStatus");
  el.textContent = msg;
  el.classList.toggle("rec", !!recording);
}

if (!SR) {
  $("#micBtn").disabled = true;
  setVoiceStatus("Voice input isn't supported in this browser — try Chrome or Edge. You can still type.");
}

$("#micBtn").addEventListener("click", () => {
  if (!SR) return;
  if (listening) { recog.stop(); return; }
  if (window.speechSynthesis) window.speechSynthesis.cancel();

  recog = new SR();
  recog.lang = navigator.language && navigator.language.startsWith("en") ? navigator.language : "en-US";
  recog.continuous = true;
  recog.interimResults = true;
  dictBase = $("#answerText").value.trim();

  recog.onstart = () => {
    listening = true;
    $("#micBtn").classList.add("recording");
    setVoiceStatus("● Listening… answer out loud, then tap the mic again to stop.", true);
  };
  recog.onresult = (ev) => {
    let text = "";
    for (const r of ev.results) text += r[0].transcript + (r.isFinal ? " " : "");
    $("#answerText").value = (dictBase ? dictBase + " " : "") + text.trim();
  };
  recog.onerror = (ev) => {
    if (ev.error === "not-allowed" || ev.error === "service-not-allowed")
      setVoiceStatus("Microphone access is blocked. Allow mic permission for this site and try again.");
    else if (ev.error === "no-speech")
      setVoiceStatus("Didn't catch anything — speak a little louder and try again.");
    else if (ev.error !== "aborted")
      setVoiceStatus("Voice input hit a snag (" + ev.error + "). You can type your answer instead.");
  };
  recog.onend = () => {
    listening = false;
    $("#micBtn").classList.remove("recording");
    if ($("#voiceStatus").classList.contains("rec"))
      setVoiceStatus("Recording stopped. Review your answer below, then click Analyze My Answer.");
  };
  try { recog.start(); } catch { /* start() throws if called while already active */ }
});

$("#readQBtn").addEventListener("click", () => {
  const q = $("#answerQuestion").value.trim();
  speak(q || "Type a question above, or pick one from Interview Prep or Company Prep, and I'll read it to you.");
});

// ---------- Company Prep ----------
async function renderCompanyGrid() {
  $("#companyGrid").innerHTML = loadingCard("Loading companies…");
  let companies;
  try {
    companies = await Api.getCompanies();
  } catch (ex) {
    if (isAuthExpired(ex)) return handleSessionExpired();
    $("#companyGrid").innerHTML = errorCard(ex.message);
    return;
  }
  $("#companyGrid").innerHTML = companies.map((c) => `
    <button type="button" class="company-card${c.isTarget ? " preferred" : ""}" data-company="${c.id}">
      ${c.isTarget ? '<span class="target-badge">⭐ Your target</span>' : ""}
      <span class="company-emoji">${c.emoji}</span>
      <h3>${esc(c.name)}</h3>
      <span class="company-ind">${esc(c.industry)}</span>
    </button>`).join("");
}

async function renderCompanyDetail(id) {
  $("#companyHome").hidden = true;
  const detail = $("#companyDetail");
  detail.hidden = false;
  detail.innerHTML = loadingCard("Loading company details…");

  let data;
  try {
    data = await Api.getCompany(id);
  } catch (ex) {
    if (isAuthExpired(ex)) return handleSessionExpired();
    detail.innerHTML = errorCard(ex.message);
    return;
  }

  const c = data.company;
  const coachBlock = await getCoachingBlockHtml();
  detail.innerHTML = `
    <button type="button" class="btn btn-ghost btn-small" id="companyBack">← All companies</button>
    <div class="company-head">
      <span class="company-emoji">${c.emoji}</span>
      <div><h2>${esc(c.name)}</h2><span class="company-ind">${esc(c.industry)}</span></div>
    </div>
    <p class="company-about">${esc(c.about)}</p>
    <div class="result-card">
      <h3>🧭 What they value</h3>
      <div class="chip-wrap">${c.values.map((v) => `<span class="chip chip-neutral">${esc(v)}</span>`).join("")}</div>
    </div>
    <div class="result-card">
      <h3>🛤️ Typical interview process</h3>
      <ol class="process-list">${c.process.map(([stage, desc]) => `<li><strong>${esc(stage)}</strong><p>${esc(desc)}</p></li>`).join("")}</ol>
    </div>
    <div class="result-card">
      <h3>❓ Questions they actually ask</h3>
      <div class="question-list">${data.questions.map((q) => `
        <div class="q-card">
          <button class="q-head" aria-expanded="false">
            <span class="q-text">${esc(q.text)}</span>
            <span class="q-caret">▾</span>
          </button>
          <div class="q-body">
            <h5>How to approach it</h5>
            <p>${esc(q.tip)}</p>
            ${coachBlock}
            <div class="q-practice">
              <button type="button" class="btn btn-ghost btn-small" data-say="${esc(q.text)}">🔊 Listen</button>
              <a class="btn btn-primary btn-small" href="#/answer-coach" data-link data-practice="${esc(q.text)}">🎤 Practice with mic →</a>
            </div>
          </div>
        </div>`).join("")}</div>
    </div>
    <div class="result-card">
      <h3>💡 Insider tips</h3>
      <ul class="tip-list">${c.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </div>`;
  window.scrollTo({ top: 0 });
}

$("#companyGrid").addEventListener("click", (e) => {
  const card = e.target.closest("[data-company]");
  if (card) renderCompanyDetail(card.dataset.company);
});

$("#companyDetail").addEventListener("click", (e) => {
  if (e.target.closest("#companyBack")) {
    $("#companyDetail").hidden = true;
    $("#companyHome").hidden = false;
    window.scrollTo({ top: 0 });
  }
});

// ---------- Samples (fetched once, cached) ----------
let samplesCache = null;
async function loadSamples() {
  if (!samplesCache) samplesCache = await Api.getSamples();
  return samplesCache;
}

// ---------- Answer Coach ----------
async function analyzeAnswer() {
  const question = $("#answerQuestion").value.trim();
  const answer = $("#answerText").value.trim();
  const out = $("#answerResults");
  out.innerHTML = loadingCard("Analyzing your answer…");

  let r;
  try {
    r = await Api.analyzeAnswer(question, answer);
  } catch (ex) {
    if (isAuthExpired(ex)) return handleSessionExpired();
    out.innerHTML = errorCard(ex.message);
    return;
  }

  if (r.tooShort) {
    out.innerHTML = `<div class="result-card"><h3>${esc(r.verdictTitle)}</h3><p style="color:var(--ink-soft);font-size:14px">${esc(r.verdictBody)}</p></div>`;
    return;
  }

  out.innerHTML = `
    <div class="result-card">
      <div class="score-hero">
        ${gaugeHTML(r.overall, "Answer Score")}
        <div class="score-verdict"><h4>${esc(r.verdictTitle)}</h4><p>${esc(r.verdictBody)}</p></div>
      </div>
    </div>
    <div class="result-card">
      <h3>📐 Score breakdown</h3>
      ${barHTML("Structure (STAR)", r.structureScore)}
      ${barHTML("Impact & evidence", r.impactScore)}
      ${barHTML("Delivery & confidence", r.deliveryScore)}
    </div>
    <div class="result-card">
      <h3>⭐ STAR structure</h3>
      <div class="star-grid">
        ${r.star.map((s) => `
          <div class="star-cell ${s.hit ? "hit" : "miss"}">
            <h6>${s.hit ? "✓" : "✗"} ${esc(s.label)}</h6>
            <p>${esc(s.tip)}</p>
          </div>`).join("")}
      </div>
    </div>
    <div class="result-card">
      <h3>💡 Suggestions</h3>
      <ul class="tip-list">${r.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </div>`;
}

$("#analyzeAnswerBtn").addEventListener("click", analyzeAnswer);
$("#sampleAnswerBtn").addEventListener("click", async () => {
  const s = await loadSamples();
  $("#answerQuestion").value = "Tell me about a time you handled a difficult client.";
  $("#answerText").value = s.answer;
  analyzeAnswer();
});

// ---------- ATS Score ----------
async function analyzeATS() {
  const resume = $("#atsResume").value.trim();
  const jd = $("#atsJd").value.trim();
  const out = $("#atsResults");
  out.innerHTML = loadingCard("Scoring your resume against the job description…");

  let r;
  try {
    r = await Api.scoreAts(resume, jd);
  } catch (ex) {
    if (isAuthExpired(ex)) return handleSessionExpired();
    out.innerHTML = errorCard(ex.message);
    return;
  }

  if (r.needsMoreText) {
    out.innerHTML = `<div class="result-card"><h3>${esc(r.verdictTitle)}</h3><p style="color:var(--ink-soft);font-size:14px">${esc(r.verdictBody)}</p></div>`;
    return;
  }

  out.innerHTML = `
    <div class="result-card">
      <div class="score-hero">
        ${gaugeHTML(r.overall, "ATS Score")}
        <div class="score-verdict"><h4>${esc(r.verdictTitle)}</h4><p>${esc(r.verdictBody)}</p></div>
      </div>
    </div>
    <div class="result-card">
      <h3>📐 Score breakdown</h3>
      ${barHTML("Keyword match (60% weight)", r.keywordPct)}
      ${barHTML("Resume sections (28% weight)", r.sectionPct)}
      ${barHTML(`Length — ${r.wordCount} words (12% weight)`, r.formatPct)}
    </div>
    <div class="result-card">
      <h3>✅ Matched keywords (${r.matched.length})</h3>
      <div class="chip-wrap">${r.matched.length ? r.matched.map((k) => `<span class="chip chip-good">${esc(k)}</span>`).join("") : '<span class="chip chip-neutral">None found</span>'}</div>
    </div>
    <div class="result-card">
      <h3>❌ Missing keywords (${r.missing.length})</h3>
      <div class="chip-wrap">${r.missing.length ? r.missing.map((k) => `<span class="chip chip-bad">${esc(k)}</span>`).join("") : '<span class="chip chip-good">Nothing missing — great coverage!</span>'}</div>
      ${r.missing.length ? '<p style="font-size:13px;color:var(--ink-faint);margin-top:12px">Only add keywords that are genuinely true for you — then head to the <a href="#/resume-tailor" data-link>Resume Tailor</a> for help working them in.</p>' : ""}
    </div>
    <div class="result-card">
      <h3>🧾 Section & format checks</h3>
      <ul class="check-list">${r.checks.map((c) => `<li><span class="check-ico ${c.ok ? "ok" : "no"}">${c.ok ? "✓" : "✗"}</span>${esc(c.label)}</li>`).join("")}</ul>
    </div>`;
}

$("#analyzeAtsBtn").addEventListener("click", analyzeATS);
$("#sampleAtsBtn").addEventListener("click", async () => {
  const s = await loadSamples();
  $("#atsResume").value = s.resume;
  $("#atsJd").value = s.jobDescription;
  analyzeATS();
});

// ---------- Resume Tailor ----------
async function tailorResume() {
  const resume = $("#tailorResume").value.trim();
  const jd = $("#tailorJd").value.trim();
  const out = $("#tailorResults");
  out.innerHTML = loadingCard("Building your tailoring plan…");

  let r;
  try {
    r = await Api.tailorResume(resume, jd);
  } catch (ex) {
    if (isAuthExpired(ex)) return handleSessionExpired();
    out.innerHTML = errorCard(ex.message);
    return;
  }

  if (r.needsMoreText) {
    out.innerHTML = `<div class="result-card"><h3>⚠️ More text needed</h3><p style="color:var(--ink-soft);font-size:14px">Paste your full resume and the target job description to generate a tailoring plan. (Tip: use "Load Sample Data".)</p></div>`;
    return;
  }

  out.innerHTML = `
    <div class="result-card">
      <h3>🎯 Priority keywords to add</h3>
      <p style="font-size:14px;color:var(--ink-soft);margin-bottom:12px">These appear prominently in the JD but not in your resume. Weave them into your experience bullets and skills section — only where they're genuinely true.</p>
      <div class="chip-wrap">${r.priorityKeywords.length ? r.priorityKeywords.map((k, i) => `<span class="chip ${i < 3 ? "chip-bad" : "chip-neutral"}">${i + 1}. ${esc(k)}</span>`).join("") : '<span class="chip chip-good">Your resume already covers the JD keywords well!</span>'}</div>
    </div>
    <div class="result-card">
      <h3>✍️ Suggested bullet templates</h3>
      <p style="font-size:14px;color:var(--ink-soft);margin-bottom:8px">Adapt these to your real experience — replace the [brackets] with your specifics:</p>
      ${r.bullets.length ? r.bullets.map((b) => `<div class="copy-block">• ${esc(b)}</div>`).join("") : '<p style="font-size:14px;color:var(--ink-soft)">No gaps to bridge — focus on quantifying your existing bullets instead.</p>'}
    </div>
    <div class="result-card">
      <h3>📄 Tailored summary draft</h3>
      <div class="copy-block" id="summaryBlock">${esc(r.summary)}</div>
      <button class="btn btn-ghost copy-btn" id="copySummaryBtn">Copy to clipboard</button>
    </div>
    <div class="result-card">
      <h3>💡 Tailoring checklist</h3>
      <ul class="tip-list">${r.checklist.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </div>`;

  const copyBtn = $("#copySummaryBtn");
  if (copyBtn) copyBtn.addEventListener("click", () => {
    navigator.clipboard.writeText($("#summaryBlock").textContent).then(() => {
      copyBtn.textContent = "Copied ✓";
      setTimeout(() => (copyBtn.textContent = "Copy to clipboard"), 1800);
    });
  });
}

$("#tailorBtn").addEventListener("click", tailorResume);
$("#sampleTailorBtn").addEventListener("click", async () => {
  const s = await loadSamples();
  $("#tailorResume").value = s.resume;
  $("#tailorJd").value = s.jobDescription;
  tailorResume();
});

// ---------- Init ----------
let DOMAIN_LIST = [];
let SECTION_LIST = [];
let COMPANY_LIST = [];

async function init() {
  $("#year").textContent = new Date().getFullYear();

  try {
    [DOMAIN_LIST, SECTION_LIST, COMPANY_LIST] = await Promise.all([
      Api.getDomains(), Api.getSections(), Api.getCompanies()
    ]);
  } catch {
    $("#prepFriendly").hidden = false;
    $("#prepFriendly").innerHTML = `🙁 Can't reach the MentorDesk server right now. Make sure the API is running, then refresh the page.`;
  }

  renderDomainStrip();
  buildOnboardingControls();
  await initSession();
  prefillOnboarding();
  updateAuthUI();
  applyProfileDefaults();
  navigate();
}

init();
