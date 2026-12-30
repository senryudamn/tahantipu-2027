import type { CaseItem, StationId, VerdictType } from "../types";

export const CUSTOM_CASES_KEY = "tahantipu_2027_custom_cases_v1";

export interface CustomCaseDraft {
  title: string;
  senderName: string;
  roomContext: string;
  messageText: string;
  format: "apk" | "link" | "qris" | "audio-sticker";
  attachmentValue: string;
  correctVerdict: VerdictType;
  clueNote: string;
}

export function loadCustomCases(): CaseItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_CASES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CaseItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomCases(cases: CaseItem[]): void {
  try {
    localStorage.setItem(CUSTOM_CASES_KEY, JSON.stringify(cases));
  } catch {
    // ignore storage quota errors
  }
}

export function buildCustomCaseItem(draft: CustomCaseDraft, indexSeed = Date.now()): CaseItem {
  const cleanTitle = draft.title.trim() || "Berkas Laporan Lapangan";
  const cleanSender = draft.senderName.trim() || "Kontak Tidak Dikenal";
  const cleanMsg =
    draft.messageText.trim() || "Mohon segera dicek lampiran terbaru sebelum shift berakhir.";
  const cleanAtt = draft.attachmentValue.trim();
  const cleanContext = draft.roomContext.trim() || "Pos Jaga Malam · Shift Acak";

  const requiredStations: StationId[] = ["hp"];
  if (draft.format === "apk") requiredStations.push("file");
  else if (draft.format === "link" || draft.format === "qris") requiredStations.push("link");
  else if (draft.format === "audio-sticker") requiredStations.push("audio");

  const isPenipu = draft.correctVerdict === "penipu";
  const isPrank = draft.correctVerdict === "teman-iseng";

  const base: CaseItem = {
    id: `custom-${indexSeed}`,
    caseNumber: "BERKAS KUSTOM",
    title: cleanTitle,
    format: draft.format,
    shortTag: isPrank ? "STIKER AUDIO" : isPenipu ? "INDIKASI ANCAMAN" : "TERVERIFIKASI",
    tagTone: isPenipu ? "red" : isPrank ? "orange" : "green",
    senderRole: isPrank ? "Warga / Teman" : "Hacker 2026",
    intelRisk: isPenipu ? "medium" : "none",
    summary: `Berkas tambahan pengguna: periksa keaslian pesan dari ${cleanSender}.`,
    requiredStations,
    roomContext: cleanContext,
    chatAppHeader: cleanSender,
    senderName: cleanSender,
    senderBadge: isPrank ? "Teman Asli" : isPenipu ? "Nomor Baru" : "Kontak Resmi",
    timestamp: "02:15",
    messageText: cleanMsg,
    attachmentLabel:
      cleanAtt ||
      (draft.format === "apk"
        ? "lampiran_verifikasi.apk"
        : draft.format === "audio-sticker"
          ? "Stiker Berang-berang.webp"
          : "https://cek-tautan.example"),
    clues: [
      draft.clueNote.trim() ||
        `Periksa perangkat ${requiredStations.map((s) => s.toUpperCase()).join(" & ")} sampai tuntas.`,
    ],
    correctVerdict: draft.correctVerdict,
    lessonTitle: `Evaluasi Berkas Kustom: ${cleanTitle}`,
    lessonPoints: [
      draft.clueNote.trim() || "Verifikasi seluruh indikator pada perangkat lab sebelum memberi stempel.",
    ],
    tip2027: "Selalu selesaikan pemeriksaan perangkat wajib sebelum mengambil keputusan akhir.",
  };

  if (draft.format === "apk") {
    const fileName = cleanAtt || "Undangan_Update_Resmi.apk";
    base.fileLab = {
      fileName,
      declaredType: isPenipu ? "Dokumen PDF (.pdf)" : "Dokumen Arsip (.pdf)",
      realMagicBytes: isPenipu
        ? "50 4B 03 04 (ZIP/APK Android Package)"
        : "25 50 44 46 (PDF-1.7 Valid Signature)",
      fileSize: isPenipu ? "8.4 MB" : "420 KB",
      riskFlags: isPenipu
        ? ["Minta izin READ_SMS & RECEIVE_SMS (pencurian OTP)", "Ekstensi menyamar di luar izin resmi"]
        : ["Tidak meminta akses SMS/Accessibility", "Checksum dan tanda tangan dokumen cocok"],
    };
  } else if (draft.format === "link" || draft.format === "qris") {
    const targetUrl = cleanAtt || (isPenipu ? "https://auth-reset-2027.xyz" : "https://komdigi.go.id");
    base.linkQris = {
      displayUrl: targetUrl,
      realDestination: isPenipu ? "http://45.142.xx.xx/panel-otp" : targetUrl,
      domainAge: isPenipu ? "Baru dibuat 2 jam lalu · Registrasi anonim" : "Domain resmi terverifikasi",
      sslStatus: isPenipu
        ? "Redirect mencurigakan + meminta kredensial sensitif"
        : "HTTPS valid tanpa pengalihan mencurigakan",
      redirectHops: isPenipu ? [targetUrl, "bit.ly/hop", "panel-phish.pw"] : [targetUrl],
      qrisMerchantShown: draft.format === "qris" ? "Kas Resmi Lembaga" : undefined,
      qrisMerchantReal:
        draft.format === "qris"
          ? isPenipu
            ? "TOPUP-DOMPET-PRIBADI-77"
            : "Kas Resmi Lembaga"
          : undefined,
    };
  } else if (draft.format === "audio-sticker") {
    base.audioDeck = {
      trackName: cleanAtt || "Stiker Audio Kejutan",
      stickerArt: "beaver",
      memeCaption: cleanAtt || "BUKA BENTAR PENTING!!",
      playLabel: "PUTAR STIKER (0:02)",
      rawGainDb: "+19.5 dB PEAK",
      frequencyNote: "Ledakan audio meme 100 dB tertanam di stiker",
      prankBurstText: "AAAARGH!! SUARA BERANG-BERANG MENGGEMA DI RUANGAN!",
      prankContext: cleanContext,
      safeWhisperText: "Suara stiker terdengar aman lewat headset / volume senyap.",
      safeWhisperContext: cleanContext,
    };
  }

  return base;
}
