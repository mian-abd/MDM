"use client";

import { Keyboard, LoaderCircle, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type BrowserRecognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};
type RecognitionConstructor = new () => BrowserRecognition;

export function VoiceControl({ onTranscript }: { onTranscript: (value: string) => void }) {
  const recognitionRef = useRef<BrowserRecognition | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [mode, setMode] = useState<"checking" | "runloop" | "browser" | "typed">("checking");
  const [state, setState] = useState<"idle" | "listening" | "transcribing">("idle");

  useEffect(() => {
    let active = true;
    const browserWindow = window as typeof window & { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
    const Constructor = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;
    if (Constructor) {
      const recognition = new Constructor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      recognition.onresult = (event) => onTranscript(Array.from(event.results).map((result) => result[0].transcript).join(" "));
      recognition.onend = () => setState("idle");
      recognition.onerror = () => setState("idle");
      recognitionRef.current = recognition;
    }
    void fetch("/api/inference/status")
      .then(async (response) => await response.json() as { configured?: boolean; ready?: boolean })
      .then((status) => {
        if (!active) return;
        if (status.configured && status.ready && typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices)) setMode("runloop");
        else setMode(Constructor ? "browser" : "typed");
      })
      .catch(() => active && setMode(Constructor ? "browser" : "typed"));
    return () => {
      active = false;
      recognitionRef.current?.stop();
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, [onTranscript]);

  async function toggleRunloop() {
    if (state === "listening") {
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      return;
    }
    if (state !== "idle") return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        setState("transcribing");
        stream.getTracks().forEach((track) => track.stop());
        const audio = new Blob(chunksRef.current, { type: mimeType });
        const form = new FormData();
        form.append("audio", audio, "turn.webm");
        try {
          const response = await fetch("/api/speech/transcribe", { method: "POST", body: form });
          const result = await response.json() as { text?: string };
          if (response.ok && result.text) onTranscript(result.text);
          else if (recognitionRef.current) setMode("browser");
        } catch {
          if (recognitionRef.current) setMode("browser");
        } finally {
          setState("idle");
        }
      };
      recorder.start();
      setState("listening");
    } catch {
      setMode(recognitionRef.current ? "browser" : "typed");
      setState("idle");
    }
  }

  function toggleBrowser() {
    if (!recognitionRef.current) return;
    if (state === "listening") recognitionRef.current.stop();
    else { recognitionRef.current.start(); setState("listening"); }
  }

  const disabled = mode === "checking" || mode === "typed" || state === "transcribing";
  const label = mode === "checking" ? "Checking voice…" : mode === "typed" ? "Type your answer" : state === "transcribing" ? "Turning speech into text…" : state === "listening" ? "Listening — tap to stop" : mode === "runloop" ? "Tap to talk · private turn" : "Tap to talk";
  return (
    <button className={state === "listening" ? "voice-button listening" : "voice-button"} onClick={() => void (mode === "runloop" ? toggleRunloop() : toggleBrowser())} disabled={disabled} title={mode === "typed" ? "Voice is unavailable; type instead" : "Speak one explicit turn"}>
      {state === "transcribing" || mode === "checking" ? <LoaderCircle className="spin" size={18} /> : mode === "typed" ? <Keyboard size={19} /> : state === "listening" ? <Square size={18} /> : <Mic size={19} />}
      <span>{label}</span>
    </button>
  );
}
