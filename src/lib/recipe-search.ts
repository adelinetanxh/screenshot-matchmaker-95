import type { Category, Recipe } from "./recipe-types";

export const PAGE_SIZE = 12;
export type DiscoveryFilters = {
  query: string; category: Category; cuisine: string; difficulty: string;
  maxPreparation: number; maxTime: number; dietary: string; sort: string;
};
export const defaultFilters: DiscoveryFilters = { query: "", category: "All recipes", cuisine: "All cuisines", difficulty: "All levels", maxPreparation: 0, maxTime: 0, dietary: "Any diet", sort: "popular" };
const normalize = (text: string) => text.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
const aliases: Record<string, string> = { eggs: "egg", tomatoes: "tomato", potatoes: "potato", aubergine: "eggplant", prawns: "shrimp", courgette: "zucchini", beginners: "beginner", veggies: "vegetables" };
const canonical = (text: string) => normalize(text).split(/\s+/).map((s) => aliases[s] ?? s).join(" ");
const stopWords = new Set("what can i cook cooking make with and or the a an for food meal meals recipe recipes some please want have ingredients use using my without no oven under less than minutes minute min mins easy beginner healthy vegetables cheap budget student students japanese chinese thai asian western vegetarian vegan breakfast lunch dinner cuisine in of to is are quick dairy gluten free".split(" "));
export function searchCatalog(catalog: Recipe[], filters: DiscoveryFilters, views: Record<string, number> = {}) {
  const q = canonical(filters.query);
  const tokens = q.split(/\s+/).filter((t) => t && !stopWords.has(t));
  const timeMatch = q.match(/(?:under|less than|within|in)\s*(\d+)\s*(?:min|minute)/);
  const requestedTime = timeMatch ? Number(timeMatch[1]) : 0;
  const requestedMeal = ["Breakfast", "Lunch", "Dinner"].find((c) => q.includes(c.toLowerCase()));
  const requestedCuisine = ["Japanese", "Chinese", "Thai", "Indian", "Italian", "Mexican", "Greek", "French", "British", "Korean", "American", "Vietnamese"].find((c) => q.includes(c.toLowerCase()));
  const results = catalog.filter((r) => {
    if (filters.category !== "All recipes" && !r.categories.includes(filters.category)) return false;
    if (filters.cuisine !== "All cuisines" && r.cuisine !== filters.cuisine) return false;
    if (filters.difficulty !== "All levels" && r.difficulty !== filters.difficulty) return false;
    if (filters.maxPreparation && r.prep > filters.maxPreparation) return false;
    if (filters.maxTime && r.prep + r.cook > filters.maxTime) return false;
    if (filters.dietary !== "Any diet" && !r.dietary.includes(filters.dietary)) return false;
    if (requestedMeal && !r.categories.includes(requestedMeal as Category)) return false;
    if (requestedCuisine && r.cuisine !== requestedCuisine) return false;
    if (/\basian\b/.test(q) && !r.categories.includes("Asian cuisine")) return false;
    if (/\bwestern\b/.test(q) && !r.categories.includes("Western cuisine")) return false;
    if (requestedTime && (r.prep + r.cook >= requestedTime || r.additionalTime)) return false;
    if (/\b(easy|beginner|quick)\b/.test(q) && r.difficulty === "Intermediate") return false;
    if (/\bhealthy\b/.test(q) && !r.categories.includes("Healthy Meals")) return false;
    if (/\bvegetarian\b/.test(q) && !r.dietary.includes("Vegetarian")) return false;
    if (/\bvegan\b/.test(q) && !r.dietary.includes("Vegan")) return false;
    if (/\b(cheap|budget|student|students)\b/.test(q) && !r.tags.includes("Budget")) return false;
    if (/(?:without|no)\s+(?:an?\s+)?oven/.test(q) && r.equipment.some((e) => /oven/i.test(e))) return false;
    if (/dairy free/.test(q) && !r.dietary.includes("Dairy-free")) return false;
    if (/gluten free/.test(q) && !r.dietary.includes("Gluten-free")) return false;
    if (/\bvegetables\b/.test(q) && !r.ingredients.some((i) => /carrot|broccoli|tomato|kale|pepper|spinach|bean|cucumber|aubergine|courgette/i.test(i.name))) return false;
    const haystack = canonical(`${r.title} ${r.cuisine} ${r.ingredients.map((i) => i.name).join(" ")}`);
    return tokens.filter((t) => t !== String(requestedTime)).every((t) => haystack.includes(t));
  });
  return results.sort((a, b) => filters.sort === "fastest" ? a.cook - b.cook || a.prep - b.prep || a.title.localeCompare(b.title) : (views[b.id] ?? 0) - (views[a.id] ?? 0) || Number(b.featured) - Number(a.featured) || a.title.localeCompare(b.title));
}
export function paginateRecipes(results: Recipe[], page: number) {
  const safePage = Math.max(1, Math.min(Math.ceil(results.length / PAGE_SIZE) || 1, Math.floor(page)));
  return results.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
}