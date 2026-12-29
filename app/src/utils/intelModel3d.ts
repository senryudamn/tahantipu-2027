import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface IntelCharacterRig {
  root: THREE.Group;
  censorGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  updatePose: (timeSec: number, stage: "none" | "far" | "near" | "door") => void;
  dispose: () => void;
}

const BASE_URL =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";

/**
 * Builds an articulated 3D Intel character (coat silhouette, lapels, anatomical head/hat,
 * bent arms holding an encrypted receiver, and a 3D frosted voxel face-censor visor),
 * and optionally upgrades the mesh if a CC0 GLB model (`public/models/intel-agent.glb`) is present.
 */
export function createIntelCharacter3D(options?: {
  nightVision?: boolean;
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
      color: nv ? "#07180E" : "#141821",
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
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#1E4D31" : "#3F3A38",
      roughness: 0.72,
    })
  );
  const bootMat = track(
    new THREE.MeshStandardMaterial({
      color: "#090B10",
      roughness: 0.45,
      metalness: 0.35,
    })
  );
  const glassPixelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: nv ? "#34D399" : "#94A3B8",
      emissive: nv ? "#064E3B" : "#0F172A",
      emissiveIntensity: nv ? 0.55 : 0.25,
      roughness: 0.22,
      metalness: 0.18,
      transparent: true,
      opacity: 0.76,
    })
  );
  const ledScreenMat = track(
    new THREE.MeshStandardMaterial({
      color: nv ? "#34D399" : "#38BDF8",
      emissive: nv ? "#10B981" : "#0284C7",
      emissiveIntensity: 0.9,
    })
  );

  // Legs & boots (grounded at y = 0)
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

  // Lower trenchcoat skirt + tailored upper chest + raised lapels
  const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.255, 0.58, 16)), coatMat);
  skirt.position.set(0, 0.74, 0);
  skirt.scale.set(1.06, 1, 0.72);
  skirt.castShadow = true;
  bodyGroup.add(skirt);

  const belt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.195, 0.195, 0.045, 16)), bootMat);
  belt.position.set(0, 1.01, 0);
  belt.scale.set(1.06, 1, 0.72);
  bodyGroup.add(belt);

  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.225, 0.185, 0.46, 16)), coatMat);
  torso.position.set(0, 1.24, 0);
  torso.scale.set(1.12, 1, 0.68);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Coat collar + raised storm lapels + inner tie V
  const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.145, 0.175, 0.14, 14, 1, true)), coatMat);
  collar.position.set(0, 1.46, -0.01);
  bodyGroup.add(collar);

  [-0.08, 0.08].forEach((lx) => {
    const lapel = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.24, 0.035)), suitInnerMat);
    lapel.position.set(lx, 1.32, 0.13);
    lapel.rotation.z = lx < 0 ? 0.24 : -0.24;
    lapel.rotation.y = lx < 0 ? -0.2 : 0.2;
    bodyGroup.add(lapel);
  });

  // Left arm hanging menacingly
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.26, 1.41, 0);
  const lUpper = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.056, 0.24, 6, 10)), coatMat);
  lUpper.position.set(0, -0.15, 0);
  leftArm.add(lUpper);
  const lFore = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.048, 0.22, 6, 10)), coatMat);
  lFore.position.set(0.01, -0.40, 0.04);
  lFore.rotation.x = -0.24;
  leftArm.add(lFore);
  const lHand = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 10, 10)), skinMat);
  lHand.position.set(0.01, -0.54, 0.08);
  leftArm.add(lHand);
  bodyGroup.add(leftArm);

  // Right arm holding glowing tactical communicator / scanner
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
  const tablet = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.018, 0.15)), bootMat);
  tablet.position.set(-0.06, -0.24, 0.29);
  tablet.rotation.x = 0.4;
  rightArm.add(tablet);
  const tabletScr = new THREE.Mesh(track(new THREE.BoxGeometry(0.088, 0.005, 0.12)), ledScreenMat);
  tabletScr.position.set(-0.06, -0.23, 0.292);
  tabletScr.rotation.x = 0.4;
  rightArm.add(tabletScr);
  bodyGroup.add(rightArm);

  // Anatomical 3D Head, Neck, Dark Fedora/Cap & 3D Voxel Face-Censor Matrix
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.50, 0.01);

  const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.062, 0.072, 0.10, 12)), skinMat);
  neck.position.set(0, 0.02, 0);
  headGroup.add(neck);

  const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.125, 18, 14)), skinMat);
  skull.position.set(0, 0.15, 0.01);
  skull.scale.set(0.88, 1.06, 0.96);
  skull.castShadow = true;
  headGroup.add(skull);

  // Tilted Noir Fedora Hat
  const brim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.215, 0.225, 0.018, 22)), bootMat);
  brim.position.set(0, 0.24, 0.02);
  brim.rotation.x = 0.12;
  headGroup.add(brim);

  const crown = new THREE.Mesh(track(new THREE.CylinderGeometry(0.112, 0.126, 0.115, 16)), bootMat);
  crown.position.set(0, 0.30, 0.01);
  crown.rotation.x = 0.10;
  headGroup.add(crown);

  const hatBand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.126, 0.128, 0.024, 16)), suitInnerMat);
  hatBand.position.set(0, 0.258, 0.012);
  hatBand.rotation.x = 0.10;
  headGroup.add(hatBand);

  // 3D Censored Mosaic Voxel Grid orbiting directly over facial plane (no JPEG!)
  const censorGroup = new THREE.Group();
  censorGroup.position.set(0, 0.145, 0.132);
  const voxelGeom = track(new THREE.BoxGeometry(0.048, 0.048, 0.032));
  for (let row = -1; row <= 1; row++) {
    for (let col = -1; col <= 1; col++) {
      const voxel = new THREE.Mesh(voxelGeom, glassPixelMat);
      voxel.position.set(col * 0.052, row * 0.050, ((row + col) % 2) * 0.008);
      censorGroup.add(voxel);
    }
  }
  headGroup.add(censorGroup);
  root.add(headGroup);

  // Optional upgrade from real CC0 GLB if present in public/models/intel-agent.glb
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
      if (size.y > 0.01) {
        const scale = targetHeight / size.y;
        model.scale.setScalar(scale);
        model.position.y = -box.min.y * scale;
      }
      model.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.castShadow = true;
          m.receiveShadow = true;
          if (nv) {
            m.material = coatMat;
          }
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
      // Reposition censor visor to match real GLB head height
      headGroup.position.set(0, 1.56, 0.06);
      skull.visible = false;
      neck.visible = false;
      brim.visible = false;
      crown.visible = false;
      hatBand.visible = false;
    },
    undefined,
    () => {
      // Procedural articulated 3D detective rig already renders seamlessly if optional GLB is absent
    }
  );

  return {
    root,
    censorGroup,
    headGroup,
    leftArm,
    rightArm,
    updatePose: (timeSec, stage) => {
      if (mixer) {
        const dt = lastPoseTime > 0 ? Math.min(0.05, Math.max(0.001, timeSec - lastPoseTime)) : 0.016;
        lastPoseTime = timeSec;
        mixer.update(dt);
      }
      // Eerie FNAF idle breathing, slight unsettling head tilt & shifting mosaic voxels
      const breath = Math.sin(timeSec * 1.9);
      root.position.y = breath * 0.012;
      const lean = stage === "door" ? 0.14 : stage === "near" ? 0.08 : 0.03;
      headGroup.rotation.z = Math.sin(timeSec * 0.85) * 0.09 + (stage === "door" ? -0.14 : 0);
      headGroup.rotation.x = lean + Math.sin(timeSec * 1.3) * 0.04;
      leftArm.rotation.z = -0.06 + Math.sin(timeSec * 1.1) * 0.03;
      rightArm.rotation.x = Math.sin(timeSec * 1.4) * 0.04;
      censorGroup.children.forEach((child, i) => {
        child.position.z = Math.sin(timeSec * 7.5 + i * 1.7) * 0.008;
      });
    },
    dispose: () => {
      disposed = true;
      disposables.forEach((d) => d.dispose());
    },
  };
}
