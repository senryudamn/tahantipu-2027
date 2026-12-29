import type { CaseItem, ChatInteraction } from "../types";

const CUSTOM_CHAT_SCRIPTS: Record<string, ChatInteraction> = {
  "kasus-01": {
    incomingAlert: {
      kind: "scam-call",
      title: "MISSED CALL +62 812-9001-XXXX",
      subtitle: "Mengaku Kurir Ekspres — Mendesak Buka File!",
      actionLabel: "TOLAK & TANDAI SPAM",
      resolvedNote: "Panggilan palsu ditolak — pelaku memakai nomor tak dikenal.",
    },
    replyOptions: [
      {
        id: "resi-text",
        playerText: "Kirim nomor resinya saja pakai teks, gak usah kirim file.",
        senderReaction:
          "Gak bisa bos! Aturan baru 2027 foto resi wajib di-install dulu, cepetan kurir udah nunggu di depan gang!",
        reactionTag: "DESAKAN DARURAT PALSU",
        revealsClue: "Kurir resmi selalu memakai teks resi di aplikasi/web resmi, bukan installer .apk!",
        tone: "scam-panic",
      },
      {
        id: "cek-kurir",
        playerText: "Saya cek langsung di aplikasi resmi kurirnya ya.",
        senderReaction:
          "Jangan lama-lama mas nanti paketnya kena denda gudang Rp250.000! Tap file resinya sekarang!",
        reactionTag: "ANCAMAN DENDA PALSU",
        revealsClue: "Mengancam denda palsu agar korban panik dan menekan tombol Install.",
        tone: "scam-panic",
      },
    ],
  },
  "kasus-02": {
    incomingAlert: {
      kind: "sticker-countdown",
      title: "NOTIF STIKER MEME (LOKASI: KAFE SUNYI)",
      subtitle: "Budi memaksa kamu nyalain suara di kafe!",
      actionLabel: "AKTIFKAN MODE SENYAP CHAT",
      resolvedNote: "Notif dibisukan sementara — cek kenop Rak Audio ④ biar makin aman!",
    },
    replyOptions: [
      {
        id: "curiga-prank",
        playerText: "Weh ini stiker berang-berang teriak 100 dB bukan?! Lagi di kafe nih 😅",
        senderReaction:
          "Suer nggak brooo, itu stiker lucu pelan kok... nyalain full volume biar temen sebelah ikutan ngakak wkwk 🤫",
        reactionTag: "UMPAN BERANG-BERANG",
        revealsClue: "Teman asli menyuruh mengeraskan volume di kafe sunyi — ciri khas prank berang-berang 100 dB!",
        tone: "prank-tease",
      },
      {
        id: "pasang-tws",
        playerText: "Bentar gue colok earphone dulu baru gue tap ya.",
        senderReaction:
          "Yah jangan pake headset dong gak seru ah, speaker HP biasa aja biar greget 😂",
        reactionTag: "NIAT PRANK TERBONGKAR",
        revealsClue: "Reaksinya membuktikan audio stiker sengaja dibuat memekakkan ruangan!",
        tone: "prank-tease",
      },
    ],
  },
  "kasus-06": {
    incomingAlert: {
      kind: "sticker-countdown",
      title: "VN MENCURIGAKAN DI RUANG KULIAH",
      subtitle: "Berjudul 'REVISI_BAB3_FINAL.ogg' tapi dikirim teman iseng.",
      actionLabel: "TAHAN AUTO-PLAY",
      resolvedNote: "Auto-play ditahan! Cek Rak Audio ④ sebelum putar di kelas.",
    },
    replyOptions: [
      {
        id: "tanya-dosen",
        playerText: "Serius revisi dari Pak Hendra? Kok formatnya .ogg bukan PDF?",
        senderReaction:
          "Iya cepetan dengerin sekarang pas dosen lagi jelasin di depan, biar langsung paham wkwk 👀",
        reactionTag: "JEBAKAN SAAT KULIAH",
        revealsClue: "Dimas menyuruh memutar VN saat dosen mengajar — cek dB gain di Rak Audio ④!",
        tone: "prank-tease",
      },
      {
        id: "volume-nol",
        playerText: "Gue kecilin volume dulu baru dengerin ya.",
        senderReaction: "Ehh jangan dikecilin, nanti gak kedengeran 'suara dosennya' 🐔🔊",
        reactionTag: "TERDETEKSI AYAM MEME",
        revealsClue: "Emoji dan desakan agar volume tetap keras membongkar jebakan kukuruyuk!",
        tone: "prank-tease",
      },
    ],
  },
  "kasus-08": {
    incomingAlert: {
      kind: "urgency-otp",
      title: "ALERT PANITIA PALSU · BATAS 05:00!",
      subtitle: "Mengancam hadiah Rp350.000 hangus jika tidak kirim OTP.",
      actionLabel: "BLOKIR PERMINTAAN OTP",
      resolvedNote: "Permintaan OTP diblokir! Lanjut cek domain palsunya di Monitor ③.",
    },
    replyOptions: [
      {
        id: "minta-domain",
        playerText: "Pengumuman resmi bukannya lewat koding.ourcreativity.id?",
        senderReaction:
          "Ini jalur cepat VIP kak! Tinggal 3 menit lagi, kirim 6 digit OTP SMS biar saldo cair detik ini!",
        reactionTag: "MENOLAK DOMAIN RESMI",
        revealsClue: "Panitia resmi tidak pernah meminta OTP SMS dan selalu memakai domain resmi.",
        tone: "scam-panic",
      },
      {
        id: "tanya-otp",
        playerText: "Kenapa hadiah lomba malah butuh kode OTP WhatsApp saya?",
        senderReaction:
          "Itu kode konfirmasi bank kak, kalau ragu hadiahnya kami alihkan ke peserta lain sekarang juga!",
        reactionTag: "INTIMIDASI HADIAH HANGUS",
        revealsClue: "Mengancam mengalihkan hadiah adalah trik klasik pencurian akun via OTP.",
        tone: "scam-panic",
      },
    ],
  },
  "kasus-16": {
    incomingAlert: {
      kind: "scam-call",
      title: "VIRAL FORWARD · DITERUSKAN BERKALI-KALI",
      subtitle: "Foto 'Mayjen Fuad' tidak menyertakan tautan portal berita resmi.",
      actionLabel: "TANDAI UNTUK UJI AI ①",
      resolvedNote: "Ditandai untuk uji AI Detector di Laptop ① & Arsip CekFakta ③.",
    },
    replyOptions: [
      {
        id: "minta-link-fuad",
        playerText: "Om, ada link berita Kompas / Tempo aslinya gak? Kok gambarnya agak mulus.",
        senderReaction:
          "Gak tau om dapet dari grup sebelah doang, katanya beneran tuh liat aja ada tulisan FUAD di bajunya!",
        reactionTag: "FORWARD TANPA SUMBER",
        revealsClue: "Hanya bermodal pesan terusan tanpa link media Dewan Pers — wajib scan AI!",
        tone: "scam-panic",
      },
      {
        id: "tanya-fuad",
        playerText: "Bukannya Seskab tetap Teddy? Siapa Mayjen Fuad ini?",
        senderReaction:
          "Wah kurang tau juga, coba cek sendiri deh foto salamannya kan kelihatan nyata banget.",
        reactionTag: "PERLU DETEKTOR AI",
        revealsClue: "Foto realistis AI mudah menipu keluarga — uji di Detektor AI Laptop ①!",
        tone: "scam-panic",
      },
    ],
  },
  "kasus-17": {
    incomingAlert: {
      kind: "sticker-countdown",
      title: "MEME TIMPA KOMUNITAS TERDETEKSI",
      subtitle: "Kartu berita merah-putih ber-watermark 'Thempa.com'.",
      actionLabel: "CEK PIKSEL TIMPAAN ①",
      resolvedNote: "Lanjut ke Laptop ① (Mode X-Ray ELA) untuk membedah kotak teksnya.",
    },
    replyOptions: [
      {
        id: "tanya-thempa",
        playerText: "Bro itu tulisannya 'Thempa.com' bukan Tempo.co wkwk?",
        senderReaction:
          "Sstt diem-diem aja lah, kan emang editan timpaan anak grup buat mancing yang percaya 😭",
        reactionTag: "PENGAKUAN MEME TIMPA",
        revealsClue: "Pengirim mengakui kartu tersebut hasil timpa teks komunitas streamer!",
        tone: "prank-tease",
      },
      {
        id: "minta-url-kick",
        playerText: "Mana link beritanya? Gue cek di situs resmi kagak ada.",
        senderReaction:
          "Ya jelas gak ada lah bang, itu mikrofon Kompas/MetroTV sama judulnya ditempel pake editor!",
        reactionTag: "BUKAN BERITA REDAKSI",
        revealsClue: "Tidak ada artikel di indeks Tempo.co — 100% timpaan satire!",
        tone: "prank-tease",
      },
    ],
  },
  "kasus-14": {
    incomingAlert: {
      kind: "verified-notice",
      title: "KANAL RESMI KOMUNITAS OC KODING",
      subtitle: "Menuju domain resmi https://koding.ourcreativity.id/",
      actionLabel: "CATAT DOMAIN RESMI",
      resolvedNote: "Domain sesuai rujukan resmi lomba — silakan pastikan SSL di Monitor ③.",
    },
    replyOptions: [
      {
        id: "tanya-biaya",
        playerText: "Kak apakah pengumpulan karya ini butuh biaya registrasi atau kode OTP?",
        senderReaction:
          "Gratis 100% tanpa biaya maupun OTP. Silakan unggah langsung lewat halaman resmi koding.ourcreativity.id sebelum tenggat.",
        reactionTag: "PROSEDUR RESMI JELAS",
        revealsClue: "Tidak meminta uang, PIN, maupun OTP — cocokkan URL di Monitor ③!",
        tone: "verified-calm",
      },
      {
        id: "tanya-jadwal",
        playerText: "Tenggatnya 4 Januari 2027 pukul 23.59 WIB benar ya?",
        senderReaction: "Benar sekali, detail panduan lengkap tersedia di Buku Aturan halaman resmi.",
        reactionTag: "KONFIRMASI KONSISTEN",
        revealsClue: "Informasi konsisten dengan buku aturan resmi OC Koding.",
        tone: "verified-calm",
      },
    ],
  },
  "kasus-21": {
    incomingAlert: {
      kind: "scam-call",
      title: "SIAGA SIBER 2026 · PENYAMAR BSSN",
      subtitle: "Memakai isu serangan ransomware nasional 2026 untuk memancing instalasi APK!",
      actionLabel: "PUTUS KONEKSI PENYAMAR",
      resolvedNote: "Koneksi diisolasi! Tetap pantau CCTV — kasus ini memancing Intel mencurigaimu.",
    },
    replyOptions: [
      {
        id: "minta-goid",
        playerText: "Surat edaran resmi BSSN/Komdigi harusnya pakai portal .go.id, kenapa .xyz?",
        senderReaction:
          "Ini jalur darurat krisis PDNS/Dukcapil 2026! Jangan banyak lapor ke atasan, pasang patch .apk sekarang atau server mati total!",
        reactionTag: "IMPERSONASI KRISIS 2026",
        revealsClue: "Pelaku mengeksploitasi kepanikan serangan siber 2026 dan menolak domain .go.id!",
        tone: "scam-panic",
      },
      {
        id: "cek-tokoh",
        playerText: "Saya konfirmasi dulu lewat CSIRT BSSN & meja audit internal ya.",
        senderReaction:
          "DILARANG KONFIRMASI! Akses kamu akan kami cabut dalam 60 detik kalau tidak klik sekarang!",
        reactionTag: "ANCAMAN PENYAMAR PEMERINTAH",
        revealsClue: "Melarang verifikasi resmi adalah bukti kuat pelaku merupakan hacker penyamar.",
        tone: "scam-panic",
      },
    ],
  },
  "kasus-22": {
    incomingAlert: {
      kind: "verified-notice",
      title: "KANAL RESMI KOMDIGI · PROTOKOL 2026",
      subtitle: "Dokumen PDF penanggulangan siber menuju www.komdigi.go.id. Waspada pantauan Intel!",
      actionLabel: "TERIMA & VERIFIKASI PDF",
      resolvedNote: "Dokumen dicatat untuk audit di Laptop ① & Monitor ③. Tetap pantau pintu/CCTV!",
    },
    replyOptions: [
      {
        id: "cek-goid",
        playerText: "Mohon konfirmasi domain resmi pedoman dan hash dokumen ini.",
        senderReaction:
          "Seluruh pedoman merujuk langsung ke https://www.komdigi.go.id/ tanpa file .apk maupun permintaan kredensial.",
        reactionTag: "DOMISILI .GO.ID SAH",
        revealsClue: "Tautan mengarah ke komdigi.go.id resmi; pastikan PDF bebas makro di Laptop ①.",
        tone: "verified-calm",
      },
      {
        id: "cek-intel",
        playerText: "Apakah dokumen ini bersifat rahasia sehingga rawan pantauan luar?",
        senderReaction:
          "Ya, jaga keamanan pos selama audit dokumen krisis 2026–2027 berlangsung.",
        reactionTag: "PROTOKOL KEAMANAN POS",
        revealsClue: "Waspadai langkah kaki di CCTV selama memeriksa kasus pemerintahan ini!",
        tone: "verified-calm",
      },
    ],
  },
};

