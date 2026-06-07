// === Warung HK — app.js (Responsive Edition) ===
const API = 'save_order.php';
const POLL_URL = 'get_antrian.php';
const POLL_INTERVAL = 3000;

let menuData = [];
let qty = {};
let myOrderNo = parseInt(sessionStorage.getItem('wk_my_no')) || null;
let myNama = sessionStorage.getItem('wk_my_nama') || '';
let lastHash = '';

const fRp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const isMobile = () => window.innerWidth < 768;

// ── Init ──────────────────────────────────────────────────────────────────────
async function init() {
    try {
        const res = await fetch('menu.json');
        if (!res.ok) throw new Error();
        menuData = await res.json();
        setEl('ajax-badge', el => el.classList.remove('d-none'));
    } catch {
        // Fallback menu baru jika menu.json gagal dimuat
        menuData = [
            { id: 1, nama: 'Ayam Penyet', harga: 18000, emoji: '🍗' },
            { id: 2, nama: 'Ayam Geprek', harga: 18000, emoji: '🌶️' },
            { id: 3, nama: 'Tempe Goreng', harga: 2000, emoji: '🟫' },
            { id: 4, nama: 'Tahu Goreng', harga: 2000, emoji: '⬜' },
            { id: 5, nama: 'Kol Goreng', harga: 3000, emoji: '🥬' },
        ];
    }

    // Render ke kedua layout
    hideEl('loading-menu-mob'); showEl('menu-grid-mob');
    hideEl('loading-menu-desk'); showEl('menu-grid-desk');
    renderMenu();
    startPolling();
}

function setEl(id, fn) { const e = document.getElementById(id); if (e) fn(e); }
function hideEl(id) { setEl(id, e => e.classList.add('d-none')); }
function showEl(id) { setEl(id, e => e.classList.remove('d-none')); }

// ── Polling ───────────────────────────────────────────────────────────────────
function startPolling() {
    fetchAntrian();
    setInterval(fetchAntrian, POLL_INTERVAL);
}

async function fetchAntrian() {
    try {
        const res = await fetch(POLL_URL + '?t=' + Date.now());
        if (!res.ok) return;
        const data = await res.json();
        const hash = JSON.stringify(data.antrian);
        if (hash === lastHash) return;
        lastHash = hash;
        window._antrian = data.antrian || [];
        renderQueueBuyer();
        renderQueueDesktop();
    } catch { }
}

// ── Page nav (mobile) ─────────────────────────────────────────────────────────
function showPage(name) {
    document.querySelectorAll('.d-md-none .page').forEach(p => p.classList.remove('active'));
    const el = document.getElementById('page-' + name);
    if (el) el.classList.add('active');
    if (name === 'antrian-buyer') renderQueueBuyer();
}

// ── Desktop tab / panel ───────────────────────────────────────────────────────
function desktopTab(tab) {
    document.getElementById('dt-pane-menu').style.display = tab === 'menu' ? '' : 'none';
    document.getElementById('dt-pane-antrian').style.display = tab === 'antrian' ? '' : 'none';
    document.getElementById('dt-menu').classList.toggle('active', tab === 'menu');
    document.getElementById('dt-antrian').classList.toggle('active', tab === 'antrian');
    if (tab === 'antrian') renderQueueDesktop();
}

function showDesktopPanel(panel) {
    document.getElementById('rp-order').style.display = panel === 'order' ? '' : 'none';
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 2500);
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function menuImgHtml(m, cls = 'menu-img') {
    if (m.foto) {
        return `<div class="${cls}" style="position:relative;overflow:hidden;background:var(--surface);">
            <img src="${m.foto}"
                 alt="${m.nama}"
                 referrerpolicy="no-referrer"
                 style="width:100%;height:100%;object-fit:cover;display:block;transition:opacity .3s;"
                 onload="this.style.opacity=1"
                 onerror="this.style.display='none';this.parentElement.insertAdjacentHTML('beforeend','<span style=\\'font-size:44px;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)\\'>${m.emoji}</span>')">
        </div>`;
    }
    return `<div class="${cls}"><span style="font-size:44px">${m.emoji}</span></div>`;
}

