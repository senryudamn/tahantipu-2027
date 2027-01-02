import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { CaseItem, DeskCameraMode, StationId } from "../types";
import { createIntelCharacter3D } from "../utils/intelModel3d";

interface DeskScene3DProps {
  activeCase: CaseItem;
  cameraMode: DeskCameraMode;
  requiredStations: StationId[];
  visitedStations: StationId[];
  audioTriggered: boolean;
  speakerVolume: number;
  earphoneOn: boolean;
  lampOn?: boolean;
  threatActive?: boolean;
  powerBrownout?: boolean;
  blackoutActive?: boolean;
  breakerLoadingPct?: number | null;
  shiftClockText?: string;
  leftDoorClosed?: boolean;
  rightDoorClosed?: boolean;
  leftLightOn?: boolean;
  rightLightOn?: boolean;
  intelAtLeftDoor?: boolean;
  intelAtRightDoor?: boolean;
  onSelectStation: (station: StationId) => void;
  onToggleLeftDoor?: () => void;
  onToggleRightDoor?: () => void;
  onToggleLeftLight?: () => void;
  onToggleRightLight?: () => void;
  onFlipBreaker?: () => void;
  onPosterHonk?: () => void;
}

type WorldActionId =
  | StationId
  | "left-door"
  | "left-light"
  | "right-door"
  | "right-light"
  | "breaker"
  | "poster-honk";

const ACTION_HINTS: Record<WorldActionId, string> = {
  file: "KLIK · LAPTOP BEDAH FILE [1]",
  hp: "KLIK · LAYAR HP & CHAT [2]",
  link: "KLIK · MONITOR CEK FAKTA & URL [3]",
  audio: "KLIK · RAK AUDIO PVM [4]",
  "left-door": "KLIK · KUNCI / BUKA PINTU KIRI [Q]",
  "left-light": "KLIK · SENTER LORONG KIRI [F]",
  "right-door": "KLIK · KUNCI / BUKA PINTU KANAN [E]",
  "right-light": "KLIK · SENTER LORONG KANAN [G]",
  breaker: "KLIK · TEKAN TOMBOL SEKRING",
  "poster-honk": "POS JAGA · BOOP",
};

const CAMERA_PRESETS: Record<
  DeskCameraMode,
  {
    pos: [number, number, number];
    target: [number, number, number];
    lampX: number;
  }
> = {
  overview: { pos: [0.0, 1.29, 1.18], target: [0.0, 1.05, -0.45], lampX: 0.1 },
  file: { pos: [-0.82, 1.14, 0.44], target: [-0.82, 0.90, -0.18], lampX: -0.82 },
  hp: { pos: [-0.04, 1.13, 0.40], target: [-0.04, 0.89, -0.20], lampX: -0.04 },
  link: { pos: [0.58, 1.16, 0.44], target: [0.76, 0.96, -0.24], lampX: 0.76 },
  audio: { pos: [1.04, 1.12, 0.82], target: [1.56, 0.90, 0.18], lampX: 1.56 },
};

function createWalnutWoodTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext("2d")!;
  ctx.fillStyle = "#483123";
  ctx.fillRect(0, 0, 512, 512);

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext("2d")!;
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 512, 512);

  for (let p = 0; p < 6; p++) {
    const y0 = p * 85;
    ctx.fillStyle = p % 2 === 0 ? "rgba(255,210,170,0.035)" : "rgba(10,6,4,0.09)";
    ctx.fillRect(0, y0, 512, 85);
    ctx.fillStyle = "rgba(14,8,5,0.45)";
    ctx.fillRect(0, y0, 512, 2);
    bCtx.fillStyle = "#464646";
    bCtx.fillRect(0, y0, 512, 2);
  }
  for (let i = 0; i < 280; i++) {
    const y = (i * 19.7) % 512;
    ctx.fillStyle = i % 3 === 0 ? "rgba(18,9,4,0.22)" : "rgba(165,115,78,0.08)";
    ctx.fillRect(0, y, 512, 1 + (i % 3));
    bCtx.fillStyle = i % 2 === 0 ? "#6A6A6A" : "#969696";
    bCtx.fillRect(0, y, 512, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

function createFnafWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#20242D";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 520; i++) {
    const x = (i * 67) % 512;
    const y = (i * 131) % 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.022)" : "rgba(0,0,0,0.055)";
    ctx.fillRect(x, y, 26, 16);
  }

  ctx.fillStyle = "#14171F";
  ctx.fillRect(0, 290, 512, 222);
  ctx.fillStyle = "#991B1B";
  ctx.fillRect(0, 276, 512, 8);
  ctx.fillRect(0, 314, 512, 6);

  const sq = 16;
  for (let row = 0; row < 2; row++) {
    for (let tx = 0; tx < 512; tx += sq) {
      const dark = (tx / sq + row) % 2 === 0;
      ctx.fillStyle = dark ? "#0E1117" : "#D4D8DF";
      ctx.fillRect(tx, 284 + row * sq, sq, sq);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const size = 64;
  for (let y = 0; y < 512; y += size) {
    for (let x = 0; x < 512; x += size) {
      const dark = ((x + y) / size) % 2 === 0;
      ctx.fillStyle = dark ? "#11141B" : "#252A35";
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = "rgba(0,0,0,0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCorkboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#8A623A";
  ctx.fillRect(0, 0, 512, 320);

  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(40,20,10,0.22)" : "rgba(255,220,170,0.09)";
    ctx.fillRect((i * 41) % 512, (i * 83) % 320, 3, 2);
  }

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
    { x: 196, y: 110, w: 124, h: 112, bg: "#FAF7F2", title: "SHIFT 2027", sub: "00:00 - 06:00" },
    { x: 352, y: 42, w: 116, h: 94, bg: "#FCA5A5", title: "AI & TIMPAAN", sub: "Scan ELA / Hive" },
    { x: 340, y: 184, w: 122, h: 90, bg: "#DBEAFE", title: "STIKER 100dB", sub: "Vol <=20%!" },
  ];

  cards.forEach((c) => {
    ctx.fillStyle = "rgba(0,0,0,0.24)";
    ctx.fillRect(c.x + 4, c.y + 4, c.w, c.h);
    ctx.fillStyle = c.bg;
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = "#161616";
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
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

function createCelebratePosterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 520;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#141822";
  ctx.fillRect(0, 0, 400, 520);
  ctx.strokeStyle = "#F3DA64";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 380, 500);

  ctx.fillStyle = "#F3DA64";
  ctx.fillRect(24, 24, 352, 66);
  ctx.fillStyle = "#141822";
  ctx.font = "bold 30px monospace";
  ctx.fillText("POS JAGA SIBER", 48, 67);

  ctx.beginPath();
  ctx.arc(200, 235, 92, 0, Math.PI * 2);
  ctx.fillStyle = "#1E293B";
  ctx.fill();
  ctx.strokeStyle = "#F25C19";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(116, 245);
  ctx.lineTo(156, 245);
  ctx.lineTo(176, 175);
  ctx.lineTo(204, 305);
  ctx.lineTo(228, 165);
  ctx.lineTo(252, 265);
  ctx.lineTo(286, 245);
  ctx.strokeStyle = "#F3DA64";
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.fillStyle = "#FAF7F2";
  ctx.font = "bold 24px monospace";
  ctx.fillText("CEK SEBELUM KLIK!", 56, 396);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "bold 17px monospace";
  ctx.fillText("KUNCI PINTU [Q/E] · CCTV [C]", 42, 444);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSwitchPlateTexture(sideLabel: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 340;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#161B24";
  ctx.fillRect(0, 0, 180, 340);
  ctx.strokeStyle = "#64748B";
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, 172, 332);
  ctx.fillStyle = "#F3DA64";
  ctx.font = "bold 20px monospace";
  ctx.fillText(sideLabel, 24, 36);
  ctx.fillStyle = "#E2E8F0";
  ctx.font = "bold 16px monospace";
  ctx.fillText("DOOR", 64, 168);
  ctx.fillText("LIGHT", 60, 316);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBreakerPlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1E242E";
  ctx.fillRect(0, 0, 220, 320);

  // Hazard header stripe
  ctx.fillStyle = "#EAB308";
  ctx.fillRect(10, 10, 200, 44);
  ctx.fillStyle = "#111827";
  ctx.font = "bold 20px monospace";
  ctx.fillText("MCB LISTRIK", 38, 39);

  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 200, 300);

  ctx.fillStyle = "#94A3B8";
  ctx.font = "bold 16px monospace";
  ctx.fillText("ON  [ATAS]", 58, 92);
  ctx.fillText("OFF [JEGLEK]", 46, 265);
  ctx.fillStyle = "#F3DA64";
  ctx.font = "bold 15px monospace";
  ctx.fillText("TEKAN SEKRING", 46, 294);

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

  ctx.fillStyle = "rgba(255,255,255,0.035)";
  for (let y = 0; y < 320; y += 6) {
    ctx.fillRect(0, y, 512, 2);
  }
}

function drawAuxCrtCanvas(ctx: CanvasRenderingContext2D, clockText: string, alert: boolean): void {
  ctx.fillStyle = alert ? "#240B0E" : "#071826";
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = alert ? "#EF4444" : "#38BDF8";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 184);

  ctx.fillStyle = alert ? "#FCA5A5" : "#38BDF8";
  ctx.font = "bold 16px monospace";
  ctx.fillText(alert ? "!! THREAT DETECTED" : "CAM-NET // LIVE", 16, 32);
  ctx.font = "bold 26px monospace";
  ctx.fillStyle = "#FAF7F2";
  ctx.fillText(clockText, 16, 78);

  ctx.font = "14px monospace";
  ctx.fillStyle = alert ? "#F87171" : "#93C5FD";
  ctx.fillText(alert ? "ANOMALI JARINGAN!" : "LINK: OK · ELA: RDY", 16, 120);
  ctx.fillText("DAYA MEJA: STABIL", 16, 150);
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
  lampOn = true,
  threatActive = false,
  powerBrownout = false,
  blackoutActive = false,
  breakerLoadingPct = null,
  shiftClockText = "12:00 AM",
  leftDoorClosed = false,
  rightDoorClosed = false,
  leftLightOn = false,
  rightLightOn = false,
  intelAtLeftDoor = false,
  intelAtRightDoor = false,
  onSelectStation,
  onToggleLeftDoor,
  onToggleRightDoor,
  onToggleLeftLight,
  onToggleRightLight,
  onFlipBreaker,
  onPosterHonk,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const cameraModeRef = useRef<DeskCameraMode>(cameraMode);
  cameraModeRef.current = cameraMode;
  const lampOnRef = useRef<boolean>(lampOn);
  lampOnRef.current = lampOn;
  const threatActiveRef = useRef<boolean>(threatActive);
  threatActiveRef.current = threatActive;
  const brownoutRef = useRef<boolean>(powerBrownout);
  brownoutRef.current = powerBrownout;
  const blackoutRef = useRef<boolean>(blackoutActive);
  blackoutRef.current = blackoutActive;
  const breakerLoadingRef = useRef<number | null>(breakerLoadingPct);
  breakerLoadingRef.current = breakerLoadingPct;
  const leftDoorRef = useRef<boolean>(leftDoorClosed);
  leftDoorRef.current = leftDoorClosed;
  const rightDoorRef = useRef<boolean>(rightDoorClosed);
  rightDoorRef.current = rightDoorClosed;
  const leftLightRef = useRef<boolean>(leftLightOn);
  leftLightRef.current = leftLightOn;
  const rightLightRef = useRef<boolean>(rightLightOn);
  rightLightRef.current = rightLightOn;
  const intelLeftRef = useRef<boolean>(intelAtLeftDoor);
  intelLeftRef.current = intelAtLeftDoor;
  const intelRightRef = useRef<boolean>(intelAtRightDoor);
  intelRightRef.current = intelAtRightDoor;
  const reqStationsRef = useRef<StationId[]>(requiredStations);
  reqStationsRef.current = requiredStations;
  const visitedStationsRef = useRef<StationId[]>(visitedStations);
  visitedStationsRef.current = visitedStations;

  const callbacksRef = useRef({
    onSelectStation,
    onToggleLeftDoor,
    onToggleRightDoor,
    onToggleLeftLight,
    onToggleRightLight,
    onFlipBreaker,
    onPosterHonk,
  });
  callbacksRef.current = {
    onSelectStation,
    onToggleLeftDoor,
    onToggleRightDoor,
    onToggleLeftLight,
    onToggleRightLight,
    onFlipBreaker,
    onPosterHonk,
  };

  const panBiasRef = useRef(0);

  const screensUpdateRef = useRef<
    ((item: CaseItem, overload: boolean, vol: number, ear: boolean, clk: string, alert: boolean, off: boolean, brkLoad: number | null) => void) | null
  >(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hoveredAction, setHoveredAction] = useState<WorldActionId | null>(null);

  useEffect(() => {
    screensUpdateRef.current?.(
      activeCase,
      audioTriggered,
      speakerVolume,
      earphoneOn,
      shiftClockText,
      threatActive || audioTriggered,
      blackoutActive,
      breakerLoadingPct
    );
  }, [activeCase, audioTriggered, speakerVolume, earphoneOn, shiftClockText, threatActive, blackoutActive, breakerLoadingPct]);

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
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0A0D13");
    scene.fog = new THREE.FogExp2("#0A0D13", 0.055);

    const camera = new THREE.PerspectiveCamera(
      56,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.08,
      36
    );
    const initialPreset = CAMERA_PRESETS[cameraModeRef.current];
    camera.position.set(...initialPreset.pos);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const hemi = new THREE.HemisphereLight("#8FB4FF", "#11151E", 0.56);
    scene.add(hemi);

    const ceilingSpot = new THREE.SpotLight("#FFE0A8", 3.8, 7.5, Math.PI / 2.2, 0.55, 1.0);
    ceilingSpot.position.set(0.0, 2.38, -0.05);
    ceilingSpot.target.position.set(0.0, 0.72, -0.22);
    ceilingSpot.castShadow = true;
    ceilingSpot.shadow.mapSize.set(1024, 1024);
    ceilingSpot.shadow.bias = -0.0005;
    scene.add(ceilingSpot);
    scene.add(ceilingSpot.target);

    const crtBounceLight = new THREE.PointLight("#38BDF8", 1.15, 3.2, 1.6);
    crtBounceLight.position.set(0.15, 1.18, 0.12);
    scene.add(crtBounceLight);

    const panicBeacon = new THREE.PointLight("#EF4444", 0, 6.2, 1.4);
    panicBeacon.position.set(0.0, 2.05, -0.6);
    scene.add(panicBeacon);

    const { map: woodTex, bump: woodBump } = createWalnutWoodTextures();
    track(woodTex);
    track(woodBump);
    const woodMat = track(
      new THREE.MeshPhysicalMaterial({
        map: woodTex,
        bumpMap: woodBump,
        bumpScale: 0.007,
        roughness: 0.56,
        metalness: 0.04,
        clearcoat: 0.14,
      })
    );
    const drawerWoodMat = track(new THREE.MeshStandardMaterial({ color: "#9C8462", roughness: 0.78 }));
    const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: "#171B24", roughness: 0.44, metalness: 0.62 }));
    const brushedMetalMat = track(new THREE.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.34, metalness: 0.78 }));
    const wallTex = track(createFnafWallTexture());
    const wallMat = track(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0.02 }));
    const floorTex = track(createCheckeredFloorTexture());
    const floorMat = track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.1 }));
    const ceilingMat = track(new THREE.MeshStandardMaterial({ color: "#141821", roughness: 0.92 }));
    const accentBlueMat = track(new THREE.MeshStandardMaterial({ color: "#2563EB", roughness: 0.48 }));
    const leatherMat = track(new THREE.MeshStandardMaterial({ color: "#1D222B", roughness: 0.7 }));
    const yellowStickyMat = track(new THREE.MeshStandardMaterial({ color: "#F3DA64", roughness: 0.85 }));
    const redStripeMat = track(new THREE.MeshStandardMaterial({ color: "#DC2626", roughness: 0.45 }));
    const whiteMat = track(new THREE.MeshStandardMaterial({ color: "#F1F5F9", roughness: 0.45 }));
    const ceilingDomeMat = track(
      new THREE.MeshStandardMaterial({ color: "#FFE8B8", emissive: "#FFB84D", emissiveIntensity: 1.5 })
    );
    const glassWindowMat = track(
      new THREE.MeshPhysicalMaterial({
        color: "#0E1726",
        roughness: 0.12,
        metalness: 0.1,
        transparent: true,
        opacity: 0.36,
      })
    );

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

    // Room Floor, Ceiling, Front & Rear Walls
    addBox(scene, 5.8, 0.12, 4.4, floorMat, 0.0, -0.06, 0.25, false, true);
    addBox(scene, 5.8, 0.12, 4.4, ceilingMat, 0.0, 2.52, 0.25, false, false);
    addBox(scene, 5.8, 2.6, 0.14, wallMat, 0.0, 1.25, -1.48, false, true);
    addBox(scene, 5.8, 2.6, 0.14, wallMat, 0.0, 1.25, 2.25, false, true);

    const domeFixture = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 20)), darkMetalMat);
    domeFixture.position.set(0, 2.45, -0.05);
    scene.add(domeFixture);
    const domeGlass = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), ceilingDomeMat);
    domeGlass.position.set(0, 2.42, -0.05);
    domeGlass.rotation.x = Math.PI;
    scene.add(domeGlass);

    const addHangingCable = (pts: Array<[number, number, number]>, r = 0.011) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const tube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 18, r, 7, false)), darkMetalMat);
      scene.add(tube);
    };
    addHangingCable([[-1.55, 2.46, -0.95], [-1.42, 1.95, -0.82], [-1.18, 1.72, -0.92], [-0.98, 2.46, -1.05]], 0.012);
    addHangingCable([[-1.48, 2.46, -0.88], [-1.36, 2.02, -0.78], [-1.24, 2.46, -0.85]], 0.009);
    addHangingCable([[1.38, 2.46, -0.92], [1.26, 1.88, -0.80], [1.05, 1.76, -0.90], [0.88, 2.46, -1.06]], 0.012);
    addHangingCable([[1.52, 2.46, -0.75], [1.44, 2.10, -0.66], [1.34, 2.46, -0.72]], 0.008);

    // Corkboard + Poster + Vent
    addBox(scene, 0.96, 0.64, 0.04, woodMat, -0.94, 1.54, -1.39, true, true);
    const corkTex = track(createCorkboardTexture());
    const corkMat = track(new THREE.MeshStandardMaterial({ map: corkTex, roughness: 0.9 }));
    addBox(scene, 0.88, 0.56, 0.02, corkMat, -0.94, 1.54, -1.365, false, true);

    addBox(scene, 0.68, 0.88, 0.03, darkMetalMat, 0.06, 1.58, -1.39);
    const posterTex = track(createCelebratePosterTexture());
    const posterMat = track(new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.78 }));
    const posterMesh = addBox(scene, 0.62, 0.82, 0.02, posterMat, 0.06, 1.58, -1.37);

    addBox(scene, 0.50, 0.32, 0.03, darkMetalMat, 1.18, 1.74, -1.39);
    for (let s = 0; s < 5; s++) {
      addBox(scene, 0.42, 0.02, 0.03, brushedMetalMat, 1.18, 1.63 + s * 0.055, -1.37);
    }

    // Main Desk + Right Return Wing
    addBox(scene, 2.48, 0.06, 0.98, woodMat, 0.0, 0.74, -0.22);
    addBox(scene, 2.52, 0.025, 1.01, darkMetalMat, 0.0, 0.72, -0.22);
    addBox(scene, 0.50, 0.62, 0.80, drawerWoodMat, -0.94, 0.31, -0.22);
    for (let d = 0; d < 4; d++) {
      const dy = 0.14 + d * 0.14;
      addBox(scene, 0.44, 0.105, 0.02, drawerWoodMat, -0.94, dy, 0.19);
      addBox(scene, 0.12, 0.018, 0.025, brushedMetalMat, -0.94, dy, 0.205);
    }
    addBox(scene, 0.07, 0.70, 0.07, darkMetalMat, 1.12, 0.35, 0.16);
    addBox(scene, 0.07, 0.70, 0.07, darkMetalMat, 1.12, 0.35, -0.60);

    addBox(scene, 0.84, 0.055, 1.18, woodMat, 1.62, 0.70, 0.16);
    addBox(scene, 0.86, 0.022, 1.20, darkMetalMat, 1.62, 0.68, 0.16);
    addBox(scene, 0.065, 0.66, 0.065, darkMetalMat, 1.96, 0.33, 0.68);
    addBox(scene, 0.065, 0.66, 0.065, darkMetalMat, 1.96, 0.33, -0.36);

    const interactiveEntries: Array<{ action: WorldActionId; group: THREE.Object3D }> = [];
    interactiveEntries.push({ action: "poster-honk", group: posterMesh });

    // Diegetic Station Beacon Lights (pulse amber when required & unvisited, steady green when visited)
    const beaconMats: Record<StationId, THREE.MeshStandardMaterial> = {
      file: track(new THREE.MeshStandardMaterial({ color: "#F3DA64", emissive: "#F3DA64", emissiveIntensity: 0.9 })),
      hp: track(new THREE.MeshStandardMaterial({ color: "#F3DA64", emissive: "#F3DA64", emissiveIntensity: 0.9 })),
      link: track(new THREE.MeshStandardMaterial({ color: "#F3DA64", emissive: "#F3DA64", emissiveIntensity: 0.9 })),
      audio: track(new THREE.MeshStandardMaterial({ color: "#F3DA64", emissive: "#F3DA64", emissiveIntensity: 0.9 })),
    };

    const makeDynamicScreen = (w = 512, h = 320) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      const tex = track(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      return { ctx, tex };
    };

    // STATION ①: LAPTOP BEDAH FILE
    const fileGroup = new THREE.Group();
    fileGroup.position.set(-0.82, 0.77, -0.18);
    addBox(fileGroup, 0.42, 0.022, 0.28, brushedMetalMat, 0, 0.011, 0);
    addBox(fileGroup, 0.34, 0.008, 0.13, darkMetalMat, 0, 0.024, 0.04);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.022, -0.135);
    lidPivot.rotation.x = -0.30;
    addBox(lidPivot, 0.42, 0.27, 0.016, brushedMetalMat, 0, 0.135, 0);
    const lapScr = makeDynamicScreen();
    const lapMat = track(
      new THREE.MeshStandardMaterial({ map: lapScr.tex, emissive: "#ffffff", emissiveMap: lapScr.tex, emissiveIntensity: 0.68 })
    );
    addBox(lidPivot, 0.38, 0.23, 0.006, lapMat, 0, 0.135, 0.008, false, false);
    addBox(lidPivot, 0.36, 0.014, 0.012, beaconMats.file, 0, 0.28, 0.006, false, false);
    fileGroup.add(lidPivot);
    scene.add(fileGroup);
    interactiveEntries.push({ action: "file", group: fileGroup });

    // STATION ②: LAYAR HP TARGET
    const hpGroup = new THREE.Group();
    hpGroup.position.set(-0.04, 0.77, -0.20);
    addBox(hpGroup, 0.74, 0.008, 0.44, accentBlueMat, 0, 0.004, 0.06, false, true);
    const cradle = new THREE.Group();
    cradle.position.set(0, 0.16, -0.06);
    cradle.rotation.x = -0.16;
    addBox(cradle, 0.45, 0.28, 0.026, darkMetalMat, 0, 0, 0);
    const hpScr = makeDynamicScreen();
    const hpMat = track(
      new THREE.MeshStandardMaterial({ map: hpScr.tex, emissive: "#ffffff", emissiveMap: hpScr.tex, emissiveIntensity: 0.62 })
    );
    addBox(cradle, 0.41, 0.23, 0.008, hpMat, 0, 0, 0.015, false, false);
    addBox(cradle, 0.38, 0.014, 0.014, beaconMats.hp, 0, 0.15, 0.012, false, false);
    hpGroup.add(cradle);
    addBox(hpGroup, 0.09, 0.04, 0.11, darkMetalMat, 0, 0.02, -0.10);
    addBox(hpGroup, 0.36, 0.018, 0.12, brushedMetalMat, -0.04, 0.015, 0.16);
    addBox(hpGroup, 0.06, 0.024, 0.09, leatherMat, 0.24, 0.018, 0.16);
    addBox(hpGroup, 0.09, 0.006, 0.09, yellowStickyMat, -0.29, 0.012, 0.19);
    scene.add(hpGroup);
    interactiveEntries.push({ action: "hp", group: hpGroup });

    // STATION ③: STACKED CRT MONITORS
    const linkGroup = new THREE.Group();
    linkGroup.position.set(0.76, 0.77, -0.24);
    linkGroup.rotation.y = -0.26;
    addBox(linkGroup, 0.56, 0.36, 0.34, darkMetalMat, 0, 0.22, -0.12);
    const linkScr = makeDynamicScreen();
    const linkMat = track(
      new THREE.MeshStandardMaterial({ map: linkScr.tex, emissive: "#ffffff", emissiveMap: linkScr.tex, emissiveIntensity: 0.76 })
    );
    addBox(linkGroup, 0.50, 0.30, 0.01, linkMat, 0, 0.22, 0.055, false, false);
    addBox(linkGroup, 0.44, 0.016, 0.014, beaconMats.link, 0, 0.41, 0.048, false, false);

    const auxScr = makeDynamicScreen(256, 192);
    const auxMat = track(
      new THREE.MeshStandardMaterial({ map: auxScr.tex, emissive: "#ffffff", emissiveMap: auxScr.tex, emissiveIntensity: 0.68 })
    );
    addBox(linkGroup, 0.26, 0.22, 0.24, darkMetalMat, 0.44, 0.11, 0.04);
    addBox(linkGroup, 0.22, 0.17, 0.01, auxMat, 0.44, 0.11, 0.165, false, false);
    addBox(linkGroup, 0.22, 0.18, 0.20, darkMetalMat, 0.44, 0.31, 0.02);
    scene.add(linkGroup);
    interactiveEntries.push({ action: "link", group: linkGroup });

    // FNAF 1 OSCILLATING DESK FAN
    const fanGroup = new THREE.Group();
    fanGroup.position.set(0.32, 0.77, 0.08);
    fanGroup.rotation.y = -0.18;
    const fanBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.095, 0.025, 18)), darkMetalMat);
    fanBase.position.y = 0.013;
    fanBase.castShadow = true;
    fanGroup.add(fanBase);
    addBox(fanGroup, 0.026, 0.14, 0.026, darkMetalMat, 0, 0.085, -0.01);
    const fanHead = new THREE.Group();
    fanHead.position.set(0, 0.20, 0.01);
    const guardRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.115, 0.008, 10, 26)), darkMetalMat);
    fanHead.add(guardRing);
    const fanCross1 = addBox(fanHead, 0.22, 0.006, 0.006, brushedMetalMat, 0, 0, 0.016, false, false);
    fanCross1.rotation.z = Math.PI / 4;
    const fanCross2 = addBox(fanHead, 0.22, 0.006, 0.006, brushedMetalMat, 0, 0, 0.016, false, false);
    fanCross2.rotation.z = -Math.PI / 4;
    const fanMotor = new THREE.Mesh(track(new THREE.CylinderGeometry(0.036, 0.036, 0.085, 12)), darkMetalMat);
    fanMotor.rotation.x = Math.PI / 2;
    fanMotor.position.z = -0.035;
    fanHead.add(fanMotor);
    const fanBlades = new THREE.Group();
    for (let b = 0; b < 4; b++) {
      const blade = addBox(fanBlades, 0.034, 0.092, 0.006, brushedMetalMat, 0, 0.05, 0.005, false, false);
      blade.rotation.z = (b * Math.PI) / 2;
      blade.position.set(Math.sin(blade.rotation.z) * 0.048, Math.cos(blade.rotation.z) * 0.048, 0.005);
    }
    fanHead.add(fanBlades);
    fanGroup.add(fanHead);
    scene.add(fanGroup);

    // Striped Cup + Crumpled Paper
    const cup = new THREE.Mesh(track(new THREE.CylinderGeometry(0.044, 0.032, 0.135, 16)), whiteMat);
    cup.position.set(-0.46, 0.838, 0.12);
    cup.castShadow = true;
    scene.add(cup);
    const cupBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.037, 0.048, 16)), redStripeMat);
    cupBand.position.set(-0.46, 0.84, 0.12);
    scene.add(cupBand);
    const straw = new THREE.Mesh(track(new THREE.CylinderGeometry(0.004, 0.004, 0.08, 8)), whiteMat);
    straw.position.set(-0.45, 0.93, 0.12);
    straw.rotation.z = -0.22;
    scene.add(straw);

    [
      [-0.56, 0.79, 0.21],
      [-0.48, 0.788, 0.24],
      [0.42, 0.788, 0.22],
    ].forEach(([px, py, pz]) => {
      const ball = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.025, 0)), whiteMat);
      ball.position.set(px, py, pz);
      ball.rotation.set(px * 4, pz * 5, py);
      scene.add(ball);
    });

    // STATION ④: RAK AUDIO PVM
    const audioGroup = new THREE.Group();
    audioGroup.position.set(1.56, 0.73, 0.18);
    audioGroup.rotation.y = -0.58;
    addBox(audioGroup, 0.44, 0.38, 0.40, darkMetalMat, 0, 0.19, 0);
    const vuCanvas = document.createElement("canvas");
    vuCanvas.width = 320;
    vuCanvas.height = 200;
    const vuCtx = vuCanvas.getContext("2d")!;
    const vuTex = track(new THREE.CanvasTexture(vuCanvas));
    vuTex.colorSpace = THREE.SRGBColorSpace;
    const vuMat = track(
      new THREE.MeshStandardMaterial({ map: vuTex, emissive: "#ffffff", emissiveMap: vuTex, emissiveIntensity: 0.68 })
    );
    addBox(audioGroup, 0.34, 0.21, 0.012, vuMat, 0, 0.24, 0.20, false, false);
    addBox(audioGroup, 0.36, 0.016, 0.016, beaconMats.audio, 0, 0.39, 0.19, false, false);
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.044, 0.032, 20)), brushedMetalMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.11, 0.08, 0.21);
    audioGroup.add(knob);
    const earMat = track(new THREE.MeshStandardMaterial({ color: "#1E8E54", emissive: "#1E8E54", emissiveIntensity: 0.85 }));
    const earLed = addBox(audioGroup, 0.042, 0.042, 0.02, earMat, -0.17, 0.08, 0.205, false, false);
    scene.add(audioGroup);
    interactiveEntries.push({ action: "audio", group: audioGroup });

    // LEFT & RIGHT DOORS, OBSERVATION WINDOWS & ENLARGED 3D DOOR/LIGHT SWITCH PANELS
    const doorSteelMat = track(new THREE.MeshStandardMaterial({ color: "#3B4454", roughness: 0.38, metalness: 0.72 }));
    const doorHazardMat = track(new THREE.MeshStandardMaterial({ color: "#EAB308", roughness: 0.6 }));

    const leftWallX = -2.18;
    addBox(scene, 0.14, 2.6, 1.05, wallMat, leftWallX, 1.25, -0.95, false, true);
    addBox(scene, 0.14, 0.86, 0.68, wallMat, leftWallX, 0.43, -0.62, false, true);
    addBox(scene, 0.14, 0.72, 0.68, wallMat, leftWallX, 2.16, -0.62, false, true);
    addBox(scene, 0.03, 0.96, 0.66, glassWindowMat, leftWallX, 1.32, -0.62, false, false);
    addBox(scene, 0.05, 0.96, 0.03, darkMetalMat, leftWallX, 1.32, -0.62);

    addBox(scene, 0.16, 2.6, 0.24, darkMetalMat, leftWallX, 1.25, -0.17);
    addBox(scene, 0.16, 2.6, 1.15, wallMat, leftWallX, 1.25, 1.55, false, true);
    addBox(scene, 0.16, 0.48, 0.92, darkMetalMat, leftWallX, 2.28, 0.42);
    const leftDoorMesh = addBox(scene, 0.08, 1.98, 0.88, doorSteelMat, leftWallX + 0.04, 2.20, 0.42);
    addBox(leftDoorMesh, 0.098, 0.16, 0.88, doorHazardMat, 0, -0.78, 0);

    const leftSwitchTex = track(createSwitchPlateTexture("KIRI [Q]"));
    const leftSwitchPlateMat = track(new THREE.MeshStandardMaterial({ map: leftSwitchTex, roughness: 0.5 }));
    addBox(scene, 0.05, 0.48, 0.24, leftSwitchPlateMat, leftWallX + 0.10, 1.18, -0.13);
    const leftDoorBtnMat = track(new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.95 }));
    const leftLightBtnMat = track(new THREE.MeshStandardMaterial({ color: "#E2E8F0", emissive: "#94A3B8", emissiveIntensity: 0.25 }));
    const leftDoorBtnMesh = addBox(scene, 0.065, 0.125, 0.135, leftDoorBtnMat, leftWallX + 0.135, 1.28, -0.13, false, false);
    const leftLightBtnMesh = addBox(scene, 0.065, 0.125, 0.135, leftLightBtnMat, leftWallX + 0.135, 1.07, -0.13, false, false);
    interactiveEntries.push({ action: "left-door", group: leftDoorBtnMesh });
    interactiveEntries.push({ action: "left-light", group: leftLightBtnMesh });

    const rightWallX = 2.28;
    addBox(scene, 0.14, 2.6, 0.72, wallMat, rightWallX, 1.25, -1.16, false, true);
    addBox(scene, 0.14, 0.86, 0.68, wallMat, rightWallX, 0.43, -0.58, false, true);
    addBox(scene, 0.14, 0.72, 0.68, wallMat, rightWallX, 2.16, -0.58, false, true);
    addBox(scene, 0.03, 0.96, 0.66, glassWindowMat, rightWallX, 1.32, -0.58, false, false);
    addBox(scene, 0.05, 0.96, 0.03, darkMetalMat, rightWallX, 1.32, -0.58);

    addBox(scene, 0.16, 2.6, 0.24, darkMetalMat, rightWallX, 1.25, -0.13);
    addBox(scene, 0.16, 2.6, 1.15, wallMat, rightWallX, 1.25, 1.58, false, true);
    addBox(scene, 0.16, 0.48, 0.92, darkMetalMat, rightWallX, 2.28, 0.45);
    const rightDoorMesh = addBox(scene, 0.08, 1.98, 0.88, doorSteelMat, rightWallX - 0.04, 2.20, 0.45);
    addBox(rightDoorMesh, 0.098, 0.16, 0.88, doorHazardMat, 0, -0.78, 0);

    const rightSwitchTex = track(createSwitchPlateTexture("KANAN [E]"));
    const rightSwitchPlateMat = track(new THREE.MeshStandardMaterial({ map: rightSwitchTex, roughness: 0.5 }));
    addBox(scene, 0.05, 0.48, 0.24, rightSwitchPlateMat, rightWallX - 0.10, 1.18, -0.10);
    const rightDoorBtnMat = track(new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.95 }));
    const rightLightBtnMat = track(new THREE.MeshStandardMaterial({ color: "#E2E8F0", emissive: "#94A3B8", emissiveIntensity: 0.25 }));
    const rightDoorBtnMesh = addBox(scene, 0.065, 0.125, 0.135, rightDoorBtnMat, rightWallX - 0.135, 1.28, -0.10, false, false);
    const rightLightBtnMesh = addBox(scene, 0.065, 0.125, 0.135, rightLightBtnMat, rightWallX - 0.135, 1.07, -0.10, false, false);
    interactiveEntries.push({ action: "right-door", group: rightDoorBtnMesh });
    interactiveEntries.push({ action: "right-light", group: rightLightBtnMesh });

    // MCB BREAKER PANEL ("TEKAN SEKRING") ON BACK WALL LEFT OF DESK — LED mounted cleanly above header bezel
    const breakerTex = track(createBreakerPlateTexture());
    const breakerPlateMat = track(new THREE.MeshStandardMaterial({ map: breakerTex, roughness: 0.45 }));
    const breakerBox = addBox(scene, 0.30, 0.44, 0.08, breakerPlateMat, -1.66, 1.24, -1.39);
    const breakerLedMat = track(
      new THREE.MeshStandardMaterial({ color: "#22C55E", emissive: "#22C55E", emissiveIntensity: 1.0 })
    );
    const breakerLedMesh = addBox(scene, 0.06, 0.032, 0.032, breakerLedMat, -1.66, 1.48, -1.36, false, false);
    const breakerPivot = new THREE.Group();
    breakerPivot.position.set(-1.66, 1.22, -1.34);
    addBox(breakerPivot, 0.14, 0.045, 0.075, darkMetalMat, 0, 0, 0.03);
    addBox(breakerPivot, 0.16, 0.032, 0.032, redStripeMat, 0, 0, 0.07);
    scene.add(breakerPivot);
    const breakerGlowLight = new THREE.PointLight("#EF4444", 0, 2.2, 1.8);
    breakerGlowLight.position.set(-1.66, 1.32, -1.16);
    scene.add(breakerGlowLight);
    interactiveEntries.push({ action: "breaker", group: breakerBox });
    interactiveEntries.push({ action: "breaker", group: breakerPivot });
    interactiveEntries.push({ action: "breaker", group: breakerLedMesh });

    const leftHallLight = new THREE.PointLight("#F8FAFC", 0, 3.8, 1.4);
    leftHallLight.position.set(leftWallX - 0.26, 1.45, -0.35);
    scene.add(leftHallLight);
    const rightHallLight = new THREE.PointLight("#F8FAFC", 0, 3.8, 1.4);
    rightHallLight.position.set(rightWallX + 0.26, 1.45, -0.35);
    scene.add(rightHallLight);

    // Full Articulated 3D Intel Stalker Figures outside left & right observation windows
    const leftIntelRig = createIntelCharacter3D();
    leftIntelRig.root.position.set(leftWallX - 0.42, 0, -0.52);
    leftIntelRig.root.rotation.y = Math.PI / 2;
    leftIntelRig.root.visible = false;
    scene.add(leftIntelRig.root);

    const rightIntelRig = createIntelCharacter3D();
    rightIntelRig.root.position.set(rightWallX + 0.42, 0, -0.50);
    rightIntelRig.root.rotation.y = -Math.PI / 2;
    rightIntelRig.root.visible = false;
    scene.add(rightIntelRig.root);

    const updateAllScreens = (
      item: CaseItem,
      overload: boolean,
      vol: number,
      ear: boolean,
      clk: string,
      alert: boolean,
      off: boolean,
      brkLoad: number | null
    ) => {
      if (off) {
        const msg = brkLoad !== null ? `REBOOT SEKRING... ${brkLoad}%` : "Tekan sekring di dinding!";
        drawScreenCanvas(lapScr.ctx, "#05070A", "POWER OFF // JEGLEK", ["LISTRIK POS PADAM", msg], "#1E293B");
        lapScr.tex.needsUpdate = true;
        lapMat.emissiveIntensity = brkLoad !== null ? 0.18 : 0.05;

        drawScreenCanvas(hpScr.ctx, "#05070A", "POWER OFF", ["DAYA CHARGER PADAM", msg], "#1E293B");
        hpScr.tex.needsUpdate = true;
        hpMat.emissiveIntensity = brkLoad !== null ? 0.18 : 0.05;

        drawScreenCanvas(linkScr.ctx, "#05070A", "NO SIGNAL // OFF", ["MONITOR MATI", msg], "#1E293B");
        linkScr.tex.needsUpdate = true;
        linkMat.emissiveIntensity = brkLoad !== null ? 0.18 : 0.05;

        auxScr.ctx.fillStyle = "#040608";
        auxScr.ctx.fillRect(0, 0, 256, 192);
        auxScr.tex.needsUpdate = true;
        auxMat.emissiveIntensity = 0.02;

        vuCtx.fillStyle = "#12151B";
        vuCtx.fillRect(0, 0, 320, 200);
        vuTex.needsUpdate = true;
        vuMat.emissiveIntensity = 0.04;
        earLed.visible = false;
        return;
      }

      lapMat.emissiveIntensity = 0.68;
      hpMat.emissiveIntensity = 0.62;
      linkMat.emissiveIntensity = 0.76;
      auxMat.emissiveIntensity = 0.68;
      vuMat.emissiveIntensity = 0.68;

      drawScreenCanvas(
        lapScr.ctx,
        "#0E141F",
        `${item.caseNumber} · ${item.newsLab ? "AI/ELA" : "FILE LAB"}`,
        item.newsLab
          ? [item.newsLab.headlineShown.slice(0, 32), `AI PROB: ${item.newsLab.aiScorePercent}%`, "KLIK UNTUK SCAN!"]
          : item.fileLab
            ? [item.fileLab.fileName, item.fileLab.declaredType, "KLIK UNTUK BEDAH!"]
            : ["TIDAK ADA FILE .PDF/.APK", "Cek perangkat menyala lain."],
        item.newsLab ? "#D946EF" : "#F3DA64"
      );
      lapScr.tex.needsUpdate = true;

      drawScreenCanvas(
        hpScr.ctx,
        "#0B141A",
        `${item.caseNumber} · ${item.senderName}`,
        [item.roomContext, item.attachmentLabel, item.audioDeck ? "[STIKER BERSUARA!]" : "[CHAT INTERAKTIF]"],
        "#075E54"
      );
      hpScr.tex.needsUpdate = true;

      drawScreenCanvas(
        linkScr.ctx,
        "#0B2265",
        `${item.caseNumber} · ${item.newsLab ? "CEK FAKTA" : "X-RAY"}`,
        item.linkQris
          ? [item.linkQris.displayUrl, item.linkQris.domainAge, "AUDIT LINK & ARSIP"]
          : ["TIDAK ADA URL / QRIS", "Lanjut ke perangkat wajib."],
        "#1B55F5"
      );
      linkScr.tex.needsUpdate = true;

      drawAuxCrtCanvas(auxScr.ctx, clk, alert);
      auxScr.tex.needsUpdate = true;

      drawVuCanvas(vuCtx, overload, vol, ear);
      vuTex.needsUpdate = true;
      knob.rotation.y = ((vol - 50) / 50) * 1.4;
      earLed.visible = ear;
    };

    screensUpdateRef.current = updateAllScreens;
    updateAllScreens(
      activeCase,
      audioTriggered,
      speakerVolume,
      earphoneOn,
      shiftClockText,
      threatActive || audioTriggered,
      blackoutActive,
      breakerLoadingPct
    );

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownXY = { x: 0, y: 0 };

    const updateMousePan = (clientX: number) => {
      if (cameraModeRef.current !== "overview") return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0) return;
      const norm = ((clientX - rect.left) / rect.width) * 2 - 1;
      const dead = 0.20;
      if (Math.abs(norm) < dead) {
        panBiasRef.current = 0;
      } else {
        const s = (Math.abs(norm) - dead) / (1 - dead);
        panBiasRef.current = Math.sign(norm) * Math.min(1, s * 1.12);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateMousePan(e.clientX);
      if (cameraModeRef.current !== "overview") {
        setHoveredAction(null);
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      let found: WorldActionId | null = null;
      for (const entry of interactiveEntries) {
        if (raycaster.intersectObject(entry.group, true).length > 0) {
          found = entry.action;
          break;
        }
      }
      setHoveredAction(found);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
      updateMousePan(e.clientX);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (cameraModeRef.current !== "overview") return;
      const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (dist > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      for (const entry of interactiveEntries) {
        if (raycaster.intersectObject(entry.group, true).length > 0) {
          const act = entry.action;
          if (act === "breaker") callbacksRef.current.onFlipBreaker?.();
          else if (act === "poster-honk") callbacksRef.current.onPosterHonk?.();
          else if (blackoutRef.current) return;
          else if (act === "left-door") callbacksRef.current.onToggleLeftDoor?.();
          else if (act === "right-door") callbacksRef.current.onToggleRightDoor?.();
          else if (act === "left-light") callbacksRef.current.onToggleLeftLight?.();
          else if (act === "right-light") callbacksRef.current.onToggleRightLight?.();
          else callbacksRef.current.onSelectStation(act);
          return;
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    let resizeRaf = 0;
    let rafId = 0;
    const goalPos = new THREE.Vector3(...CAMERA_PRESETS[cameraModeRef.current].pos);
    const goalTarget = new THREE.Vector3(...CAMERA_PRESETS[cameraModeRef.current].target);
    const currentTarget = goalTarget.clone();
    camera.position.copy(goalPos);
    camera.lookAt(currentTarget);

    let lastTime = performance.now();
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const applyResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      camera.fov = aspect < 1.0 ? 68 : 56;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const handleResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(applyResize);
    };
    applyResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const smooth = 1 - Math.exp(-7.5 * dt);

      const mode = cameraModeRef.current;
      if (mode === "overview") {
        const pan = panBiasRef.current;
        goalPos.set(pan * 0.18, 1.29, 1.18);
        goalTarget.set(pan * 2.22, 1.05, -0.45 + Math.abs(pan) * 0.44);
      } else {
        const p = CAMERA_PRESETS[mode];
        goalPos.set(...p.pos);
        goalTarget.set(...p.target);
      }

      camera.position.lerp(goalPos, smooth);
      currentTarget.lerp(goalTarget, smooth);
      camera.lookAt(currentTarget);

      if (!reducedMotion && !brownoutRef.current && !blackoutRef.current) {
        fanBlades.rotation.z += dt * 16;
        fanHead.rotation.y = Math.sin(now * 0.00095) * 0.34;
      }

      // Pulse diegetic station beacons cleanly (all dark when blackout!)
      (["file", "hp", "link", "audio"] as StationId[]).forEach((st) => {
        const mat = beaconMats[st];
        if (blackoutRef.current) {
          mat.color.set("#111827");
          mat.emissive.set("#000000");
          mat.emissiveIntensity = 0;
          return;
        }
        const isReq = reqStationsRef.current.includes(st);
        const isDone = visitedStationsRef.current.includes(st);
        if (isDone) {
          mat.color.set("#22C55E");
          mat.emissive.set("#22C55E");
          mat.emissiveIntensity = 0.7;
        } else if (isReq) {
          mat.color.set("#F3DA64");
          mat.emissive.set("#F3DA64");
          mat.emissiveIntensity = reducedMotion ? 1.1 : 0.75 + Math.sin(now * 0.0065) * 0.55;
        } else {
          mat.color.set("#334155");
          mat.emissive.set("#1E293B");
          mat.emissiveIntensity = 0.15;
        }
      });

      const lampActive = lampOnRef.current && !brownoutRef.current && !blackoutRef.current;
      ceilingSpot.intensity += ((lampActive ? 3.8 : blackoutRef.current ? 0.03 : 0.16) - ceilingSpot.intensity) * smooth;
      ceilingDomeMat.emissiveIntensity = lampActive ? 1.5 : 0.02;
      crtBounceLight.intensity += ((blackoutRef.current ? 0.0 : 1.15) - crtBounceLight.intensity) * smooth;
      hemi.intensity += ((blackoutRef.current ? 0.06 : brownoutRef.current ? 0.16 : 0.56) - hemi.intensity) * smooth;
      const targetLampX = mode === "overview" ? panBiasRef.current * 0.6 : CAMERA_PRESETS[mode].lampX;
      ceilingSpot.target.position.x += (targetLampX - ceilingSpot.target.position.x) * smooth;

      // Animate 3D MCB Breaker Lever & Emergency Red / Charging Amber LED
      const isCharging = breakerLoadingRef.current !== null;
      const breakerTargetRotX = blackoutRef.current && !isCharging ? 0.62 : -0.48;
      breakerPivot.rotation.x += (breakerTargetRotX - breakerPivot.rotation.x) * Math.min(1, smooth * 2.5);
      if (isCharging) {
        const pulse = 1.0 + Math.sin(now * 0.016) * 0.55;
        breakerLedMat.color.set("#F3DA64");
        breakerLedMat.emissive.set("#F3DA64");
        breakerLedMat.emissiveIntensity = pulse;
        breakerGlowLight.color.set("#F3DA64");
        breakerGlowLight.intensity = 1.3 + Math.sin(now * 0.016) * 0.5;
      } else if (blackoutRef.current) {
        const pulse = 0.9 + Math.sin(now * 0.008) * 0.6;
        breakerLedMat.color.set("#EF4444");
        breakerLedMat.emissive.set("#EF4444");
        breakerLedMat.emissiveIntensity = pulse;
        breakerGlowLight.color.set("#EF4444");
        breakerGlowLight.intensity = 1.2 + Math.sin(now * 0.008) * 0.55;
      } else {
        breakerLedMat.color.set("#22C55E");
        breakerLedMat.emissive.set("#22C55E");
        breakerLedMat.emissiveIntensity = 0.85;
        breakerGlowLight.intensity = 0;
      }

      const panicTarget = threatActiveRef.current ? 1.9 + Math.sin(now * 0.011) * 1.2 : 0;
      panicBeacon.intensity += (panicTarget - panicBeacon.intensity) * smooth;

      const leftGoalY = leftDoorRef.current ? 0.99 : 2.20;
      const rightGoalY = rightDoorRef.current ? 0.99 : 2.20;
      leftDoorMesh.position.y += (leftGoalY - leftDoorMesh.position.y) * Math.min(1, smooth * 1.85);
      rightDoorMesh.position.y += (rightGoalY - rightDoorMesh.position.y) * Math.min(1, smooth * 1.85);

      leftDoorBtnMat.color.set(leftDoorRef.current ? "#22C55E" : "#EF4444");
      leftDoorBtnMat.emissive.set(leftDoorRef.current ? "#22C55E" : "#EF4444");
      rightDoorBtnMat.color.set(rightDoorRef.current ? "#22C55E" : "#EF4444");
      rightDoorBtnMat.emissive.set(rightDoorRef.current ? "#22C55E" : "#EF4444");

      const llOn = leftLightRef.current && !brownoutRef.current && !blackoutRef.current;
      const rlOn = rightLightRef.current && !brownoutRef.current && !blackoutRef.current;
      leftLightBtnMat.color.set(llOn ? "#FDE047" : "#CBD5E1");
      leftLightBtnMat.emissive.set(llOn ? "#FDE047" : "#64748B");
      leftLightBtnMat.emissiveIntensity = llOn ? 1.2 : 0.25;
      rightLightBtnMat.color.set(rlOn ? "#FDE047" : "#CBD5E1");
      rightLightBtnMat.emissive.set(rlOn ? "#FDE047" : "#64748B");
      rightLightBtnMat.emissiveIntensity = rlOn ? 1.2 : 0.25;

      leftHallLight.intensity += ((llOn ? 4.4 : 0) - leftHallLight.intensity) * Math.min(1, smooth * 2.4);
      rightHallLight.intensity += ((rlOn ? 4.4 : 0) - rightHallLight.intensity) * Math.min(1, smooth * 2.4);

      // Authentic FNAF horror: Intel outside observation window is revealed ONLY when player turns on corridor Light [F]/[G]!
      leftIntelRig.root.visible = intelLeftRef.current && llOn;
      rightIntelRig.root.visible = intelRightRef.current && rlOn;
      if (leftIntelRig.root.visible) {
        leftIntelRig.updatePose(now * 0.001, "door");
      }
      if (rightIntelRig.root.visible) {
        rightIntelRig.updatePose(now * 0.001, "door");
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      leftIntelRig.dispose();
      rightIntelRig.dispose();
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
        <p>Mode 3D WebGL tidak tersedia di perangkat ini — pilih stasiun meja:</p>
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
    <div className={`desk-3d-stage ${hoveredAction ? "is-hover-interactive" : ""}`}>
      <div ref={mountRef} className="desk-3d-canvas" />

      {/* Subtle Touch/Click Side Look Triggers (virtually invisible edge chevrons like FNAF) */}
      {cameraMode === "overview" && (
        <>
          <button
            type="button"
            className="fnaf-look-edge left"
            onMouseEnter={() => { panBiasRef.current = -1; }}
            onFocus={() => { panBiasRef.current = -1; }}
            onClick={() => { panBiasRef.current = panBiasRef.current < -0.4 ? 0 : -1; }}
            aria-label="Lihat ke Pintu Kiri"
          >
            ‹
          </button>
          <button
            type="button"
            className="fnaf-look-edge right"
            onMouseEnter={() => { panBiasRef.current = 1; }}
            onFocus={() => { panBiasRef.current = 1; }}
            onClick={() => { panBiasRef.current = panBiasRef.current > 0.4 ? 0 : 1; }}
            aria-label="Lihat ke Pintu Kanan"
          >
            ›
          </button>
        </>
      )}

      {/* Clean single-line hover reticle label inside 3D view */}
      {cameraMode === "overview" && hoveredAction && (
        <div className="fnaf-hover-reticle" aria-live="polite">
          {hoveredAction === "breaker" && breakerLoadingPct !== null
            ? `MENYALAKAN SEKRING... ${breakerLoadingPct}%`
            : blackoutActive && hoveredAction !== "breaker" && hoveredAction !== "poster-honk"
              ? "LISTRIK JEGLEK · TEKAN TOMBOL SEKRING DI DINDING KIRI"
              : ACTION_HINTS[hoveredAction]}
        </div>
      )}
    </div>
  );
};
