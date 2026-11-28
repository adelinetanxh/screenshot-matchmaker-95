import { describe, it, expect } from "vitest";
import { recipes, filterRecipes, moveStep } from "@/lib/recipes";
describe("Cooking rules", () => {
  it("provides at least six complete sample recipes", () => {
    expect(recipes.length).toBeGreaterThanOrEqual(6);
    for (const recipe of recipes) {
      expect(recipe.ingredients.length).toBeGreaterThan(0);
      expect(recipe.steps.length).toBeGreaterThan(0);
      expect(recipe.prep).toBeGreaterThan(0);
      expect(recipe.cook).toBeGreaterThan(0);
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
    expect(filterRecipes("avocado", "Healthy Meals").map((r) => r.id)).toEqual([
      "avocado-quinoa-salad",
    ]);
    expect(filterRecipes("avocado", "Dinner")).toEqual([]);
  });
  it("filters prep plus cooking time", () => {
    expect(filterRecipes("", "All recipes", "All levels", 15).map((r) => r.id)).toEqual([
      "scrambled-eggs",
    ]);
  });
});
