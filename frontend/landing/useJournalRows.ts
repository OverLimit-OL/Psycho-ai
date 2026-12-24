import { useEffect, useState } from "react";
import { hasEntry, loadPages, type Page } from "./studio/pages";
import { usePage } from "./model";

export function useJournalRows() {
  const { data } = usePage();
  const [rows, setRows] = useState<Page[] | null>();
  useEffect(() => {
    if (!data.props.staticPreview) return;
    let active = true;
    async function refresh() {
      try {
        const pages = await loadPages();
        if (active)
          setRows(
            pages
              .filter((p) => !p.trash && hasEntry(p))
              .sort((a, b) => b.updated - a.updated),
          );
      } catch {
        if (active) setRows(null);
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [data.props.staticPreview]);
  return rows;
}
