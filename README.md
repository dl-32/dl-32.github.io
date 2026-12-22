# Quest Tracker — Rutinitas, Poin, & Keuangan

Aplikasi web pribadi bergaya *quest/gamification* untuk mencatat **rutinitas harian**, **pekerjaan**, **hadiah**, serta **arus kas (pemasukan & pengeluaran)** secara praktis. Dirancang dengan tampilan gelap (*dark mode*), responsif untuk layar *smartphone* maupun *desktop*, serta berjalan penuh di sisi klien (*client-side*) menggunakan `localStorage` dan file master `data-demo.json`.

**Live Demo:** <https://dl-32.github.io/>

---

## ✨ Fitur Utama

* **Dashboard Profil & Grafik Interaktif**
  * Menampilkan ringkasan **Saldo Uang** dan **Total Poin** terkini.
  * Grafik SVG dinamis dengan penyesuaian skala vertikal otomatis (*dynamic scaling*) dan garis bantu putus-putus.
  * **4 Mode Grafik:** `Total` (saldo kumulatif berjalan), `Selisih` (netto masuk − keluar), `Masuk`, dan `Keluar`.
  * **3 Rentang Waktu:** `1 Minggu` (Senin–Minggu), `1 Bulan` (tanggal 1–akhir bulan), dan `1 Tahun` (Jan–Des per bulan).
* **Tab Tugas Harian**
  * **Rutinitas Harian:** tugas sekali sehari dengan kotak centang otomatis (poin bertambah/ditarik saat dicentang/batal centang).
  * **Pekerjaan Harian:** tugas berulang harian dengan tombol **`+`** dan **`−`** per klik.
  * **Hadiah:** penukaran poin atau uang untuk *reward* pribadi.
  * Mendukung tambah, edit, dan hapus item langsung dari antarmuka.
* **Tab Poin & Uang**
  * Pencatatan manual gabungan (`combinedLogs`) untuk pemasukan/pengeluaran uang dan penambahan/pengurangan poin hari ini.
  * Mendukung edit dan hapus catatan hari ini dengan sinkronisasi otomatis ke saldo dan grafik.
* **Tab Riwayat**
  * Filter tampilan **`Aktivitas`** (daftar transaksi) dan **`Rekap Nilai`** (total masuk & keluar).
  * Filter periode: `1 Minggu`, `1 Bulan`, `1 Tahun` (dikelompokkan per bulan), dan `Pilih Tanggal` (rentang kustom).
* **Manajemen Data (`localStorage` + JSON)**
  * Pemuatan awal otomatis dari `./data-demo.json`.
  * Penyimpanan lokal otomatis di browser (`quest_tracker_state_v1`).
  * Fitur **Export JSON** dan **Import JSON** untuk cadangan (*backup*) dan pemulihan data lintas perangkat.

---

## 📂 Struktur Proyek

```text
dl-32.github.io/
├── index.html
├── data-demo.json
├── README.md
├── image/
│   └── quest-tracker-32x32.png
├── css/
│   └── main.css
├── scss/
│   └── main.scss
└── js/
    ├── app.js
    ├── chart.js
    ├── history.js
    ├── storage.js
    ├── tracker.js
    └── ui.js
```

---

## 🚀 Cara Menjalankan Secara Lokal

Karena aplikasi membaca `./data-demo.json` menggunakan `fetch()`, jalankan melalui *local web server* (jangan membuka `index.html` secara langsung lewat protokol `file://`):

1. Buka folder proyek di **VS Code**.
2. Jalankan ekstensi **Live Server** (klik kanan `index.html` → *Open with Live Server*).
3. Atau gunakan Python di terminal:

   ```bash
   python -m http.server 8000
   ```

   Lalu buka `http://localhost:8000` di browser.

---

## 🔄 Memperbarui `data-demo.json` di GitHub Pages

Aplikasi menyimpan perubahan di `localStorage` browser setelah pemuatan pertama. Jika Anda memperbarui file `data-demo.json` langsung di repositori GitHub:

1. Buka <https://dl-32.github.io/>.
2. Gunakan tombol **Import JSON** untuk memuat file `data-demo.json` terbaru, **atau**
3. Hapus *key* `quest_tracker_state_v1` pada `localStorage` (melalui DevTools → *Application* → *Local Storage*) lalu *refresh* halaman agar aplikasi memuat ulang dari `./data-demo.json`.

---

## 🛠️ Teknologi

* HTML5 & CSS3 (SCSS)
* Vanilla JavaScript (ES Modules)
* SVG Charts (tanpa pustaka eksternal)
* Web Storage API (`localStorage`)
* GitHub Pages