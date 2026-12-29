import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { CaseItem, DeskCameraMode, StationId } from "../types";

interface DeskScene3DProps {
  activeCase: CaseItem;
  cameraMode: DeskCameraMode;
  requiredStations: StationId[];
  visitedStations: StationId[];
  audioTriggered: boolean;
  speakerVolume: number;
  earphoneOn: boolean;
  onSelectStation: (station: StationId) => void;
}

interface PinPos {
  x: number;
  y: number;
  visible: boolean;
}

const CAMERA_PRESETS: Record<
  DeskCameraMode,
  {
    pos: [number, number, number];
    target: [number, number, number];
    chairX: number;
    chairRot: number;
    lampX: number;
  }
> = {
  overview: { pos: [0.22, 2.02, 3.08], target: [0.24, 0.78, -0.04], chairX: 0.0, chairRot: 0.05, lampX: 0.25 },
  file: { pos: [-0.82, 1.24, 0.74], target: [-0.82, 0.88, -0.18], chairX: -0.82, chairRot: 0.04, lampX: -0.82 },
  hp: { pos: [-0.05, 1.24, 0.72], target: [-0.05, 0.88, -0.22], chairX: -0.05, chairRot: 0.0, lampX: -0.05 },
  link: { pos: [0.56, 1.28, 0.68], target: [0.82, 0.96, -0.30], chairX: 0.74, chairRot: -0.28, lampX: 0.82 },
  audio: { pos: [0.96, 1.22, 1.12], target: [1.66, 0.90, 0.24], chairX: 1.08, chairRot: -0.56, lampX: 1.60 },
};

const STATION_ANCHORS: Record<StationId, [number, number, number]> = {
  file: [-0.82, 1.14, -0.18],
  hp: [-0.05, 1.14, -0.22],
  link: [0.82, 1.26, -0.30],
  audio: [1.66, 1.22, 0.24],
};

function createWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#7C5438";
  ctx.fillRect(0, 0, 512, 512);

  for (let p = 0; p < 4; p++) {
    const y0 = p * 128;
    ctx.fillStyle = p % 2 === 0 ? "rgba(255,235,210,0.04)" : "rgba(20,10,5,0.06)";
    ctx.fillRect(0, y0, 512, 128);
    ctx.fillStyle = "rgba(32,18,10,0.35)";
    ctx.fillRect(0, y0, 512, 2);
  }
  for (let i = 0; i < 160; i++) {
    const y = Math.random() * 512;
    const h = 1 + Math.random() * 2;
    ctx.fillStyle = i % 3 === 0 ? "rgba(44,24,12,0.16)" : "rgba(218,175,130,0.08)";
    ctx.fillRect(0, y, 512, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCorkboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#B88B58";
  ctx.fillRect(0, 0, 512, 320);

  // Subtle cork speckles
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(80,45,20,0.14)" : "rgba(255,230,190,0.12)";
    ctx.fillRect(Math.random() * 512, Math.random() * 320, 3, 2);
  }

  // Red yarn strings connecting forensic cards
  ctx.strokeStyle = "#B92622";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(95, 92);
  ctx.lineTo(255, 165);
  ctx.lineTo(410, 88);
  ctx.moveTo(255, 165);
  ctx.lineTo(395, 232);
  ctx.stroke();

  const cards = [
    { x: 42, y: 48, w: 112, h: 98, bg: "#F3DA64", title: "MODUS .APK", sub: "Curi SMS OTP" },
    { x: 196, y: 110, w: 124, h: 112, bg: "#FAF7F2", title: "TARGET 2027", sub: "Cek 2 Stasiun!" },
    { x: 352, y: 42, w: 116, h: 94, bg: "#FCA5A5", title: "QRIS PALSU", sub: "Cek Merchant!" },
    { x: 340, y: 184, w: 122, h: 90, bg: "#DBEAFE", title: "STIKER 100dB", sub: "Vol <=20%!" },
  ];

  cards.forEach((c) => {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(c.x + 4, c.y + 4, c.w, c.h);
    ctx.fillStyle = c.bg;
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = "#161616";
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);

    // Pushpin
    ctx.beginPath();
    ctx.arc(c.x + c.w / 2, c.y + 12, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#B92622";
    ctx.fill();

    ctx.fillStyle = "#161616";
    ctx.font = "bold 14px monospace";
    ctx.fillText(c.title, c.x + 10, c.y + 44);
    ctx.font = "12px monospace";
    ctx.fillText(c.sub, c.x + 10, c.y + 68);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWallPosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 280;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#FAF7F2";
  ctx.fillRect(0, 0, 400, 280);

  ctx.fillStyle = "#F3DA64";
  ctx.fillRect(0, 0, 400, 56);
  ctx.fillStyle = "#161616";
  ctx.font = "bold 22px monospace";
  ctx.fillText("TAHANTIPU 2027", 20, 36);

  // Geometric zine eye + triangle mark
  ctx.beginPath();
  ctx.arc(100, 155, 42, 0, Math.PI * 2);
  ctx.fillStyle = "#1B55F5";
  ctx.fill();
  ctx.strokeStyle = "#161616";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(210, 198);
  ctx.lineTo(265, 102);
  ctx.lineTo(320, 198);
  ctx.closePath();
  ctx.fillStyle = "#F25C19";
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#161616";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("CEK SEBELUM KLIK!", 24, 248);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawScreenCanvas(
  ctx: CanvasRenderingContext2D,
  bg: string,
  title: string,
  lines: string[],
  accent: string
): void {
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 54);
  ctx.fillStyle = accent === "#1B55F5" || accent === "#075E54" ? "#FAF7F2" : "#161616";
  ctx.font = "bold 22px monospace";
  ctx.fillText(title.slice(0, 32), 20, 35);

  ctx.fillStyle = bg === "#EFEAE2" ? "#161616" : "#FAF7F2";
  ctx.font = "bold 19px monospace";
  lines.forEach((line, idx) => {
    ctx.fillText(line.slice(0, 36), 24, 106 + idx * 44);
  });
}

function drawVuCanvas(
  ctx: CanvasRenderingContext2D,
  overload: boolean,
  volume: number,
  earphoneOn: boolean
): void {
  ctx.fillStyle = overload ? "#F25C19" : "#F2B44B";
  ctx.fillRect(0, 0, 320, 200);
  ctx.strokeStyle = "#161616";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 312, 192);

  ctx.beginPath();
  ctx.arc(160, 175, 110, Math.PI * 1.18, Math.PI * 1.62);
  ctx.strokeStyle = "#161616";
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(160, 175, 110, Math.PI * 1.62, Math.PI * 1.82);
  ctx.strokeStyle = "#B92622";
  ctx.lineWidth = 9;
  ctx.stroke();

  const angle = overload ? -0.45 : earphoneOn ? -2.25 : -2.35 + (volume / 100) * 0.9;
  ctx.beginPath();
  ctx.moveTo(160, 175);
  ctx.lineTo(160 + Math.cos(angle) * 108, 175 + Math.sin(angle) * 108);
  ctx.strokeStyle = overload ? "#B92622" : "#161616";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(160, 175, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#161616";
  ctx.fill();

  ctx.fillStyle = "#161616";
  ctx.font = "bold 20px monospace";
  ctx.fillText(
    overload ? "PEAK +3dB!" : earphoneOn ? "EARPHONE ON" : `VOL ${volume}%`,
    18,
    32
  );
}

export const DeskScene3D: React.FC<DeskScene3DProps> = ({
  activeCase,
  cameraMode,
  requiredStations,
  visitedStations,
  audioTriggered,
  speakerVolume,
  earphoneOn,
  onSelectStation,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const cameraModeRef = useRef<DeskCameraMode>(cameraMode);
  cameraModeRef.current = cameraMode;
  const onSelectRef = useRef(onSelectStation);
  onSelectRef.current = onSelectStation;

  const screensUpdateRef = useRef<
    ((item: CaseItem, overload: boolean, vol: number, ear: boolean) => void) | null
  >(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [pins, setPins] = useState<Record<StationId, PinPos>>({
    file: { x: 20, y: 50, visible: true },
    hp: { x: 45, y: 50, visible: true },
    link: { x: 68, y: 45, visible: true },
    audio: { x: 84, y: 55, visible: true },
  });

  useEffect(() => {
    screensUpdateRef.current?.(activeCase, audioTriggered, speakerVolume, earphoneOn);
  }, [activeCase, audioTriggered, speakerVolume, earphoneOn]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#EFE8DA");

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      40
    );
    const initialPreset = CAMERA_PRESETS[cameraModeRef.current];
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 1.1;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minAzimuthAngle = -0.65;
    controls.maxAzimuthAngle = 0.65;
    controls.target.set(...initialPreset.target);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const hemi = new THREE.HemisphereLight("#FFF9EE", "#2D333E", 0.95);
    scene.add(hemi);

    const dirLight = new THREE.DirectionalLight("#FFF5E4", 1.35);
    dirLight.position.set(-2.4, 3.8, 2.8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 12;
    dirLight.shadow.camera.left = -2.8;
    dirLight.shadow.camera.right = 2.8;
    dirLight.shadow.camera.top = 2.5;
    dirLight.shadow.camera.bottom = -2.0;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    const lampSpot = new THREE.SpotLight("#FFD28A", 2.4, 4.4, Math.PI / 4, 0.45, 1.2);
    lampSpot.position.set(1.16, 1.48, -0.35);
    lampSpot.target.position.set(initialPreset.lampX, 0.77, -0.2);
    scene.add(lampSpot);
    scene.add(lampSpot.target);

    const woodTex = track(createWoodTexture());
    const woodMat = track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.04 }));
    const drawerWoodMat = track(new THREE.MeshStandardMaterial({ color: "#DFC89E", roughness: 0.75, metalness: 0.02 }));
    const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: "#23272F", roughness: 0.45, metalness: 0.45 }));
    const brushedMetalMat = track(new THREE.MeshStandardMaterial({ color: "#CBD5E1", roughness: 0.35, metalness: 0.65 }));
    const wallMat = track(new THREE.MeshStandardMaterial({ color: "#F2E9D8", roughness: 0.92, metalness: 0 }));
    const floorMat = track(new THREE.MeshStandardMaterial({ color: "#2E333B", roughness: 0.85, metalness: 0.05 }));
    const accentBlueMat = track(new THREE.MeshStandardMaterial({ color: "#2D74DA", roughness: 0.5, metalness: 0.1 }));
    const yellowStickyMat = track(new THREE.MeshStandardMaterial({ color: "#F3DA64", roughness: 0.85 }));

    const addBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      cast = true,
      receive = true
    ) => {
      const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      parent.add(mesh);
      return mesh;
    };

    // Diorama Floor Plinth & L-Walls
    addBox(scene, 5.2, 0.12, 3.2, floorMat, 0.25, -0.06, 0.1, false, true);
    addBox(scene, 5.2, 2.4, 0.12, wallMat, 0.25, 1.2, -1.44, false, true);
    addBox(scene, 0.12, 2.4, 3.2, wallMat, 2.79, 1.2, 0.1, false, true);
    addBox(scene, 5.08, 0.1, 0.03, darkMetalMat, 0.22, 0.05, -1.37, false, true);

    // Rich Corkboard with Yarn & Pinned Forensic Notes
    addBox(scene, 1.14, 0.74, 0.04, woodMat, -0.95, 1.48, -1.36, true, true);
    const corkTex = track(createCorkboardTexture());
    const corkMat = track(new THREE.MeshStandardMaterial({ map: corkTex, roughness: 0.9 }));
    addBox(scene, 1.04, 0.64, 0.02, corkMat, -0.95, 1.48, -1.335, false, true);

    // Rich Wall Zine Poster
    addBox(scene, 0.80, 0.58, 0.03, darkMetalMat, 0.22, 1.54, -1.36);
    const posterTex = track(createWallPosterTexture());
    const posterMat = track(new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.8 }));
    addBox(scene, 0.72, 0.50, 0.02, posterMat, 0.22, 1.54, -1.34);

    // Louvered Metal Wall Vent (Recessed frame + horizontal slats!)
    addBox(scene, 0.52, 0.34, 0.03, darkMetalMat, 1.36, 1.68, -1.36);
    for (let s = 0; s < 5; s++) {
      addBox(scene, 0.44, 0.022, 0.03, brushedMetalMat, 1.36, 1.56 + s * 0.06, -1.34);
    }

    // Main Desk + L-Return Side Desk
    addBox(scene, 2.58, 0.065, 1.06, woodMat, 0, 0.7425, -0.22);
    addBox(scene, 2.61, 0.025, 1.09, darkMetalMat, 0, 0.722, -0.22);
    addBox(scene, 2.38, 0.08, 0.9, darkMetalMat, 0, 0.67, -0.22);

    addBox(scene, 0.52, 0.64, 0.86, drawerWoodMat, -0.96, 0.32, -0.22);
    for (let d = 0; d < 4; d++) {
      const dy = 0.14 + d * 0.145;
      addBox(scene, 0.46, 0.11, 0.02, drawerWoodMat, -0.96, dy, 0.22);
      addBox(scene, 0.12, 0.018, 0.025, brushedMetalMat, -0.96, dy, 0.235);
    }

    addBox(scene, 0.075, 0.71, 0.075, darkMetalMat, 1.15, 0.355, 0.18);
    addBox(scene, 0.075, 0.71, 0.075, darkMetalMat, 1.15, 0.355, -0.62);
    addBox(scene, 0.055, 0.055, 0.8, darkMetalMat, 1.15, 0.18, -0.22);
    addBox(scene, 1.85, 0.05, 0.05, darkMetalMat, 0.22, 0.18, -0.58);

    addBox(scene, 0.92, 0.06, 1.28, woodMat, 1.74, 0.70, 0.18);
    addBox(scene, 0.94, 0.022, 1.30, darkMetalMat, 1.74, 0.68, 0.18);
    addBox(scene, 0.07, 0.67, 0.07, darkMetalMat, 2.12, 0.335, 0.74);
    addBox(scene, 0.07, 0.67, 0.07, darkMetalMat, 1.36, 0.335, 0.74);
    addBox(scene, 0.07, 0.67, 0.07, darkMetalMat, 2.12, 0.335, -0.38);

    const interactiveGroups: Array<{ station: StationId; group: THREE.Group }> = [];

    // Helper for dynamic live 3D screen canvases
    const makeDynamicScreen = () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 320;
      const ctx = c.getContext("2d")!;
      const tex = track(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      return { ctx, tex };
    };

    // STATION ①: LAPTOP BEDAH FILE
    const fileGroup = new THREE.Group();
    fileGroup.position.set(-0.82, 0.775, -0.18);
    addBox(fileGroup, 0.44, 0.022, 0.30, brushedMetalMat, 0, 0.011, 0);
    addBox(fileGroup, 0.36, 0.008, 0.14, darkMetalMat, 0, 0.024, 0.04);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.022, -0.145);
    lidPivot.rotation.x = -0.32;
    addBox(lidPivot, 0.44, 0.28, 0.016, brushedMetalMat, 0, 0.14, 0);
    const lapScr = makeDynamicScreen();
    const lapMat = track(
      new THREE.MeshStandardMaterial({ map: lapScr.tex, emissive: "#ffffff", emissiveMap: lapScr.tex, emissiveIntensity: 0.4 })
    );
    addBox(lidPivot, 0.40, 0.24, 0.006, lapMat, 0, 0.14, 0.008, false, false);
    fileGroup.add(lidPivot);
    addBox(fileGroup, 0.11, 0.018, 0.07, darkMetalMat, -0.32, 0.009, 0.08);
    scene.add(fileGroup);
    interactiveGroups.push({ station: "file", group: fileGroup });

    // STATION ②: LAYAR HP TARGET
    const hpGroup = new THREE.Group();
    hpGroup.position.set(-0.05, 0.775, -0.22);
    addBox(hpGroup, 0.82, 0.008, 0.48, accentBlueMat, 0, 0.004, 0.08, false, true);
    addBox(hpGroup, 0.10, 0.16, 0.10, darkMetalMat, -0.44, 0.08, -0.14);
    addBox(hpGroup, 0.10, 0.16, 0.10, darkMetalMat, 0.44, 0.08, -0.14);
    const cradle = new THREE.Group();
    cradle.position.set(0, 0.17, -0.08);
    cradle.rotation.x = -0.18;
    addBox(cradle, 0.48, 0.30, 0.028, darkMetalMat, 0, 0, 0);
    const hpScr = makeDynamicScreen();
    const hpMat = track(
      new THREE.MeshStandardMaterial({ map: hpScr.tex, emissive: "#ffffff", emissiveMap: hpScr.tex, emissiveIntensity: 0.36 })
    );
    addBox(cradle, 0.44, 0.25, 0.008, hpMat, 0, 0, 0.015, false, false);
    hpGroup.add(cradle);
    addBox(hpGroup, 0.09, 0.04, 0.12, darkMetalMat, 0, 0.02, -0.12);
    addBox(hpGroup, 0.38, 0.018, 0.13, brushedMetalMat, -0.05, 0.015, 0.18);
    addBox(hpGroup, 0.065, 0.026, 0.10, wallMat, 0.26, 0.018, 0.18);
    addBox(hpGroup, 0.10, 0.006, 0.10, yellowStickyMat, -0.32, 0.012, 0.22);
    scene.add(hpGroup);
    interactiveGroups.push({ station: "hp", group: hpGroup });

    // STATION ③: MONITOR LINK & QRIS
    const linkGroup = new THREE.Group();
    linkGroup.position.set(0.82, 0.775, -0.30);
    linkGroup.rotation.y = -0.32;
    addBox(linkGroup, 0.22, 0.018, 0.18, darkMetalMat, 0, 0.009, 0);
    addBox(linkGroup, 0.05, 0.16, 0.05, darkMetalMat, 0, 0.09, -0.04);
    addBox(linkGroup, 0.62, 0.36, 0.032, darkMetalMat, 0, 0.27, 0);
    const linkScr = makeDynamicScreen();
    const linkMat = track(
      new THREE.MeshStandardMaterial({ map: linkScr.tex, emissive: "#ffffff", emissiveMap: linkScr.tex, emissiveIntensity: 0.45 })
    );
    addBox(linkGroup, 0.57, 0.31, 0.008, linkMat, 0, 0.27, 0.016, false, false);
    scene.add(linkGroup);
    interactiveGroups.push({ station: "link", group: linkGroup });

    // Practical Swing-Arm Desk Lamp
    addBox(scene, 0.14, 0.02, 0.14, darkMetalMat, 1.18, 0.785, -0.48);
    addBox(scene, 0.025, 0.38, 0.025, darkMetalMat, 1.18, 0.98, -0.48);
    const upperArm = addBox(scene, 0.022, 0.34, 0.022, darkMetalMat, 1.10, 1.28, -0.38);
    upperArm.rotation.z = 0.52;
    upperArm.rotation.x = 0.45;
    const shade = new THREE.Mesh(track(new THREE.ConeGeometry(0.11, 0.15, 16)), accentBlueMat);
    shade.position.set(1.02, 1.38, -0.30);
    shade.rotation.z = 0.8;
    shade.castShadow = true;
    scene.add(shade);

    // STATION ④: RAK AUDIO PVM & VU METER
    const audioGroup = new THREE.Group();
    audioGroup.position.set(1.66, 0.73, 0.24);
    audioGroup.rotation.y = -0.58;
    addBox(audioGroup, 0.46, 0.40, 0.42, darkMetalMat, 0, 0.20, 0);
    const vuCanvas = document.createElement("canvas");
    vuCanvas.width = 320;
    vuCanvas.height = 200;
    const vuCtx = vuCanvas.getContext("2d")!;
    const vuTex = track(new THREE.CanvasTexture(vuCanvas));
    vuTex.colorSpace = THREE.SRGBColorSpace;
    const vuMat = track(
      new THREE.MeshStandardMaterial({ map: vuTex, emissive: "#ffffff", emissiveMap: vuTex, emissiveIntensity: 0.42 })
    );
    addBox(audioGroup, 0.36, 0.22, 0.012, vuMat, 0, 0.25, 0.21, false, false);
    const knob = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.042, 0.046, 0.032, 20)),
      brushedMetalMat
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.11, 0.08, 0.22);
    audioGroup.add(knob);
    addBox(audioGroup, 0.16, 0.04, 0.015, brushedMetalMat, -0.09, 0.08, 0.21);
    addBox(audioGroup, 0.01, 0.12, 0.14, yellowStickyMat, -0.232, 0.24, 0.04);

    // 3D Earphone Jack Indicator Cube on Audio Deck (glows green when earphoneOn)
    const earMat = track(new THREE.MeshStandardMaterial({ color: "#1E8E54", emissive: "#1E8E54", emissiveIntensity: 0.6 }));
    const earLed = addBox(audioGroup, 0.045, 0.045, 0.02, earMat, -0.18, 0.08, 0.215, false, false);
    scene.add(audioGroup);
    interactiveGroups.push({ station: "audio", group: audioGroup });

    // Sync all 4 3D screens to the active case!
    const updateAllScreens = (item: CaseItem, overload: boolean, vol: number, ear: boolean) => {
      drawScreenCanvas(
        lapScr.ctx,
        "#1B1D20",
        `${item.caseNumber} · FILE LAB`,
        item.fileLab
          ? [item.fileLab.fileName, item.fileLab.declaredType, "KLIK UNTUK BEDAH!"]
          : ["TIDAK ADA FILE .PDF/.APK", "Cek stasiun kuning lain."],
        "#F3DA64"
      );
      lapScr.tex.needsUpdate = true;

      drawScreenCanvas(
        hpScr.ctx,
        "#EFEAE2",
        `${item.caseNumber} · ${item.senderName}`,
        [item.roomContext, item.attachmentLabel, item.audioDeck ? "[STIKER BERSUARA!]" : "[PERIKSA PESAN]"],
        "#075E54"
      );
      hpScr.tex.needsUpdate = true;

      drawScreenCanvas(
        linkScr.ctx,
        "#1036A6",
        `${item.caseNumber} · X-RAY`,
        item.linkQris
          ? [item.linkQris.displayUrl, item.linkQris.domainAge, "AUDIT LINK & QRIS"]
          : ["TIDAK ADA URL / QRIS", "Lanjut ke stasiun wajib."],
        "#1B55F5"
      );
      linkScr.tex.needsUpdate = true;

      drawVuCanvas(vuCtx, overload, vol, ear);
      vuTex.needsUpdate = true;
      knob.rotation.y = ((vol - 50) / 50) * 1.4;
      earLed.visible = ear;
    };

    screensUpdateRef.current = updateAllScreens;
    updateAllScreens(activeCase, audioTriggered, speakerVolume, earphoneOn);

    // Mug & Potted Plant
    const mugMat = track(new THREE.MeshStandardMaterial({ color: "#F87171", roughness: 0.4 }));
    const mug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 16)), mugMat);
    mug.position.set(1.38, 0.778, -0.04);
    mug.castShadow = true;
    scene.add(mug);

    const potMat = track(new THREE.MeshStandardMaterial({ color: "#C26D4A", roughness: 0.85 }));
    const plantMat = track(new THREE.MeshStandardMaterial({ color: "#2E7D4F", roughness: 0.7 }));
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.052, 0.11, 14)), potMat);
    pot.position.set(1.52, 0.785, -0.34);
    pot.castShadow = true;
    scene.add(pot);
    const cactus = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.042, 0.09, 6, 10)), plantMat);
    cactus.position.set(1.52, 0.88, -0.34);
    cactus.castShadow = true;
    scene.add(cactus);

    // Foreground Sliding 3D Chair
    const chairGroup = new THREE.Group();
    chairGroup.position.set(initialPreset.chairX, 0, 0.72);
    chairGroup.rotation.y = initialPreset.chairRot;
    [
      [-0.19, 0.19],
      [0.19, 0.19],
      [-0.19, -0.19],
      [0.19, -0.19],
    ].forEach(([lx, lz]) => {
      addBox(chairGroup, 0.032, 0.44, 0.032, darkMetalMat, lx, 0.22, lz);
    });
    addBox(chairGroup, 0.46, 0.055, 0.44, darkMetalMat, 0, 0.45, 0);
    addBox(chairGroup, 0.028, 0.34, 0.028, darkMetalMat, -0.18, 0.62, 0.20);
    addBox(chairGroup, 0.028, 0.34, 0.028, darkMetalMat, 0.18, 0.62, 0.20);
    addBox(chairGroup, 0.44, 0.14, 0.035, woodMat, 0, 0.74, 0.21);
    scene.add(chairGroup);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownXY = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      for (const entry of interactiveGroups) {
        if (raycaster.intersectObject(entry.group, true).length > 0) {
          onSelectRef.current(entry.station);
          return;
        }
      }
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const getPresetForAspect = (mode: DeskCameraMode) => {
      const base = CAMERA_PRESETS[mode];
      if (mode !== "overview") return base;
      const aspect = Math.max(0.5, container.clientWidth) / Math.max(1, container.clientHeight);
      if (aspect >= 1.25) return base;
      const pull = Math.min(2.1, 1.38 / aspect);
      return {
        ...base,
        pos: [base.pos[0] + 0.14, base.pos[1] * (0.9 + pull * 0.18), base.pos[2] * pull] as [number, number, number],
        target: [0.35, 0.72, -0.04] as [number, number, number],
      };
    };

    let resizeRaf = 0;
    let rafId = 0;
    let lastMode: DeskCameraMode = cameraModeRef.current;
    let isFlying = false;
    const goalPos = new THREE.Vector3(...getPresetForAspect(cameraModeRef.current).pos);
    const goalTarget = new THREE.Vector3(...getPresetForAspect(cameraModeRef.current).target);
    camera.position.copy(goalPos);
    controls.target.copy(goalTarget);
    const projVec = new THREE.Vector3();
    let frameCounter = 0;

    const applyResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (cameraModeRef.current === "overview" && !isFlying) {
        const p = getPresetForAspect("overview");
        camera.position.set(...p.pos);
        controls.target.set(...p.target);
        controls.update();
      }
      renderer.render(scene, camera);
    };
    const handleResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(applyResize);
    };
    applyResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const mode = cameraModeRef.current;

      if (mode !== lastMode) {
        lastMode = mode;
        const p = getPresetForAspect(mode);
        goalPos.set(...p.pos);
        goalTarget.set(...p.target);
        isFlying = true;
      }

      controls.enabled = mode === "overview" && !isFlying;
      if (isFlying) {
        camera.position.lerp(goalPos, 0.09);
        controls.target.lerp(goalTarget, 0.09);
        if (camera.position.distanceTo(goalPos) < 0.015) {
          camera.position.copy(goalPos);
          controls.target.copy(goalTarget);
          isFlying = false;
        }
      }

      const targetChair = CAMERA_PRESETS[mode];
      chairGroup.position.x += (targetChair.chairX - chairGroup.position.x) * 0.09;
      chairGroup.rotation.y += (targetChair.chairRot - chairGroup.rotation.y) * 0.09;
      lampSpot.target.position.x += (targetChair.lampX - lampSpot.target.position.x) * 0.08;

      controls.update();
      renderer.render(scene, camera);

      frameCounter++;
      if (frameCounter % 2 === 0) {
        const nextPins: Record<StationId, PinPos> = {
          file: { x: 20, y: 50, visible: false },
          hp: { x: 45, y: 50, visible: false },
          link: { x: 68, y: 45, visible: false },
          audio: { x: 84, y: 55, visible: false },
        };
        (Object.keys(STATION_ANCHORS) as StationId[]).forEach((st) => {
          const [ax, ay, az] = STATION_ANCHORS[st];
          projVec.set(ax, ay, az).project(camera);
          const px = (projVec.x * 0.5 + 0.5) * 100;
          const py = (-projVec.y * 0.5 + 0.5) * 100;
          nextPins[st] = {
            x: Math.max(6, Math.min(92, px)),
            y: Math.max(10, Math.min(88, py)),
            visible: projVec.z < 1 && px >= -5 && px <= 105,
          };
        });
        setPins(nextPins);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="desk-3d-fallback">
        <p>Mode 3D WebGL tidak tersedia di perangkat ini — pilih stasiun meja di bawah:</p>
        <div className="station-jump-row">
          {(["file", "hp", "link", "audio"] as StationId[]).map((st, idx) => (
            <button key={st} type="button" className="jump-btn" onClick={() => onSelectStation(st)}>
              [{idx + 1}] {st.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="desk-3d-stage">
      <div ref={mountRef} className="desk-3d-canvas" />

      {cameraMode === "overview" && (
        <div className="desk-3d-pins" aria-label="Titik Stasiun Meja Kerja 3D">
          {(
            [
              ["file", "1", "Bedah File"],
              ["hp", "2", "Layar HP"],
              ["link", "3", "Link & QRIS"],
              ["audio", "4", "Rak Audio"],
            ] as [StationId, string, string][]
          ).map(([st, num, label]) => {
            const p = pins[st];
            const req = requiredStations.includes(st);
            const done = visitedStations.includes(st);
            if (!p.visible) return null;
            return (
              <button
                key={st}
                type="button"
                className={`pin-3d-btn ${req && !done ? "is-req" : ""} ${done ? "is-done" : ""}`}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                onClick={() => onSelectStation(st)}
              >
                <span className="pin-num">{num}</span>
                <span className="pin-lbl">{label}</span>
                {req && !done && <span className="pin-alert">PERIKSA!</span>}
              </button>
            );
          })}

          <div className="desk-3d-orbit-hint">
            Geser mouse untuk memutar sudut meja 3D · Klik objek 1–4 untuk duduk
          </div>
        </div>
      )}
    </div>
  );
};
