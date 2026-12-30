import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { DifficultyLevel } from "../types";
import { DIFFICULTY_PRESETS } from "../utils/engine";
import { createIntelCharacter3D } from "../utils/intelModel3d";
import { playPlasticBagRustle } from "../utils/audio";

interface JumpscareOverlayProps {
  kidnapReason: string;
  difficulty: DifficultyLevel;
  muted: boolean;
  onRetry: () => void;
  onMenu: () => void;
}

type JumpscarePhase = "lunge" | "bagged" | "static";

const BASE_URL = import.meta.env?.BASE_URL ?? "/";

export const JumpscareOverlay: React.FC<JumpscareOverlayProps> = ({
  kidnapReason,
  difficulty,
  muted,
  onRetry,
  onMenu,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<JumpscarePhase>("lunge");
  const diffLabel = DIFFICULTY_PRESETS[difficulty].label;

  useEffect(() => {
    const tBag = window.setTimeout(() => {
      playPlasticBagRustle(muted);
      setPhase("bagged");
    }, 1250);

    const tStatic = window.setTimeout(() => {
      setPhase("static");
    }, 3050);

    return () => {
      window.clearTimeout(tBag);
      window.clearTimeout(tStatic);
    };
  }, [muted]);

  // Dedicated high-drama 3D Three.js Jumpscare Lunge Scene during Phase 1 & 2
  useEffect(() => {
    if (phase === "static") return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#030407");
    scene.fog = new THREE.FogExp2("#030407", 0.25);

    const camera = new THREE.PerspectiveCamera(
      52,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.05,
      20
    );
    camera.position.set(0, 1.62, 1.85);
    camera.lookAt(0, 1.58, 0);

    // Harsh horror under-chin strobe light + dark red rim beacon
    const underFlash = new THREE.SpotLight("#FFF1D6", 6.5, 6, Math.PI / 2.6, 0.5, 1.1);
    underFlash.position.set(0, 0.95, 1.45);
    underFlash.target.position.set(0, 1.56, 0.4);
    scene.add(underFlash);
    scene.add(underFlash.target);

    const crimsonRim = new THREE.PointLight("#EF4444", 3.4, 5, 1.2);
    crimsonRim.position.set(-0.65, 1.9, -0.35);
    scene.add(crimsonRim);

    const intelRig = createIntelCharacter3D({ showBag: true });
    intelRig.root.position.set(0, 0, -1.4);
    scene.add(intelRig.root);

    let rafId = 0;
    let resizeRaf = 0;
    const t0 = performance.now();

    const applyResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(applyResize);
    };
    applyResize();
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const elapsed = (now - t0) / 1000;
      const lungeProgress = Math.min(1, elapsed / 0.52);
      const easeOut = 1 - Math.pow(1 - lungeProgress, 3);

      // Lunge aggressively straight into player's eyes while arms & plastic bag expand toward lens
      const zPos = -1.35 + easeOut * 2.38;
      intelRig.root.position.z = zPos;
      intelRig.updatePose(elapsed, "lunge");

      // Violent first-person head recoil + harsh strobe light
      const shakeX = Math.sin(elapsed * 52) * 0.045;
      const shakeY = Math.cos(elapsed * 47) * 0.038;
      camera.position.set(shakeX, 1.62 + shakeY, 1.85);
      camera.lookAt(shakeX * 0.4, 1.56 + shakeY * 0.5, zPos);

      underFlash.intensity = 4.8 + (Math.sin(elapsed * 60) > 0 ? 3.5 : 0);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      intelRig.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [phase]);

  return (
    <div
      className={`abduction-stage phase-${phase}`}
      role="alertdialog"
      aria-modal="true"
      aria-label="Adegan Penculikan Intel"
    >
      {/* Real-Time 3D Character Lunge Canvas */}
      {phase !== "static" && <div ref={mountRef} className="abduction-3d-canvas" />}

      {/* Stage 2: First-Person Crinkled Black Plastic Bag Pulling Down Over Head */}
      {phase === "bagged" && (
        <div className="plastic-bag-pov" aria-hidden="true">
          <div className="plastic-bag-sheen" />
          <svg
            viewBox="0 0 1280 800"
            preserveAspectRatio="none"
            className="plastic-bag-creases"
          >
            <defs>
              <radialGradient id="bagCore" cx="50%" cy="46%" r="65%">
                <stop offset="0%" stopColor="#0e1118" stopOpacity="0.82" />
                <stop offset="68%" stopColor="#05070b" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#000000" stopOpacity="1" />
              </radialGradient>
            </defs>
            <rect width="1280" height="800" fill="url(#bagCore)" />
            <path
              d="M0,120 Q340,260 640,140 T1280,180"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="8"
              fill="none"
            />
            <path
              d="M120,0 Q420,410 210,800 M1120,0 Q860,380 1050,800"
              stroke="rgba(255,255,255,0.10)"
              strokeWidth="12"
              fill="none"
            />
            <path
              d="M0,560 Q480,430 780,580 T1280,490"
              stroke="rgba(226,232,240,0.09)"
              strokeWidth="16"
              fill="none"
            />
          </svg>
          <div className="plastic-suffocate-vignette" />
          <div className="plastic-caption">[ KRESEK HITAM MENUTUP KEPALAMU — KONTAK POS TERPUTUS ]</div>
        </div>
      )}

      {/* Stage 3: Pure FNAF-Style Minimalist TV Static Signal Lost Screen (ZERO Slop Card!) */}
      {phase === "static" && (
        <div className="fnaf-static-gameover">
          <div className="fnaf-static-noise" aria-hidden="true" />
          <div className="fnaf-static-scanlines" aria-hidden="true" />
          <img
            src={`${BASE_URL}intel/intel-face-cutout.png`}
            alt="Sosok Penculik Intel"
            className="fnaf-static-face"
          />
          <div className="fnaf-static-inner">
            <span className="fnaf-signal-tag">CAM 00 // SIGNAL LOST</span>
            <h1 className="fnaf-gameover-title">TERTANGKAP</h1>
            <p className="fnaf-gameover-reason">{kidnapReason}</p>
            <div className="fnaf-gameover-actions">
              <button type="button" className="fnaf-nav-item primary" onClick={onRetry}>
                <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
                <span>Ulangi Shift ({diffLabel})</span>
              </button>
              <button type="button" className="fnaf-nav-item" onClick={onMenu}>
                <span className="fnaf-nav-chev" aria-hidden="true">&gt;&gt;</span>
                <span>Menu Utama</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
