# Product Requirements Document (PRD)
## **Coffee Space POS** — Sistem Kasir & Operasional Kedai Kopi

| Informasi Dokumen | Detail |
| :--- | :--- |
| **Nama Produk** | Coffee Space POS |
| **Versi Dokumen** | 1.0 (Production Standard) |
| **Target Platform** | Web Application (Desktop, Tablet/iPad POS, Mobile) |
| **Tech Stack** | HTML5, Tailwind CSS, Vanilla JavaScript (ES6+), LocalStorage / IndexedDB |
| **Status** | Siap Pengembangan |

---

## 1. Ringkasan Eksekutif & Tujuan Produk
**Coffee Space POS** adalah aplikasi kasir berbasis web yang dirancang khusus untuk operasional kedai kopi modern (*specialty coffee shop* hingga *grab-and-go cafe*). Sistem ini bertujuan mempercepat proses pencatatan pesanan (*order taking*), meminimalkan kesalahan varian minuman oleh barista, mengelola arus kas harian secara akurat, serta memberikan pengalaman antarmuka yang bersih, manusiawi, dan bebas dari kesan "template generik".

### Sasaran Utama:
1. **Kecepatan Transaksi:** Kasir dapat menyelesaikan satu pesanan standar dalam waktu kurang dari 15 detik.
2. **Akurasi Barista:** Pencatatan detail *modifier* (suhu, ukuran, jenis susu, tingkat gula) secara eksplisit pada layar dan struk.
3. **Fleksibilitas Perangkat:** Tampilan adaptif yang nyaman digunakan di layar monitor kasir (Desktop), tablet di meja bar (iPad/Android Tab), maupun ponsel pintar saat kondisi *mobile cashier*.

---

## 2. Identitas Visual & Prinsip UI/UX (*Modern, Clean & Authentic*)

Untuk menghindari tampilan kaku atau terlalu terkesan buatan AI (*over-decorated gradients, neon glow, atau elemen dekoratif berlebihan*), antarmuka **Coffee Space POS** mengadopsi pendekatan **Warm Editorial & Tactile Minimalism** dengan hierarki tipografi yang tegas dan ruang bernapas (*whitespace*) yang proporsional.

### 2.1 Palet Warna Resmi
Mengacu pada palet warna referensi bertema *Earth & Roasted Coffee*:

| Token Warna | Kode HEX | Peran & Penggunaan dalam UI |
| :--- | :--- | :--- |
| **Roast Espresso** | `#4A3A34` | Teks utama, header navigasi, tombol aksi primer (*Primary CTA*), dan ikon aktif. |
| **Mocha Bark** | `#77574A` | Teks sekunder, sub-judul, border aktif, dan aksen status terpilih. |
| **Caramel Crema** | `#A8836C` | Badge kategori, indikator *highlight*, dan elemen interaktif sekunder. |
| **Latte Sand** | `#D0AE92` | Garis pemisah (*divider*), border kartu produk, dan status *hover* halus. |
| **Oat Milk** | `#EBD7BE` | Latar belakang panel samping, pill filter tidak aktif, dan kontainer input. |
| **Steamed Foam** | `#F9F2E4` | Latar belakang utama kanvas aplikasi (*canvas background*) agar nyaman di mata kasir dalam shift panjang. |
| **Pure Paper** | `#FFFFFF` | Permukaan kartu menu (*surface card*) dan area struk digital untuk kontras baca optimal. |

### 2.2 Tipografi & Elemen Antarmuka
* **Font Utama (UI):** `Plus Jakarta Sans` atau `Inter` (bersih, geometris namun hangat, mudah dibaca pada ukuran kecil).
* **Font Struk & Angka:** `JetBrains Mono` atau `Tabular Lining Numbers` agar deretan harga dan nominal uang sejajar vertikal secara presisi.
* **Gaya Komponen:** Sudut membulat sedang (`rounded-xl` / `12px`), bayangan sangat tipis (`subtle elevation`), ikon garis bersih (*Phosphor Icons* / *Lucide*), serta menghindari ilustrasi kartun berlebihan.

---

## 3. Target Pengguna (*User Personas*)

1. **Kasir / Barista Depan:** Membutuhkan tombol besar yang mudah disentuh (*touch-friendly*), pencarian cepat, serta alur *checkout* tanpa banyak langkah.
2. **Manajer / Pemilik Kedai:** Membutuhkan fitur manajemen menu (ubah harga, tandai stok habis), laporan ringkasan penjualan harian, serta pencatatan buka/tutup kas (*shift management*).

---

## 4. Spesifikasi Fitur Lengkap (Standar POS Kasir Profesional)

