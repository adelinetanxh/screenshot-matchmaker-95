import { afterEach, describe, expect, it } from "vitest";
import { recipes, getRecipe, type Category } from "@/lib/recipes";
import { defaultFilters, PAGE_SIZE, paginateRecipes, searchCatalog } from "@/lib/recipe-search";
import { recordRecipeView, readRecipeHistory } from "@/lib/recipe-history";
import { cookingInstructions, realtimeContextSchema } from "@/lib/realtime";

afterEach(() => localStorage.clear());
describe("Complete home recipe library", () => {
  it("contains at least 100 unique IDs, names and instruction sequences", () => {
    expect(recipes.length).toBeGreaterThanOrEqual(100);
    expect(new Set(recipes.map((r) => r.id)).size).toBe(recipes.length);
    expect(new Set(recipes.map((r) => r.title.toLowerCase())).size).toBe(recipes.length);
    expect(new Set(recipes.map((r) => r.steps.map((s) => s.instruction).join(" "))).size).toBe(recipes.length);
  });
  it.each<[Category, number]>([["Breakfast", 10], ["Lunch", 15], ["Dinner", 20], ["Asian cuisine", 15], ["Western cuisine", 10], ["Healthy Meals", 10], ["Vegetarian Meals", 10], ["Desserts", 10]])("meets the %s category minimum of %i", (category, minimum) => {
    expect(recipes.filter((r) => r.categories.includes(category)).length).toBeGreaterThanOrEqual(minimum);
  });
  it("gives every recipe complete structured ingredients and practical cooking data", () => {
    for (const r of recipes) {
      expect(r.description.length).toBeGreaterThan(20);
      expect(r.cuisine.length).toBeGreaterThan(0);
      expect(r.image).toMatch(/^\/__l5e\/assets-v1\//);
      expect(r.servings).toBeGreaterThan(0);
      expect(r.prep).toBeGreaterThan(0);
      expect(r.cook).toBeGreaterThanOrEqual(0);
      expect(r.ingredients.length).toBeGreaterThanOrEqual(2);
      for (const i of r.ingredients) {
        expect(i.name.length).toBeGreaterThan(0);
        expect(i.quantity).toBeGreaterThan(0);
        expect(i.unit.length).toBeGreaterThan(0);
        expect(i.amount).not.toMatch(/tbspp|make and enjoy/i);
      }
      expect(r.equipment.length).toBeGreaterThan(0);
      expect(r.steps.length).toBeGreaterThanOrEqual(3);
      expect(r.steps.every((s) => s.instruction.length > 25)).toBe(true);
      expect(r.temperature.length).toBeGreaterThan(0);
      expect(r.nutrition.label).toMatch(/estimates/i);
      expect(r.nutrition.calories).toBeGreaterThan(0);
      expect(r.tips.length).toBeGreaterThan(0);
      expect(r.mistakes.every((m) => m.problem && m.fix)).toBe(true);
      expect(r.safety.length).toBeGreaterThan(0);
    }
  });
  it("keeps corrected teriyaki honey and katsudon breading in both ingredients and instructions", () => {
    const salmon = getRecipe("meal-52773");
    expect(salmon?.ingredients.find((i) => i.name === "Honey")?.amount).toBe("1 tbsp");
    expect(salmon?.steps.map((s) => s.instruction).join(" ")).toMatch(/honey/i);
    const pork = getRecipe("meal-53034");
    expect(pork?.ingredients.find((i) => i.name === "Panko breadcrumbs")?.quantity).toBe(60);
    expect(pork?.steps.map((s) => s.instruction).join(" ")).toMatch(/panko/i);
  });
  it("passes every recipe's exact quantities and instructions into the existing voice context", () => {
    for (const r of recipes) {
      const context = { recipeId: r.id, step: 0, history: [] };
      expect(realtimeContextSchema.safeParse(context).success).toBe(true);
      const prompt = cookingInstructions(context);
      expect(prompt).toContain(JSON.stringify(r.ingredients));
      expect(prompt).toContain(JSON.stringify(r.steps));
      expect(prompt).toContain(r.title);
    }
  });
  it("never labels meat, fish or animal stocks as vegetarian", () => {
    const vegetarian = recipes.filter((r) => r.dietary.includes("Vegetarian"));
    expect(vegetarian.length).toBeGreaterThanOrEqual(10);
    for (const r of vegetarian) {
      expect(r.ingredients.some((i) => /chicken|turkey|beef|pork|bacon|fish sauce|shrimp|prawn|salmon|lard/i.test(i.name))).toBe(false);
    }
  });
});
describe("Recipe discovery", () => {
  const search = (query: string) => searchCatalog(recipes, { ...defaultFilters, query });
  it("searches chicken and eggs together", () => {
    const results = search("What can I cook with chicken and eggs?");
    expect(results.map((r) => r.id)).toContain("meal-53367");
    expect(results.every((r) => r.ingredients.some((i) => /chicken/i.test(i.name)) && r.ingredients.some((i) => /egg/i.test(i.name)))).toBe(true);
  });
  it("finds easy dinner under 30 minutes without hidden waiting time", () => {
    const results = search("Easy dinner under 30 minutes");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.categories.includes("Dinner") && r.prep + r.cook < 30 && !r.additionalTime && r.difficulty !== "Intermediate")).toBe(true);
  });
  it("finds healthy meals with vegetables", () => {
    const results = search("Healthy meals with vegetables");
    expect(results.length).toBeGreaterThanOrEqual(10);
    expect(results.every((r) => r.categories.includes("Healthy Meals"))).toBe(true);
  });
  it("finds Japanese food for beginners", () => {
    const results = search("Japanese food for beginners");
    expect(results.map((r) => r.id)).toContain("meal-52773");
    expect(results.every((r) => r.cuisine === "Japanese" && r.difficulty !== "Intermediate")).toBe(true);
  });
  it("finds cheap student meals from the budget collection", () => {
    const results = search("Cheap meals for students");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.tags.includes("Budget"))).toBe(true);
  });
  it("finds meals without an oven", () => {
    const results = search("Meals without an oven");
    expect(results.length).toBeGreaterThan(12);
    expect(results.every((r) => !r.equipment.some((e) => /oven/i.test(e)))).toBe(true);
    expect(results.map((r) => r.id)).not.toContain("fudgy-brownies");
  });
  it("combines cuisine, category, difficulty, preparation and diet filters", () => {
    const results = searchCatalog(recipes, { ...defaultFilters, cuisine: "Chinese", category: "Lunch", difficulty: "Beginner", maxPreparation: 10, dietary: "Vegetarian" });
    expect(results.map((r) => r.id)).toContain("meal-53369");
    expect(results.every((r) => r.cuisine === "Chinese" && r.categories.includes("Lunch") && r.prep <= 10 && r.difficulty === "Beginner" && r.dietary.includes("Vegetarian"))).toBe(true);
  });
  it("sorts by actual cooking time", () => {
    const results = searchCatalog(recipes, { ...defaultFilters, sort: "fastest" });
    expect(results[0]?.cook).toBe(0);
    expect(results.every((r, i) => i === 0 || r.cook >= (results[i - 1]?.cook ?? 0))).toBe(true);
  });
  it("uses recorded views for popularity without invented counts", () => {
    const results = searchCatalog(recipes, defaultFilters, { "meal-52868": 10 });
    expect(results[0]?.id).toBe("meal-52868");
  });
  it("shows 12 distinct recipes per page with no overlaps", () => {
    expect(PAGE_SIZE).toBe(12);
    const first = paginateRecipes(recipes, 1);
    const second = paginateRecipes(recipes, 2);
    expect(first).toHaveLength(12);
    expect(second).toHaveLength(12);
    expect(second.some((r) => first.some((f) => f.id === r.id))).toBe(false);
  });
  it("records recently viewed recipes in most-recent order without duplicates", () => {
    recordRecipeView("scrambled-eggs"); recordRecipeView("meal-53367"); recordRecipeView("scrambled-eggs");
    expect(readRecipeHistory().recent).toEqual(["scrambled-eggs", "meal-53367"]);
    expect(readRecipeHistory().views["scrambled-eggs"]).toBe(2);
  });
});