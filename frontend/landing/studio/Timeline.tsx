import { useRef, useLayoutEffect, useState, useEffect } from "react";
import {
  History,
  ChevronDown,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { usePage } from "../model";
import { Friend } from "../Play";
import { CoverArt } from "./CoverArt";
import { categories, entryTitle, moods, type Page } from "./pages";

export function Timeline({
  items,
  hasTrash,
  active,
  filter,
  filterBy,
  trash,
  showTrash,
  query,
  search,
  create,
  templates,
  close,
  choose,
  move,
  pin,
}: {
  items: Page[];
  hasTrash: boolean;
  active: string;
  filter: number;
  filterBy: (n: number) => void;
  trash: boolean;
  showTrash: (b: boolean) => void;
  query: string;
  search: (q: string) => void;
  create: () => void;
  templates: () => void;
  close: () => void;
  choose: (p: Page) => void;
  move: (p: Page) => void;
  pin: (p: Page) => void;
}) {
  const { t, lang } = usePage(),
    dir = lang === "ar" ? "rtl" : "ltr";
  const pills = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<Page>(),
    [leaving, leave] = useState<Page[]>();
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => leave(undefined), 280);
    return () => clearTimeout(timer);
  }, [leaving]);
  const ids = items.map((p) => p.id).join();
  useLayoutEffect(() => {
    const row = pills.current!,
      rows = list.current!;
    function position() {
      const pill = row.querySelector<HTMLElement>("[aria-pressed=true]");
      row.style.setProperty("--x", (pill?.offsetLeft ?? 0) + "px");
      row.style.setProperty("--w", (pill?.offsetWidth ?? 0) + "px");
      const item = rows
        .querySelector<HTMLElement>("[aria-current=true]")
        ?.closest<HTMLElement>(".entry-row");
      rows.style.setProperty("--y", (item?.offsetTop ?? 0) + "px");
      rows.style.setProperty("--h", (item?.offsetHeight ?? 0) + "px");
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(row);
    observer.observe(rows);
    row.querySelectorAll("button").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [active, filter, lang, ids, trash, leaving]);
  useEffect(() => {
    const rows = list.current!;
    rows.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260 });
    rows.scrollTop = 0;
  }, [filter, query, trash]);
  useEffect(() => {
    const rows = list.current!,
      item = rows.querySelector<HTMLElement>(
        ".entry-row:has([aria-current=true])",
      );
    if (
      item &&
      (item.offsetTop < rows.scrollTop ||
        item.offsetTop + item.offsetHeight > rows.scrollTop + rows.clientHeight)
    )
      rows.scrollTop = item.offsetTop;
  }, [active, ids, leaving]);
  const historyLabel = t("سجل التدوينات", "Journal history");
  const label = trash
    ? t("استعادة", "Restore")
    : t("نقل للمحذوفات", "Move to trash");
  return (
    <aside className="page-library" dir={dir}>
      <div className="library-title">
        <h1>{t("يومياتي", "My journal")}</h1>
        <CoverArt />
        <button onClick={close} aria-label={t("إغلاق", "Close")}>
          <X size={18} />
        </button>
      </div>
      <div className="library-new">
        <button onClick={create}>
          <Plus size={19} />
          {t("تدوينة جديدة", "New entry")}
        </button>
        <button
          aria-label={t("قوالب", "Templates")}
          title={t("قوالب", "Templates")}
          onClick={templates}
        >
          <ChevronDown size={18} />
        </button>
      </div>
      <label className="find-pages">
        <Search size={17} />
        <input
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder={t("ابحث في يومياتك", "Search your journal")}
        />
      </label>
      <div className="journal-filters" ref={pills}>
        {[t("الكل", "All"), ...categories(t)].map((name, i) => (
          <button
            key={i}
            aria-pressed={!trash && filter === i - 1}
            onClick={() => {
              showTrash(false);
              filterBy(i - 1);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="library-label">
        <b>{trash ? t("المحذوفات", "Trash") : t("تدويناتي", "My entries")}</b>
        <a
          className="journal-history"
          href="/history"
          title={historyLabel}
          aria-label={historyLabel}
        >
          <History size={19} aria-hidden="true" />
        </a>
      </div>
      <div
        className="studio-pages"
        data-removing={!!leaving}
        inert={!!leaving}
        ref={list}
      >
        {!leaving && !items.length && (
          <small>
            {trash
              ? t("لا توجد تدوينات محذوفة", "Trash is empty")
              : t("لا توجد تدوينات هنا بعد", "No entries here yet")}
          </small>
        )}
        {(leaving ?? items).map((p, i) => {
          const pinLabel = p.pinned
            ? t("إلغاء التثبيت", "Unpin")
            : t("تثبيت", "Pin");
          const mood = p.mood;
          return (
            <div
              key={p.id}
              className="entry-row"
              data-leaving={!!leaving && target?.id === p.id}
              style={{ animationDelay: Math.min(i, 10) * 45 + "ms" }}
            >
              <div>
                <div className="page-item" data-active={active === p.id}>
                  <button
                    className="page-open"
                    aria-current={active === p.id}
                    onClick={() => (trash ? move(p) : choose(p))}
                  >
                    <span className="entry-date">
                      {p.pinned && <Pin size={12} />}
                      {new Date(p.created).toLocaleDateString(lang, {
                        day: "numeric",
                        month: "long",
                      })}
                      <span data-mood={mood}>
                        {mood === undefined ? (
                          categories(t)[p.kind ?? 0]
                        ) : (
                          <>
                            <Friend i={mood} />
                            {moods(t)[mood]}
                          </>
                        )}
                      </span>
                    </span>
                    <b dir="auto">{entryTitle(p, lang)}</b>
                    <small dir="auto">
                      {p.text.trim() ||
                        t("اكتب أول سطر…", "Write the first line…")}
                    </small>
                  </button>
                  <div className="entry-actions">
                    {!trash && (
                      <button
                        title={pinLabel}
                        aria-label={pinLabel}
                        onClick={() => pin(p)}
                      >
                        {p.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                      </button>
                    )}
                    <button
                      title={label}
                      aria-label={label}
                      onClick={() => {
                        if (trash) move(p);
                        else {
                          setTarget(p);
                          dialog.current?.showModal();
                        }
                      }}
                    >
                      {trash ? <RotateCcw size={16} /> : <Trash2 size={15} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {(hasTrash || trash) && (
        <button
          className="deleted-entries"
          onClick={() => {
            showTrash(!trash);
            filterBy(-1);
            search("");
          }}
        >
          {trash
            ? t("العودة إلى تدويناتي", "Back to my entries")
            : t("المحذوفات مؤخرًا", "Recently deleted")}
        </button>
      )}
      <dialog ref={dialog} className="studio-dialog" aria-label={label}>
        <strong>
          {t("نقل التدوينة إلى المحذوفات؟", "Move this entry to trash?")}
        </strong>
        <p>{target && entryTitle(target, lang)}</p>
        <div>
          <button onClick={() => dialog.current?.close()}>
            {t("إلغاء", "Cancel")}
          </button>
          <button
            className="studio-primary"
            onClick={() => {
              if (!target) return;
              dialog.current?.close();
              leave(items);
              move(target);
            }}
          >
            {label}
          </button>
        </div>
      </dialog>
    </aside>
  );
}
