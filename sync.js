import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const AUTH_KEY = "diyetim-auth-v1";
const TABLE = "diyetim_cloud";
let uploadTimer = null;
let uploadInFlight = false;
let uploadQueued = null;

const configured = () => /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL) && SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith("YOUR_");
const readSession = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY) || "null"); } catch { return null; } };
const writeSession = s => s ? localStorage.setItem(AUTH_KEY, JSON.stringify(s)) : localStorage.removeItem(AUTH_KEY);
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

export async function cloudStatus() {
  if (!configured()) return { configured: false, user: null };
  const s = await validSession();
  return { configured: true, user: s?.user || null };
}

export async function cloudSignIn(email, password) {
  if (!email || !password) throw new Error("E-posta ve şifre gerekli.");
  const r = await request("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) });
  writeSession({ ...r, expires_at: Date.now() + (r.expires_in || 3600) * 1000 });
  return r.user;
}

export async function cloudSignUp(email, password) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Geçerli bir e-posta adresi gir.");
  if (!password || password.length < 8) throw new Error("Şifre en az 8 karakter olmalı.");
  const r = await request("/auth/v1/signup", { method: "POST", body: JSON.stringify({ email, password }) });
  if (r.access_token) writeSession({ ...r, expires_at: Date.now() + (r.expires_in || 3600) * 1000 });
  return { user: r.user, confirmation: !r.access_token };
}

export async function cloudSignOut() {
  const s = await validSession();
  try { if (s) await request("/auth/v1/logout", { method: "POST", token: s.access_token }); } finally { writeSession(null); }
}

export async function cloudUpload(state) {
  const s = await validSession();
  if (!s) throw new Error("Önce bulut hesabına giriş yap.");
  const payload = { ...state, localUpdatedAt: new Date().toISOString() };
  const response = await request(`/rest/v1/${TABLE}?on_conflict=user_id`, {
    method: "POST", token: s.access_token,
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: s.user.id, payload, updated_at: new Date().toISOString() })
  });
  return response;
}

export async function cloudDownload() {
  const s = await validSession();
  if (!s) throw new Error("Önce bulut hesabına giriş yap.");
  const rows = await request(`/rest/v1/${TABLE}?select=payload,updated_at&user_id=eq.${encodeURIComponent(s.user.id)}&limit=1`, { token: s.access_token });
  return rows?.[0]?.payload || null;
}

export function scheduleCloudUpload(state) {
  if (!readSession()?.access_token) return;
  uploadQueued = state;
  clearTimeout(uploadTimer);
  uploadTimer = setTimeout(async () => {
    if (uploadInFlight || !uploadQueued) return;
    const snapshot = uploadQueued;
    uploadQueued = null;
    uploadInFlight = true;
    try { await cloudUpload(snapshot); }
    catch (e) { console.warn("Diyetim bulut senkronizasyonu:", e.message); }
    finally { uploadInFlight = false; if (uploadQueued) scheduleCloudUpload(uploadQueued); }
  }, 1800);
}
