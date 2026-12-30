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
 * Builds an adult-proportioned articulated 3D Intel character using Quaternius CC0
 * (`models/intel-agent.glb`) with tailored dark trench suit, contrasting shirt/tie/leather
 * materials, seamlessly socketed 3D head mapped with the pixel-censored portrait, and
 * a crumpled black plastic abduction bag gripped between gloved hands.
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

  // Crisp layered suit palette (not a single flat black slab!)
  const suitMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#081C11" : "#1B202C",
      roughness: 0.64,
      metalness: 0.08,
    })
  );
  const shirtMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#1E4D31" : "#94A3B8",
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  const tieMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#064E3B" : "#58131B",
      roughness: 0.45,
      metalness: 0.12,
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

  // Seamless UV-wrapped 3D Head Texture with mosaic eye censor
  const texLoader = new THREE.TextureLoader();
  const headTex = track(texLoader.load(`${BASE_URL}intel/intel-head-uv.png`));
  headTex.colorSpace = THREE.SRGBColorSpace;
  headTex.wrapS = THREE.ClampToEdgeWrapping;
  headTex.wrapT = THREE.ClampToEdgeWrapping;

  const headSkinMat = track(
    new THREE.MeshStandardMaterial({
      map: headTex,
      color: nv ? "#6EE7B7" : "#DED8CF",
      roughness: 0.62,
      metalness: 0.02,
    })
  );

  const censorVisorMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#05070B",
      roughness: 0.2,
      metalness: 0.15,
      transparent: true,
      opacity: 0.62,
    })
  );

  // Procedural fallback tailored suit while GLB loads cleanly
  [-0.095, 0.095].forEach((lx) => {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.064, 0.052, 0.78, 12)), suitMat);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    bodyGroup.add(leg);

    const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.10, 0.08, 0.21)), leatherMat);
    shoe.position.set(lx, 0.04, 0.04);
    shoe.castShadow = true;
    bodyGroup.add(shoe);
  });

  const jacket = new THREE.Mesh(track(new THREE.CylinderGeometry(0.195, 0.225, 0.68, 16)), suitMat);
  jacket.position.set(0, 1.06, 0);
  jacket.scale.set(1.12, 1, 0.68);
  jacket.castShadow = true;
  bodyGroup.add(jacket);

  const shirtV = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.26, 0.04)), shirtMat);
  shirtV.position.set(0, 1.32, 0.115);
  bodyGroup.add(shirtV);

  const tieMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.24, 0.02)), tieMat);
  tieMesh.position.set(0, 1.29, 0.132);
  bodyGroup.add(tieMesh);

  // Anatomically scaled 3D Head & Collar Seam (radius 0.112 fits adult 1.76m frame)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.44, 0.01);

  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.050, 0.062, 0.12, 16)),
    skinMat
  );
  neck.position.set(0, 0.04, 0);
  headGroup.add(neck);

  const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.114, 32, 24)), headSkinMat);
  skull.position.set(0, 0.155, 0.008);
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.92, 1.12, 0.88);
  skull.castShadow = true;
  headGroup.add(skull);

  // Subtle smoked-glass 3D censor strip floating over eye line
  const censorBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.145, 0.042, 0.026)), censorVisorMat);
  censorBar.position.set(0, 0.165, 0.098);
  headGroup.add(censorBar);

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

  // Upgrade body using Quaternius CC0 `intel-agent.glb`, keeping layered Suit/Shirt/Tie/Shoes materials & binding our censored 3D head to its skeletal Neck/Head height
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
      const targetHeight = 1.76;
      const scale = size.y > 0.01 ? targetHeight / size.y : 1;
      model.scale.setScalar(scale);
      model.position.y = -box.min.y * scale;
      model.updateMatrixWorld(true);

      let collarTopY = 1.43;

      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (/head|hair|face|eye|ear/i.test(m.name)) {
            m.visible = false;
            return;
          }
          if (/body/i.test(m.name)) {
            const b = new THREE.Box3().setFromObject(m);
            if (b.max.y > 1.2 && b.max.y < 1.6) {
              collarTopY = b.max.y - 0.03;
            }
          }
          m.castShadow = true;
          m.receiveShadow = true;

          // Preserve Quaternius' crisp multi-material regions with dark night-shift grading
          if (Array.isArray(m.material)) {
            m.material = m.material.map((mat) => {
              const mn = mat.name || "";
              if (/white/i.test(mn)) return shirtMat;
              if (/tie/i.test(mn)) return tieMat;
              if (/black/i.test(mn)) return leatherMat;
              if (/skin/i.test(mn)) return skinMat;
              return suitMat;
            });
          } else {
            const mn = (m.material as THREE.Material)?.name || "";
            if (/white/i.test(mn)) m.material = shirtMat;
            else if (/tie/i.test(mn)) m.material = tieMat;
            else if (/black/i.test(mn)) m.material = leatherMat;
            else if (/skin/i.test(mn)) m.material = skinMat;
            else m.material = suitMat;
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
        censorBar.position.x = Math.sin(timeSec * 44) * 0.006;
        bagGroup.position.z = 0.42 + Math.sin(timeSec * 20) * 0.07;
        bagGroup.scale.setScalar(1.25 + Math.sin(timeSec * 16) * 0.12);
        return;
      }

      const breath = Math.sin(timeSec * 1.9);
      root.position.y = breath * 0.010;
      const lean = stage === "door" ? 0.10 : stage === "near" ? 0.05 : 0.02;
      headGroup.rotation.z = Math.sin(timeSec * 0.85) * 0.07 + (stage === "door" ? -0.09 : 0);
      headGroup.rotation.x = lean + Math.sin(timeSec * 1.3) * 0.03;
      censorBar.position.x = Math.sin(timeSec * 11) * 0.003;
    },
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}