### 4.1 Manajemen Shift & Kasir (*Cash Drawer Management*)
* **Buka Kasir (Open Shift):** Input modal awal uang tunai di laci kasir (*starting cash*) dan nama kasir yang bertugas sebelum memulai transaksi.
* **Kas Masuk / Keluar (*Petty Cash*):** Pencatatan pengeluaran operasional kecil dari laci (misal: beli es batu darurat, susu tambahan) agar selisih kas tercatat.
* **Tutup Kasir (Close Shift / Z-Report):** Rekapitulasi otomatis total penjualan Tunai vs Non-Tunai, perbandingan uang fisik di laci dengan sistem, serta pencetakan laporan tutup shift.

### 4.2 Katalog Menu & Pencarian Cerdas
* **Filter Kategori Dinamis:** *All Menu, Signature Coffee, Espresso Based, Manual Brew, Non-Coffee, Pastry & Bites*.
* **Pencarian Instan (*Live Search*):** Pencarian berdasarkan nama menu atau singkatan (misal: ketik `"kopsus"` memunculkan *"Kopi Susu Gula Aren"*).
* **Indikator Ketersediaan Stok (*Out of Stock Toggle*):** Kasir dapat menandai item yang habis (*Sold Out*) langsung dari katalog sehingga tidak bisa dipesan pelanggan.

### 4.3 Kustomisasi Pesanan (*Coffee Modifiers & Add-ons*)
Saat item minuman dipilih, muncul modal/drawer kustomisasi standar kedai kopi:
* **Penyajian:** *Hot* / *Iced*.
* **Ukuran Gelas (*Size*):** *Regular* (+Rp 0) / *Large* (+Rp 4.000).
* **Pilihan Susu (*Milk Option*):** *Fresh Milk* (Default), *Oat Milk* (+Rp 6.000), *Soy Milk* (+Rp 5.000).
* **Tingkat Gula (*Sugar Level*):** *Normal (100%)*, *Less Sugar (70%)*, *Half Sugar (50%)*, *No Sugar (0%)*.
* **Tingkat Es (*Ice Level* - khusus Iced):** *Normal Ice*, *Less Ice*, *Extra Ice*.
* **Extra Add-ons:** *Extra Espresso Shot* (+Rp 5.000), *Caramel Drizzle* (+Rp 3.000), *Ice Cream Scoop* (+Rp 7.000).
* **Catatan Barista:** Kolom teks bebas (misal: *"Pisah gula aren"*, *"Hangatkan croissant"*).

### 4.4 Keranjang Pesanan & Manajemen Meja (*Order & Table Management*)
* **Tipe Pesanan:** *Dine-In* (wajib pilih/isi nomor meja), *Takeaway* (isi nama pelanggan untuk dipanggil), dan *Online Delivery* (GoFood/GrabFood/ShopeeFood).
* **Simpan Pesanan / Open Bill (*Hold Order*):** Kemampuan menyimpan pesanan pelanggan yang belum bayar (misal: pelanggan masih duduk dan ingin tambah pesanan nanti) tanpa mengganggu antrean kasir berikutnya.
* **Diskon & Promo:** Penerapan diskon per item maupun diskon total transaksi (persentase `%` atau nominal `Rp`, misal: *Member Discount 10%*).
* **Pajak & Biaya Layanan:** Kalkulasi otomatis **PB1 (10%)** dan *Service Charge* (opsional, dapat diaktifkan/nonaktifkan di pengaturan).

### 4.5 Sistem Pembayaran (*Multi-Payment Checkout*)
* **Tunai (Cash):**
  * Input nominal manual + tombol nominal cepat (*Uang Pas, Rp 20.000, Rp 50.000, Rp 100.000*).
  * Kalkulasi otomatis kembalian dengan indikator warna jelas jika uang kurang.
* **QRIS Dinamis / Statis:** Menampilkan kode QR siap pindai beserta nominal tagihan akhir.
* **Kartu Debit / Kredit & E-Wallet:** Pencatatan metode EDC beserta input opsional *Approval Code / Reference Number*.
* **Split Bill (Pisah Pembayaran):** Opsi membagi pembayaran dalam satu struk menggunakan dua metode berbeda (misal: sebagian Tunai, sisanya QRIS).

