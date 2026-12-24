import { useEffect, useRef, useState } from "react";

// Only object URLs are exposed to the chat. No recordings enter browser storage.
export function useVoiceNote() {
  const [clip, setClip] = useState("");
  const [phase, setPhase] = useState<
    "idle" | "asking" | "recording" | "stopping" | "denied" | "failed"
  >("idle");
  const [seconds, tick] = useState(0);
  const active = useRef<MediaRecorder | null>(null);
  const generation = useRef(0);
  const urls = useRef(new Set<string>());
  const timer = useRef(0);
  function release() {
    clearInterval(timer.current);
    const recorder = active.current;
    active.current = null;
    if (recorder?.state === "recording") recorder.stop();
    recorder?.stream.getTracks().forEach((track) => track.stop());
  }
  function stop() {
    setPhase("stopping");
    release();
  }
  function discard() {
    generation.current++;
    release();
    URL.revokeObjectURL(clip);
    urls.current.delete(clip);
    setClip("");
    setPhase("idle");
  }
  useEffect(() => {
    const cleanup = () => {
      generation.current++;
      release();
      urls.current.forEach((url) => URL.revokeObjectURL(url));
      urls.current.clear();
    };
    const hide = () => {
      if (document.hidden && active.current) stop();
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", cleanup);
    return () => {
      cleanup();
      window.removeEventListener("pagehide", cleanup);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  async function record() {
    const id = ++generation.current;
    setPhase("asking");
    let stream: MediaStream | undefined;
    try {
      if (!window.MediaRecorder || !navigator.mediaDevices?.getUserMedia)
        throw Error();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== generation.current || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        if (id === generation.current) setPhase("idle");
        return;
      }
      const recorder = new MediaRecorder(stream);
      active.current = recorder;
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        if (id === generation.current) {
          generation.current++;
          release();
          setPhase("failed");
        }
      };
      recorder.onstop = () => {
        if (id !== generation.current) return;
        release();
        if (!chunks.length) {
          setPhase("failed");
          return;
        }
        const url = URL.createObjectURL(
          new Blob(chunks, { type: recorder.mimeType || chunks[0].type }),
        );
        urls.current.add(url);
        setClip(url);
        setPhase("idle");
      };
      recorder.start();
      setPhase("recording");
      tick(0);
      const start = performance.now();
      timer.current = window.setInterval(() => {
        const elapsed = Math.floor((performance.now() - start) / 1000);
        tick(elapsed);
        if (elapsed >= 60) stop();
      }, 250);
    } catch (e) {
      stream?.getTracks().forEach((t) => t.stop());
      if (id !== generation.current) return;
      release();
      setPhase(
        e instanceof DOMException && e.name === "NotAllowedError"
          ? "denied"
          : "failed",
      );
    }
  }
  return {
    record,
    stop,
    discard,
    clip,
    phase,
    seconds,
    clearDraft: () => setClip(""),
    busy: ["asking", "recording", "stopping"].includes(phase),
  };
}
