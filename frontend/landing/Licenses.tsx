import { useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  CodeXml,
  Type,
  Leaf,
  Search,
  AudioLines,
  BookOpen,
} from "lucide-react";
import "./licenses.css";

type Notice = {
  name: string;
  version?: string;
  identifier: string;
  text: string;
};
type Translate = (ar: string, en: string) => string;

function Notices({ entries }: { entries: Notice[] }) {
  return entries.map(({ name, version, identifier, text }) => (
    <details key={name + version}>
      <summary>
        <bdi dir="ltr">
          {name} {version && <small>{version}</small>}
        </bdi>
        <span dir="ltr">{identifier}</span>
        <ChevronDown size={17} aria-hidden />
      </summary>
      <pre lang="en" dir="ltr">
        {text}
      </pre>
    </details>
  ));
}

export function Licenses({
  title,
  t,
  dir,
  project,
  fonts,
  software,
}: {
  title: string;
  t: Translate;
  dir: "rtl" | "ltr";
  project: string;
  fonts: Notice[];
  software: Notice[];
}) {
  const [query, setQuery] = useState("");
  const matches = software.filter((item) =>
    [item.name, item.identifier, item.version]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const credits = [
    ["Rain", "Rain_%281%29.ogg", "ezwa", t("ملك عام", "Public domain"), null],
    [
      "Oceanwavescrushing",
      "Oceanwavescrushing.ogg",
      "Luftrum",
      "CC BY 3.0",
      "by/3.0",
    ],
    [
      "Wind in Swedish pine forest at 25 mps",
      "Wind_in_Swedish_pine_forest_at_25_mps.ogg",
      "W.carter",
      "CC BY-SA 4.0",
      "by-sa/4.0",
    ],
    [
      "Buddleja saligna",
      "Buddleja_saligna,_twyg_met_loof,_Faerie_Glen_NR.jpg",
      "JMK",
      "CC BY-SA 3.0",
      "by-sa/3.0",
    ],
  ] as const;
  const search = t(
    "ابحث باسم الحزمة أو الترخيص",
    "Search by package or license",
  );
  return (
    <main dir={dir}>
      <h1>{title}</h1>
      <p>
        {t(
          "شكرًا لكل من شارك أعماله وساهم في بناء PsychoAI.",
          "Thank you to the creators and developers who shared their work with us.",
        )}
      </p>
      <section>
        <h2>
          <BookOpen aria-hidden />
          {t("ترخيص المشروع", "Project license")}
        </h2>
        <Notices
          entries={[
            {
              name: "PsychoAI",
              identifier: "CC0 1.0 Universal",
              text: project,
            },
          ]}
        />
      </section>
      <section>
        <h2>
          <Leaf aria-hidden />
          {t("أصوات الطبيعة والصور", "Nature sounds & photography")}
        </h2>
        <p>
          {t(
            "المصادر من ويكيميديا كومنز. عدّلنا مستويات الصوت وتردداته ودمجنا أطراف المقاطع لتتكرر بسلاسة بصيغة MP3. واقتصصنا صورة الغصن لتناسب الصفحة الرئيسية. تسري التراخيص المبيّنة على النسخ المعدّلة.",
            "From Wikimedia Commons. We adjusted the recordings’ tone and volume, blended the ends for looping and converted them to MP3. We cropped the branch photo for the home page. Each adaptation retains the license shown below.",
          )}
        </p>
        {credits.map(([name, file, author, label, license]) => (
          <div className="credit-row" key={file}>
            <div>
              <a
                href={"https://commons.wikimedia.org/wiki/File:" + file}
                target="_blank"
                rel="noopener noreferrer"
              >
                <bdi dir="ltr">{name}</bdi>
                <ArrowUpRight size={15} aria-hidden />
              </a>
              <bdi dir="ltr">{author}</bdi>
            </div>
            {license ? (
              <a
                className="credit-tag"
                dir="ltr"
                href={"https://creativecommons.org/licenses/" + license + "/"}
                target="_blank"
                rel="noopener noreferrer"
              >
                {label}
              </a>
            ) : (
              <span className="credit-tag">{label}</span>
            )}
          </div>
        ))}
      </section>
      <section>
        <h2>
          <AudioLines aria-hidden />
          {t("المؤثرات الصوتية", "Sound effects")}
        </h2>
        {[
          ["Cat Meowing", "qubodup", "813113"],
          ["Cat Meow", "qubodup", "813119"],
          ["Slime", "IENBA", "848946"],
          ["Sweeping a carpet with a handbroom", "RealSquink", "851294"],
        ].map(([name, author, id]) => (
          <div className="credit-row" key={id}>
            <div>
              <a
                href={`https://freesound.org/people/${author}/sounds/${id}/`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <bdi dir="ltr">{name}</bdi>
                <ArrowUpRight size={15} aria-hidden />
              </a>
              <bdi dir="ltr">{author} · Freesound</bdi>
            </div>
            <a
              className="credit-tag"
              dir="ltr"
              href="https://creativecommons.org/publicdomain/zero/1.0/"
              target="_blank"
              rel="noopener noreferrer"
            >
              CC0 1.0
            </a>
          </div>
        ))}
      </section>
      <section>
        <h2>
          <Type aria-hidden />
          {t("الخطوط", "Typefaces")}
        </h2>
        <Notices entries={fonts} />
      </section>
      <section>
        <h2>
          <CodeXml aria-hidden />
          {t("البرمجيات مفتوحة المصدر", "Open-source software")}
        </h2>
        <label className="credit-search">
          <Search size={18} aria-hidden />
          <input
            type="search"
            placeholder={search}
            aria-label={search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <Notices entries={matches} />
        {!matches.length && (
          <p role="status">
            {t("لا توجد حزم مطابقة.", "No matching packages.")}
          </p>
        )}
      </section>
    </main>
  );
}
