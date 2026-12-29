import React, { useEffect, useState } from "react";
import type { DifficultyLevel } from "../types";
import { DIFFICULTY_PRESETS } from "../utils/engine";

interface BootSequenceProps {
  difficulty: DifficultyLevel;
  onComplete: () => void;
}

export const BootSequence: React.FC<BootSequenceProps> = ({ difficulty, onComplete }) => {
  const [phase, setPhase] = useState<"card" | "leaving">("card");
  const diffLabel = DIFFICULTY_PRESETS[difficulty].label;

  const enterOffice = () => {
    if (phase === "leaving") return;
    setPhase("leaving");
    window.setTimeout(onComplete, 260);
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      enterOffice();
    }, 2400);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
        enterOffice();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div
      className={`fnaf-boot-screen ${phase === "leaving" ? "is-leaving" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Memulai Shift Malam"
      onClick={enterOffice}
    >
      <div className="fnaf-boot-scanlines" aria-hidden="true" />
      <div className="fnaf-boot-center">
        <div className="fnaf-boot-clock">12:00 AM</div>
        <div className="fnaf-boot-night">NIGHT 1 · MODE {diffLabel}</div>
        <div className="fnaf-boot-loader" aria-hidden="true">
          <span className="fnaf-boot-bar" />
        </div>
        <div className="fnaf-boot-skip">[ KLIK ATAU TEKAN ENTER ]</div>
      </div>
    </div>
  );
};
