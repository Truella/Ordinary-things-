import { useEffect, useRef, useState } from "react";
import { audioError, photoError } from "../convex/validation";

// Resize phone photos locally and strip EXIF (including GPS) before sharing.
export async function preparePhoto(file: File) {
  if (
    !file.type.startsWith("image/") ||
    file.type === "image/svg+xml" ||
    file.size > 30 * 1024 * 1024
  )
    throw new Error("Choose a camera photo up to 30 MB.");
  const img = new Image();
  img.src = URL.createObjectURL(file);
  try {
    await img.decode();
    const scale = Math.min(
      1,
      1920 / Math.max(img.naturalWidth, img.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error();
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.87),
    );
    if (!blob || photoError({ size: blob.size, contentType: blob.type }))
      throw new Error();
    return blob;
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

export function usePreview() {
  const [media, setMedia] = useState<{ blob: Blob; url: string }>();
  function select(blob?: Blob) {
    setMedia(blob && { blob, url: URL.createObjectURL(blob) });
  }
  useEffect(
    () => () => {
      if (media) URL.revokeObjectURL(media.url);
    },
    [media],
  );
  return [media?.blob, media?.url, select] as const;
}

export function useVoice(report: (message: string) => void) {
  const [audio, clipUrl, setAudio] = usePreview();
  const [seconds, setSeconds] = useState<number>();
  const [requesting, setRequesting] = useState(false);
  const active = useRef<MediaRecorder | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const stopHidden = () => {
      if (document.hidden && active.current?.state === "recording")
        active.current.stop();
    };
    document.addEventListener("visibilitychange", stopHidden);
    return () => {
      mounted.current = false;
      document.removeEventListener("visibilitychange", stopHidden);
      active.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  async function record() {
    report("");
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      report(
        "Voice recording needs a supported browser and HTTPS. You can still add a photo.",
      );
      return;
    }
    setRequesting(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current || document.hidden) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mimeType = [
        "audio/mp4",
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
      ].find((t) => MediaRecorder.isTypeSupported(t));
      if (!mimeType) throw new Error();
      const recorder = new MediaRecorder(stream, {
        mimeType,
        audioBitsPerSecond: 96000,
      });
      const chunks: Blob[] = [];
      let failed = false;
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        failed = true;
        recorder.stream.getTracks().forEach((t) => t.stop());
      };
      recorder.onstop = () => {
        clearInterval(timer);
        recorder.stream.getTracks().forEach((t) => t.stop());
        active.current = null;
        if (!mounted.current) return;
        setSeconds(undefined);
        const clip = new Blob(chunks, { type: mimeType.split(";")[0] });
        const invalid = audioError({ size: clip.size, contentType: clip.type });
        if (failed || invalid)
          report("Recording failed. Try again or add a photo.");
        else setAudio(clip);
      };
      recorder.start();
      active.current = recorder;
      setSeconds(0);
      const start = performance.now();
      const timer = window.setInterval(() => {
        const elapsed = Math.floor((performance.now() - start) / 1000);
        if (mounted.current) setSeconds(elapsed);
        if (elapsed >= 60 && recorder.state === "recording") recorder.stop();
      }, 250);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      report(
        "Couldn’t record. Check microphone permission or add a photo instead.",
      );
    } finally {
      setRequesting(false);
    }
  }
  function stop() {
    if (active.current?.state === "recording") active.current.stop();
  }
  return {
    audio,
    clipUrl,
    remove: () => setAudio(undefined),
    record,
    stop,
    seconds,
    requesting,
  };
}
