import { test } from "node:test";
import assert from "node:assert/strict";
import { requestTranscript } from "../convex/assembly.ts";

for (const result of ["completed", "error", "timeout"]) {
  test("AssemblyAI adapter requests cleanup on " + result, async () => {
    const calls = [];
    const send = async (url, options) => {
      calls.push(options.method ?? "GET");
      assert.equal(options.headers.authorization, "mock");
      assert.ok(url.startsWith("https://api.eu.assemblyai.com/v2/transcript"));
      if (options.method === "POST") {
        assert.equal(
          JSON.parse(options.body).audio_url,
          "https://example.invalid/clip",
        );
        return Response.json({ id: "test" });
      }
      if (options.method === "DELETE") return Response.json({});
      return Response.json({
        status:
          result === "timeout" || calls.length === 2 ? "processing" : result,
        text: " Memory ",
      });
    };
    const task = requestTranscript(
      "https://example.invalid/clip",
      "mock",
      send,
      async () => {},
    );
    if (result === "completed") assert.equal(await task, "Memory");
    else await assert.rejects(task);
    assert.equal(calls.at(-1), "DELETE");
  });
}
