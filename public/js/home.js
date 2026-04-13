// ============================
// AlterAi - Home/Chat JS
// ============================

if (!localStorage.getItem('ax_token')) window.location.replace('/login');

// Render UI langsung dari localStorage dulu (fix blank page)
const user    = JSON.parse(localStorage.getItem('ax_user') || '{}');
const initial = user.displayName?.[0]?.toUpperCase() || 'U';

document.getElementById('userAv').textContent   = initial;
document.getElementById('userName').textContent  = user.displayName || 'User';
document.getElementById('greetName').textContent = user.displayName?.split(' ')[0] || 'Kamu';

const h = new Date().getHours();
document.getElementById('greetTime').textContent =
  h < 11 ? 'Mau Ngapain Pagi Ini?' :
  h < 15 ? 'Mau Ngapain Siang Ini?' :
  h < 18 ? 'Mau Ngapain Sore Ini?' :
           'Mau Ngapain Malam Ini?';

let sessionId = null, messages = [], loading = false, godiviaMode = false, pendingImg = null;
let selectedModel = 'meta-llama/llama-4-scout-17b-16e-instruct';

// Fake model names — model asli disembunyiin
const modelMap = {
  'meta-llama/llama-4-scout-17b-16e-instruct':     "Alter's 3.0",
  'meta-llama/llama-4-maverick-17b-128e-instruct': "Godivia's 5.5 (Premium)",
};

const extMap = { lua:'lua',javascript:'js',js:'js',typescript:'ts',python:'py',py:'py',html:'html',css:'css',bash:'sh',sh:'sh',json:'json',java:'java',cpp:'cpp',c:'c',php:'php' };

// ====== Utils ======

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function codeBlock(lang, code) {
  const ext     = extMap[lang?.toLowerCase()] || 'txt';
  const encoded = btoa(unescape(encodeURIComponent(code)));
  return `<div class="cwrap" data-lang="${ext}" data-code="${encoded}">
    <div class="chead">
      <div class="clang"><i class="fa-solid fa-file-code"></i> script.${ext} &nbsp;·&nbsp; ${lang || 'text'}</div>
      <div class="cacts">
        <button class="cbtn" onclick="copyCode(this)"><i class="fa-solid fa-copy"></i> Copy</button>
        <button class="cbtn" onclick="dlCode(this)"><i class="fa-solid fa-download"></i></button>
      </div>
    </div>
    <pre>${esc(code)}</pre>
  </div>`;
}

function parseMarkdown(text) {
  return text
    .replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) => codeBlock(lang || '', code.trim()))
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

function copyCode(btn) {
  const code = decodeURIComponent(escape(atob(btn.closest('.cwrap').dataset.code)));
  navigator.clipboard.writeText(code);
  Swal.fire({ icon: 'success', title: 'Tersalin!', toast: true, position: 'top', showConfirmButton: false, timer: 1200 });
}

function dlCode(btn) {
  const wrap = btn.closest('.cwrap');
  const code = decodeURIComponent(escape(atob(wrap.dataset.code)));
  const ext  = wrap.dataset.lang;
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(new Blob([code], { type: 'text/plain' }));
  a.download = `code.${ext}`;
  a.click();
}

// ====== UI ======

function showChat() {
  document.getElementById('viewHome').style.display = 'none';
  document.getElementById('viewChat').style.display = 'flex';
}

function appendMsg(role, content) {
  const scroll = document.getElementById('chatScroll');
  const div    = document.createElement('div');
  div.className = `msg ${role}`;
  const av   = role === 'user'
    ? `<div class="mav">${initial}</div>`
    : `<div class="mav ai"><i class="fa-solid fa-bolt"></i></div>`;
  const body = role === 'user'
    ? `<div class="bubble">${esc(content)}</div>`
    : `<div class="bubble">${parseMarkdown(content)}</div>`;
  const acts = role === 'assistant'
    ? `<div class="macts">
        <button class="abt" onclick="copyMsg(this)" title="Copy"><i class="fa-solid fa-copy"></i></button>
        <button class="abt" onclick="regen()" title="Ulangi"><i class="fa-solid fa-rotate-right"></i></button>
       </div>` : '';
  div.innerHTML = `${av}<div class="mbody">${body}${acts}</div>`;
  scroll.appendChild(div);
  scroll.scrollTop = scroll.scrollHeight;
}

function copyMsg(btn) {
  const text = btn.closest('.mbody').querySelector('.bubble').innerText;
  navigator.clipboard.writeText(text);
  Swal.fire({ icon: 'success', title: 'Tersalin!', toast: true, position: 'top', showConfirmButton: false, timer: 1200 });
}

