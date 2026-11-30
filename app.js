const SUPABASE_URL = 'https://xujmnwovzeuqiciyvnuu.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Uz8LFlVrqJfMh7Hk4mYEBA__kq_TIKU';
const API_ENDPOINT = `${SUPABASE_URL}/rest/v1/pegawai`;
const API_CUTI = `${SUPABASE_URL}/rest/v1/pengajuan_jadwal`;


const HEADERS = {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
};

// 1. LOGIKA HALAMAN LOGIN (index.html)
const loginForm = document.getElementById('login-form');
if (loginForm) {
    if (localStorage.getItem('isLoggedIn') === 'true') {
        window.location.href = 'dashboard.html';
    }
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const user = document.getElementById('username').value.trim();
        const pass = document.getElementById('password').value.trim();

        const AKUN_CADANGAN = {
            'admin': { pass: 'admin123', nama: 'Stephanus Emanuel Manek, S.KM', role: 'Admin Tata Usaha' },
            'kapus': { pass: 'kapus123', nama: 'dr. Yohanes Baptista Leki', role: 'Kepala Puskesmas' },
            'pegawai': { pass: 'pegawai123', nama: 'Andreas Cornelius Bria, A.Md.Kep', role: 'Pegawai Nakes' }
        };

        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/users?username=eq.${user}&password=eq.${pass}&select=*`, {
                headers: HEADERS
            });
            if (res.ok) {
                const data = await res.json();
                if (data && data.length > 0) {
                    localStorage.setItem('isLoggedIn', 'true');
                    localStorage.setItem('userRole', data[0].role);
                    localStorage.setItem('userName', data[0].nama_tampil);
                    window.location.href = 'dashboard.html';
                    return;
                }
            }
        } catch (err) {
            console.warn('Menggunakan autentikasi cadangan:', err);
        }

        // Jalankan pengecekan akun cadangan jika tabel users belum dibuat di Supabase
        if (AKUN_CADANGAN[user] && AKUN_CADANGAN[user].pass === pass) {
            localStorage.setItem('isLoggedIn', 'true');
            localStorage.setItem('userRole', AKUN_CADANGAN[user].role);
            localStorage.setItem('userName', AKUN_CADANGAN[user].nama);
            window.location.href = 'dashboard.html';
        } else {
            alert('Username atau Password salah!');
        }
    });
}


// 2. LOGIKA HALAMAN DASHBOARD (dashboard.html)
const tbody = document.getElementById('pegawai-tbody');
if (tbody) {
    if (localStorage.getItem('isLoggedIn') !== 'true') {
        window.location.href = 'index.html';
    }

    let allPegawai = [];
    
    const userRole = localStorage.getItem('userRole') || 'Admin Tata Usaha';
    const isAdmin = (userRole === 'Admin Tata Usaha');

    // Sembunyikan tombol Tambah, Cetak PDF, dan kolom Aksi jika bukan Admin TU
    if (!isAdmin) {
        const btnTambah = document.getElementById('open-modal-btn');
        const btnCetak = document.getElementById('print-btn');
        const thAksi = document.getElementById('th-aksi-pegawai');
        const thAksiCuti = document.getElementById('th-aksi-cuti');

        if (btnTambah) btnTambah.style.display = 'none';
        if (btnCetak) btnCetak.style.display = 'none';
        if (thAksi) thAksi.style.display = 'none';
        if (thAksiCuti) thAksiCuti.style.display = 'none';
    }

    document.getElementById('logout-btn').addEventListener('click', () => {
        localStorage.removeItem('isLoggedIn');
        window.location.href = 'index.html';
    });

    window.switchTab = (tab) => {
    document.getElementById('section-pegawai').classList.toggle('hidden', tab !== 'pegawai');
    document.getElementById('section-cuti').classList.toggle('hidden', tab !== 'cuti');
    document.getElementById('tab-pegawai-btn').classList.toggle('active', tab === 'pegawai');
    document.getElementById('tab-cuti-btn').classList.toggle('active', tab === 'cuti');
    if (tab === 'cuti') {
        fetchCuti();
    }
};


    async function fetchPegawai() {
        try {
            const res = await fetch(`${API_ENDPOINT}?select=*&order=id.asc`, { headers: HEADERS });
            if (!res.ok) {
                const errText = await res.text();
                tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:red;"><b>Error Supabase (${res.status}):</b> ${errText}</td></tr>`;
                return;
            }
            const data = await res.json();
            allPegawai = data;

            document.getElementById('stat-total').textContent = data.length;
            document.getElementById('stat-tetap').textContent = data.filter(p => p.status_kerja === 'Tetap').length;
            document.getElementById('stat-kontrak').textContent = data.filter(p => p.status_kerja === 'Kontrak').length;
            document.getElementById('stat-magang').textContent = data.filter(p => p.status_kerja === 'Magang').length;

            renderTable(data);
        } catch (err) {
            tbody.innerHTML = `<tr><td colspan="9" style="text-align:center; color:red;"><b>Gagal Terhubung:</b> ${err.message}</td></tr>`;
        }
    }

    function renderTable(data) {
        tbody.innerHTML = '';
        if (data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align:center; color:#b45309;"><b>Data masih 0 baris.</b> Klik tombol hijau <b>Run</b> di SQL Editor Supabase!</td></tr>';
            return;
        }
        data.forEach((p, idx) => {
            tbody.innerHTML += `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${p.nip}</td>
                    <td><b>${p.nama_lengkap}</b></td>
                    <td>${p.jenis_kelamin === 'Laki-laki' ? 'L' : 'P'}</td>
                    <td>${p.divisi}</td>
                    <td>${p.jabatan}</td>
                    <td><span class="badge badge-${p.status_kerja}">${p.status_kerja}</span></td>
                    <td>${p.no_hp}</td>
                    ${isAdmin
                        ? `<td class="no-print">
                               <button class="btn-edit" onclick="editPegawai(${p.id})">Edit</button>
                               <button class="btn-del" onclick="deletePegawai(${p.id})">Hapus</button>
                           </td>`
                        : ''
                    }
                </tr>
            `;
        });
    }

    document.getElementById('search-input').addEventListener('input', (e) => {
        const key = e.target.value.toLowerCase();
        renderTable(allPegawai.filter(p =>
            p.nip.toLowerCase().includes(key) ||
            p.nama_lengkap.toLowerCase().includes(key) ||
            p.divisi.toLowerCase().includes(key)
        ));
    });

    const modal = document.getElementById('pegawai-modal');
    const form = document.getElementById('pegawai-form');

    document.getElementById('open-modal-btn').addEventListener('click', () => {
        form.reset();
        document.getElementById('pegawai-id').value = '';
        document.getElementById('modal-title').textContent = 'Tambah Data Pegawai';
        modal.classList.remove('hidden');
    });

    document.getElementById('close-modal-btn').addEventListener('click', () => modal.classList.add('hidden'));

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('pegawai-id').value;
        const payload = {
            nip: document.getElementById('nip').value,
            nama_lengkap: document.getElementById('nama_lengkap').value,
            jenis_kelamin: document.getElementById('jenis_kelamin').value,
            divisi: document.getElementById('divisi').value,
            jabatan: document.getElementById('jabatan').value,
            status_kerja: document.getElementById('status_kerja').value,
            no_hp: document.getElementById('no_hp').value
        };

        if (id) {
            await fetch(`${API_ENDPOINT}?id=eq.${id}`, {
                method: 'PATCH',
                headers: HEADERS,
                body: JSON.stringify(payload)
            });
        } else {
            await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: HEADERS,
                body: JSON.stringify(payload)
            });
        }
        modal.classList.add('hidden');
        fetchPegawai();
    });

      window.editPegawai = (id) => {
        const p = allPegawai.find(item => item.id === id);
        document.getElementById('pegawai-id').value = p.id;
        document.getElementById('nip').value = p.nip;
        document.getElementById('nama_lengkap').value = p.nama_lengkap;
        document.getElementById('jenis_kelamin').value = p.jenis_kelamin;
        document.getElementById('divisi').value = p.divisi;
        document.getElementById('jabatan').value = p.jabatan;
        document.getElementById('status_kerja').value = p.status_kerja;
        document.getElementById('no_hp').value = p.no_hp;
        document.getElementById('modal-title').textContent = 'Edit Data Pegawai';
        modal.classList.remove('hidden');
    };

    window.deletePegawai = async (id) => {
        if (confirm('Yakin ingin menghapus data pegawai ini?')) {
            await fetch(`${API_ENDPOINT}?id=eq.${id}`, { method: 'DELETE', headers: HEADERS });
            fetchPegawai();
        }
    };

    window.cetakLaporan = () => {
        const spanTanggal = document.getElementById('tanggal-cetak');
        if (spanTanggal) {
            const opsiTanggal = { day: 'numeric', month: 'long', year: 'numeric' };
            spanTanggal.textContent = new Date().toLocaleDateString('id-ID', opsiTanggal);
        }
        window.print();
    };

    function populatePegawaiDropdowns(data) {
        const selectPemohon = document.getElementById('cuti-id-pegawai');
        const selectPengganti = document.getElementById('cuti-pengganti');
        if (!selectPemohon || !selectPengganti) return;
        selectPemohon.innerHTML = '';
        selectPengganti.innerHTML = '<option value="-">- Tidak Ada Pengganti -</option>';
        data.forEach(p => {
            selectPemohon.innerHTML += `<option value="${p.id}">${p.nama_lengkap} (${p.divisi})</option>`;
            selectPengganti.innerHTML += `<option value="${p.nama_lengkap}">${p.nama_lengkap} (${p.divisi})</option>`;
        });
    }

    let allCuti = [];

    async function fetchCuti() {
        const cutiTbody = document.getElementById('cuti-tbody');
        const roleAktif = localStorage.getItem('userRole') || 'Admin Tata Usaha';
        
               const theadRow = document.getElementById('cuti-thead-row');
        const bolehAksi = (roleAktif === 'Admin Tata Usaha' || roleAktif === 'Kepala Puskesmas');
        if (theadRow && bolehAksi && !document.getElementById('th-aksi-cuti')) {
            theadRow.innerHTML += '<th id="th-aksi-cuti">Aksi / Persetujuan</th>';
        }


        try {
            const res = await fetch(`${API_CUTI}?select=*,pegawai(nip,nama_lengkap,divisi)&order=id.desc`, { headers: HEADERS });
            if (!res.ok) {
                const errText = await res.text();
                cutiTbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:red;"><b>Error Supabase (${res.status}):</b> ${errText}</td></tr>`;
                return;
            }
            const data = await res.json();
            allCuti = data;
            cutiTbody.innerHTML = '';
            if (data.length === 0) {
                cutiTbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Belum ada data pengajuan cuti atau tukar jadwal.</td></tr>';
                return;
            }
            data.forEach((c, idx) => {
                const namaPeg = c.pegawai ? `${c.pegawai.nama_lengkap}<br><small style="color:#64748b;">${c.pegawai.divisi}</small>` : 'Pegawai';
                const kelasBadge = c.status_pengajuan.split(' ')[0];
                cutiTbody.innerHTML += `
                    <tr>
                        <td>${idx + 1}</td>
                        <td><b>${namaPeg}</b></td>
                        <td>${c.jenis_pengajuan}</td>
                        <td>${c.tanggal_mulai} s/d ${c.tanggal_selesai}</td>
                        <td>${c.pegawai_pengganti}</td>
                        <td>${c.alasan}</td>
                        <td><span class="badge badge-${kelasBadge}">${c.status_pengajuan}</span></td>
                        ${bolehAksi
                            ? `<td style="display:flex; gap:4px; align-items:center;">
                                   ${roleAktif === 'Kepala Puskesmas'
                                       ? `<button class="btn-primary" style="padding:0.35rem 0.6rem; font-size:0.8rem;" onclick="ubahStatusCuti(${c.id}, 'Disetujui')">Setujui</button>
                                          <button class="btn-del" onclick="ubahStatusCuti(${c.id}, 'Ditolak')">Tolak</button>`
                                       : `<button class="btn-print" style="padding:0.35rem 0.6rem; font-size:0.8rem;" onclick="ubahStatusCuti(${c.id}, 'Diverifikasi TU')">Verifikasi TU</button>
                                          ${(c.status_pengajuan === 'Disetujui' || c.status_pengajuan === 'Diverifikasi TU')
                                              ? `<button class="btn-primary" style="padding:0.35rem 0.6rem; font-size:0.8rem; background:#0284c7;" onclick="cetakSuratCuti(${c.id})">Cetak Surat Izin</button>`
                                              : c.status_pengajuan === 'Ditolak'
                                              ? `<button class="btn-secondary" style="padding:0.35rem 0.6rem; font-size:0.8rem;" onclick="cetakSuratCuti(${c.id})">Cetak Penolakan</button>`
                                              : `<button disabled style="background:#e2e8f0; color:#94a3b8; padding:0.35rem 0.6rem; font-size:0.8rem; cursor:not-allowed;">Cetak Surat</button>`
                                          }`
                                   }
                               </td>`
                            : ''
                        }

                    </tr>
                `;
            });
        } catch (err) {
            cutiTbody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:red;"><b>Gagal Memuat Data:</b> ${err.message}</td></tr>`;
        }
    }


    const cutiModal = document.getElementById('cuti-modal');
    const cutiForm = document.getElementById('cuti-form');

        if (document.getElementById('open-cuti-modal-btn')) {
        document.getElementById('open-cuti-modal-btn').addEventListener('click', () => {
            cutiForm.reset();
            populatePegawaiDropdowns(allPegawai);
            cutiModal.classList.remove('hidden');
        });
    }


    if (document.getElementById('close-cuti-modal-btn')) {
        document.getElementById('close-cuti-modal-btn').addEventListener('click', () => cutiModal.classList.add('hidden'));
    }

    if (cutiForm) {
        cutiForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = {
                id_pegawai: parseInt(document.getElementById('cuti-id-pegawai').value),
                jenis_pengajuan: document.getElementById('cuti-jenis').value,
                tanggal_mulai: document.getElementById('cuti-mulai').value,
                tanggal_selesai: document.getElementById('cuti-selesai').value,
                pegawai_pengganti: document.getElementById('cuti-pengganti').value,
                alasan: document.getElementById('cuti-alasan').value,
                status_pengajuan: 'Menunggu'
            };
            await fetch(API_CUTI, { method: 'POST', headers: HEADERS, body: JSON.stringify(payload) });
            cutiModal.classList.add('hidden');
            fetchCuti();
        });
    }

    window.ubahStatusCuti = async (id, statusBaru) => {
        await fetch(`${API_CUTI}?id=eq.${id}`, {
            method: 'PATCH',
            headers: HEADERS,
            body: JSON.stringify({ status_pengajuan: statusBaru })
        });
        fetchCuti();
    };

        window.cetakSuratCuti = (id) => {
        const c = allCuti.find(item => item.id === id);
        if (!c || (c.status_pengajuan !== 'Disetujui' && c.status_pengajuan !== 'Ditolak')) {
            alert('Surat belum dapat dicetak sebelum mendapat keputusan Kepala Puskesmas.');
            return;
        }

        const namaPegawai = c.pegawai ? c.pegawai.nama_lengkap : '-';
        const nipPegawai = c.pegawai && c.pegawai.nip ? c.pegawai.nip : '-';
        const unitKerja = c.pegawai ? c.pegawai.divisi : '-';
        const tglCetak = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        const isSetuju = c.status_pengajuan === 'Disetujui';

        const wadah = document.getElementById('surat-cuti-print');
        if (!wadah) {
            alert('Elemen <div id="surat-cuti-print" class="hidden"></div> belum ditambahkan di dashboard.html!');
            return;
        }

        wadah.innerHTML = `
            <div style="text-align:center; border-bottom:3px double #000; padding-bottom:10px; margin-bottom:20px;">
                <h3 style="margin:0; font-size:13pt;">PEMERINTAH KOTA KUPANG</h3>
                <h2 style="margin:2px 0; font-size:16pt;">DINAS KESEHATAN — UPTD PUSKESMAS ALAK</h2>
                <p style="margin:0; font-size:10pt;">Jl. Pahlawan No. 12, Kec. Alak, Kota Kupang, Nusa Tenggara Timur</p>
            </div>

            <div style="text-align:center; margin-bottom:20px;">
                <h3 style="margin:0; text-decoration:underline; font-size:13pt;">
                    ${isSetuju ? 'SURAT IZIN CUTI / TUKAR JADWAL KERJA' : 'SURAT PEMBERITAHUAN PENOLAKAN PENGAJUAN'}
                </h3>
                <p style="margin:4px 0 0 0; font-size:11pt;">Nomor: 440 / ${c.id} / PKM-ALAK / XI / 2026</p>
            </div>

            <p>Yang bertanda tangan di bawah ini, Kepala UPTD Puskesmas Alak Kota Kupang, menerangkan bahwa permohonan dari:</p>
            <table style="width:100%; border-collapse:collapse; margin:15px 0; border:none;">
                <tr><td style="width:200px; border:none; padding:4px;">Nama Lengkap</td><td style="border:none; padding:4px;">: <b>${namaPegawai}</b></td></tr>
                <tr><td style="border:none; padding:4px;">NIP</td><td style="border:none; padding:4px;">: ${nipPegawai}</td></tr>
                <tr><td style="border:none; padding:4px;">Unit Kerja / Poli</td><td style="border:none; padding:4px;">: ${unitKerja}</td></tr>
                <tr><td style="border:none; padding:4px;">Jenis Pengajuan</td><td style="border:none; padding:4px;">: ${c.jenis_pengajuan}</td></tr>
                <tr><td style="border:none; padding:4px;">Tanggal Pelaksanaan</td><td style="border:none; padding:4px;">: ${c.tanggal_mulai} s/d ${c.tanggal_selesai}</td></tr>
                <tr><td style="border:none; padding:4px;">Pegawai Pengganti</td><td style="border:none; padding:4px;">: ${c.pegawai_pengganti}</td></tr>
                <tr><td style="border:none; padding:4px;">Alasan Pengajuan</td><td style="border:none; padding:4px;">: ${c.alasan}</td></tr>
            </table>

            <p style="text-align:justify;">
                ${isSetuju
                    ? `Setelah melalui proses verifikasi administrasi Tata Usaha dan pertimbangan pelayanan kesehatan, pengajuan tersebut dinyatakan <b>DISETUJUI</b>. Pegawai yang bersangkutan wajib melakukan serah terima tugas kepada pegawai pengganti sebelum meninggalkan unit kerja.`
                    : `Setelah melalui proses evaluasi kebutuhan tenaga medis dan jadwal pelayanan puskesmas, pengajuan tersebut dengan berat hati dinyatakan <b>DITOLAK</b>. Pegawai yang bersangkutan diharapkan tetap melaksanakan tugas sesuai jadwal dinas yang berlaku.`
                }
            </p>
            <p>Demikian surat keputusan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>

            <div class="ttd-surat">
                <div style="width:260px; text-align:left;">
                    <p style="margin:0;">Kupang, ${tglCetak}</p>
                    <p style="margin:0;"><b>Kepala UPTD Puskesmas Alak</b></p>
                    <div style="height:50px;"></div>
                    <p style="margin:0;"><b><u>dr. Yohanes Baptista Leki</u></b></p>
                    <p style="margin:0;">NIP. 198501122015011001</p>
                </div>
            </div>

        `;

        document.body.classList.add('printing-surat');
        window.print();
        document.body.classList.remove('printing-surat');
    };


    fetchPegawai();
}





