import { useState, useRef, useEffect } from "react";
import { Camera, Upload, X, Check } from "lucide-react";
import { Avatar, ProfileAvatar } from "./Avatar";
import { usePage } from "./model";
import { moods } from "./studio/pages";
import type { Picture, Change } from "./preferences";

type Props = { picture: Picture; change: Change };

export function PictureSetting({ picture, change }: Props) {
  const { t } = usePage();
  const [open, setOpen] = useState(false);
  return (
    <div className="picture-setting">
      <ProfileAvatar picture={picture} size={88} />
      <button aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Camera size={17} />
        {t("تغيير الصورة", "Change picture")}
      </button>
      {open && (
        <PictureDialog
          picture={picture}
          change={change}
          close={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function PictureDialog({
  picture,
  change,
  close,
}: Props & { close: () => void }) {
  const { t } = usePage();
  const dialog = useRef<HTMLDialogElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [selected, select] = useState(picture);
  const [photo, setPhoto] = useState<ImageBitmap>();
  const [position, move] = useState(50);
  const [busy, wait] = useState(false);
  const [error, fail] = useState<"image" | "storage" | null>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => () => photo?.close(), [photo]);
  function choose(value: Picture) {
    setPhoto(undefined);
    fail(null);
    select(value);
  }
  async function upload(image: File) {
    fail(null);
    wait(true);
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(image.type) ||
        image.size > 10 * 1024 * 1024
      )
        throw Error();
      const bitmap = await createImageBitmap(image);
      if (!dialog.current?.open) {
        bitmap.close();
        return;
      }
      setPhoto(bitmap);
      move(50);
    } catch {
      fail("image");
    } finally {
      wait(false);
    }
  }
  // Only encode the visible square, leaving metadata and the full file out of storage.
  const preview = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!photo) return;
    const size = Math.min(photo.width, photo.height);
    const x = ((photo.width - size) * position) / 100;
    const y = ((photo.height - size) * position) / 100;
    const ctx = preview.current!.getContext("2d")!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.drawImage(photo, x, y, size, size, 0, 0, 256, 256);
  }, [photo, position]);
  function save() {
    const next = photo
      ? preview.current!.toDataURL("image/webp", 0.9)
      : selected;
    if (change({ picture: next })) close();
    else fail("storage");
  }
  return (
    <dialog
      className="picture-dialog"
      ref={dialog}
      onCancel={close}
      aria-labelledby="picture-title"
    >
      <div className="picture-heading">
        <h2 id="picture-title">{t("الصورة الشخصية", "Profile picture")}</h2>
        <button aria-label={t("إغلاق", "Close")} onClick={close}>
          <X size={18} />
        </button>
      </div>
      <div className="picture-preview">
        {photo ? (
          <canvas
            width={256}
            height={256}
            ref={preview}
            aria-label={t("معاينة الصورة", "Photo preview")}
          />
        ) : (
          <Avatar picture={selected} />
        )}
      </div>
      {photo && photo.width !== photo.height && (
        <label className="picture-crop">
          {photo.width > photo.height
            ? t("تحريك الإطار أفقيًا", "Move crop left or right")
            : t("تحريك الإطار رأسيًا", "Move crop up or down")}
          <input
            dir="ltr"
            type="range"
            value={position}
            onChange={(e) => move(+e.target.value)}
          />
        </label>
      )}
      <div className="picture-actions">
        <input
          hidden
          type="file"
          ref={file}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const image = e.target.files?.[0];
            e.target.value = "";
            if (image) upload(image);
          }}
        />
        <button disabled={busy} onClick={() => file.current?.click()}>
          <Upload size={16} />
          {busy
            ? t("جارٍ التحضير…", "Preparing…")
            : t("رفع صورة", "Upload photo")}
        </button>
        {(photo || selected != null) && (
          <button disabled={busy} onClick={() => choose(null)}>
            {t("استخدام الأحرف الأولى", "Use initials")}
          </button>
        )}
      </div>
      <small>
        {t(
          "حتى 10 م.ب. تُحفظ الصورة في هذا المتصفح فقط.",
          "Up to 10 MB. Saved in this browser only.",
        )}
      </small>
      {error && (
        <small role="alert">
          {error === "image"
            ? t(
                "اختر صورة JPG أو PNG أو WebP صالحة بحجم لا يتجاوز 10 م.ب.",
                "Choose a valid JPG, PNG or WebP up to 10 MB.",
              )
            : t(
                "تعذّر حفظ الصورة في المتصفح.",
                "Couldn’t save your picture in this browser.",
              )}
        </small>
      )}
      <div
        className="picture-options"
        role="group"
        aria-label={t("شخصيات PsychoAI", "PsychoAI characters")}
      >
        {[...moods(t), t("القارئ", "Reader")].map((name, i) => (
          <button
            key={i}
            aria-label={name}
            aria-pressed={!photo && selected === i}
            disabled={busy}
            onClick={() => choose(i)}
          >
            <Avatar picture={i} />
            {!photo && selected === i && <Check size={16} />}
          </button>
        ))}
      </div>
      <div className="picture-actions">
        <button
          className="primary"
          disabled={busy || (!photo && selected === picture)}
          onClick={save}
        >
          {t("حفظ الصورة", "Save picture")}
        </button>
        <button onClick={close}>{t("إلغاء", "Cancel")}</button>
      </div>
    </dialog>
  );
}