function showTyping() {
  const scroll = document.getElementById('chatScroll');
  const div    = document.createElement('div');
  div.className = 'msg ai';
  div.id        = 'typing';
  div.innerHTML = `<div class="mav ai"><i class="fa-solid fa-bolt"></i></div>
    <div class="mbody"><div class="typing"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div></div>`;
  scroll.appendChild(div);
  scroll.scrollTop = scroll.scrollHeight;
}

function updateLimit(usage) {
  if (!usage) return;
  const lim = usage.limit;
  const cnt = usage.count;
  document.getElementById('limitLabel').textContent = `${cnt}/${lim || '∞'}`;
  document.getElementById('chatCount').textContent  = `${cnt}/${lim || '∞'}`;
  document.getElementById('limitBar').style.width   = `${lim ? Math.min(cnt / lim * 100, 100) : 0}%`;
}

// ====== Chat ======

async function sendMsg(text, img) {
  text = (text || '').trim();
  if (!text || loading) return;
  loading = true;

  showChat();
  if (!sessionId) {
    try {
      const s = await api.newSession(text);
      sessionId = s.sessionId;
      history.replaceState({}, '', '/chat/' + sessionId);
    } catch {}
  }

  messages.push({ role: 'user', content: text });
  appendMsg('user', text);
  showTyping();
  document.getElementById('ta').value        = '';
  document.getElementById('ta').style.height = 'auto';
  pendingImg = null;
  document.getElementById('imgBtn').style.color = '';

  try {
    const res = await api.sendMessage({ messages, model: selectedModel, sessionId, imageBase64: img });
    document.getElementById('typing')?.remove();
    messages.push({ role: 'assistant', content: res.reply });
    appendMsg('assistant', res.reply);
    updateLimit(res.usage);
    loadSessions();
  } catch (e) {
    document.getElementById('typing')?.remove();
    if (e.limitReached) {
      Swal.fire({ icon: 'warning', title: 'Limit Harian', text: e.message, confirmButtonColor: '#2c2c2a' });
    } else {
      appendMsg('assistant', 'Maaf, terjadi error. Coba lagi.');
    }
  } finally {
    loading = false;
  }
}

async function regen() {
  if (loading || messages.length < 2) return;
  messages = messages.slice(0, -1);
  document.getElementById('chatScroll').lastElementChild?.remove();
  await sendMsg(messages[messages.length - 1].content);
}

// ====== Sessions ======

function sItem(s) {
  const ic = s.pinned
    ? `<i class="fa-solid fa-thumbtack" style="color:var(--accent2)"></i>`
    : `<i class="fa-regular fa-message"></i>`;
  return `<div class="ci ${s.id === sessionId ? 'active' : ''}" data-id="${s.id}">${ic}<span class="ci-t">${s.title || 'Chat'}</span></div>`;
}

async function loadSessions() {
  try {
    const { sessions } = await api.getSessions();
    const list = document.getElementById('sessionList');
    if (!sessions.length) { list.innerHTML = '<div class="slabel">Belum ada chat</div>'; return; }
    const pinned = sessions.filter(s => s.pinned);
    const today  = sessions.filter(s => !s.pinned && new Date(s.updatedAt).toDateString() === new Date().toDateString());
    const older  = sessions.filter(s => !s.pinned && new Date(s.updatedAt).toDateString() !== new Date().toDateString());
    let html = '';
    if (pinned.length) { html += '<div class="slabel">Pinned</div>'; pinned.forEach(s => html += sItem(s)); }
    if (today.length)  { html += '<div class="slabel" style="margin-top:6px">Today</div>'; today.forEach(s => html += sItem(s)); }
    if (older.length)  { html += '<div class="slabel" style="margin-top:6px">Sebelumnya</div>'; older.forEach(s => html += sItem(s)); }
    list.innerHTML = html;
    list.querySelectorAll('.ci').forEach(el => el.addEventListener('click', () => loadSession(el.dataset.id)));
  } catch {}
}

async function loadSession(id) {
  closeSb();
  try {
    const { session } = await api.getSession(id);
    sessionId = id;
    messages  = session.messages || [];
    showChat();
    document.getElementById('chatScroll').innerHTML = '';
    messages.forEach(m => appendMsg(m.role, m.content));
    setTimeout(() => { const s = document.getElementById('chatScroll'); s.scrollTop = s.scrollHeight; }, 50);
  } catch {}
}

// ====== Sidebar ======

function openSb()  { document.getElementById('sb').classList.add('open');    document.getElementById('ov').classList.add('open'); }
function closeSb() { document.getElementById('sb').classList.remove('open'); document.getElementById('ov').classList.remove('open'); }

