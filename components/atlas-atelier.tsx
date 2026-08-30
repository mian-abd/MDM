"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  ChevronDown,
  CircleHelp,
  Compass,
  Eye,
  FlaskConical,
  Layers3,
  LockKeyhole,
  MessageCircle,
  Mic,
  Play,
  Search,
  ShieldCheck,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { BrainLab } from "@/components/brain-lab";
import { VoiceControl } from "@/components/voice-control";
import { playNarration } from "@/lib/client/speech";
import { organById, type OrganId } from "@/lib/anatomy/catalog";
import type { Hotspot } from "@/lib/anatomy/types";

type BodyOrganId = Exclude<OrganId, "brain">;
type Mode = "explore" | "systems" | "learn";

type Lesson = {
  title: string;
  subtitle: string;
  question: string;
  answer: string;
  choices: string[];
  stages: Array<{ title: string; body: string; cue: string }>;
};

const lessons: Record<BodyOrganId, Lesson> = {
  skin: {
    title: "The Hot-Pan Warning",
    subtitle: "How the skin starts a message that helps protect you.",
    question: "Which part notices the heat first?",
    answer: "Skin sensors",
    choices: ["Skin sensors", "The brain", "A muscle"],
    stages: [
      { title: "The skin notices", body: "Temperature sensors in the skin react when the surface becomes very hot.", cue: "Find a glowing point in the skin." },
      { title: "Nerves carry the warning", body: "A signal travels along connected nerve cells toward the spinal cord and brain.", cue: "Imagine the message moving, not the heat itself." },
      { title: "The brain helps you act", body: "The brain interprets the warning while a fast protective response helps move the hand away.", cue: "The whole system works together." },
    ],
  },
  heart: {
    title: "A Blood Cell’s Loop",
    subtitle: "Follow one tiny traveler through the heart and lungs.",
    question: "What is the heart’s main job in this story?",
    answer: "Push blood around a loop",
    choices: ["Make oxygen", "Push blood around a loop", "Digest food"],
    stages: [
      { title: "Blood returns", body: "Blood returning from the body enters the right side of the heart.", cue: "Look for the chambers on the model." },
      { title: "Off to the lungs", body: "The right side pumps blood toward the lungs, where gases are exchanged.", cue: "The heart and lungs are partners." },
      { title: "Back to the body", body: "The left side pumps oxygen-rich blood out through the aorta.", cue: "A loop has no real beginning or end." },
    ],
  },
  lungs: {
    title: "The Oxygen Exchange",
    subtitle: "Trace a breath from the airway to the blood.",
    question: "Where does oxygen move after it reaches deep inside the lungs?",
    answer: "Into the blood",
    choices: ["Into the blood", "Into the stomach", "Into the bones"],
    stages: [
      { title: "Air travels inward", body: "Air moves through the trachea and branching airways.", cue: "Start with the tube above the lungs." },
      { title: "Tiny exchange surfaces", body: "Deep in the lungs, very small air sacs sit close to tiny blood vessels.", cue: "Small structures create a huge surface area." },
      { title: "The blood carries oxygen", body: "Oxygen enters the blood while carbon dioxide moves the other way to be breathed out.", cue: "Two gases move in opposite directions." },
    ],
  },
  kidneys: {
    title: "The Body’s Filters",
    subtitle: "See how kidneys sort water and dissolved materials.",
    question: "What do kidneys filter?",
    answer: "Blood",
    choices: ["Air", "Blood", "Food in the stomach"],
    stages: [
      { title: "Blood arrives", body: "A large flow of blood enters each kidney.", cue: "Kidneys work with the circulatory system." },
      { title: "Useful things are reclaimed", body: "Tiny filtering units separate fluid, then return much of the water and useful material.", cue: "Filtering is more than removing everything." },
      { title: "Waste leaves", body: "The remaining fluid becomes urine and travels through the ureters.", cue: "Find the tubes leaving the kidneys." },
    ],
  },
  intestine: {
    title: "Food Becomes Fuel",
    subtitle: "Follow nutrients as they move into the body.",
    question: "Where are many nutrients absorbed?",
    answer: "The small intestine",
    choices: ["The small intestine", "The lungs", "The skin"],
    stages: [
      { title: "Food is broken down", body: "Digestion turns large pieces of food into smaller molecules.", cue: "The intestine continues work started earlier." },
      { title: "Nutrients cross the wall", body: "The folded wall of the small intestine helps nutrients move into blood and lymph.", cue: "More folds mean more surface area." },
      { title: "Water is reclaimed", body: "The large intestine absorbs water and helps form solid waste.", cue: "Compare the narrow coils with the wider outer tube." },
    ],
  },
  eyeball: {
    title: "From Light to Sight",
    subtitle: "Follow light until it becomes a message for the brain.",
    question: "What carries visual signals toward the brain?",
    answer: "The optic nerve",
    choices: ["The iris", "The optic nerve", "The cornea"],
    stages: [
      { title: "Light enters", body: "The cornea and lens bend light so it can focus at the back of the eye.", cue: "Find the clear front surface." },
      { title: "The retina responds", body: "Light-sensitive cells in the retina convert light into neural signals.", cue: "The picture is converted into activity." },
      { title: "Signals leave the eye", body: "The optic nerve carries visual information toward the brain.", cue: "The eye detects; the brain interprets." },
    ],
  },
  liver: {
    title: "The Chemical Workshop",
    subtitle: "Meet an organ that processes, stores, and sorts.",
    question: "Which organ is this lesson about?",
    answer: "The liver",
    choices: ["The liver", "The lung", "The kidney"],
    stages: [
      { title: "Nutrients arrive", body: "Blood from the digestive system carries absorbed nutrients to the liver.", cue: "The liver is linked closely to digestion." },
      { title: "Materials are processed", body: "Liver cells transform, store, and release many substances the body uses.", cue: "Think of sorting and converting, not one single job." },
      { title: "Bile helps digestion", body: "The liver makes bile, which helps the intestine handle fats.", cue: "One organ can support another." },
    ],
  },
  pancreas: {
    title: "Two Jobs, One Organ",
    subtitle: "Explore how the pancreas supports digestion and blood-sugar balance.",
    question: "Where do pancreatic digestive enzymes go?",
    answer: "The small intestine",
    choices: ["The small intestine", "The lungs", "The bladder"],
    stages: [
      { title: "Digestive enzymes are made", body: "The pancreas produces enzymes that help break food molecules apart.", cue: "Find the organ’s long body and tail." },
      { title: "A duct carries them", body: "A duct delivers those enzymes to the first part of the small intestine.", cue: "Look for a pathway out of the organ." },
      { title: "Hormones travel in blood", body: "Other pancreatic cells release hormones that help regulate blood glucose.", cue: "The two jobs use different delivery routes." },
    ],
  },
};

