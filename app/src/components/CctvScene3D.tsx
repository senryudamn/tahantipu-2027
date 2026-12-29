import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { CctvCameraId } from "../types";

interface CctvScene3DProps {
  activeCam: CctvCameraId;
  intelSpotted: boolean;
  intelStage: "none" | "far" | "near" | "door";
}

const BASE_URL = import.meta.env?.BASE_URL ?? "/";

function createNvCheckFloor(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const sz = 32;
  for (let y = 0; y < 256; y += sz) {
    for (let x = 0; x < 256; x += sz) {
      const dark = ((x + y) / sz) % 2 === 0;
      ctx.fillStyle = dark ? "#04140A" : "#0D2B17";
      ctx.fillRect(x, y, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const CctvScene3D: React.FC<CctvScene3DProps> = ({
  activeCam,
  intelSpotted,
  intelStage,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ activeCam, intelSpotted, intelStage });
  stateRef.current = { activeCam, intelSpotted, intelStage };
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" });
    } catch {
      setFallback(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#030D07");
    scene.fog = new THREE.FogExp2("#030D07", 0.14);

    const camera = new THREE.PerspectiveCamera(
      54,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      24
    );
    camera.position.set(0, 1.85, 2.8);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(r: T): T => {
      disposables.push(r);
      return r;
    };

    const nvAmbient = new THREE.AmbientLight("#34D399", 0.36);
    scene.add(nvAmbient);

    const camFlash = new THREE.SpotLight("#86EFAC", 4.2, 11, Math.PI / 3.2, 0.45, 1.2);
    camFlash.position.set(0, 1.9, 2.7);
    scene.add(camFlash);
    scene.add(camFlash.target);

    const ceilingBulb = new THREE.PointLight("#6EE7B7", 1.8, 6.5, 1.5);
    ceilingBulb.position.set(0, 2.25, -0.4);
    scene.add(ceilingBulb);

    const floorTex = track(createNvCheckFloor());
    const floorMat = track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 }));
    const wallMat = track(new THREE.MeshStandardMaterial({ color: "#0B2415", roughness: 0.88 }));
    const metalMat = track(new THREE.MeshStandardMaterial({ color: "#0F341E", roughness: 0.42, metalness: 0.6 }));
    const trimMat = track(new THREE.MeshStandardMaterial({ color: "#1B5E37", roughness: 0.6 }));
    const redLedMat = track(new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 1.5 }));
    const greenLedMat = track(new THREE.MeshStandardMaterial({ color: "#34D399", emissive: "#34D399", emissiveIntensity: 1.3 }));
    const streetLampMat = track(new THREE.MeshStandardMaterial({ color: "#A7F3D0", emissive: "#6EE7B7", emissiveIntensity: 1.6 }));

    const makeBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number
    ) => {
      const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };

    // Room 1: CAM 01 Left Corridor
    const cam1Group = new THREE.Group();
    makeBox(cam1Group, 3.2, 0.1, 7.2, floorMat, 0, -0.05, -0.6);
    makeBox(cam1Group, 0.14, 2.6, 7.2, wallMat, -1.55, 1.3, -0.6);
    makeBox(cam1Group, 0.14, 2.6, 7.2, wallMat, 1.55, 1.3, -0.6);
    makeBox(cam1Group, 3.2, 2.6, 0.14, wallMat, 0, 1.3, -4.1);
    makeBox(cam1Group, 3.2, 0.1, 7.2, metalMat, 0, 2.55, -0.6);
    // Side observation window jamb + overhead pipe + wall poster
    makeBox(cam1Group, 0.18, 2.1, 1.1, metalMat, 1.44, 1.05, 0.4);
    makeBox(cam1Group, 0.14, 0.12, 6.8, trimMat, -1.35, 2.28, -0.6);
    makeBox(cam1Group, 0.04, 0.65, 0.52, trimMat, -1.46, 1.42, -0.8);
    scene.add(cam1Group);

    // Room 2: CAM 02 Right Corridor & Service Glass
    const cam2Group = new THREE.Group();
    makeBox(cam2Group, 3.2, 0.1, 7.2, floorMat, 0, -0.05, -0.6);
    makeBox(cam2Group, 0.14, 2.6, 7.2, wallMat, -1.55, 1.3, -0.6);
    makeBox(cam2Group, 0.14, 2.6, 7.2, wallMat, 1.55, 1.3, -0.6);
    makeBox(cam2Group, 3.2, 2.6, 0.14, wallMat, 0, 1.3, -4.1);
    makeBox(cam2Group, 3.2, 0.1, 7.2, metalMat, 0, 2.55, -0.6);
    // Barred observation aperture + junction panel on right wall
    makeBox(cam2Group, 0.18, 2.1, 1.1, metalMat, -1.44, 1.05, 0.5);
    makeBox(cam2Group, 0.12, 0.52, 0.38, trimMat, 1.45, 1.35, -0.7);
    for (let b = -1; b <= 1; b++) {
      makeBox(cam2Group, 0.05, 1.1, 0.05, trimMat, -1.42, 1.35, -1.1 + b * 0.28);
    }
    scene.add(cam2Group);

    // Room 3: CAM 03 Server Rack Hall (PDNS 2026)
    const cam3Group = new THREE.Group();
    makeBox(cam3Group, 4.4, 0.1, 7.2, floorMat, 0, -0.05, -0.6);
    makeBox(cam3Group, 0.14, 2.7, 7.2, wallMat, -2.15, 1.35, -0.6);
    makeBox(cam3Group, 0.14, 2.7, 7.2, wallMat, 2.15, 1.35, -0.6);
    makeBox(cam3Group, 4.4, 2.7, 0.14, wallMat, 0, 1.35, -4.1);
    makeBox(cam3Group, 4.4, 0.1, 7.2, metalMat, 0, 2.65, -0.6);
    const serverLeds: THREE.Mesh[] = [];
    [-1.28, 1.28].forEach((rx) => {
      [-2.2, -0.6].forEach((rz) => {
        makeBox(cam3Group, 0.72, 2.05, 0.75, metalMat, rx, 1.025, rz);
        for (let u = 0; u < 5; u++) {
          const led = makeBox(
            cam3Group,
            0.06,
            0.04,
            0.03,
            u % 2 === 0 ? greenLedMat : redLedMat,
            rx > 0 ? rx - 0.37 : rx + 0.37,
            0.52 + u * 0.30,
            rz + 0.18
          );
          serverLeds.push(led);
        }
      });
    });
    makeBox(cam3Group, 0.8, 0.12, 6.2, trimMat, 0, 2.38, -0.8); // overhead cable tray
    scene.add(cam3Group);

    // Room 4: CAM 04 Outdoor Night Gate
    const cam4Group = new THREE.Group();
    makeBox(cam4Group, 7.0, 0.1, 8.2, floorMat, 0, -0.05, -1.0);
    makeBox(cam4Group, 6.2, 2.1, 0.12, metalMat, 0, 1.05, -3.9);
    for (let px = -2.4; px <= 2.4; px += 0.6) {
      makeBox(cam4Group, 0.08, 2.3, 0.14, trimMat, px, 1.15, -3.85);
    }
    // Tall yard security lamppost
    makeBox(cam4Group, 0.12, 2.85, 0.12, trimMat, -1.65, 1.42, -2.2);
    makeBox(cam4Group, 0.65, 0.08, 0.12, trimMat, -1.35, 2.82, -2.2);
    makeBox(cam4Group, 0.24, 0.09, 0.18, streetLampMat, -1.08, 2.76, -2.2);
    scene.add(cam4Group);

    // Real Blurred Portrait 3D Intel Entity inside CCTV Rooms
    const loader = new THREE.TextureLoader();
    const intelTex = track(loader.load(`${BASE_URL}intel/intel-blurred.jpg`));
    intelTex.colorSpace = THREE.SRGBColorSpace;
    const intelMat = track(
      new THREE.MeshStandardMaterial({
        map: intelTex,
        emissive: "#052e16",
        emissiveIntensity: 0.45,
        roughness: 0.65,
      })
    );
    const intelGroup = new THREE.Group();
    makeBox(intelGroup, 0.72, 0.96, 0.06, wallMat, 0, 1.12, -0.04);
    const facePlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.68, 0.92)), intelMat);
    facePlane.position.set(0, 1.12, 0.005);
    intelGroup.add(facePlane);
    makeBox(intelGroup, 0.56, 0.64, 0.22, metalMat, 0, 0.34, 0);
    scene.add(intelGroup);

    let rafId = 0;
    let resizeRaf = 0;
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
      const t = now * 0.001;
      const { activeCam: camId, intelSpotted: spotted, intelStage: stage } = stateRef.current;

      cam1Group.visible = camId === "cam1";
      cam2Group.visible = camId === "cam2";
      cam3Group.visible = camId === "cam3";
      cam4Group.visible = camId === "cam4";

      // Classic motorized FNAF ceiling security camera horizontal pan
      const panAngle = Math.sin(t * 0.48) * 0.22;
      camera.position.set(Math.sin(panAngle) * 0.2, 1.88, 2.75);
      camera.lookAt(Math.sin(panAngle) * 1.4, 1.05, -2.0);
      camFlash.target.position.set(Math.sin(panAngle) * 1.4, 1.0, -2.0);

      // Subtle eerie flicker on hallway bulb
      ceilingBulb.intensity = 1.65 + (Math.sin(t * 17) > 0.92 ? -0.9 : Math.sin(t * 3.1) * 0.15);

      serverLeds.forEach((led, idx) => {
        led.visible = Math.sin(t * 5 + idx * 1.7) > -0.35;
      });

      intelGroup.visible = spotted && stage !== "none";
      if (intelGroup.visible) {
        const zDepth = stage === "door" ? 0.65 : stage === "near" ? -1.05 : -2.55;
        const xShift = stage === "door" ? 0.06 : stage === "near" ? -0.22 : 0.28;
        intelGroup.position.set(xShift + Math.sin(t * 1.4) * 0.03, 0, zDepth);
        intelGroup.rotation.y = Math.sin(t * 0.9) * 0.08;
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div className="cctv-3d-fallback">
        <span>FEED 3D CCTV OFFLINE · GUNAKAN SAKELAR PINTU [Q/E]</span>
      </div>
    );
  }

  return <div ref={mountRef} className="cctv-3d-canvas" aria-hidden="true" />;
};
