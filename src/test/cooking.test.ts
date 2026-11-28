import { describe, it, expect } from "vitest";
import { recipes, filterRecipes, moveStep } from "@/lib/recipes";
describe("Cooking rules", () => {
  it("provides at least 100 complete recipes, including no-cook meals", () => {
    expect(recipes.length).toBeGreaterThanOrEqual(100);
    for (const recipe of recipes) {
      expect(recipe.ingredients.length).toBeGreaterThan(0);
      expect(recipe.steps.length).toBeGreaterThan(0);
      expect(recipe.prep).toBeGreaterThan(0);
      expect(recipe.cook).toBeGreaterThanOrEqual(0);
      expect(recipe.servings).toBeGreaterThan(0);
    }
  });
  it("does not advance a cooking step without confirmation", () => {
    expect(moveStep(0, "next", 5, false)).toBe(0);
    expect(moveStep(0, "next", 5, true)).toBe(1);
  });
  it("keeps next and previous within the recipe", () => {
    expect(moveStep(0, "previous", 5, true)).toBe(0);
    expect(moveStep(4, "next", 5, true)).toBe(4);
  });
  it("searches ingredients and filters categories", () => {
    const matches = filterRecipes("avocado", "Healthy Meals");
    expect(matches.map((r) => r.id)).toContain("avocado-quinoa-salad");
    expect(matches.every((r) => r.categories.includes("Healthy Meals") && r.ingredients.some((i) => /avocado/i.test(i.name)))).toBe(true);
    expect(filterRecipes("avocado", "Dinner")).toEqual([]);
  });
  it("filters prep plus cooking time", () => {
    const matches = filterRecipes("", "All recipes", "All levels", 15);
    expect(matches.map((r) => r.id)).toContain("scrambled-eggs");
    expect(matches.every((r) => r.prep + r.cook <= 15)).toBe(true);
    expect(matches.map((r) => r.id)).not.toContain("tomato-basil-pasta");
  });
});
