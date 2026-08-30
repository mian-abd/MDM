import * as THREE from "three";
import type { OrganId } from "../structure";
import type { Hotspot } from "../types";

type FlowRecipe = { ids: string[]; color: string; duration: number; offset?: number };
type MotionKind = "heartbeat" | "breath" | "signal" | "soft";
type LifeProfile = { motion: MotionKind; paths: FlowRecipe[] };

type FlowPath = {
  ids: string[];
  curve: THREE.CatmullRomCurve3;
  tube: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>;
  beads: Array<THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>>;
  duration: number;
  offset: number;
};

const lifeProfiles: Record<OrganId, LifeProfile> = {
  heart: {
    motion: "heartbeat",
    paths: [
      { ids: ["right-atrium", "right-ventricle", "aorta"], color: "#6aaeea", duration: 1.45 },
      { ids: ["left-atrium", "left-ventricle", "aorta"], color: "#ff8a74", duration: 1.12, offset: 0.48 },
    ],
  },
  lungs: {
    motion: "breath",
    paths: [
      { ids: ["trachea", "bronchus", "right-lung"], color: "#8ed7f0", duration: 2.5 },
      { ids: ["trachea", "bronchus", "left-lung"], color: "#afdff5", duration: 2.5, offset: 0.5 },
    ],
  },
  brain: {
    motion: "signal",
    paths: [
      { ids: ["frontal", "parietal", "temporal"], color: "#f0b866", duration: 1.9 },
      { ids: ["temporal", "cerebellum"], color: "#ad91ea", duration: 1.45, offset: 0.42 },
    ],
  },
  liver: {
    motion: "soft",
    paths: [
      { ids: ["portal", "right-lobe"], color: "#f08c76", duration: 2.2 },
      { ids: ["portal", "left-lobe"], color: "#f0c164", duration: 2.45, offset: 0.5 },
    ],
  },
  kidneys: {
    motion: "soft",
    paths: [
      { ids: ["cortex", "medulla", "ureter"], color: "#77b7eb", duration: 2.1 },
      { ids: ["medulla", "ureter"], color: "#f1bd62", duration: 1.7, offset: 0.36 },
    ],
  },
  eyeball: {
    motion: "signal",
    paths: [{ ids: ["cornea", "iris", "optic"], color: "#f4ca67", duration: 1.75 }],
  },
  intestine: {
    motion: "soft",
    paths: [{ ids: ["duodenum", "jejunum", "colon"], color: "#f2a46f", duration: 2.5 }],
  },
  pancreas: {
    motion: "soft",
    paths: [
      { ids: ["head", "body", "tail"], color: "#f1c56d", duration: 2.1 },
      { ids: ["head", "duct"], color: "#d99bd4", duration: 1.65, offset: 0.42 },
    ],
  },
  skin: {
    motion: "signal",
    paths: [
      { ids: ["epidermis", "dermis", "hypodermis"], color: "#f28d79", duration: 2.2 },
      { ids: ["follicle", "dermis"], color: "#b795e5", duration: 1.65, offset: 0.4 },
    ],
  },
};

/**
 * An explicitly illustrative activity overlay. The imported anatomy assets are
 * static specimens, so this gives children a readable, moving guide that stays
 * attached to the real rotatable model instead of pretending that the model
 * itself contains a recorded scan or clinical animation.
 */
export class OrganLife {
  readonly group = new THREE.Group();
  private readonly motionRoot: THREE.Group;
  private readonly profile: LifeProfile;
  private readonly flows: FlowPath[] = [];
  private readonly materials: THREE.Material[] = [];
  private time = 0;
  private enabled = true;
  private focusedId: string | null = null;

