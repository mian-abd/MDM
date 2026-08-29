"use client";

import { useMachine } from "@xstate/react";
import {
  ArrowRight,
  Brain,
  Check,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  FlaskConical,
  FolderHeart,
  Gauge,
  GitBranch,
  Home,
  LockKeyhole,
  MessageCircleQuestion,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserRound,
  Volume2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrainLab, type BrainRegion } from "@/components/brain-lab";
import { DrawingCanvas } from "@/components/drawing-canvas";
import { VoiceControl } from "@/components/voice-control";
import { lostBrainSignalQuest } from "@/lib/content/lost-brain-signal";
import type { LearnerSkillState } from "@/lib/content/types";
import { demoSkillState } from "@/lib/learning/bkt";
import { questMachine, type QuestPhase } from "@/lib/learning/quest-machine";
import { moderateChildText } from "@/lib/safety/policy";

type AppView = "quest" | "parent" | "forge";
type Evidence = { id: string; title: string; detail: string; tone: "coral" | "gold" | "teal" };

const phaseOrder: QuestPhase[] = ["hook", "elicit", "diagnose", "scaffold", "transfer", "reflect", "complete"];
const phaseLabels: Record<QuestPhase, string> = {
  hook: "Meet Pulse",
  elicit: "Draw the path",
  diagnose: "Choose what happens first",
  scaffold: "Follow the warning",
  transfer: "Try a new system",
  reflect: "Tell what changed",
  complete: "Mystery solved",
};

const tutorCopy: Record<QuestPhase, string> = {
  hook: "Pulse touched something hot. Can you help the warning reach the brain?",
  elicit: "Draw what you think happens. A rough sketch is perfect.",
  diagnose: "Before we explore, tell me which part notices the heat first.",
  scaffold: "Tap the body parts and follow the warning toward the brain.",
  transfer: "Now try the same idea in a rover. We’ll do one part at a time.",
  reflect: "What did you change after exploring the body?",
  complete: "You found the route: skin, nerves, then brain.",
};

const defaultEvidence: Evidence[] = [
  { id: "goal", title: "Mission question", detail: "How does information travel through a connected system?", tone: "gold" },
];

function browserSpeak(text: string) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.94;
  utterance.pitch = 1.02;
  window.speechSynthesis.speak(utterance);
}

