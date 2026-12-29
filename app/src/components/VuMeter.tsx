import React from "react";
import Counter from "./reactbits/Counter";

interface VuMeterProps {
  hargaDiri: number;
  speakerVolume: number;
  overload: boolean;
  safeWhisper: boolean;
}

const TICKS = [
  { deg: -52, label: "-20", red: false },
  { deg: -32, label: "-10", red: false },
  { deg: -12, label: "-5", red: false },
  { deg: 10, label: "0", red: false },
  { deg: 31, label: "+1", red: true },
  { deg: 52, label: "+3", red: true },
];

const CX = 130;
const CY = 104;
const ARC_R = 76;

function polar(deg: number, r: number): [number, number] {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

export const VuMeter: React.FC<VuMeterProps> = ({
  hargaDiri,
  speakerVolume,
  overload,
  safeWhisper,
}) => {
  // Needle responds smoothly to both speakerVolume readiness and overload/whisper events
  const baseDeg = -50 + (speakerVolume / 100) * 60; // -50 deg (0%) to +10 deg (100% -> 0 dB)
  const angle = overload ? 48 : safeWhisper ? -36 : Math.max(-52, Math.min(22, baseDeg));
  const dbNum = overload
    ? "+3.0 dB"
    : safeWhisper
      ? "-14.5 dB"
      : `${(-18 + (speakerVolume / 100) * 18).toFixed(1)} dB`;

  const [bStartX, bStartY] = polar(-52, ARC_R);
  const [bEndX, bEndY] = polar(10, ARC_R);
  const [rEndX, rEndY] = polar(52, ARC_R);

  return (
    <div className={`vu-chassis ${overload ? "vu-overload" : ""}`}>
      <div className="vu-screw tl" aria-hidden="true" />
      <div className="vu-screw tr" aria-hidden="true" />
      <div className="vu-screw bl" aria-hidden="true" />
      <div className="vu-screw br" aria-hidden="true" />

      {/* Engraved Bezel Header (completely clear of needle sweep) */}
      <div className="vu-bezel-header">
        <span className="vu-bezel-title">
          {overload ? "VU · MALU PARAH!" : safeWhisper ? "VU · MODE SENYAP" : "VU METER · HARGA DIRI"}
        </span>
        <span className={`vu-bezel-vol ${speakerVolume <= 20 ? "safe" : ""}`}>
          VOL {speakerVolume}%
        </span>
      </div>

      <div className={`vu-window ${overload ? "vu-window-hot" : ""}`}>
        <svg viewBox="0 0 260 112" className="vu-dial-svg" aria-hidden="true">
          {/* Main Black Arc (-20 to 0) */}
          <path
            d={`M ${bStartX.toFixed(1)} ${bStartY.toFixed(1)} A ${ARC_R} ${ARC_R} 0 0 1 ${bEndX.toFixed(1)} ${bEndY.toFixed(1)}`}
            stroke="#161616"
            strokeWidth="2.5"
            fill="none"
            strokeLinecap="round"
          />
          {/* Red Overload Arc (0 to +3 dB) */}
          <path
            d={`M ${bEndX.toFixed(1)} ${bEndY.toFixed(1)} A ${ARC_R} ${ARC_R} 0 0 1 ${rEndX.toFixed(1)} ${rEndY.toFixed(1)}`}
            stroke="#B92622"
            strokeWidth="4.8"
            fill="none"
            strokeLinecap="round"
          />

          {/* Radial Ticks & Curved Scale Labels */}
          {TICKS.map((t) => {
            const [x1, y1] = polar(t.deg, ARC_R - 7);
            const [x2, y2] = polar(t.deg, ARC_R + 2);
            const [lx, ly] = polar(t.deg, ARC_R + 14);
            return (
              <g key={t.label}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={t.red ? "#B92622" : "#161616"}
                  strokeWidth={t.red ? "2.4" : "2"}
                  strokeLinecap="round"
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="700"
                  fontSize="10"
                  fill={t.red ? "#B92622" : "#161616"}
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {/* Corner unit stamp clear of needle center */}
          <text
            x="24"
            y="100"
            fontFamily="IBM Plex Mono, monospace"
            fontWeight="700"
            fontSize="9.5"
            fill="#161616"
            opacity="0.7"
          >
            dB SCALE
          </text>

          {/* Tapered Needle */}
          <g
            style={{
              transform: `rotate(${angle}deg)`,
              transformOrigin: `${CX}px ${CY}px`,
              transition: "transform 0.28s cubic-bezier(0.22, 1.35, 0.36, 1)",
            }}
          >
            <polygon
              points={`${CX - 2.4},${CY} ${CX + 2.4},${CY} ${CX + 0.7},${CY - 78} ${CX - 0.7},${CY - 78}`}
              fill={overload ? "#B92622" : "#161616"}
            />
          </g>
          <circle cx={CX} cy={CY} r="8" fill="#161616" />
          <circle cx={CX} cy={CY} r="3.5" fill={overload ? "#FF2E2E" : "#9CA3AF"} />
        </svg>

        <div className={`vu-peak-led ${overload ? "vu-peak-on" : ""}`}>
          <span className="led-dot" />
          <span className="led-label">PEAK</span>
        </div>
      </div>

      <div className="vu-lcd">
        <span className={`vu-lcd-left ${overload ? "lcd-hot" : "lcd-amber"}`}>
          <span>{overload ? "OVERLOAD!" : "HARGA DIRI:"}</span>
          <Counter
            value={hargaDiri}
            fontSize={13}
            fontWeight={700}
            textColor={overload ? "#FF2E2E" : "#F2B44B"}
            duration={0.45}
            padding={0}
            gap={1}
          />
          <span className="lcd-slash">/ 100</span>
        </span>
        <span className="lcd-db">{dbNum}</span>
      </div>
    </div>
  );
};
