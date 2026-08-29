"use client";

import { ArrowRight, BookOpen, Brain, Check, CircleHelp, FlaskConical, HeartPulse, Lightbulb, LockKeyhole, Mic, RefreshCw, Rotate3D, ShieldCheck, Sparkles, Volume2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DrawingCanvas } from "@/components/drawing-canvas";
import { VoiceControl } from "@/components/voice-control";
import type { BiologyStoryId } from "@/components/biology-discovery-hub";
import { playNarration } from "@/lib/client/speech";

type Phase = "hook" | "elicit" | "diagnose" | "scaffold" | "transfer" | "reflect" | "complete";
type Action = "begin" | "submit_model" | "confirm_direction" | "complete_test" | "submit_transfer" | "complete_reflection";
type Evidence = { objectCount: number; labels: string[]; relationships: string[] };
type BridgeEvent = { type: string; sessionId: string; nonce: string; regionId?: string; dataUrl?: string; message?: string };

const NEXT: Record<Phase, Phase> = { hook: "elicit", elicit: "diagnose", diagnose: "scaffold", scaffold: "transfer", transfer: "reflect", reflect: "complete", complete: "complete" };
const STEP_NUMBER: Record<Phase, number> = { hook: 1, elicit: 2, diagnose: 3, scaffold: 4, transfer: 5, reflect: 6, complete: 7 };
const FALLBACK_COPY: Record<Phase, string> = {
  hook: "Pulse is carrying a touch message, but the path ahead went dark.",
  elicit: "Before we test it, show the route you think Pulse should take.",
  diagnose: "I can read your idea in two ways. Which end sends the first message?",
  scaffold: "Now test your idea. Watch which brain parts light up, then revise if you want.",
  transfer: "Can the same sender → pathway → receiver idea help a rover avoid a rock?",
  reflect: "Tell me what the evidence changed—or what it confirmed.",
  complete: "You used a model, tested it, and carried the idea into a new system.",
};