async function speak(text: string) {
  try {
    const response = await fetch("/api/speech/speak", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
    if (!response.ok) return browserSpeak(text);
    const url = URL.createObjectURL(await response.blob());
    const audio = new Audio(url);
    audio.addEventListener("ended", () => URL.revokeObjectURL(url), { once: true });
    await audio.play();
  } catch {
    browserSpeak(text);
  }
}

export function LivingAtelier() {
  const [handoffComplete, setHandoffComplete] = useState(false);
  const [childName, setChildName] = useState("Explorer");
  const [parentPin, setParentPin] = useState("");
  const [setupBusy, setSetupBusy] = useState(false);
  const [view, setView] = useState<AppView>("quest");
  const [questState, send] = useMachine(questMachine);
  const phase = questState.value as QuestPhase;
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [learnerId, setLearnerId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [reflection, setReflection] = useState("");
  const [direction, setDirection] = useState<"sensor" | "brain" | null>(null);
  const [testedRegions, setTestedRegions] = useState<BrainRegion[]>([]);
  const [hintIndex, setHintIndex] = useState(-1);
  const [evidence, setEvidence] = useState<Evidence[]>(defaultEvidence);
  const [canvasEvidence, setCanvasEvidence] = useState({ objectCount: 0, labels: [] as string[], relationships: [] as string[] });
  const [transfer, setTransfer] = useState({ sender: "", pathway: "", receiver: "" });
  const [transferCorrect, setTransferCorrect] = useState<boolean | null>(null);
  const [skillState, setSkillState] = useState<LearnerSkillState>(demoSkillState);
  const [caption, setCaption] = useState(tutorCopy.hook);
  const [audioOn, setAudioOn] = useState(false);
  const phaseRef = useRef<QuestPhase>(phase);
  const tutorRequestRef = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
    tutorRequestRef.current += 1;
    setCaption(tutorCopy[phase]);
    if (audioOn) void speak(tutorCopy[phase]);
  }, [phase, audioOn]);

  const currentStep = lostBrainSignalQuest.steps.find((step) => step.phase === phase) ?? lostBrainSignalQuest.steps[0];

  const recordEvent = useCallback(
    (verb: string, object: string, result: Record<string, unknown> = {}) => {
      if (!sessionId) return;
      void fetch(`/api/sessions/${sessionId}/events`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ verb, object, result, questVersion: lostBrainSignalQuest.version }),
      });
    },
    [sessionId]
  );

  const requestTutorDecision = useCallback(
    async (requestPhase: QuestPhase, displayPhase: QuestPhase, transcript: string) => {
      if (!sessionId) return;
      const requestId = ++tutorRequestRef.current;
      try {
        const response = await fetch(`/api/sessions/${sessionId}/turns`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ phase: requestPhase, transcript, canvas: canvasEvidence, sceneActions: testedRegions }),
        });
        if (!response.ok) return;
        const result = (await response.json()) as { move?: { childFacingText?: string } };
        if (requestId === tutorRequestRef.current && phaseRef.current === displayPhase && result.move?.childFacingText) {
          setCaption(result.move.childFacingText);
        }
      } catch {
        // The deterministic copy already on screen is the offline-safe path.
      }
    },
    [canvasEvidence, sessionId, testedRegions]
  );

  const addEvidence = useCallback((card: Evidence) => {
    setEvidence((items) => (items.some((item) => item.id === card.id) ? items : [...items, card]));
  }, []);

  const handleTranscript = useCallback((value: string) => {
    if (phase === "reflect") setReflection(value);
    else setAnswer(value);
  }, [phase]);

  async function completeParentHandoff() {
    if (!childName.trim() || !/^\d{4}$/.test(parentPin)) return;
    setSetupBusy(true);
    try {
      const response = await fetch("/api/sessions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ learnerId: "primary", displayName: childName.trim(), interestPath: "skin", questId: lostBrainSignalQuest.id, questVersion: lostBrainSignalQuest.version }),
      });
      if (response.ok) {
        const data = (await response.json()) as { id: string; learnerId: string };
        setSessionId(data.id);
        setLearnerId(data.learnerId);
      } else {
        setSessionId(`local-${crypto.randomUUID()}`);
        setLearnerId("local-primary");
      }
    } catch {
      setSessionId(`local-${crypto.randomUUID()}`);
      setLearnerId("local-primary");
    } finally {
      setSetupBusy(false);
      setHandoffComplete(true);
    }
  }

  function begin() {
    send({ type: "BEGIN" });
    recordEvent("started", "quest");
  }

  function submitInitialModel() {
    const moderated = moderateChildText(answer);
    if (!moderated.allowed) {
      setCaption(moderated.response);
      return;
    }
    if (!answer.trim() && canvasEvidence.objectCount === 0) {
      setCaption("Add one mark, label, or sentence first. Your model can be unfinished.");
      return;
    }
    addEvidence({
      id: "initial",
      title: "Initial model",
      detail: `${canvasEvidence.objectCount} canvas parts${answer.trim() ? "; explanation captured" : ""}. Not graded yet.`,
      tone: "coral",
    });
    send({ type: "SUBMIT_MODEL" });
    recordEvent("submitted", "initial-model", { canvasObjects: canvasEvidence.objectCount, hasExplanation: Boolean(answer.trim()) });
    void requestTutorDecision("elicit", "diagnose", answer);
  }

  function confirmDirection(value: "sensor" | "brain") {
    setDirection(value);
    addEvidence({
      id: "direction",
      title: "Direction confirmed",
      detail: value === "sensor" ? "The hand sensor sends the first warning." : "You chose the brain; the lab will help test that idea.",
      tone: value === "sensor" ? "teal" : "gold",
    });
    send({ type: "CONFIRM" });
    recordEvent("confirmed", "signal-direction", { choice: value });
    void requestTutorDecision("diagnose", "scaffold", `I confirm that the ${value} sends first in my model.`);
  }

  function testRegion(region: BrainRegion) {
    setTestedRegions((regions) => (regions.includes(region) ? regions : [...regions, region]));
    recordEvent("interacted", `model-region:${region}`);
  }

  function requestHint() {
    const next = Math.min(hintIndex + 1, currentStep.hintLadder.length - 1);
    setHintIndex(next);
    const hint = currentStep.hintLadder[next];
    if (hint) {
      setCaption(`Clue ${hint.level}: ${hint.text}`);
      recordEvent("requested", "hint", { level: hint.level, kind: hint.kind });
    }
  }

  function finishTesting() {
    if (testedRegions.length < 2) {
      setCaption("Test at least two different parts so you can compare evidence.");
      return;
    }
    addEvidence({ id: "test", title: "Model test", detail: `${testedRegions.length} regions compared; signal order observed.`, tone: "teal" });
    send({ type: "TEST_ROUTE" });
    setHintIndex(-1);
    recordEvent("completed", "model-test", { regions: testedRegions });
  }

  async function submitTransfer() {
    if (!sessionId) return;
    let result: { correct: boolean; quality: "strong" | "partial" | "insufficient"; mastery?: Partial<LearnerSkillState> };
    try {
      const response = await fetch(`/api/sessions/${sessionId}/evidence`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "signal-transfer", ...transfer, hintsUsed: hintIndex + 1 }),
      });
      result = response.ok
        ? await response.json() as typeof result
        : { correct: false, quality: "insufficient" };
    } catch {
      const correct = transfer.sender === "wheel-sensor" && transfer.pathway === "wire" && transfer.receiver === "computer-motor";
      result = { correct, quality: correct && hintIndex < 2 ? "strong" : correct ? "partial" : "insufficient" };
    }
    const correct = result.correct;
    setTransferCorrect(correct);
    if (result.mastery) setSkillState((state) => ({ ...state, ...result.mastery }));
    addEvidence({
      id: "transfer",
      title: "Transfer challenge",
      detail: correct ? "Mapped sender → pathway → receiver in a new system." : "Attempt saved; the relationship needs another look.",
      tone: correct ? "teal" : "gold",
    });
    if (correct) {
      send({ type: "SUBMIT_TRANSFER" });
    } else {
      setCaption("One connection does not match the rover story yet. Find what notices the rock first, then follow the message.");
      recordEvent("attempted", "rover-mapping", { complete: true, correct: false });
    }
  }

  function completeQuest() {
    if (!reflection.trim()) {
      setCaption("Finish one sentence about what changed in your thinking—or what evidence supported your first idea.");
      return;
    }
    addEvidence({ id: "reflection", title: "Reflection", detail: "Revision explained with a reason.", tone: "coral" });
    send({ type: "COMPLETE" });
    recordEvent("completed", "quest", { mastery: skillState.probabilityMastery });
  }

  function resetTransfer() {
    setTransfer({ sender: "", pathway: "", receiver: "" });
    setTransferCorrect(null);
  }

  const navigation = [
    { id: "parent" as const, label: "Parent summary", icon: UserRound },
    { id: "forge" as const, label: "Review studio", icon: FlaskConical },
  ];

  function openAdultView(nextView: AppView) {
    if (nextView === "quest") {
      setView(nextView);
      return;
    }
    const supplied = window.prompt("Parent/reviewer PIN");
    if (supplied === parentPin) setView(nextView);
  }

  if (!handoffComplete) {
    return <ParentHandoff childName={childName} setChildName={setChildName} parentPin={parentPin} setParentPin={setParentPin} busy={setupBusy} onContinue={completeParentHandoff} />;
  }

  return (
    <main className="app-shell">
      <header className={view === "quest" ? "child-topbar" : "adult-topbar"}>
        <button className="brand" onClick={() => setView("quest")} aria-label="Open The Living Atelier">
          <span className="brand-mark"><Brain size={22} /></span>
          <span><strong>The Living Atelier</strong><small>{view === "quest" ? "Lost Brain Signal" : "Adult area"}</small></span>
        </button>
        {view === "quest" ? (
          <>
            <div className="child-progress" aria-label={`${phaseLabels[phase]}, step ${Math.min(phaseOrder.indexOf(phase) + 1, 6)} of 6`}>
              {phaseOrder.slice(0, -1).map((step, index) => <span key={step} className={index <= phaseOrder.indexOf(phase) ? "filled" : ""} />)}
            </div>
            <button className="parent-lock" onClick={() => openAdultView("parent")}><LockKeyhole size={15} /><span>Parents</span></button>
          </>
        ) : (
          <nav className="adult-nav" aria-label="Adult views">
            {navigation.map((item) => (
              <button key={item.id} className={view === item.id ? "active" : ""} onClick={() => setView(item.id)}><item.icon size={16} /> {item.label}</button>
            ))}
            <button onClick={() => setView("quest")}><Home size={16} /> Back to story</button>
          </nav>
        )}
      </header>

      {view === "quest" ? (
        <QuestWorkspace
          phase={phase}
          answer={answer}
          setAnswer={setAnswer}
          reflection={reflection}
          setReflection={setReflection}
          direction={direction}
          testedRegions={testedRegions}
          evidence={evidence}
          canvasEvidence={canvasEvidence}
          setCanvasEvidence={setCanvasEvidence}
          transfer={transfer}
          setTransfer={setTransfer}
          transferCorrect={transferCorrect}
          hintIndex={hintIndex}
          currentStep={currentStep}
          caption={caption}
          audioOn={audioOn}
          setAudioOn={setAudioOn}
          onBegin={begin}
          onSubmitInitial={submitInitialModel}
          onConfirmDirection={confirmDirection}
          onTestRegion={testRegion}
          onFinishTesting={finishTesting}
          onRequestHint={requestHint}
          onSubmitTransfer={submitTransfer}
          onResetTransfer={resetTransfer}
          onComplete={completeQuest}
          onTranscript={handleTranscript}
          onReplay={() => void speak(caption)}
          onShowParent={() => openAdultView("parent")}
        />
      ) : view === "parent" ? (
        <ParentDashboard childName={childName} learnerId={learnerId} skillState={skillState} evidence={evidence} sessionId={sessionId ?? "local"} />
      ) : (
        <ForgeDashboard />
      )}
    </main>
  );
}

