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
  HeartPulse,
  LockKeyhole,
  MessageCircle,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { BrainLab } from "@/components/brain-lab";
import { TopicWorld, type CosmicTopic } from "@/components/topic-world";
import { VoiceControl } from "@/components/voice-control";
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

const livingGuides: Record<BodyOrganId, { title: string; body: string }> = {
  heart: { title: "Follow a blood-cell trail", body: "A gentle heartbeat and colored trail make the blood loop easier to picture." },
  lungs: { title: "Watch a slow breath", body: "The lungs gently expand while blue air-trails travel through the airways." },
  kidneys: { title: "See the filter trail", body: "Little moving lights are an illustrated guide to blood filtering and fluid leaving." },
  intestine: { title: "Follow food’s journey", body: "Warm moving lights trace an illustrated path from digestion to absorption." },
  eyeball: { title: "Chase a light signal", body: "A small trail follows light from the front of the eye toward the optic nerve." },
  liver: { title: "Watch the workshop glow", body: "Soft trails show an illustrated route for nutrients arriving to be processed." },
  pancreas: { title: "Follow the helper trail", body: "Moving light shows an illustrated path through the pancreas and its duct." },
  skin: { title: "Notice the tiny signal", body: "A gentle wave shows how a skin message can travel from the surface inward." },
};

const visibleOrgans: OrganId[] = ["brain", "skin", "heart", "lungs", "kidneys", "intestine", "eyeball", "liver", "pancreas"];

type SceneTopic = { scene: CosmicTopic; label: string; request: string };
type TopicRoute = { kind: "organ"; organ: OrganId } | { kind: "scene"; scene: CosmicTopic; label: string };

function routeTopic(request: string): TopicRoute {
  const words = request.toLowerCase();
  if (/black ?hole|event horizon|singularity|accretion disk/.test(words)) return { kind: "scene", scene: "blackhole", label: "Black holes" };
  if (/rocket|spaceship|space ship|launch/.test(words)) return { kind: "scene", scene: "rocket", label: "Rockets" };
  if (/space|planet|moon|star|galaxy|solar system|astronomy|universe/.test(words)) return { kind: "scene", scene: "space", label: "Space" };
  if (/heart|cardiac/.test(words)) return { kind: "organ", organ: "heart" };
  if (/lung|breathe|breathing|respirat/.test(words)) return { kind: "organ", organ: "lungs" };
  if (/kidney|renal|pee|urine/.test(words)) return { kind: "organ", organ: "kidneys" };
  if (/liver|hepatic|bile/.test(words)) return { kind: "organ", organ: "liver" };
  if (/pancrea|insulin|blood sugar/.test(words)) return { kind: "organ", organ: "pancreas" };
  if (/intestin|gut|digest|stomach|food/.test(words)) return { kind: "organ", organ: "intestine" };
  if (/eye|eyes|vision|see|sight/.test(words)) return { kind: "organ", organ: "eyeball" };
  if (/skin|touch|hair|burn/.test(words)) return { kind: "organ", organ: "skin" };
  if (/brain|memory|think|feeling|emotion|mind/.test(words)) return { kind: "organ", organ: "brain" };
  return { kind: "scene", scene: "concept", label: request.trim().slice(0, 42) || "A new idea" };
}

function sceneGuidance(topic: SceneTopic) {
  if (topic.scene === "space") return "Space is wonderfully big. Start by noticing how a planet turns, then ask what keeps worlds moving in an orbit.";
  if (topic.scene === "rocket") return "A rocket needs thrust to lift off, and it carries fuel so it can push exhaust in the opposite direction.";
  if (topic.scene === "blackhole") return "A black hole is not a cosmic vacuum cleaner. Its gravity is powerful close up, and the bright ring is hot gas outside the event horizon.";
  return `I made a concept scene for “${topic.request}.” It is a place to ask and connect ideas, not a claim that this is an exact scientific 3D model.`;
}

