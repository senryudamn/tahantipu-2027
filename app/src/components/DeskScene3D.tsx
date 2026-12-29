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
  overview: { pos: [0.22, 1.98, 3.06], target: [0.22, 0.78, -0.06], chairX: 0.0, chairRot: 0.05, lampX: 0.25 },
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

function createWalnutWoodTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext("2d")!;
  ctx.fillStyle = "#5B3B26";
  ctx.fillRect(0, 0, 512, 512);

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext("2d")!;
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, 512, 512);

  for (let p = 0; p < 5; p++) {
    const y0 = p * 102;
    ctx.fillStyle = p % 2 === 0 ? "rgba(255,220,185,0.035)" : "rgba(18,10,6,0.065)";
    ctx.fillRect(0, y0, 512, 102);
    ctx.fillStyle = "rgba(24,14,8,0.42)";
    ctx.fillRect(0, y0, 512, 2);
    bCtx.fillStyle = "#484848";
    bCtx.fillRect(0, y0, 512, 2);
  }
  for (let i = 0; i < 240; i++) {
    const y = (i * 17.3) % 512;
    const h = 1 + (i % 3);
    ctx.fillStyle = i % 3 === 0 ? "rgba(32,16,8,0.18)" : "rgba(185,135,92,0.08)";
    ctx.fillRect(0, y, 512, h);
    bCtx.fillStyle = i % 2 === 0 ? "#6A6A6A" : "#929292";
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

function createPlasterWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#2A2F3A";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle architectural plaster mottling + lower wainscoting band
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 512;
    const y = (i * 139) % 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.018)" : "rgba(0,0,0,0.035)";
    ctx.fillRect(x, y, 22, 14);
  }
  // Security-office checkered stripe accent (restrained, low-contrast)
  ctx.fillStyle = "rgba(15, 20, 28, 0.55)";
  ctx.fillRect(0, 326, 512, 186);
  for (let tx = 0; tx < 512; tx += 32) {
    ctx.fillStyle = (tx / 32) % 2 === 0 ? "rgba(226, 232, 240, 0.08)" : "rgba(15, 23, 42, 0.3)";
    ctx.fillRect(tx, 314, 32, 12);
    ctx.fillStyle = (tx / 32) % 2 === 1 ? "rgba(226, 232, 240, 0.08)" : "rgba(15, 23, 42, 0.3)";
    ctx.fillRect(tx, 326, 32, 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const size = 64;
  for (let y = 0; y < 512; y += size) {
    for (let x = 0; x < 512; x += size) {
      const dark = ((x + y) / size) % 2 === 0;
      ctx.fillStyle = dark ? "#181C24" : "#222733";
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCorkboardTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#9C7346";
  ctx.fillRect(0, 0, 512, 320);

  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(60,32,14,0.16)" : "rgba(255,225,180,0.1)";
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
    ctx.fillStyle = "rgba(0,0,0,0.22)";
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
  ctx.fillText("POS PENGAWAS 2027", 20, 36);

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

  // Subtle CRT scanline sheen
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
  const onSelectRef = useRef(onSelectStation);
  onSelectRef.current = onSelectStation;

  const screensUpdateRef = useRef<
    ((item: CaseItem, overload: boolean, vol: number, ear: boolean, clk: string, alert: boolean) => void) | null
  >(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [pins, setPins] = useState<Record<StationId, PinPos>>({
    file: { x: 20, y: 50, visible: true },
    hp: { x: 45, y: 50, visible: true },
    link: { x: 68, y: 45, visible: true },
    audio: { x: 84, y: 55, visible: true },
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
    renderer.toneMappingExposure = 1.14;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#10141C");
    scene.fog = new THREE.FogExp2("#10141C", 0.052);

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
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 1.1;
    controls.maxDistance = 6.6;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minAzimuthAngle = -0.68;
    controls.maxAzimuthAngle = 0.68;
    controls.target.set(...initialPreset.target);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    // Dual-Tone Night-Shift Lighting: Cool Moonlight Fill + Practical Warm Lamp + Cyan CRT Bounce + Panic Beacon
    const hemi = new THREE.HemisphereLight("#8FB4FF", "#161922", 0.72);
    scene.add(hemi);

    const moonLight = new THREE.DirectionalLight("#80ADFF", 1.15);
    moonLight.position.set(-2.6, 3.2, 2.2);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(1024, 1024);
    moonLight.shadow.camera.near = 0.5;
    moonLight.shadow.camera.far = 12;
    moonLight.shadow.camera.left = -2.8;
    moonLight.shadow.camera.right = 2.8;
    moonLight.shadow.camera.top = 2.5;
    moonLight.shadow.camera.bottom = -2.0;
    moonLight.shadow.bias = -0.0004;
    scene.add(moonLight);

    const lampSpot = new THREE.SpotLight("#FFC875", 3.4, 5.2, Math.PI / 3.4, 0.55, 1.1);
    lampSpot.position.set(1.02, 1.44, -0.32);
    lampSpot.target.position.set(initialPreset.lampX, 0.77, -0.18);
    lampSpot.castShadow = true;
    lampSpot.shadow.mapSize.set(512, 512);
    scene.add(lampSpot);
    scene.add(lampSpot.target);

    const crtGlowLight = new THREE.PointLight("#38BDF8", 0.9, 2.2, 1.6);
    crtGlowLight.position.set(0.75, 1.12, 0.12);
    scene.add(crtGlowLight);

    const panicBeacon = new THREE.PointLight("#EF4444", 0, 4.5, 1.5);
    panicBeacon.position.set(0.2, 1.85, -0.8);
    scene.add(panicBeacon);

    const { map: woodTex, bump: woodBump } = createWalnutWoodTextures();
    track(woodTex);
    track(woodBump);
    const woodMat = track(
      new THREE.MeshPhysicalMaterial({
        map: woodTex,
        bumpMap: woodBump,
        bumpScale: 0.006,
        roughness: 0.54,
        metalness: 0.05,
        clearcoat: 0.18,
        clearcoatRoughness: 0.48,
      })
    );
    const drawerWoodMat = track(new THREE.MeshStandardMaterial({ color: "#C6A87D", roughness: 0.72, metalness: 0.04 }));
    const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: "#1C2029", roughness: 0.42, metalness: 0.58 }));
    const brushedMetalMat = track(new THREE.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.3, metalness: 0.78 }));
    const wallTex = track(createPlasterWallTexture());
    const wallMat = track(new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9, metalness: 0.02 }));
    const floorTex = track(createFloorTileTexture());
    const floorMat = track(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.08 }));
    const accentBlueMat = track(new THREE.MeshStandardMaterial({ color: "#2563EB", roughness: 0.48, metalness: 0.14 }));
    const leatherMat = track(new THREE.MeshStandardMaterial({ color: "#1F242D", roughness: 0.68, metalness: 0.05 }));
    const yellowStickyMat = track(new THREE.MeshStandardMaterial({ color: "#F3DA64", roughness: 0.82 }));
    const lampBulbMat = track(
      new THREE.MeshStandardMaterial({ color: "#FFE7B3", emissive: "#FFB84D", emissiveIntensity: 1.6 })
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

    // Room Floor Plinth & Night-Shift Walls
    addBox(scene, 5.6, 0.12, 3.6, floorMat, 0.25, -0.06, 0.1, false, true);
    addBox(scene, 5.6, 2.5, 0.12, wallMat, 0.25, 1.25, -1.44, false, true);
    addBox(scene, 0.12, 2.5, 3.6, wallMat, 2.95, 1.25, 0.1, false, true);
    addBox(scene, 5.4, 0.11, 0.035, darkMetalMat, 0.22, 0.055, -1.37, false, true);

    // Night Window with Half-Drawn Venetian Blinds (Left Wall Zone)
    addBox(scene, 0.92, 0.88, 0.05, darkMetalMat, -1.86, 1.56, -1.37, false, true);
    const moonGlassMat = track(
      new THREE.MeshStandardMaterial({
        color: "#1B335E",
        emissive: "#2D5AB8",
        emissiveIntensity: 0.72,
        roughness: 0.2,
      })
    );
    addBox(scene, 0.82, 0.78, 0.015, moonGlassMat, -1.86, 1.56, -1.345, false, false);
    for (let b = 0; b < 8; b++) {
      const slat = addBox(scene, 0.80, 0.022, 0.035, brushedMetalMat, -1.86, 1.88 - b * 0.072, -1.32, true, false);
      slat.rotation.x = 0.38;
    }

    // Corkboard with Red Strings
    addBox(scene, 1.10, 0.72, 0.04, woodMat, -0.78, 1.48, -1.36, true, true);
    const corkTex = track(createCorkboardTexture());
    const corkMat = track(new THREE.MeshStandardMaterial({ map: corkTex, roughness: 0.9 }));
    addBox(scene, 1.0, 0.62, 0.02, corkMat, -0.78, 1.48, -1.335, false, true);

    // Zine Poster
    addBox(scene, 0.76, 0.56, 0.03, darkMetalMat, 0.26, 1.56, -1.36);
    const posterTex = track(createWallPosterTexture());
    const posterMat = track(new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.78 }));
    addBox(scene, 0.68, 0.48, 0.02, posterMat, 0.26, 1.56, -1.34);

    // Analog Night-Shift Wall Clock above Monitor ③
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0.95, 1.72, -1.36);
    const clockRim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 24)), darkMetalMat);
    clockRim.rotation.x = Math.PI / 2;
    clockGroup.add(clockRim);
    const clockFaceMat = track(new THREE.MeshStandardMaterial({ color: "#FAF7F2", emissive: "#F3DA64", emissiveIntensity: 0.16 }));
    const clockFace = new THREE.Mesh(track(new THREE.CylinderGeometry(0.135, 0.135, 0.045, 24)), clockFaceMat);
    clockFace.rotation.x = Math.PI / 2;
    clockGroup.add(clockFace);
    addBox(clockGroup, 0.012, 0.075, 0.01, darkMetalMat, 0, 0.035, 0.028, false, false);
    const minuteHand = addBox(clockGroup, 0.008, 0.10, 0.01, darkMetalMat, 0.03, 0.02, 0.03, false, false);
    minuteHand.rotation.z = -0.9;
    scene.add(clockGroup);

    // Louvered Metal Wall Vent
    addBox(scene, 0.52, 0.34, 0.03, darkMetalMat, 1.50, 1.66, -1.36);
    for (let s = 0; s < 5; s++) {
      addBox(scene, 0.44, 0.022, 0.03, brushedMetalMat, 1.50, 1.54 + s * 0.06, -1.34);
    }

    // Main Desk + Beveled Frame + L-Return Side Desk
    addBox(scene, 2.62, 0.065, 1.08, woodMat, 0, 0.7425, -0.22);
    addBox(scene, 2.65, 0.025, 1.11, darkMetalMat, 0, 0.722, -0.22);
    addBox(scene, 2.40, 0.08, 0.90, darkMetalMat, 0, 0.67, -0.22);

    // Drawer Pedestal with Metallic Pull Handles
    addBox(scene, 0.52, 0.64, 0.86, drawerWoodMat, -0.98, 0.32, -0.22);
    for (let d = 0; d < 4; d++) {
      const dy = 0.14 + d * 0.145;
      addBox(scene, 0.46, 0.11, 0.02, drawerWoodMat, -0.98, dy, 0.22);
      addBox(scene, 0.13, 0.018, 0.025, brushedMetalMat, -0.98, dy, 0.235);
    }

    addBox(scene, 0.075, 0.71, 0.075, darkMetalMat, 1.15, 0.355, 0.18);
    addBox(scene, 0.075, 0.71, 0.075, darkMetalMat, 1.15, 0.355, -0.62);
    addBox(scene, 0.055, 0.055, 0.80, darkMetalMat, 1.15, 0.18, -0.22);
    addBox(scene, 1.85, 0.05, 0.05, darkMetalMat, 0.22, 0.18, -0.58);

    // L-Return Side Table
    addBox(scene, 0.94, 0.06, 1.30, woodMat, 1.74, 0.70, 0.18);
    addBox(scene, 0.96, 0.022, 1.32, darkMetalMat, 1.74, 0.68, 0.18);
    addBox(scene, 0.07, 0.67, 0.07, darkMetalMat, 2.12, 0.335, 0.74);
    addBox(scene, 0.07, 0.67, 0.07, darkMetalMat, 1.36, 0.335, 0.74);
    addBox(scene, 0.07, 0.67, 0.07, darkMetalMat, 2.12, 0.335, -0.38);

    // Desk Power Cables curving cleanly from stations to rear wall
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.78, -0.32),
      new THREE.Vector3(-0.4, 0.76, -0.65),
      new THREE.Vector3(0.45, 0.74, -0.78),
      new THREE.Vector3(0.85, 0.25, -1.28),
    ]);
    const cableMesh = new THREE.Mesh(track(new THREE.TubeGeometry(cableCurve, 18, 0.012, 8, false)), darkMetalMat);
    scene.add(cableMesh);

    const interactiveGroups: Array<{ station: StationId; group: THREE.Group }> = [];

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
    fileGroup.position.set(-0.82, 0.775, -0.18);
    addBox(fileGroup, 0.44, 0.022, 0.30, brushedMetalMat, 0, 0.011, 0);
    addBox(fileGroup, 0.36, 0.008, 0.14, darkMetalMat, 0, 0.024, 0.04);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.022, -0.145);
    lidPivot.rotation.x = -0.32;
    addBox(lidPivot, 0.44, 0.28, 0.016, brushedMetalMat, 0, 0.14, 0);
    const lapScr = makeDynamicScreen();
    const lapMat = track(
      new THREE.MeshStandardMaterial({ map: lapScr.tex, emissive: "#ffffff", emissiveMap: lapScr.tex, emissiveIntensity: 0.65 })
    );
    addBox(lidPivot, 0.40, 0.24, 0.006, lapMat, 0, 0.14, 0.008, false, false);
    fileGroup.add(lidPivot);
    addBox(fileGroup, 0.11, 0.018, 0.07, darkMetalMat, -0.32, 0.009, 0.08);
    scene.add(fileGroup);
    interactiveGroups.push({ station: "file", group: fileGroup });

    // STATION ②: LAYAR HP TARGET + DESK MAT + KEYBOARD + INTERCOM PHONE
    const hpGroup = new THREE.Group();
    hpGroup.position.set(-0.05, 0.775, -0.22);
    addBox(hpGroup, 0.86, 0.008, 0.50, accentBlueMat, 0, 0.004, 0.08, false, true);
    addBox(hpGroup, 0.10, 0.16, 0.10, darkMetalMat, -0.46, 0.08, -0.14);
    addBox(hpGroup, 0.10, 0.16, 0.10, darkMetalMat, 0.46, 0.08, -0.14);
    const cradle = new THREE.Group();
    cradle.position.set(0, 0.17, -0.08);
    cradle.rotation.x = -0.18;
    addBox(cradle, 0.48, 0.30, 0.028, darkMetalMat, 0, 0, 0);
    const hpScr = makeDynamicScreen();
    const hpMat = track(
      new THREE.MeshStandardMaterial({ map: hpScr.tex, emissive: "#ffffff", emissiveMap: hpScr.tex, emissiveIntensity: 0.58 })
    );
    addBox(cradle, 0.44, 0.25, 0.008, hpMat, 0, 0, 0.015, false, false);
    hpGroup.add(cradle);
    addBox(hpGroup, 0.09, 0.04, 0.12, darkMetalMat, 0, 0.02, -0.12);
    addBox(hpGroup, 0.38, 0.018, 0.13, brushedMetalMat, -0.05, 0.015, 0.18);
    addBox(hpGroup, 0.065, 0.026, 0.10, leatherMat, 0.26, 0.018, 0.18);
    addBox(hpGroup, 0.10, 0.006, 0.10, yellowStickyMat, -0.32, 0.012, 0.22);
    scene.add(hpGroup);
    interactiveGroups.push({ station: "hp", group: hpGroup });

    // STATION ③: MONITOR LINK & QRIS + AUXILIARY STACKED CRT TELEMETRY
    const linkGroup = new THREE.Group();
    linkGroup.position.set(0.82, 0.775, -0.30);
    linkGroup.rotation.y = -0.32;
    addBox(linkGroup, 0.24, 0.018, 0.18, darkMetalMat, 0, 0.009, 0);
    addBox(linkGroup, 0.05, 0.16, 0.05, darkMetalMat, 0, 0.09, -0.04);
    addBox(linkGroup, 0.62, 0.36, 0.032, darkMetalMat, 0, 0.27, 0);
    const linkScr = makeDynamicScreen();
    const linkMat = track(
      new THREE.MeshStandardMaterial({ map: linkScr.tex, emissive: "#ffffff", emissiveMap: linkScr.tex, emissiveIntensity: 0.72 })
    );
    addBox(linkGroup, 0.57, 0.31, 0.008, linkMat, 0, 0.27, 0.016, false, false);

    // Stacked Mini CRT Monitor beside Monitor ③ (FNAF Telemetry aesthetic!)
    const auxScr = makeDynamicScreen(256, 192);
    const auxMat = track(
      new THREE.MeshStandardMaterial({ map: auxScr.tex, emissive: "#ffffff", emissiveMap: auxScr.tex, emissiveIntensity: 0.62 })
    );
    addBox(linkGroup, 0.28, 0.22, 0.24, darkMetalMat, 0.50, 0.11, 0.04);
    addBox(linkGroup, 0.24, 0.17, 0.01, auxMat, 0.50, 0.11, 0.16, false, false);
    scene.add(linkGroup);
    interactiveGroups.push({ station: "link", group: linkGroup });

    // Practical Swing-Arm Desk Lamp + Glowing Bulb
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
    const lampBulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 12, 12)), lampBulbMat);
    lampBulb.position.set(0.99, 1.34, -0.29);
    scene.add(lampBulb);

    // Classic FNAF-Style Spinning Oscillating Desk Fan (Left-Front Desk Corner)
    const fanGroup = new THREE.Group();
    fanGroup.position.set(-1.14, 0.775, 0.14);
    fanGroup.rotation.y = 0.45;
    const fanBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.10, 0.026, 18)), darkMetalMat);
    fanBase.position.y = 0.013;
    fanBase.castShadow = true;
    fanGroup.add(fanBase);
    addBox(fanGroup, 0.028, 0.13, 0.028, darkMetalMat, 0, 0.08, -0.01);
    const fanHead = new THREE.Group();
    fanHead.position.set(0, 0.19, 0.01);
    const guardRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.009, 10, 24)), brushedMetalMat);
    fanHead.add(guardRing);
    const fanMotor = new THREE.Mesh(track(new THREE.CylinderGeometry(0.034, 0.034, 0.08, 12)), darkMetalMat);
    fanMotor.rotation.x = Math.PI / 2;
    fanMotor.position.z = -0.03;
    fanHead.add(fanMotor);
    const fanBlades = new THREE.Group();
    for (let b = 0; b < 4; b++) {
      const blade = addBox(fanBlades, 0.032, 0.09, 0.006, brushedMetalMat, 0, 0.05, 0.01, false, false);
      blade.rotation.z = (b * Math.PI) / 2;
      blade.position.set(Math.sin(blade.rotation.z) * 0.045, Math.cos(blade.rotation.z) * 0.045, 0.01);
    }
    fanHead.add(fanBlades);
    fanGroup.add(fanHead);
    scene.add(fanGroup);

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
      new THREE.MeshStandardMaterial({ map: vuTex, emissive: "#ffffff", emissiveMap: vuTex, emissiveIntensity: 0.65 })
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

    const earMat = track(new THREE.MeshStandardMaterial({ color: "#1E8E54", emissive: "#1E8E54", emissiveIntensity: 0.85 }));
    const earLed = addBox(audioGroup, 0.045, 0.045, 0.02, earMat, -0.18, 0.08, 0.215, false, false);
    scene.add(audioGroup);
    interactiveGroups.push({ station: "audio", group: audioGroup });

    // Grounded Desk Accessories: Ceramic Mug, Evidence Folders, Succulent
    // Left & Right FNAF Security Corridors + Sliding Steel Doors + Hallway Lights + Intel Silhouettes
    const doorSteelMat = track(
      new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.36, metalness: 0.72 })
    );
    const doorHazardMat = track(
      new THREE.MeshStandardMaterial({ color: "#F3DA64", roughness: 0.65, metalness: 0.1 })
    );
    const leftDoorLedMat = track(
      new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.9 })
    );
    const rightDoorLedMat = track(
      new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.9 })
    );

    // Left Doorway Frame & Dark Hallway Alcove
    addBox(scene, 0.12, 2.3, 0.9, darkMetalMat, -2.54, 1.15, -0.42);
    addBox(scene, 0.08, 2.3, 0.12, darkMetalMat, -2.42, 1.15, 0.08);
    const leftDoorMesh = addBox(scene, 0.07, 1.85, 0.78, doorSteelMat, -2.44, 2.02, -0.36);
    addBox(leftDoorMesh, 0.08, 0.12, 0.78, doorHazardMat, 0, -0.84, 0);
    addBox(scene, 0.04, 0.14, 0.08, leftDoorLedMat, -2.35, 1.06, 0.08, false, false);

    // Right Doorway Frame & Armored Shutter
    addBox(scene, 0.12, 2.3, 0.9, darkMetalMat, 2.86, 1.15, -0.42);
    addBox(scene, 0.08, 2.3, 0.12, darkMetalMat, 2.74, 1.15, 0.08);
    const rightDoorMesh = addBox(scene, 0.07, 1.85, 0.78, doorSteelMat, 2.76, 2.02, -0.36);
    addBox(rightDoorMesh, 0.08, 0.12, 0.78, doorHazardMat, 0, -0.84, 0);
    addBox(scene, 0.04, 0.14, 0.08, rightDoorLedMat, 2.67, 1.06, 0.08, false, false);

    // Hallway Flashlight Points
    const leftHallLight = new THREE.PointLight("#F8FAFC", 0, 2.8, 1.6);
    leftHallLight.position.set(-2.15, 1.45, -0.36);
    scene.add(leftHallLight);
    const rightHallLight = new THREE.PointLight("#F8FAFC", 0, 2.8, 1.6);
    rightHallLight.position.set(2.45, 1.45, -0.36);
    scene.add(rightHallLight);

    // Mysterious 3D Intel Stalker Silhouettes (Dark coat + red-tinted sunglasses glint!)
    const buildIntelStalker = (xPos: number, rotY: number) => {
      const grp = new THREE.Group();
      grp.position.set(xPos, 0, -0.36);
      grp.rotation.y = rotY;
      const coatMat = track(new THREE.MeshStandardMaterial({ color: "#0B0E14", roughness: 0.78 }));
      const visorMat = track(
        new THREE.MeshStandardMaterial({ color: "#EF4444", emissive: "#EF4444", emissiveIntensity: 0.9 })
      );
      const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.24, 1.18, 12)), coatMat);
      torso.position.y = 0.62;
      grp.add(torso);
      const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 14, 12)), coatMat);
      head.position.y = 1.38;
      grp.add(head);
      const brim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 14)), coatMat);
      brim.position.y = 1.46;
      grp.add(brim);
      addBox(grp, 0.08, 0.04, 0.04, visorMat, -0.055, 1.39, 0.13, false, false);
      addBox(grp, 0.08, 0.04, 0.04, visorMat, 0.055, 1.39, 0.13, false, false);
      grp.visible = false;
      scene.add(grp);
      return grp;
    };
    const leftIntelGroup = buildIntelStalker(-2.58, Math.PI / 2);
    const rightIntelGroup = buildIntelStalker(2.90, -Math.PI / 2);

    const mugMat = track(new THREE.MeshStandardMaterial({ color: "#B92622", roughness: 0.32 }));
    const mug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.042, 0.038, 0.095, 16)), mugMat);
    mug.position.set(1.42, 0.778, -0.02);
    mug.castShadow = true;
    scene.add(mug);

    // Stacked Manila Case Folders
    addBox(scene, 0.24, 0.014, 0.32, drawerWoodMat, 1.48, 0.738, 0.56);
    addBox(scene, 0.24, 0.014, 0.32, yellowStickyMat, 1.49, 0.752, 0.55);

    const potMat = track(new THREE.MeshStandardMaterial({ color: "#9C5A3C", roughness: 0.85 }));
    const plantMat = track(new THREE.MeshStandardMaterial({ color: "#2E7D4F", roughness: 0.7 }));
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.052, 0.11, 14)), potMat);
    pot.position.set(1.88, 0.785, -0.26);
    pot.castShadow = true;
    scene.add(pot);
    const cactus = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.042, 0.09, 6, 10)), plantMat);
    cactus.position.set(1.88, 0.88, -0.26);
    cactus.castShadow = true;
    scene.add(cactus);

    // Ergonomic Foreground Sliding Work Chair
    const chairGroup = new THREE.Group();
    chairGroup.position.set(initialPreset.chairX, 0, 0.74);
    chairGroup.rotation.y = initialPreset.chairRot;
    // Central pneumatic pedestal + 4 caster legs
    const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.04, 0.38, 12)), brushedMetalMat);
    stem.position.y = 0.23;
    chairGroup.add(stem);
    [
      [-0.22, 0.22],
      [0.22, 0.22],
      [-0.22, -0.22],
      [0.22, -0.22],
    ].forEach(([lx, lz]) => {
      const leg = addBox(chairGroup, 0.032, 0.03, 0.30, darkMetalMat, lx * 0.5, 0.05, lz * 0.5);
      leg.rotation.y = Math.atan2(lx, lz);
      const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10)), darkMetalMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(lx, 0.024, lz);
      chairGroup.add(wheel);
    });
    addBox(chairGroup, 0.48, 0.065, 0.45, leatherMat, 0, 0.45, 0);
    addBox(chairGroup, 0.032, 0.36, 0.032, darkMetalMat, 0, 0.62, 0.21);
    addBox(chairGroup, 0.44, 0.24, 0.048, leatherMat, 0, 0.78, 0.22);
    scene.add(chairGroup);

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
    let lastTime = performance.now();
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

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

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const smooth = 1 - Math.exp(-7.5 * dt);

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
        camera.position.lerp(goalPos, smooth);
        controls.target.lerp(goalTarget, smooth);
        if (camera.position.distanceTo(goalPos) < 0.015) {
          camera.position.copy(goalPos);
          controls.target.copy(goalTarget);
          isFlying = false;
        }
      }

      // Spin & oscillate FNAF desk fan (paused when power browns out or reduced motion)
      if (!reducedMotion && !brownoutRef.current) {
        fanBlades.rotation.z += dt * 15;
        fanHead.rotation.y = Math.sin(now * 0.00095) * 0.36;
      }

      // Dynamic FNAF Night-Shift Lighting: Practical Lamp + Power Brownout + Threat Red Beacon
      const lampActive = lampOnRef.current && !brownoutRef.current;
      const targetLampIntensity = lampActive ? 3.4 : 0.12;
      lampSpot.intensity += (targetLampIntensity - lampSpot.intensity) * smooth;
      lampBulbMat.emissiveIntensity = lampActive ? 1.6 : 0.08;
      hemi.intensity += ((brownoutRef.current ? 0.18 : 0.72) - hemi.intensity) * smooth;
      moonLight.intensity += ((brownoutRef.current ? 0.38 : 1.15) - moonLight.intensity) * smooth;

      const panicTarget = threatActiveRef.current ? 1.6 + Math.sin(now * 0.011) * 1.1 : 0;
      panicBeacon.intensity += (panicTarget - panicBeacon.intensity) * smooth;

      // Animate FNAF Left & Right Security Doors + Hallway Lights + 3D Intel Silhouettes
      const leftGoalY = leftDoorRef.current ? 0.94 : 2.12;
      const rightGoalY = rightDoorRef.current ? 0.94 : 2.12;
      leftDoorMesh.position.y += (leftGoalY - leftDoorMesh.position.y) * Math.min(1, smooth * 1.7);
      rightDoorMesh.position.y += (rightGoalY - rightDoorMesh.position.y) * Math.min(1, smooth * 1.7);

      leftDoorLedMat.color.set(leftDoorRef.current ? "#22C55E" : "#EF4444");
      leftDoorLedMat.emissive.set(leftDoorRef.current ? "#22C55E" : "#EF4444");
      rightDoorLedMat.color.set(rightDoorRef.current ? "#22C55E" : "#EF4444");
      rightDoorLedMat.emissive.set(rightDoorRef.current ? "#22C55E" : "#EF4444");

      const llTarget = leftLightRef.current && !brownoutRef.current ? 3.8 : 0;
      const rlTarget = rightLightRef.current && !brownoutRef.current ? 3.8 : 0;
      leftHallLight.intensity += (llTarget - leftHallLight.intensity) * Math.min(1, smooth * 2.2);
      rightHallLight.intensity += (rlTarget - rightHallLight.intensity) * Math.min(1, smooth * 2.2);

      leftIntelGroup.visible = intelLeftRef.current && (leftLightRef.current || !leftDoorRef.current);
      rightIntelGroup.visible = intelRightRef.current && (rightLightRef.current || !rightDoorRef.current);
      leftIntelGroup.position.x = leftDoorRef.current ? -2.70 : -2.28;
      rightIntelGroup.position.x = rightDoorRef.current ? 2.98 : 2.58;

      const targetChair = CAMERA_PRESETS[mode];
      chairGroup.position.x += (targetChair.chairX - chairGroup.position.x) * smooth;
      chairGroup.rotation.y += (targetChair.chairRot - chairGroup.rotation.y) * smooth;
      lampSpot.target.position.x += (targetChair.lampX - lampSpot.target.position.x) * smooth;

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
    rafId = requestAnimationFrame(animate);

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
            [1–4] Stasiun · [C] CCTV · [Q/E] Kunci Pintu · [F/G] Senter · [L] Lampu · [H] Headset
          </div>
        </div>
      )}
    </div>
  );
};
