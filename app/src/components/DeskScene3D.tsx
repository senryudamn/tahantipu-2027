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
  lampOn?: boolean;
  threatActive?: boolean;
  powerBrownout?: boolean;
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
}

interface PinPos {
  x: number;
  y: number;
  visible: boolean;
}

type WorldActionId =
  | StationId
  | "left-door"
  | "left-light"
  | "right-door"
  | "right-light";

const CAMERA_PRESETS: Record<
  DeskCameraMode,
  {
    pos: [number, number, number];
    target: [number, number, number];
    lampX: number;
  }
> = {
  // First-person guard's eye level seated inside the FNAF security office
  overview: { pos: [0.0, 1.30, 1.18], target: [0.0, 1.06, -0.45], lampX: 0.1 },
  file: { pos: [-0.82, 1.16, 0.56], target: [-0.82, 0.88, -0.18], lampX: -0.82 },
  hp: { pos: [-0.04, 1.15, 0.52], target: [-0.04, 0.88, -0.20], lampX: -0.04 },
  link: { pos: [0.58, 1.18, 0.54], target: [0.76, 0.96, -0.24], lampX: 0.76 },
  audio: { pos: [1.02, 1.14, 0.90], target: [1.56, 0.88, 0.18], lampX: 1.56 },
};

const STATION_ANCHORS: Record<StationId, [number, number, number]> = {
  file: [-0.82, 1.10, -0.18],
  hp: [-0.04, 1.10, -0.20],
  link: [0.76, 1.18, -0.24],
  audio: [1.56, 1.12, 0.18],
};