export function getChatScriptForCase(item: CaseItem): ChatInteraction {
  if (CUSTOM_CHAT_SCRIPTS[item.id]) {
    return CUSTOM_CHAT_SCRIPTS[item.id];
  }

  if (item.correctVerdict === "teman-iseng") {
    return {
      incomingAlert: {
        kind: "sticker-countdown",
        title: "DETEKSI POTENSI PRANK / TIMPAAN",
        subtitle: `Konteks ruangan: ${item.roomContext}`,
        actionLabel: "WASPADA PRANK",
        resolvedNote: "Tetap tenang — periksa volume audio atau lapisan piksel sebelum bereaksi.",
      },
      replyOptions: [
        {
          id: "tease-check",
          playerText: "Ini beneran serius atau jebakan iseng doang nih?",
          senderReaction: "Wkwk coba aja buka sekarang, dijamin kaget satu ruangan 😆",
          reactionTag: "NADA MENGGODA PRANK",
          revealsClue: "Teman tampak sengaja memancing klik tanpa alasan penting.",
          tone: "prank-tease",
        },
        {
          id: "wait-mute",
          playerText: "Oke bentar, aku matiin speaker dulu baru cek.",
          senderReaction: "Yah jangan di-mute dong, kurang seru jadinya!",
          reactionTag: "REAKSI PRANK GAGAL",
          revealsClue: "Mengonfirmasi umpan ini dirancang mengandalkan kejutan suara/iseng.",
          tone: "prank-tease",
        },
      ],
    };
  }

  if (item.correctVerdict === "aman") {
    return {
      incomingAlert: {
        kind: "verified-notice",
        title: "SUMBER TERHUBUNG KE KANAL RESMI",
        subtitle: `Konteks: ${item.roomContext}`,
        actionLabel: "CATAT KEASLIAN",
        resolvedNote: "Tidak ada desakan panik — tetap verifikasi file/URL di stasiun wajib.",
      },
      replyOptions: [
        {
          id: "verify-calm",
          playerText: "Boleh konfirmasi ulang sumber & tujuan tautan/file ini?",
          senderReaction:
            "Silakan dicek langsung dari situs atau instansi resmi kami. Tidak ada permintaan PIN, OTP, maupun instalasi aplikasi.",
          reactionTag: "RESPON TENANG & SAH",
          revealsClue: "Pengirim transparan dan mengizinkan pengecekan di kanal resmi.",
          tone: "verified-calm",
        },
        {
          id: "confirm-format",
          playerText: "Ada instruksi transfer darurat atau tenggat menit ini?",
          senderReaction: "Tidak ada. Buka saja ketika sudah luang.",
          reactionTag: "BEBAS TEKANAN PANIK",
          revealsClue: "Aman secara konteks — pastikan saja uji teknis di stasiun wajib hijau.",
          tone: "verified-calm",
        },
      ],
    };
  }

  return {
    incomingAlert: {
      kind: "urgency-otp",
      title: "INDIKASI REKAYASA SOSIAL / HOAKS",
      subtitle: `${item.senderBadge} · Memancing tindakan cepat tanpa verifikasi.`,
      actionLabel: "ISOLASI PENGIRIM",
      resolvedNote: "Pengirim diisolasi — selesaikan inspeksi teknis di stasiun wajib!",
    },
    replyOptions: [
      {
        id: "probe-official",
        playerText: "Kenapa tidak lewat website/kontak resmi instansi saja?",
        senderReaction:
          "Jangan banyak alasan! Proses darurat cuma lewat jalur ini, selesaikan dalam 3 menit sebelum bermasalah!",
        reactionTag: "TEKANAN DARURAT PALSU",
        revealsClue: "Pelaku memaksa memotong jalur verifikasi resmi dengan rasa takut.",
        tone: "scam-panic",
      },
      {
        id: "probe-pin",
        playerText: "Apakah nanti perlu memasukkan PIN, OTP, atau deposit uang?",
        senderReaction:
          "Iya tinggal isi formulir lengkap biar sistem langsung memproses hak Anda sekarang!",
        reactionTag: "MENGARAH KE DATA RAHASIA",
        revealsClue: "Pihak sah tidak pernah meminta PIN/OTP/deposit untuk klaim atau verifikasi.",
        tone: "scam-panic",
      },
    ],
  };
}