type QuestWorkspaceProps = {
  phase: QuestPhase;
  answer: string;
  setAnswer: (value: string) => void;
  reflection: string;
  setReflection: (value: string) => void;
  direction: "sensor" | "brain" | null;
  testedRegions: BrainRegion[];
  evidence: Evidence[];
  canvasEvidence: { objectCount: number; labels: string[]; relationships: string[] };
  setCanvasEvidence: (value: { objectCount: number; labels: string[]; relationships: string[] }) => void;
  transfer: { sender: string; pathway: string; receiver: string };
  setTransfer: (value: { sender: string; pathway: string; receiver: string }) => void;
  transferCorrect: boolean | null;
  hintIndex: number;
  currentStep: (typeof lostBrainSignalQuest.steps)[number];
  caption: string;
  audioOn: boolean;
  setAudioOn: (value: boolean) => void;
  onBegin: () => void;
  onSubmitInitial: () => void;
  onConfirmDirection: (value: "sensor" | "brain") => void;
  onTestRegion: (region: BrainRegion) => void;
  onFinishTesting: () => void;
  onRequestHint: () => void;
  onSubmitTransfer: () => void;
  onResetTransfer: () => void;
  onComplete: () => void;
  onTranscript: (value: string) => void;
  onReplay: () => void;
  onShowParent: () => void;
};

