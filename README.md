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

