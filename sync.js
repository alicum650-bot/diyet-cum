import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

// Diyetim sync v3: optimistic concurrency, safe pull, conflict preservation.
const AUTH_KEY = "diyetim-auth-v1";
const STATE_KEY = "diyetim-v1";
const BASELINE_KEY = "diyetim-cloud-baseline-v1";
const CONFLICT_KEY = "diyetim-sync-conflict-v1";
const TABLE = "diyetim_cloud";
const POLL_MS = 20000;
let uploadTimer = null, uploadInFlight = false, uploadQueued = null, pollInFlight = false;

const configured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL) && !!SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const readSession = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); } catch { return null; } };
const writeSession = s => s ? localStorage.setItem(AUTH_KEY, JSON.stringify(s)) : localStorage.removeItem(AUTH_KEY);
const readBaseline = () => localStorage.getItem(BASELINE_KEY) || null;
const writeBaseline = v => v ? localStorage.setItem(BASELINE_KEY, v) : localStorage.removeItem(BASELINE_KEY);
const hasConflict = () => !!localStorage.getItem(CONFLICT_KEY);
const headers = token => ({ "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}) });

async function request(path, options = {}) {
  if (!configured()) throw new Error("Önce config.js dosyasına Supabase bilgilerini eklemelisin.");
  const response = await fetch(`${SUPABASE_URL}${path}`, { ...options, headers: { ...headers(options.token), ...(options.headers || {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = body.msg || body.message || body.error_description || body.error || body.details || `İstek başarısız (${response.status})`;
    throw new Error(String(msg).slice(0, 220));
  }
  return body;
}
async function validSession() {
  let s = readSession();
  if (!s?.access_token) return null;
  if (s.expires_at && Date.now() < s.expires_at - 60000) return s;
  if (!s.refresh_token) { writeSession(null); clearConflict(); return null; }
  try {
    const fresh = await request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: s.refresh_token }) });
    s = { ...fresh, expires_at: Date.now() + (fresh.expires_in || 3600) * 1000 };
    writeSession(s); return s;
  } catch { writeSession(null); clearConflict(); return null; }
}
async function readCloudRow(session) {
  const rows = await request(`/rest/v1/${TABLE}?select=payload,updated_at&user_id=eq.${encodeURIComponent(session.user.id)}&limit=1`, { token: session.access_token });
  return rows?.[0] || null;
}
function localState() { try { return JSON.parse(localStorage.getItem(STATE_KEY) || "null"); } catch { return null; } }
function meaningful(state) {
  if (!state) return false;
  return !!(state.profile || Object.keys(state.days || {}).length || (state.supps || []).length || (state.favorites || []).length || (state.customFoods || []).length || state.week);
}
function samePayload(a, b) {
  if (!a || !b) return false;
  const clean = x => { const y = { ...x }; delete y.localUpdatedAt; return JSON.stringify(y); };
  return clean(a) === clean(b);
}
function setConflict(local, remote, updatedAt) {
  const record = { detectedAt: new Date().toISOString(), remoteUpdatedAt: updatedAt || null, local, remote };
  localStorage.setItem(CONFLICT_KEY, JSON.stringify(record));
  window.dispatchEvent(new CustomEvent("diyetim:sync-conflict", { detail: { detectedAt: record.detectedAt } }));
}
function clearConflict() { localStorage.removeItem(CONFLICT_KEY); }

// On login, establish a baseline only when local and cloud are identical or local is empty.
async function establishBaselineAfterLogin(session) {
  const row = await readCloudRow(session);
  const local = localState();
  if (!row) { writeBaseline(null); clearConflict(); return; }
  if (!meaningful(local) || samePayload(local, row.payload)) {
    if (!meaningful(local) && row.payload) {
      localStorage.setItem(STATE_KEY, JSON.stringify(row.payload));
      writeBaseline(row.updated_at);
      window.location.reload();
      return;
    }
    writeBaseline(row.updated_at); clearConflict(); return;
  }
  writeBaseline(null);
  setConflict(local, row.payload, row.updated_at);
}

export async function cloudStatus() {
  if (!configured()) return { configured: false, user: null, conflict: false };
  const s = await validSession();
  // Oturum yokken takılı kalmış çakışma kaydı temizlenir; bir sonraki girişte yeniden denetlenir (iki veri de yerinde durur)
  if (!s && hasConflict()) clearConflict();
  return { configured: true, user: s?.user || null, conflict: hasConflict() };
}
export async function cloudSignIn(email, password) {
  if (!email || !password) throw new Error("E-posta ve şifre gerekli.");
  let r;
  try { r = await request("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) }); }
  catch (e) {
    if (/invalid login credentials/i.test(e.message)) throw new Error("E-posta veya şifre hatalı. Hesabın yoksa “Hesap oluştur”a bas; şifreni unuttuysan “Şifremi unuttum”a bas.");
    if (/email not confirmed/i.test(e.message)) throw new Error("E-posta henüz doğrulanmamış. Gelen kutundaki doğrulama bağlantısına tıkla.");
    throw e;
  }
  const session = { ...r, expires_at: Date.now() + (r.expires_in || 3600) * 1000 };
  writeSession(session);
  await establishBaselineAfterLogin(session);
  startAutoSync();
  return r.user;
}
export async function cloudSignUp(email, password) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Geçerli bir e-posta adresi gir.");
  if (!password || password.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");
  const r = await request("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) });
  if (r.access_token) {
    const session = { ...r, expires_at: Date.now() + (r.expires_in || 3600) * 1000 };
    writeSession(session); await establishBaselineAfterLogin(session); startAutoSync();
  }
  return { user: r.user, confirmation: !r.access_token };
}
// Şifre sıfırlama: e-postaya bağlantı gider; bağlantı uygulamayı #type=recovery ile açar
export async function cloudResetPassword(email) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Önce e-posta alanına geçerli bir adres yaz.");
  await request(`/auth/v1/recover?redirect_to=${encodeURIComponent(location.origin + location.pathname)}`, { method: "POST", body: JSON.stringify({ email }) });
}
export function cloudRecoveryToken() {
  const h = new URLSearchParams(location.hash.replace(/^#/, ""));
  return h.get("type") === "recovery" && h.get("access_token") ? h.get("access_token") : null;
}
export async function cloudSetNewPassword(token, password) {
  if (!password || password.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");
  await request("/auth/v1/user", { method: "PUT", token, body: JSON.stringify({ password }) });
  history.replaceState(null, "", location.pathname + location.search);
}
export async function cloudSignOut() {
  const s = await validSession();
  try { if (s) await request("/auth/v1/logout", { method: "POST", token: s.access_token }); }
  finally { writeSession(null); writeBaseline(null); clearConflict(); clearTimeout(uploadTimer); uploadQueued = null; }
}
export async function cloudDownload() {
  const s = await validSession();
  if (!s) throw new Error("Önce bulut hesabına giriş yap.");
  const row = await readCloudRow(s);
  if (!row) return null;
  writeBaseline(row.updated_at); clearConflict();
  return row.payload || null;
}
export async function cloudUpload(state) {
  const s = await validSession();
  if (!s) throw new Error("Önce bulut hesabına giriş yap.");
  if (hasConflict()) throw new Error("Önce senkronizasyon çakışmasını çözmelisin.");
  const payload = { ...state, localUpdatedAt: state?.localUpdatedAt || new Date().toISOString() };
  const result = await request("/rest/v1/rpc/diyetim_save_snapshot", {
    method: "POST", token: s.access_token,
    body: JSON.stringify({ p_payload: payload, p_expected_updated_at: readBaseline() })
  });
  const outcome = Array.isArray(result) ? result[0] : result;
  if (!outcome?.ok) {
    const row = await readCloudRow(s);
    setConflict(localState() || state, row?.payload || null, row?.updated_at || null);
    throw new Error("Bulutta başka bir cihazdan yeni değişiklik var. İki sürüm de korundu; Profil bölümünden bulut veya bu cihaz sürümünü seç.");
  }
  writeBaseline(outcome.updated_at); clearConflict();
  return outcome;
}
// Explicitly keep this device's data: the current cloud snapshot is archived by the SQL RPC first.
export async function cloudKeepLocal(state) {
  const s = await validSession();
  if (!s) throw new Error("Önce bulut hesabına giriş yap.");
  const row = await readCloudRow(s);
  if (row) writeBaseline(row.updated_at);
  else writeBaseline(null);
  clearConflict();
  return cloudUpload(state);
}
export function scheduleCloudUpload(state) {
  if (!readSession()?.access_token || hasConflict()) return;
  uploadQueued = state; clearTimeout(uploadTimer);
  uploadTimer = setTimeout(async () => {
    if (uploadInFlight || !uploadQueued || hasConflict()) return;
    const snapshot = uploadQueued; uploadQueued = null; uploadInFlight = true;
    try { await cloudUpload(snapshot); }
    catch (e) { console.warn("Diyetim bulut senkronizasyonu:", e.message); }
    finally { uploadInFlight = false; if (uploadQueued && !hasConflict()) scheduleCloudUpload(uploadQueued); }
  }, 1800);
}
// Kullanıcı bir alana yazı yazıyorsa (ör. öğün girişi) sayfayı yenileme; bir sonraki kontrolde tekrar denenir.
function userIsTyping() {
  const el = document.activeElement;
  if (!el) return false;
  const textual = el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !["button", "checkbox", "radio", "submit", "range"].includes(el.type));
  return textual && String(el.value || "").length > 0;
}
async function pullIfSafe() {
  if (pollInFlight || !readSession()?.access_token || hasConflict() || userIsTyping()) return;
  pollInFlight = true;
  try {
    const s = await validSession(); if (!s) return;
    const row = await readCloudRow(s); if (!row) return;
    const baseline = readBaseline();
    if (!baseline) {
      const local = localState();
      if (!meaningful(local) || samePayload(local, row.payload)) {
        if (!meaningful(local)) localStorage.setItem(STATE_KEY, JSON.stringify(row.payload));
        writeBaseline(row.updated_at); clearConflict();
        if (!meaningful(local)) window.location.reload();
      } else setConflict(local, row.payload, row.updated_at);
      return;
    }
    if (Date.parse(row.updated_at) <= Date.parse(baseline)) return;
    const local = localState();
    const localAt = Date.parse(local?.localUpdatedAt || "") || 0;
    if (localAt > Date.parse(baseline)) { setConflict(local, row.payload, row.updated_at); return; }
    localStorage.setItem(STATE_KEY, JSON.stringify(row.payload));
    writeBaseline(row.updated_at);
    window.location.reload();
  } catch (e) { console.warn("Diyetim otomatik senkronizasyon kontrolü:", e.message); }
  finally { pollInFlight = false; }
}
let autoSyncStarted = false;
export function startAutoSync() {
  if (autoSyncStarted || typeof window === "undefined") return;
  autoSyncStarted = true;
  window.setInterval(() => { if (document.visibilityState === "visible") pullIfSafe(); }, POLL_MS);
  window.addEventListener("focus", pullIfSafe);
  window.addEventListener("online", pullIfSafe);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pullIfSafe(); });
}
if (typeof window !== "undefined") startAutoSync();