const visibleOrgans: OrganId[] = ["brain", "skin", "heart", "lungs", "kidneys", "intestine", "eyeball", "liver", "pancreas"];

export function AtlasAtelier() {
  const [ready, setReady] = useState(false);
  const [childName, setChildName] = useState("Explorer");
  const [parentPin, setParentPin] = useState("");
  const [selected, setSelected] = useState<OrganId>("brain");
  const [mode, setMode] = useState<Mode>("explore");
  const [parentOpen, setParentOpen] = useState(false);
  const [parentGateOpen, setParentGateOpen] = useState(false);
  const [parentPinAttempt, setParentPinAttempt] = useState("");
  const [parentPinError, setParentPinError] = useState(false);
  const [organMenuOpen, setOrganMenuOpen] = useState(false);
  const [lessonStage, setLessonStage] = useState<number | null>(null);
  const [quizChoice, setQuizChoice] = useState<string | null>(null);
  const [hotspot, setHotspot] = useState<Hotspot | null>(null);
  const [visited, setVisited] = useState<OrganId[]>(["brain"]);
  const [question, setQuestion] = useState("");
  const [noriText, setNoriText] = useState("Pick a body world. I’ll help you notice one important thing at a time.");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const organ = organById[selected];
  const lesson = selected === "brain" ? null : lessons[selected];
  const readyToStart = childName.trim().length > 0 && /^\d{4}$/.test(parentPin);

  async function start() {
    if (!readyToStart) return;
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ learnerId: "primary", displayName: childName.trim(), interestPath: "skin", questId: "lost-brain-signal", questVersion: "1.1.0" }),
      });
      if (response.ok) {
        const data = (await response.json()) as { id?: string; sessionId?: string };
        setSessionId(data.sessionId ?? data.id ?? null);
      }
    } catch {
      // The atlas and authored lessons remain fully usable offline.
    }
    setReady(true);
  }

  function chooseOrgan(id: OrganId) {
    setSelected(id);
    setMode(id === "brain" ? "explore" : "explore");
    setLessonStage(null);
    setQuizChoice(null);
    setHotspot(null);
    setOrganMenuOpen(false);
    setVisited((items) => (items.includes(id) ? items : [...items, id]));
    setNoriText(id === "brain" ? "The full Brain Primer is here—layers, systems, guided journeys, and lessons." : `Welcome to the ${organById[id].name.toLowerCase()} atelier. Drag the specimen, then choose Explore, Systems, or Learn.`);
    if (sessionId) void fetch(`/api/sessions/${sessionId}/events`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ verb: "interacted", object: `organ:${id}`, result: {}, questVersion: "1.1.0" }) });
  }

  const onHotspot = useCallback((next: Hotspot) => {
    setHotspot(next);
    setNoriText(`${next.label}: ${next.detail}. What do you notice about where it sits?`);
  }, []);

  function openParent() {
    setParentPinAttempt("");
    setParentPinError(false);
    setParentGateOpen(true);
  }

  function confirmParent() {
    if (parentPinAttempt !== parentPin) {
      setParentPinError(true);
      return;
    }
    setParentGateOpen(false);
    setParentOpen(true);
  }

  async function askNori() {
    if (!question.trim() || asking) return;
    const asked = question.trim();
    setAsking(true);
    setQuestion("");
    const authoredFallback = `That is a good question about the ${organ.name.toLowerCase()}. Start by finding one visible structure, then ask what job it performs in the whole system.`;
    if (!sessionId) {
      setNoriText(authoredFallback);
      setAsking(false);
      return;
    }
    try {
      const response = await fetch(`/api/sessions/${sessionId}/turns`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phase: "scaffold", transcript: `While exploring the ${organ.name}, the child asked: ${asked}`, canvas: { objectCount: 0, labels: [], relationships: [] }, sceneActions: [] }),
      });
      const result = (await response.json()) as { move?: { childFacingText?: string } };
      setNoriText(response.ok && result.move?.childFacingText ? result.move.childFacingText : authoredFallback);
    } catch {
      setNoriText(authoredFallback);
    } finally {
      setAsking(false);
    }
  }

  if (!ready) return <PrimerHandoff childName={childName} setChildName={setChildName} pin={parentPin} setPin={setParentPin} ready={readyToStart} onStart={start} />;

  return (
    <main className="primer-atlas-shell">
      <header className="primer-topbar">
        <button className="primer-brand" onClick={() => chooseOrgan("brain")}><span><Brain size={20} /></span><div><strong>MDM</strong><small>The Living Atelier · Biology Primer</small></div></button>
        <button className="world-picker" onClick={() => setOrganMenuOpen(!organMenuOpen)}><img src={organ.thumbnail} alt="" /><span><small>Exploring</small><strong>{organ.name}</strong></span><ChevronDown size={15} /></button>
        <nav className="organ-dock" aria-label="Body worlds">
          {visibleOrgans.map((id) => {
            const item = organById[id];
            return <button key={id} className={selected === id ? "active" : ""} onClick={() => chooseOrgan(id)} title={item.name}><img src={item.thumbnail} alt="" /><span>{item.name}</span></button>;
          })}
        </nav>
        <button className="primer-parent" onClick={openParent}><LockKeyhole size={15} /><span>Parent</span></button>
      </header>

      {organMenuOpen && <div className="mobile-world-menu">{visibleOrgans.map((id) => <button key={id} className={selected === id ? "active" : ""} onClick={() => chooseOrgan(id)}><img src={organById[id].thumbnail} alt="" /><span>{organById[id].name}</span></button>)}</div>}

      <section className="primer-stage">
        {selected === "brain" ? (
          <iframe className="brain-primer-frame" src="/brain-primer/index.html" title="Interactive Brain Primer" allow="fullscreen; xr-spatial-tracking" />
        ) : (
          <BodyWorld
            organId={selected}
            mode={mode}
            setMode={setMode}
            lesson={lesson!}
            lessonStage={lessonStage}
            setLessonStage={setLessonStage}
            quizChoice={quizChoice}
            setQuizChoice={setQuizChoice}
            hotspot={hotspot}
            onHotspot={onHotspot}
            noriText={noriText}
            question={question}
            setQuestion={setQuestion}
            onTranscript={setQuestion}
            onAsk={() => void askNori()}
            asking={asking}
          />
        )}
      </section>

      {parentGateOpen && <ParentPinGate value={parentPinAttempt} error={parentPinError} onChange={(value) => { setParentPinAttempt(value); setParentPinError(false); }} onClose={() => setParentGateOpen(false)} onOpen={confirmParent} />}
      {parentOpen && <ParentOverlay childName={childName} visited={visited} onClose={() => setParentOpen(false)} />}
    </main>
  );
}

