const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.jobpilot.nys.localhost/api/v1";
const COOKIE_NAME = "jobpilot_session";

export function setAuthToken(token: string) {
  localStorage.setItem("jobpilot_token", token);
  // Simpan cookie 7 hari agar terbaca oleh Next.js middleware.ts
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `${COOKIE_NAME}=${token}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("jobpilot_token");
}

export function clearAuthToken() {
  localStorage.removeItem("jobpilot_token");
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
}

export async function verifySession() {
  const token = getAuthToken();
  if (!token) return null;

  const res = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    clearAuthToken();
    return null;
  }
  return res.json();
}

export async function loginWithEmail(email: string, password: string) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Email atau kata sandi salah");
  }
  const data = await res.json();
  setAuthToken(data.access_token);
  return data;
}

export function initiateGoogleOAuth(mode: "login" | "connect_source" = "login") {
  // Mengarahkan browser langsung ke endpoint backend OAuth2 (menghindari CORS fetch)
  const baseUrl = API_URL.replace("api.jobpilot.nys.localhost", "localhost:8000");
  const targetUrl =
    process.env.NODE_ENV === "development"
      ? `${baseUrl}/auth/google/login?mode=${mode}`
      : `${API_URL}/auth/google/login?mode=${mode}`;
  window.location.href = targetUrl;
}

export function logoutUser(redirectTo: string = "/login") {
  clearAuthToken();
  if (typeof window !== "undefined") {
    // Menggunakan window.location.replace agar riwayat halaman sebelumnya ter-reset bersih
    window.location.replace(redirectTo);
  }
}
export async function fetchEmailSources() {
  const res = await fetch(`${API_URL}/integrations/sources`);
  if (!res.ok) return [];
  return res.json();
}