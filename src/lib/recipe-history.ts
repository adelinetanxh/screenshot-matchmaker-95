const historyKey = "cookmate.recipe-history.v1";
export type RecipeHistory = { recent: string[]; views: Record<string, number> };
export function readRecipeHistory(): RecipeHistory {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(historyKey) ?? "null");
    if (!raw || typeof raw !== "object") return { recent: [], views: {} };
    const value = raw as Partial<RecipeHistory>;
    const recent = Array.isArray(value.recent) ? value.recent.filter((id): id is string => typeof id === "string").slice(0, 12) : [];
    const views = value.views && typeof value.views === "object" ? Object.fromEntries(Object.entries(value.views).filter(([, n]) => typeof n === "number" && Number.isFinite(n) && n >= 0)) : {};
    return { recent, views };
  } catch { return { recent: [], views: {} }; }
}
export function recordRecipeView(id: string) {
  const history = readRecipeHistory();
  const updated = { recent: [id, ...history.recent.filter((r) => r !== id)].slice(0, 12), views: { ...history.views, [id]: (history.views[id] ?? 0) + 1 } };
  try { localStorage.setItem(historyKey, JSON.stringify(updated)); } catch { /* Browsing still works when storage is unavailable. */ }
  return updated;
}