function thumbHtml(item) {
    const style = `width:56px;height:56px;border-radius:12px;flex-shrink:0;`;
    if (item.foto) {
        return `<div style="${style}background:var(--surface);overflow:hidden;border:1px solid var(--border-color);">
            <img src="${item.foto}"
                 alt="${item.nama}"
                 referrerpolicy="no-referrer"
                 style="width:100%;height:100%;object-fit:cover;display:block;"
                 onerror="this.style.display='none';this.parentElement.insertAdjacentHTML('beforeend','<span style=\\'font-size:28px;display:flex;align-items:center;justify-content:center;height:100%;\\'>${item.emoji}</span>')">
        </div>`;
    }
    return `<div style="${style}background:var(--surface);border:1px solid var(--border-color);display:flex;align-items:center;justify-content:center;font-size:28px;">${item.emoji}</div>`;
}

// ── Menu Render ───────────────────────────────────────────────────────────────
function menuCardHtml(m, suffix) {
    const qty_now = qty[m.id] || 0;
    const selected = qty_now > 0;
    return `
    <div class="col-6">
      <div class="menu-card${selected ? ' menu-card-selected' : ''}">
        ${menuImgHtml(m, 'menu-img')}
        <div class="p-2 text-center">
          <div class="fw-bold small" style="color:var(--ink);line-height:1.3">${m.nama}</div>
          <div class="small fw-bold my-1" style="color:var(--accent)">${fRp(m.harga)}</div>
          ${m.deskripsi ? `<div class="menu-desc">${m.deskripsi}</div>` : ''}
          <div class="d-flex align-items-center justify-content-center gap-2 mt-2">
            <button class="qty-btn" onclick="changeQty(${m.id}, -1, '${suffix}')">−</button>
            <span class="fw-bold small" id="qty-${m.id}-${suffix}" style="min-width:18px">${qty_now}</span>
            <button class="qty-btn plus" onclick="changeQty(${m.id}, 1, '${suffix}')">+</button>
          </div>
        </div>
        ${selected ? `<div class="selected-badge">${qty_now}</div>` : ''}
      </div>
    </div>`;
}

function renderMenu() {
    const mobGrid = document.getElementById('menu-grid-mob');
    const deskGrid = document.getElementById('menu-grid-desk');
    if (mobGrid) mobGrid.innerHTML = menuData.map(m => menuCardHtml(m, 'mob')).join('');
    if (deskGrid) deskGrid.innerHTML = menuData.map(m => menuCardHtml(m, 'desk')).join('');
    updateOrderBar('mob');
    updateOrderBar('desk');
}

function changeQty(id, delta, suffix) {
    qty[id] = Math.max(0, (qty[id] || 0) + delta);
    ['mob', 'desk'].forEach(s => {
        const el = document.getElementById(`qty-${id}-${s}`);
        if (el) el.textContent = qty[id];
    });
    updateOrderBar(suffix);
    if (!isMobile()) updateDesktopOrderSummary();
}

function updateOrderBar(suffix) {
    let total = 0, count = 0;
    menuData.forEach(m => { total += (qty[m.id] || 0) * m.harga; count += (qty[m.id] || 0); });

    setEl(`total-display-${suffix}`, e => e.textContent = fRp(total));
    setEl(`qty-display-${suffix}`, e => e.textContent = count + ' item');
    setEl(`btn-pesan-${suffix}`, e => e.disabled = count === 0);
}

