import type { Reflection } from "./model";

export type Preview = { provider: string; advice: string; mermaid: string };
type Event =
  | { type: "start"; provider: string }
  | { type: "preview"; advice: string; mermaid: string }
  | { type: "complete"; result: Reflection }
  | { type: "error"; error: string };

export async function readReflection(
  response: Response,
  update: (draft: Preview) => void,
  sync: (remaining: number) => void,
  inspect?: (line: string) => void,
) {
  if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
    const body = await response.text();
    inspect?.(body);
    return JSON.parse(body) as Reflection;
  }
  if (!response.body) throw new Error("Missing stream");
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "",
    provider = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) throw new Error("Incomplete reflection");
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop()!;
      for (const line of lines) {
        if (!line.trim()) continue;
        const event: Event & { remaining: number } = JSON.parse(line);
        inspect?.(line);
        if (event.type !== "preview") sync(event.remaining);
        if (event.type === "start") {
          provider = event.provider;
          update({ provider, advice: "", mermaid: "" });
        } else if (event.type === "preview") {
          update({ provider, advice: event.advice, mermaid: event.mermaid });
        } else if (event.type === "complete") return event.result;
        else throw new Error(event.error);
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}
