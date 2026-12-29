import React from "react";
import type { CctvCameraId } from "../types";

interface CctvOverlayProps {
  activeCam: CctvCameraId;
  intelCam: CctvCameraId | null;
  intelStage: "none" | "far" | "near" | "door";
  leftDoorClosed: boolean;
  rightDoorClosed: boolean;
  onSelectCam: (cam: CctvCameraId) => void;
  onToggleLeftDoor: () => void;
  onToggleRightDoor: () => void;
  onClose: () => void;
}

const CAM_INFO: Record<CctvCameraId, { code: string; name: string; desc: string }> = {
  cam1: {
    code: "CAM 01",
    name: "LORONG KIRI POS JAGA",
    desc: "Koridor barat menuju Pintu Besi Kiri [Q]",
  },
  cam2: {
    code: "CAM 02",
    name: "KORIDOR & KACA KANAN",
    desc: "Jalur akses Pintu / Shutter Kanan [E]",
  },
  cam3: {
    code: "CAM 03",
    name: "GUDANG SERVER PDNS 2026",
    desc: "Rak server nasional — rawan penyusupan siber",
  },
  cam4: {
    code: "CAM 04",
    name: "HALAMAN DEPAN POS",
    desc: "Gerbang luar malam hari & tiang lampu jalan",
  },
};

