/* ===== MentorDesk app: routing, question bank, analyzers ===== */

// ---------- Helpers ----------
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function tokenize(text) {
  return text.toLowerCase().replace(/[^a-z0-9+#./\s-]/g, " ").split(/\s+/).filter(Boolean);
}

/* Extract weighted keywords from a JD: multi-word skill phrases first, then single words. */
function extractKeywords(jdText) {
  const lower = jdText.toLowerCase();
  const found = new Map(); // keyword -> weight

  SKILL_PHRASES.forEach((phrase) => {
    if (lower.includes(phrase)) found.set(phrase, 3);
  });

  const counts = new Map();
  tokenize(lower).forEach((w) => {
    const word = w.replace(/^[-.]+|[-.]+$/g, "");
    if (word.length < 2 || STOPWORDS.has(word) || /^\d+$/.test(word)) return;
    counts.set(word, (counts.get(word) || 0) + 1);
  });

  [...counts.entries()]
    .filter(([w, c]) => c >= 2 || w.length > 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .forEach(([w, c]) => {
      // skip single words already covered by a matched phrase
      for (const p of found.keys()) if (p.includes(w)) return;
      found.set(w, Math.min(c, 3));
    });

  return found;
}

function resumeHasKeyword(resumeLower, kw) {
  if (kw.includes(" ") || kw.includes("/")) return resumeLower.includes(kw);
  return new RegExp("(^|[^a-z0-9])" + kw.replace(/[.+#]/g, "\\$&") + "([^a-z0-9]|s\\b|$)", "i").test(resumeLower);
}

function matchKeywords(resumeText, keywordMap) {
  const resumeLower = resumeText.toLowerCase();
  const matched = [], missing = [];
  let got = 0, total = 0;
  keywordMap.forEach((weight, kw) => {
    total += weight;
    if (resumeHasKeyword(resumeLower, kw)) { matched.push(kw); got += weight; }
    else missing.push({ kw, weight });
  });
  missing.sort((a, b) => b.weight - a.weight);
  return { matched, missing: missing.map((m) => m.kw), pct: total ? Math.round((got / total) * 100) : 0 };
}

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
  } else if (PROTECTED.includes(route) && route !== "onboarding" && currentUser && !currentUser.profile) {
    route = "onboarding"; // profile not set up yet — finish it first
  }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  // saved resume flows into the resume tools automatically
  if (currentUser && currentUser.profile && currentUser.profile.resume) {
    if (route === "ats-score" && !$("#atsResume").value.trim()) $("#atsResume").value = currentUser.profile.resume;
    if (route === "resume-tailor" && !$("#tailorResume").value.trim()) $("#tailorResume").value = currentUser.profile.resume;
  }
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  const page = $("#page-" + route);
  if (page) page.classList.add("active");
  document.querySelectorAll(".main-nav a").forEach((a) => a.classList.toggle("active", a.dataset.route === route));
  $("#mainNav").classList.remove("open");
  $("#navToggle").classList.remove("open");
  $("#navToggle").setAttribute("aria-expanded", "false");
  window.scrollTo({ top: 0 });
}

window.addEventListener("hashchange", navigate);

$("#navToggle").addEventListener("click", () => {
  const nav = $("#mainNav"), btn = $("#navToggle");
  const open = nav.classList.toggle("open");
  btn.classList.toggle("open", open);
  btn.setAttribute("aria-expanded", String(open));
});

// ---------- Auth (demo: accounts live in this browser's localStorage only) ----------
let currentUser = null;

function getUsers() { try { return JSON.parse(localStorage.getItem("md_users") || "{}"); } catch { return {}; } }
function saveUser(user) {
  const users = getUsers();
  users[user.email] = user;
  localStorage.setItem("md_users", JSON.stringify(users));
}
function loadSession() {
  const email = localStorage.getItem("md_session");
  if (email) currentUser = getUsers()[email] || null;
}
function firstName() { return currentUser ? currentUser.name.split(/\s+/)[0] : ""; }

function logout() {
  localStorage.removeItem("md_session");
  currentUser = null;
  // clear personal data out of the tool inputs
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

$("#authForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#authName").value.trim();
  const email = $("#authEmail").value.trim().toLowerCase();
  const pass = $("#authPass").value;
  const err = (msg) => { $("#authError").textContent = msg; };
  if (!/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(email)) return err("Enter a valid email address.");
  if (pass.length < 4) return err("Password must be at least 4 characters.");
  const users = getUsers();
  if (authMode === "signup") {
    if (!name) return err("Tell us your name.");
    if (users[email]) return err("An account with this email already exists — sign in instead.");
    currentUser = { name, email, pass: btoa(pass), profile: null };
    saveUser(currentUser);
  } else {
    const user = users[email];
    if (user && user.provider) return err(`This account signs in with ${user.provider === "google" ? "Google" : "LinkedIn"} — use the button above. 🙂`);
    if (!user || user.pass !== btoa(pass)) return err("Hmm, that email and password don't match. Give it another try?");
    currentUser = user;
  }
  localStorage.setItem("md_session", email);
  $("#authPass").value = "";
  updateAuthUI();
  applyProfileDefaults();
  prefillOnboarding();
  const dest = currentUser.profile ? (pendingRoute || "") : "onboarding";
  pendingRoute = null;
  location.hash = "#/" + dest;
  navigate(); // re-run even if the hash didn't change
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

$("#socialContinue").addEventListener("click", () => {
  const name = $("#socialName").value.trim();
  const email = $("#socialEmail").value.trim().toLowerCase();
  const err = (msg) => { $("#socialError").textContent = msg; };
  if (!name) return err("Tell us your name so we can greet you properly. 🙂");
  if (!/^[\w.+-]+@[\w-]+\.[a-z]{2,}$/i.test(email)) return err("Enter a valid email address.");
  const users = getUsers();
  currentUser = users[email] || { name, email, pass: null, provider: socialProvider, profile: null };
  if (!currentUser.provider) currentUser.provider = socialProvider;
  saveUser(currentUser);
  localStorage.setItem("md_session", email);
  toggleSocialPanel(false);
  updateAuthUI();
  applyProfileDefaults();
  prefillOnboarding();
  const dest = currentUser.profile ? (pendingRoute || "") : "onboarding";
  pendingRoute = null;
  location.hash = "#/" + dest;
  navigate();
});

// ---------- Onboarding / preferences ----------
let obSelectedCompanies = [];

function buildOnboardingControls() {
  $("#obDomain").innerHTML = DOMAINS.map((d) => `<option value="${d.id}">${esc(d.label)}</option>`).join("");
  $("#obCompanies").innerHTML = COMPANIES.map((c) =>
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
  const p = currentUser && currentUser.profile;
  obSelectedCompanies = p ? [...p.companies] : [];
  $("#obResume").value = p ? p.resume : "";
  $("#obRole").value = p ? p.role : "";
  $("#obDomain").value = p ? p.domain : "behavioral";
  $("#obLevel").value = p ? p.level : "mid";
  document.querySelectorAll("[data-ob-company]").forEach((chip) =>
    chip.classList.toggle("active", obSelectedCompanies.includes(chip.dataset.obCompany)));
}

$("#obSampleBtn").addEventListener("click", () => { $("#obResume").value = SAMPLE_RESUME; });

/* Pull the user's key skills out of their resume for personalization.
   Single words only count if they're recognizable skills (KNOWN_SKILLS),
   so generic words like "business" don't pollute the profile. */
function deriveSkills(resumeText) {
  const lower = resumeText.toLowerCase();
  const skills = SKILL_PHRASES.filter((ph) => lower.includes(ph));
  extractKeywords(resumeText).forEach((weight, kw) => {
    if (skills.length >= 8 || kw.includes(" ") || !KNOWN_SKILLS.has(kw)) return;
    if (!skills.some((s) => s.includes(kw))) skills.push(kw);
  });
  return skills.slice(0, 8);
}

$("#obSaveBtn").addEventListener("click", () => {
  const resume = $("#obResume").value.trim();
  const role = $("#obRole").value.trim();
  const err = (msg) => { $("#obError").textContent = msg; };
  if (resume.length < 100) return err("Paste your resume — at least a few lines, so we can personalize properly.");
  if (!role) return err("Tell us the role you're targeting.");
  $("#obError").textContent = "";
  currentUser.profile = {
    resume, role,
    domain: $("#obDomain").value,
    level: $("#obLevel").value,
    companies: [...obSelectedCompanies],
    skills: deriveSkills(resume)
  };
  saveUser(currentUser);
  updateAuthUI();
  applyProfileDefaults();
  const dest = pendingRoute || "";
  pendingRoute = null;
  location.hash = "#/" + dest;
  navigate();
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
  if (currentUser && currentUser.profile) {
    const p = currentUser.profile;
    const comps = p.companies.map((id) => (COMPANIES.find((c) => c.id === id) || {}).name).filter(Boolean);
    strip.hidden = false;
    strip.innerHTML = `👋 Welcome back, <strong>${esc(firstName())}</strong> — preparing for <strong>${esc(p.role)}</strong>${comps.length ? ` at ${esc(comps.slice(0, 3).join(", "))}` : ""} · <a href="#/onboarding" data-link>Edit preferences</a>`;
  } else if (currentUser) {
    strip.hidden = false;
    strip.innerHTML = `👋 Hi <strong>${esc(firstName())}</strong> — <a href="#/onboarding" data-link>finish setting up your profile</a> to personalize every question for you.`;
  } else {
    strip.hidden = true;
  }
}

/* The per-question tailored coaching block, driven by the user's profile. */
function personalBlock() {
  if (!currentUser) {
    return `<h5>✨ Make it yours</h5><p><a href="#/login" data-link>Sign in</a> and add your resume + target role to get this question tailored to you.</p>`;
  }
  if (!currentUser.profile) {
    return `<h5>✨ Make it yours</h5><p><a href="#/onboarding" data-link>Finish your profile</a> to get this question tailored to your resume and target role.</p>`;
  }
  const p = currentUser.profile;
  const sk = p.skills.length ? p.skills : ["your strongest project"];
  const comp = p.companies.length ? COMPANIES.find((c) => c.id === p.companies[0]) : null;
  const levelNote =
    p.level === "senior" ? "Emphasize scope — team size, budget, and cross-team influence." :
    p.level === "entry" ? "Academic, internship, or personal projects count — pick your strongest." :
    "Pick a story where you owned the outcome end-to-end.";
  return `
    <h5>✨ Tailored for you — ${esc(p.role)}${comp ? " @ " + esc(comp.name) : ""}</h5>
    <p>Anchor your story in your <strong>${sk.slice(0, 2).map(esc).join("</strong> or <strong>")}</strong> experience. ${esc(levelNote)}${comp ? " " + esc(comp.tips[0]) : ""}</p>
    <h5>Your answer skeleton</h5>
    <ul>
      <li><strong>Situation:</strong> a real ${esc(sk[0])} project from your resume — name the team and the stakes.</li>
      <li><strong>Task:</strong> what you, as the ${esc(p.role)} on the hook, were responsible for.</li>
      <li><strong>Action:</strong> 3–4 concrete steps using the tools you know (${esc(sk.slice(0, 3).join(", "))}).</li>
      <li><strong>Result:</strong> one number your ${comp ? esc(comp.name) + " " : ""}interviewer will remember.</li>
    </ul>`;
}

/* Reset the app's defaults to match (or forget) the signed-in user's preferences. */
function applyProfileDefaults() {
  currentSection = "all";
  if (currentUser && currentUser.profile) {
    currentDomain = currentUser.profile.domain;
    currentLevel = currentUser.profile.level;
  } else {
    currentDomain = "behavioral";
    currentLevel = "all";
  }
  $("#levelSelect").value = currentLevel;
  const note = $("#prepFriendly");
  if (currentUser && currentUser.profile) {
    const dLabel = ((DOMAINS.find((d) => d.id === currentUser.profile.domain) || {}).label || "").split(" (")[0];
    note.hidden = false;
    note.innerHTML = `You've got this, ${esc(firstName())}! 💪 We've queued up <strong>${esc(dLabel)}</strong> questions at your level, plus <strong>technical questions built from your resume</strong>. Use the focus areas to switch between technical, behavioural, and leadership practice.`;
  } else if (currentUser) {
    note.hidden = false;
    note.innerHTML = `Hi ${esc(firstName())}! 👋 <a href="#/onboarding" data-link>Finish your profile</a> and we'll build a technical section straight from your resume.`;
  } else {
    note.hidden = true;
  }
  renderChips();
  renderQuestions();
  renderCompanyGrid();
}

// ---------- Home: domain strip ----------
$("#domainStrip").innerHTML = DOMAINS.map(
  (d) => `<button class="domain-pill" data-domain="${d.id}">${esc(d.label)}</button>`
).join("");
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
  $("#domainChips").innerHTML = DOMAINS.map(
    (d) => `<button class="chip-btn ${d.id === currentDomain ? "active" : ""}" data-domain="${d.id}">${esc(d.label)}</button>`
  ).join("");
  $("#sectionChips").innerHTML = SECTIONS.map(
    (s) => `<button class="chip-btn ${s.id === currentSection ? "active" : ""}" data-section="${s.id}">${esc(s.label)}</button>`
  ).join("");
}

/* Technical questions generated from the skills on the user's resume. */
function buildResumeQuestions() {
  const p = currentUser.profile;
  const out = [];
  for (const skill of p.skills) {
    if (out.length >= 6) break;
    const bank = SKILL_QUESTIONS[skill];
    if (bank) {
      bank.forEach((q) => { if (out.length < 6) out.push({ ...q, type: "technical", level: p.level }); });
    } else if (skill.includes(" ")) {
      out.push({
        q: `Tell me about your most impactful ${skill} work.`,
        covers: [`The business problem your ${skill} work solved`, "Your specific role and the key decisions you made", "A measurable result — and what you'd do differently now"],
        pitfall: "Describing tasks instead of impact — always land on the outcome.",
        type: "technical", level: p.level
      });
    }
  }
  return out;
}

function questionCardHTML(q, domainTag, mine) {
  return `
    <div class="q-card">
      <button class="q-head" aria-expanded="false">
        <span class="q-tags">
          <span class="tag ${mine ? "tag-mine" : "tag-domain"}">${mine ? "⭐ From your resume" : esc(domainTag)}</span>
          <span class="tag tag-type">${esc(q.type)}</span>
          <span class="tag tag-${q.level}">${q.level}</span>
        </span>
        <span class="q-text">${esc(q.q)}</span>
        <span class="q-caret">▾</span>
      </button>
      <div class="q-body">
        <h5>A strong answer covers</h5>
        <ul>${q.covers.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
        <h5>Common pitfall</h5>
        <p>${esc(q.pitfall)}</p>
        ${personalBlock()}
        <div class="q-practice">
          <button type="button" class="btn btn-ghost btn-small" data-say="${esc(q.q)}">🔊 Listen</button>
          <a class="btn btn-primary btn-small" href="#/answer-coach" data-link data-practice="${esc(q.q)}">🎤 Practice with mic →</a>
        </div>
      </div>
    </div>`;
}

function renderQuestions() {
  // when focusing on a section, general behavioural-pool questions count for every domain
  const domainOk = (q) => q.domain === currentDomain || (currentSection !== "all" && q.domain === "behavioral");
  const sectionOk = (q) => currentSection === "all" || q.type === currentSection;
  let levelRelaxed = false;
  let list = QUESTIONS.filter((q) => domainOk(q) && sectionOk(q) && (currentLevel === "all" || q.level === currentLevel));
  if (!list.length && currentSection !== "all") {
    list = QUESTIONS.filter((q) => domainOk(q) && sectionOk(q));
    levelRelaxed = list.length > 0;
  }
  const mine = (currentUser && currentUser.profile && (currentSection === "all" || currentSection === "technical"))
    ? buildResumeQuestions() : [];
  const total = list.length + mine.length;
  $("#qCount").textContent = total
    ? `${total} question${total === 1 ? "" : "s"}${currentUser ? ` picked for you, ${firstName()}` : ""}${mine.length ? ` — ${mine.length} built from your resume ⭐` : ""}${levelRelaxed ? " (showing all levels for this focus area)" : ""}`
    : "";
  const domainLabel = ((DOMAINS.find((d) => d.id === currentDomain) || {}).label || "").split(" (")[0];
  $("#questionList").innerHTML = total
    ? mine.map((q) => questionCardHTML(q, "", true)).join("") + list.map((q) => questionCardHTML(q, domainLabel, false)).join("")
    : `<div class="placeholder-box"><p>Nothing in this focus area for this domain yet — try another combination. You're covering great ground! 💛</p></div>`;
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
    // keep an error message if one was just shown; otherwise confirm the stop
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
function renderCompanyGrid() {
  const prefs = (currentUser && currentUser.profile && currentUser.profile.companies) || [];
  const sorted = [...COMPANIES].sort((a, b) => prefs.includes(b.id) - prefs.includes(a.id));
  $("#companyGrid").innerHTML = sorted.map((c) => `
    <button type="button" class="company-card${prefs.includes(c.id) ? " preferred" : ""}" data-company="${c.id}">
      ${prefs.includes(c.id) ? '<span class="target-badge">⭐ Your target</span>' : ""}
      <span class="company-emoji">${c.emoji}</span>
      <h3>${esc(c.name)}</h3>
      <span class="company-ind">${esc(c.industry)}</span>
    </button>`).join("");
}

function renderCompanyDetail(id) {
  const c = COMPANIES.find((x) => x.id === id);
  if (!c) return;
  $("#companyHome").hidden = true;
  const detail = $("#companyDetail");
  detail.hidden = false;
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
      <div class="question-list">${c.questions.map((q) => `
        <div class="q-card">
          <button class="q-head" aria-expanded="false">
            <span class="q-text">${esc(q.q)}</span>
            <span class="q-caret">▾</span>
          </button>
          <div class="q-body">
            <h5>How to approach it</h5>
            <p>${esc(q.tip)}</p>
            ${personalBlock()}
            <div class="q-practice">
              <button type="button" class="btn btn-ghost btn-small" data-say="${esc(q.q)}">🔊 Listen</button>
              <a class="btn btn-primary btn-small" href="#/answer-coach" data-link data-practice="${esc(q.q)}">🎤 Practice with mic →</a>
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

// ---------- Answer Coach ----------
function analyzeAnswer() {
  const text = $("#answerText").value.trim();
  const out = $("#answerResults");
  if (text.split(/\s+/).filter(Boolean).length < 15) {
    out.innerHTML = `<div class="result-card"><h3>🙂 Let's hear a bit more</h3><p style="color:var(--ink-soft);font-size:14px">${currentUser ? esc(firstName()) + ", give" : "Give"} the coach a few sentences to work with (15+ words). Aim for 45–90 seconds of speaking time — roughly 100–220 words. You've got this!</p></div>`;
    return;
  }

  const lower = text.toLowerCase();
  const words = tokenize(text);
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const star = {
    situation: { hit: /\b(at|in|during|when i|while|my (last|previous|current) (role|job|company)|our (team|client|company)|we (had|were|faced))\b/.test(lower), label: "Situation", tip: "Open with brief context: where you were, and what the challenge was." },
    task: { hit: /\b(my (task|job|goal|responsibility|role) was|i was (asked|responsible|tasked|assigned)|needed to|had to|goal was|objective)\b/.test(lower), label: "Task", tip: "State what YOU specifically were responsible for achieving." },
    action: { hit: /\b(i (started|built|led|created|designed|analyzed|organized|implemented|reached|met|redesigned|set up|proposed|decided|developed|wrote|presented|negotiated|traced|reviewed|automated|launched))\b/.test(lower), label: "Action", tip: "Describe the specific steps you took — use 'I', not 'we'." },
    result: { hit: /\b(as a result|resulted in|which led to|improved|increased|reduced|saved|grew|achieved|delivered|from \d|to \d|by \d|renewed|won|award)\b/.test(lower), label: "Result", tip: "End with the measurable outcome. Numbers make results credible." }
  };
  const starHits = Object.values(star).filter((s) => s.hit).length;

  const hasNumbers = /\d/.test(text);
  const numberCount = (text.match(/\d+(?:[.,]\d+)?%?/g) || []).length;
  const fillers = WEAK_PHRASES.filter((p) => lower.includes(p));
  const verbs = ACTION_VERBS.filter((v) => new RegExp("\\b" + v + "\\b").test(lower));
  const iCount = (lower.match(/\bi\b/g) || []).length;
  const weCount = (lower.match(/\bwe\b/g) || []).length;
  const lengthOk = wordCount >= 80 && wordCount <= 260;

  const structureScore = Math.round((starHits / 4) * 100);
  const impactScore = Math.min(100, (hasNumbers ? 45 : 0) + Math.min(numberCount, 4) * 10 + Math.min(verbs.length, 3) * 5);
  const deliveryScore = Math.max(0, 100 - fillers.length * 15 - (iCount < weCount ? 20 : 0) - (lengthOk ? 0 : 15));
  const overall = Math.round(structureScore * 0.45 + impactScore * 0.3 + deliveryScore * 0.25);

  const nm = currentUser ? firstName() : "";
  const verdict =
    overall >= 80 ? ["Interview-ready! 🎉", `${nm ? nm + ", this" : "This"} answer is well structured and credible — walk in with stories like this and you'll do great. Just polish the delivery.`] :
    overall >= 55 ? ["Good foundation 💪", `${nm ? "Nice work, " + nm + " — the" : "The"} core story works. Tighten the structure and add a number or two, and this becomes a winner.`] :
                    ["A solid start 🌱", `${nm ? "Don't worry, " + nm + " — you" : "You"} have the raw material. Restructure around STAR and add specifics; the suggestions below will get you there.`];

  const tips = [];
  Object.values(star).forEach((s) => { if (!s.hit) tips.push(`Add the ${s.label}: ${s.tip}`); });
  if (!hasNumbers) tips.push("Quantify your impact — add at least one number (%, $, time saved, team size).");
  if (fillers.length) tips.push(`Cut weak phrases: ${fillers.slice(0, 4).map((f) => `"${f}"`).join(", ")}. They undercut confidence.`);
  if (iCount < weCount) tips.push(`You say "we" more than "I" (${weCount} vs ${iCount}). Interviewers hire YOU — own your contribution.`);
  if (wordCount > 260) tips.push(`At ${wordCount} words this runs long (~${Math.round(wordCount / 140)} min). Trim to 100–220 words.`);
  if (wordCount < 80) tips.push(`At ${wordCount} words this is thin. Expand the Action and Result to 100–220 words.`);
  if (verbs.length < 2) tips.push("Use stronger action verbs: led, delivered, reduced, launched, negotiated.");
  if (!tips.length) tips.push("Rehearse it out loud 3 times — aim for natural delivery, not memorization.");

  // preference-aware coaching
  if (currentUser && currentUser.profile) {
    const p = currentUser.profile;
    if (p.skills.length && !p.skills.some((s) => lower.includes(s)))
      tips.push(`None of your headline skills (${p.skills.slice(0, 3).join(", ")}) appear in this answer — naming your tools makes the story concrete for a ${p.role} interview.`);
    p.companies.slice(0, 2).forEach((id) => {
      const c = COMPANIES.find((x) => x.id === id);
      if (c) tips.push(`For ${c.name}: ${c.tips[0]}`);
    });
  }

  out.innerHTML = `
    <div class="result-card">
      <div class="score-hero">
        ${gaugeHTML(overall, "Answer Score")}
        <div class="score-verdict"><h4>${verdict[0]}</h4><p>${verdict[1]}</p></div>
      </div>
    </div>
    <div class="result-card">
      <h3>📐 Score breakdown</h3>
      ${barHTML("Structure (STAR)", structureScore)}
      ${barHTML("Impact & evidence", impactScore)}
      ${barHTML("Delivery & confidence", deliveryScore)}
    </div>
    <div class="result-card">
      <h3>⭐ STAR structure</h3>
      <div class="star-grid">
        ${Object.values(star).map((s) => `
          <div class="star-cell ${s.hit ? "hit" : "miss"}">
            <h6>${s.hit ? "✓" : "✗"} ${s.label}</h6>
            <p>${s.hit ? "Detected in your answer." : esc(s.tip)}</p>
          </div>`).join("")}
      </div>
    </div>
    <div class="result-card">
      <h3>💡 Suggestions</h3>
      <ul class="tip-list">${tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </div>`;
}

$("#analyzeAnswerBtn").addEventListener("click", analyzeAnswer);
$("#sampleAnswerBtn").addEventListener("click", () => {
  $("#answerQuestion").value = "Tell me about a time you handled a difficult client.";
  $("#answerText").value = SAMPLE_ANSWER;
  analyzeAnswer();
});

// ---------- ATS Score ----------
function sectionChecks(resume) {
  const lower = resume.toLowerCase();
  return [
    { label: "Contact email found", ok: /[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(resume) },
    { label: "Phone number found", ok: /(\+?\d[\d\s().-]{8,}\d)/.test(resume) },
    { label: "Professional summary / objective section", ok: /(summary|objective|profile|about me)/.test(lower) },
    { label: "Work experience section", ok: /(experience|employment|work history|career history)/.test(lower) },
    { label: "Education section", ok: /(education|degree|university|college|b\.?tech|b\.?com|b\.?sc|mba|bachelor|master)/.test(lower) },
    { label: "Skills section", ok: /(skills|competencies|technologies|tools)/.test(lower) },
    { label: "Uses bullet points", ok: /(^|\n)\s*[-•*]/.test(resume) },
    { label: "Contains measurable results (numbers/%)", ok: /\d+\s*%|\$\s*\d|\d+\s*(hours|users|clients|customers|projects|people|team)/i.test(resume) }
  ];
}

function analyzeATS() {
  const resume = $("#atsResume").value.trim();
  const jd = $("#atsJd").value.trim();
  const out = $("#atsResults");
  if (resume.length < 100 || jd.length < 80) {
    out.innerHTML = `<div class="result-card"><h3>🙂 Almost ready</h3><p style="color:var(--ink-soft);font-size:14px">Paste your full resume text and the complete job description and we'll take it from there. (Tip: "Load Sample Data" shows how it works.)</p></div>`;
    return;
  }

  const keywords = extractKeywords(jd);
  const { matched, missing, pct } = matchKeywords(resume, keywords);
  const checks = sectionChecks(resume);
  const checksPct = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  const wordCount = resume.split(/\s+/).length;
  const lengthOk = wordCount >= 250 && wordCount <= 1100;
  const formatPct = lengthOk ? 100 : 60;

  const overall = Math.round(pct * 0.6 + checksPct * 0.28 + formatPct * 0.12);
  const nm = currentUser ? firstName() : "";
  const verdict =
    overall >= 75 ? ["Strong match! 🎉", `${nm ? "Great news, " + nm + " — your" : "Your"} resume should sail past most ATS filters for this role. A few final polish items below.`] :
    overall >= 50 ? ["Almost there 💪", `${nm ? nm + ", you're" : "You're"} close — add the missing keywords that are genuinely true for you and you'll clear the bar.`] :
                    ["Fixable gaps 🌱", `${nm ? "Don't be discouraged, " + nm + " — ATS" : "ATS"} scores respond fast to targeted edits. Work through the list below and re-run; you'll see the number climb.`];

  out.innerHTML = `
    <div class="result-card">
      <div class="score-hero">
        ${gaugeHTML(overall, "ATS Score")}
        <div class="score-verdict"><h4>${verdict[0]}</h4><p>${verdict[1]}</p></div>
      </div>
    </div>
    <div class="result-card">
      <h3>📐 Score breakdown</h3>
      ${barHTML("Keyword match (60% weight)", pct)}
      ${barHTML("Resume sections (28% weight)", checksPct)}
      ${barHTML(`Length — ${wordCount} words (12% weight)`, formatPct)}
    </div>
    <div class="result-card">
      <h3>✅ Matched keywords (${matched.length})</h3>
      <div class="chip-wrap">${matched.length ? matched.map((k) => `<span class="chip chip-good">${esc(k)}</span>`).join("") : '<span class="chip chip-neutral">None found</span>'}</div>
    </div>
    <div class="result-card">
      <h3>❌ Missing keywords (${missing.length})</h3>
      <div class="chip-wrap">${missing.length ? missing.map((k) => `<span class="chip chip-bad">${esc(k)}</span>`).join("") : '<span class="chip chip-good">Nothing missing — great coverage!</span>'}</div>
      ${missing.length ? '<p style="font-size:13px;color:var(--ink-faint);margin-top:12px">Only add keywords that are genuinely true for you — then head to the <a href="#/resume-tailor" data-link>Resume Tailor</a> for help working them in.</p>' : ""}
    </div>
    <div class="result-card">
      <h3>🧾 Section & format checks</h3>
      <ul class="check-list">${checks.map((c) => `<li><span class="check-ico ${c.ok ? "ok" : "no"}">${c.ok ? "✓" : "✗"}</span>${esc(c.label)}</li>`).join("")}</ul>
    </div>`;
}

$("#analyzeAtsBtn").addEventListener("click", analyzeATS);
$("#sampleAtsBtn").addEventListener("click", () => {
  $("#atsResume").value = SAMPLE_RESUME;
  $("#atsJd").value = SAMPLE_JD;
  analyzeATS();
});

// ---------- Resume Tailor ----------
function guessRoleTitle(jd) {
  const firstLine = jd.split("\n").map((l) => l.trim()).find((l) => l.length > 3) || "";
  return firstLine.split(/[—–|-]/)[0].trim().slice(0, 60) || "the target role";
}

function tailorResume() {
  const resume = $("#tailorResume").value.trim();
  const jd = $("#tailorJd").value.trim();
  const out = $("#tailorResults");
  if (resume.length < 100 || jd.length < 80) {
    out.innerHTML = `<div class="result-card"><h3>⚠️ More text needed</h3><p style="color:var(--ink-soft);font-size:14px">Paste your full resume and the target job description to generate a tailoring plan. (Tip: use "Load Sample Data".)</p></div>`;
    return;
  }

  const keywords = extractKeywords(jd);
  const { matched, missing } = matchKeywords(resume, keywords);
  const role = guessRoleTitle(jd);
  const topMissing = missing.slice(0, 8);
  const yearsMatch = resume.match(/(\d+)\+?\s*years/i);
  const years = yearsMatch ? yearsMatch[1] + "+ years" : "proven";

  const bullets = topMissing.slice(0, 5).map((kw, i) => {
    const templates = [
      `Applied ${kw} to [specific project] — [quantified outcome, e.g. reduced X by 20%]`,
      `Collaborated with [team] using ${kw} to deliver [result] ahead of schedule`,
      `Developed expertise in ${kw} through [project/certification], applying it to [business problem]`
    ];
    return templates[i % templates.length];
  });

  const summary = `${years} of experience in ${matched.slice(0, 3).join(", ") || "your field"}, now targeting ${role}. Track record of delivering measurable results through ${matched.slice(3, 5).join(" and ") || "hands-on execution"}, with growing depth in ${topMissing.slice(0, 2).join(" and ") || "the role's core skills"}.`;

  out.innerHTML = `
    <div class="result-card">
      <h3>🎯 Priority keywords to add</h3>
      <p style="font-size:14px;color:var(--ink-soft);margin-bottom:12px">These appear prominently in the JD but not in your resume. Weave them into your experience bullets and skills section — only where they're genuinely true.</p>
      <div class="chip-wrap">${topMissing.length ? topMissing.map((k, i) => `<span class="chip ${i < 3 ? "chip-bad" : "chip-neutral"}">${i + 1}. ${esc(k)}</span>`).join("") : '<span class="chip chip-good">Your resume already covers the JD keywords well!</span>'}</div>
    </div>
    <div class="result-card">
      <h3>✍️ Suggested bullet templates</h3>
      <p style="font-size:14px;color:var(--ink-soft);margin-bottom:8px">Adapt these to your real experience — replace the [brackets] with your specifics:</p>
      ${bullets.length ? bullets.map((b) => `<div class="copy-block">• ${esc(b)}</div>`).join("") : '<p style="font-size:14px;color:var(--ink-soft)">No gaps to bridge — focus on quantifying your existing bullets instead.</p>'}
    </div>
    <div class="result-card">
      <h3>📄 Tailored summary draft</h3>
      <div class="copy-block" id="summaryBlock">${esc(summary)}</div>
      <button class="btn btn-ghost copy-btn" id="copySummaryBtn">Copy to clipboard</button>
    </div>
    <div class="result-card">
      <h3>💡 Tailoring checklist</h3>
      <ul class="tip-list">
        <li>Mirror the JD's job title in your summary if your experience honestly supports it.</li>
        <li>Reorder your skills section so JD-matching skills (${matched.slice(0, 4).map(esc).join(", ") || "core skills"}) come first.</li>
        <li>Quantify every bullet — numbers survive both ATS parsing and recruiter skimming.</li>
        <li>Keep formatting simple: no tables, columns, or images — ATS parsers often mangle them.</li>
        <li>Re-run the <a href="#/ats-score" data-link>ATS Score</a> after editing to confirm you've closed the gap.</li>
      </ul>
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
$("#sampleTailorBtn").addEventListener("click", () => {
  $("#tailorResume").value = SAMPLE_RESUME;
  $("#tailorJd").value = SAMPLE_JD;
  tailorResume();
});

// ---------- Init ----------
$("#year").textContent = new Date().getFullYear();
loadSession();
buildOnboardingControls();
prefillOnboarding();
updateAuthUI();
applyProfileDefaults(); // renders question chips, question list, and company grid
navigate();
