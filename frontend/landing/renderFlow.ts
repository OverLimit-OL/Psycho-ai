import mermaid from "@mermaid-js/mermaid-base";
import flowchart from "@mermaid-js/diagram-flowchart";

mermaid.initialize({
  startOnLoad: false,
  securityLevel: "strict",
});
const ready = mermaid.registerPlugins([flowchart]);

export async function renderFlow(source: string) {
  await ready;
  const { svg } = await mermaid.render("reflectionFlow", source);
  // Use an image document so generated SVG never joins the application's DOM.
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