const BASE_URL = import.meta.env?.BASE_URL ?? "/";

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
  // Moody worn grey-charcoal cinderblock / plaster paint
  ctx.fillStyle = "#222630";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 520; i++) {
    const x = (i * 67) % 512;
    const y = (i * 131) % 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.022)" : "rgba(0,0,0,0.055)";
    ctx.fillRect(x, y, 26, 16);
  }

  // Iconic FNAF 1 red-trimmed black & white checkered waist stripe
  ctx.fillStyle = "#14171F";
  ctx.fillRect(0, 290, 512, 222);
  ctx.fillStyle = "#991B1B";
  ctx.fillRect(0, 276, 512, 8);
  ctx.fillRect(0, 314, 512, 6);

  const sq = 16;
  for (let row = 0; row < 2; row++) {
    for (let tx = 0; tx < 512; tx += sq) {
      const dark = ((tx / sq) + row) % 2 === 0;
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
      ctx.fillStyle = dark ? "#12151C" : "#272C37";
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
  ctx.fillStyle = "#8C643C";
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

  // Geometric emblem + alert rule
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
  canvas.width = 160;
  canvas.height = 300;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1C2029";
  ctx.fillRect(0, 0, 160, 300);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 152, 292);
  ctx.fillStyle = "#CBD5E1";
  ctx.font = "bold 18px monospace";
  ctx.fillText(sideLabel, 24, 30);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "bold 15px monospace";
  ctx.fillText("DOOR", 54, 140);
  ctx.fillText("LIGHT", 50, 268);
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
  ctx.fillText(alert ? "CEK MONITOR / HP!" : "LINK: OK · ELA: RDY", 16, 120);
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

  const callbacksRef = useRef({
    onSelectStation,
    onToggleLeftDoor,
    onToggleRightDoor,
    onToggleLeftLight,
    onToggleRightLight,
  });
  callbacksRef.current = {
    onSelectStation,
    onToggleLeftDoor,
    onToggleRightDoor,
    onToggleLeftLight,
    onToggleRightLight,
  };

  const panBiasRef = useRef(0); // -1 (look left doorway) .. 0 (center desk) .. +1 (look right doorway)

  const screensUpdateRef = useRef<
    ((item: CaseItem, overload: boolean, vol: number, ear: boolean, clk: string, alert: boolean) => void) | null
  >(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [pins, setPins] = useState<Record<StationId, PinPos>>({
    file: { x: 24, y: 52, visible: true },
    hp: { x: 48, y: 52, visible: true },
    link: { x: 70, y: 46, visible: true },
    audio: { x: 86, y: 56, visible: true },
  });

  useEffect(() => {
    screensUpdateRef.current?.(
      activeCase,
      audioTriggered,
      speakerVolume,
      earphoneOn,
      shiftClockText,
      threatActive || audioTriggered
    );
  }, [activeCase, audioTriggered, speakerVolume, earphoneOn, shiftClockText, threatActive]);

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
    scene.background = new THREE.Color("#0B0E14");
    scene.fog = new THREE.FogExp2("#0B0E14", 0.055);

    const camera = new THREE.PerspectiveCamera(
      56,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.08,
      36
    );
    const initialPreset = CAMERA_PRESETS[cameraModeRef.current];
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enabled = false;
    controls.target.set(...initialPreset.target);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    // Moody FNAF Night-Shift Office Lighting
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

    // Enclosed FNAF Security Office Box (Floor, Ceiling, Front Wall, Left/Right Corridor Walls with Cutouts)
    addBox(scene, 5.8, 0.12, 4.4, floorMat, 0.0, -0.06, 0.25, false, true);
    addBox(scene, 5.8, 0.12, 4.4, ceilingMat, 0.0, 2.52, 0.25, false, false);
    addBox(scene, 5.8, 2.6, 0.14, wallMat, 0.0, 1.25, -1.48, false, true);
    addBox(scene, 5.8, 2.6, 0.14, wallMat, 0.0, 1.25, 2.25, false, true);

    // Overhead Industrial Dome Light Cage
    const domeFixture = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 20)), darkMetalMat);
    domeFixture.position.set(0, 2.45, -0.05);
    scene.add(domeFixture);
    const domeGlass = new THREE.Mesh(track(new THREE.SphereGeometry(0.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), ceilingDomeMat);
    domeGlass.position.set(0, 2.42, -0.05);
    domeGlass.rotation.x = Math.PI;
    scene.add(domeGlass);

    // Dangling Ceiling Wires (left & right corners — unmistakable FNAF 1 office detail!)
    const addHangingCable = (pts: Array<[number, number, number]>, r = 0.011) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const tube = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 18, r, 7, false)), darkMetalMat);
      scene.add(tube);
    };
    addHangingCable([[-1.55, 2.46, -0.95], [-1.42, 1.95, -0.82], [-1.18, 1.72, -0.92], [-0.98, 2.46, -1.05]], 0.012);
    addHangingCable([[-1.48, 2.46, -0.88], [-1.36, 2.02, -0.78], [-1.24, 2.46, -0.85]], 0.009);
    addHangingCable([[1.38, 2.46, -0.92], [1.26, 1.88, -0.80], [1.05, 1.76, -0.90], [0.88, 2.46, -1.06]], 0.012);
    addHangingCable([[1.52, 2.46, -0.75], [1.44, 2.10, -0.66], [1.34, 2.46, -0.72]], 0.008);

    // Corkboard & Framed POS JAGA / CELEBRATE Poster on Center Front Wall
    addBox(scene, 0.96, 0.64, 0.04, woodMat, -0.94, 1.54, -1.39, true, true);
    const corkTex = track(createCorkboardTexture());
    const corkMat = track(new THREE.MeshStandardMaterial({ map: corkTex, roughness: 0.9 }));
    addBox(scene, 0.88, 0.56, 0.02, corkMat, -0.94, 1.54, -1.365, false, true);

    addBox(scene, 0.68, 0.88, 0.03, darkMetalMat, 0.06, 1.58, -1.39);
    const posterTex = track(createCelebratePosterTexture());
    const posterMat = track(new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.78 }));
    addBox(scene, 0.62, 0.82, 0.02, posterMat, 0.06, 1.58, -1.37);

    // Louvered Metal Wall Vent (upper right of front wall)
    addBox(scene, 0.50, 0.32, 0.03, darkMetalMat, 1.18, 1.74, -1.39);
    for (let s = 0; s < 5; s++) {
      addBox(scene, 0.42, 0.02, 0.03, brushedMetalMat, 1.18, 1.63 + s * 0.055, -1.37);
    }

    // Center Main Security Desk + Right Return Wing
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

    // Right Wing Return Table for Station ④ Rak Audio
    addBox(scene, 0.84, 0.055, 1.18, woodMat, 1.62, 0.70, 0.16);
    addBox(scene, 0.86, 0.022, 1.20, darkMetalMat, 1.62, 0.68, 0.16);
    addBox(scene, 0.065, 0.66, 0.065, darkMetalMat, 1.96, 0.33, 0.68);
    addBox(scene, 0.065, 0.66, 0.065, darkMetalMat, 1.96, 0.33, -0.36);

    const interactiveEntries: Array<{ action: WorldActionId; group: THREE.Object3D }> = [];

    const makeDynamicScreen = (w = 512, h = 320) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d")!;
      const tex = track(new THREE.CanvasTexture(c));
      tex.colorSpace = THREE.SRGBColorSpace;
      return { ctx, tex };
    };

    // STATION ①: LAPTOP BEDAH FILE (Left Desk)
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
    fileGroup.add(lidPivot);
    scene.add(fileGroup);
    interactiveEntries.push({ action: "file", group: fileGroup });

    // STATION ②: LAYAR HP TARGET + KEYBOARD + FNAF INTERCOM DESK PROPS (Center Desk)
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
    hpGroup.add(cradle);
    addBox(hpGroup, 0.09, 0.04, 0.11, darkMetalMat, 0, 0.02, -0.10);
    addBox(hpGroup, 0.36, 0.018, 0.12, brushedMetalMat, -0.04, 0.015, 0.16);
    addBox(hpGroup, 0.06, 0.024, 0.09, leatherMat, 0.24, 0.018, 0.16);
    addBox(hpGroup, 0.09, 0.006, 0.09, yellowStickyMat, -0.29, 0.012, 0.19);
    scene.add(hpGroup);
    interactiveEntries.push({ action: "hp", group: hpGroup });

    // STATION ③: STACKED CRT MONITORS (Right-Center Desk)
    const linkGroup = new THREE.Group();
    linkGroup.position.set(0.76, 0.77, -0.24);
    linkGroup.rotation.y = -0.26;
    // Bulky CRT casing + recessed screen
    addBox(linkGroup, 0.56, 0.36, 0.34, darkMetalMat, 0, 0.22, -0.12);
    const linkScr = makeDynamicScreen();
    const linkMat = track(
      new THREE.MeshStandardMaterial({ map: linkScr.tex, emissive: "#ffffff", emissiveMap: linkScr.tex, emissiveIntensity: 0.76 })
    );
    addBox(linkGroup, 0.50, 0.30, 0.01, linkMat, 0, 0.22, 0.055, false, false);

    // Stacked Mini CRT beside Monitor ③
    const auxScr = makeDynamicScreen(256, 192);
    const auxMat = track(
      new THREE.MeshStandardMaterial({ map: auxScr.tex, emissive: "#ffffff", emissiveMap: auxScr.tex, emissiveIntensity: 0.68 })
    );
    addBox(linkGroup, 0.26, 0.22, 0.24, darkMetalMat, 0.44, 0.11, 0.04);
    addBox(linkGroup, 0.22, 0.17, 0.01, auxMat, 0.44, 0.11, 0.165, false, false);
    addBox(linkGroup, 0.22, 0.18, 0.20, darkMetalMat, 0.44, 0.31, 0.02);
    scene.add(linkGroup);
    interactiveEntries.push({ action: "link", group: linkGroup });

    // ICONIC FNAF 1 OSCILLATING WIRE-CAGE DESK FAN (Right-Center Front)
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

    // ICONIC FNAF DESK PROPS: Red/White Striped Soda Cup + Crumpled Papers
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

    // STATION ④: RAK AUDIO PVM & VU METER (Right Return Desk)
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
    const knob = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.044, 0.032, 20)), brushedMetalMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(0.11, 0.08, 0.21);
    audioGroup.add(knob);
    const earMat = track(new THREE.MeshStandardMaterial({ color: "#1E8E54", emissive: "#1E8E54", emissiveIntensity: 0.85 }));
    const earLed = addBox(audioGroup, 0.042, 0.042, 0.02, earMat, -0.17, 0.08, 0.205, false, false);
    scene.add(audioGroup);
    interactiveEntries.push({ action: "audio", group: audioGroup });

    // LEFT & RIGHT FNAF DOORWAYS + OBSERVATION GLASS WINDOWS + CLICKABLE 3D DOOR/LIGHT SWITCH BOXES
    const doorSteelMat = track(new THREE.MeshStandardMaterial({ color: "#3B4454", roughness: 0.38, metalness: 0.72 }));
    const doorHazardMat = track(new THREE.MeshStandardMaterial({ color: "#EAB308", roughness: 0.6 }));

    // Left Wall Framing with Doorway Opening + Observation Glass Opening (closer & clearer in 1st-person pan!)
    const leftWallX = -2.18;
    addBox(scene, 0.14, 2.6, 1.05, wallMat, leftWallX, 1.25, -0.95, false, true); // rear-left window pier lower/back?
    // Build observation window frame at z = -0.82..-0.18
    addBox(scene, 0.14, 0.86, 0.68, wallMat, leftWallX, 0.43, -0.62, false, true); // below left window
    addBox(scene, 0.14, 0.72, 0.68, wallMat, leftWallX, 2.16, -0.62, false, true); // above left window
    addBox(scene, 0.03, 0.96, 0.66, glassWindowMat, leftWallX, 1.32, -0.62, false, false); // observation glass
    addBox(scene, 0.05, 0.96, 0.03, darkMetalMat, leftWallX, 1.32, -0.62); // center window mullion

    // Left Doorway Frame at z = 0.05..0.85
    addBox(scene, 0.16, 2.6, 0.22, darkMetalMat, leftWallX, 1.25, -0.17); // pillar between window & door
    addBox(scene, 0.16, 2.6, 1.15, wallMat, leftWallX, 1.25, 1.55, false, true); // front-left wall
    addBox(scene, 0.16, 0.48, 0.92, darkMetalMat, leftWallX, 2.28, 0.42); // doorway header
    const leftDoorMesh = addBox(scene, 0.08, 1.98, 0.88, doorSteelMat, leftWallX + 0.04, 2.20, 0.42);
    addBox(leftDoorMesh, 0.098, 0.16, 0.88, doorHazardMat, 0, -0.78, 0);

    // Clickable Left 3D Wall Switch Box (Mounted on pillar at x = -2.07, z = -0.14)
    const leftSwitchTex = track(createSwitchPlateTexture("KIRI [Q]"));
    const leftSwitchPlateMat = track(new THREE.MeshStandardMaterial({ map: leftSwitchTex, roughness: 0.5 }));
    addBox(scene, 0.05, 0.40, 0.19, leftSwitchPlateMat, leftWallX + 0.10, 1.18, -0.14);
    const leftDoorBtnMat = track(new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.95 }));
    const leftLightBtnMat = track(new THREE.MeshStandardMaterial({ color: "#E2E8F0", emissive: "#94A3B8", emissiveIntensity: 0.25 }));
    const leftDoorBtnMesh = addBox(scene, 0.06, 0.10, 0.11, leftDoorBtnMat, leftWallX + 0.13, 1.25, -0.14, false, false);
    const leftLightBtnMesh = addBox(scene, 0.06, 0.10, 0.11, leftLightBtnMat, leftWallX + 0.13, 1.07, -0.14, false, false);
    interactiveEntries.push({ action: "left-door", group: leftDoorBtnMesh });
    interactiveEntries.push({ action: "left-light", group: leftLightBtnMesh });

    // Right Wall Framing + Observation Window + Armored Doorway
    const rightWallX = 2.28;
    addBox(scene, 0.14, 2.6, 0.72, wallMat, rightWallX, 1.25, -1.16, false, true);
    addBox(scene, 0.14, 0.86, 0.68, wallMat, rightWallX, 0.43, -0.58, false, true);
    addBox(scene, 0.14, 0.72, 0.68, wallMat, rightWallX, 2.16, -0.58, false, true);
    addBox(scene, 0.03, 0.96, 0.66, glassWindowMat, rightWallX, 1.32, -0.58, false, false);
    addBox(scene, 0.05, 0.96, 0.03, darkMetalMat, rightWallX, 1.32, -0.58);

    addBox(scene, 0.16, 2.6, 0.22, darkMetalMat, rightWallX, 1.25, -0.13);
    addBox(scene, 0.16, 2.6, 1.15, wallMat, rightWallX, 1.25, 1.58, false, true);
    addBox(scene, 0.16, 0.48, 0.92, darkMetalMat, rightWallX, 2.28, 0.45);
    const rightDoorMesh = addBox(scene, 0.08, 1.98, 0.88, doorSteelMat, rightWallX - 0.04, 2.20, 0.45);
    addBox(rightDoorMesh, 0.098, 0.16, 0.88, doorHazardMat, 0, -0.78, 0);

    const rightSwitchTex = track(createSwitchPlateTexture("KANAN [E]"));
    const rightSwitchPlateMat = track(new THREE.MeshStandardMaterial({ map: rightSwitchTex, roughness: 0.5 }));
    addBox(scene, 0.05, 0.40, 0.19, rightSwitchPlateMat, rightWallX - 0.10, 1.18, -0.11);
    const rightDoorBtnMat = track(new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.95 }));
    const rightLightBtnMat = track(new THREE.MeshStandardMaterial({ color: "#E2E8F0", emissive: "#94A3B8", emissiveIntensity: 0.25 }));
    const rightDoorBtnMesh = addBox(scene, 0.06, 0.10, 0.11, rightDoorBtnMat, rightWallX - 0.13, 1.25, -0.11, false, false);
    const rightLightBtnMesh = addBox(scene, 0.06, 0.10, 0.11, rightLightBtnMat, rightWallX - 0.13, 1.07, -0.11, false, false);
    interactiveEntries.push({ action: "right-door", group: rightDoorBtnMesh });
    interactiveEntries.push({ action: "right-light", group: rightLightBtnMesh });

    // Exterior Corridor Flashlight Spots
    const leftHallLight = new THREE.PointLight("#F8FAFC", 0, 3.6, 1.4);
    leftHallLight.position.set(leftWallX - 0.26, 1.45, -0.35);
    scene.add(leftHallLight);
    const rightHallLight = new THREE.PointLight("#F8FAFC", 0, 3.6, 1.4);
    rightHallLight.position.set(rightWallX + 0.26, 1.45, -0.35);
    scene.add(rightHallLight);

    // Real Blurred Portrait Photo (`intel-blurred.jpg`) on 3D Intel Stalker Figure outside Window/Door!
    const intelLoader = new THREE.TextureLoader();
    const intelPhotoTex = track(intelLoader.load(`${BASE_URL}intel/intel-blurred.jpg`));
    intelPhotoTex.colorSpace = THREE.SRGBColorSpace;
    const intelCutoutMat = track(
      new THREE.MeshStandardMaterial({
        map: intelPhotoTex,
        roughness: 0.55,
        metalness: 0.05,
        side: THREE.DoubleSide,
      })
    );

    const buildIntelFigure = (xPos: number, zPos: number, rotY: number) => {
      const grp = new THREE.Group();
      grp.position.set(xPos, 0.92, zPos);
      grp.rotation.y = rotY;
      // Portrait plane backed by dark silhouette box so it reads cleanly in 3D space
      addBox(grp, 0.54, 0.68, 0.04, leatherMat, 0, 0.42, -0.02, false, false);
      const photoPlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.52, 0.64)), intelCutoutMat);
      photoPlane.position.set(0, 0.42, 0.005);
      grp.add(photoPlane);
      grp.visible = false;
      scene.add(grp);
      return grp;
    };
    const leftIntelGroup = buildIntelFigure(leftWallX - 0.36, -0.52, Math.PI / 2);
    const rightIntelGroup = buildIntelFigure(rightWallX + 0.36, -0.50, -Math.PI / 2);

    const updateAllScreens = (
      item: CaseItem,
      overload: boolean,
      vol: number,
      ear: boolean,
      clk: string,
      alert: boolean
    ) => {
      drawScreenCanvas(
        lapScr.ctx,
        "#0E141F",
        `${item.caseNumber} · ${item.newsLab ? "AI/ELA" : "FILE LAB"}`,
        item.newsLab
          ? [item.newsLab.headlineShown.slice(0, 32), `AI PROB: ${item.newsLab.aiScorePercent}%`, "KLIK SCAN PIKSEL!"]
          : item.fileLab
            ? [item.fileLab.fileName, item.fileLab.declaredType, "KLIK UNTUK BEDAH!"]
            : ["TIDAK ADA FILE .PDF/.APK", "Cek stasiun kuning lain."],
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
          : ["TIDAK ADA URL / QRIS", "Lanjut ke stasiun wajib."],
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
      threatActive || audioTriggered
    );

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownXY = { x: 0, y: 0 };

    const updateMousePan = (clientX: number) => {
      if (cameraModeRef.current !== "overview") return;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0) return;
      const norm = ((clientX - rect.left) / rect.width) * 2 - 1; // -1..+1
      // Deadzone in center 28%, smooth pan to left & right doorways
      const dead = 0.22;
      if (Math.abs(norm) < dead) {
        panBiasRef.current = 0;
      } else {
        const s = (Math.abs(norm) - dead) / (1 - dead);
        panBiasRef.current = Math.sign(norm) * Math.min(1, s * 1.08);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updateMousePan(e.clientX);
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = interactiveEntries.some((entry) => raycaster.intersectObject(entry.group, true).length > 0);
      setHoverInteractive(hit);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownXY = { x: e.clientX, y: e.clientY };
      updateMousePan(e.clientX);
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (dist > 8) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      for (const entry of interactiveEntries) {
        if (raycaster.intersectObject(entry.group, true).length > 0) {
          const act = entry.action;
          if (act === "left-door") callbacksRef.current.onToggleLeftDoor?.();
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
    let lastMode: DeskCameraMode = cameraModeRef.current;
    const goalPos = new THREE.Vector3(...CAMERA_PRESETS[cameraModeRef.current].pos);
    const goalTarget = new THREE.Vector3(...CAMERA_PRESETS[cameraModeRef.current].target);
    camera.position.copy(goalPos);
    controls.target.copy(goalTarget);
    camera.lookAt(goalTarget);

    const projVec = new THREE.Vector3();
    let frameCounter = 0;
    let lastTime = performance.now();
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const applyResize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      const aspect = w / h;
      camera.aspect = aspect;
      // Slightly wider FOV on portrait/mobile screens so desk stations remain legible without distortion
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
      if (mode !== lastMode) {
        lastMode = mode;
      }

      if (mode === "overview") {
        // Authentic FNAF first-person head pan left/right while seated at desk
        const pan = panBiasRef.current;
        goalPos.set(pan * 0.18, 1.30, 1.18);
        goalTarget.set(pan * 2.15, 1.06, -0.45 + Math.abs(pan) * 0.42);
      } else {
        const p = CAMERA_PRESETS[mode];
        goalPos.set(...p.pos);
        goalTarget.set(...p.target);
      }

      camera.position.lerp(goalPos, smooth);
      controls.target.lerp(goalTarget, smooth);
      camera.lookAt(controls.target);

      // Spin & oscillate FNAF desk fan
      if (!reducedMotion && !brownoutRef.current) {
        fanBlades.rotation.z += dt * 16;
        fanHead.rotation.y = Math.sin(now * 0.00095) * 0.34;
      }

      // Dynamic FNAF Office Lighting + Brownout + Panic Beacon
      const lampActive = lampOnRef.current && !brownoutRef.current;
      ceilingSpot.intensity += ((lampActive ? 3.8 : 0.16) - ceilingSpot.intensity) * smooth;
      ceilingDomeMat.emissiveIntensity = lampActive ? 1.5 : 0.05;
      hemi.intensity += ((brownoutRef.current ? 0.16 : 0.56) - hemi.intensity) * smooth;
      const targetLampX = mode === "overview" ? panBiasRef.current * 0.6 : CAMERA_PRESETS[mode].lampX;
      ceilingSpot.target.position.x += (targetLampX - ceilingSpot.target.position.x) * smooth;

      const panicTarget = threatActiveRef.current ? 1.9 + Math.sin(now * 0.011) * 1.2 : 0;
      panicBeacon.intensity += (panicTarget - panicBeacon.intensity) * smooth;

      // Animate Left & Right Armored Doors + Illuminated 3D Wall Switch Buttons + Corridor Flashlights
      const leftGoalY = leftDoorRef.current ? 0.99 : 2.20;
      const rightGoalY = rightDoorRef.current ? 0.99 : 2.20;
      leftDoorMesh.position.y += (leftGoalY - leftDoorMesh.position.y) * Math.min(1, smooth * 1.85);
      rightDoorMesh.position.y += (rightGoalY - rightDoorMesh.position.y) * Math.min(1, smooth * 1.85);

      leftDoorBtnMat.color.set(leftDoorRef.current ? "#22C55E" : "#EF4444");
      leftDoorBtnMat.emissive.set(leftDoorRef.current ? "#22C55E" : "#EF4444");
      rightDoorBtnMat.color.set(rightDoorRef.current ? "#22C55E" : "#EF4444");
      rightDoorBtnMat.emissive.set(rightDoorRef.current ? "#22C55E" : "#EF4444");

      const llOn = leftLightRef.current && !brownoutRef.current;
      const rlOn = rightLightRef.current && !brownoutRef.current;
      leftLightBtnMat.color.set(llOn ? "#FDE047" : "#CBD5E1");
      leftLightBtnMat.emissive.set(llOn ? "#FDE047" : "#64748B");
      leftLightBtnMat.emissiveIntensity = llOn ? 1.2 : 0.25;
      rightLightBtnMat.color.set(rlOn ? "#FDE047" : "#CBD5E1");
      rightLightBtnMat.emissive.set(rlOn ? "#FDE047" : "#64748B");
      rightLightBtnMat.emissiveIntensity = rlOn ? 1.2 : 0.25;

      leftHallLight.intensity += ((llOn ? 4.4 : 0) - leftHallLight.intensity) * Math.min(1, smooth * 2.4);
      rightHallLight.intensity += ((rlOn ? 4.4 : 0) - rightHallLight.intensity) * Math.min(1, smooth * 2.4);

      leftIntelGroup.visible = intelLeftRef.current && (llOn || !leftDoorRef.current);
      rightIntelGroup.visible = intelRightRef.current && (rlOn || !rightDoorRef.current);

      renderer.render(scene, camera);

      frameCounter++;
      if (frameCounter % 2 === 0) {
        const nextPins: Record<StationId, PinPos> = {
          file: { x: 24, y: 52, visible: false },
          hp: { x: 48, y: 52, visible: false },
          link: { x: 70, y: 46, visible: false },
          audio: { x: 86, y: 56, visible: false },
        };
        (Object.keys(STATION_ANCHORS) as StationId[]).forEach((st) => {
          const [ax, ay, az] = STATION_ANCHORS[st];
          projVec.set(ax, ay, az).project(camera);
          const px = (projVec.x * 0.5 + 0.5) * 100;
          const py = (-projVec.y * 0.5 + 0.5) * 100;
          nextPins[st] = {
            x: Math.max(5, Math.min(93, px)),
            y: Math.max(12, Math.min(82, py)),
            visible: projVec.z < 1 && px >= 1 && px <= 99,
          };
        });
        setPins(nextPins);
      }
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRaf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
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
    <div className={`desk-3d-stage ${hoverInteractive ? "is-hover-interactive" : ""}`}>
      <div ref={mountRef} className="desk-3d-canvas" />

      {/* Subtle First-Person Edge Peek Buttons (also pans smoothly with mouse) */}
      {cameraMode === "overview" && (
        <>
          <button
            type="button"
            className="fnaf-edge-peek peek-left"
            onMouseEnter={() => { panBiasRef.current = -1; }}
            onFocus={() => { panBiasRef.current = -1; }}
            onClick={() => { panBiasRef.current = panBiasRef.current < -0.4 ? 0 : -1; }}
            aria-label="Tengok ke Pintu Kiri"
            title="Arahkan ke kiri untuk melihat Pintu & Sakelar [Q]/[F]"
          >
            <span>◂ PINTU KIRI</span>
          </button>
          <button
            type="button"
            className="fnaf-edge-peek peek-right"
            onMouseEnter={() => { panBiasRef.current = 1; }}
            onFocus={() => { panBiasRef.current = 1; }}
            onClick={() => { panBiasRef.current = panBiasRef.current > 0.4 ? 0 : 1; }}
            aria-label="Tengok ke Pintu Kanan"
            title="Arahkan ke kanan untuk melihat Pintu & Sakelar [E]/[G]"
          >
            <span>PINTU KANAN ▸</span>
          </button>
        </>
      )}

      {cameraMode === "overview" && (
        <div className="desk-3d-pins" aria-label="Titik Stasiun Meja Kerja 3D">
          {(
            [
              { id: "file" as StationId, num: "1", label: "Bedah File" },
              { id: "hp" as StationId, num: "2", label: "Layar HP" },
              { id: "link" as StationId, num: "3", label: "Link & QRIS" },
              { id: "audio" as StationId, num: "4", label: "Rak Audio" },
            ] as const
          ).map((item) => {
            const isReq = requiredStations.includes(item.id);
            const isDone = visitedStations.includes(item.id);
            const pos = pins[item.id];
            if (!pos.visible) return null;
            return (
              <button
                key={item.id}
                type="button"
                className={`desk-pin-3d ${isReq ? "is-req" : ""} ${isDone ? "is-done" : ""}`}
                style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                onClick={() => onSelectStation(item.id)}
              >
                <span className="pin-num">{item.num}</span>
                <span className="pin-lbl">{item.label}</span>
                {isReq && !isDone && <span className="pin-badge">PERIKSA!</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
