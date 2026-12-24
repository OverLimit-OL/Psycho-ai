import { scoped } from "../accountScope";
import { SoundButton } from "../NatureSounds";
import { useEffect, useState, useRef, useImperativeHandle } from "react";
import {
  Check,
  CloudOff,
  FileText,
  Maximize2,
  Minimize2,
  PanelLeft,
  X,
  Notebook,
  Heart,
  Mail,
  ListChecks,
} from "lucide-react";
import { usePage } from "../model";
import { Timeline } from "./Timeline";
import { readPrompt } from "../moodPrompts";
import {
  hasEntry,
  loadPages,
  newPage,
  savePage,
  templates,
  type Page,
} from "./pages";
import Paper from "./Paper";

const narrow = matchMedia("(max-width:940px)");
export type StudioHandle = {
  hasPending: () => boolean;
  newEntry: () => void;
  showTimeline: () => void;
};
export default function Studio({ ref }: { ref: React.Ref<StudioHandle> }) {
  const { t, lang } = usePage();
  const en = lang === "en";
  const dir = en ? "ltr" : "rtl";
  const [pages, setPages] = useState<Page[]>([]);
  const [draft, setDraft] = useState<Page>();
  const [active, select] = useState("");
  const [query, search] = useState("");
  const [filter, filterBy] = useState(-1);
  const [trash, showTrash] = useState(false);
  const [library, open] = useState(!narrow.matches);
  const [toolbarHost, setToolbarHost] = useState<HTMLDivElement | null>(null);
  const [focus, expand] = useState(false);
  const [saving, setSaving] = useState<"ready" | "saving" | "saved" | "failed">(
    "ready",
  );
  const pending = useRef(new Map<string, Page>());
  const [failed, setFailed] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const page = draft ?? pages.find((p) => p.id === active);
  const current = useRef<Page | undefined>(undefined);
  useImperativeHandle(ref, () => ({
    hasPending: () => pending.current.size > 0,
    newEntry: () => {
      if (page) create();
    },
    showTimeline: () => open(true),
  }));
  useEffect(() => {
    const resize = () => open(!narrow.matches);
    function keys(e: KeyboardEvent) {
      if (
        e.key === "Escape" &&
        !document.querySelector("dialog[open], .insights[data-open=true]")
      ) {
        if (narrow.matches) open(false);
        expand(false);
      }
    }
    function exit(e: BeforeUnloadEvent) {
      if (pending.current.size) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    document.addEventListener("keydown", keys);
    narrow.addEventListener("change", resize);
    window.addEventListener("beforeunload", exit);
    return () => {
      document.removeEventListener("keydown", keys);
      narrow.removeEventListener("change", resize);
      window.removeEventListener("beforeunload", exit);
    };
  }, []);
  const savedTimer = useRef<number>(0);
  useEffect(() => () => clearTimeout(savedTimer.current), []);
  function persist(p: Page) {
    clearTimeout(savedTimer.current);
    pending.current.set(p.id, p);
    setSaving("saving");
    savePage(p)
      .then(() => {
        if (pending.current.get(p.id) === p) pending.current.delete(p.id);
        if (!pending.current.size)
          savedTimer.current = window.setTimeout(() => setSaving("saved"), 320);
        else if (
          [...pending.current.values()].some((entry) =>
            errors.current.has(entry),
          )
        )
          setSaving("failed");
      })
      .catch(() => {
        errors.current.add(p);
        if (pending.current.get(p.id) === p) setSaving("failed");
      });
  }
  const errors = useRef(new WeakSet<Page>());
  function put(p: Page) {
    setPages((old) => [p, ...old.filter((n) => n.id !== p.id)]);
    persist(p);
  }
  function activate(p: Page, blank = false) {
    setDraft(blank ? p : undefined);
    current.current = p;
    select(p.id);
    try {
      sessionStorage.setItem(scoped("studio.active"), p.id);
    } catch {}
  }
  function start(p: Page) {
    const blank = !hasEntry(p);
    activate(p, blank);
    if (!blank) put(p);
  }
  function create(template = 0) {
    const p = newPage(t, Math.max(0, filter), template);

    if (filter >= 0 && filter !== p.kind) filterBy(-1);
    start(p);
    search("");
    showTrash(false);
    modal.current?.close();
    if (narrow.matches) open(false);
  }
  useEffect(() => {
    let alive = true;
    loadPages()
      .then((rows) => {
        if (!alive) return;
        // Ignore old blank placeholders without deleting any stored records.
        rows = rows.filter((p) => p.trash || hasEntry(p));
        rows.sort((a, b) => b.updated - a.updated);
        let last = "";
        try {
          last = sessionStorage.getItem(scoped("studio.active")) || "";
        } catch {}
        const prompt = readPrompt(location.hash);
        const params = new URLSearchParams(location.search);
        const requested = params.get("entry");
        const template = Number(params.get("template"));
        if (requested) {
          last = requested;
          history.replaceState(null, "", location.pathname);
        }
        const previous = rows.find((p) => !p.trash && (!last || p.id === last));
        setPages(rows);
        if (
          !requested &&
          params.has("new") &&
          Number.isInteger(template) &&
          template > 0 &&
          templates(t)[template]
        ) {
          const guided = newPage(t, 0, template);
          guided.prompt = undefined;
          const locale = lang === "ar" ? "ar-EG" : "en";
          const dates = new Intl.DateTimeFormat(locale, {
            dateStyle: "medium",
          });
          if (template === 7) {
            const memory = rows.find(
              (row) => !row.trash && row.id === params.get("memory"),
            );
            if (memory)
              guided.title +=
                " · " + (memory.title.trim() || dates.format(memory.created));
          } else if (template === 5 || template === 6) {
            const from = Date.parse(params.get("from") + "T12:00:00");
            const to = Date.parse(params.get("to") + "T12:00:00");
            if (Number.isFinite(from) && Number.isFinite(to) && from <= to)
              guided.title +=
                " · " + dates.formatRange(new Date(from), new Date(to));
          }
          guided.title = guided.title.slice(0, 180);
          activate(guided, true);
          history.replaceState(null, "", location.pathname);
          return;
        }
        if (
          !prompt &&
          previous &&
          !new URLSearchParams(location.search).has("new")
        ) {
          activate(previous);
          return;
        }
        const p = newPage(t);
        if (prompt) {
          p.prompt = prompt;
          if (prompt.mood < 5) p.mood = prompt.mood;
        }
        start(p);
        history.replaceState(null, "", location.pathname);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  function patch(changes: Partial<Page>) {
    if (!current.current || current.current.id !== active) return;
    const p = { ...current.current, ...changes, updated: Date.now() };
    if (
      (p.text !== current.current.text && p.text.trim()) ||
      (p.title !== current.current.title && p.title.trim())
    ) {
      const previous = current.current;
      const last =
        previous.writtenAt ??
        (previous.text.trim() || previous.title.trim() ? previous.created : 0);
      if (
        last &&
        new Date(last).toDateString() !== new Date(p.updated).toDateString()
      ) {
        p.priorWritingDays = [...(previous.priorWritingDays ?? []), last];
      }
      p.writtenAt = p.updated;
    }
    current.current = p;
    if (draft) {
      if (!hasEntry(p)) {
        setDraft(p);
        return;
      }
      setDraft(undefined);
    }
    put(p);
  }
  function move(item: Page) {
    const p = { ...item, trash: !item.trash };
    put(p);
    if (item.id === active) {
      const next = pages.find(
        (n) => !n.trash && n.id !== active && hasEntry(n),
      );
      if (next) activate(next);
      else create();
    }
    if (!p.trash) {
      showTrash(false);
      search("");
      filterBy(-1);
      activate(p);
    }
  }
  const visible = pages
    .filter(
      (p) =>
        p.trash === trash &&
        (trash || hasEntry(p)) &&
        (filter < 0 || (p.kind ?? 0) === filter) &&
        (p.title + " " + p.text)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort(
      (a, b) => Number(b.pinned) - Number(a.pinned) || b.created - a.created,
    );
  const saved =
    saving === "failed"
      ? t("تعذّر الحفظ. حاول مجددًا", "Save failed. Retry")
      : saving === "saving"
        ? t("جاري الحفظ…", "Saving…")
        : t("محفوظ على هذا الجهاز", "Saved to your journal");
  const focusLabel = focus
    ? t("إنهاء التركيز", "Exit focus")
    : t("وضع التركيز", "Focus mode");
  return (
    <div className={"studio" + (focus ? " focused" : "")} dir="ltr">
      {failed ? (
        <div role="alert">
          {t(
            "تعذّر فتح التخزين المحلي. اسمح للموقع بحفظ البيانات ثم أعد التحميل.",
            "Browser storage is unavailable. Allow site storage and reload.",
          )}
        </div>
      ) : (
        page && (
          <main className="studio-layout" data-open={library && !focus}>
            <button
              className="library-shade"
              tabIndex={-1}
              aria-label={t("إغلاق", "Close")}
              onClick={() => open(false)}
            />
            <div className="timeline-shell" inert={!library || focus}>
              <Timeline
                items={visible}
                hasTrash={pages.some((p) => p.trash)}
                active={active}
                filter={filter}
                filterBy={filterBy}
                trash={trash}
                showTrash={showTrash}
                query={query}
                search={search}
                create={() => create()}
                templates={() => modal.current?.showModal()}
                close={() => open(false)}
                choose={(item) => {
                  activate(item);
                  if (narrow.matches) open(false);
                }}
                move={move}
                pin={(item) => {
                  const p = { ...item, pinned: !item.pinned };
                  if (item.id === active) current.current = p;
                  put(p);
                }}
              />
            </div>
            <div className="journal-canvas">
              <div className="studio-controls">
                <div>
                  {focus ? (
                    <SoundButton />
                  ) : (
                    <button
                      className="library-toggle"
                      aria-label={t("يومياتي", "My journal")}
                      aria-expanded={library}
                      onClick={() => open(!library)}
                    >
                      <PanelLeft size={19} />
                    </button>
                  )}
                </div>
                <div className="format-slot" ref={setToolbarHost} />
                <button
                  className="save-state"
                  dir={dir}
                  style={
                    draft && saving !== "failed"
                      ? { visibility: "hidden" }
                      : undefined
                  }
                  data-save={draft && saving !== "failed" ? "draft" : saving}
                  aria-label={saved}
                  title={
                    saving === "saved" || saving === "ready"
                      ? t("محفوظ على هذا الجهاز", "Saved on this device")
                      : saved
                  }
                  disabled={saving !== "failed"}
                  onClick={() => pending.current.forEach(persist)}
                >
                  {saving === "failed" ? (
                    <CloudOff size={17} />
                  ) : saving === "saving" ? (
                    <i />
                  ) : (
                    <Check key={saving} size={16} strokeWidth={2.6} />
                  )}
                  <span>
                    {saving === "failed"
                      ? t("أعد المحاولة", "Retry")
                      : saving === "saving"
                        ? t("جارٍ الحفظ", "Saving")
                        : t("محفوظ", "Saved")}
                  </span>
                </button>
                <span role="status" dir={dir}>
                  {draft && saving !== "failed" ? "" : saved}
                </span>
                <div>
                  <button
                    className="focus-toggle"
                    title={focusLabel}
                    aria-label={focusLabel}
                    aria-pressed={focus}
                    onClick={() => expand(!focus)}
                  >
                    {focus ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                  </button>
                </div>
              </div>
              <Paper
                key={page.id}
                page={page}
                en={en}
                t={t}
                patch={patch}
                toolbarHost={toolbarHost}
                focus={focus}
              />
            </div>
          </main>
        )
      )}
      <dialog ref={modal} className="studio-dialog" dir={dir}>
        <div>
          <strong>{t("اختر قالبًا", "Choose a template")}</strong>
          <button
            onClick={() => modal.current?.close()}
            aria-label={t("إغلاق", "Close")}
          >
            <X size={18} />
          </button>
        </div>
        <a className="browse-templates" href="/templates">
          <Notebook size={18} />
          {t("تصفّح قوالب الكتابة", "Browse writing templates")}
        </a>
        {templates(t)
          .slice(0, 5)
          .map(({ name }, i) => {
            const Icon = [FileText, Notebook, Heart, Mail, ListChecks][i];
            return (
              <button key={i} onClick={() => create(i)}>
                <Icon size={19} />
                {name}
              </button>
            );
          })}
      </dialog>
    </div>
  );
}