### 4.6 Struk Digital & Cetak Thermal (*Receipt & Kitchen Ticket*)
* **Struk Pelanggan (*Customer Receipt*):** Format ukuran kertas thermal `58mm` dan `80mm` berisi logo **Coffee Space**, nomor invoice, waktu transaksi, nama kasir, rincian item beserta *modifier*, subtotal, pajak, total, metode bayar, kembalian, serta info WiFi kedai.
* **Struk Dapur / Barista (*Checker / Kitchen Ticket*):** Opsi mencetak tiket khusus bar dengan ukuran font *modifier* yang diperbesar agar barista tidak salah meracik.
* **Cetak Ulang Struk (*Reprint*):** Akses cetak ulang dari menu Riwayat Transaksi.

### 4.7 Riwayat Transaksi & Laporan Penjualan
* **Filter Riwayat:** Berdasarkan tanggal, metode pembayaran, atau nomor invoice.
* **Pembatalan Transaksi (*Void / Refund*):** Fitur pembatalan transaksi dengan alasan wajib (misal: salah input kasir) yang tercatat dalam log audit.
* **Ringkasan Analitik Harian:** Total omzet kotor, omzet bersih, total transaksi, rata-rata nilai pesanan (*Average Order Value*), dan **Top 5 Menu Terlaris**.
* **Ekspor Data:** Unduh laporan penjualan harian ke format `.CSV` / Excel.

### 4.8 Manajemen Katalog Produk (CRUD Menu)
* Tambah menu baru, ubah harga/nama/kategori, atur harga varian *add-ons*, hapus menu, serta fitur *Backup & Restore* data JSON agar aman saat berpindah perangkat.

---

## 5. Spesifikasi Desain Responsif (*Cross-Device Adaptability*)

| Breakpoint Perangkat | Resolusi Layar | Tata Letak (*Layout Behavior*) |
| :--- | :--- | :--- |
| **Desktop / POS Monitor** | `≥ 1024px` (`lg`, `xl`) | **Split-Screen Tetap:** Area katalog menu di kiri (grid 3–4 kolom) dan panel keranjang pesanan permanen di kanan (`width: 400px–440px`). |
| **Tablet / iPad Landscape** | `768px – 1023px` (`md`) | **Split-Screen Kompak:** Grid menu 2–3 kolom dengan tombol sentuh diperbesar (`min-height: 48px`) untuk kenyamanan jari barista. |
| **Mobile / Smartphone** | `< 768px` (`sm`, `xs`) | **Single-Column + Bottom Drawer:** Katalog menu 2 kolom penuh. Keranjang diakses melalui *Floating Bottom Bar* yang memunculkan *Slide-Up Drawer* saat diketuk. |

### Standar Kenyamanan Pengguna (*User-Friendly Ergonomics*):
* **Touch Target Size:** Seluruh tombol interaktif memiliki area sentuh minimal `44px x 44px` agar tidak salah tekan saat jam sibuk (*rush hour*).
* **Keyboard Shortcuts (Desktop):** `F2` untuk fokus ke kolom pencarian, `Esc` untuk menutup modal, dan `Enter` untuk konfirmasi pembayaran.
* **Zero-Reload Experience:** Seluruh perpindahan kategori, penambahan keranjang, hingga cetak struk berjalan instan tanpa *reload* halaman.

---

## 6. Arsitektur Data & Penyimpanan (`LocalStorage` Schema)

Untuk prototipe maupun penggunaan *standalone* tanpa server eksternal, data disimpan secara persisten di browser dengan struktur berikut:

1. `coffeespace_menus`: Array objek menu (`id`, `name`, `category`, `basePrice`, `isDrink`, `isAvailable`).
2. `coffeespace_addons`: Konfigurasi opsi susu, ukuran, dan tambahan beserta selisih harganya.
3. `coffeespace_transactions`: Array riwayat transaksi lengkap beserta status (`completed` / `voided`).
4. `coffeespace_held_orders`: Array pesanan yang sedang disimpan sementara (*Open Bill*).
5. `coffeespace_shift`: Data sesi kasir aktif (`cashierName`, `openedAt`, `startingCash`, `pettyCashLogs`).

---

## 7. Rencana Pengembangan & Tahapan Implementasi

* **Fase 1 (Core POS & UI System):** Penerapan desain palet warna `#4A3A34`–`#F9F2E4`, katalog menu responsif, modal *coffee modifiers*, keranjang aktif, perhitungan pajak/diskon, serta pembayaran multi-metode + cetak struk thermal.
* **Fase 2 (Operasional Lanjutan):** Penambahan fitur *Hold Order (Open Bill)*, manajemen shift kasir (*Buka/Tutup Kasir*), status *Sold Out* per menu, dan *Split Bill*.
* **Fase 3 (Analitik & Ekspor):** Halaman laporan produk terlaris dan fitur ekspor laporan penjualan harian ke CSV.