export function PrimerAtelier() {
  const [ready, setReady] = useState(false);
  const [childName, setChildName] = useState("Explorer");
  const [selected, setSelected] = useState<OrganId>("brain");
  const [sceneTopic, setSceneTopic] = useState<SceneTopic | null>(null);
  const [mode, setMode] = useState<Mode>("explore");
  const [parentOpen, setParentOpen] = useState(false);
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
  const activeWorldName = sceneTopic?.label || organ.name;

  function speakYaya(message: string) {
    if (!("speechSynthesis" in window)) return;
    const voices = speechSynthesis.getVoices();
    const warm = voices.find((voice) => /samantha|ava|karen|moira|serena|female|natural/i.test(voice.name) && /^en/i.test(voice.lang)) || voices.find((voice) => /^en/i.test(voice.lang));
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    if (warm) utterance.voice = warm;
    utterance.rate = 0.9;
    utterance.pitch = 1.08;
    speechSynthesis.speak(utterance);
  }

  async function createSession(interestPath: string) {
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ learnerId: "primary", displayName: childName.trim() || "Explorer", interestPath, questId: "lost-brain-signal", questVersion: "1.1.0" }),
      });
      if (response.ok) setSessionId(((await response.json()) as { id: string }).id);
    } catch {
      // The topic worlds and authored lessons remain fully usable offline.
    }
  }

  function chooseScene(next: SceneTopic) {
    setSceneTopic(next);
    setLessonStage(null);
    setQuizChoice(null);
    setHotspot(null);
    setOrganMenuOpen(false);
    const guidance = sceneGuidance(next);
    setNoriText(guidance);
    speakYaya(guidance);
  }

  function beginTopic(request: string) {
    const route = routeTopic(request);
    if (route.kind === "organ") chooseOrgan(route.organ);
    else chooseScene({ scene: route.scene, label: route.label, request });
    void createSession(route.kind === "organ" ? route.organ : route.scene);
    setReady(true);
  }

  function chooseOrgan(id: OrganId) {
    setSceneTopic(null);
    setSelected(id);
    setMode(id === "brain" ? "explore" : "explore");
    setLessonStage(null);
    setQuizChoice(null);
    setHotspot(null);
    setOrganMenuOpen(false);
    setVisited((items) => (items.includes(id) ? items : [...items, id]));
    const welcome = id === "brain" ? "The full Brain Primer is here—layers, systems, guided journeys, and lessons." : `Welcome to the ${organById[id].name.toLowerCase()} atelier. Drag the specimen, then choose Explore, Systems, or Learn.`;
    setNoriText(welcome);
    speakYaya(welcome);
    if (sessionId) void fetch(`/api/sessions/${sessionId}/events`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ verb: "interacted", object: `organ:${id}`, result: {}, questVersion: "1.1.0" }) });
  }

  const onHotspot = useCallback((next: Hotspot) => {
    setHotspot(next);
    setNoriText(`${next.label}: ${next.detail}. What do you notice about where it sits?`);
  }, []);

  function openParent() { setParentOpen(true); }

  async function askNori() {
    if (!question.trim() || asking) return;
    const asked = question.trim();
    setAsking(true);
    setQuestion("");
    const requestedRoute = routeTopic(asked);
    const isVisualRequest = /\b(show|explore|render|model|3d|three[- ]?d|visuali[sz]e|build|take me)\b/i.test(asked);
    const nextWorld = requestedRoute.kind === "organ" ? requestedRoute.organ : `${requestedRoute.scene}:${requestedRoute.label}`;
    const currentWorld = sceneTopic ? `${sceneTopic.scene}:${sceneTopic.label}` : selected;
    const hasNamedWorld = requestedRoute.kind === "organ" || requestedRoute.scene !== "concept";
    if (nextWorld !== currentWorld && (hasNamedWorld || isVisualRequest)) {
      if (requestedRoute.kind === "organ") {
        chooseOrgan(requestedRoute.organ);
      } else {
        chooseScene({ scene: requestedRoute.scene, label: requestedRoute.label, request: asked });
      }
      const transition = requestedRoute.kind === "organ"
        ? `Absolutely—let’s move into the ${organById[requestedRoute.organ].name.toLowerCase()} together.`
        : `Absolutely—let’s open a 3D world for ${requestedRoute.label.toLowerCase()}.`;
      setNoriText(transition);
      speakYaya(transition);
      setAsking(false);
      return;
    }
    const authoredFallback = sceneTopic ? sceneGuidance(sceneTopic) : `That is a good question about the ${organ.name.toLowerCase()}. Start by finding one visible structure, then ask what job it performs in the whole system.`;
    if (!sessionId) {
      setNoriText(authoredFallback);
      speakYaya(authoredFallback);
      setAsking(false);
      return;
    }
    try {
      const response = await fetch(`/api/sessions/${sessionId}/turns`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phase: "scaffold", transcript: `While exploring ${activeWorldName}, the child asked: ${asked}`, canvas: { objectCount: 0, labels: [], relationships: [] }, sceneActions: [] }),
      });
      const result = (await response.json()) as { move?: { childFacingText?: string } };
      const reply = response.ok && result.move?.childFacingText ? result.move.childFacingText : authoredFallback;
      setNoriText(reply);
      speakYaya(reply);
    } catch {
      setNoriText(authoredFallback);
      speakYaya(authoredFallback);
    } finally {
      setAsking(false);
    }
  }

  if (!ready) return <TopicHandoff childName={childName} setChildName={setChildName} onExplore={beginTopic} />;

  return (
    <main className="primer-atlas-shell">
      <header className="primer-topbar topic-enabled-topbar">
        <button className="primer-brand" onClick={() => chooseOrgan("brain")}><span><Brain size={20} /></span><div><strong>The Living Atelier</strong><small>Biology Primer</small></div></button>
        <button className="world-picker" onClick={() => setOrganMenuOpen(!organMenuOpen)}>{sceneTopic ? <span className="world-picker-icon">{sceneTopic.scene === "rocket" ? "🚀" : sceneTopic.scene === "space" ? "✦" : sceneTopic.scene === "blackhole" ? "◉" : "✧"}</span> : <img src={organ.thumbnail} alt="" />}<span><small>Exploring</small><strong>{activeWorldName}</strong></span><ChevronDown size={15} /></button>
        <nav className="organ-dock" aria-label="Body worlds">
          {visibleOrgans.map((id) => {
            const item = organById[id];
            return <button key={id} className={!sceneTopic && selected === id ? "active" : ""} onClick={() => chooseOrgan(id)} title={item.name}><img src={item.thumbnail} alt="" /><span>{item.name}</span></button>;
          })}
          <button className={sceneTopic?.scene === "space" ? "active topic-dock" : "topic-dock"} onClick={() => chooseScene({ scene: "space", label: "Space", request: "explore space" })} title="Explore space"><i>✦</i><span>Space</span></button>
          <button className={sceneTopic?.scene === "rocket" ? "active topic-dock" : "topic-dock"} onClick={() => chooseScene({ scene: "rocket", label: "Rockets", request: "explore rockets" })} title="Explore rockets"><i>🚀</i><span>Rockets</span></button>
          <button className={sceneTopic?.scene === "blackhole" ? "active topic-dock" : "topic-dock"} onClick={() => chooseScene({ scene: "blackhole", label: "Black holes", request: "explore black holes" })} title="Explore black holes"><i>◉</i><span>Black holes</span></button>
        </nav>
        <button className="primer-parent" onClick={openParent}><LockKeyhole size={15} /><span>Parent</span></button>
      </header>

      {organMenuOpen && <div className="mobile-world-menu">{visibleOrgans.map((id) => <button key={id} className={!sceneTopic && selected === id ? "active" : ""} onClick={() => chooseOrgan(id)}><img src={organById[id].thumbnail} alt="" /><span>{organById[id].name}</span></button>)}<button className={sceneTopic?.scene === "space" ? "active topic-menu-item" : "topic-menu-item"} onClick={() => chooseScene({ scene: "space", label: "Space", request: "explore space" })}><i>✦</i><span>Space</span></button><button className={sceneTopic?.scene === "rocket" ? "active topic-menu-item" : "topic-menu-item"} onClick={() => chooseScene({ scene: "rocket", label: "Rockets", request: "explore rockets" })}><i>🚀</i><span>Rockets</span></button><button className={sceneTopic?.scene === "blackhole" ? "active topic-menu-item" : "topic-menu-item"} onClick={() => chooseScene({ scene: "blackhole", label: "Black holes", request: "explore black holes" })}><i>◉</i><span>Black holes</span></button></div>}

      <section className="primer-stage">
        {sceneTopic ? (
          <OpenTopicWorld topic={sceneTopic} noriText={noriText} question={question} setQuestion={setQuestion} onTranscript={setQuestion} onAsk={() => void askNori()} asking={asking} />
        ) : selected === "brain" ? (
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

      {parentOpen && <ParentOverlay childName={childName} visited={visited} onClose={() => setParentOpen(false)} />}
    </main>
  );
}

function TopicHandoff({ childName, setChildName, onExplore }: { childName: string; setChildName: (value: string) => void; onExplore: (request: string) => void }) {
  const [request, setRequest] = useState("");
  const ready = request.trim().length > 1;
  const suggestions = [
    { label: "Explore space", icon: "✦" },
    { label: "Show me rockets", icon: "🚀" },
    { label: "Show me a black hole", icon: "◉" },
    { label: "How does the heart work?", icon: "♥" },
    { label: "Take me inside the brain", icon: "◉" },
  ];
  return (
    <main className="topic-handoff">
      <div className="topic-handoff-sky"><span>✦</span><span>·</span><span>✧</span><span>·</span><span>✦</span></div>
      <section className="topic-handoff-card">
        <div className="primer-wordmark"><span>🦉</span><strong>Yaya’s Wonder Lab</strong></div>
        <small className="primer-kicker">Talk first · then make it 3D</small>
        <h1>What do you want to explore today?</h1>
        <p>Tell Yaya in your own words. Ask about space, rockets, the brain, or a body organ—and she’ll take you to the right 3D world.</p>
        <label>Explorer nickname <span>(optional)</span><input value={childName} onChange={(event) => setChildName(event.target.value)} maxLength={28} placeholder="How should Yaya call you?" /></label>
        <div className="topic-ask-box"><input value={request} onChange={(event) => setRequest(event.target.value)} placeholder="Try: ‘Today I want to explore space’" onKeyDown={(event) => { if (event.key === "Enter" && ready) onExplore(request); }} /><button onClick={() => onExplore(request)} disabled={!ready}>Let’s explore <ArrowRight size={17} /></button></div>
        <VoiceControl onTranscript={setRequest} />
        <div className="topic-suggestions">{suggestions.map((suggestion) => <button key={suggestion.label} onClick={() => { setRequest(suggestion.label); onExplore(suggestion.label); }}><span>{suggestion.icon}</span>{suggestion.label}</button>)}</div>
        <div className="primer-privacy"><ShieldCheck size={15} /> Voice listens only after a tap. Real anatomy is used only where a verified model is available.</div>
      </section>
    </main>
  );
}

function OpenTopicWorld({ topic, noriText, question, setQuestion, onTranscript, onAsk, asking }: { topic: SceneTopic; noriText: string; question: string; setQuestion: (value: string) => void; onTranscript: (value: string) => void; onAsk: () => void; asking: boolean }) {
  const isConcept = topic.scene === "concept";
  return <div className="open-topic-world">
    <TopicWorld topic={topic.scene} label={topic.label} request={topic.request} />
    <aside className="topic-context-card glass-panel"><header><span>{topic.scene === "rocket" ? "🚀" : topic.scene === "space" ? "✦" : topic.scene === "blackhole" ? "◉" : "✧"}</span><div><strong>{topic.label}</strong><small>{isConcept ? "A curiosity concept scene" : "A 3D learning world"}</small></div></header><p>{isConcept ? "Yaya can help you break this topic into questions. This visual is a concept map—not a scientific replica—until a verified model is added." : topic.scene === "space" ? "Tap a planet to see its place in the solar system, its moons, and what has explored it. Blue panels show an illustrative human-made satellite orbit." : topic.scene === "blackhole" ? "The dark center is the event horizon. The bright, spinning disk is hot matter still outside it." : "Drag the scene, ask a question, and let Yaya guide the next curiosity step."}</p><div className="topic-context-tags"><span>{topic.scene === "space" ? "Planets · moons · satellite paths" : topic.scene === "rocket" ? "Thrust · fuel · launch" : topic.scene === "blackhole" ? "Event horizon · accretion disk" : "Question · connect · investigate"}</span></div></aside>
    <NoriTutor text={noriText} question={question} setQuestion={setQuestion} onTranscript={onTranscript} onAsk={onAsk} asking={asking} />
  </div>;
}

function BodyWorld({ organId, mode, setMode, lesson, lessonStage, setLessonStage, quizChoice, setQuizChoice, hotspot, onHotspot, noriText, question, setQuestion, onTranscript, onAsk, asking }: { organId: BodyOrganId; mode: Mode; setMode: (mode: Mode) => void; lesson: Lesson; lessonStage: number | null; setLessonStage: (value: number | null) => void; quizChoice: string | null; setQuizChoice: (value: string | null) => void; hotspot: Hotspot | null; onHotspot: (hotspot: Hotspot) => void; noriText: string; question: string; setQuestion: (value: string) => void; onTranscript: (value: string) => void; onAsk: () => void; asking: boolean }) {
  const organ = organById[organId];
  const activeStage = lessonStage === null ? null : lesson.stages[lessonStage];
  const guide = livingGuides[organId];
  const [living, setLiving] = useState(true);
  const [panelCollapsed, setPanelCollapsed] = useState(false);
  return (
    <div className="body-world" style={{ "--atlas-accent": organ.accent } as React.CSSProperties}>
      <div className="body-stage-glow" />
      <div className="body-model"><BrainLab key={organId} initialOrgan={organId} allowedOrgans={[organId]} storyMode onHotspot={onHotspot} living={living} onLivingChange={setLiving} /></div>

      <aside className={panelCollapsed ? "primer-control kid-control glass-panel collapsed" : "primer-control kid-control glass-panel"}>
        <header className="kid-control-head">
          <span className="organ-buddy"><img src={organ.thumbnail} alt="" /><i /></span>
          <div className="kid-control-title"><small>Yaya’s wonder room</small><strong>Let’s explore {organ.name}!</strong><em>{organ.function}</em></div>
          <button className="panel-size-button" onClick={() => setPanelCollapsed((value) => !value)} aria-label={panelCollapsed ? "Open explorer controls" : "Hide explorer controls"}>{panelCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}</button>
        </header>
        {!panelCollapsed && <>
          <button className={living ? "living-guide-card active" : "living-guide-card"} onClick={() => setLiving((value) => !value)} aria-pressed={living}>
            <span className="living-guide-icon"><HeartPulse size={18} /></span>
            <span><small>Animated learning guide</small><b>{living ? guide.title : "Make it move"}</b><em>{living ? guide.body : "Tap to turn the gentle movement and trails back on."}</em></span>
            <span className="living-switch" aria-hidden="true"><i /></span>
          </button>
          <p className="play-chooser"><Sparkles size={14} /> Pick an adventure</p>
          <div className="primer-mode-tabs kid-mode-tabs">
            <button className={mode === "explore" ? "active" : ""} onClick={() => setMode("explore")}><Compass size={15} /><span>Find parts</span></button>
            <button className={mode === "systems" ? "active" : ""} onClick={() => setMode("systems")}><Sparkles size={15} /><span>See it work</span></button>
            <button className={mode === "learn" ? "active" : ""} onClick={() => setMode("learn")}><BookOpen size={15} /><span>Play story</span></button>
          </div>
          <div className="primer-control-body">
            {mode === "explore" ? <ExplorePanel organId={organId} hotspot={hotspot} living={living} /> : mode === "systems" ? <SystemsPanel lesson={lesson} onStage={setLessonStage} /> : <LearnPanel lesson={lesson} onStart={() => { setQuizChoice(null); setLessonStage(0); }} />}
          </div>
        </>}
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

function ExplorePanel({ organId, hotspot, living }: { organId: BodyOrganId; hotspot: Hotspot | null; living: boolean }) {
  const organ = organById[organId];
  return <><div className="find-prompt"><span>👆</span><div><b>Tap a glowing dot</b><small>{living ? "The moving trails are an illustrated guide that follows the real 3D model." : "Drag the model, then tap a glowing dot to discover a part."}</small></div></div><div className="explore-facts"><span><b>Whole {organ.name.toLowerCase()}</b><small>{organ.function}</small></span>{organ.hotspots.map((point) => <span key={point.id} className={hotspot?.id === point.id ? "active" : ""}><i style={{ background: point.color }} /><b>{point.label}</b><small>{point.detail}</small></span>)}</div></>;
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
    {open && <div className="nori-chat glass-panel"><header><MessageCircle size={15} /><strong>Ask Yaya</strong><button onClick={() => setOpen(false)}><X size={14} /></button></header><p>{text}</p><div className="nori-input"><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about what you see…" onKeyDown={(event) => { if (event.key === "Enter") onAsk(); }} /><button onClick={onAsk} disabled={!question.trim() || asking}>{asking ? "…" : <ArrowRight size={16} />}</button></div><VoiceControl onTranscript={onTranscript} /><small><Mic size={11} /> Voice listens only after a tap.</small></div>}
    <button className="nori-character-button" onClick={() => setOpen(!open)} aria-label="Ask Yaya"><span className="nori-antenna">✦</span><span className="nori-eyes"><i /><i /></span><span className="nori-smile" /></button>
    <b>Yaya</b>
  </div>;
}

function ParentOverlay({ childName, visited, onClose }: { childName: string; visited: OrganId[]; onClose: () => void }) {
  const cards = useMemo(() => visited.map((id) => organById[id]), [visited]);
  return <div className="parent-overlay"><section><header><div><small>Parent-owned learning space</small><h2>{childName}’s biology journey</h2></div><button onClick={onClose}><X size={18} /></button></header><div className="parent-summary-grid"><article><span>{visited.length}</span><b>body worlds explored</b><p>Exploration is recorded as activity, not proof of mastery.</p></article><article><ShieldCheck size={23} /><b>Private by default</b><p>No raw audio, public profile, advertising, or training on child data.</p></article></div><h3>Visited worlds</h3><div className="visited-organs">{cards.map((item) => <span key={item.id}><img src={item.thumbnail} alt="" /><b>{item.name}</b></span>)}</div><div className="parent-note"><FlaskConical size={18} /><p>The Runloop Evolution Forge remains an adult review tool. It cannot publish lessons or code without approval.</p></div></section></div>;
}
