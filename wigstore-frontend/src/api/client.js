const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8090';

// localStorage can throw (private windows), so every access is wrapped
export const tokenStore = {
  get() { try { return localStorage.getItem('token'); } catch { return null; } },
  set(token) { try { localStorage.setItem('token', token); } catch { /* ignore */ } },
  clear() { try { localStorage.removeItem('token'); } catch { /* ignore */ } },
};

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload;
  if (form) {
    payload = form;                        // FormData: the browser sets the multipart header itself
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  if (res.status === 204) return null;

  const data = await res.json().catch(() => null);
  if (res.status === 403 && data?.blocked) {
    // this account was blocked (or removed): forget the login and go to the sign-in page
    tokenStore.clear();
    window.location.assign('/login');
  }
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
  return data;
}
