if (localStorage.getItem('ax_token')) window.location.replace('/home');

const btn = document.getElementById('btn');

btn.addEventListener('click', async () => {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  if (!username || !password)
    return Swal.fire({ icon:'warning', title:'Isi semua field', toast:true, position:'top', showConfirmButton:false, timer:2000 });

  btn.disabled = true;
  btn.textContent = 'Masuk...';

  try {
    const data = await api.login({ username, password });
    localStorage.setItem('ax_token', data.token);
    localStorage.setItem('ax_user', JSON.stringify(data.user));
    window.location.replace('/home');
  } catch (e) {
    Swal.fire({ icon:'error', title: e.message || 'Login gagal', toast:true, position:'top', showConfirmButton:false, timer:2500 });
  } finally {
    btn.disabled = false;
    btn.textContent = 'Masuk';
  }
});

document.querySelectorAll('input').forEach(i => {
  i.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });
});
