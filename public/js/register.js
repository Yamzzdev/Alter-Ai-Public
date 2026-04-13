if (localStorage.getItem('ax_token')) window.location.replace('/home');

const btn = document.getElementById('btn');

btn.addEventListener('click', async () => {
  const displayName = document.getElementById('displayName').value.trim();
  const username    = document.getElementById('username').value.trim().toLowerCase();
  const email       = document.getElementById('email').value.trim();
  const password    = document.getElementById('password').value;

  if (!displayName || !username || !email || !password)
    return Swal.fire({ icon:'warning', title:'Isi semua field', toast:true, position:'top', showConfirmButton:false, timer:2000 });

  if (!/^[a-z0-9_]+$/.test(username))
    return Swal.fire({ icon:'warning', title:'Username hanya huruf kecil, angka, underscore', toast:true, position:'top', showConfirmButton:false, timer:2500 });

  btn.disabled = true;
  btn.textContent = 'Mendaftar...';

  try {
    const data = await api.register({ displayName, username, email, password });
    localStorage.setItem('ax_token', data.token);
    localStorage.setItem('ax_user', JSON.stringify(data.user));
    window.location.replace('/home');
  } catch (e) {
    Swal.fire({ icon:'error', title: e.message || 'Gagal daftar', toast:true, position:'top', showConfirmButton:false, timer:2500 });
  } finally {
    btn.disabled = false;
    btn.textContent = 'Daftar';
  }
});