function updateDesktopOrderSummary() {
    const items = menuData.filter(m => qty[m.id] > 0);
    const total = menuData.reduce((s, m) => s + (qty[m.id] || 0) * m.harga, 0);
    const count = menuData.reduce((s, m) => s + (qty[m.id] || 0), 0);

    const container = document.getElementById('order-items-desk');
    if (!container) return;

    if (items.length === 0) {
        container.innerHTML = `<div class="empty-cart"><div class="icon">🍽️</div><span>Belum ada item dipilih</span></div>`;
    } else {
        container.innerHTML = items.map(m => `
        <div class="order-item-row">
          <div class="d-flex align-items-center gap-2">
            ${thumbHtml({ nama: m.nama, emoji: m.emoji, foto: m.foto })}
            <div>
              <div class="fw-bold" style="font-size:13px">${m.nama}</div>
              <div style="font-size:11px;color:var(--ink-soft)">x${qty[m.id]}</div>
            </div>
          </div>
          <span style="color:var(--accent);font-weight:600;font-size:13px">${fRp(m.harga * qty[m.id])}</span>
        </div>`).join('');
    }

    setEl('total-display-desk', e => e.textContent = fRp(total));
    setEl('qty-display-desk', e => e.textContent = count + ' item');
    setEl('btn-pesan-desk', e => e.disabled = count === 0);
}

// ── Submit Order ──────────────────────────────────────────────────────────────
async function submitOrder(suffix) {
    const namaEl = document.getElementById(suffix === 'mob' ? 'input-nama-mob' : 'input-nama-desk');
    const nama = namaEl ? namaEl.value.trim() : '';
    if (!nama) return showToast('⚠️ Masukkan namamu dulu!');

    // Mengambil nilai opsi tambahan baru (sambal dan bungkus)
    const sambalEl = document.getElementById(`select-sambal-${suffix}`);
    const bungkusEl = document.getElementById(`select-bungkus-${suffix}`);
    const sambal = sambalEl ? sambalEl.value : 'Sambal Bawang';
    const bungkus = bungkusEl ? bungkusEl.value : 'Makan di sini';

    const items = menuData.filter(m => qty[m.id] > 0).map(m => ({ nama: m.nama, qty: qty[m.id], emoji: m.emoji, foto: m.foto || '' }));
    const total = menuData.reduce((s, m) => s + (qty[m.id] || 0) * m.harga, 0);

    const btnId = `btn-pesan-${suffix}`;
    setEl(btnId, e => { e.disabled = true; e.textContent = 'Mengirim…'; });

    try {
        const res = await fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'add_order', nama, sambal, bungkus, items, total })
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.msg);

        myOrderNo = data.no; myNama = nama;
        sessionStorage.setItem('wk_my_no', myOrderNo);
        sessionStorage.setItem('wk_my_nama', myNama);
        qty = {}; if (namaEl) namaEl.value = '';
        renderMenu();
        await fetchAntrian();

        if (suffix === 'mob') showPage('antrian-buyer');
        else {
            updateDesktopOrderSummary();
            desktopTab('antrian');
            showToast('✅ Pesanan masuk antrian!');
        }
    } catch {
        showToast('❌ Gagal kirim. Cek koneksi server.');
        setEl(btnId, e => { e.disabled = false; e.textContent = 'PESAN'; });
    }
}

