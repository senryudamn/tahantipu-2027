# TahanTipu 2027 — Meja Forensik Anti-Scam & Prank Digital

**Live Demo:** https://senryudamn.github.io/tahantipu-2027/  
**Repository:** https://github.com/senryudamn/tahantipu-2027

Game web interaktif untuk **OC Koding — dari 0 jadi 1 karya (Mini Challenge Tahun Baru 2027)** yang mengajak pemain duduk langsung di meja forensik 3D guna memeriksa penipuan `.apk`, PDF berskrip/berlink, tautan phishing, stiker QRIS palsu, hingga **jebakan stiker WhatsApp bersuara dari teman iseng**.

![TahanTipu 2027 — Meja Forensik 3D dan Stasiun Layar HP](./assets/preview-desktop.png)

## Ringkasan Karya

- **Masalah:** Banyak pengguna HP di Indonesia (pelajar, mahasiswa, hingga keluarga) masih terkecoh file `.apk` kurir palsu, domain *typosquatting*, penipuan OTP berkedok panitia hadiah, tempelan stiker QRIS palsu, serta **jebakan stiker/voice note meme 100 dB dari teman iseng** saat berada di ruang kelas, kafe sunyi, atau rapat.
- **Suasana & Gameplay *Night-Shift* ala FNAF:**
  - **CRT Boot Sequence:** Layar *boot* terminal pengawas & kalibrasi VU Meter sebelum masuk ke pos jaga malam.
  - **Ruang 3D *Night-Shift* Atmosferik:** Jendela tirai cahaya bulan, monitor CRT tambahan, jam dinding `12:00 AM–06:00 AM`, kipas meja berputar & osilasi, lampu kerja `[L]`, dan lampu suar darurat merah saat ada serangan aktif.
  - **Manajemen Daya Pos & Serangan Aktif:** Pantau **Daya Pos (`100%`)**, hemat baterai lewat saklar lampu/perangkat, dan tangkal panggilan spoof penipu maupun bom stiker 100 dB teman iseng (`[B]`) — atau aktifkan `MODE SANTAI` kapan saja.
- **Variasi Interaksi Chat Unik (Penipu vs Teman Iseng vs Kontak Resmi):** Di stasiun **② Layar HP**, pemain bisa menolak panggilan spoof/membungkam notifikasi lalu memancing balasan lewat 2 pilihan tanya-jawab cepat untuk membedakan kepanikan penipu dari lelucon teman iseng.
- **Alur Meja Kerja 4 Stasiun (20 Kasus & Kasus Metode Ganda):**
  1. **① Laptop Bedah File & Forensik Berita (`TAHANTIPU-LAB OS`)** — Membaca *magic bytes* `.apk`/`.pdf` serta menyediakan **3-Mode Scanner Berita** (`Normal`, `X-Ray Timpaan ELA Slider`, `Detektor AI Hive/TruthScan`) (*keyboard shortcut*: `[1]`).
  2. **② Layar HP Target** — Antarmuka chat WhatsApp di dalam bodi ponsel untuk memeriksa konteks ruangan, pengirim, forward berita, dan stiker meme bersuara (`[2]`).
  3. **③ Monitor X-Ray Link, QRIS & Cek Fakta (`X-RAY OPTICS P27`)** — Dekode URL tujuan asli, umur domain, pencocokan merchant QRIS, dan verifikasi indeks portal berita/CekFakta (`[3]`).
  4. **④ Rak Audio PVM & Meteran Harga Diri (`VU Meter`)** — Atur kenop volume speaker (`<= 20%`) atau colok Earphone (`[H]`) sebelum menguji audio meme agar **Harga Diri** tidak anjlok (`[4]`).
- **5 Kasus Forensik Berita & Visual Nyata (`KASUS #16`–`#20`):** Membedakan **Buatan AI** (*Mayjen Fuad AI*, *Deepfake Sri Mulyani*), **Timpaan / Suntingan** (*Kartu Berita Reza Auditore Thempa.com*), dan **Berita Asli Terverifikasi** (*Serpihan Roket 9m Kalteng*, *Kucing Emas Kebun Teh Solok*) merujuk liputan & klarifikasi `Kompas.com`.
- **Stempel & Rapor Ketahanan Digital:** Kasus bertanda `METODE GANDA` mengunci papan klip keputusan hingga semua stasiun wajib selesai diperiksa. Di akhir permainan, pemain mendapat sertifikat nilai serta **Kartu Rapor (.PNG)** yang bisa diunduh.

## Menjalankan Secara Lokal

Prasyarat: Node.js 20+ dan npm.

```powershell
cd app
npm install
npm test
npm run dev
```

Untuk memeriksa build dengan subpath GitHub Pages (`/tahantipu-2027/`):

```powershell
cd app
$env:GITHUB_PAGES="true"; npm run build
```

## Struktur Proyek

```text
tahantipu-2027/
├── .github/workflows/deploy.yml   # GitHub Actions CI + GitHub Pages deploy
├── app/                           # Aplikasi Vite + React 19 + TypeScript + Three.js
│   ├── public/stickers/           # Stiker meme & segel SVG lokal
│   ├── src/
│   │   ├── components/
│   │   │   ├── DeskScene3D.tsx    # Meja kerja 3D interaktif + kursi bergeser per stasiun
│   │   │   ├── VuMeter.tsx        # Jarum analog VU Harga Diri + LED Peak
│   │   │   ├── ReportCard.tsx     # Rapor akhir & ekspor Canvas PNG
│   │   │   ├── reactbits/         # 9 komponen taktil dari React Bits (TS-CSS)
│   │   │   └── stations/          # 4 hardware stasiun (Laptop, HP, Monitor, Rak PVM)
│   │   ├── data/cases.ts          # 15 skenario kasus edukasi digital Indonesia
│   │   └── utils/                 # Audio Web Audio API + mesin evaluasi & unit test
├── design-kit/                    # Aset SVG modular & design-board preview
├── assets/                        # Pratinjau visual README
├── DESIGN.md                      # Dokumentasi sistem desain & token
└── README.md
```

## Ketergantungan Jaringan & Teknologi

- Seluruh logika, efek suara (Web Audio API), rendering 3D (Three.js), dan ekspor rapor PNG berjalan **100% di browser (*client-side*) tanpa API key maupun backend**.
- Koneksi eksternal hanya digunakan untuk memuat tipografi dari Google Fonts saat online (dengan fallback sistem bila offline).
- Dibangun menggunakan React 19, Vite 6, TypeScript 5, Vitest, Motion (`motion/react`), Three.js (`three`), dan komponen dari [React Bits](https://reactbits.dev/).

## Catatan Akses & Lisensi

Repositori ini dipublikasikan untuk partisipasi dan pratinjau publik pada event **OC Koding — dari 0 jadi 1 karya**. Hak penggunaan ulang secara komersial tidak diberikan secara eksplisit karena belum menyertakan file lisensi terpisah.