export function LostSignalQuest({
  childName,
  parentPin,
  audienceMode,
  sessionId,
  initialRevision,
  onExit,
  onUnlock,
  onOpenLibrary,
}: {
  childName: string;
  parentPin: string;
  audienceMode: "child_safe" | "adult_demo";
  sessionId: string | null;
  initialRevision: number;
  onExit: () => void;
  onUnlock: () => void;
  onOpenLibrary: (story?: BiologyStoryId) => void;
}) {
  const [phase, setPhase] = useState<Phase>("hook");
  const [revision, setRevision] = useState(initialRevision);
  const [noriText, setNoriText] = useState(FALLBACK_COPY.hook);
  const [busy, setBusy] = useState(false);
  const [acknowledgement, setAcknowledgement] = useState("");
  const [canvasEvidence, setCanvasEvidence] = useState<Evidence>({ objectCount: 0, labels: [], relationships: [] });
  const [explanation, setExplanation] = useState("");
  const [direction, setDirection] = useState<"sensor" | "brain" | null>(null);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [hintLevel, setHintLevel] = useState(0);
  const [roverChoice, setRoverChoice] = useState<string | null>(null);
  const [reflection, setReflection] = useState("");
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [bridgeReady, setBridgeReady] = useState(false);
  const [bridgeFailed, setBridgeFailed] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [parentGateOpen, setParentGateOpen] = useState(false);
  const [parentPinAttempt, setParentPinAttempt] = useState("");
  const [parentPinError, setParentPinError] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const nonce = useMemo(() => crypto.randomUUID(), []);
  const effectiveSessionId = sessionId ?? `offline-${nonce}`;

  const postPrimer = useCallback((type: string, payload: Record<string, unknown> = {}) => {
    iframeRef.current?.contentWindow?.postMessage({ type, sessionId: effectiveSessionId, nonce, ...payload }, window.location.origin);
  }, [effectiveSessionId, nonce]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== iframeRef.current?.contentWindow) return;
      const message = event.data as BridgeEvent;
      if (!message || message.sessionId !== effectiveSessionId || message.nonce !== nonce || !message.type?.startsWith("primer.")) return;
      if (message.type === "primer.ready") setBridgeReady(true);
      if (message.type === "primer.region_selected" && message.regionId) setSelectedRegions((items) => items.includes(message.regionId!) ? items : [...items, message.regionId!].slice(-6));
      if (message.type === "primer.snapshot_ready" && message.dataUrl?.startsWith("data:image/png;base64,")) setSnapshot(message.dataUrl);
      if (message.type === "primer.error") setBridgeFailed(true);
      if (message.type === "primer.signal_completed") setAcknowledgement("Pulse reached the next part. Now use that evidence.");
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [effectiveSessionId, nonce]);

  const initializePrimer = useCallback(() => postPrimer("primer.initialize"), [postPrimer]);

  useEffect(() => {
    if (phase === "elicit" && bridgeReady) postPrimer("primer.capture_snapshot", { requestId: "initial-model" });
    if (phase === "scaffold" && bridgeReady) postPrimer("primer.set_layers", { layers: { cortex: { visible: true, opacity: 0.16 }, tracts: { visible: true, opacity: 1 }, diencephalon: { visible: true, opacity: 1 } } });
  }, [bridgeReady, phase, postPrimer]);

  useEffect(() => {
    if (phase === "complete") onUnlock();
  }, [onUnlock, phase]);

  async function advance(action: Action, value?: string, modality: "voice" | "text" | "choice" | "drawing" | "model" = "choice") {
    if (busy || phase === "complete") return;
    setBusy(true);
    setAcknowledgement(action === "submit_model" ? "I’m looking at your idea…" : "Nori is checking the evidence…");
    const localNext = NEXT[phase];
    if (!sessionId) {
      window.setTimeout(() => {
        setPhase(localNext); setRevision((item) => item + 1); setNoriText(FALLBACK_COPY[localNext]); setBusy(false); setAcknowledgement("");
      }, 320);
      return;
    }
    try {
      const response = await fetch(`/api/sessions/${sessionId}/turns`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          clientRevision: revision,
          transcript: explanation || reflection || undefined,
          canvas: canvasEvidence,
          sceneActions: selectedRegions,
          selectedEvidence: value ? [value] : [],
          accessibilityModality: modality,
          action: { type: action, value },
        }),
      });
      const result = await response.json() as { serverRevision?: number; currentStepId?: Phase; move?: { childFacingText?: string }; fallback?: string };
      if (response.status === 409 && result.currentStepId) {
        setPhase(result.currentStepId); setRevision(result.serverRevision ?? revision); setNoriText(FALLBACK_COPY[result.currentStepId]);
      } else if (response.ok && result.currentStepId) {
        const nextStep = result.currentStepId;
        const fixedInteraction = nextStep !== "scaffold";
        setPhase(nextStep); setRevision(result.serverRevision ?? revision + 1); setNoriText(fixedInteraction ? FALLBACK_COPY[nextStep] : result.move?.childFacingText ?? FALLBACK_COPY[nextStep]);
      } else {
        setPhase(localNext); setRevision((item) => item + 1); setNoriText(FALLBACK_COPY[localNext]);
      }
    } catch {
      setPhase(localNext); setRevision((item) => item + 1); setNoriText(FALLBACK_COPY[localNext]);
    } finally {
      setBusy(false); setAcknowledgement("");
    }
  }

  function playSignal() {
    setAcknowledgement("Watch the route glow…");
    postPrimer("primer.play_signal", { regionIds: ["Postcentral gyrus", "Superior thalamic radiation", "Thalamus", "Precentral gyrus"] });
    window.setTimeout(() => void advance("complete_test", "signal-sequence", "model"), bridgeReady ? 3900 : 500);
  }

  async function checkTransfer() {
    if (roverChoice !== "Wire") {
      setHintLevel((level) => Math.min(5, level + 1));
      setNoriText("The rock is what gets noticed. Which part can carry a message from the sensor to the motor?");
      return;
    }
    if (sessionId) {
      await fetch(`/api/sessions/${sessionId}/evidence`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "signal-transfer", sender: "wheel-sensor", pathway: "wire", receiver: "computer-motor", hintsUsed: hintLevel }),
      }).catch(() => null);
    }
    await advance("submit_transfer", roverChoice, "choice");
  }

  const requestHint = () => {
    const next = Math.min(5, hintLevel + 1);
    setHintLevel(next);
    const hints = [
      "Watch which part glows first.",
      "A signal needs something that notices, a route, and something that responds.",
      "Try this order: sensor → pathway → control center.",
      "A doorbell uses button → wire → chime. Which jobs match here?",
      "A skin sensor starts a message that travels along nerves toward the brain.",
    ];
    setNoriText(hints[next - 1]);
  };

  const replayNori = () => void playNarration(noriText, audienceMode);

  const openParentSummary = () => {
    if (parentPinAttempt !== parentPin) {
      setParentPinError(true);
      return;
    }
    setParentPinAttempt("");
    setParentPinError(false);
    setParentGateOpen(false);
    setParentOpen(true);
  };

  return (
    <main className="quest-shell" data-phase={phase}>
      <header className="quest-header">
        <button className="quest-brand" onClick={onExit}><Brain size={18} /><span>The Living Atelier</span></button>
        <div className="quest-progress" aria-label={`Quest step ${STEP_NUMBER[phase]} of 7`}><span style={{ width: `${(STEP_NUMBER[phase] / 7) * 100}%` }} /></div>
        <button className="quest-parent-button" onClick={() => { setParentPinError(false); setParentGateOpen(true); }}><LockKeyhole size={15} /> Parent</button>
      </header>
      {audienceMode === "adult_demo" && <div className="adult-mode-banner"><FlaskConical size={14} /> Adult demonstration mode · no learner mastery updates</div>}

      <section className={`quest-workspace ${phase === "elicit" ? "drawing-step" : ""}`}>
        <div className="quest-model-panel" aria-label="Interactive brain model">
          {!bridgeFailed ? <iframe ref={iframeRef} className="quest-primer-frame" src="/brain-primer/index.html?embed=quest" title="Brain signal model" onLoad={initializePrimer} allow="fullscreen; xr-spatial-tracking" /> : <AccessibleBrainFallback />}
          {!bridgeReady && !bridgeFailed && <div className="model-loading"><Brain size={28} /><span>Waking the brain model…</span><button onClick={() => setBridgeFailed(true)}>Use the 2D model</button></div>}
          <button className="model-alternative" onClick={() => { setBridgeFailed((failed) => !failed); setBridgeReady(false); }}>{bridgeFailed ? "Try the 3D model" : "Use the labeled 2D model"}</button>
          {phase === "hook" && <div className="rotation-coach"><Rotate3D size={18} /><span>Drag gently to turn the brain</span></div>}
        </div>

        {phase === "elicit" && <div className="quest-drawing-panel">
          <div className="drawing-title"><span>My first idea</span><small>Draw arrows. It does not need to be perfect.</small></div>
          <DrawingCanvas onEvidence={setCanvasEvidence} backgroundDataUrl={snapshot} />
        </div>}

        <aside className="nori-story-card" aria-live="polite">
          <div className="nori-orb"><span /><span /><i /></div>
          <div className="nori-copy"><small>Nori · AI guide</small><p>{acknowledgement || noriText}</p></div>
          {phase === "hook" && <button className="quest-primary" onClick={() => void advance("begin")}>Show my idea <ArrowRight size={17} /></button>}
          {phase === "elicit" && <>
            <textarea value={explanation} onChange={(event) => setExplanation(event.target.value)} placeholder="Or explain your route in words…" aria-label="Explain your route in words" />
            <div className="story-actions"><VoiceControl onTranscript={setExplanation} /><button className="quiet-action" onClick={() => setExplanation("I’m not sure yet. I want to test it.")}><CircleHelp size={16} /> I’m not sure</button><button className="quest-primary" onClick={() => void advance("submit_model", undefined, canvasEvidence.objectCount ? "drawing" : "text")} disabled={canvasEvidence.objectCount === 0 && explanation.trim().length < 2}>I’ve shown my idea <ArrowRight size={17} /></button></div>
          </>}
          {phase === "diagnose" && <div className="choice-stack"><button onClick={() => { setDirection("sensor"); void advance("confirm_direction", "sensor"); }} className={direction === "sensor" ? "selected" : ""}>The skin sensor starts it</button><button onClick={() => { setDirection("brain"); void advance("confirm_direction", "brain"); }} className={direction === "brain" ? "selected" : ""}>The brain starts it</button><button className="unsure-choice" onClick={() => setNoriText("That’s okay. Imagine touching something warm: which part touches it first—the skin or the brain?")}><CircleHelp size={15} /> I’m not sure</button></div>}
          {phase === "scaffold" && <div className="story-actions"><button className="quiet-action" onClick={requestHint}><Lightbulb size={16} /> {hintLevel ? "Another clue" : "I need a clue"}</button><button className="quest-primary" onClick={playSignal}>Play the signal <Sparkles size={17} /></button></div>}
          {phase === "transfer" && <div className="transfer-task"><div className="rover-line"><span>🛞 Wheel sensor</span><ArrowRight size={15} /><span>?</span><ArrowRight size={15} /><span>🤖 Motor</span></div><div className="choice-stack compact">{["Wire", "Rock", "Fuel"].map((choice) => <button key={choice} className={roverChoice === choice ? "selected" : ""} onClick={() => setRoverChoice(choice)}>{choice}</button>)}</div><button className="quiet-action" onClick={() => setNoriText("Look for the part that carries a message between the sensor and the motor. It is not the thing being noticed.")}><CircleHelp size={16} /> I’m not sure</button><button className="quest-primary" disabled={!roverChoice} onClick={() => void checkTransfer()}>Check my rover <ArrowRight size={17} /></button></div>}
          {phase === "reflect" && <><textarea value={reflection} onChange={(event) => setReflection(event.target.value)} placeholder="I used to think… Now I think… because…" aria-label="Reflection" /><button className="quiet-action" onClick={() => setReflection("I changed my idea when I noticed that…")}><CircleHelp size={16} /> Give me a sentence starter</button><button className="quest-primary" disabled={reflection.trim().length < 4} onClick={() => void advance("complete_reflection", reflection, "text")}>Restore Pulse <Sparkles size={17} /></button></>}
          {phase === "complete" && <button className="quest-primary" onClick={() => onOpenLibrary()}>Open my biology library <BookOpen size={17} /></button>}
          {busy && <small className="privacy-wait"><ShieldCheck size={12} /> The quest always has a no-AI fallback.</small>}
        </aside>

        {phase === "complete" && <div className="unlock-tray">
          <header><Check size={18} /><div><strong>Signal restored</strong><small>Two new biology doors appeared.</small></div></header>
          <div className="unlock-grid"><button onClick={() => onOpenLibrary("oxygen")}><HeartPulse size={22} /><small>Interactive preview</small><h3>Oxygen Relay</h3><p>Follow oxygen from lungs to heart to body.</p><span>Open story <ArrowRight size={13} /></span></button><button onClick={() => onOpenLibrary("fuel")}><Sparkles size={22} /><small>Interactive preview</small><h3>Fuel Journey</h3><p>See how intestine, liver, and pancreas work together.</p><span>Open story <ArrowRight size={13} /></span></button></div>
        </div>}
      </section>

      <footer className="quest-accessibility"><button onClick={replayNori}><Volume2 size={15} /> Replay</button><span><Mic size={13} /> Voice listens only after a tap</span><span><ShieldCheck size={13} /> {audienceMode === "child_safe" ? "Runloop open models only" : "Adult demo routing"}</span></footer>
      {parentGateOpen && <div className="parent-overlay" role="dialog" aria-modal="true" aria-labelledby="parent-gate-title" onMouseDown={(event) => { if (event.target === event.currentTarget) setParentGateOpen(false); }}><section className="parent-pin-gate"><header><div><small>Grown-ups only</small><h2 id="parent-gate-title">Open the parent summary</h2></div><button aria-label="Close parent access" onClick={() => setParentGateOpen(false)}><X size={18} /></button></header><p>Enter the parent PIN chosen at the start of this session.</p><label htmlFor="parent-pin-attempt">Parent PIN</label><input id="parent-pin-attempt" inputMode="numeric" autoFocus value={parentPinAttempt} onChange={(event) => { setParentPinAttempt(event.target.value); setParentPinError(false); }} onKeyDown={(event) => { if (event.key === "Enter") openParentSummary(); }} aria-invalid={parentPinError} aria-describedby={parentPinError ? "parent-pin-error" : undefined} />{parentPinError && <span id="parent-pin-error" className="parent-pin-error" role="alert">That PIN did not match. Try again.</span>}<div className="parent-pin-actions"><button className="quiet-action" onClick={() => setParentGateOpen(false)}>Cancel</button><button className="quest-primary" onClick={openParentSummary} disabled={!parentPinAttempt}>Open summary <ArrowRight size={16} /></button></div></section></div>}
      {parentOpen && <EvidenceSummary childName={childName} completed={phase === "complete"} initialModelCaptured={STEP_NUMBER[phase] >= STEP_NUMBER.diagnose} hintLevel={hintLevel} revised={reflection.trim().length > 0} onClose={() => setParentOpen(false)} />}
    </main>
  );
}

