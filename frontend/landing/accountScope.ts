// Keep the existing unscoped browser stores for guests and static previews.
export const workspace = document.documentElement.dataset.workspace;
export function scoped(key: string) {
  return workspace ? key + "." + workspace : key;
}

export function forgetTabAccess() {
  if (workspace) sessionStorage.removeItem("psychoai.moods." + workspace);
  for (const key of [
    "psychoai.personal.gemini",
    "psychoai.consent",
    "studio.active",
  ]) {
    sessionStorage.removeItem(scoped(key));
  }
}