function PrimerHandoff({ childName, setChildName, pin, setPin, ready, onStart }: { childName: string; setChildName: (value: string) => void; pin: string; setPin: (value: string) => void; ready: boolean; onStart: () => void }) {
  return (
    <main className="primer-handoff">
      <iframe className="handoff-atlas-preview" src="/brain-primer/index.html" title="Brain atlas preview" tabIndex={-1} aria-hidden />
      <div className="handoff-scrim" />
      <section className="primer-handoff-card">
        <div className="primer-wordmark"><span><Brain size={22} /></span><strong>MDM <em>· The Living Atelier</em></strong></div>
        <small className="primer-kicker">Parent setup · one private learning space</small>
        <h1>A living biology book your child can touch.</h1>
        <p>Begin with the complete Brain Primer, then move through skin, heart, lungs, kidneys, digestion, vision, liver, and pancreas.</p>
        <label>Child’s nickname<input value={childName} onChange={(event) => setChildName(event.target.value)} maxLength={28} /></label>
        <label>4-digit parent PIN<input type="password" inputMode="numeric" value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} /></label>
        <button className="primer-main-button" onClick={onStart} disabled={!ready}>Enter the atelier <ArrowRight size={18} /></button>
        <div className="primer-privacy"><ShieldCheck size={15} /> No ads, public identity, or always-on microphone.</div>
      </section>
    </main>
  );
}

