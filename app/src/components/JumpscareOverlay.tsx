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
  const phaseRef = useRef<JumpscarePhase>("lunge");
  const [phase, setPhase] = useState<JumpscarePhase>("lunge");
  phaseRef.current = phase;
  const diffLabel = DIFFICULTY_PRESETS[difficulty].label;

  useEffect(() => {
    const tBag = window.setTimeout(() => {
      playPlasticBagRustle(muted);
      setPhase("bagged");
    }, 1200);

    const tStatic = window.setTimeout(() => {
      setPhase("static");
    }, 3150);

    return () => {
      window.clearTimeout(tBag);
      window.clearTimeout(tStatic);
    };
  }, [muted]);

  // Dedicated 3D Jumpscare Lunge inside darkened office + 3D Enveloping Black Plastic Bag Mesh!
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
    scene.fog = new THREE.FogExp2("#030407", 0.22);

    const camera = new THREE.PerspectiveCamera(
      54,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.04,
      20
    );
    camera.position.set(0, 1.56, 1.95);
    camera.lookAt(0, 1.50, 0);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(r: T): T => {
      disposables.push(r);
      return r;
    };

    // Dark Pos Jaga Doorframe & Wall Backdrop behind Intel so lunge stays inside the security office
    const wallMat = track(new THREE.MeshStandardMaterial({ color: "#12151E", roughness: 0.9 }));
    const frameMat = track(new THREE.MeshStandardMaterial({ color: "#1E2432", roughness: 0.5 }));
    const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 3.2, 0.2)), wallMat);
    backWall.position.set(0, 1.4, -2.4);
    scene.add(backWall);
    [-0.95, 0.95].forEach((px) => {
      const jamb = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.0, 0.35)), frameMat);
      jamb.position.set(px, 1.4, -1.35);
      scene.add(jamb);
    });

    // Harsh Horror Flashlight + Crimson Hall Rim
    const underFlash = new THREE.SpotLight("#FFE8C8", 7.2, 7.5, Math.PI / 2.4, 0.55, 1.0);
    underFlash.position.set(0, 0.95, 1.55);
    underFlash.target.position.set(0, 1.48, 0.2);
    scene.add(underFlash);
    scene.add(underFlash.target);

    const crimsonRim = new THREE.PointLight("#EF4444", 3.8, 5.5, 1.2);
    crimsonRim.position.set(-0.75, 1.85, -0.5);
    scene.add(crimsonRim);

    const intelRig = createIntelCharacter3D({ showBag: true });
    intelRig.root.position.set(0, 0, -1.45);
    scene.add(intelRig.root);

    // 3D Gloved Grabbing Hands + Crinkled Interior Black Plastic Sack Mesh that pulls over camera
    const gloveMat = track(new THREE.MeshStandardMaterial({ color: "#090B10", roughness: 0.45 }));
    const grabHands = new THREE.Group();
    [-0.24, 0.24].forEach((hx) => {
      const arm = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.052, 0.34, 6, 10)), gloveMat);
      arm.position.set(hx, 1.42, 1.38);
      arm.rotation.x = Math.PI / 2.4;
      arm.rotation.z = hx < 0 ? -0.22 : 0.22;
      grabHands.add(arm);
    });
    scene.add(grabHands);

    // 3D Displaced Crinkled Plastic Sack surrounding the camera in Phase 2 (`bagged`)
    const bagGeom = track(new THREE.SphereGeometry(1.15, 24, 18));
    const posAttr = bagGeom.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      const vz = posAttr.getZ(i);
      const wrinkle = 0.88 + 0.18 * Math.sin(vx * 9 + vy * 7) * Math.cos(vz * 11);
      posAttr.setXYZ(i, vx * wrinkle, vy * wrinkle, vz * wrinkle);
    }
    bagGeom.computeVertexNormals();
    const plasticInteriorMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#06080D",
        roughness: 0.20,
        metalness: 0.18,
        clearcoat: 0.95,
        clearcoatRoughness: 0.15,
        flatShading: true,
        side: THREE.BackSide,
      })
    );
    const bagEnclosure = new THREE.Mesh(bagGeom, plasticInteriorMat);
    bagEnclosure.position.set(0, 1.56, 1.95);
    bagEnclosure.visible = false;
    scene.add(bagEnclosure);

    const interiorGlint = new THREE.PointLight("#F87171", 2.2, 2.5, 1.2);
    interiorGlint.position.set(0.35, 1.85, 2.2);
    scene.add(interiorGlint);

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
      const curPhase = phaseRef.current;

      if (curPhase === "lunge") {
        const lungeProgress = Math.min(1, elapsed / 0.55);
        const easeOut = 1 - Math.pow(1 - lungeProgress, 3);
        const zPos = -1.4 + easeOut * 2.45;
        intelRig.root.position.z = zPos;
        intelRig.updatePose(elapsed, "lunge");

        grabHands.position.z = -0.35 + easeOut * 0.48;
        grabHands.position.y = Math.sin(elapsed * 24) * 0.03;

        const shakeX = Math.sin(elapsed * 48) * 0.042;
        const shakeY = Math.cos(elapsed * 43) * 0.034;
        camera.position.set(shakeX, 1.56 + shakeY, 1.95);
        camera.lookAt(shakeX * 0.35, 1.50 + shakeY * 0.4, zPos);
        camera.rotation.z = Math.sin(elapsed * 22) * 0.09;

        underFlash.intensity = 5.2 + (Math.sin(elapsed * 58) > 0 ? 3.8 : 0);
        bagEnclosure.visible = false;
      } else {
        // Phase 2: Bagged — camera is now inside the tightening crumpled black plastic bag!
        const bagT = Math.max(0, elapsed - 1.2);
        const tighten = Math.max(0.28, 1.0 - bagT * 0.36);
        bagEnclosure.visible = true;
        bagEnclosure.scale.set(tighten, tighten * (0.95 + Math.sin(bagT * 11) * 0.06), tighten);
        bagEnclosure.rotation.y = Math.sin(bagT * 5.2) * 0.14;
        bagEnclosure.rotation.z = Math.cos(bagT * 4.4) * 0.11;

        const struggleX = Math.sin(bagT * 18) * 0.025;
        const struggleY = Math.cos(bagT * 14) * 0.022;
        camera.position.set(struggleX, 1.56 + struggleY, 1.95);
        camera.lookAt(struggleX * 2, 1.54 + struggleY * 2, 0.9);
        interiorGlint.intensity = Math.max(0, 2.4 - bagT * 1.25);
        underFlash.intensity = 0.2;
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      intelRig.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [phase === "static"]);

  return (
    <div
      className={`abduction-stage phase-${phase}`}
      role="alertdialog"
      aria-modal="true"
      aria-label="Adegan Penculikan Intel"
    >
      {phase !== "static" && <div ref={mountRef} className="abduction-3d-canvas" />}

      {phase === "bagged" && (
        <div className="plastic-bag-pov" aria-hidden="true">
          <div className="plastic-bag-sheen" />
          <div className="plastic-suffocate-vignette" />
          <div className="plastic-caption">[ KRESEK HITAM MENUTUP KEPALAMU — KONTAK POS TERPUTUS ]</div>
        </div>
      )}

      {phase === "static" && (
        <div className="fnaf-static-gameover">
          <div className="fnaf-static-noise" aria-hidden="true" />
          <div className="fnaf-static-scanlines" aria-hidden="true" />
          <img
            src={`${BASE_URL}intel/intel-face-cutout.png`}
            alt="Sosok Penculik Intel Tersensor"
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
