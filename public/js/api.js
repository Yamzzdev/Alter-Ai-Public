const BASE = '';

function getToken() { return localStorage.getItem('ax_token'); }

async function req(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(BASE + path, {
    method, headers,
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await res.json();
  if (!res.ok) throw { status: res.status, ...data };
  return data;
}

const api = {
  register:      b   => req('POST',   '/api/auth/register', b),
  login:         b   => req('POST',   '/api/auth/login', b),
  getProfile:    ()  => req('GET',    '/api/user/profile'),
  updateProfile: b   => req('PATCH',  '/api/user/profile', b),
  sendMessage:   b   => req('POST',   '/api/chat/message', b),
  newSession:    m   => req('POST',   '/api/chat/sessions', { firstMessage: m }),
  getSessions:   ()  => req('GET',    '/api/chat/sessions'),
  getSession:    id  => req('GET',    `/api/chat/${id}`),
  updateSession: (id,b) => req('PATCH', `/api/chat/${id}`, b),
  deleteSession: id  => req('DELETE', `/api/chat/${id}`),
};
