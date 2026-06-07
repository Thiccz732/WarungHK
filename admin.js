// === WarungKu — admin.js (Responsive Edition) ===
const API = 'save_order.php';
const POLL_URL = 'get_antrian.php';
const POLL_INTERVAL = 3000;

let antrian = [], riwayat = [], menuData = [], filterStatus = 'semua';
let lastHash = '';
const fRp = n => 'Rp ' + Number(n).toLocaleString('id-ID');

let currentHistoryPage = 1;
const rowsPerPage = 20;

// ── Polling ───────────────────────────────────────────────────────────────────
function startPolling() {
    fetchData();
    setInterval(fetchData, POLL_INTERVAL);
}

async function fetchData() {
    try {
        const res = await fetch(POLL_URL + '?t=' + Date.now());
        if (!res.ok) return;
        const data = await res.json();
        const hash = JSON.stringify(data);
        if (hash === lastHash) return;
        lastHash = hash;
        antrian = data.antrian || [];
        riwayat = data.riwayat || [];
        refreshCurrentView();
    } catch { }
}

function refreshCurrentView() {
    const active = document.querySelector('.view.active');
    if (!active) return;
    const name = active.id.replace('view-', '');
    if (name === 'dashboard') renderDashboard();
    if (name === 'antrian') renderAntrian();
    if (name === 'riwayat') renderRiwayat();
}

async function refreshData() { await fetchData(); showToast('🔄 Data diperbarui'); }

// ── API ───────────────────────────────────────────────────────────────────────
async function apiCall(payload) {
    const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    return res.json();
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg) {
    const t = document.getElementById('toast');
    if (t) { t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2500); }
}

// ── View Switcher ─────────────────────────────────────────────────────────────
function switchView(name) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-item-wk').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('.mn-btn').forEach(n => n.classList.remove('active'));

    const viewEl = document.getElementById('view-' + name); if (viewEl) viewEl.classList.add('active');
    const sn = document.getElementById('nav-' + name); if (sn) sn.classList.add('active');
    const mn = document.getElementById('mn-' + name); if (mn) mn.classList.add('active');

    const titles = { dashboard: 'Dashboard', antrian: 'Kelola Antrian', riwayat: 'Riwayat Selesai', 'menu-manager': 'Data Menu' };
    const titleEl = document.getElementById('topbar-title');
    const subEl = document.getElementById('topbar-sub');
    if (titleEl) titleEl.textContent = titles[name] || name;
    if (subEl) subEl.textContent = name === 'dashboard' ? 'Ringkasan hari ini' : '';

    if (name === 'dashboard') renderDashboard();
    if (name === 'antrian') renderAntrian();
    if (name === 'riwayat') renderRiwayat();
    if (name === 'menu-manager') loadMenuAjax();
}

