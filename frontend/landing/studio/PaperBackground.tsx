import { useEffect, useRef, useState } from "react";
import { Check, ImageUp, Palette, X } from "lucide-react";
import { usePage } from "../model";
import journal from "../journal.webp";
import pen from "../open-book.webp";
import cat from "../found-cat.webp";
import sunset from "./sunset.svg";
import moonrise from "./moonrise.svg";
import type { PaperTheme } from "./pages";
import "./paper-background.css";

const photos = { sunset, moonrise, journal, pen, cat };
type Props = { value?: PaperTheme; apply: (value?: PaperTheme) => void };

function usePhoto(source?: PaperTheme["source"]) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!(source instanceof Blob)) return;
    const local = URL.createObjectURL(source);
    setUrl(local);
    return () => URL.revokeObjectURL(local);
  }, [source]);
  return typeof source === "string" ? photos[source] : source ? url : undefined;
}

export function PaperImage({ value }: { value?: PaperTheme }) {
  const src = usePhoto(value?.source);
  return src ? (
    <img
      aria-hidden="true"
      alt=""
      className="paper-image"
      src={src}
      style={{ opacity: (value?.strength ?? 20) / 100 }}
    />
  ) : null;
}

export function PaperBackground({ value, apply }: Props) {
  const { t } = usePage();
  const [open, setOpen] = useState(false);
  const label = t("خلفية التدوينة", "Entry background");
  return (
    <>
      <button
        className="background-trigger"
        type="button"
        title={label}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Palette size={17} />
        <span>{t("الخلفية", "Background")}</span>
      </button>
      {open && (
        <BackgroundDialog
          value={value}
          apply={apply}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function BackgroundDialog({
  value,
  apply,
  close,
}: Props & { close: () => void }) {
  const { t, lang } = usePage();
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [source, select] = useState(value?.source);
  const [custom, setCustom] = useState(
    value?.source instanceof Blob ? value.source : undefined,
  );
  const [strength, setStrength] = useState(value?.strength ?? 20);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const thumbnail = usePhoto(custom);
  const choice = source ? { source, strength } : undefined;
  const names = {
    sunset: t("الغروب", "Sunset"),
    moonrise: t("ضوء القمر", "Moonlight"),
    journal: t("دفتر", "Notebook"),
    pen: t("حبر", "Ink"),
    cat: t("رفيق", "Companion"),
  };
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  async function upload(image: File) {
    setError("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(image.type) ||
      image.size > 8 * 1024 * 1024
    ) {
      setError(
        t(
          "اختر صورة JPG أو PNG أو WebP حتى ٨ ميجابايت.",
          "Choose a JPG, PNG or WebP image up to 8 MB.",
        ),
      );
      return;
    }
    setBusy(true);
    try {
      const bitmap = await createImageBitmap(image);
      bitmap.close();
      setCustom(image);
      select(image);
    } catch {
      setError(
        t(
          "تعذّر فتح الصورة. جرّب صورة أخرى.",
          "Couldn’t open this image. Try another one.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      className="paper-picker"
      dir={lang === "ar" ? "rtl" : "ltr"}
      ref={dialog}
      onClose={close}
      aria-labelledby="paper-picker-title"
    >
      <div className="picker-heading">
        <strong id="paper-picker-title">
          {t("خلفية التدوينة", "Entry background")}
        </strong>
        <button
          type="button"
          aria-label={t("إغلاق", "Close")}
          onClick={() => dialog.current?.close()}
        >
          <X size={18} />
        </button>
      </div>
      <div className="paper-sample">
        <PaperImage value={choice} />
        <span>{t("لحظة من يومي", "A moment from today")}</span>
        <small>
          {t(
            "هكذا سيبدو النص على هذه الخلفية.",
            "Here’s how your writing will look.",
          )}
        </small>
      </div>
      <div className="paper-swatches">
        {(
          ["plain", "sunset", "moonrise", "journal", "pen", "cat"] as const
        ).map((key) => {
          const item = key === "plain" ? undefined : key;
          return (
            <button
              type="button"
              key={key}
              data-paper={key}
              aria-pressed={source === item}
              disabled={busy}
              onClick={() => {
                select(item);
                setError("");
              }}
            >
              <span>
                {item && <img src={photos[item]} alt="" />}
                {source === item && <Check size={17} />}
              </span>
              {item ? names[item] : t("بدون صورة", "Plain paper")}
            </button>
          );
        })}
      </div>
      <div className="paper-upload">
        {custom && (
          <button
            aria-label={t("صورتي", "My photo")}
            aria-pressed={source === custom}
            onClick={() => {
              select(custom);
              setError("");
            }}
          >
            <img alt="" src={thumbnail} />
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          <ImageUp size={18} />
          {custom
            ? t("تغيير الصورة", "Change photo")
            : t("اختر صورة من جهازك", "Upload your own")}
        </button>
        <input
          hidden
          type="file"
          ref={file}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const image = e.target.files?.[0];
            e.target.value = "";
            if (image) void upload(image);
          }}
        />
      </div>
      {error && (
        <div className="picker-error" role="alert">
          {error}
        </div>
      )}
      <label className="paper-strength">
        {t("وضوح الصورة", "Image intensity")}
        <input
          type="range"
          min={5}
          max={35}
          step={1}
          value={strength}
          disabled={!source}
          onChange={(e) => setStrength(Number(e.target.value))}
        />
        <output>{source ? strength : 0}%</output>
      </label>
      <small>
        {t(
          "لهذه التدوينة فقط. تبقى صورك على هذا الجهاز.",
          "Only for this entry. Your photos stay on this device.",
        )}
      </small>
      <div className="picker-actions">
        <button onClick={() => dialog.current?.close()}>
          {t("إلغاء", "Cancel")}
        </button>
        <button
          disabled={busy}
          onClick={() => {
            apply(choice);
            dialog.current?.close();
          }}
        >
          {t("تطبيق", "Apply")}
        </button>
      </div>
    </dialog>
  );
}