// ── Queue Buyer (mobile) ──────────────────────────────────────────────────────
function renderQueueBuyer() {
    const antrian = window._antrian || [];

    setEl('my-antrian-num', e => {
        e.textContent = myOrderNo || '—';
        if (myOrderNo) { e.style.background = 'var(--accent)'; e.style.color = '#fff'; e.style.borderColor = 'var(--accent)'; }
    });
    setEl('my-nama-display', e => e.textContent = myNama || '—');

    const myOrder = antrian.find(o => o.no === myOrderNo);
    setEl('my-order-status', e => {
        if (!myOrder) { e.innerHTML = ''; return; }
        e.innerHTML = myOrder.status === 'siap'
            ? `<div class="alert-siap">✅ Pesananmu <strong>SIAP</strong> diambil!</div>`
            : `<div class="alert-dimasak">🔥 Pesananmu sedang <strong>dimasak</strong>…</div>`;
    });

    const d = antrian.filter(o => o.status === 'dimasak').length;
    const s = antrian.filter(o => o.status === 'siap').length;
    setEl('stat-dimasak', e => e.textContent = d);
    setEl('stat-siap', e => e.textContent = s);

    setEl('queue-list-buyer', e => {
        e.innerHTML = antrian.length ? antrian.map(o => `
        <div class="queue-item ${o.status === 'siap' ? 'ready' : ''}">
          <div class="queue-num ${o.no === myOrderNo ? 'my-num' : ''}">${o.no}</div>
          <div class="flex-grow-1">
            <div class="fw-bold small">${o.nama}</div>
            <div class="mt-1" style="font-size:11px;">
              <span class="badge bg-secondary text-white">${o.bungkus || 'Makan di sini'}</span>
              <span class="badge bg-danger text-white">${o.sambal || 'Sambal Bawang'}</span>
            </div>
            <div class="d-flex gap-1 mt-2 flex-wrap">
              ${o.items.map(i => `
              <div style="display:flex;align-items:center;gap:4px;">
                ${thumbHtml({ ...i, foto: i.foto || '' })}
              </div>`).join('')}
            </div>
          </div>
          <span class="${o.status === 'siap' ? 'badge-siap' : 'badge-dimasak'}">${o.status === 'siap' ? '✓ Siap' : '🔥 Dimasak'}</span>
        </div>`).join('')
            : `<p class="text-center py-4" style="color:var(--ink-soft);font-size:14px">Belum ada antrian aktif.</p>`;
    });
}

// ── Queue Desktop ─────────────────────────────────────────────────────────────
function renderQueueDesktop() {
    const antrian = window._antrian || [];
    const d = antrian.filter(o => o.status === 'dimasak').length;
    const s = antrian.filter(o => o.status === 'siap').length;

    setEl('stat-dimasak-desk', e => e.textContent = d);
    setEl('stat-siap-desk', e => e.textContent = s);

    setEl('queue-list-desk', e => {
        e.innerHTML = antrian.length ? antrian.map(o => `
        <div class="queue-item ${o.status === 'siap' ? 'ready' : ''}">
          <div class="queue-num ${o.no === myOrderNo ? 'my-num' : ''}">${o.no}</div>
          <div class="flex-grow-1">
            <div class="fw-bold small">${o.nama}</div>
            <div class="mt-1 mb-2" style="font-size:11px;">
              <span class="badge bg-secondary text-white">${o.bungkus || 'Makan di sini'}</span>
              <span class="badge bg-danger text-white">${o.sambal || 'Sambal Bawang'}</span>
            </div>
            <div class="d-flex gap-2 flex-wrap">
              ${o.items.map(i => `
              <div style="display:flex;align-items:center;gap:6px;">
                ${thumbHtml({ ...i, foto: i.foto || '' })}
                <div style="font-size:11px;color:var(--ink-soft)">
                  <div style="font-weight:500;color:var(--ink)">${i.nama}</div>
                  <div>x${i.qty}</div>
                </div>
              </div>`).join('')}
            </div>
          </div>
          <div class="text-end" style="flex-shrink:0">
            <span class="${o.status === 'siap' ? 'badge-siap' : 'badge-dimasak'}">${o.status === 'siap' ? '✓ Siap' : '🔥 Dimasak'}</span>
            <div style="font-size:11px;color:var(--ink-soft);margin-top:4px">${fRp(o.total)}</div>
          </div>
        </div>`).join('')
            : `<p class="text-center py-5" style="color:var(--ink-soft)">Belum ada antrian aktif.</p>`;
    });
}

// ── QR Code ───────────────────────────────────────────────────────────────────
function renderQR(target) {
    // Fungsi dikosongkan karena fitur QR Code telah dihapus dari index.html
    return;
}

document.addEventListener('DOMContentLoaded', init);