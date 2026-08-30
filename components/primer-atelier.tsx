"use client";

import { ArrowRight, BookOpen, Brain, Check, CircleHelp, FlaskConical, RefreshCw, ShieldCheck, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { BiologyDiscoveryHub, type BiologyStoryId } from "@/components/biology-discovery-hub";
import { LostSignalQuest, type QuestEvidenceSnapshot } from "@/components/lost-signal-quest";

type AudienceMode = "child_safe" | "adult_demo";

export function PrimerAtelier() {
  const [view, setView] = useState<"setup" | "handoff" | "quest" | "library">("setup");
  const [libraryUnlocked, setLibraryUnlocked] = useState(false);
  const [libraryStory, setLibraryStory] = useState<BiologyStoryId | null>(null);
  const [childName, setChildName] = useState("Explorer");
  const [parentPin, setParentPin] = useState("");
  const [audienceMode, setAudienceMode] = useState<AudienceMode>("child_safe");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [serverRevision, setServerRevision] = useState(0);
  const [parentGateOpen, setParentGateOpen] = useState(false);
  const [parentOpen, setParentOpen] = useState(false);
  const [parentPinAttempt, setParentPinAttempt] = useState("");
  const [parentPinError, setParentPinError] = useState(false);
  const [evidence, setEvidence] = useState<QuestEvidenceSnapshot>({ completed: false, initialModelCaptured: false, hintLevel: 0, revised: false, transferSolved: false });
  const readyToStart = childName.trim().length > 0 && /^\d{4}$/.test(parentPin);

  useEffect(() => {
    setLibraryUnlocked(window.localStorage.getItem("living-atelier:biology-unlocked") === "1");
  }, []);

  const unlockLibrary = useCallback(() => {
    window.localStorage.setItem("living-atelier:biology-unlocked", "1");
    setLibraryUnlocked(true);
  }, []);

  const openLibrary = useCallback((story?: BiologyStoryId) => {
    unlockLibrary();
    setLibraryStory(story ?? null);
    setView("library");
  }, [unlockLibrary]);

  async function start() {
    if (!readyToStart) return;
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          learnerId: "primary",
          displayName: childName.trim(),
          interestPath: "skin",
          questId: "lost-brain-signal",
          questVersion: "1.1.0",
          audienceMode,
          accessibilityPreferences: { captions: true, reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches, preferredInput: "choice" },
        }),
      });
      if (response.ok) {
        const session = (await response.json()) as { sessionId?: string; id?: string; serverRevision?: number };
        setSessionId(session.sessionId ?? session.id ?? null);
        setServerRevision(session.serverRevision ?? 0);
      }
    } catch {
      // The complete authored quest remains available without inference or persistence.
    }
    setView("handoff");
  }

  function requestParentAccess() {
    setParentPinAttempt("");
    setParentPinError(false);
    setParentGateOpen(true);
  }

  function openParentSummary() {
    if (!parentPin || parentPinAttempt !== parentPin) {
      setParentPinError(true);
      return;
    }
    setParentGateOpen(false);
    setParentOpen(true);
  }

  if (view === "setup") {
    return <PrimerHandoff childName={childName} setChildName={setChildName} pin={parentPin} setPin={setParentPin} audienceMode={audienceMode} setAudienceMode={setAudienceMode} ready={readyToStart} libraryUnlocked={libraryUnlocked} onStart={start} onOpenLibrary={() => openLibrary()} />;
  }

  if (view === "handoff") {
    return <ChildHandoff childName={childName} onStart={() => setView("quest")} onBack={() => setView("setup")} />;
  }

  return <>
    <div hidden={view !== "quest"}><LostSignalQuest audienceMode={audienceMode} sessionId={sessionId} initialRevision={serverRevision} onExit={() => setView("setup")} onUnlock={unlockLibrary} onOpenLibrary={openLibrary} onOpenParent={requestParentAccess} onEvidenceChange={setEvidence} /></div>
    {view === "library" && <BiologyDiscoveryHub initialStory={libraryStory} audienceMode={audienceMode} onBack={() => setView("quest")} onOpenParent={requestParentAccess} />}
    {parentGateOpen && <ParentGate value={parentPinAttempt} error={parentPinError} onChange={(value) => { setParentPinAttempt(value); setParentPinError(false); }} onClose={() => setParentGateOpen(false)} onOpen={openParentSummary} />}
    {parentOpen && <ParentEvidenceSummary childName={childName} evidence={evidence} onClose={() => setParentOpen(false)} />}
  </>;
}

function ChildHandoff({ childName, onStart, onBack }: { childName: string; onStart: () => void; onBack: () => void }) {
  return <main className="child-handoff"><section><div className="handoff-pulse"><span /></div><small>A message for {childName}</small><h1>Pulse needs one brave idea.</h1><p>You do not need to know the answer. Make a guess, turn the model, and ask for a clue whenever you want.</p><div className="handoff-promises"><span><b>1</b> Make a guess</span><span><b>2</b> Test it</span><span><b>3</b> Change your mind</span></div><button className="primer-main-button" onClick={onStart}>I’m ready to meet Pulse <ArrowRight size={18} /></button><button className="handoff-back" onClick={onBack}>Back to parent setup</button></section></main>;
}

