import { loadPages, hasEntry } from "./studio/pages";
function dataURL(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
function cell(value: unknown) {
  const text = String(value ?? "");
  return (
    '"' +
    (/^\s*[=+@-]/.test(text) ? "'" : "") +
    text.replaceAll('"', '""') +
    '"'
  );
}
export async function exportEntries(format: "json" | "csv") {
  const pages = (await loadPages()).filter(hasEntry);
  let content: string;
  if (format === "json") {
    for (const page of pages) {
      const b = page.background;
      if (b?.source instanceof Blob)
        Object.assign(b, { source: await dataURL(b.source) });
    }
    content = JSON.stringify(pages, null, 2);
  } else {
    const fields = [
      "id",
      "created",
      "updated",
      "title",
      "text",
      "kind",
      "mood",
      "pinned",
      "trash",
      "conversation",
    ] as const;
    content =
      "\uFEFF" +
      [
        fields.join(","),
        ...pages.map((p) =>
          fields
            .map((f) =>
              cell(
                f === "conversation"
                  ? JSON.stringify(p.conversation || [])
                  : p[f],
              ),
            )
            .join(","),
        ),
      ].join("\r\n");
  }
  const url = URL.createObjectURL(
    new Blob([content], {
      type: format === "json" ? "application/json" : "text/csv;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "PsychoAI-journal." + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
