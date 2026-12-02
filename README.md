# Coffee Space POS — Sistem Kasir & Operasional Kedai Kopi

**Coffee Space POS** adalah aplikasi *Point of Sale* (POS) berbasis web modern untuk operasional kedai kopi (*specialty coffee shop* hingga *grab-and-go cafe*). Dirancang dengan pendekatan visual **Warm Editorial & Tactile Minimalism** agar nyaman di mata kasir pada shift panjang, responsif di berbagai ukuran layar (Desktop POS, Tablet Barista, dan Smartphone), serta berjalan cepat tanpa *reload* halaman.

---

## Fitur Utama

### 1. Manajemen Shift & Laci Kasir (*Cash Drawer*)
- **Buka Kasir (*Open Shift*):** Pencatatan nama kasir bertugas dan modal awal uang tunai di laci (*starting cash*).
- **Kas Masuk / Keluar (*Petty Cash*):** Pencatatan pengeluaran operasional kecil dari laci (misal pembelian es batu darurat atau susu tambahan).
- **Tutup Kasir & *Z-Report*:** Rekonsiliasi otomatis uang sistem (*expected cash*) vs uang fisik aktual (*actual cash*), rincian Tunai vs Non-Tunai, perhitungan selisih kas, serta cetak laporan tutup shift.

### 2. Katalog Menu & Pencarian Singkatan Cerdas
- **Filter Kategori Dinamis:** *All Menu, Signature Coffee, Espresso Based, Manual Brew, Non-Coffee, Pastry & Bites*.
- **Live Search & Singkatan:** Ketik nama atau singkatan kasir seperti `"kopsus"` untuk memunculkan *"Kopi Susu Gula Aren"*, `"v60"`, `"amer"`, atau `"crois"`.
- **One-Tap Stock Toggle:** Tandai item *Sold Out* / *Stok Ada* langsung dari kartu menu.

### 3. Kustomisasi Kopi (*Coffee Modifiers & Add-ons*)
- **Penyajian:** *Hot* / *Iced*
- **Ukuran Gelas:** *Regular* (+Rp 0) / *Large* (+Rp 4.000)
- **Pilihan Susu:** *Fresh Milk*, *Oat Milk* (+Rp 6.000), *Soy Milk* (+Rp 5.000)
- **Tingkat Gula:** *Normal (100%)*, *Less Sugar (70%)*, *Half Sugar (50%)*, *No Sugar (0%)*
- **Tingkat Es (khusus Iced):** *Normal Ice*, *Less Ice*, *Extra Ice*
- **Extra Add-ons:** *Extra Espresso Shot*, *Caramel Drizzle*, *Ice Cream Scoop* (dapat dikelola harganya)
- **Catatan Barista & Diskon per Item**

### 4. Manajemen Pesanan, Meja & *Multi-Payment*
- **Tipe Pesanan:** *Dine-In* (pilih nomor meja), *Takeaway* (nama panggil pelanggan), dan *Online Delivery* (*GoFood / GrabFood / ShopeeFood*).
- **Open Bill (*Hold Order*):** Simpan pesanan pelanggan sementara dan panggil kembali kapan saja.
- **Diskon, PB1 (10%) & Service Charge:** Diskon persen (`%`) atau nominal (`Rp`), kalkulasi otomatis pajak PB1 10% dan *Service Charge* opsional.
- **Multi-Payment & Split Bill:** Tunai (pecahan cepat + kalkulator kembalian), QRIS, Kartu EDC, E-Wallet, serta **Split Bill** (gabungan 2 metode pembayaran dalam satu transaksi).

### 5. Struk Thermal (`58mm` & `80mm`) + Tiket Barista
- **Struk Pelanggan:** Lengkap dengan rincian modifier, pajak, metode bayar, kembalian, dan info WiFi kedai.
- **Tiket Barista / *Checker*:** Ukuran huruf nama item dan modifier diperbesar agar akurat saat diracik di bar.

### 6. Riwayat, Analitik Harian, Ekspor CSV & CRUD Menu
- **Analitik Harian:** Omzet Kotor, Omzet Bersih (*Net Sales*), Total Transaksi, *Average Order Value (AOV)*, dan **Top 5 Menu Terlaris**.
- **Void dengan Log Audit:** Pembatalan transaksi dengan alasan wajib yang tersimpan di riwayat audit.
- **Ekspor `.CSV` (Excel)** serta **Backup & Restore `.JSON`**.

