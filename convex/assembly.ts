// Kept separate from the Convex action so the provider protocol can be tested
// without sending a visitor's voice or requiring a paid API key.
export async function requestTranscript(
  url: string,
  key: string,
  send: typeof fetch = fetch,
  pause = () => new Promise<void>((resolve) => setTimeout(resolve, 2000)),
) {
  const endpoint = "https://api.eu.assemblyai.com/v2/transcript";
  const headers = { authorization: key, "content-type": "application/json" };
  const created = await send(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ audio_url: url, speech_models: ["universal-2"] }),
  });
  if (!created.ok) throw new Error("Could not submit recording");
  const { id } = (await created.json()) as { id?: string };
  if (!id) throw new Error("Missing transcript ID");
  const target = endpoint + "/" + encodeURIComponent(id);
  try {
    for (let i = 0; i < 30; i++) {
      await pause();
      const res = await send(target, { headers });
      if (!res.ok) throw new Error("Transcription unavailable");
      const { status, text } = (await res.json()) as {
        status?: string;
        text?: string;
      };
      if (status === "completed" && text?.trim()) return text.trim();
      if (status !== "processing" && status !== "queued")
        throw new Error("No transcript returned");
    }
    throw new Error("Transcription timed out");
  } finally {
    // Request deletion even when transcription times out. Never log the transcript.
    try {
      const res = await send(target, { method: "DELETE", headers });
      if (!res.ok) console.warn("Transcript deletion was not confirmed.");
    } catch {
      console.warn("Transcript deletion was not confirmed.");
    }
  }
}
