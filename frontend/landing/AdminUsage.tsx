import { useRef, useState } from "react";
import {
  ArrowRight,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { SharedUsage, Token, usePage } from "./model";

type Provider = SharedUsage["providers"][number];
function KeyControls({
  provider,
  canSave,
}: {
  provider: Provider;
  canSave: boolean;
}) {
  const { t } = usePage();
  const { name, paused, managed, configured, locked } = provider;
  const dialog = useRef<HTMLDialogElement>(null);
  const [action, setAction] = useState("save");
  const actions: Record<string, string> = {
    save: managed
      ? t("استبدال المفتاح", "Replace key")
      : t("إضافة مفتاح", "Add key"),
    pause: t("إيقاف مؤقت", "Pause"),
    resume: t("تفعيل", "Enable"),
    remove: t("إزالة", "Remove"),
  };
  function open(next: string) {
    setAction(next);
    dialog.current?.showModal();
  }
  return (
    <div className="key-controls">
      {configured && (
        <button onClick={() => open(paused ? "resume" : "pause")}>
          {actions[paused ? "resume" : "pause"]}
        </button>
      )}
      {managed && (
        <button className="danger" onClick={() => open("remove")}>
          {actions.remove}
        </button>
      )}
      {canSave && (
        <button className="key-add" onClick={() => open("save")}>
          {managed ? <KeyRound size={16} /> : <Plus size={16} />}
          {actions.save}
        </button>
      )}
      <dialog
        ref={dialog}
        aria-label={name}
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <form
          className="stack"
          action="/admin-keys"
          method="post"
          autoComplete="off"
        >
          <Token />
          <input type="hidden" name="provider" value={name} />
          <input type="hidden" name="action" value={action} />
          <h2>
            {actions[action]} · {name}
          </h2>
          {action === "save" ? (
            <>
              <small>
                {t(
                  "سيُستخدم المفتاح مباشرة للطلبات المشتركة. استخدم مفتاحًا بخطة مجانية فقط. تحقق من حدود الفوترة لدى المزوّد.",
                  "Saving enables this key for shared requests. Use a free-tier key and check billing limits with the provider.",
                )}
              </small>
              {locked && (
                <small className="danger">
                  {t(
                    "سيحل هذا المفتاح محل المفتاح المقفل.",
                    "This will overwrite the locked key.",
                  )}
                </small>
              )}
              <label>
                {t("مفتاح الخدمة", "API key")}
                <input
                  type="password"
                  name="key"
                  dir="ltr"
                  minLength={10}
                  maxLength={256}
                  autoComplete="new-password"
                  required
                />
              </label>
            </>
          ) : (
            <small>
              {action === "remove"
                ? t(
                    "سيُحذف المفتاح المحفوظ ويتوقف استخدام المزوّد. لن يُلغى المفتاح لدى المزوّد.",
                    "This deletes the saved key and stops this provider. The provider will not revoke the key.",
                  )
                : paused
                  ? t(
                      "ستُرسل الطلبات المشتركة إلى هذا المزوّد عند الحاجة.",
                      "Shared requests can use this provider again.",
                    )
                  : t(
                      "سيتم تخطي هذا المزوّد دون حذف مفتاحه.",
                      "New shared requests will skip this provider. The key stays saved.",
                    )}
            </small>
          )}
          <label>
            {t("كلمة مرور المشرف", "Admin password")}
            <input
              type="password"
              dir="ltr"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          <div className="key-actions">
            <button type="button" onClick={() => dialog.current?.close()}>
              {t("إلغاء", "Cancel")}
            </button>
            <button className="start">
              {action === "save"
                ? t("حفظ وتفعيل", "Save and enable")
                : actions[action]}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

export function Usage({
  ai,
  manage = false,
}: {
  ai: SharedUsage;
  manage?: boolean;
}) {
  const { t, lang } = usePage();
  const [period, setPeriod] = useState(1);
  const [selected, setSelected] = useState("");
  const days = ai.days.slice(-period);
  const rows = ai.usage.filter((row) => days.includes(row.day));
  const data = rows.filter((row) => !selected || row.provider === selected);
  const sum = (field: "completed" | "failed" | "interrupted") =>
    data.reduce((n, row) => n + row[field], 0);
  const attempts = (items: SharedUsage["usage"]) =>
    items.reduce((n, r) => n + r.completed + r.failed + r.interrupted, 0);
  const bars = ai.days.map((day) =>
    attempts(
      ai.usage.filter(
        (row) => row.day === day && (!selected || selected === row.provider),
      ),
    ),
  );
  const max = Math.max(1, ...bars);
  const label = t("المفاتيح والاستخدام", "Keys & usage");
  const format = new Intl.DateTimeFormat(lang, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return (
    <>
      {manage && (
        <div className="usage-title">
          <h1>{label}</h1>
          <a href="/admin-keys" aria-label={t("تحديث", "Refresh")}>
            <RefreshCw size={19} />
          </a>
        </div>
      )}
      <section className="usage-panel">
        <div className="usage-head">
          <h2>{t("الاستخدام المشترك", "Shared usage")}</h2>
          {manage ? (
            <select
              aria-label={t("المزوّد", "Provider")}
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
            >
              <option value="">{t("كل المزوّدين", "All providers")}</option>
              {ai.providers.map((p) => (
                <option key={p.name}>{p.name}</option>
              ))}
            </select>
          ) : (
            <a href="/admin-keys">
              {label}
              <ArrowRight size={17} />
            </a>
          )}
          <div className="usage-period">
            {[1, 7].map((n) => (
              <button
                key={n}
                aria-pressed={period === n}
                onClick={() => setPeriod(n)}
              >
                {n === 1 ? t("اليوم", "Today") : t("آخر ٧ أيام", "Last 7 days")}
              </button>
            ))}
          </div>
        </div>
        <div className="usage-totals">
          {[
            [t("المحاولات", "Attempts"), attempts(data)],
            [t("مكتملة", "Completed"), sum("completed")],
            [t("فشلت", "Failed"), sum("failed")],
            [t("انقطعت", "Interrupted"), sum("interrupted")],
          ].map(([title, value]) => (
            <div key={title}>
              <strong>{value}</strong>
              {title}
            </div>
          ))}
        </div>
        {period === 7 && (
          <div className="usage-chart">
            {bars.map((n, i) => (
              <div key={i}>
                <b>{n}</b>
                <div style={{ height: (n / max) * 70 }} />
                <small>{format.format(new Date(ai.days[i]))}</small>
              </div>
            ))}
          </div>
        )}
        <small>
          {t(
            "تُحسب محاولات المزوّدين بتوقيت UTC، بما فيها المحاولات البديلة. لا تشمل المفاتيح الشخصية.",
            "UTC days include fallback attempts. Personal keys are excluded.",
          )}
        </small>
      </section>
      {manage && (
        <>
          <div className="admin-heading">
            <h2>{t("مفاتيح الخدمة المجانية", "Free-tier keys")}</h2>
            <span className="key-count">
              {ai.providers.filter((p) => p.enabled).length} / 3{" "}
              {t("مفعّلة", "enabled")}
            </span>
          </div>
          <small>
            {t(
              "يُستخدم المزوّدون بالترتيب الظاهر. الأعداد تخص هذا التطبيق فقط ولا تعرض الرصيد المتبقي لدى المزوّد.",
              "Providers run in the order shown. Counts reflect this app’s activity. Check remaining credits with each provider.",
            )}
          </small>
          {!ai.canSave && (
            <p role="alert">
              {t(
                "اضبط FERNET_KEY على الخادم لحفظ المفاتيح.",
                "Configure FERNET_KEY on the server to save keys.",
              )}
            </p>
          )}
          <ul className="key-list">
            {ai.providers.map((p) => (
              <li key={p.name}>
                <div className="key-icon">
                  <KeyRound size={22} />
                </div>
                <div>
                  <b>{p.name}</b>
                  <small>
                    {p.locked
                      ? t("تعذر فك التشفير", "Locked")
                      : !p.configured
                        ? t("لا يوجد مفتاح", "No key")
                        : p.paused
                          ? t("متوقف", "Paused")
                          : p.managed
                            ? t("مفعّل · مشفّر", "Enabled · encrypted")
                            : t(
                                "مفعّل · إعداد الخادم",
                                "Enabled · server config",
                              )}
                  </small>
                </div>
                <div className="key-calls">
                  <b>{attempts(rows.filter((r) => r.provider === p.name))}</b>
                  <small>
                    {period === 1
                      ? t("محاولات اليوم", "Attempts today")
                      : t("خلال ٧ أيام", "Over 7 days")}
                  </small>
                </div>
                <KeyControls provider={p} canSave={ai.canSave} />
              </li>
            ))}
          </ul>
          <small className="key-note">
            <ShieldCheck size={18} />
            {t(
              "لا تظهر المفاتيح المحفوظة مرة أخرى. لا يتم إرسال طلب تجريبي عند الحفظ.",
              "Saved keys stay hidden. Saving does not send a test request.",
            )}
          </small>
        </>
      )}
    </>
  );
}
