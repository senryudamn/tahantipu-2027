import React, { useEffect, useState } from "react";

interface BootSequenceProps {
  onComplete: () => void;
}

const BOOT_LINES = [
  "> BOOTING TAHANTIPU-LAB OS v2.7 [NIGHT SHIFT EDITION]",
  "> KALIBRASI VU HARGA DIRI & PENYARING STIKER 100 dB ... OK",
  "> KONEKSI 4 PERANGKAT MEJA: LAPTOP · HP · MONITOR · RAK PVM ... OK",
  "> DAYA POS PENGAWAS: 100% · MEMUAT 20 ARSIP KASUS (12:00 AM - 06:00 AM)",
];

export const BootSequence: React.FC<BootSequenceProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [closing, setClosing] = useState(false);

  const finishBoot = () => {
    if (closing) return;
    setClosing(true);
    window.setTimeout(onComplete, 260);
  };

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStep(2), 380),
      window.setTimeout(() => setStep(3), 820),
      window.setTimeout(() => setStep(4), 1280),
      window.setTimeout(() => finishBoot(), 2400),
    ];

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        finishBoot();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      className={`boot-curtain ${closing ? "is-closing" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Inisialisasi Shift Malam TahanTipu 2027"
    >
      <div className="boot-crt-shell">
        <div className="boot-scanlines" aria-hidden="true" />
        <div className="boot-top-meta">
          <span className="boot-rec-dot">● REC · CAM 00 // MEJA FORENSIK</span>
          <span>SHIFT MALAM · OC KODING 2027</span>
        </div>

        <div className="boot-hero-row">
          <div className="boot-brand-block">
            <span className="boot-tape-pill">12:00 AM — SHIFT DIMULAI</span>
            <h1 className="boot-title">TAHANTIPU 2027</h1>
            <p className="boot-sub">
              Jaga <b>Daya Pos</b> &amp; <b>Harga Diri</b> sampai <b>06:00 AM</b>. Bedakan Penipu,
              Teman Iseng Stiker 100 dB, Timpaan Berita &amp; Deepfake AI!
            </p>
          </div>

          <div className="boot-mini-vu" aria-hidden="true">
            <div className="boot-vu-arc">
              <div className="boot-vu-needle" style={{ transform: `rotate(${-34 + step * 16}deg)` }} />
            </div>
            <span>VU · KALIBRASI</span>
          </div>
        </div>

        <div className="boot-terminal" aria-live="polite">
          {BOOT_LINES.slice(0, step).map((line, i) => (
            <div key={i} className="boot-line">
              {line}
            </div>
          ))}
        </div>

        <div className="boot-footer">
          <div className="boot-progress-track">
            <div className="boot-progress-fill" style={{ width: `${step * 25}%` }} />
          </div>
          <button type="button" className="boot-enter-btn" onClick={finishBoot}>
            DUDUK DI MEJA &amp; MULAI SHIFT ▸
          </button>
        </div>
      </div>
    </div>
  );
};
