"use client";

import { Box, Eye, HeartPulse, Layers3, Pause, Play, RotateCcw, ScanLine, Scissors, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { organById, organCatalog, type OrganId } from "@/lib/anatomy/catalog";
import type { AnatomyViewer } from "@/lib/anatomy/three/viewer";
import type { Hotspot } from "@/lib/anatomy/types";

export type BrainRegion = "sensory" | "pathway" | "control";

const regionDetails: Record<BrainRegion, { title: string; detail: string; color: string }> = {
  sensory: { title: "Sensory input", detail: "The hand sensor notices heat and begins the warning.", color: "#eb7c6b" },
  pathway: { title: "Signal pathway", detail: "Connected nerves carry information toward processing areas.", color: "#e2a747" },
  control: { title: "Processing region", detail: "The brain compares information and helps coordinate a response.", color: "#769d74" },
};

type BrainLabProps = {
  onTest?: (region: BrainRegion) => void;
  onHotspot?: (hotspot: Hotspot) => void;
  allowedOrgans?: OrganId[];
  initialOrgan?: OrganId;
  storyMode?: boolean;
  living?: boolean;
  onLivingChange?: (enabled: boolean) => void;
};

export function BrainLab({ onTest, onHotspot, allowedOrgans = ["brain", "eyeball", "skin"], initialOrgan = "brain", storyMode = false, living, onLivingChange }: BrainLabProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<AnatomyViewer | null>(null);
  const [viewerReady, setViewerReady] = useState(false);
  const [organId, setOrganId] = useState<OrganId>(initialOrgan);
  const [active, setActive] = useState<BrainRegion | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null);
  const [modelError, setModelError] = useState(false);
  const [localLiving, setLocalLiving] = useState(true);
  const organ = organById[organId];
  const livingActive = living ?? localLiving;

  useEffect(() => {
    let cancelled = false;
    let viewer: AnatomyViewer | null = null;

    async function mountViewer() {
      if (!mountRef.current) return;
      try {
        const { AnatomyViewer: Viewer } = await import("@/lib/anatomy/three/viewer");
        if (cancelled || !mountRef.current) return;
        viewer = new Viewer(mountRef.current, {
          onLoading: (nextLoading, nextProgress) => {
            if (cancelled) return;
            setLoading(nextLoading);
            setProgress(nextProgress);
          },
          onSelect: (hotspot) => {
            if (cancelled) return;
            setSelectedHotspot(hotspot);
            if (hotspot) onHotspot?.(hotspot);
          },
        });
        viewer.setCanvasLabel("Interactive anatomy specimen. Drag to rotate, scroll to zoom, or use arrow keys.");
        viewerRef.current = viewer;
        setViewerReady(true);
      } catch {
        if (!cancelled) {
          setLoading(false);
          setModelError(true);
        }
      }
    }

    void mountViewer();
    return () => {
      cancelled = true;
      setViewerReady(false);
      viewerRef.current = null;
      viewer?.dispose();
    };
  }, [onHotspot]);

  useEffect(() => {
    if (allowedOrgans.includes(initialOrgan)) setOrganId(initialOrgan);
  }, [allowedOrgans, initialOrgan]);

  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewerReady || !viewer) return;
    setModelError(false);
    setSelectedHotspot(null);
    void viewer.setOrgan(organ.model, organ.hotspots, organ.accent, organ.id).catch(() => {
      setLoading(false);
      setModelError(true);
    });
    const next = organCatalog.find((item) => allowedOrgans.includes(item.id) && item.id !== organ.id);
    if (next) viewer.prefetch(next.model);
  }, [organ, viewerReady]);

  useEffect(() => {
    viewerRef.current?.setLiving(livingActive);
  }, [livingActive, viewerReady]);

  function chooseRegion(region: BrainRegion) {
    setActive(region);
    onTest?.(region);
  }

  function toggleRotation() {
    const next = !autoRotate;
    setAutoRotate(next);
    viewerRef.current?.setAutoRotate(next);
  }

  function toggleLiving() {
    const next = !livingActive;
    if (living === undefined) setLocalLiving(next);
    onLivingChange?.(next);
    viewerRef.current?.setLiving(next);
  }

  return (
    <section className={storyMode ? "anatomy-lab story-mode" : "anatomy-lab"} style={{ "--organ-accent": organ.accent } as React.CSSProperties} aria-label="Interactive anatomy specimen lab">
      <div className="specimen-catalog" role="list" aria-label="Anatomy specimen library">
        {organCatalog.filter((item) => allowedOrgans.includes(item.id)).map((item) => (
          <button
            type="button"
            role="listitem"
            key={item.id}
            className={organId === item.id ? "specimen active" : "specimen"}
            onClick={() => setOrganId(item.id)}
            aria-pressed={organId === item.id}
            aria-label={`Show ${item.name} specimen`}
          >
            <span><img src={item.thumbnail} alt="" width={42} height={42} /></span>
            <b>{item.name}</b>
          </button>
        ))}
      </div>

      <div className="specimen-viewer">
        <div className="viewer-wash" />
        <div ref={mountRef} className="three-mount" />

        {loading && !modelError ? (
          <div className="model-loading" role="status">
            <span />
            <strong>Preparing {organ.name.toLowerCase()}…</strong>
            <small>{Math.round(progress * 100)}%</small>
          </div>
        ) : null}

        {modelError ? (
          <div className="model-fallback" role="alert">
            <Box size={30} />
            <strong>{organ.name} model unavailable</strong>
            <span>The mission can continue with the labeled evidence controls.</span>
          </div>
        ) : null}

        <div className="model-topline">
          <span><ScanLine size={13} /> {storyMode ? "Drag to turn the model" : "Owner-approved Anatomy renderer"}</span>
          <div>
            <button onClick={() => viewerRef.current?.zoom(-1)} aria-label="Zoom model in"><ZoomIn size={15} /></button>
            <button onClick={() => viewerRef.current?.zoom(1)} aria-label="Zoom model out"><ZoomOut size={15} /></button>
            <button className={livingActive ? "living-model-toggle active" : "living-model-toggle"} onClick={toggleLiving} aria-pressed={livingActive} aria-label={livingActive ? "Pause illustrated living view" : "Start illustrated living view"}><HeartPulse size={15} /></button>
            {!storyMode && <button onClick={() => viewerRef.current?.toggleLayers()} aria-label="Toggle model layers"><Layers3 size={15} /></button>}
            {!storyMode && <button onClick={() => viewerRef.current?.toggleCrossSection()} aria-label="Toggle cross section"><Scissors size={15} /></button>}
            <button onClick={toggleRotation} aria-label={autoRotate ? "Pause model rotation" : "Resume model rotation"}>
              {autoRotate ? <Pause size={15} /> : <Play size={15} />}
            </button>
            <button onClick={() => viewerRef.current?.reset()} aria-label="Reset model view"><RotateCcw size={15} /></button>
          </div>
        </div>

        <div className="specimen-identity">
          <small>{storyMode ? "Inside your body" : `${organ.scientificName} · ${organ.system}`}</small>
          <h3>{organ.name}</h3>
          {!storyMode && <em>{organ.poetic}</em>}
          <p>{organ.function}</p>
        </div>

        {selectedHotspot ? (
          <div className="hotspot-readout" aria-live="polite">
            <strong>{selectedHotspot.label}</strong>
            <span>{selectedHotspot.detail}</span>
          </div>
        ) : (
          <div className="viewer-tip"><Eye size={14} /><span>{storyMode ? "Drag to turn it" : "Drag to rotate · select a glowing marker"}</span></div>
        )}
      </div>

      {organId === "brain" ? (
        <div className="region-study">
          {(Object.keys(regionDetails) as BrainRegion[]).map((region, index) => (
            <button key={region} className={active === region ? "region-study-card active" : "region-study-card"} onClick={() => chooseRegion(region)} style={{ "--region-color": regionDetails[region].color } as React.CSSProperties}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div><strong>{regionDetails[region].title}</strong><small>{regionDetails[region].detail}</small></div>
            </button>
          ))}
        </div>
      ) : allowedOrgans.includes("brain") ? (
        <button className="return-to-brain" onClick={() => setOrganId("brain")} disabled={!allowedOrgans.includes("brain")}>
          <span aria-hidden>🧠</span> Now follow the warning to the brain
        </button>
      ) : null}
    </section>
  );
}