export const CctvOverlay: React.FC<CctvOverlayProps> = ({
  activeCam,
  intelCam,
  intelStage,
  leftDoorClosed,
  rightDoorClosed,
  onSelectCam,
  onToggleLeftDoor,
  onToggleRightDoor,
  onClose,
}) => {
  const info = CAM_INFO[activeCam];
  const hasIntelHere = intelCam === activeCam && intelStage !== "none";

  return (
    <div className="cctv-modal-backdrop" role="dialog" aria-modal="true" aria-label="Monitor CCTV Keamanan">
      <div className="cctv-tablet-shell">
        <div className="cctv-tablet-top">
          <div className="cctv-rec-badge">
            <span className="rec-dot" />
            <strong>{info.code} // {info.name}</strong>
          </div>
          <div className="cctv-top-actions">
            <button
              type="button"
              className={`cctv-door-pill ${leftDoorClosed ? "locked" : ""}`}
              onClick={onToggleLeftDoor}
            >
              {leftDoorClosed ? "🔒 PINTU KIRI TERKUNCI [Q]" : "🔓 KUNCI PINTU KIRI [Q]"}
            </button>
            <button
              type="button"
              className={`cctv-door-pill ${rightDoorClosed ? "locked" : ""}`}
              onClick={onToggleRightDoor}
            >
              {rightDoorClosed ? "🔒 PINTU KANAN TERKUNCI [E]" : "🔓 KUNCI PINTU KANAN [E]"}
            </button>
            <button type="button" className="cctv-close-btn" onClick={onClose}>
              TURUNKAN MONITOR [C] ✕
            </button>
          </div>
        </div>

        <div className="cctv-main-grid">
          {/* Night-Vision CRT Viewport */}
          <div className={`cctv-screen ${hasIntelHere ? "intel-spotted" : ""}`}>
            <div className="cctv-static-overlay" aria-hidden="true" />
            <div className="cctv-cross-corners" aria-hidden="true" />

            {/* Stylized Architectural Corridor Feed SVG */}
            <svg viewBox="0 0 480 270" className="cctv-scene-svg" aria-hidden="true">
              <rect width="480" height="270" fill="#06120B" />
              {/* Perspective Corridor Walls & Floor */}
              <polygon points="0,0 145,58 145,205 0,270" fill="#0B1F13" stroke="#1F4D31" strokeWidth="1.5" />
              <polygon points="480,0 335,58 335,205 480,270" fill="#0B1F13" stroke="#1F4D31" strokeWidth="1.5" />
              <rect x="145" y="58" width="190" height="147" fill="#07160D" stroke="#1F4D31" strokeWidth="1.5" />
              <polygon points="0,270 145,205 335,205 480,270" fill="#09180F" />

              {activeCam === "cam3" && (
                <>
                  <rect x="165" y="82" width="44" height="118" fill="#0F291A" stroke="#34D399" strokeWidth="1" />
                  <rect x="270" y="82" width="44" height="118" fill="#0F291A" stroke="#34D399" strokeWidth="1" />
                  <circle cx="176" cy="98" r="2.5" fill="#EF4444" />
                  <circle cx="282" cy="112" r="2.5" fill="#34D399" />
                </>
              )}

              {(activeCam === "cam1" || activeCam === "cam2") && (
                <rect
                  x={activeCam === "cam1" ? 158 : 254}
                  y="74"
                  width="68"
                  height="128"
                  fill="#040B07"
                  stroke="#34D399"
                  strokeWidth="1.5"
                />
              )}

              {/* Mysterious Intel Silhouette inside Camera Feed */}
              {hasIntelHere && (
                <g
                  transform={
                    intelStage === "door"
                      ? "translate(172, 62) scale(1.22)"
                      : intelStage === "near"
                        ? "translate(194, 82) scale(0.95)"
                        : "translate(208, 102) scale(0.72)"
                  }
                >
                  {/* Trenchcoat & fedora silhouette */}
                  <ellipse cx="44" cy="24" rx="18" ry="5" fill="#020503" stroke="#6EE7B7" strokeWidth="1" />
                  <rect x="33" y="10" width="22" height="14" rx="3" fill="#020503" />
                  <circle cx="44" cy="34" r="13" fill="#040906" stroke="#4ADE80" strokeWidth="1.2" />
                  <path d="M18 118 L24 52 Q44 42 64 52 L70 118 Z" fill="#030704" stroke="#4ADE80" strokeWidth="1.2" />
                  {/* Sunglasses glint */}
                  <rect x="34" y="30" width="8" height="4" rx="1" fill="#EF4444" />
                  <rect x="46" y="30" width="8" height="4" rx="1" fill="#EF4444" />
                </g>
              )}
            </svg>

            <div className="cctv-feed-hud">
              <span>{info.desc}</span>
              <span className={hasIntelHere ? "cctv-alert-text" : "cctv-safe-text"}>
                {hasIntelHere
                  ? intelStage === "door"
                    ? `⚠ SOSOK INTEL TEPAT DI DEPAN ${activeCam === "cam1" ? "PINTU KIRI [Q]" : "PINTU KANAN [E]"}!!`
                    : "⚠ TERDETEKSI PERGERAKAN OKNUM INTEL!"
                  : "✓ KAMERA BERSIH · TIDAK ADA PENYUSUP"}
              </span>
            </div>
          </div>

          {/* FNAF Security Floorplan Switcher */}
          <aside className="cctv-map-panel" aria-label="Peta Kamera Pos Jaga">
            <span className="cctv-map-title">PETA KAMERA POS</span>
            <div className="cctv-map-grid">
              {(["cam4", "cam3", "cam1", "cam2"] as CctvCameraId[]).map((cam) => {
                const spotted = intelCam === cam && intelStage !== "none";
                return (
                  <button
                    key={cam}
                    type="button"
                    className={`cctv-cam-btn ${activeCam === cam ? "active" : ""} ${spotted ? "spotted" : ""}`}
                    onClick={() => onSelectCam(cam)}
                  >
                    <strong>{CAM_INFO[cam].code}</strong>
                    <span>{CAM_INFO[cam].name}</span>
                    {spotted && <em className="cam-warn-tag">● GERAK</em>}
                  </button>
                );
              })}
            </div>
            <div className="cctv-tip-box">
              <strong>TIPS BERTAHAN FNAF:</strong>
              <p>
                Jika Intel terlihat di <b>CAM 01</b>, segera kunci <b>Pintu Kiri [Q]</b>. Jika di{" "}
                <b>CAM 02</b>, kunci <b>Pintu Kanan [E]</b> sampai menjauh!
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