  constructor(organId: OrganId, hotspots: Hotspot[], accent: string, motionRoot: THREE.Group) {
    this.motionRoot = motionRoot;
    this.profile = lifeProfiles[organId];
    this.group.name = "illustrated-organ-activity";
    this.group.renderOrder = 3;

    const positions = new Map(hotspots.map((hotspot) => [hotspot.id, hotspot.position]));
    this.profile.paths.forEach((recipe) => {
      const points = recipe.ids
        .map((id) => positions.get(id))
        .filter((point): point is [number, number, number] => Boolean(point))
        .map(([x, y, z]) => new THREE.Vector3(x, y, z + 0.06));
      if (points.length < 2) return;

      const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.35);
      const pathMaterial = new THREE.MeshBasicMaterial({
        color: recipe.color || accent,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
        // This is a labelled learning layer rather than hidden anatomy. Keep it
        // legible on top of the specimen as it rotates, instead of letting the
        // static outer surface swallow the moving trail.
        depthTest: false,
        blending: THREE.NormalBlending,
        toneMapped: false,
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 56, 0.011, 7, false), pathMaterial);
      tube.renderOrder = 3;
      this.group.add(tube);
      this.materials.push(pathMaterial);

      const beads = Array.from({ length: 3 }, (_, beadIndex) => {
        const material = new THREE.MeshBasicMaterial({
          color: recipe.color || accent,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          depthTest: false,
          blending: THREE.NormalBlending,
          toneMapped: false,
        });
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), material);
        bead.renderOrder = 4;
        bead.userData.phase = beadIndex / 3;
        this.group.add(bead);
        this.materials.push(material);
        return bead;
      });

      this.flows.push({ ids: recipe.ids, curve, tube, beads, duration: recipe.duration, offset: recipe.offset ?? 0 });
    });
    motionRoot.add(this.group);
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    this.group.visible = enabled;
    if (!enabled) this.resetMotion();
  }

  setFocus(id: string | null) {
    this.focusedId = id;
  }

  setClippingPlanes(planes: THREE.Plane[] | null) {
    this.materials.forEach((material) => {
      material.clippingPlanes = planes;
      material.needsUpdate = true;
    });
  }

  update(delta: number) {
    if (!this.enabled) return false;
    this.time += delta;
    this.applyMotion();
    this.flows.forEach((flow) => {
      const focused = this.focusedId !== null && flow.ids.includes(this.focusedId);
      const emphasis = focused ? 1 : 0.68;
      flow.tube.material.opacity = 0.035 + emphasis * 0.065 + Math.sin(this.time * 4 + flow.offset) * 0.012;
      flow.beads.forEach((bead) => {
        const phase = ((this.time / flow.duration) + flow.offset + Number(bead.userData.phase ?? 0)) % 1;
        bead.position.copy(flow.curve.getPointAt(phase));
        const scale = (0.78 + 0.22 * Math.sin((phase + this.time * 0.4) * Math.PI * 2)) * (focused ? 1.18 : 1);
        bead.scale.setScalar(scale);
        bead.material.opacity = 0.64 + emphasis * 0.32;
      });
    });
    return true;
  }

  reset() {
    this.time = 0;
    this.focusedId = null;
    this.resetMotion();
  }

  dispose() {
    this.group.removeFromParent();
    this.flows.forEach((flow) => {
      flow.tube.geometry.dispose();
      flow.tube.material.dispose();
      flow.beads.forEach((bead) => {
        bead.geometry.dispose();
        bead.material.dispose();
      });
    });
    this.flows.length = 0;
    this.materials.length = 0;
  }

  private applyMotion() {
    const beat = (Math.sin(this.time * Math.PI * 2 * 1.05) + 1) / 2;
    const breath = (Math.sin(this.time * Math.PI * 2 * 0.18 - 0.8) + 1) / 2;
    if (this.profile.motion === "heartbeat") {
      const squeeze = Math.pow(beat, 7) * 0.022;
      this.motionRoot.scale.set(1 + squeeze * 0.8, 1 - squeeze * 0.46, 1 + squeeze);
      return;
    }
    if (this.profile.motion === "breath") {
      this.motionRoot.scale.set(1 + breath * 0.014, 1 + breath * 0.03, 1 + breath * 0.018);
      return;
    }
    if (this.profile.motion === "signal") {
      const shimmer = (Math.sin(this.time * Math.PI * 2 * 0.55) + 1) * 0.0025;
      this.motionRoot.scale.setScalar(1 + shimmer);
      return;
    }
    const settle = (Math.sin(this.time * Math.PI * 2 * 0.32) + 1) * 0.002;
    this.motionRoot.scale.setScalar(1 + settle);
  }

  private resetMotion() {
    this.motionRoot.scale.set(1, 1, 1);
  }
}
