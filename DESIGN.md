# TahanTipu 2027 — Design Spec & Architecture

**Target Event:** OC Koding — *dari 0 jadi 1 karya* (Mini Challenge Tahun Baru 2027)  
**Deadline:** 4 Januari 2027, 23.59 WIB  
**Kategori / Format:** Web App Interaktif (Zero-Install, 100% Client-Side, Zero API Key)

---

## 1. Visual Direction: Tactile Forensic Zine + Analog VU Meter

Terinspirasi dari kurasi Pinterest (*detective desk dossier*, *risograph/die-cut warning stickers*, dan *analog backlit VU meters*) serta tersinkron dengan token di Figma (`HSqllcVkMe3U7G95QEgxy5`):

| Token | Hex | Peran |
| :--- | :--- | :--- |
| `surface/desk-walnut` | `#1B1D20` | Latar meja kerja gelap pembingkai area forensik |
| `surface/manila-folder` | `#DFC89E` | Map kasus, folder arsip, kartu laporan |
| `surface/newsprint` | `#F4EFE6` | Kertas dokumen utama & dasar stempel |
| `surface/sticky-yellow` | `#F3DA64` | Sticky note petunjuk & tag risiko |
| `surface/vu-faceplate` | `#21252B` | Panel logam hardware Analog VU Meter |
| `surface/vu-backlight` | `#F2B44B` | Lampu tungsten hangat pada skala VU Meter |
| `ink/xerox-black` | `#161616` | Garis tegas 2px, teks utama, border die-cut |
| `signal/stamp-red` | `#B92622` | Stempel `BLOKIR PENIPU!`, zona `+1..+3 dB`, LED PEAK |
| `signal/prank-orange` | `#F25C19` | Stempel `TEMAN ISENG!`, peringatan prank audio |
| `signal/xray-cobalt` | `#1B55F5` | Lensa pembesar X-Ray URL/file & garis forensik |
| `signal/safe-green` | `#1E8E54` | Stempel `AMAN / LANJUT` |

**Tipografi:**
- Display / Judul Zine: `Archivo Black` / `Space Grotesk`
- Forensik / Skala VU / Log: `IBM Plex Mono`
- Cap Stempel Karet: `Special Elite`
- Sticky Note / Meme: `Permanent Marker`
- Layar HP Simulasi: `Plus Jakarta Sans`

---

## 2. Core Gameplay Loop & Mekanik Unik

1. **Meja Kasus (Case Dossier Board):** Pemain melihat 6 map kasus nyata 2027 (penipuan `.apk`, domain tiruan, pencurian OTP, hingga **jebakan stiker bersuara teman iseng**).
2. **Ruang Inspeksi Forensik:**
   - **Ponsel Target di Atas Meja:** Menampilkan chat WhatsApp tiruan lengkap dengan konteks lokasi (*"Kamu sedang di: Kafe Sunyi / Ruang Kelas"*).
   - **Lensa X-Ray (Cobalt `#1B55F5`):** Saat diaktifkan/diarahkan ke link, file, atau stiker, menampilkan nama file asli (`.apk` / `.ogg`), domain asli (`bni-hadiah.xyz`), dan tingkat desibel audio tersembunyi (`+18 dB AUTO-PLAY`).
   - **Jebakan Stiker Bersuara:** Di beberapa kasus, muncul stiker meme menggoda dengan tombol **`▶ PLAY STIKER BERSUARA`**. Jika pemain langsung tap Play tanpa mengecek dengan X-Ray, **Analog VU Meter** langsung melonjak ke **`+3 dB PEAK`**, LED merah menyala, layar bergetar, dan **Harga Diri turun -35** dengan efek suara meme (disertai kontrol Mute/Volume aman di pojok hardware).
   - **3 Cap Stempel Karet:** `BLOKIR PENIPU!` (merah), `TEMAN ISENG!` (oranye), `AMAN / LANJUT` (hijau).
3. **Rapor Ketahanan Digital 2027:** Di akhir 6 kasus, pemain mendapat **Kartu Rapor Zine** (Gelar Meme + Akurasi Anti-Scam + Sisa Harga Diri + Analisis Titik Lengah) yang bisa diunduh sebagai `.png` untuk dibagikan ke grup.

---

## 3. Struktur Folder Proyek

```text
tahantipu-2027/
├── DESIGN.md
├── design-kit/                     # Aset SVG siap drag-and-drop ke Affinity / Figma
│   ├── design-board.html           # Preview visual 4 layar & seluruh komponen
│   ├── components/
│   │   ├── vu-meter-safe.svg
│   │   ├── vu-meter-overload.svg
│   │   ├── stamp-penipu.svg
│   │   ├── stamp-teman-iseng.svg
│   │   ├── stamp-aman.svg
│   │   ├── sticker-keep-silence.svg
│   │   ├── sticker-audio-trap.svg
│   │   └── xray-loupe.svg
│   └── screens/
│       ├── 01-meja-kasus.svg
│       ├── 02-ruang-inspeksi.svg
│       ├── 03-kena-jebakan-suara.svg
│       └── 04-rapor-2027.svg
└── app/                            # Kode Web App (Vite + React + TypeScript)
```
