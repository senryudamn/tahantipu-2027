import React from "react";
import type { CaseItem, StationId } from "../../types";
import DecryptedText from "../reactbits/DecryptedText";

interface StationFileLabProps {
  item: CaseItem;
  onJumpStation: (station: StationId) => void;
}

export const StationFileLab: React.FC<StationFileLabProps> = ({ item, onJumpStation }) => {
  const lab = item.fileLab;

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
            ① TAHANTIPU-LAB OS v2.7 · SANDBOX BEDAH FILE (.PDF / .APK)
          </span>
          <span className="hw-laptop-badge">ISOLASI STATIS</span>
        </div>

        {/* Live Recessed Laptop Screen */}
        <div className="hw-laptop-screen">
          {!lab ? (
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
                    GESER KE STASIUN {st.toUpperCase()} →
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
                    LEMPAR URL KE MONITOR ③ →
                  </button>
                </div>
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
