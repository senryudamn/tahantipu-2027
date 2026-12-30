import React, { useState } from "react";
import type { RunStats } from "../utils/engine";
import StickerPeel from "./reactbits/StickerPeel";
import HoldButton from "./reactbits/HoldButton";

interface ReportCardProps {
  stats: RunStats;
  onRestart: () => void;
  onBackToDesk: () => void;
}

export const ReportCard: React.FC<ReportCardProps> = ({ stats, onRestart, onBackToDesk }) => {
  const [downloaded, setDownloaded] = useState(false);

  const handleDownloadPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FAF6EE";
    ctx.fillRect(0, 0, 960, 600);

    ctx.fillStyle = "#F4EFE6";
    ctx.strokeStyle = "#161616";
    ctx.lineWidth = 6;
    ctx.fillRect(36, 36, 888, 528);
    ctx.strokeRect(36, 36, 888, 528);

    ctx.fillStyle = "#F3DA64";
    ctx.fillRect(320, 20, 320, 36);
    ctx.strokeRect(320, 20, 320, 36);
    ctx.fillStyle = "#161616";
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("RAPOR KETAHANAN DIGITAL 2027", 480, 43);

    ctx.textAlign = "left";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("SERTIFIKAT TAHAN TIPU", 72, 118);
    ctx.font = "15px monospace";
    ctx.fillStyle = "#5C5346";
    ctx.fillText("TahanTipu 2027 · Lab Forensik 15 Kasus · OC Koding", 72, 146);

    ctx.save();
    ctx.translate(770, 112);
    ctx.rotate(0.07);
    ctx.fillStyle = "#FAF7F2";
    ctx.strokeStyle = "#1E8E54";
    ctx.lineWidth = 5;
    ctx.fillRect(-100, -45, 200, 90);
    ctx.strokeRect(-100, -45, 200, 90);
    ctx.fillStyle = "#1E8E54";
    ctx.textAlign = "center";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText(`GRADE ${stats.grade}`, 0, 4);
    ctx.font = "bold 11px monospace";
    ctx.fillText(stats.memeTitle.toUpperCase(), 0, 30);
    ctx.restore();

    const boxes = [
      { x: 72, bg: "#DFC89E", fg: "#161616", title: "AKURASI ANTI-SCAM", val: `${stats.correctCount} / ${stats.totalCases}` },
      { x: 356, bg: "#21252B", fg: "#F2B44B", title: "SISA HARGA DIRI (VU)", val: `${stats.hargaDiri}%` },
      { x: 640, bg: "#2D74DA", fg: "#FAF7F2", title: "METODE GANDA", val: `${stats.dualMethodCompleteCount} / ${stats.dualMethodTotalCount}` },
    ];
    for (const b of boxes) {
      ctx.fillStyle = b.bg;
      ctx.strokeStyle = "#161616";
      ctx.lineWidth = 3;
      ctx.fillRect(b.x, 185, 248, 120);
      ctx.strokeRect(b.x, 185, 248, 120);
      ctx.fillStyle = b.fg;
      ctx.textAlign = "left";
      ctx.font = "bold 13px monospace";
      ctx.fillText(b.title, b.x + 18, 218);
      ctx.font = "bold 36px sans-serif";
      ctx.fillText(b.val, b.x + 18, 275);
    }

    ctx.fillStyle = "#FAF7F2";
    ctx.strokeStyle = "#161616";
    ctx.lineWidth = 3;
    ctx.fillRect(72, 332, 816, 190);
    ctx.strokeRect(72, 332, 816, 190);
    ctx.fillStyle = "#161616";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("DIAGNOSIS KEBIASAAN DIGITAL 2027:", 94, 368);
    ctx.font = "14px monospace";
    stats.summaryDiagnosis.forEach((line, i) => {
      ctx.fillText(`• ${line}`, 94, 404 + i * 34);
    });

    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "rapor-tahantipu-2027.png";
    a.click();
    setDownloaded(true);
  };

  const handleCopyChallenge = () => {
    const shareText = `Skor Lab Forensik TahanTipu 2027-ku: GRADE ${stats.grade} ("${stats.memeTitle}") | ${stats.correctCount}/${stats.totalCases} Kasus | Metode Ganda ${stats.dualMethodCompleteCount}/${stats.dualMethodTotalCount} | Harga Diri ${stats.hargaDiri}%. Berani uji telitimu?`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareText);
    }
  };

  return (
    <section className="report-sheet" aria-label="Rapor Ketahanan Digital 2027">
      <div className="report-doc-header">
        <span>ARSIP SHIFT MALAM // OC KODING 2027</span>
        <span>STATUS: SELESAI</span>
      </div>

      <div className="report-top">
        <div>
          <h2 className="report-title">LAPORAN AKHIR SHIFT FORENSIK</h2>
          <p className="report-sub">
            Audit {stats.totalCases} Berkas Multi-Stasiun (APK, PDF, Link, QRIS, Audio, Berita AI &amp; Timpaan)
          </p>
        </div>

        <div className="report-badges-right">
          <div className="report-peel-stage" title="Segel evaluasi shift">
            <StickerPeel
              imageSrc={`${import.meta.env?.BASE_URL ?? "/"}stickers/lulus-detektif.svg`}
              width={86}
              finish="matte"
              peelBackHoverPct={30}
              peelBackActivePct={48}
              draggable={false}
              rotate={-3}
            />
          </div>
          <div className="report-grade-stamp">
            <div className="grade-big">GRADE {stats.grade}</div>
            <div className="grade-meme">{stats.memeTitle}</div>
          </div>
        </div>
      </div>

      <div className="report-metrics">
        <div className="metric-box">
          <span className="metric-lbl">AKURASI ANTI-SCAM</span>
          <strong className="metric-val">
            {stats.correctCount} / {stats.totalCases}
          </strong>
          <span className="metric-note">Integritas Keamanan: {stats.integrity}%</span>
        </div>

        <div className="metric-box">
          <span className="metric-lbl">SISA HARGA DIRI (VU)</span>
          <strong className="metric-val">{stats.hargaDiri}%</strong>
          <span className="metric-note">
            {stats.audioTrapsTriggered === 0
              ? "Lolos seluruh prank audio"
              : `${stats.audioTrapsTriggered}x keprank stiker bersuara`}
          </span>
        </div>

        <div className="metric-box">
          <span className="metric-lbl">METODE GANDA TUNTAS</span>
          <strong className="metric-val">
            {stats.dualMethodCompleteCount} / {stats.dualMethodTotalCount}
          </strong>
          <span className="metric-note">Predikat: {stats.memeTitle}</span>
        </div>
      </div>

      <div className="report-diagnosis">
        <h3>Diagnosis Lab Forensikmu:</h3>
        <ul>
          {stats.summaryDiagnosis.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="report-actions">
        <button type="button" className="btn-cobalt" onClick={handleDownloadPng}>
          {downloaded ? "KARTU RAPOR TERSIMPAN (.PNG) ✓" : "UNDUH KARTU RAPOR (.PNG)"}
        </button>

        <HoldButton
          holdTime={750}
          backgroundColor="#21252B"
          fillColor="#1E8E54"
          textColor="#FAF7F2"
          fillTextColor="#FAF7F2"
          radius={8}
          doneLabel="TEKS TANTANGAN DISALIN ✓"
          onHold={handleCopyChallenge}
          onTap={handleCopyChallenge}
          className="hold-challenge-btn"
        >
          TAHAN: SALIN TANTANGAN GRUP
        </HoldButton>

        <button type="button" className="btn-yellow" onClick={onBackToDesk}>
          KEMBALI KE MEJA KERJA
        </button>
        <button type="button" className="btn-paper" onClick={onRestart}>
          ULANGI DARI NOL
        </button>
      </div>
    </section>
  );
};
