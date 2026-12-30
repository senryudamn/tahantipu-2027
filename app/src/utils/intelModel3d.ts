import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface IntelCharacterRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  bagGroup: THREE.Group;
  updatePose: (
    timeSec: number,
    stage: "none" | "far" | "near" | "door" | "lunge"
  ) => void;
  dispose: () => void;
}

const BASE_URL =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";

/**
 * Builds an ominous, sharply tailored 3D Intel detective rig:
 * - Quaternius CC0 suited body (`models/intel-agent.glb`) enhanced with raised storm-collar & long overcoat skirt
 * - Sculpted multi-part 3D head (cranium + tapered jaw + 3D side-parted hair volume) UV-mapped cleanly with the pixel-censored face
 * - Curved smoked visor film flush against the brow line + crumpled black plastic bag held forward
 */
export function createIntelCharacter3D(options?: {
  nightVision?: boolean;
  showBag?: boolean;
}): IntelCharacterRig {
  const nv = Boolean(options?.nightVision);
  const showBag = Boolean(options?.showBag);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(r: T): T => {
    disposables.push(r);
    return r;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Dark tailored noir trench-coat material hierarchy
  const coatMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#081C11" : "#151922",
      roughness: 0.62,
      metalness: 0.08,
    })
  );
  const coatTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#05140B" : "#0D1017",
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const shirtMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#1E4D31" : "#94A3B8",
      roughness: 0.75,
    })
  );
  const tieMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#064E3B" : "#4A1018",
      roughness: 0.48,
      metalness: 0.1,
    })
  );
  const leatherMat = track(
    new THREE.MeshStandardMaterial({
      color: "#090B10",
      roughness: 0.34,
      metalness: 0.25,
    })
  );
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#2C593D" : "#8E8376",
      roughness: 0.68,
    })
  );
  const hairMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#05120A" : "#141110",
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  // Seamless UV-mapped censored portrait texture
  const texLoader = new THREE.TextureLoader();
  const headTex = track(texLoader.load(`${BASE_URL}intel/intel-head-uv.png`));
  headTex.colorSpace = THREE.SRGBColorSpace;
  headTex.wrapS = THREE.ClampToEdgeWrapping;
  headTex.wrapT = THREE.ClampToEdgeWrapping;

  const headSkinMat = track(
    new THREE.MeshStandardMaterial({
      map: headTex,
      color: nv ? "#6EE7B7" : "#D6CFC6",
      roughness: 0.62,
      metalness: 0.02,
    })
  );

  // Procedural fallback body
  [-0.095, 0.095].forEach((lx) => {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.064, 0.052, 0.78, 12)), coatMat);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    bodyGroup.add(leg);

    const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.10, 0.08, 0.21)), leatherMat);
    shoe.position.set(lx, 0.04, 0.04);
    shoe.castShadow = true;
    bodyGroup.add(shoe);
  });

  const jacket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.195, 0.24, 0.78, 18)), coatMat);
  jacket.position.set(0, 1.02, 0);
  jacket.scale.set(1.12, 1, 0.68);
  jacket.castShadow = true;
  bodyGroup.add(jacket);

  const shirtV = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.26, 0.04)), shirtMat);
  shirtV.position.set(0, 1.32, 0.115);
  bodyGroup.add(shirtV);

  const tieMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.24, 0.02)), tieMat);
  tieMesh.position.set(0, 1.29, 0.132);
  bodyGroup.add(tieMesh);

  // Tailored Overcoat Accessories: Raised Storm Collar & Lower Coat Hem (persists even on GLB body!)
  const coatOverlay = new THREE.Group();
  const stormCollar = new THREE.Mesh(
    track(
      new THREE.CylinderGeometry(0.115, 0.142, 0.13, 20, 1, true, Math.PI * 0.22, Math.PI * 1.56)
    ),
    coatTrimMat
  );
  stormCollar.position.set(0, 1.46, -0.005);
  coatOverlay.add(stormCollar);

  // Long overcoat flared lower hem hugging hips/thighs for imposing FNAF silhouette
  const coatHem = new THREE.Mesh(
    track(
      new THREE.CylinderGeometry(0.195, 0.255, 0.44, 20, 1, true, Math.PI * 0.18, Math.PI * 1.64)
    ),
    coatTrimMat
  );
  coatHem.position.set(0, 0.72, -0.01);
  coatHem.scale.set(1.06, 1, 0.78);
  coatOverlay.add(coatHem);
  root.add(coatOverlay);

  // Sculpted Anatomical 3D Head (Cranium + Tapered Jaw + Ears + 3D Side-Parted Hair Volume + Subtle Curved Brow Visor)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0.015);

  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.048, 0.062, 0.12, 16)),
    skinMat
  );
  neck.position.set(0, 0.04, 0);
  headGroup.add(neck);

  // Upper skull
  const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.112, 32, 24)), headSkinMat);
  skull.position.set(0, 0.162, 0.008);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.90, 1.08, 0.90);
  skull.castShadow = true;
  headGroup.add(skull);

  // Sculpted lower jaw & chin contour (eliminates round-egg look)
  const jaw = new THREE.Mesh(track(new THREE.CylinderGeometry(0.090, 0.058, 0.085, 20)), skinMat);
  jaw.position.set(0, 0.095, 0.018);
  jaw.scale.set(0.86, 1, 0.92);
  headGroup.add(jaw);

  // Subtle side ears
  [-0.096, 0.096].forEach((ex) => {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.024, 10, 10)), skinMat);
    ear.position.set(ex, 0.15, 0.0);
    ear.scale.set(0.45, 1.15, 0.72);
    headGroup.add(ear);
  });

  // 3D Combed Side-Parted Hair Volume matching user screenshot silhouette
  const hairCap = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.116, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    hairMat
  );
  hairCap.position.set(-0.004, 0.174, 0.004);
  hairCap.rotation.x = -0.24;
  hairCap.rotation.z = 0.08;
  hairCap.scale.set(0.92, 1.06, 0.94);
  headGroup.add(hairCap);

  const hairSweep = new THREE.Mesh(track(new THREE.SphereGeometry(0.072, 14, 12)), hairMat);
  hairSweep.position.set(-0.032, 0.242, 0.035);
  hairSweep.scale.set(1.18, 0.52, 1.05);
  hairSweep.rotation.z = 0.22;
  headGroup.add(hairSweep);

  // Paper-thin curved smoked censor visor hugging the brow curvature (replaces bulky block)
  const visorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#05070B",
      roughness: 0.25,
      metalness: 0.15,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    })
  );
  const curvedVisor = new THREE.Mesh(
    track(
      new THREE.CylinderGeometry(0.106, 0.106, 0.036, 20, 1, true, -Math.PI * 0.26, Math.PI * 0.52)
    ),
    visorMat
  );
  curvedVisor.position.set(0, 0.168, 0.008);
  headGroup.add(curvedVisor);

  root.add(headGroup);

  // Tactile Crumpled Black Plastic Sack Prop gripped forward
  const bagMat = track(
    new THREE.MeshPhysicalMaterial({
      color: nv ? "#04140A" : "#07090D",
      roughness: 0.24,
      metalness: 0.16,
      clearcoat: 0.85,
      clearcoatRoughness: 0.2,
      flatShading: true,
      side: THREE.DoubleSide,
    })
  );
  const bagGroup = new THREE.Group();
  bagGroup.position.set(0, 1.30, 0.34);
  const bagRing = new THREE.Mesh(track(new THREE.CylinderGeometry(0.17, 0.22, 0.42, 12, 3, true)), bagMat);
  bagRing.rotation.x = Math.PI / 2.2;
  bagGroup.add(bagRing);
  for (let i = 0; i < 7; i++) {
    const fold = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.095, 1)), bagMat);
    const a = (i / 7) * Math.PI * 2;
    fold.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.11, -0.04 + (i % 2) * 0.07);
    fold.scale.set(1.2, 0.82, 1.35);
    bagGroup.add(fold);
  }
  bagGroup.visible = showBag;
  root.add(bagGroup);

  // Upgrade body using Quaternius CC0 `intel-agent.glb` while keeping storm-collar & long overcoat hem
  let disposed = false;
  let mixer: THREE.AnimationMixer | null = null;
  let activeAction: THREE.AnimationAction | null = null;
  let currentAnimKind: "idle" | "lunge" = "idle";
  let lastPoseTime = 0;
  let lungeAction: THREE.AnimationAction | null = null;
  let idleAction: THREE.AnimationAction | null = null;

  const loader = new GLTFLoader();
  loader.load(
    `${BASE_URL}models/intel-agent.glb`,
    (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const targetHeight = 1.78;
      const scale = size.y > 0.01 ? targetHeight / size.y : 1;
      model.scale.setScalar(scale);
      model.position.y = -box.min.y * scale;
      model.updateMatrixWorld(true);

      let collarTopY = 1.44;

      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (/head|hair|face|eye|ear/i.test(m.name)) {
            m.visible = false;
            return;
          }
          if (/body/i.test(m.name)) {
            const b = new THREE.Box3().setFromObject(m);
            if (b.max.y > 1.2 && b.max.y < 1.65) {
              collarTopY = b.max.y - 0.03;
            }
          }
          m.castShadow = true;
          m.receiveShadow = true;

          if (Array.isArray(m.material)) {
            m.material = m.material.map((mat) => {
              const mn = mat.name || "";
              if (/white/i.test(mn)) return shirtMat;
              if (/tie/i.test(mn)) return tieMat;
              if (/black/i.test(mn)) return leatherMat;
              if (/skin/i.test(mn)) return skinMat;
              return coatMat;
            });
          } else {
            const mn = (m.material as THREE.Material)?.name || "";
            if (/white/i.test(mn)) m.material = shirtMat;
            else if (/tie/i.test(mn)) m.material = tieMat;
            else if (/black/i.test(mn)) m.material = leatherMat;
            else if (/skin/i.test(mn)) m.material = skinMat;
            else m.material = coatMat;
          }
        }
      });

      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        const idleClip =
          gltf.animations.find((a) => /Idle_Neutral/i.test(a.name)) ??
          gltf.animations.find((a) => /Idle/i.test(a.name)) ??
          gltf.animations[0];
        const lungeClip =
          gltf.animations.find((a) => /Interact|Punch|Run/i.test(a.name)) ?? idleClip;
        idleAction = mixer.clipAction(idleClip);
        lungeAction = mixer.clipAction(lungeClip);
        idleAction.play();
        activeAction = idleAction;
      }

      bodyGroup.visible = false;
      root.add(model);
      headGroup.position.set(0, collarTopY, 0.015);
      stormCollar.position.set(0, collarTopY + 0.02, -0.005);
    },
    undefined,
    () => {
      // Fallback tailored procedural suit stays active cleanly
    }
  );

  return {
    root,
    headGroup,
    bagGroup,
    updatePose: (timeSec, stage) => {
      if (mixer) {
        const wantKind = stage === "lunge" ? "lunge" : "idle";
        if (wantKind !== currentAnimKind && lungeAction && idleAction) {
          currentAnimKind = wantKind;
          const nextAct = wantKind === "lunge" ? lungeAction : idleAction;
          if (activeAction && activeAction !== nextAct) {
            activeAction.fadeOut(0.15);
          }
          nextAct.reset().fadeIn(0.15).play();
          activeAction = nextAct;
        }
        const dt = lastPoseTime > 0 ? Math.min(0.05, Math.max(0.001, timeSec - lastPoseTime)) : 0.016;
        lastPoseTime = timeSec;
        mixer.update(dt * (stage === "lunge" ? 1.85 : 0.85));
      }

      if (stage === "lunge") {
        root.position.y = Math.sin(timeSec * 36) * 0.025;
        headGroup.rotation.z = Math.sin(timeSec * 28) * 0.12;
        headGroup.rotation.x = 0.09 + Math.cos(timeSec * 22) * 0.05;
        bagGroup.position.z = 0.42 + Math.sin(timeSec * 20) * 0.07;
        bagGroup.scale.setScalar(1.25 + Math.sin(timeSec * 16) * 0.12);
        return;
      }

      const breath = Math.sin(timeSec * 1.9);
      root.position.y = breath * 0.010;
      const lean = stage === "door" ? 0.10 : stage === "near" ? 0.05 : 0.02;
      headGroup.rotation.z = Math.sin(timeSec * 0.85) * 0.07 + (stage === "door" ? -0.09 : 0);
      headGroup.rotation.x = lean + Math.sin(timeSec * 1.3) * 0.03;
    },
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}