function BodyWorld({ organId, mode, setMode, lesson, lessonStage, setLessonStage, quizChoice, setQuizChoice, hotspot, onHotspot, noriText, question, setQuestion, onTranscript, onAsk, asking }: { organId: BodyOrganId; mode: Mode; setMode: (mode: Mode) => void; lesson: Lesson; lessonStage: number | null; setLessonStage: (value: number | null) => void; quizChoice: string | null; setQuizChoice: (value: string | null) => void; hotspot: Hotspot | null; onHotspot: (hotspot: Hotspot) => void; noriText: string; question: string; setQuestion: (value: string) => void; onTranscript: (value: string) => void; onAsk: () => void; asking: boolean }) {
  const organ = organById[organId];
  const activeStage = lessonStage === null ? null : lesson.stages[lessonStage];
  return (
    <div className="body-world" style={{ "--atlas-accent": organ.accent } as React.CSSProperties}>
      <div className="body-stage-glow" />
      <div className="body-model"><BrainLab key={organId} initialOrgan={organId} allowedOrgans={[organId]} storyMode onHotspot={onHotspot} /></div>

      <aside className="primer-control glass-panel">
        <header><span><Layers3 size={17} /></span><div><strong>{organ.name} Explorer</strong><small>{organ.system}</small></div></header>
        <div className="primer-mode-tabs">
          <button className={mode === "explore" ? "active" : ""} onClick={() => setMode("explore")}><Compass size={14} /> Explore</button>
          <button className={mode === "systems" ? "active" : ""} onClick={() => setMode("systems")}><Sparkles size={14} /> Systems</button>
          <button className={mode === "learn" ? "active" : ""} onClick={() => setMode("learn")}><BookOpen size={14} /> Learn</button>
        </div>
        <div className="primer-control-body">
          {mode === "explore" ? <ExplorePanel organId={organId} hotspot={hotspot} /> : mode === "systems" ? <SystemsPanel lesson={lesson} onStage={setLessonStage} /> : <LearnPanel lesson={lesson} onStart={() => { setQuizChoice(null); setLessonStage(0); }} />}
        </div>
      </aside>

      <NoriTutor text={noriText} question={question} setQuestion={setQuestion} onTranscript={onTranscript} onAsk={onAsk} asking={asking} />

      {activeStage && (
        <div className="primer-lesson-card dark-glass">
          <header><small>{lesson.title} · {lessonStage! + 1} of {lesson.stages.length}</small><button onClick={() => setLessonStage(null)} aria-label="Close lesson"><X size={16} /></button></header>
          <h2>{activeStage.title}</h2><p>{activeStage.body}</p><div className="lesson-cue"><Eye size={15} /> {activeStage.cue}</div>
          <footer><button onClick={() => setLessonStage(Math.max(0, lessonStage! - 1))} disabled={lessonStage === 0}><ArrowLeft size={16} /> Back</button><button className="accent" onClick={() => setLessonStage(lessonStage! + 1 < lesson.stages.length ? lessonStage! + 1 : lesson.stages.length)}>{lessonStage! + 1 < lesson.stages.length ? "Next" : "Quick check"} <ArrowRight size={16} /></button></footer>
        </div>
      )}

      {lessonStage === lesson.stages.length && (
        <div className="primer-quiz-card dark-glass">
          <header><CircleHelp size={17} /><small>Quick check</small><button onClick={() => setLessonStage(null)}><X size={16} /></button></header>
          <h2>{lesson.question}</h2>
          <div>{lesson.choices.map((choice) => <button key={choice} className={quizChoice ? choice === lesson.answer ? "correct" : choice === quizChoice ? "wrong" : "dim" : ""} disabled={Boolean(quizChoice)} onClick={() => setQuizChoice(choice)}>{choice}{quizChoice && choice === lesson.answer && <Check size={16} />}</button>)}</div>
          {quizChoice && <p>{quizChoice === lesson.answer ? "Yes—that connection is right." : `Not quite. The answer is ${lesson.answer.toLowerCase()}.`}</p>}
          {quizChoice && <button className="quiz-done" onClick={() => setLessonStage(null)}><Check size={16} /> Finish lesson</button>}
        </div>
      )}
    </div>
  );
}

