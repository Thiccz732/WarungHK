# WarungKu — Panduan Setup

## 📁 Struktur File
```
warungku/
├── index.html       ← Halaman customer (pesan menu)
├── admin.html       ← Panel admin (kelola antrian)
├── app.js           ← Logic customer
├── admin.js         ← Logic admin
├── style.css        ← Desain (palet baru)
├── menu.json        ← Daftar menu (edit sesuai warung)
├── antrian.json     ← Database antrian (otomatis dibuat)
├── save_order.php   ← API: simpan/update pesanan
└── get_antrian.php  ← API: ambil data antrian (polling)
```

---

## 🚀 Cara Menjalankan (XAMPP)

### 1. Install XAMPP
Download di: https://www.apachefriends.org/

### 2. Taruh file di htdocs
Copy seluruh folder `warungku/` ke:
```
C:\xampp\htdocs\warungku\
```

### 3. Jalankan Apache
Buka XAMPP Control Panel → klik **Start** di baris Apache.

### 4. Cari IP laptop kamu
Buka Command Prompt, ketik:
```
ipconfig
```
Catat **IPv4 Address** (contoh: `192.168.1.5`)

### 5. Akses dari browser/HP
- **Customer (HP):** `http://192.168.1.5/warungku/index.html`
- **Admin (laptop):** `http://localhost/warungku/admin.html`

> ⚠️ Semua HP harus terhubung ke **WiFi yang sama** dengan laptop.

---

## 📱 QR Code

Di halaman customer, tekan tombol **QR** di navbar kanan atas.
QR akan otomatis generate URL sesuai alamat browser yang sedang dibuka.

**Tips:** Buka dulu dari HP customer (`http://192.168.1.5/warungku/index.html`),
baru tekan tombol QR — URL yang tergenerate sudah benar untuk discan HP lain.

---

## 🔐 Login Admin
- **ID:** `admin`
- **Password:** `1234`

Ganti di `admin.js` baris fungsi `doLogin()` jika perlu.

---

## 🎨 Ganti Warna
Edit file `style.css`, bagian `:root`:
```css
--accent: #E8521A;      /* warna utama (tombol, harga) */
--accent-gold: #F7C948; /* warna aksen emas */
--bg: #FFF5E9;          /* background halaman */
```

---

## 📋 Edit Menu
Edit file `menu.json`:
```json
[
  { "id": 1, "nama": "Nama Menu", "harga": 15000, "emoji": "🍛", "deskripsi": "Keterangan singkat" }
]
```

---

## ⚙️ Cara Kerja Polling
- Customer & admin **polling** ke `get_antrian.php` setiap **3 detik**
- Jika ada perubahan → UI diperbarui otomatis
- Semua data tersimpan di `antrian.json` di server (laptop)
- Tidak butuh internet — cukup jaringan WiFi lokal

---

## ❗ Troubleshooting

| Masalah | Solusi |
|---|---|
| HP tidak bisa akses | Cek firewall Windows, allow Apache |
| QR scan tapi tidak muncul | Pastikan buka dari IP, bukan `localhost` |
| Antrian tidak sync | Cek Apache sudah jalan di XAMPP |
| `antrian.json` permission error | Klik kanan folder → Properties → Security → beri write access |
