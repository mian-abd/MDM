"use client";

import type { ComponentType } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "@excalidraw/excalidraw/index.css";

type CanvasEvidence = {
  objectCount: number;
  labels: string[];
  relationships: string[];
};

type ExcalidrawProps = {
  initialData?: Record<string, unknown>;
  onChange?: (elements: Array<{ type: string; isDeleted?: boolean; originalText?: string; text?: string }>) => void;
  UIOptions?: Record<string, unknown>;
};

export function DrawingCanvas({ onEvidence, backgroundDataUrl }: { onEvidence: (evidence: CanvasEvidence) => void; backgroundDataUrl?: string | null }) {
  const [Excalidraw, setExcalidraw] = useState<ComponentType<ExcalidrawProps> | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const lastEvidence = useRef("");
  const initialData = useMemo(
    () => ({
      appState: { viewBackgroundColor: "transparent", currentItemStrokeColor: "#173d3e", zenModeEnabled: true },
      scrollToContent: true,
    }),
    []
  );
  const uiOptions = useMemo(
    () => ({ canvasActions: { loadScene: false, saveToActiveFile: false, export: false } }),
    []
  );
  const handleChange = useCallback(
    (elements: Array<{ type: string; isDeleted?: boolean; originalText?: string; text?: string }>) => {
      const visible = elements.filter((element) => !element.isDeleted);
      const evidence = {
        objectCount: visible.length,
        labels: visible
          .filter((element) => element.type === "text")
          .map((element) => element.originalText ?? element.text ?? "")
          .filter(Boolean),
        relationships: visible
          .filter((element) => element.type === "arrow" || element.type === "line")
          .map((element) => element.type),
      };
      const signature = JSON.stringify(evidence);
      if (signature === lastEvidence.current) return;
      lastEvidence.current = signature;
      onEvidence(evidence);
    },
    [onEvidence]
  );

  useEffect(() => {
    let mounted = true;
    setLoadError(false);
    import("@excalidraw/excalidraw")
      .then((module) => {
        if (mounted) setExcalidraw(() => module.Excalidraw as unknown as ComponentType<ExcalidrawProps>);
      })
      .catch(() => {
        if (mounted) setLoadError(true);
      });
    return () => {
      mounted = false;
    };
  }, [retryKey]);

  if (loadError) {
    return (
      <div className="canvas-fallback" role="alert">
        <strong>The drawing table needs another try.</strong>
        <p>You can still explain your model in words, or reload just this tool.</p>
        <button type="button" className="secondary-button" onClick={() => setRetryKey((value) => value + 1)}>Retry drawing table</button>
      </div>
    );
  }

  if (!Excalidraw) {
    return <div className="canvas-loading">Preparing your drawing table…</div>;
  }

  return (
    <div className="drawing-canvas" aria-label="Drawing canvas" style={backgroundDataUrl ? { backgroundImage: `linear-gradient(rgba(255,250,240,.72),rgba(255,250,240,.72)),url(${backgroundDataUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}>
      <Excalidraw
        initialData={initialData}
        UIOptions={uiOptions}
        onChange={handleChange}
      />
    </div>
  );
}
