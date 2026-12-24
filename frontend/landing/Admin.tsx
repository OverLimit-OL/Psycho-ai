import { useRef, useState } from "react";
import {
  ArrowRight,
  Search,
  Trash2,
  KeyRound,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { Data, Token, usePage } from "./model";
import { Friend } from "./Play";
import "./admin.css";
import { Usage } from "./AdminUsage";

type Person = NonNullable<Data["props"]["people"]>[number];

function Remove({ person }: { person: Person }) {
  const { t } = usePage();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="danger"
        aria-label={t("حذف حساب ", "Delete account ") + person.email}
        onClick={() => dialog.current?.showModal()}
      >
        <Trash2 size={18} />
        <span>{t("حذف", "Delete")}</span>
      </button>
      <dialog
        ref={dialog}
        aria-label={t("تأكيد الحذف", "Confirm deletion")}
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <h2>{t("حذف الحساب؟", "Delete account?")}</h2>
        <bdi>{person.name}</bdi>
        <small dir="ltr">{person.email}</small>
        <p>
          {t(
            "سيُحذف الحساب وسجلّه على الخادم نهائيًا. تبقى اليوميات المحفوظة على أجهزة المستخدم.",
            "This permanently deletes the account and its server history. Journals saved on the user’s devices will remain.",
          )}
        </p>
        <form
          method="post"
          className="stack"
          action={"/admin-delete-user/" + person.id + location.search}
        >
          <Token />
          <label>
            {t("اكتب بريد الحساب للتأكيد", "Type the account email to confirm")}
            <input name="confirm" dir="ltr" required autoComplete="off" />
          </label>
          <label>
            {t("كلمة مرور المشرف", "Admin password")}
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              dir="ltr"
            />
          </label>
          <div className="row">
            <button type="button" onClick={() => dialog.current?.close()}>
              {t("إلغاء", "Cancel")}
            </button>
            <button className="danger">
              {t("حذف نهائي", "Delete permanently")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function Admin() {
  const {
    data: { view, props },
    t,
    lang,
  } = usePage();
  const list = view === "admin_users";
  const {
    people = [],
    count = 0,
    passwords = 0,
    method = "",
    query = "",
    page = 1,
    pages = 1,
  } = props;
  const [filter, setFilter] = useState(method);
  if (view === "admin_keys" && props.ai) return <Usage ai={props.ai} manage />;
  const link = (n: number) =>
    "/admin-users?" +
    new URLSearchParams({ q: query, method, page: String(n) });
  const password = t("كلمة المرور", "Password");
  return (
    <>
      <h1>
        {list ? t("المستخدمون", "Users") : t("نظرة عامة", "Admin overview")}
      </h1>
      {list ? (
        <form className="admin-search" action="/admin-users">
          <input
            type="search"
            name="q"
            maxLength={254}
            defaultValue={query}
            aria-label={t("بحث", "Search")}
            placeholder={t("الاسم أو البريد الإلكتروني", "Name or email")}
          />
          <select
            name="method"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label={t("طريقة الدخول", "Sign-in method")}
          >
            <option value="">
              {t("كل طرق الدخول", "All sign-in methods")}
            </option>
            <option value="password">{password}</option>
            <option value="google">Google</option>
          </select>
          <button className="start">
            <Search size={18} />
            {t("بحث", "Search")}
          </button>
        </form>
      ) : (
        <>
          <section className="admin-summary">
            <div>
              <strong>{count}</strong>
              {t("الحسابات المسجلة", "Registered accounts")}
            </div>
            <div className="admin-methods">
              <a href="/admin-users?method=password">
                <KeyRound size={17} />
                {password}
                <b>{passwords}</b>
              </a>
              <a href="/admin-users?method=google">
                <ShieldCheck size={17} />
                Google<b>{count - passwords}</b>
              </a>
              <div aria-hidden="true" hidden={!count}>
                <div
                  style={{
                    width: count ? (passwords / count) * 100 + "%" : "0%",
                  }}
                />
              </div>
            </div>
            <Friend i={2} account />
          </section>
          <div className="admin-history">
            <BookOpen size={19} />
            {t(
              "التأملات السابقة على الخادم",
              "Legacy server reflections",
            )} · {props.total}
            <small>
              {t(
                "لا تشمل اليوميات المحفوظة على الأجهزة.",
                "Device journals are excluded.",
              )}
            </small>
          </div>
          {props.ai && <Usage ai={props.ai} />}
        </>
      )}
      <div className="admin-heading">
        <h2>
          {list
            ? (query || method
                ? t("نتائج البحث", "Results")
                : t("كل الحسابات", "All accounts")) +
              " (" +
              count +
              ")"
            : t("أحدث الحسابات", "Newest accounts")}
        </h2>
        {list ? (
          (query || method) && (
            <a href="/admin-users">{t("مسح الفلاتر", "Clear filters")}</a>
          )
        ) : (
          <a href="/admin-users">
            {t("إدارة المستخدمين", "Manage users")}
            <ArrowRight size={18} />
          </a>
        )}
      </div>
      <ul className="admin-list">
        {people.map((person) => (
          <li key={person.id}>
            <span aria-hidden="true" className="admin-initial">
              {Array.from(person.name)[0]}
            </span>
            <div>
              <bdi>{person.name}</bdi>
              <small dir="ltr">{person.email}</small>
            </div>
            <span className="admin-method">
              {person.method === "google" ? "Google" : password}
            </span>
            {list && <Remove person={person} />}
          </li>
        ))}
      </ul>
      {!people.length && (
        <p className="admin-empty">
          {query || method
            ? t(
                "لا توجد نتائج. جرّب اسمًا آخر أو امسح الفلاتر.",
                "No matches. Try another name or clear the filters.",
              )
            : t("لا توجد حسابات مسجلة بعد.", "No accounts registered yet.")}
        </p>
      )}
      {pages > 1 && (
        <div className="admin-pages">
          {page > 1 && <a href={link(page - 1)}>{t("السابق", "Previous")}</a>}
          <bdi>
            {page.toLocaleString(lang)} / {pages.toLocaleString(lang)}
          </bdi>
          {page < pages && <a href={link(page + 1)}>{t("التالي", "Next")}</a>}
        </div>
      )}
    </>
  );
}
