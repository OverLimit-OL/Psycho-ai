export function LanguagePill({
  english,
  setLanguage,
}: {
  english: boolean;
  setLanguage: (value: boolean) => void;
}) {
  return (
    <div
      className="language"
      dir="ltr"
      role="group"
      aria-label={english ? "Language" : "اللغة"}
    >
      <button
        lang="en"
        aria-label="English"
        aria-pressed={english}
        onClick={() => setLanguage(true)}
      >
        EN
      </button>
      <button
        lang="ar"
        dir="rtl"
        aria-label="العربية"
        aria-pressed={!english}
        onClick={() => setLanguage(false)}
      >
        عربي
      </button>
    </div>
  );
}
