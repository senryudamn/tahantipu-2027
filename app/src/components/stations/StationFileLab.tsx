import React, { useEffect, useState } from "react";
import type { CaseItem, StationId } from "../../types";
import DecryptedText from "../reactbits/DecryptedText";

interface StationFileLabProps {
  item: CaseItem;
  isProcessed: boolean;
  loadingPct?: number;
  blackoutActive: boolean;
  onStartProcess: () => void;
  onFlipBreaker?: () => void;
  onJumpStation: (station: StationId) => void;
}

type NewsScanMode = "normal" | "ela" | "ai";

export const StationFileLab: React.FC<StationFileLabProps> = ({
  item,
  isProcessed,
  loadingPct,
  blackoutActive,
  onStartProcess,
  onFlipBreaker,
  onJumpStation,
}) => {
  const lab = item.fileLab;
  const news = item.newsLab;

  const [scanMode, setScanMode] = useState<NewsScanMode>("normal");
  const [elaSplit, setElaSplit] = useState(62);

  useEffect(() => {
    setScanMode("normal");
    setElaSplit(62);
  }, [item.id]);

  const activeBoxes = news
    ? news.highlightBoxes.filter((b) => {
        if (scanMode === "ela") return b.tone === "timpaan" || b.tone === "authentic";
        if (scanMode === "ai") return b.tone === "ai" || b.tone === "authentic";
        return false;
      })
    : [];

  return (
    <div className="hw-laptop-assembly">
      {/* Aluminum Display Lid Bezel */}
      <div className="hw-laptop-lid">
        <div className="hw-laptop-top-bar">
          <span className="hw-laptop-cam-group" aria-hidden="true">
            <span className="hw-laptop-led" />
            <span className="hw-laptop-cam" />
          </span>
          <span className="hw-laptop-os-title">
            {news
              ? "① TAHANTIPU-LAB OS · DETEKTOR BERITA AI & X-RAY TIMPAAN"
              : "① TAHANTIPU-LAB OS v2.7 · SANDBOX BEDAH FILE (.PDF / .APK)"}
          </span>
          <span className="hw-laptop-badge">
            {news ? "LAB FORENSIK BERITA" : "ISOLASI STATIS"}
          </span>
        </div>

        {/* Live Recessed Laptop Screen */}
        <div className="hw-laptop-screen">
          {blackoutActive ? (
            <div className="station-blackout-screen" role="alert">
              <div className="blackout-code">POWER LOSS // LAPTOP MATI TOTAL</div>
              <strong>Aliran Listrik Pos Terputus (Jeglek)</strong>
              <p>Semua proses pemeriksaan di laptop terhenti dan progress ter-reset.</p>
              {onFlipBreaker && (
                <button type="button" className="breaker-quick-btn" onClick={onFlipBreaker}>
                  KEMBALI &amp; NAIKKAN JEGLEKAN LISTRIK [J]
                </button>
              )}
            </div>
          ) : news ? (
            <div className="news-forensic-lab">
              {!isProcessed ? (
                <div className="station-process-gate">
                  <div className="news-viewport-frame">
                    <img className="news-base-img" src={news.imageUrl} alt={news.headlineShown} />
                  </div>
                  <div className="news-readout-card">
                    <span className="lab-lbl">{news.sourceDisplay} · {news.publishedDateShown}</span>
                    <strong className="news-readout-headline">{news.headlineShown}</strong>
                    {loadingPct !== undefined ? (
                      <div className="forensic-loading-box" role="progressbar" aria-valuenow={loadingPct} aria-valuemin={0} aria-valuemax={100}>
                        <div className="forensic-loading-meta">
                          <span>MEMINDAI PIKSEL ELA &amp; DETEKTOR AI (HIVE)...</span>
                          <strong>{loadingPct}%</strong>
                        </div>
                        <div className="forensic-loading-track">
                          <div className="forensic-loading-fill" style={{ width: `${loadingPct}%` }} />
                        </div>
                      </div>
                    ) : (
                      <button type="button" className="station-process-btn" onClick={onStartProcess}>
                        JALANKAN SCAN PIKSEL ELA &amp; DETEKTOR AI
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* Interactive 3-Mode Scanner Gimmick Bar */}
              <div className="news-mode-bar" role="tablist" aria-label="Mode Pemindaian Berita">
                <button
                  type="button"
                  role="tab"
                  aria-selected={scanMode === "normal"}
                  className={`news-mode-btn ${scanMode === "normal" ? "active" : ""}`}
                  onClick={() => setScanMode("normal")}
                >
                  1. NORMAL
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scanMode === "ela"}
                  className={`news-mode-btn ${scanMode === "ela" ? "active mode-ela" : ""}`}
                  onClick={() => setScanMode("ela")}
                >
                  2. X-RAY TIMPAAN (ELA)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scanMode === "ai"}
                  className={`news-mode-btn ${scanMode === "ai" ? "active mode-ai" : ""}`}
                  onClick={() => setScanMode("ai")}
                >
                  3. DETEKTOR AI (HIVE)
                </button>
              </div>

              {/* Forensic Image Viewport + Split ELA Wipe + Neural Grid */}
              <div className="news-viewport-frame">
                <img
                  className="news-base-img"
                  src={news.imageUrl}
                  alt={news.headlineShown}
                />

                {scanMode === "ela" && (
                  <>
                    <div
                      className="news-ela-layer"
                      style={{ clipPath: `inset(0 0 0 ${100 - elaSplit}%)` }}
                    >
                      <img
                        className="news-ela-img"
                        src={news.imageUrl}
                        alt=""
                        aria-hidden="true"
                      />
                    </div>
                    <div
                      className="news-split-line"
                      style={{ left: `${100 - elaSplit}%` }}
                      aria-hidden="true"
                    >
                      <span>ELA X-RAY</span>
                    </div>
                  </>
                )}

                {scanMode === "ai" && (
                  <div className="news-ai-grid-overlay" aria-hidden="true">
                    <div className="news-ai-sweep" />
                  </div>
                )}

                {activeBoxes.map((box, idx) => (
                  <div
                    key={idx}
                    className={`news-anom-box tone-${box.tone} ${box.xPct >= 45 ? "tag-right" : ""}`}
                    style={{
                      left: `${box.xPct}%`,
                      top: `${box.yPct}%`,
                      width: `${box.wPct}%`,
                      height: `${box.hPct}%`,
                    }}
                  >
                    <span className="news-anom-tag">{box.label}</span>
                  </div>
                ))}
              </div>

              {scanMode === "ela" && (
                <label className="news-slider-row">
                  <span>GESER LENSA ELA ({elaSplit}%):</span>
                  <input
                    type="range"
                    min={15}
                    max={95}
                    value={elaSplit}
                    onChange={(e) => setElaSplit(Number(e.target.value))}
                  />
                </label>
              )}

              {/* Live Readout Panel Matching Selected Scanner Mode */}
              {scanMode === "normal" && (
                <div className="news-readout-card">
                  <span className="lab-lbl">{news.sourceDisplay} · {news.publishedDateShown}</span>
                  <strong className="news-readout-headline">{news.headlineShown}</strong>
                  <p className="news-readout-note">
                    Pilih <strong>2. X-RAY TIMPAAN (ELA)</strong> untuk melacak kotak tempelan teks/logo, atau{" "}
                    <strong>3. DETEKTOR AI (HIVE)</strong> untuk mengukur keaslian foto!
                  </p>
                </div>
              )}

              {scanMode === "ela" && (
                <div className="news-readout-card ela-card">
                  <span className="lab-lbl">HASIL ERROR LEVEL ANALYSIS (ELA) &amp; FONT</span>
                  <p className="news-readout-highlight">{news.elaSummary}</p>
                  <p className="news-readout-note">{news.fontCheckSummary}</p>
                </div>
              )}

              {scanMode === "ai" && (
                <div className="news-readout-card ai-card">
                  <div className="ai-meter-head">
                    <span className="lab-lbl">{news.aiDetectorSource}</span>
                    <strong
                      className={`ai-score-badge ${
                        news.aiScorePercent >= 60 ? "bad" : news.aiScorePercent >= 15 ? "warn" : "ok"
                      }`}
                    >
                      {news.aiScorePercent}% AI PROBABILITY
                    </strong>
                  </div>
                  <div className="ai-progress-track">
                    <div
                      className={`ai-progress-fill ${
                        news.aiScorePercent >= 60 ? "bad" : news.aiScorePercent >= 15 ? "warn" : "ok"
                      }`}
                      style={{ width: `${news.aiScorePercent}%` }}
                    />
                  </div>
                  <ul className="news-artifact-list">
                    {news.artifactNotes.map((note, idx) => (
                      <li key={idx}>{note}</li>
                    ))}
                  </ul>
                </div>
              )}

              {item.linkQris && (
                <div className="dual-handoff-box">
                  <div>
                    <strong>VERIFIKASI SILANG ARSIP PORTAL!</strong>
                    <p>Cocokkan judul &amp; tanggal berita ini dengan indeks CekFakta &amp; media resmi.</p>
                  </div>
                  <button
                    type="button"
                    className="handoff-btn"
                    onClick={() => onJumpStation("link")}
                  >
                    CEK ARSIP MEDIA DI MONITOR ③
                  </button>
                </div>
              )}
                </>
              )}
            </div>
          ) : !lab ? (
            <div className="hw-laptop-idle">
              <div className="hw-term-prompt">
                <span className="term-green">forensic@tahantipu</span>:~$ inspect --attachment
              </div>
              <h3>Tidak Ada Lampiran File .PDF / .APK pada Kasus Ini</h3>
              <p>
                Pesan ini tidak membawa lampiran file instalasi maupun dokumen PDF. Geser kursimu ke
                stasiun yang ditandai kuning (<code>PERIKSA!</code>).
              </p>
              <div className="station-jump-row">
                {item.requiredStations.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className="jump-btn"
                    onClick={() => onJumpStation(st)}
                  >
                    STASIUN {st.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="lab-card">
              <div className="lab-header-grid dark-term">
                <div>
                  <span className="lab-lbl">NAMA FILE TAMPAK</span>
                  <strong className="lab-val">{lab.fileName}</strong>
                </div>
                <div>
                  <span className="lab-lbl">UKURAN</span>
                  <strong className="lab-val">{lab.fileSize}</strong>
                </div>
              </div>

              <div className="lab-row dark-term">
                <span className="lab-lbl">KLAIM PENGIRIM:</span>
                <span>{lab.declaredType}</span>
              </div>

              {!isProcessed ? (
                <div className="station-process-gate">
                  {loadingPct !== undefined ? (
                    <div className="forensic-loading-box" role="progressbar" aria-valuenow={loadingPct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="forensic-loading-meta">
                        <span>MEMBEDAH MAGIC BYTES &amp; IZIN MANIFEST...</span>
                        <strong>{loadingPct}%</strong>
                      </div>
                      <div className="forensic-loading-track">
                        <div className="forensic-loading-fill" style={{ width: `${loadingPct}%` }} />
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="station-process-btn" onClick={onStartProcess}>
                      JALANKAN BEDAH FILE DI SANDBOX
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="lab-magic-box">
                    <span className="lab-lbl">MAGIC BYTES / HEADER ASLI (X-RAY):</span>
                    <div className="lab-magic-val">
                      <DecryptedText
                        key={`${item.id}-magic`}
                        text={lab.realMagicBytes}
                        animateOn="view"
                        effect="scramble"
                        sequential
                        speed={22}
                        scrambleColor="#F3DA64"
                      />
                    </div>
                  </div>

                  <div className="lab-flags dark-term">
                    <span className="lab-lbl">TEMUAN IZIN / STRUKTUR BERBAHAYA:</span>
                    <ul>
                      {lab.riskFlags.map((flag, idx) => (
                        <li key={idx}>{flag}</li>
                      ))}
                    </ul>
                  </div>

                  {lab.embeddedUrl && (
                    <div className="dual-handoff-box">
                      <div>
                        <strong>METODE GANDA TERDETEKSI!</strong>
                        <p>
                          Dokumen PDF ini menyembunyikan URL: <code>{lab.embeddedUrl}</code>
                        </p>
                      </div>
                      <button
                        type="button"
                        className="handoff-btn"
                        onClick={() => onJumpStation("link")}
                      >
                        LEMPAR URL KE MONITOR ③
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="hw-laptop-chin-brand">FORENSIC WORKBOOK PRO</div>
      </div>

      {/* Laptop Hinge + Brushed Aluminum Keyboard Deck Peek */}
      <div className="hw-laptop-hinge" aria-hidden="true" />
      <div className="hw-laptop-deck" aria-hidden="true">
        <div className="hw-key-rows">
          <span />
          <span />
          <span />
        </div>
        <div className="hw-trackpad" />
      </div>
    </div>
  );
};
