"use client";

import { ArrowRight, BookOpen, Brain, FlaskConical, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { BiologyDiscoveryHub, type BiologyStoryId } from "@/components/biology-discovery-hub";
import { LostSignalQuest } from "@/components/lost-signal-quest";

type AudienceMode = "child_safe" | "adult_demo";

export function PrimerAtelier() {
  const [view, setView] = useState<"setup" | "quest" | "library">("setup");
  const [libraryUnlocked, setLibraryUnlocked] = useState(false);
  const [libraryStory, setLibraryStory] = useState<BiologyStoryId | null>(null);
  const [childName, setChildName] = useState("Explorer");
  const [parentPin, setParentPin] = useState("");
  const [audienceMode, setAudienceMode] = useState<AudienceMode>("child_safe");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [serverRevision, setServerRevision] = useState(0);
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
    setView("quest");
  }

  if (view === "setup") {
    return <PrimerHandoff childName={childName} setChildName={setChildName} pin={parentPin} setPin={setParentPin} audienceMode={audienceMode} setAudienceMode={setAudienceMode} ready={readyToStart} libraryUnlocked={libraryUnlocked} onStart={start} onOpenLibrary={() => openLibrary()} />;
  }

  return <>
    <div hidden={view !== "quest"}><LostSignalQuest childName={childName} parentPin={parentPin} audienceMode={audienceMode} sessionId={sessionId} initialRevision={serverRevision} onExit={() => setView("setup")} onUnlock={unlockLibrary} onOpenLibrary={openLibrary} /></div>
    {view === "library" && <BiologyDiscoveryHub initialStory={libraryStory} audienceMode={audienceMode} onBack={() => setView("quest")} />}
  </>;
}

function PrimerHandoff({ childName, setChildName, pin, setPin, audienceMode, setAudienceMode, ready, libraryUnlocked, onStart, onOpenLibrary }: { childName: string; setChildName: (value: string) => void; pin: string; setPin: (value: string) => void; audienceMode: AudienceMode; setAudienceMode: (value: AudienceMode) => void; ready: boolean; libraryUnlocked: boolean; onStart: () => void; onOpenLibrary: () => void }) {
  return (
    <main className="primer-handoff">
      <iframe className="handoff-atlas-preview" src="/brain-primer/index.html" title="Brain atlas preview" tabIndex={-1} aria-hidden />
      <div className="handoff-scrim" />
      <section className="primer-handoff-card">
        <div className="primer-wordmark"><span><Brain size={22} /></span><strong>The Living Atelier</strong></div>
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
