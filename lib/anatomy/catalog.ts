import { organStructures, type OrganId } from "./structure";
import type { Hotspot } from "./types";

export type { OrganId } from "./structure";

type OrganCopy = {
  name: string;
  system: string;
  poetic: string;
  function: string;
  hotspotCopy: Record<string, { label: string; detail: string }>;
};

export type OrganRecord = {
  id: OrganId;
  name: string;
  scientificName: string;
  system: string;
  poetic: string;
  function: string;
  model: string;
  thumbnail: string;
  accent: string;
  hotspots: Hotspot[];
};

const copy: Record<OrganId, OrganCopy> = {
  brain: {
    name: "Brain", system: "Nervous system", poetic: "The universe within", function: "Processes and coordinates signals",
    hotspotCopy: {
      frontal: { label: "Frontal Lobe", detail: "Planning and movement" },
      parietal: { label: "Parietal Lobe", detail: "Sensory integration" },
      temporal: { label: "Temporal Lobe", detail: "Memory and hearing" },
      cerebellum: { label: "Cerebellum", detail: "Balance and coordination" },
    },
  },
  heart: {
    name: "Heart", system: "Cardiovascular", poetic: "The tireless pump", function: "Moves blood through a closed circuit",
    hotspotCopy: {
      aorta: { label: "Aorta", detail: "Main artery" },
      "left-atrium": { label: "Left Atrium", detail: "Receives oxygenated blood" },
      "right-atrium": { label: "Right Atrium", detail: "Receives venous blood" },
      "left-ventricle": { label: "Left Ventricle", detail: "Pumps to the body" },
      "right-ventricle": { label: "Right Ventricle", detail: "Pumps to the lungs" },
      mitral: { label: "Mitral Valve", detail: "Prevents backflow" },
    },
  },
  lungs: {
    name: "Lungs", system: "Respiratory", poetic: "The breath of life", function: "Exchanges oxygen and carbon dioxide",
    hotspotCopy: {
      trachea: { label: "Trachea", detail: "Carries air to the lungs" },
      "right-lung": { label: "Right Lung", detail: "Three lobes" },
      "left-lung": { label: "Left Lung", detail: "Two lobes, room for the heart" },
      bronchus: { label: "Bronchus", detail: "Branching airway" },
      base: { label: "Lung Base", detail: "Rests on the diaphragm" },
    },
  },
  liver: {
    name: "Liver", system: "Digestive", poetic: "The quiet alchemist", function: "Processes nutrients and produces bile",
    hotspotCopy: {
      "right-lobe": { label: "Right Lobe", detail: "Largest hepatic lobe" },
      "left-lobe": { label: "Left Lobe", detail: "Crosses the midline" },
      portal: { label: "Portal Vein", detail: "Nutrient-rich inflow" },
    },
  },
  kidneys: {
    name: "Kidneys", system: "Urinary", poetic: "The master filters", function: "Filters blood and balances fluids",
    hotspotCopy: {
      cortex: { label: "Renal Cortex", detail: "Outer filtering layer" },
      medulla: { label: "Renal Medulla", detail: "Concentrates urine" },
      ureter: { label: "Ureter", detail: "Carries urine" },
    },
  },
  eyeball: {
    name: "Eye", system: "Sensory", poetic: "A window made of light", function: "Turns focused light into signals",
    hotspotCopy: {
      cornea: { label: "Cornea", detail: "Clear focusing surface" },
      iris: { label: "Iris", detail: "Controls light entry" },
      optic: { label: "Optic Nerve", detail: "Carries visual signals" },
    },
  },
  intestine: {
    name: "Intestine", system: "Digestive", poetic: "The inner garden", function: "Digests food and absorbs nutrients",
    hotspotCopy: {
      duodenum: { label: "Duodenum", detail: "First small-intestine segment" },
      jejunum: { label: "Jejunum", detail: "Major absorption region" },
      colon: { label: "Colon", detail: "Reclaims water" },
    },
  },
  pancreas: {
    name: "Pancreas", system: "Endocrine", poetic: "The quiet regulator", function: "Makes digestive enzymes and hormones",
    hotspotCopy: {
      head: { label: "Head", detail: "Cradled by the duodenum" },
      body: { label: "Body", detail: "Crosses the spine" },
      tail: { label: "Tail", detail: "Reaches the spleen" },
      duct: { label: "Pancreatic Duct", detail: "Drains enzymes to the gut" },
    },
  },
  skin: {
    name: "Skin", system: "Integumentary", poetic: "The living boundary", function: "Protects, senses, and helps cool",
    hotspotCopy: {
      epidermis: { label: "Epidermis", detail: "Outer protective layer" },
      dermis: { label: "Dermis", detail: "Nerves, vessels and glands" },
      hypodermis: { label: "Hypodermis", detail: "Fat and insulation" },
      follicle: { label: "Hair Follicle", detail: "Anchors each hair" },
    },
  },
};

export const organCatalog: OrganRecord[] = organStructures.map((structure) => {
  const content = copy[structure.id];
  return {
    id: structure.id,
    name: content.name,
    scientificName: structure.scientificName,
    system: content.system,
    poetic: content.poetic,
    function: content.function,
    model: structure.model,
    thumbnail: `/anatomy/${structure.id}/thumb.webp`,
    accent: structure.accent,
    hotspots: structure.hotspots.map((hotspot) => ({
      ...hotspot,
      ...(content.hotspotCopy[hotspot.id] ?? { label: hotspot.ta, detail: "Anatomical structure" }),
    })),
  };
});

export const organById = Object.fromEntries(organCatalog.map((organ) => [organ.id, organ])) as Record<OrganId, OrganRecord>;