function QuestWorkspace(props: QuestWorkspaceProps) {
  return (
    <div className={`child-journey phase-${props.phase}`}>
      <section className="child-stage" aria-live="polite">
        {props.phase === "hook" ? <HookStage onBegin={props.onBegin} />
          : props.phase === "elicit" ? <ElicitStage {...props} />
          : props.phase === "diagnose" ? <DiagnoseStage {...props} />
          : props.phase === "scaffold" ? <ScaffoldStage {...props} />
          : props.phase === "transfer" ? <TransferStage {...props} />
          : props.phase === "reflect" ? <ReflectStage {...props} />
          : <CompleteStage onShowParent={props.onShowParent} />}
      </section>
      {props.phase !== "complete" && (
        <GuideStrip
          caption={props.caption}
          onReplay={props.onReplay}
          audioOn={props.audioOn}
          onToggleAudio={() => props.setAudioOn(!props.audioOn)}
          showVoice={props.phase === "elicit" || props.phase === "reflect"}
          onTranscript={props.onTranscript}
          hintStatus={props.hintIndex >= 0 ? `Clue ${props.hintIndex + 1} of ${props.currentStep.hintLadder.length}` : null}
        />
      )}
    </div>
  );
}

function GuideStrip({ caption, onReplay, audioOn, onToggleAudio, showVoice, onTranscript, hintStatus }: { caption: string; onReplay: () => void; audioOn: boolean; onToggleAudio: () => void; showVoice: boolean; onTranscript: (value: string) => void; hintStatus: string | null }) {
  return (
    <aside className="guide-strip" aria-label="Nova, the AI guide">
      <div className="nova-face" aria-hidden><Sparkles size={18} /></div>
      <div className="guide-message"><strong>Nova</strong><p>{caption}</p>{hintStatus && <small>{hintStatus}</small>}</div>
      <div className="guide-actions">
        <button onClick={onReplay} aria-label="Hear Nova again"><Volume2 size={17} /></button>
        <button onClick={onToggleAudio} className={audioOn ? "on" : ""} aria-label={audioOn ? "Turn automatic voice off" : "Turn automatic voice on"}>{audioOn ? "Voice on" : "Voice off"}</button>
        {showVoice && <VoiceControl onTranscript={onTranscript} />}
      </div>
    </aside>
  );
}

function HookStage({ onBegin }: { onBegin: () => void }) {
  return (
    <div className="story-opening">
      <span className="chapter-label">Story 1 · The hot pan</span>
      <h1>Ouch! Pulse touched something hot.</h1>
      <p>How does the “hot!” warning get from the fingertip to the brain?</p>
      <div className="signal-story-art" role="img" aria-label="A hand touches a hot pan and a dotted signal points toward a brain">
        <div className="hot-pan"><span>♨</span><strong>HOT</strong></div>
        <div className="story-hand">☝️</div>
        <div className="pulse-path"><i /><i /><i /><i /></div>
        <div className="story-brain">🧠</div>
      </div>
      <button className="child-primary" onClick={onBegin}>Show what I think <ArrowRight size={20} /></button>
      <small className="ai-disclosure">Nova is an AI guide. A parent can always help.</small>
    </div>
  );
}

