import { Workflow, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePage } from "./model";

const grammar =
  /^flowchart TD\nA\["[\p{L}\p{N}\p{M}_ .,،؛؟!?…'’\-]{1,48}"\] --> B\["[\p{L}\p{N}\p{M}_ .,،؛؟!?…'’\-]{1,48}"\](?:\nB --> C\["[\p{L}\p{N}\p{M}_ .,،؛؟!?…'’\-]{1,48}"\])?$/u;

export function ReflectionFlow({ source }: { source?: string }) {
  const { t } = usePage();
  const [image, setImage] = useState("");
  const safe = source && grammar.test(source) ? source : "";
  useEffect(() => {
    let active = true;
    if (!safe) {
      setImage("");
      return;
    }
    import("./renderFlow")
      .then(({ renderFlow }) => renderFlow(safe))
      .then((url) => {
        if (active) setImage(url);
      })
      .catch(() => {
        if (active) setImage("");
      });
    return () => {
      active = false;
    };
  }, [safe]);
  if (!safe) return null;
  const labels = Array.from(
    safe.matchAll(/"([^"]+)"/g),
    (match) => match[1],
  ).join(" → ");
  return (
    <figure className="reflection-flow">
      <figcaption>
        {t("من اللحظة إلى الخطوة التالية", "From this moment to a next step")}
      </figcaption>
      {image ? (
        <img alt={labels} src={image} onError={() => setImage("")} />
      ) : (
        <p dir="auto">{labels}</p>
      )}
    </figure>
  );
}

// Keep the viewer mounted as a streaming reply becomes a completed turn.
export function useChatDiagram(turns: { mermaid?: string }[], draft?: string) {
  const { t, lang } = usePage();
  const [selected, select] = useState<number>();
  const modal = useRef<HTMLDialogElement>(null);
  const sourceAt = (i: number) => {
    const value = i === turns.length ? draft : turns[i]?.mermaid;
    return value && grammar.test(value) ? value : undefined;
  };
  const source = selected === undefined ? undefined : sourceAt(selected);
  useEffect(() => {
    if (source && !modal.current?.open) modal.current?.showModal();
    if (!source) modal.current?.close();
  }, [source]);
  return {
    button: (i: number) =>
      sourceAt(i) ? (
        <button
          type="button"
          className="show-flow"
          aria-haspopup="dialog"
          onClick={() => select(i)}
        >
          <Workflow size={16} />
          {t("عرض المخطط", "View diagram")}
        </button>
      ) : null,
    dialog: (
      <dialog
        className="chat-diagram"
        ref={modal}
        dir={lang === "ar" ? "rtl" : "ltr"}
        aria-label={t("مخطط المحادثة", "Conversation diagram")}
        onClose={() => select(undefined)}
      >
        <button
          type="button"
          aria-label={t("إغلاق", "Close")}
          onClick={() => modal.current?.close()}
        >
          <X size={19} />
        </button>
        {source && <ReflectionFlow source={source} />}
      </dialog>
    ),
  };
}
