import React from "react";
import type { CctvCameraId } from "../types";
import { CctvScene3D } from "./CctvScene3D";
import GlitchText from "./reactbits/GlitchText";
import { AlertIcon, CheckIcon, CloseIcon, LockIcon, UnlockIcon } from "./Icons";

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
              {leftDoorClosed ? <LockIcon size={14} /> : <UnlockIcon size={14} />}
              <span>{leftDoorClosed ? "PINTU KIRI TERKUNCI [Q]" : "KUNCI PINTU KIRI [Q]"}</span>
            </button>
            <button
              type="button"
              className={`cctv-door-pill ${rightDoorClosed ? "locked" : ""}`}
              onClick={onToggleRightDoor}
            >
              {rightDoorClosed ? <LockIcon size={14} /> : <UnlockIcon size={14} />}
              <span>{rightDoorClosed ? "PINTU KANAN TERKUNCI [E]" : "KUNCI PINTU KANAN [E]"}</span>
            </button>
            <button type="button" className="cctv-close-btn" onClick={onClose}>
              <span>TURUNKAN MONITOR [C]</span>
              <CloseIcon size={14} />
            </button>
          </div>
        </div>

        <div className="cctv-main-grid">
          {/* Live Three.js 3D Night-Vision Room Feed */}
          <div className={`cctv-screen ${hasIntelHere ? "intel-spotted" : ""}`}>
            <CctvScene3D
              activeCam={activeCam}
              intelSpotted={hasIntelHere}
              intelStage={intelStage}
            />
            <div className="cctv-static-overlay" aria-hidden="true" />
            <div className="cctv-cross-corners" aria-hidden="true" />

            <div className="cctv-feed-hud">
              <span>{info.desc}</span>
              <span className={hasIntelHere ? "cctv-alert-text" : "cctv-safe-text"}>
                {hasIntelHere ? (
                  <>
                    <AlertIcon size={14} />
                    {intelStage === "door" ? (
                      <GlitchText mode="rgb" intensity={0.75} speed={0.85} color="#FCA5A5">
                        {`SOSOK INTEL DI DEPAN ${activeCam === "cam1" ? "PINTU KIRI [Q]" : "PINTU KANAN [E]"}!!`}
                      </GlitchText>
                    ) : (
                      "TERDETEKSI PERGERAKAN OKNUM INTEL!"
                    )}
                  </>
                ) : (
                  <>
                    <CheckIcon size={14} />
                    <span>KAMERA BERSIH · TIDAK ADA PENYUSUP</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* FNAF Security Floorplan Switcher */}
          <aside className="cctv-map-panel" aria-label="Peta Kamera Pos Jaga">
            <span className="cctv-map-title">PETA KAMERA 3D</span>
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