function ChildPrompt({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return <header className="child-prompt"><span>{step}</span><div><h1>{title}</h1><p>{children}</p></div></header>;
}

function ElicitStage(props: QuestWorkspaceProps) {
  return (
    <div className="child-work draw-step">
      <ChildPrompt step="1 of 5" title="Draw the warning’s path">Start at the fingertip. Draw where you think the warning goes next. Arrows can show the direction.</ChildPrompt>
      <DrawingCanvas onEvidence={props.setCanvasEvidence} />
      <div className="simple-response">
        <details>
          <summary>Add words too (optional)</summary>
          <textarea value={props.answer} onChange={(event) => props.setAnswer(event.target.value)} placeholder="I think the warning goes…" aria-label="Explain your drawing in words" />
        </details>
        <button className="child-primary" onClick={props.onSubmitInitial}>I’m done drawing <ChevronRight size={19} /></button>
      </div>
    </div>
  );
}

function DiagnoseStage(props: QuestWorkspaceProps) {
  return (
    <div className="child-work choice-step">
      <ChildPrompt step="2 of 5" title="What notices the heat first?">Choose what you meant in your drawing. We’ll test the idea next.</ChildPrompt>
      <div className="first-choice-grid">
        <button onClick={() => props.onConfirmDirection("sensor")}><span>☝️</span><strong>The skin</strong><small>My fingertip notices the heat first.</small><ChevronRight size={20} /></button>
        <button onClick={() => props.onConfirmDirection("brain")}><span>🧠</span><strong>The brain</strong><small>My brain starts the warning first.</small><ChevronRight size={20} /></button>
      </div>
      <p className="no-trick">This is not a trick question. Exploring is how we check.</p>
    </div>
  );
}

function ScaffoldStage(props: QuestWorkspaceProps) {
  const canFinish = props.testedRegions.length >= 2;
  return (
    <div className="child-work explore-step">
      <ChildPrompt step="3 of 5" title="Follow the warning">Explore the skin and brain. On the brain, tap two glowing stops to see what each one does.</ChildPrompt>
      <BrainLab onTest={props.onTestRegion} initialOrgan="skin" allowedOrgans={["skin", "brain"]} storyMode />
      <div className="simple-footer">
        <div className="found-stops"><span>{Math.min(props.testedRegions.length, 2)} of 2</span><small>brain stops found</small></div>
        <button className="child-secondary" onClick={props.onRequestHint} disabled={props.hintIndex >= props.currentStep.hintLadder.length - 1}><CircleHelp size={18} /> Give me a clue</button>
        <button className="child-primary" onClick={props.onFinishTesting} disabled={!canFinish}>I followed it <ChevronRight size={19} /></button>
      </div>
    </div>
  );
}

function TransferStage(props: QuestWorkspaceProps) {
  const questions = [
    { key: "sender" as const, title: "What notices the rock?", choices: [{ value: "wheel-sensor", label: "Wheel sensor", icon: "◉" }, { value: "wire", label: "Wire", icon: "〰" }, { value: "computer-motor", label: "Computer", icon: "▣" }] },
    { key: "pathway" as const, title: "What carries the message?", choices: [{ value: "computer-motor", label: "Computer", icon: "▣" }, { value: "wire", label: "Wire", icon: "〰" }, { value: "wheel-sensor", label: "Wheel sensor", icon: "◉" }] },
    { key: "receiver" as const, title: "What decides and moves?", choices: [{ value: "wire", label: "Wire", icon: "〰" }, { value: "computer-motor", label: "Computer + motor", icon: "⚙" }, { value: "wheel-sensor", label: "Wheel sensor", icon: "◉" }] },
  ];
  const activeIndex = !props.transfer.sender ? 0 : !props.transfer.pathway ? 1 : !props.transfer.receiver ? 2 : 3;
  const activeQuestion = questions[activeIndex];
  const labels: Record<string, string> = { "wheel-sensor": "Wheel sensor", wire: "Wire", "computer-motor": "Computer + motor" };
  return (
    <div className="child-work rover-step">
      <ChildPrompt step="4 of 5" title="Can a rover use the same idea?">A rover bumps a rock. Build its message path one piece at a time.</ChildPrompt>
      <div className="rover-scene" role="img" aria-label="A small rover reaches a rock"><span>◉━▣━⚙</span><b>🪨</b></div>
      <div className="route-so-far" aria-label="Rover route so far">
        {(["sender", "pathway", "receiver"] as const).map((key, index) => <span key={key} className={props.transfer[key] ? "done" : index === activeIndex ? "now" : ""}>{props.transfer[key] ? labels[props.transfer[key]] : index + 1}{index < 2 && <i>→</i>}</span>)}
      </div>
      {activeQuestion ? (
        <div className="rover-question"><h2>{activeQuestion.title}</h2><div>{activeQuestion.choices.map((choice) => <button key={choice.value} onClick={() => props.setTransfer({ ...props.transfer, [activeQuestion.key]: choice.value })}><span>{choice.icon}</span>{choice.label}</button>)}</div></div>
      ) : <button className="child-primary check-route" onClick={props.onSubmitTransfer}>Check my route <ChevronRight size={19} /></button>}
      {props.transferCorrect === false && <div className="simple-error"><p>Almost. Start with the part that notices the rock.</p><button onClick={props.onResetTransfer}><RotateCcw size={17} /> Try the three steps again</button></div>}
      <button className="text-help" onClick={props.onRequestHint}><CircleHelp size={17} /> Give me a clue</button>
    </div>
  );
}

function ReflectStage(props: QuestWorkspaceProps) {
  return (
    <div className="child-work reflection-step">
      <ChildPrompt step="5 of 5" title="What changed in your drawing idea?">Tell one thing you learned after following the warning.</ChildPrompt>
      <div className="sentence-starters"><button onClick={() => props.setReflection("At first I thought ")}>At first I thought…</button><button onClick={() => props.setReflection("Now I think ")}>Now I think…</button><button onClick={() => props.setReflection("I noticed that ")}>I noticed that…</button></div>
      <textarea value={props.reflection} onChange={(event) => props.setReflection(event.target.value)} placeholder="Now I think the warning…" aria-label="What changed in your thinking" autoFocus />
      <button className="child-primary finish-story" onClick={props.onComplete}>Finish the story <Sparkles size={19} /></button>
    </div>
  );
}

function CompleteStage({ onShowParent }: { onShowParent: () => void }) {
  return (
    <div className="child-complete">
      <div className="completion-star"><Check size={38} /></div>
      <span className="chapter-label">Mystery solved!</span>
      <h1>You found the warning’s route.</h1>
      <div className="answer-route"><span>☝️<b>Skin notices</b></span><i>→</i><span>〰<b>Nerves carry</b></span><i>→</i><span>🧠<b>Brain responds</b></span></div>
      <p>Your first idea helped you know what to test. Scientists do that too.</p>
      <button className="child-primary" onClick={onShowParent}><LockKeyhole size={18} /> Show my parent</button>
    </div>
  );
}

function ParentHandoff({ childName, setChildName, parentPin, setParentPin, busy, onContinue }: { childName: string; setChildName: (value: string) => void; parentPin: string; setParentPin: (value: string) => void; busy: boolean; onContinue: () => void }) {
  const ready = childName.trim().length > 0 && /^\d{4}$/.test(parentPin);
  return (
    <main className="simple-handoff">
      <section className="simple-handoff-card">
        <div className="handoff-logo"><span className="brand-mark"><Brain size={25} /></span><strong>The Living Atelier</strong></div>
        <span className="chapter-label">For a parent · about 30 seconds</span>
        <h1>Set up one private science story.</h1>
        <p>Your child will draw, explore a 3D body model, and explain what changed. Nova is an AI guide and may make mistakes.</p>
        <label><span>Child’s nickname</span><input value={childName} maxLength={28} onChange={(event) => setChildName(event.target.value)} autoComplete="off" /></label>
        <label><span>Create a 4-digit parent PIN</span><input value={parentPin} inputMode="numeric" pattern="[0-9]*" maxLength={4} onChange={(event) => setParentPin(event.target.value.replace(/\D/g, ""))} type="password" autoComplete="new-password" /></label>
        <button className="child-primary" onClick={onContinue} disabled={!ready || busy}>{busy ? "Opening the story…" : "Start Lost Brain Signal"}<ArrowRight size={19} /></button>
        <div className="handoff-privacy"><ShieldCheck size={16} /><span>No always-on microphone. Raw voice and unsaved drawings are not kept.</span></div>
        <small>Research prototype · ages 8–11 · not medical advice</small>
      </section>
    </main>
  );
}

function ParentDashboard({ childName, learnerId, skillState, evidence, sessionId }: { childName: string; learnerId: string | null; skillState: LearnerSkillState; evidence: Evidence[]; sessionId: string }) {
  const [message, setMessage] = useState("");
  async function exportRecord() {
    if (!learnerId) return setMessage("No persistent learner record exists in local fallback mode.");
    const response = await fetch(`/api/parent/learners/${encodeURIComponent(learnerId)}`);
    if (!response.ok) return setMessage("Export is unavailable right now.");
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `living-atelier-${childName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "learner"}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("A structured learning record was exported. It contains no raw audio or canvas image.");
  }
  async function erase() {
    if (!learnerId) return setMessage("No persistent learner record exists in local fallback mode.");
    const response = await fetch(`/api/parent/learners/${encodeURIComponent(learnerId)}`, { method: "DELETE" });
    setMessage(response.ok ? "Prototype learner record deleted." : "Deletion is unavailable in local fallback mode.");
  }
  return (
    <div className="dashboard-page">
      <div className="dashboard-hero"><div><span className="eyebrow">Parent-owned learning record</span><h1>Evidence, not a personality profile.</h1><p>See what was practiced, why the system updated, and when to revisit it. Uncertainty stays visible.</p></div><div className="profile-card"><span>{childName.slice(0, 1).toUpperCase()}</span><div><strong>{childName}</strong><small>Session {sessionId.slice(0, 12)}</small></div></div></div>
      <div className="dashboard-grid">
        <section className="dashboard-card mastery-card"><div className="card-title"><Gauge size={18} /><div><small>Skill evidence</small><h2>Connected signal systems</h2></div></div><div className="mastery-number">{Math.round(skillState.probabilityMastery * 100)}<span>%</span></div><div className="confidence-track"><span style={{ width: `${skillState.probabilityMastery * 100}%` }} /></div><p>{skillState.evidenceCount ? "Updated from a validated transfer response." : "Awaiting a validated transfer response. Engagement alone does not update this skill."}</p><dl><div><dt>Uncertainty</dt><dd>{Math.round(skillState.uncertainty * 100)}%</dd></div><div><dt>Next review</dt><dd>{new Date(skillState.reviewDate).toLocaleDateString()}</dd></div><div><dt>Model</dt><dd>{skillState.modelVersion}</dd></div></dl></section>
        <section className="dashboard-card"><div className="card-title"><FolderHeart size={18} /><div><small>Session summary</small><h2>Lost Brain Signal</h2></div></div><div className="parent-evidence-list">{evidence.map((item) => <div key={item.id}><span className={item.tone} /><div><strong>{item.title}</strong><p>{item.detail}</p></div></div>)}</div></section>
        <section className="dashboard-card privacy-card"><div className="card-title"><ShieldCheck size={18} /><div><small>Data controls</small><h2>Private by default</h2></div></div><ul><li><Check size={15} /> Raw audio is not saved</li><li><Check size={15} /> Unsaved canvas images expire</li><li><Check size={15} /> No ads, social profile, or model training</li><li><Check size={15} /> Portfolio saves require an explicit choice</li></ul><div className="data-actions"><button className="secondary-button" onClick={() => void exportRecord()}>Export record</button><button className="danger-button" onClick={erase}>Delete learner data</button></div>{message && <p className="status-message">{message}</p>}</section>
      </div>
    </div>
  );
}

type Gate = { label: string; state: "pass" | "review" | "blocked"; detail: string };

function ForgeDashboard() {
  const [candidateState, setCandidateState] = useState<"ready" | "running" | "review" | "approved" | "rejected" | "blocked" | "failed">("ready");
  const [candidateId, setCandidateId] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<Record<string, unknown>>({});
  const [timeline, setTimeline] = useState(["CandidateSpec created from aggregate gap: hint level 3 overused for signal pathways."]);
  const gateState = useCallback((key: string): Gate["state"] => evaluation[key] === "pass" ? "pass" : evaluation[key] === "fail" ? "blocked" : "review", [evaluation]);
  const gates: Gate[] = useMemo(() => [
    { label: "Quest schema", state: gateState("schema"), detail: String(evaluation.schema ?? "Awaiting a reproducible execution") },
    { label: "Sources & licenses", state: gateState("sources"), detail: String(evaluation.sources ?? "Awaiting a reproducible execution") },
    { label: "Pedagogy holdout", state: gateState("pedagogyHoldout"), detail: String(evaluation.pedagogyHoldout ?? "Awaiting a reproducible execution") },
    { label: "Accessibility", state: gateState("accessibility"), detail: String(evaluation.accessibility ?? "Awaiting a reproducible execution") },
    { label: "Educator review", state: candidateState === "approved" ? "pass" : "review", detail: candidateState === "approved" ? "Recorded approval" : "Human decision required" },
    { label: "Publication", state: "blocked", detail: "Cannot self-publish" },
  ], [candidateState, evaluation, gateState]);

  useEffect(() => {
    if (!candidateId || candidateState !== "running") return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function poll() {
      try {
        const response = await fetch(`/api/forge/candidates/${candidateId}`);
        if (!response.ok || cancelled) return;
        const result = await response.json() as { status?: string; evaluation?: Record<string, unknown> };
        if (result.evaluation) setEvaluation(result.evaluation);
        if (result.status === "awaiting_review") {
          setCandidateState("review");
          setTimeline((items) => [...items, "Runloop execution passed its fixed checks. An educator decision is now required."]);
          return;
        }
        if (result.status === "failed") {
          setCandidateState("failed");
          setTimeline((items) => [...items, "The Runloop execution failed. The candidate remains unpublished."]);
          return;
        }
        timer = setTimeout(poll, 3000);
      } catch {
        timer = setTimeout(poll, 5000);
      }
    }
    timer = setTimeout(poll, 1500);
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [candidateId, candidateState]);

  async function runForge() {
    setCandidateState("running");
    setTimeline((items) => [...items, "Isolated forge run requested; no child artifacts included."]);
    try {
      const response = await fetch("/api/forge/candidates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ skillId: "systems.signal-pathway", reason: "aggregate-hint-gap" }) });
      const result = (await response.json()) as { id?: string; mode?: string; status?: string; evaluation?: Record<string, unknown> };
      if (result.evaluation) setEvaluation(result.evaluation);
      if (result.id) setCandidateId(result.id);
      if (result.status === "running") {
        setTimeline((items) => [...items, "Runloop accepted the candidate. Typecheck, tests, and the production build are running in an isolated devbox."]);
      } else {
        setCandidateState(result.status === "failed" ? "failed" : "blocked");
        setTimeline((items) => [...items, String(result.evaluation?.note ?? "Remote forge configuration or reviewer authorization is required; no gates were claimed as passed.")]);
      }
    } catch {
      setCandidateState("failed");
      setTimeline((items) => [...items, "The forge request failed. No candidate was approved or published."]);
    }
  }

  async function recordDecision(decision: "approved" | "rejected") {
    if (!candidateId) return;
    const response = await fetch(`/api/forge/candidates/${candidateId}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ decision }) });
    if (response.ok) {
      setCandidateState(decision);
      setTimeline((items) => [...items, `${decision === "approved" ? "Approval" : "Rejection"} recorded by the authenticated reviewer. Publication is still blocked.`]);
    } else {
      setTimeline((items) => [...items, "The review decision was not recorded because reviewer authorization or a passing gate is missing."]);
    }
  }

  return (
    <div className="forge-page">
      <div className="forge-hero"><div><span className="eyebrow">Runloop Forge + Axon</span><h1>Agents may propose. Humans publish.</h1><p>Quest and code candidates run in isolated environments against fixed gates. Raw child conversations, drawings, names, and audio never enter this loop.</p></div><button className="primary-button" onClick={runForge} disabled={candidateState === "running"}>{candidateState === "running" ? "Running gates…" : "Run candidate forge"} <FlaskConical size={18} /></button></div>
      <div className="forge-grid">
        <section className="dashboard-card candidate-card"><div className="card-title"><GitBranch size={18} /><div><small>Candidate release</small><h2>Signal Relay Rescue · v0.2.0</h2></div><span className={`release-state ${candidateState}`}>{candidateState.replace("_", " ")}</span></div><p>A follow-up retrieval quest that applies sender → pathway → receiver to a spacecraft antenna. Generated from aggregate skill gaps only.</p><div className="diff-summary"><span>+ quest pack</span><span>+ 6 benchmark cases</span><span>+ source manifest</span><span>0 production writes</span></div><div className="review-actions"><button className="secondary-button" onClick={() => void recordDecision("rejected")} disabled={candidateState !== "review"}><X size={16} /> Reject</button><button className="primary-button" onClick={() => void recordDecision("approved")} disabled={candidateState !== "review"}><ClipboardCheck size={16} /> Record approval</button></div><small className="publish-note">Approval changes review state only. Publishing remains a separate, authenticated action.</small></section>
        <section className="dashboard-card"><div className="card-title"><ShieldCheck size={18} /><div><small>Release gates</small><h2>Fixed holdout report</h2></div></div><div className="gate-list">{gates.map((gate) => <div key={gate.label}><span className={`gate-icon ${gate.state}`}>{gate.state === "pass" ? <Check size={14} /> : gate.state === "blocked" ? <LockKeyhole size={14} /> : <MessageCircleQuestion size={14} />}</span><div><strong>{gate.label}</strong><small>{gate.detail}</small></div></div>)}</div></section>
        <section className="dashboard-card forge-timeline"><div className="card-title"><FlaskConical size={18} /><div><small>Redacted Axon-style timeline</small><h2>Reproducible run</h2></div></div><ol>{timeline.map((item, index) => <li key={`${item}-${index}`}><span>{String(index + 1).padStart(2, "0")}</span><p>{item}</p></li>)}</ol></section>
      </div>
    </div>
  );
}