function ExplorePanel({ organId, hotspot }: { organId: BodyOrganId; hotspot: Hotspot | null }) {
  const organ = organById[organId];
  return <><p>Drag to rotate. Select a glowing marker to inspect a real structure.</p><div className="explore-search"><Search size={14} /> Find a part…</div><div className="explore-facts"><span><b>Whole {organ.name.toLowerCase()}</b><small>{organ.function}</small></span>{organ.hotspots.map((point) => <span key={point.id} className={hotspot?.id === point.id ? "active" : ""}><i style={{ background: point.color }} /><b>{point.label}</b><small>{point.detail}</small></span>)}</div></>;
}

function SystemsPanel({ lesson, onStage }: { lesson: Lesson; onStage: (value: number) => void }) {
  return <><p>Watch the organ’s job as a short sequence. Pick a stage to begin there.</p><div className="system-list">{lesson.stages.map((stage, index) => <button key={stage.title} onClick={() => onStage(index)}><span>{index + 1}</span><div><b>{stage.title}</b><small>{stage.body}</small></div><Play size={14} /></button>)}</div></>;
}

function LearnPanel({ lesson, onStart }: { lesson: Lesson; onStart: () => void }) {
  return <><small className="lesson-count">One guided story</small><button className="body-lesson-tile" onClick={onStart}><span><FlaskConical size={17} /></span><small>Interactive biology story</small><h3>{lesson.title}</h3><p>{lesson.subtitle}</p><footer><b>4 min</b><i>3 stages + quick check</i></footer></button></>;
}

