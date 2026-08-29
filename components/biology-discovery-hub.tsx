"use client";

import { ArrowLeft, ArrowRight, Brain, Check, Dna, HeartPulse, Library, Rotate3D, Sparkles, Wind } from "lucide-react";
import { useMemo, useState } from "react";
import { BrainLab } from "@/components/brain-lab";
import { organById, organCatalog, type OrganId } from "@/lib/anatomy/catalog";
import type { Hotspot } from "@/lib/anatomy/types";

export type BiologyStoryId = "oxygen" | "fuel";

type StoryStep = {
  organId: OrganId;
  eyebrow: string;
  title: string;
  body: string;
};

const STORIES: Record<BiologyStoryId, { title: string; subtitle: string; icon: typeof HeartPulse; steps: StoryStep[] }> = {
  oxygen: {
    title: "Oxygen Relay",
    subtitle: "Lungs and heart work as one delivery team.",
    icon: Wind,
    steps: [
      { organId: "lungs", eyebrow: "Part 1 · Pick up", title: "Oxygen crosses into the blood", body: "Air reaches tiny lung surfaces where oxygen can move into nearby blood." },
      { organId: "heart", eyebrow: "Part 2 · Pump", title: "The heart sends oxygen-rich blood", body: "The left side of the heart pumps that blood into a branching body-wide circuit." },
      { organId: "lungs", eyebrow: "Part 3 · Return", title: "Carbon dioxide comes back", body: "Blood returns carbon dioxide to the lungs so it can leave when we breathe out." },
    ],
  },
  fuel: {
    title: "Fuel Journey",
    subtitle: "Three organs turn food into usable materials.",
    icon: Sparkles,
    steps: [
      { organId: "intestine", eyebrow: "Part 1 · Absorb", title: "Nutrients cross the intestine wall", body: "Folds create a large surface where small nutrient molecules can enter blood and lymph." },
      { organId: "liver", eyebrow: "Part 2 · Sort", title: "The liver receives and processes them", body: "It transforms, stores, and releases materials according to what the body needs." },
      { organId: "pancreas", eyebrow: "Part 3 · Regulate", title: "The pancreas supports two routes", body: "Enzymes travel to the intestine while hormones travel through the blood." },
    ],
  },
};

export function BiologyDiscoveryHub({ initialStory, audienceMode, onBack }: { initialStory?: BiologyStoryId | null; audienceMode: "child_safe" | "adult_demo"; onBack: () => void }) {
  const startingStep = initialStory ? STORIES[initialStory].steps[0] : null;
  const [selected, setSelected] = useState<OrganId>(startingStep?.organId ?? "brain");
  const [activeStory, setActiveStory] = useState<BiologyStoryId | null>(initialStory ?? null);
  const [storyStep, setStoryStep] = useState(0);
  const [hotspot, setHotspot] = useState<Hotspot | null>(null);
  const organ = organById[selected];
  const story = activeStory ? STORIES[activeStory] : null;
  const step = story?.steps[storyStep] ?? null;

  const discoveryPrompt = useMemo(() => {
    if (hotspot) return `You found the ${hotspot.label}. ${hotspot.detail}.`;
    const first = organ.hotspots[0];
    return first ? `Your next move: rotate the model and find the glowing ${first.label}.` : "Rotate the model and notice one structure you want to investigate.";
  }, [hotspot, organ]);

  function chooseOrgan(id: OrganId) {
    setSelected(id);
    setHotspot(null);
    if (!story?.steps.some((item) => item.organId === id)) {
      setActiveStory(null);
      setStoryStep(0);
    }
  }

  function openStory(id: BiologyStoryId) {
    setActiveStory(id);
    setStoryStep(0);
    setSelected(STORIES[id].steps[0].organId);
    setHotspot(null);
  }

  function advanceStory() {
    if (!story) return;
    const next = storyStep + 1;
    if (next >= story.steps.length) {
      setActiveStory(null);
      setStoryStep(0);
      return;
    }
    setStoryStep(next);
    setSelected(story.steps[next].organId);
    setHotspot(null);
  }

  return (
    <main className="biology-hub" style={{ "--hub-accent": organ.accent } as React.CSSProperties}>
      <header className="biology-hub-header">
        <button className="hub-back" onClick={onBack}><ArrowLeft size={17} /><span>Back to Pulse</span></button>
        <div className="hub-title"><span><Dna size={19} /></span><div><strong>The Living Atelier</strong><small>Biology discovery library</small></div></div>
        <div className="hub-unlocked"><Check size={15} /> Quest unlocked</div>
      </header>

      <aside className="biology-library" aria-label="Body worlds">
        <div className="library-heading"><Library size={16} /><div><strong>Your body library</strong><small>Nine models to investigate</small></div></div>
        <div className="organ-library-list">
          {organCatalog.map((item) => (
            <button key={item.id} className={selected === item.id ? "active" : ""} onClick={() => chooseOrgan(item.id)} aria-pressed={selected === item.id}>
              <img src={item.thumbnail} alt="" /><span><b>{item.name}</b><small>{item.system}</small></span>
            </button>
          ))}
        </div>
        <div className="story-world-list">
          <small>Connected-system stories</small>
          {(Object.keys(STORIES) as BiologyStoryId[]).map((id) => {
            const item = STORIES[id];
            return <button key={id} className={activeStory === id ? "active" : ""} onClick={() => openStory(id)}><item.icon size={17} /><span><b>{item.title}</b><small>{item.subtitle}</small></span><ArrowRight size={14} /></button>;
          })}
        </div>
      </aside>

      <section className="biology-model-stage" aria-label={`${organ.name} interactive model`}>
        {selected === "brain" ? (
          <iframe className="hub-brain-frame" src={`/brain-primer/index.html?audience=${audienceMode}`} title="Complete interactive Brain Primer" allow="fullscreen; xr-spatial-tracking" />
        ) : (
          <BrainLab key={selected} initialOrgan={selected} allowedOrgans={[selected]} onHotspot={setHotspot} />
        )}
        {selected !== "brain" && <div className="hub-rotate-coach"><Rotate3D size={15} /> Drag to rotate · tap a glowing marker</div>}
      </section>

      {selected !== "brain" && <aside className="biology-guide" aria-live="polite">
        <div className="biology-guide-top"><div className="nori-orb"><span /><span /><i /></div><div><small>Nori · discovery guide</small><h1>{story ? story.title : organ.name}</h1></div></div>
        {step ? <div className="system-story-step"><span>{step.eyebrow}</span><h2>{step.title}</h2><p>{step.body}</p><div className="story-step-dots">{story!.steps.map((_, index) => <i key={index} className={index <= storyStep ? "active" : ""} />)}</div><button className="quest-primary" onClick={advanceStory}>{storyStep + 1 === story!.steps.length ? "Finish this preview" : "Follow to the next organ"} <ArrowRight size={16} /></button></div>
          : <><p className="biology-guide-copy">{discoveryPrompt}</p>{hotspot && <div className="discovery-evidence"><Check size={15} /><span><b>Evidence card added</b><small>{hotspot.label} · {hotspot.detail}</small></span></div>}<div className="organ-fact"><small>What this organ contributes</small><p>{organ.function}.</p></div></>}
      </aside>}

      {selected === "brain" && <div className="brain-library-note"><Brain size={17} /><span><b>The complete Brain Primer</b><small>Explore structures, layers, systems, and guided journeys.</small></span></div>}
    </main>
  );
}
