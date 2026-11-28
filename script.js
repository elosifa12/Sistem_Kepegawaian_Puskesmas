const SUPABASE_URL = 'https://dsqolvzernrvfotaiqbx.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ZEkyn3Qnx281T9hsWMI3QQ_VexxubYt';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let dataPegawai = [];

document.getElementById('login-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const email = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const btn = document.getElementById('btn-login');
    btn.innerText = 'Memeriksa...'; btn.disabled = true;

    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    btn.innerText = 'Masuk Sistem'; btn.disabled = false;

    if (error) { alert('Login Gagal: ' + error.message); }
    else {
        document.getElementById('user-display').innerText = 'Halo, ' + data.user.email;
        document.getElementById('login-section').classList.add('hidden');
        document.getElementById('dashboard-section').classList.remove('hidden');
        loadDataSupabase();
    }
});

async function logout() {
    await supabaseClient.auth.signOut();
    document.getElementById('dashboard-section').classList.add('hidden');
    document.getElementById('login-section').classList.remove('hidden');
}

async function loadDataSupabase() {
    const tbody = document.getElementById('pegawai-tbody');
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Mengambil data...</td></tr>';
    const { data, error } = await supabaseClient.from('pegawai').select('*').order('id', { ascending: true });
    if (error) { alert('Error: ' + error.message); return; }
    dataPegawai = data;
    renderTable(dataPegawai);
}

function renderTable(list) {
    const tbody = document.getElementById('pegawai-tbody');
    tbody.innerHTML = list.length ? '' : '<tr><td colspan="8" style="text-align:center;">Data kosong.</td></tr>';
    list.forEach((p, i) => {
        tbody.innerHTML += `<tr>
            <td>${i + 1}</td><td>${p.nip}</td><td>${p.nama}</td><td>${p.jk}</td>
            <td>${p.departemen}</td><td>${p.jabatan}</td><td>${p.status}</td>
            <td>
                <button class="btn-warning" onclick="editPegawai(${p.id})">Edit</button>
                <button class="btn-danger" onclick="hapusPegawai(${p.id}, '${p.nama}')">Hapus</button>
            </td>
        </tr>`;
    });
    document.getElementById('stat-total').innerText = dataPegawai.length;
    document.getElementById('stat-tetap').innerText = dataPegawai.filter(p => p.status === 'Tetap').length;
    document.getElementById('stat-kontrak').innerText = dataPegawai.filter(p => p.status === 'Kontrak').length;
}

function filterTable() {
    const kw = document.getElementById('search-input').value.toLowerCase();
    const dept = document.getElementById('dept-filter').value;
    renderTable(dataPegawai.filter(p => (p.nama.toLowerCase().includes(kw) || p.nip.includes(kw)) && (!dept || p.departemen === dept)));
}

function openModal(isEdit = false) {
    document.getElementById('pegawai-modal').classList.remove('hidden');
    if (!isEdit) { document.getElementById('modal-title').innerText = 'Tambah Data Pegawai'; document.getElementById('pegawai-form').reset(); document.getElementById('edit-id').value = ''; }
}
function closeModal() { document.getElementById('pegawai-modal').classList.add('hidden'); }

document.getElementById('pegawai-form').addEventListener('submit', async function(e) {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const payload = {
        nip: document.getElementById('nip').value, nama: document.getElementById('nama').value,
        jk: document.getElementById('jk').value, departemen: document.getElementById('departemen').value,
        jabatan: document.getElementById('jabatan').value, status: document.getElementById('status').value
    };
    const { error } = id ? await supabaseClient.from('pegawai').update(payload).eq('id', id) : await supabaseClient.from('pegawai').insert([payload]);
    if (error) { alert('Gagal: ' + error.message); } else { closeModal(); loadDataSupabase(); }
});

function editPegawai(id) {
    const p = dataPegawai.find(x => x.id === id);
    if (!p) return;
    document.getElementById('modal-title').innerText = 'Edit Data Pegawai';
    document.getElementById('edit-id').value = p.id; document.getElementById('nip').value = p.nip;
    document.getElementById('nama').value = p.nama; document.getElementById('jk').value = p.jk;
    document.getElementById('departemen').value = p.departemen; document.getElementById('jabatan').value = p.jabatan;
    document.getElementById('status').value = p.status;
    openModal(true);
}

async function hapusPegawai(id, nama) {
    if (confirm(`Hapus data ${nama}?`)) {
        const { error } = await supabaseClient.from('pegawai').delete().eq('id', id);
        if (error) alert('Gagal: ' + error.message); else loadDataSupabase();
    }
}