// ── Helper Component untuk Opsi Kustomisasi ───────────────────────────────────
function optionsBadgeHtml(o) {
    return `
        <div class="d-flex flex-wrap gap-1 mt-1">
            <span class="badge bg-secondary text-white" style="font-size: 10px; font-weight: 500;">${o.bungkus || 'Makan di sini'}</span>
            <span class="badge bg-danger text-white" style="font-size: 10px; font-weight: 500;">${o.sambal || 'Sambal Bawang'}</span>
        </div>
    `;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function renderDashboard() {
    const dimasak = antrian.filter(o => o.status === 'dimasak').length;
    const siap = antrian.filter(o => o.status === 'siap').length;
    const omzet = [...antrian, ...riwayat].reduce((s, o) => s + (o.total || 0), 0);

    document.getElementById('stat-dimasak').textContent = dimasak;
    document.getElementById('stat-siap').textContent = siap;
    document.getElementById('stat-total').textContent = antrian.length;
    document.getElementById('stat-omzet').textContent = fRp(omzet);

    const sb = document.getElementById('badge-antrian');
    const mb = document.getElementById('mn-badge-antrian');
    if (sb) sb.textContent = dimasak;
    if (mb) { mb.textContent = dimasak; mb.style.display = dimasak > 0 ? 'flex' : 'none'; }

    const latest = [...antrian].reverse().slice(0, 5);
    document.getElementById('dashboard-preview').innerHTML = latest.length
        ? `<table class="table m-0 align-middle">` + latest.map(o => `
            <tr>
              <td><b>#${o.no}</b></td>
              <td>
                <div class="fw-bold">${o.nama}</div>
                ${optionsBadgeHtml(o)}
              </td>
              <td class="small fw-bold text-end" style="color:var(--ink-soft)">${fRp(o.total)}</td>
              <td class="text-end"><span class="${o.status === 'siap' ? 'badge-siap' : 'badge-dimasak'}">${o.status === 'siap' ? '✓ Siap' : '🔥 Dimasak'}</span></td>
            </tr>`).join('') + `</table>`
        : `<p class="p-3 m-0 small" style="color:var(--ink-soft)">Tidak ada antrian aktif.</p>`;
}

// ── Antrian ───────────────────────────────────────────────────────────────────
function setFilter(f) {
    filterStatus = f;
    document.querySelectorAll('[id^="f-"]').forEach(b => b.classList.remove('active'));
    const fEl = document.getElementById('f-' + f); if (fEl) fEl.classList.add('active');
    renderAntrian();
}

// (Fungsi renderAntrian, toggleStatus, selesai, dan resetAntrian tetap utuh seperti sebelumnya)
function renderAntrian() {
    const list = filterStatus === 'semua' ? antrian : antrian.filter(o => o.status === filterStatus);
    const tbodyEl = document.getElementById('antrian-tbody');
    if (tbodyEl) {
        tbodyEl.innerHTML = list.length ? list.map(o => `
            <tr>
              <td><b>#${o.no}</b></td>
              <td><div class="fw-bold">${o.nama}</div><small class="text-muted">${o.waktu || ''}</small></td>
              <td class="small">${o.items.map(i => `<strong>${i.qty}x</strong> ${i.emoji} ${i.nama}`).join('<br>')}</td>
              <td>${optionsBadgeHtml(o)}</td>
              <td class="fw-bold" style="color:var(--accent)">${fRp(o.total)}</td>
              <td><span class="${o.status === 'siap' ? 'badge-siap' : 'badge-dimasak'}">${o.status === 'siap' ? '✓ Siap' : '🔥 Dimasak'}</span></td>
              <td>
                <div class="d-flex gap-1">
                  <button class="btn btn-sm btn-outline-secondary rounded-pill px-2" onclick="toggleStatus(${o.no})">✓</button>
                  <button class="btn btn-sm btn-outline-danger rounded-pill px-2" onclick="selesai(${o.no})"><i class="bi bi-archive"></i></button>
                </div>
              </td>
            </tr>`).join('') : `<tr><td colspan="7" class="text-center py-3 small" style="color:var(--ink-soft)">Tidak ada antrian.</td></tr>`;
    }
    const cardsEl = document.getElementById('antrian-cards');
    if (cardsEl) {
        cardsEl.innerHTML = list.length ? list.map(o => `
            <div class="antrian-card ${o.status === 'siap' ? 'status-siap' : ''}">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <div class="d-flex align-items-center gap-2">
                  <div style="width:32px;height:32px;border-radius:50%;background:var(--surface);border:1.5px solid var(--border-color);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0">${o.no}</div>
                  <div>
                    <div class="fw-bold" style="font-size:14px">${o.nama}</div>
                    <div style="font-size:11px;color:var(--ink-soft)">${o.waktu || ''}</div>
                  </div>
                </div>
                <span class="${o.status === 'siap' ? 'badge-siap' : 'badge-dimasak'}">${o.status === 'siap' ? '✓ Siap' : '🔥 Dimasak'}</span>
              </div>
              <div style="font-size:12px;color:var(--ink-soft);margin-bottom:6px;line-height:1.6">
                ${o.items.map(i => `<strong>${i.qty}x</strong> ${i.emoji} ${i.nama}`).join('&nbsp;&nbsp;·&nbsp;&nbsp;')}
              </div>
              <div class="mb-3">${optionsBadgeHtml(o)}</div>
              <div class="d-flex align-items-center justify-content-between">
                <span class="fw-bold" style="color:var(--accent);font-size:15px">${fRp(o.total)}</span>
                <div class="d-flex gap-2">
                  <button class="btn btn-sm rounded-pill px-3" style="background:var(--surface);border:1px solid var(--border-color);font-size:12px" onclick="toggleStatus(${o.no})">
                    ${o.status === 'dimasak' ? '✓ Tandai Siap' : '↩ Kembalikan'}
                  </button>
                  <button class="btn btn-sm btn-outline-danger rounded-pill px-3" style="font-size:12px" onclick="selesai(${o.no})"><i class="bi bi-archive me-1"></i>Selesai</button>
                </div>
              </div>
            </div>`).join('') : `<p class="text-center py-5" style="color:var(--ink-soft);font-size:14px">Tidak ada antrian.</p>`;
    }
    renderDashboard();
}

async function toggleStatus(no) { await apiCall({ action: 'toggle_status', no }); await fetchData(); showToast('✅ Status diperbarui'); }
async function selesai(no) { await apiCall({ action: 'selesai', no }); await fetchData(); showToast('📦 Pesanan diselesaikan'); }
async function resetAntrian() { if (!confirm('Reset semua antrian aktif?')) return; await apiCall({ action: 'reset' }); await fetchData(); showToast('🗑️ Antrian direset'); }

// ── Riwayat ───────────────────────────────────────────────────────────────────
function renderRiwayat() {
    const fullList = [...riwayat].reverse();
    const totalData = fullList.length;
    const totalPages = Math.ceil(totalData / rowsPerPage) || 1;

    if (currentHistoryPage > totalPages) currentHistoryPage = totalPages;
    if (currentHistoryPage < 1) currentHistoryPage = 1;

    const startIndex = (currentHistoryPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    const dataHalamanIni = fullList.slice(startIndex, endIndex);

    const infoEl = document.getElementById('riwayat-pagination-info');
    if (infoEl) {
        const posisiAkhir = Math.min(endIndex, totalData);
        infoEl.textContent = totalData > 0 ? `Menampilkan ${startIndex + 1} - ${posisiAkhir} dari ${totalData} riwayat` : `Belum ada data riwayat.`;
    }

    const btnPrev = document.getElementById('btn-riwayat-prev');
    const btnNext = document.getElementById('btn-riwayat-next');
    if (btnPrev) btnPrev.disabled = (currentHistoryPage === 1);
    if (btnNext) btnNext.disabled = (currentHistoryPage === totalPages || totalData === 0);

    const tbodyEl = document.getElementById('riwayat-tbody');
    if (tbodyEl) {
        tbodyEl.innerHTML = dataHalamanIni.length ? dataHalamanIni.map(o => {
            const displayWaktu = o.selesai_at ? o.selesai_at : (o.waktu ? o.waktu + ' WIB' : '—');
            return `<tr><td><b>#${o.no}</b></td><td>${o.nama}</td><td class="small">${o.items.map(i => `<strong>${i.qty}x</strong> ${i.emoji} ${i.nama}`).join(', ')}</td><td>${optionsBadgeHtml(o)}</td><td class="fw-bold">${fRp(o.total)}</td><td class="small" style="color:var(--ink-soft)">${displayWaktu}</td></tr>`;
        }).join('') : `<tr><td colspan="6" class="text-center py-3 small" style="color:var(--ink-soft)">Belum ada riwayat.</td></tr>`;
    }

    const cardsEl = document.getElementById('riwayat-cards');
    if (cardsEl) {
        cardsEl.innerHTML = dataHalamanIni.length ? dataHalamanIni.map(o => {
            const displayWaktu = o.selesai_at ? o.selesai_at : (o.waktu ? o.waktu + ' WIB' : '—');
            return `<div class="antrian-card"><div class="d-flex justify-content-between align-items-start mb-2"><div class="d-flex align-items-center gap-2"><div style="width:32px;height:32px;border-radius:50%;background:var(--surface);border:1.5px solid var(--border-color);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0">${o.no}</div><div><div class="fw-bold" style="font-size:14px">${o.nama}</div><div style="font-size:11px;color:var(--ink-soft)">Selesai: ${displayWaktu}</div></div></div><span class="badge-siap">✓ Selesai</span></div><div style="font-size:12px;color:var(--ink-soft);margin-bottom:4px">${o.items.map(i => `<strong>${i.qty}x</strong> ${i.emoji} ${i.nama}`).join(' · ')}</div><div class="mb-2">${optionsBadgeHtml(o)}</div><div class="fw-bold" style="color:var(--ink)">${fRp(o.total)}</div></div>`;
        }).join('') : `<p class="text-center py-5" style="color:var(--ink-soft);font-size:14px">Belum ada riwayat.</p>`;
    }
}

function changeHistoryPage(direction) { currentHistoryPage += direction; renderRiwayat(); }

// ── Menu Manager (Modifikasi: Tambah Tombol Hapus Menu) ───────────────────────
async function loadMenuAjax() {
    document.getElementById('menu-loading').classList.remove('d-none');
    try { const res = await fetch('menu.json?v=' + Date.now()); menuData = res.ok ? await res.json() : []; }
    catch { menuData = []; }
    document.getElementById('menu-loading').classList.add('d-none');

    document.getElementById('menu-list-wrap').innerHTML = menuData.length
        ? menuData.map(m => {
            const imgHtml = m.foto
                ? `<div style="width:55px;height:55px;border-radius:10px;overflow:hidden;border:1px solid var(--border-color);flex-shrink:0;">
                    <img src="${m.foto}" alt="${m.nama}" style="width:100%;height:100%;object-fit:cover;display:block;">
                   </div>`
                : `<div style="width:55px;height:55px;border-radius:10px;background:var(--surface);border:1px solid var(--border-color);display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;">${m.emoji}</div>`;

            // String escape nama menu untuk parameter fungsi onclick hapus
            const namaEscaped = m.nama.replace(/'/g, "\\'");

            return `
            <div class="p-3 border-bottom d-flex justify-content-between align-items-center gap-3">
              <div class="d-flex align-items-center gap-3">
                ${imgHtml}
                <div>
                  <strong style="color:var(--ink)">${m.nama}</strong>
                  <p class="m-0 small" style="color:var(--ink-soft)">${m.deskripsi || '—'}</p>
                </div>
              </div>
              <div class="d-flex align-items-center gap-3">
                <span class="fw-bold text-nowrap" style="color:var(--accent)">${fRp(m.harga)}</span>
                <button class="btn btn-sm btn-outline-danger rounded-pill px-2" style="font-size:11px;" onclick="deleteMenu('${namaEscaped}')" title="Hapus Menu">
                    <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>`;
        }).join('')
        : `<p class="p-3 m-0 small" style="color:var(--ink-soft)">Menu kosong.</p>`;
}

// AJAX Handler untuk Mengirim Data Form Menu Baru ke Server PHP
async function submitMenu(e) {
    e.preventDefault();
    const payload = {
        action: 'add_menu',
        nama: document.getElementById('menu-nama').value.trim(),
        harga: parseInt(document.getElementById('menu-harga').value) || 0,
        emoji: document.getElementById('menu-emoji').value.trim() || '🍔',
        foto: document.getElementById('menu-foto').value.trim(),
        deskripsi: document.getElementById('menu-deskripsi').value.trim()
    };

    try {
        const res = await apiCall(payload);
        if (res.ok) {
            showToast('🎁 Menu baru berhasil ditambahkan!');
            document.getElementById('form-tambah-menu').reset();

            // Menutup modal bootstrap secara otomatis tanpa reload
            const modalEl = document.getElementById('modalTambahMenu');
            const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
            if (modalInstance) modalInstance.hide();

            loadMenuAjax(); // Reload list menu terbaru
        } else {
            showToast('❌ Gagal menambahkan menu');
        }
    } catch {
        showToast('❌ Gangguan koneksi server');
    }
}

// AJAX Handler untuk Menghapus Menu dari Server PHP
async function deleteMenu(nama) {
    if (!confirm(`Hapus item "${nama}" dari daftar menu warung?`)) return;
    try {
        const res = await apiCall({ action: 'delete_menu', nama });
        if (res.ok) {
            showToast('🗑️ Menu telah dihapus');
            loadMenuAjax();
        } else {
            showToast('❌ Gagal menghapus menu');
        }
    } catch {
        showToast('❌ Terjadi kesalahan sistem');
    }
}

// ── Login ─────────────────────────────────────────────────────────────────────
function doLogin() {
    if (document.getElementById('login-id').value === 'admin' && document.getElementById('login-pass').value === '1234') {
        document.getElementById('login-overlay').style.display = 'none';
        renderDashboard();
        startPolling();
    } else {
        document.getElementById('login-err').textContent = '⚠️ Akses Ditolak';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    ['login-id', 'login-pass'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') doLogin(); });
    });
});