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

  const data = await res.json().catch(() => undefined);   // undefined = the reply was not JSON at all
  if (res.status === 403 && data?.blocked && token) {
    // this account was blocked (or removed): forget the login and go to the sign-in page
    tokenStore.clear();
    window.location.assign('/login');
  }
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status})`);
  // a 200 that is not JSON (a hosting error page, a broken proxy) must not be handed to the screens
  if (data === undefined) throw new Error('The server sent a reply we could not read. Please try again.');
  return data;
}
