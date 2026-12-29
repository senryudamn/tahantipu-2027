import React, { useRef } from "react";
import type { CaseItem, StationId } from "../../types";
import Crosshair from "../reactbits/Crosshair";
import DecryptedText from "../reactbits/DecryptedText";

interface StationLinkQrisProps {
  item: CaseItem;
  onJumpStation: (station: StationId) => void;
}

export const StationLinkQris: React.FC<StationLinkQrisProps> = ({ item, onJumpStation }) => {
  const monitorRef = useRef<HTMLDivElement>(null);
  const info = item.linkQris;

  return (
    <div className="hw-monitor-assembly">
      <div className="hw-monitor-bezel">
        {!info ? (
          <div className="xray-monitor-screen xray-standby">
            <div className="monitor-top-bar">
              <span>③ MONITOR X-RAY SANDBOX · STANDBY</span>
              <span>TIDAK ADA URL / QRIS</span>
            </div>
            <div className="hw-monitor-idle">
              <h3>Tidak Ada Tautan Eksternal atau QRIS pada Kasus Ini</h3>
              <p>
                Lanjutkan pemeriksaan ke stasiun yang bertanda kuning (<code>PERIKSA!</code>).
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
          </div>
        ) : (
          <div ref={monitorRef} className="xray-monitor-screen">
            <Crosshair
              containerRef={monitorRef}
              color="#93C5FD"
              thickness={1.1}
              opacity={0.45}
              lineStyle="dashed"
              targetEffect="lock"
              showCoordinates
            />

            <div className="monitor-top-bar">
              <span>③ LENS X-RAY SANDBOX AKTIF</span>
              <span>{info.domainAge}</span>
            </div>

            <div className="monitor-url-row">
              <span className="mon-lbl">TAMPILAN AWAL:</span>
              <code className="mon-url">{info.displayUrl}</code>
            </div>

            <div className="monitor-url-row highlight">
              <span className="mon-lbl">TUJUAN / HASIL DEKODE ASLI:</span>
              <div className="mon-decoded">
                <DecryptedText
                  key={`${item.id}-url`}
                  text={info.realDestination}
                  animateOn="view"
                  effect="scramble"
                  sequential
                  speed={22}
                  scrambleColor="#F3DA64"
                />
              </div>
            </div>

            {info.qrisMerchantShown && (
              <div className="qris-compare-grid">
                <div className="qris-box">
                  <span className="mon-lbl">NAMA DI STIKER PAPAN:</span>
                  <strong>{info.qrisMerchantShown}</strong>
                </div>
                <div className="qris-box real">
                  <span className="mon-lbl">MERCHANT ASLI DI QR:</span>
                  <strong>{info.qrisMerchantReal}</strong>
                </div>
              </div>
            )}

            <div className="monitor-ssl">
              <span className="mon-lbl">AUDIT KEAMANAN &amp; REDIRECT:</span>
              <p>{info.sslStatus}</p>
              <div className="hop-chain">
                {info.redirectHops.map((hop, i) => (
                  <span key={i} className="hop-pill">
                    {i > 0 ? "→ " : ""}
                    {hop}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Monitor Bottom Chin with OSD Controls & Power LED */}
        <div className="hw-monitor-chin">
          <span className="hw-monitor-model">X-RAY OPTICS P27 · SANDBOX DISPLAY</span>
          <div className="hw-monitor-osd" aria-hidden="true">
            <span className="hw-osd-btn" />
            <span className="hw-osd-btn" />
            <span className="hw-osd-btn" />
            <span className="hw-power-led" title="Monitor Aktif" />
          </div>
        </div>
      </div>

      {/* VESA Stand Neck + Desk Foot */}
      <div className="hw-monitor-neck" aria-hidden="true" />
      <div className="hw-monitor-foot" aria-hidden="true" />
    </div>
  );
};
