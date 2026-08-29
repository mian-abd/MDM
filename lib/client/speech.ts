let activeAudio: HTMLAudioElement | null = null;
let activeObjectUrl: string | null = null;

function releaseAudio() {
  activeAudio?.pause();
  activeAudio = null;
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = null;
}

function browserSpeak(text: string) {
  if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.92;
  utterance.pitch = 1.03;
  window.speechSynthesis.speak(utterance);
}

export function stopNarration() {
  releaseAudio();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

export async function playNarration(text: string, audienceMode: "child_safe" | "adult_demo" = "child_safe") {
  stopNarration();
  try {
    const response = await fetch("/api/speech/speak", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, audienceMode }),
    });
    if (!response.ok) return browserSpeak(text);

    activeObjectUrl = URL.createObjectURL(await response.blob());
    const audio = new Audio(activeObjectUrl);
    activeAudio = audio;
    audio.addEventListener("ended", releaseAudio, { once: true });
    audio.addEventListener("error", () => {
      releaseAudio();
      browserSpeak(text);
    }, { once: true });
    await audio.play();
  } catch {
    releaseAudio();
    browserSpeak(text);
  }
}