document.getElementById('openSb').addEventListener('click', openSb);
document.getElementById('closeSb').addEventListener('click', closeSb);
document.getElementById('ov').addEventListener('click', closeSb);
document.getElementById('settingsBtn').addEventListener('click', () => { closeSb(); window.location.replace('/settings'); });
document.getElementById('newChatBtn').addEventListener('click', () => {
  sessionId = null; messages = [];
  history.replaceState({}, '', '/home');
  document.getElementById('viewHome').style.display = 'flex';
  document.getElementById('viewChat').style.display = 'none';
  document.getElementById('chatScroll').innerHTML = '';
  closeSb();
});

// ====== Input ======

document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => sendMsg(c.dataset.msg)));
const ta = document.getElementById('ta');
ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 140) + 'px'; });
ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); document.getElementById('sendBtn').click(); } });
document.getElementById('sendBtn').addEventListener('click', () => sendMsg(ta.value, pendingImg));

// ====== Image ======

document.getElementById('imgBtn').addEventListener('click', () => document.getElementById('imgInput').click());
document.getElementById('imgInput').addEventListener('change', e => {
  const file = e.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    pendingImg = r.result;
    document.getElementById('imgBtn').style.color = 'var(--accent)';
    Swal.fire({ icon: 'success', title: 'Gambar siap', toast: true, position: 'top', showConfirmButton: false, timer: 1500 });
  };
  r.readAsDataURL(file);
});

// ====== Model Picker — fake names ======

document.getElementById('modelBtn').addEventListener('click', () => {
  const isPremium = (JSON.parse(localStorage.getItem('ax_user') || '{}')).plan === 'godivia';
  const opts = Object.entries(modelMap)
    .filter(([v]) => isPremium || !['meta-llama/llama-4-maverick-17b-128e-instruct'].includes(v))
    .map(([v, l]) => `<option value="${v}" ${v === selectedModel ? 'selected' : ''}>${l}</option>`)
    .join('');
  Swal.fire({
    title: 'Pilih Model',
    html: `<select id="ms" class="swal2-input" style="margin:0;width:100%">${opts}</select>`,
    showCancelButton: true, confirmButtonText: 'Pilih', confirmButtonColor: '#2c2c2a', cancelButtonText: 'Batal',
    preConfirm: () => document.getElementById('ms').value
  }).then(r => {
    if (r.isConfirmed) {
      selectedModel = r.value;
      document.getElementById('modelLabel').textContent = modelMap[selectedModel];
    }
  });
});

// ====== Godivia Mode ======

document.getElementById('modeBtn').addEventListener('click', async () => {
  godiviaMode = !godiviaMode;
  document.getElementById('modeLabel').textContent = godiviaMode ? 'Godivia' : 'Normal';
  try { await api.updateProfile({ godiviaMode }); } catch {}
  Swal.fire({ icon: 'success', title: `Mode: ${godiviaMode ? 'Godivia' : 'Normal'}`, toast: true, position: 'top', showConfirmButton: false, timer: 1200 });
});

// ====== Export ======

document.getElementById('exportBtn').addEventListener('click', () => {
  if (!messages.length) return Swal.fire({ icon: 'info', title: 'Belum ada chat', toast: true, position: 'top', showConfirmButton: false, timer: 1500 });
  const txt = messages.map(m => `[${m.role.toUpperCase()}]\n${m.content}`).join('\n\n---\n\n');
  const a   = document.createElement('a');
  a.href     = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
  a.download = `AlterAi_${sessionId || 'chat'}.txt`;
  a.click();
});

// ====== Init — lazy load profile ======

document.getElementById('modelLabel').textContent = modelMap[selectedModel];

// Load profile di background, ga block UI
api.getProfile().then(({ user: u }) => {
  godiviaMode = u.godiviaMode;
  updateLimit({ count: u.chatCount || 0, limit: u.plan === 'godivia' ? null : 50 });
  if (u.plan === 'godivia') {
    document.getElementById('userBadge').textContent = 'Godivia';
    document.getElementById('userBadge').className   = 'badge badge-pro';
    document.getElementById('modeBtn').style.display = 'flex';
    // Update localStorage plan
    const stored = JSON.parse(localStorage.getItem('ax_user') || '{}');
    stored.plan = 'godivia';
    localStorage.setItem('ax_user', JSON.stringify(stored));
  }
  document.getElementById('modeLabel').textContent = godiviaMode ? 'Godivia' : 'Normal';
}).catch(e => {
  if (e?.status === 401 || e?.status === 403) { localStorage.clear(); window.location.replace('/login'); }
});

// Load sessions di background
loadSessions();