---

## Tech Stack & Penyimpanan Data

- **Frontend:** HTML5, Tailwind CSS v4, Vanilla JavaScript (ES6 Modules)
- **Bundler:** Vite (teroptimasi penuh untuk *static deployment* di Vercel)
- **Icons & Typography:** Custom SVG Brand Emblem, Lucide Icons, `DM Sans` (UI & Tabular Numbers), `IBM Plex Mono` (Struk Thermal)
- **LocalStorage Keys:**
  - `coffeespace_menus`
  - `coffeespace_addons`
  - `coffeespace_transactions`
  - `coffeespace_held_orders`
  - `coffeespace_shift`

---

## Shortcut Keyboard (Desktop POS)

| Tombol | Fungsi |
| :--- | :--- |
| `F2` | Fokus langsung ke kolom pencarian menu |
| `Esc` | Menutup modal aktif atau *drawer* keranjang |
| `Enter` | Konfirmasi selesaikan pembayaran saat modal *Checkout* terbuka |

---

## Struktur Proyek

```text
coffespace-pos/
├── public/
│   └── favicon.svg                 # Ikon aplikasi Coffee Space
├── src/
│   ├── data/
│   │   └── seed.js                 # Data awal katalog menu, add-ons, meja & pengaturan
│   ├── state/
│   │   └── store.js                # State management, LocalStorage schema & mesin harga
│   ├── styles/
│   │   └── main.css                # Palet warna resmi, utilitas & @media print thermal
│   ├── utils/
│   │   ├── helpers.js              # Format Rupiah, QRIS SVG generator, unduh CSV/JSON
│   │   └── icons.js                # Sistem ikon garis bersih (Lucide)
│   ├── views/
│   │   ├── posView.js              # Katalog menu responsif & panel keranjang
│   │   ├── modifierModal.js        # Modal kustomisasi minuman & catatan barista
│   │   ├── checkoutModal.js        # Pembayaran Tunai, QRIS, EDC, E-Wallet & Split Bill
│   │   ├── receiptModal.js         # Preview & cetak struk 58mm/80mm + tiket barista
│   │   ├── shiftModals.js          # Buka/tutup kasir, petty cash, Z-Report, Open Bill
│   │   ├── historyView.js          # Riwayat transaksi, analitik Top 5, Void & CSV
│   │   └── catalogAdminView.js     # CRUD menu, pengaturan harga varian & Backup JSON
│   └── main.js                     # Entry point SPA, event delegation & keyboard shortcuts
├── .gitignore                      # Konfigurasi file yang diabaikan Git
├── index.html                      # Shell HTML utama
├── LICENSE                         # Lisensi MIT
├── package.json                    # Dependensi & script build
├── product_requirements_document_coffee_space_pos.md
├── vercel.json                     # Konfigurasi deployment produksi Vercel
└── vite.config.js                  # Konfigurasi Vite + Tailwind CSS
```

---

## Cara Menjalankan di Lokal

```bash
# 1. Install dependensi
npm install

# 2. Jalankan server development
npm run dev

# 3. Build untuk produksi (menghasilkan folder dist/)
npm run build

# 4. Preview hasil build produksi
npm run preview
```

---

## Panduan Push ke GitHub & Deploy ke Vercel

### 1. Push ke GitHub
Buat repository baru (kosong) di GitHub, lalu jalankan perintah berikut di terminal folder proyek ini:

```bash
git add .
git commit -m "feat: initial release Coffee Space POS v1.0"
git branch -M main
git remote add origin https://github.com/alfdhzz/coffespace-pos.git
git push -u origin main
```

### 2. Deploy ke Vercel
1. Buka dashboard [Vercel](https://vercel.com/new) dan masuk menggunakan akun GitHub Anda.
2. Klik **Import** pada repository `coffespace-pos` yang baru di-*push*.
3. Vercel akan otomatis mendeteksi konfigurasi dari `vercel.json` dan `vite.config.js`:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Klik **Deploy** — aplikasi siap diakses secara online dalam hitungan detik, dan setiap *git push* berikutnya ke branch `main` akan ter-*deploy* otomatis.
