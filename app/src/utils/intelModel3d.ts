import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface IntelCharacterRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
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
 * Builds a realistic articulated 3D Intel character using the Quaternius CC0 suit mesh
 * (`models/intel-agent.glb`) paired with a smoothly sculpted 3D head mapped seamlessly
 * from `intel/intel-head-uv.png`, plus a crumpled black plastic bag held in hand.
 */
export function createIntelCharacter3D(options?: {
  nightVision?: boolean;
  showBag?: boolean;
}): IntelCharacterRig {
  const nv = Boolean(options?.nightVision);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(r: T): T => {
    disposables.push(r);
    return r;
  };

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const coatMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#07180E" : "#12151C",
      roughness: 0.78,
      metalness: 0.08,
    })
  );
  const suitInnerMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#0C2918" : "#1E293B",
      roughness: 0.65,
      metalness: 0.12,
    })
  );
  const skinFallbackMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#2C593D" : "#B5AA9A",
      roughness: 0.68,
    })
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({
      color: "#090B10",
      roughness: 0.45,
      metalness: 0.35,
    })
  );

  // Seamless UV-wrapped 3D Head Texture using uploaded user face screenshot
  const texLoader = new THREE.TextureLoader();
  const headTex = track(texLoader.load(`${BASE_URL}intel/intel-head-uv.png`));
  headTex.colorSpace = THREE.SRGBColorSpace;
  headTex.wrapS = THREE.ClampToEdgeWrapping;
  headTex.wrapT = THREE.ClampToEdgeWrapping;

  const headSkinMat = track(
    new THREE.MeshStandardMaterial({
      map: headTex,
      color: nv ? "#6EE7B7" : "#EBE6DF",
      roughness: 0.62,
      metalness: 0.02,
    })
  );

  // Procedural fallback body (seamlessly replaced once intel-agent.glb finishes loading)
  [-0.105, 0.105].forEach((lx) => {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.068, 0.056, 0.78, 12)), bootMat);
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    bodyGroup.add(leg);

    const boot = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.09, 0.22)), bootMat);
    boot.position.set(lx, 0.045, 0.04);
    boot.castShadow = true;
    bodyGroup.add(boot);
  });

  const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.255, 0.58, 16)), coatMat);
  skirt.position.set(0, 0.74, 0);
  skirt.scale.set(1.06, 1, 0.72);
  skirt.castShadow = true;
  bodyGroup.add(skirt);

  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.225, 0.185, 0.46, 16)), coatMat);
  torso.position.set(0, 1.24, 0);
  torso.scale.set(1.12, 1, 0.68);
  torso.castShadow = true;
  bodyGroup.add(torso);

  [-0.08, 0.08].forEach((lx) => {
    const lapel = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.24, 0.035)), suitInnerMat);
    lapel.position.set(lx, 1.32, 0.13);
    lapel.rotation.z = lx < 0 ? 0.24 : -0.24;
    lapel.rotation.y = lx < 0 ? -0.2 : 0.2;
    bodyGroup.add(lapel);
  });

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 1.41, 0);
  const lUpper = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.056, 0.24, 6, 10)), coatMat);
  lUpper.position.set(0, -0.15, 0);
  leftArm.add(lUpper);
  const lFore = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.048, 0.22, 6, 10)), coatMat);
  lFore.position.set(0.01, -0.40, 0.04);
  lFore.rotation.x = -0.24;
  leftArm.add(lFore);
  const lHand = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 10, 10)), skinFallbackMat);
  lHand.position.set(0.01, -0.54, 0.08);
  leftArm.add(lHand);
  bodyGroup.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.26, 1.41, 0);
  const rUpper = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.056, 0.24, 6, 10)), coatMat);
  rUpper.position.set(0, -0.15, 0.02);
  rUpper.rotation.x = -0.25;
  rightArm.add(rUpper);
  const rFore = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.048, 0.22, 6, 10)), coatMat);
  rFore.position.set(-0.04, -0.27, 0.16);
  rFore.rotation.x = -1.05;
  rightArm.add(rFore);
  bodyGroup.add(rightArm);

  // Sculpted High-Detail 3D Head with seamless user screenshot texture
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.48, 0.02);

  const neck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.062, 0.075, 0.14, 16)),
    skinFallbackMat
  );
  neck.position.set(0, 0.03, 0);
  headGroup.add(neck);

  const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.132, 32, 24)), headSkinMat);
  skull.position.set(0, 0.165, 0.01);
  // Three.js SphereGeometry puts u=0.5 along +X; rotate -PI/2 so center face points directly +Z
  skull.rotation.y = -Math.PI / 2;
  skull.scale.set(0.95, 1.12, 0.88);
  skull.castShadow = true;
  headGroup.add(skull);

  root.add(headGroup);

  // Crumpled Black LDPE Plastic Bag Prop gripped forward during abduction / jumpscare
  const bagMat = track(
    new THREE.MeshPhysicalMaterial({
      color: nv ? "#04140A" : "#07090D",
      roughness: 0.22,
      metalness: 0.15,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
      flatShading: true,
      side: THREE.DoubleSide,
    })
  );
  const bagGroup = new THREE.Group();
  bagGroup.position.set(0, 1.28, 0.36);
  const bagCore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.24, 0.44, 12, 3, true)), bagMat);
  bagCore.rotation.x = Math.PI / 2.2;
  bagGroup.add(bagCore);
  for (let i = 0; i < 6; i++) {
    const fold = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.11, 1)), bagMat);
    const a = (i / 6) * Math.PI * 2;
    fold.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.12, -0.05 + (i % 2) * 0.08);
    fold.scale.set(1.2, 0.85, 1.4);
    bagGroup.add(fold);
  }
  bagGroup.visible = Boolean(options?.showBag);
  root.add(bagGroup);

  // Upgrade body mesh with Quaternius CC0 suited agent GLB while replacing its low-poly head with our high-detail user-face 3D skull
  let disposed = false;
  let mixer: THREE.AnimationMixer | null = null;
  let lastPoseTime = 0;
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

      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          const mBox = new THREE.Box3().setFromObject(m);
          const centerY = (mBox.min.y + mBox.max.y) * 0.5;
          // Hide original generic Quaternius head/hair meshes so our sculpted user-face 3D head cleanly crowns the collar
          if (centerY > 1.48 || /head|hair|face|eye|ear/i.test(m.name)) {
            m.visible = false;
            return;
          }
          m.castShadow = true;
          m.receiveShadow = true;
          m.material = nv ? coatMat : m.name.toLowerCase().includes("shirt") ? suitInnerMat : coatMat;
        }
      });

      if (gltf.animations && gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(model);
        const idleClip =
          gltf.animations.find((a) => /idle/i.test(a.name)) ?? gltf.animations[0];
        mixer.clipAction(idleClip).play();
      }
      bodyGroup.visible = false;
      root.add(model);
      headGroup.position.set(0, 1.48, 0.02);
    },
    undefined,
    () => {
      // Procedural articulated suit remains cleanly active if GLB fetch is interrupted
    }
  );

  return {
    root,
    headGroup,
    leftArm,
    rightArm,
    bagGroup,
    updatePose: (timeSec, stage) => {
      if (mixer) {
        const dt = lastPoseTime > 0 ? Math.min(0.05, Math.max(0.001, timeSec - lastPoseTime)) : 0.016;
        lastPoseTime = timeSec;
        mixer.update(dt);
      }
      if (stage === "lunge") {
        root.position.y = Math.sin(timeSec * 38) * 0.03;
        headGroup.rotation.z = Math.sin(timeSec * 29) * 0.14;
        headGroup.rotation.x = 0.08 + Math.cos(timeSec * 24) * 0.06;
        bagGroup.position.z = 0.44 + Math.sin(timeSec * 22) * 0.08;
        bagGroup.scale.setScalar(1.18 + Math.sin(timeSec * 18) * 0.12);
        return;
      }
      const breath = Math.sin(timeSec * 1.9);
      root.position.y = breath * 0.012;
      const lean = stage === "door" ? 0.11 : stage === "near" ? 0.06 : 0.02;
      headGroup.rotation.z = Math.sin(timeSec * 0.85) * 0.08 + (stage === "door" ? -0.10 : 0);
      headGroup.rotation.x = lean + Math.sin(timeSec * 1.3) * 0.03;
      leftArm.rotation.z = -0.06 + Math.sin(timeSec * 1.1) * 0.03;
      rightArm.rotation.x = Math.sin(timeSec * 1.4) * 0.04;
    },
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}