function AccessibleBrainFallback() {
  return <div className="accessible-brain" role="img" aria-label="A simplified brain signal diagram showing a skin sensor, nerve pathway, processing center, and motor response"><div>✋<small>sensor</small></div><ArrowRight /><div>〰️<small>pathway</small></div><ArrowRight /><div>🧠<small>process</small></div><ArrowRight /><div>💪<small>respond</small></div></div>;
}

function EvidenceSummary({ childName, completed, initialModelCaptured, hintLevel, revised, onClose }: { childName: string; completed: boolean; initialModelCaptured: boolean; hintLevel: number; revised: boolean; onClose: () => void }) {
  return <div className="parent-overlay"><section><header><div><small>Evidence, not engagement</small><h2>{childName}’s quest summary</h2></div><button onClick={onClose}><X size={18} /></button></header><div className="evidence-summary"><article><Check size={22} /><b>{initialModelCaptured ? "Initial model captured" : "Initial model not submitted yet"}</b><p>{initialModelCaptured ? "A drawing or explanation was recorded before teaching." : "The quest has not yet collected a prediction."}</p></article><article><RefreshCw size={22} /><b>{revised ? "Revision explained" : "Revision not yet demonstrated"}</b><p>Understanding is not inferred from time spent or clicks.</p></article><article><CircleHelp size={22} /><b>{hintLevel ? `Hint level ${hintLevel} used` : "No hint requested yet"}</b><p>Hints move from attention to explanation.</p></article><article><ShieldCheck size={22} /><b>{completed ? "Transfer attempted" : "Quest in progress"}</b><p>Mastery requires a different sender-pathway-receiver problem.</p></article></div><p className="parent-retention">Raw audio and unsaved drawing images are transient. The parent controls saved artifacts and deletion.</p></section></div>;
}
