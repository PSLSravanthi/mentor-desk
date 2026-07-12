/* ===== MentorDesk API client ===== */

const API_BASE = (() => {
  const host = location.hostname || "localhost";
  return `https://${host}:7210/api`;
})();

const TOKEN_KEY = "md_token";

function getToken() { return localStorage.getItem(TOKEN_KEY); }
function setToken(t) { localStorage.setItem(TOKEN_KEY, t); }
function clearToken() { localStorage.removeItem(TOKEN_KEY); }

class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(API_BASE + path, { ...options, headers });
  } catch {
    throw new ApiError("Can't reach the MentorDesk server. Make sure the API is running, then try again.", 0);
  }

  if (res.status === 204) return null;

  let body = null;
  try { body = await res.json(); } catch { /* empty body */ }

  if (!res.ok) {
    throw new ApiError((body && body.error) || "Something went wrong. Please try again.", res.status);
  }
  return body;
}

const Api = {
  ApiError,
  getToken, setToken, clearToken,

  // ---- Auth ----
  register: (name, email, password) => apiFetch("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) }),
  login: (email, password) => apiFetch("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  socialLogin: (name, email, provider) => apiFetch("/auth/social", { method: "POST", body: JSON.stringify({ name, email, provider }) }),
  me: () => apiFetch("/auth/me"),

  // ---- Profile ----
  getProfile: () => apiFetch("/profile"),
  saveProfile: (profile) => apiFetch("/profile", { method: "PUT", body: JSON.stringify(profile) }),
  getCoachingBlock: () => apiFetch("/profile/coaching-block"),

  // ---- Content ----
  getDomains: () => apiFetch("/domains"),
  getSections: () => apiFetch("/sections"),
  getQuestions: (domain, level, type) => apiFetch(`/questions?domain=${encodeURIComponent(domain)}&level=${encodeURIComponent(level)}&type=${encodeURIComponent(type)}`),
  getCompanies: () => apiFetch("/companies"),
  getCompany: (id) => apiFetch(`/companies/${encodeURIComponent(id)}`),
  getSamples: () => apiFetch("/samples"),

  // ---- Tools ----
  analyzeAnswer: (question, answer) => apiFetch("/answer-coach/analyze", { method: "POST", body: JSON.stringify({ question, answer }) }),
  scoreAts: (resume, jobDescription) => apiFetch("/ats/score", { method: "POST", body: JSON.stringify({ resume, jobDescription }) }),
  tailorResume: (resume, jobDescription) => apiFetch("/resume-tailor/plan", { method: "POST", body: JSON.stringify({ resume, jobDescription }) }),
};