function ParentGate({ value, error, onChange, onClose, onOpen }: { value: string; error: boolean; onChange: (value: string) => void; onClose: () => void; onOpen: () => void }) {
  return <div className="parent-overlay" role="dialog" aria-modal="true" aria-labelledby="parent-gate-title" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="parent-pin-gate"><header><div><small>Grown-ups only</small><h2 id="parent-gate-title">Open the parent summary</h2></div><button aria-label="Close parent access" onClick={onClose}><X size={18} /></button></header><p>Enter the PIN chosen during parent setup. This works from the quest and every unlocked biology world.</p><label htmlFor="parent-pin-attempt">Parent PIN</label><input id="parent-pin-attempt" type="password" inputMode="numeric" autoFocus maxLength={4} value={value} onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 4))} onKeyDown={(event) => { if (event.key === "Enter") onOpen(); }} aria-invalid={error} aria-describedby={error ? "parent-pin-error" : undefined} />{error && <span id="parent-pin-error" className="parent-pin-error" role="alert">That PIN did not match. Try again.</span>}<div className="parent-pin-actions"><button className="quiet-action" onClick={onClose}>Cancel</button><button className="quest-primary" onClick={onOpen} disabled={value.length !== 4}>Open summary <ArrowRight size={16} /></button></div></section></div>;
}

function ParentEvidenceSummary({ childName, evidence, onClose }: { childName: string; evidence: QuestEvidenceSnapshot; onClose: () => void }) {
  return <div className="parent-overlay" role="dialog" aria-modal="true" aria-labelledby="parent-summary-title"><section><header><div><small>Evidence, not engagement</small><h2 id="parent-summary-title">{childName}’s quest summary</h2></div><button aria-label="Close parent summary" onClick={onClose}><X size={18} /></button></header><div className="parent-summary-status"><Sparkles size={18} /><span><b>{evidence.completed ? "Quest completed" : "Quest in progress"}</b><small>This view updates as your child predicts, tests, transfers, and reflects.</small></span></div><div className="evidence-summary"><article><Check size={22} /><b>{evidence.initialModelCaptured ? "Initial idea captured" : "Waiting for an initial idea"}</b><p>{evidence.initialModelCaptured ? "A drawing or explanation came before teaching." : "No prediction has been submitted yet."}</p></article><article><RefreshCw size={22} /><b>{evidence.revised ? "Revision explained" : "Revision not yet demonstrated"}</b><p>Clicks and time-on-task are not treated as understanding.</p></article><article><CircleHelp size={22} /><b>{evidence.hintLevel ? `Reached hint ${evidence.hintLevel} of 5` : "No hint requested yet"}</b><p>The ladder moves from noticing toward a full explanation.</p></article><article><ShieldCheck size={22} /><b>{evidence.transferSolved ? "Transfer solved" : "Transfer still ahead"}</b><p>A new rover problem checks the same signal-system idea.</p></article></div><p className="parent-retention">Raw audio and unsaved canvas images remain transient. Adult Demo never updates a real learner record.</p></section></div>;
}

function PrimerHandoff({ childName, setChildName, pin, setPin, audienceMode, setAudienceMode, ready, libraryUnlocked, onStart, onOpenLibrary }: { childName: string; setChildName: (value: string) => void; pin: string; setPin: (value: string) => void; audienceMode: AudienceMode; setAudienceMode: (value: AudienceMode) => void; ready: boolean; libraryUnlocked: boolean; onStart: () => void; onOpenLibrary: () => void }) {
  return (
    <main className="primer-handoff">
      <iframe className="handoff-atlas-preview" src="/brain-primer/index.html" title="Brain atlas preview" tabIndex={-1} aria-hidden />
      <div className="handoff-scrim" />
      <section className="primer-handoff-card">
        <div className="primer-wordmark"><span><Brain size={22} /></span><strong>MDM <em>· The Living Atelier</em></strong></div>
        <small className="primer-kicker">Parent setup · a 15 minute biology mystery</small>
        <h1>Pulse is lost inside the brain.</h1>
        <p>Your explorer will draw an idea, test it on a living 3D model, and help one tiny signal find its way.</p>
        <fieldset className="audience-mode-picker">
          <legend>Who is trying the prototype?</legend>
          <button type="button" className={audienceMode === "child_safe" ? "active" : ""} onClick={() => setAudienceMode("child_safe")}>
            <ShieldCheck size={17} /><span><b>Child safe</b><small>Runloop open models only</small></span>
          </button>
          <button type="button" className={audienceMode === "adult_demo" ? "active" : ""} onClick={() => setAudienceMode("adult_demo")}>
            <FlaskConical size={17} /><span><b>Adult demo</b><small>Judges can role-play the quest</small></span>
          </button>
        </fieldset>
        <label>Child’s nickname<input value={childName} onChange={(event) => setChildName(event.target.value)} maxLength={28} /></label>
        <label>4-digit parent PIN<input type="password" inputMode="numeric" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} /></label>
        <button className="primer-main-button" onClick={onStart} disabled={!ready}>Help Pulse <ArrowRight size={18} /></button>
        {libraryUnlocked && <button className="returning-library-button" onClick={onOpenLibrary}><BookOpen size={16} /> Open my biology library</button>}
        <div className="primer-privacy"><ShieldCheck size={15} /> No ads, public identity, or always-on microphone.</div>
      </section>
    </main>
  );
}
