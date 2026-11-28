import type { Recipe, Ingredient } from "./recipe-types";

export const nutritionLabel = "Estimates per serving; approximate recipe-level estimates, not a laboratory analysis. Brands, portions and substitutions change these values.";
export function parseIngredient(name: string, amount: string): Ingredient {
  const normalized = amount.replace("½", "0.5");
  const match = normalized.match(/([\d.]+)\s*(g|ml|litres?|tbsp|tsp|cloves?|slices?)?/i);
  return { name, amount, quantity: match ? Number(match[1]) : 0.25, unit: match?.[2] ?? (match ? "piece" : "tsp") };
}

type LegacyRecipe = Pick<Recipe, "id" | "title" | "description" | "category" | "image" | "prep" | "cook" | "difficulty" | "servings" | "steps" | "tags"> & { ingredients: { name: string; amount: string }[] };
const extras: Record<string, { cuisine: string; equipment: string[]; temperature: string; nutrition: number[]; tips: string[]; mistakes: Recipe["mistakes"]; dietary: string[] }> = {
  "scrambled-eggs": { cuisine: "British", equipment: ["Bowl", "Fork", "Nonstick pan", "Silicone spatula", "Toaster", "Food thermometer"], temperature: "Low hob heat. Egg mixture: 160°F (71°C).", nutrition: [380, 18, 29, 22], tips: ["Whisk before heating the pan.", "Use low heat for small, tender curds."], mistakes: [{ problem: "Rubbery eggs", fix: "Reduce the heat and remove the pan as soon as the eggs are set." }], dietary: ["Vegetarian"] },
  "tomato-basil-pasta": { cuisine: "Italian", equipment: ["Large pot", "Skillet", "Colander", "Knife", "Board", "Tongs"], temperature: "Boiling water for pasta; medium-low heat for sauce.", nutrition: [560, 18, 80, 19], tips: ["Reserve pasta water before draining.", "Tear basil in off the heat."], mistakes: [{ problem: "Dry sauce", fix: "Toss with reserved pasta water a tablespoon at a time." }], dietary: ["Vegetarian"] },
  "lemon-herb-chicken": { cuisine: "Mediterranean", equipment: ["Separate cutting boards", "Knife", "Skillet with lid", "Tongs", "Food thermometer"], temperature: "Medium hob heat. Chicken: 165°F (74°C) internally.", nutrition: [370, 38, 17, 17], tips: ["Use evenly thick breasts.", "Check temperature in the thickest part."], mistakes: [{ problem: "Brown outside, undercooked inside", fix: "Lower the heat, cover and keep cooking until the center reaches 165°F (74°C)." }], dietary: ["Gluten-free", "Dairy-free"] },
  "fluffy-pancakes": { cuisine: "American", equipment: ["Two bowls", "Whisk", "Nonstick pan", "Spatula", "Measuring jug"], temperature: "Medium-low hob heat; cook centers fully, with no wet batter.", nutrition: [520, 14, 72, 20], tips: ["Leave small lumps in the batter.", "Flip only once."], mistakes: [{ problem: "Burnt edges with raw centers", fix: "Lower the heat and make smaller pancakes." }], dietary: ["Vegetarian"] },
  "avocado-quinoa-salad": { cuisine: "International", equipment: ["Fine sieve", "Pot with lid", "Knife", "Board", "Bowl", "Fork"], temperature: "Bring quinoa to a boil, then simmer on low.", nutrition: [400, 9, 42, 23], tips: ["Rinse quinoa well.", "Add avocado just before serving."], mistakes: [{ problem: "Wet quinoa", fix: "Cook uncovered briefly to evaporate liquid, then rest off heat." }], dietary: ["Vegan", "Vegetarian", "Gluten-free", "Dairy-free"] },
  "fudgy-brownies": { cuisine: "American", equipment: ["20 cm square baking pan", "Baking paper", "Bowl", "Spatula", "Oven", "Oven mitts"], temperature: "Oven: 350°F (175°C).", nutrition: [310, 5, 38, 16], tips: ["Cool fully before slicing.", "Fold flour in only until combined."], mistakes: [{ problem: "Dry brownies", fix: "Check early and remove when a toothpick has moist crumbs, not wet batter." }], dietary: ["Vegetarian"] },
};
export function enrichLegacyRecipe(recipe: LegacyRecipe): Recipe {
  const extra = extras[recipe.id];
  if (!extra) throw new Error("Missing recipe metadata");
  const categories: Recipe["categories"] = [recipe.category];
  if (["British", "Italian", "American", "Mediterranean"].includes(extra.cuisine)) categories.push("Western cuisine");
  if (extra.dietary.includes("Vegetarian")) categories.push("Vegetarian Meals");
  if (recipe.id === "lemon-herb-chicken") categories.push("Healthy Meals");
  return {
    ...recipe, ...extra, categories, ingredients: recipe.ingredients.map((i) => parseIngredient(i.name, i.amount)),
    additionalTime: recipe.id === "fudgy-brownies" ? "About 45 minutes cooling" : "",
    nutrition: { label: nutritionLabel, calories: extra.nutrition[0] ?? 0, protein: extra.nutrition[1] ?? 0, carbs: extra.nutrition[2] ?? 0, fat: extra.nutrition[3] ?? 0 },
    safety: ["Wash hands before cooking and wash fresh produce under running water.", "Refrigerate perishable food in shallow containers within 2 hours (1 hour above 90°F/32°C). Keep refrigerated at 40°F (4°C) or below; use leftovers within 3–4 days and reheat to 165°F (74°C).", ...(recipe.id === "lemon-herb-chicken" ? ["Do not wash raw chicken. Keep it away from ready-to-eat food and cook to 165°F (74°C)."] : []), ...(recipe.ingredients.some((i) => /egg|flour/i.test(i.name)) ? ["Do not taste raw egg mixtures or flour. Cook egg dishes to 160°F (71°C)."] : [])],
    featured: true, popularity: 0,
  };
}