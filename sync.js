import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

// Diyetim güvenli senkronizasyon katmanı.
// Çakışmada otomatik olarak hiçbir tarafın verisini ezmez.
const AUTH_KEY = "diyetim-auth-v1";
const STATE_KEY = "diyetim-v1";
const BASELINE_KEY = "diyetim-cloud-baseline-v1";
const CONFLICT_KEY = "diyetim-sync-conflict-v1";
const TABLE = "diyetim_cloud";
const POLL_MS = 20000;
let uploadTimer = null;
let uploadInFlight = false;
let uploadQueued = null;
let pollInFlight = false;

const configured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL) && SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const readSession = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); } catch { return null; } };
const writeSession = s => s ? localStorage.setItem(AUTH_KEY, JSON.stringify(s)) : localStorage.removeItem(AUTH_KEY);
const readBaseline = () => localStorage.getItem(BASELINE_KEY) || null;
const writeBaseline = value => value ? localStorage.setItem(BASELINE_KEY, value) : localStorage.removeItem(BASELINE_KEY);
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
  if (!s.refresh_token) { writeSession(null); return null; }
  try {
    const fresh = await request("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: s.refresh_token }) });
    s = { ...fresh, expires_at: Date.now() + (fresh.expires_in || 3600) * 1000 };
    writeSession(s);
    return s;
  } catch { writeSession(null); return null; }
}

async function readCloudRow(session) {
  const rows = await request(`/rest/v1/${TABLE}?select=payload,updated_at&user_id=eq.${encodeURIComponent(session.user.id)}&limit=1`, { token: session.access_token });
  return rows?.[0] || null;
}

function localState() {
  try { return JSON.parse(localStorage.getItem(STATE_KEY) || "null"); } catch { return null; }
}
function hasLocalChangesAfterBaseline(state, baseline) {
  if (!state) return false;
  const localAt = Date.parse(state.localUpdatedAt || "") || 0;
  const baseAt = Date.parse(baseline || "") || 0;
  return localAt > baseAt;
}
function saveConflict(local, remote, remoteUpdatedAt) {
  const record = { detectedAt: new Date().toISOString(), remoteUpdatedAt, local, remote };
  localStorage.setItem(CONFLICT_KEY, JSON.stringify(record));
  window.dispatchEvent(new CustomEvent("diyetim:sync-conflict", { detail: { detectedAt: record.detectedAt } }));
}

export async function cloudStatus() {
  if (!configured()) return { configured: false, user: null };
  const s = await validSession();
  return { configured: true, user: s?.user || null, conflict: !!localStorage.getItem(CONFLICT_KEY) };
}

export async function cloudSignIn(email, password) {
  if (!email || !password) throw new Error("E-posta ve şifre gerekli.");
  const r = await request("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) });
  writeSession({ ...r, expires_at: Date.now() + (r.expires_in || 3600) * 1000 });
  // Eski yedek için baseline bilinmiyor: ilk otomatik yükleme engellenir.
  writeBaseline(null);
  startAutoSync();
  return r.user;
}

export async function cloudSignUp(email, password) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Geçerli bir e-posta adresi gir.");
  if (!password || password.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");
  const r = await request("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) });
  if (r.access_token) {
    writeSession({ ...r, expires_at: Date.now() + (r.expires_in || 3600) * 1000 });
    writeBaseline(null);
    startAutoSync();
  }
  return { user: r.user, confirmation: !r.access_token };
}

export async function cloudSignOut() {
  const s = await validSession();
  try { if (s) await request("/auth/v1/logout", { method: "POST", token: s.access_token }); }
  finally {
    writeSession(null);
    writeBaseline(null);
    clearTimeout(uploadTimer);
    uploadQueued = null;
  }
}

// Manuel indirme: uygulamanın mevcut davranışı gibi payload döndürür.
// Çağıran uygulama bunu yerel durumun üzerine yazacağı için kullanıcı onayıyla kullanılmalıdır.
export async function cloudDownload() {
  const s = await validSession();
  if (!s) throw new Error("Önce bulut hesabına giriş yap.");
  const row = await readCloudRow(s);
  if (!row) return null;
  writeBaseline(row.updated_at);
  localStorage.removeItem(CONFLICT_KEY);
  return row.payload || null;
}

// Atomik compare-and-swap RPC: başka cihaz araya girdiyse yazmayı reddeder.
export async function cloudUpload(state) {
  const s = await validSession();
  if (!s) throw new Error("Önce bulut hesabına giriş yap.");
  const baseline = readBaseline();
  const payload = { ...state, localUpdatedAt: state?.localUpdatedAt || new Date().toISOString() };
  const result = await request("/rest/v1/rpc/diyetim_save_snapshot", {
    method: "POST", token: s.access_token,
    body: JSON.stringify({ p_payload: payload, p_expected_updated_at: baseline })
  });
  const outcome = Array.isArray(result) ? result[0] : result;
  if (!outcome?.ok) {
    const row = await readCloudRow(s);
    saveConflict(localState() || state, row?.payload || null, row?.updated_at || null);
    throw new Error("Bulutta başka bir cihazdan yeni değişiklik var. Veri kaybını önlemek için otomatik yükleme durduruldu; önce buluttaki ve bu cihazdaki verileri karşılaştır.");
  }
  writeBaseline(outcome.updated_at);
  localStorage.removeItem(CONFLICT_KEY);
  return outcome;
}

export function scheduleCloudUpload(state) {
  if (!readSession()?.access_token || localStorage.getItem(CONFLICT_KEY)) return;
  uploadQueued = state;
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(async () => {
    if (uploadInFlight || !uploadQueued) return;
    const snapshot = uploadQueued;
    uploadQueued = null;
    uploadInFlight = true;
    try { await cloudUpload(snapshot); }
    catch (e) { console.warn("Diyetim bulut senkronizasyonu:", e.message); }
    finally { uploadInFlight = false; if (uploadQueued && !localStorage.getItem(CONFLICT_KEY)) scheduleCloudUpload(uploadQueued); }
  }, 1800);
}

async function pullIfSafe() {
  if (pollInFlight || !readSession()?.access_token || localStorage.getItem(CONFLICT_KEY)) return;
  pollInFlight = true;
  try {
    const s = await validSession();
    if (!s) return;
    const row = await readCloudRow(s);
    if (!row) return;
    const baseline = readBaseline();
    if (baseline && Date.parse(row.updated_at) <= Date.parse(baseline)) return;
    const local = localState();
    // İlk bağlantıda veya her iki tarafta da değişiklik varsa otomatik ezme yok.
    if (!baseline || hasLocalChangesAfterBaseline(local, baseline)) {
      saveConflict(local, row.payload, row.updated_at);
      console.warn("Diyetim: Senkronizasyon çakışması algılandı; iki sürüm de korundu.");
      return;
    }
    localStorage.setItem(STATE_KEY, JSON.stringify(row.payload));
    writeBaseline(row.updated_at);
    // Yerel durum değişmediği için güvenle yenilenebilir.
    window.location.reload();
  } catch (e) {
    console.warn("Diyetim otomatik senkronizasyon kontrolü:", e.message);
  } finally { pollInFlight = false; }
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

// Oturum mevcutsa modül yüklendiğinde senkronizasyon kontrolünü başlat.
if (typeof window !== "undefined") startAutoSync();