function NoriTutor({ text, question, setQuestion, onTranscript, onAsk, asking }: { text: string; question: string; setQuestion: (value: string) => void; onTranscript: (value: string) => void; onAsk: () => void; asking: boolean }) {
  const [open, setOpen] = useState(false);
  return <div className={open ? "atlas-nori open" : "atlas-nori"}>
    {open && <div className="nori-chat glass-panel"><header><MessageCircle size={15} /><strong>Ask Nori</strong><button onClick={() => setOpen(false)}><X size={14} /></button></header><p>{text}</p><button className="nori-replay" onClick={() => void playNarration(text, "adult_demo")}><Volume2 size={14} /> Hear Nori</button><div className="nori-input"><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about what you see…" onKeyDown={(event) => { if (event.key === "Enter") onAsk(); }} /><button onClick={onAsk} disabled={!question.trim() || asking}>{asking ? "…" : <ArrowRight size={16} />}</button></div><VoiceControl onTranscript={onTranscript} /><small><Mic size={11} /> Voice listens only after a tap.</small></div>}
    <button className="nori-character-button" onClick={() => setOpen(!open)} aria-label="Ask Nori"><span className="nori-antenna">✦</span><span className="nori-eyes"><i /><i /></span><span className="nori-smile" /></button>
    <b>Nori</b>
  </div>;
}

function ParentOverlay({ childName, visited, onClose }: { childName: string; visited: OrganId[]; onClose: () => void }) {
  const cards = useMemo(() => visited.map((id) => organById[id]), [visited]);
  return <div className="parent-overlay"><section><header><div><small>Parent-owned learning space</small><h2>{childName}’s biology journey</h2></div><button onClick={onClose}><X size={18} /></button></header><div className="parent-summary-grid"><article><span>{visited.length}</span><b>body worlds explored</b><p>Exploration is recorded as activity, not proof of mastery.</p></article><article><ShieldCheck size={23} /><b>Private by default</b><p>No raw audio, public profile, advertising, or training on child data.</p></article></div><h3>Visited worlds</h3><div className="visited-organs">{cards.map((item) => <span key={item.id}><img src={item.thumbnail} alt="" /><b>{item.name}</b></span>)}</div><div className="parent-note"><FlaskConical size={18} /><p>The Runloop Evolution Forge remains an adult review tool. It cannot publish lessons or code without approval.</p></div></section></div>;
}

function ParentPinGate({ value, error, onChange, onClose, onOpen }: { value: string; error: boolean; onChange: (value: string) => void; onClose: () => void; onOpen: () => void }) {
  return <div className="parent-overlay" role="dialog" aria-modal="true" aria-labelledby="atlas-parent-gate" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="parent-pin-gate"><header><div><small>Grown-ups only</small><h2 id="atlas-parent-gate">Open the parent view</h2></div><button onClick={onClose} aria-label="Close parent access"><X size={18} /></button></header><p>Enter the four-digit PIN created before entering the atelier.</p><label htmlFor="atlas-parent-pin">Parent PIN</label><input id="atlas-parent-pin" type="password" inputMode="numeric" maxLength={4} autoFocus value={value} onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 4))} onKeyDown={(event) => { if (event.key === "Enter") onOpen(); }} aria-invalid={error} />{error && <span className="parent-pin-error" role="alert">That PIN did not match. Try again.</span>}<div className="parent-pin-actions"><button className="quiet-action" onClick={onClose}>Cancel</button><button className="quest-primary" onClick={onOpen} disabled={value.length !== 4}>Open parent view <ArrowRight size={16} /></button></div></section></div>;
}
