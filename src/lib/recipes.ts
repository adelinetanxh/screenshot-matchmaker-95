import eggs from "@/assets/eggs.asset.json";
import pasta from "@/assets/pasta.asset.json";
import chicken from "@/assets/chicken.asset.json";
import pancakes from "@/assets/pancakes.asset.json";
import salad from "@/assets/salad.asset.json";
import brownies from "@/assets/brownies.asset.json";
import library from "@/data/recipe-library.json";
import { enrichLegacyRecipe } from "./recipe-metadata";
import type { Recipe } from "./recipe-types";
import { defaultFilters, searchCatalog } from "./recipe-search";
export type { Recipe, Category } from "./recipe-types";
import type { Category } from "./recipe-types";

type BaseRecipe = {
  id: string;
  title: string;
  description: string;
  category: Category;
  image: string;
  prep: number;
  cook: number;
  difficulty: "Beginner" | "Easy";
  servings: number;
  ingredients: { name: string; amount: string }[];
  steps: { title: string; instruction: string; tip: string; timer?: number }[];
  tags: string[];
};
export const categories: Category[] = [
  "All recipes",
  "Breakfast",
  "Lunch",
  "Dinner",
  "Asian cuisine",
  "Western cuisine",
  "Vegetarian Meals",
  "Desserts",
  "Healthy Meals",
];
const originalRecipes: BaseRecipe[] = [
  {
    id: "scrambled-eggs",
    title: "Creamy scrambled eggs",
    description:
      "Soft, buttery eggs on golden toast. A little breakfast confidence, one stir at a time.",
    category: "Breakfast",
    image: eggs.url,
    prep: 5,
    cook: 5,
    difficulty: "Beginner",
    servings: 2,
    tags: ["Quick & easy", "Vegetarian"],
    ingredients: [
      { name: "Large eggs", amount: "4" },
      { name: "Butter", amount: "1 tbsp" },
      { name: "Milk", amount: "2 tbsp" },
      { name: "Sourdough bread", amount: "2 slices" },
      { name: "Chives, chopped", amount: "1 tbsp" },
      { name: "Salt", amount: "¼ tsp" },
      { name: "Black pepper", amount: "¼ tsp" },
    ],
    steps: [
      {
        title: "Whisk the eggs",
        instruction:
          "Crack the eggs into a bowl. Add milk and a small pinch of salt, then whisk with a fork until the yolks and whites are combined.",
        tip: "Wash your hands after handling raw eggs. A few bubbles mean you have whisked enough.",
      },
      {
        title: "Warm the pan",
        instruction:
          "Place a nonstick pan over low heat. Add the butter and let it melt without browning.",
        tip: "Low heat is the secret to creamy eggs.",
      },
      {
        title: "Gently scramble",
        instruction:
          "Pour in the eggs. Slowly push them from the edges toward the center with a silicone spatula for 3–5 minutes, until set and no liquid egg remains.",
        tip: "Egg dishes should reach 160°F (71°C). Use a food thermometer if unsure.",
        timer: 240,
      },
      {
        title: "Toast and serve",
        instruction:
          "Toast the bread. Spoon the cooked eggs onto the toast and finish with chives and pepper. Serve immediately.",
        tip: "Keep the toast separate until the eggs are ready so it stays crisp.",
      },
    ],
  },
  {
    id: "tomato-basil-pasta",
    title: "Tomato & basil pasta",
    description: "Fresh tomatoes, fragrant basil, and a simple sauce that tastes like sunshine.",
    category: "Lunch",
    image: pasta.url,
    prep: 10,
    cook: 15,
    difficulty: "Beginner",
    servings: 2,
    tags: ["Vegetarian", "One-pan sauce"],
    ingredients: [
      { name: "Spaghetti", amount: "200 g" },
      { name: "Cherry tomatoes, halved", amount: "300 g" },
      { name: "Garlic, finely chopped", amount: "2 cloves" },
      { name: "Olive oil", amount: "2 tbsp" },
      { name: "Fresh basil", amount: "15 g" },
      { name: "Parmesan, grated", amount: "30 g" },
      { name: "Water for pasta", amount: "1.5 litres" },
      { name: "Salt", amount: "1 tsp" },
      { name: "Black pepper", amount: "¼ tsp" },
    ],
    steps: [
      {
        title: "Get everything ready",
        instruction:
          "Wash the tomatoes and basil. Halve the tomatoes and finely chop the garlic. Bring a large pot of water to a rolling boil.",
        tip: "Keep your fingertips curled under when chopping. A stable cutting board makes a big difference.",
      },
      {
        title: "Cook the pasta",
        instruction:
          "Salt the boiling water and add the spaghetti. Cook according to the package, usually 8–10 minutes. Before draining, save half a cup of pasta water.",
        tip: "Al dente means tender with a slight bite in the center. Taste a cooled strand to check.",
        timer: 540,
      },
      {
        title: "Make the tomato sauce",
        instruction:
          "Warm olive oil in a pan over medium-low heat. Cook the garlic for 30 seconds. Add the tomatoes and a pinch of salt, then cook for 7–8 minutes until softened.",
        tip: "Garlic burns quickly. If it turns dark brown, start again rather than using bitter sauce.",
        timer: 450,
      },
      {
        title: "Bring it together",
        instruction:
          "Add the drained pasta to the tomato pan. Toss with a splash of reserved pasta water until the sauce coats the spaghetti. Turn off the heat, tear in the basil, and add parmesan.",
        tip: "Add pasta water a little at a time; its starch helps the sauce cling.",
      },
      {
        title: "Taste and serve",
        instruction:
          "Taste, add pepper and salt if needed, then divide between two bowls. Finish with a few fresh basil leaves.",
        tip: "Refrigerate leftovers within 2 hours and use within 3–4 days.",
      },
    ],
  },
  {
    id: "lemon-herb-chicken",
    title: "Lemon herb chicken",
    description: "Golden chicken with colorful vegetables and a bright squeeze of lemon.",
    category: "Dinner",
    image: chicken.url,
    prep: 10,
    cook: 20,
    difficulty: "Easy",
    servings: 2,
    tags: ["High protein", "Family favorite"],
    ingredients: [
      { name: "Chicken breasts", amount: "2 (150 g each)" },
      { name: "Broccoli florets", amount: "200 g" },
      { name: "Carrots, thinly sliced", amount: "2" },
      { name: "Olive oil", amount: "2 tbsp" },
      { name: "Lemon", amount: "1" },
      { name: "Dried mixed herbs", amount: "1 tsp" },
      { name: "Water for vegetables", amount: "3 tbsp" },
      { name: "Salt", amount: "¼ tsp" },
      { name: "Black pepper", amount: "¼ tsp" },
    ],
    steps: [
      {
        title: "Prepare safely",
        instruction:
          "Wash and chop the vegetables first. On a separate board, pat the chicken dry and season both sides with herbs, salt, and pepper. Do not wash raw chicken.",
        tip: "Wash hands and sanitize surfaces after handling chicken. Keep raw chicken away from ready-to-eat foods.",
      },
      {
        title: "Sear the chicken",
        instruction:
          "Heat 1 tablespoon of oil in a skillet over medium heat. Add chicken and cook for 6–7 minutes per side until golden.",
        tip: "Use evenly sized breasts, about 2 cm thick, so they cook evenly.",
        timer: 420,
      },
      {
        title: "Check doneness",
        instruction:
          "Insert a food thermometer into the thickest part of each breast. Chicken must reach 165°F (74°C). If lower, cook longer and check again. Transfer to a clean plate.",
        tip: "Color alone cannot confirm safe doneness.",
      },
      {
        title: "Cook the vegetables",
        instruction:
          "Add the remaining oil, carrots, and broccoli to the pan with 3 tablespoons of water. Cover and cook for 5–7 minutes until tender.",
        tip: "Steam escapes when you lift the lid. Tilt it away from you.",
        timer: 360,
      },
      {
        title: "Finish with lemon",
        instruction:
          "Squeeze lemon over the chicken and vegetables. Rest the chicken for 3 minutes, then slice on a clean board and serve.",
        tip: "Refrigerate leftovers within 2 hours.",
        timer: 180,
      },
    ],
  },
  {
    id: "fluffy-pancakes",
    title: "Fluffy blueberry pancakes",
    description:
      "Your weekend classic, with golden edges, juicy berries, and a drizzle of maple syrup.",
    category: "Breakfast",
    image: pancakes.url,
    prep: 10,
    cook: 10,
    difficulty: "Beginner",
    servings: 2,
    tags: ["Vegetarian", "Weekend favorite"],
    ingredients: [
      { name: "All-purpose flour", amount: "120 g" },
      { name: "Baking powder", amount: "1 tsp" },
      { name: "Sugar", amount: "1 tbsp" },
      { name: "Milk", amount: "150 ml" },
      { name: "Large egg", amount: "1" },
      { name: "Butter, melted", amount: "2 tbsp" },
      { name: "Butter for the pan", amount: "1 tsp" },
      { name: "Blueberries", amount: "80 g" },
      { name: "Maple syrup", amount: "2 tbsp" },
      { name: "Salt", amount: "¼ tsp" },
    ],
    steps: [
      {
        title: "Mix the dry ingredients",
        instruction:
          "Whisk flour, baking powder, sugar, and a pinch of salt together in a large bowl.",
        tip: "Check your baking powder is in date for fluffy pancakes.",
      },
      {
        title: "Make the batter",
        instruction:
          "Whisk milk, egg, and melted butter in another bowl. Pour into the flour mixture and stir just until combined. Fold in half the blueberries.",
        tip: "Small lumps are good. Overmixing makes pancakes chewy. Do not taste raw batter.",
      },
      {
        title: "Cook the first side",
        instruction:
          "Heat a lightly buttered nonstick pan over medium-low heat. Spoon in a quarter cup of batter per pancake. Cook for about 2 minutes until bubbles form and the edges look set.",
        tip: "Leave space between pancakes so you can flip them easily.",
        timer: 120,
      },
      {
        title: "Flip and finish",
        instruction:
          "Slide a spatula under each pancake and flip once. Cook another 1–2 minutes, until golden and fully cooked in the center. Repeat with the remaining batter.",
        tip: "If the outside browns before the center cooks, lower the heat.",
        timer: 120,
      },
      {
        title: "Build your stack",
        instruction:
          "Stack the pancakes, scatter over the remaining blueberries, and drizzle with maple syrup.",
        tip: "Keep cooked pancakes warm on a plate covered loosely with a clean towel.",
      },
    ],
  },
  {
    id: "avocado-quinoa-salad",
    title: "Avocado quinoa bowl",
    description:
      "A fresh, feel-good bowl with fluffy quinoa, crunchy cucumber, and creamy avocado.",
    category: "Healthy Meals",
    image: salad.url,
    prep: 10,
    cook: 15,
    difficulty: "Beginner",
    servings: 2,
    tags: ["Plant-based", "Gluten-free"],
    ingredients: [
      { name: "Dry quinoa", amount: "100 g" },
      { name: "Water", amount: "200 ml" },
      { name: "Avocado", amount: "1" },
      { name: "Cucumber", amount: "½" },
      { name: "Cherry tomatoes", amount: "150 g" },
      { name: "Lemon juice", amount: "2 tbsp" },
      { name: "Olive oil", amount: "1 tbsp" },
      { name: "Salt", amount: "¼ tsp" },
      { name: "Black pepper", amount: "¼ tsp" },
    ],
    steps: [
      {
        title: "Rinse the quinoa",
        instruction:
          "Put quinoa in a fine mesh sieve and rinse under cold running water for 30 seconds.",
        tip: "Rinsing removes a naturally bitter coating.",
      },
      {
        title: "Simmer gently",
        instruction:
          "Place quinoa and water in a small pot. Bring to a boil, reduce to low, cover, and simmer for about 15 minutes until the water is absorbed.",
        tip: "Keep the lid on while it cooks so the steam stays inside.",
        timer: 900,
      },
      {
        title: "Prepare the vegetables",
        instruction:
          "Wash the cucumber and tomatoes. Dice the cucumber and halve the tomatoes. Cut the avocado in half, remove the pit with a spoon, and scoop and slice the flesh.",
        tip: "Never stab the avocado pit with a knife; a spoon is safer.",
      },
      {
        title: "Fluff and dress",
        instruction:
          "Let the quinoa rest off heat for 5 minutes, then fluff with a fork. Mix lemon juice, olive oil, salt, and pepper in a small bowl.",
        tip: "Let quinoa cool slightly before adding the vegetables.",
        timer: 300,
      },
      {
        title: "Assemble your bowl",
        instruction:
          "Divide quinoa into two bowls. Add the cucumber, tomatoes, and avocado. Spoon over the lemon dressing and gently toss.",
        tip: "Refrigerate leftovers within 2 hours. Add avocado just before serving for the best color.",
      },
    ],
  },
  {
    id: "fudgy-brownies",
    title: "One-bowl chocolate brownies",
    description: "Rich, chocolatey squares with a delicate crust. Your first bake, made simple.",
    category: "Desserts",
    image: brownies.url,
    prep: 10,
    cook: 25,
    difficulty: "Easy",
    servings: 8,
    tags: ["Vegetarian", "One bowl"],
    ingredients: [
      { name: "Butter", amount: "100 g" },
      { name: "Dark chocolate", amount: "100 g" },
      { name: "Sugar", amount: "150 g" },
      { name: "Large eggs", amount: "2" },
      { name: "All-purpose flour", amount: "70 g" },
      { name: "Cocoa powder", amount: "20 g" },
      { name: "Vanilla extract", amount: "1 tsp" },
      { name: "Salt", amount: "¼ tsp" },
    ],
    steps: [
      {
        title: "Prepare the oven",
        instruction:
          "Preheat the oven to 350°F (175°C). Line a 20 cm square baking pan with baking paper, leaving a little overhang.",
        tip: "The overhang helps you lift the cooled brownies out.",
      },
      {
        title: "Melt butter and chocolate",
        instruction:
          "Put butter and chopped chocolate in a microwave-safe bowl. Heat in 20-second bursts, stirring between each, until smooth. Let cool for 5 minutes.",
        tip: "Use oven mitts for a hot bowl. Short bursts prevent burnt chocolate.",
        timer: 300,
      },
      {
        title: "Mix the batter",
        instruction:
          "Stir in sugar and vanilla. Beat in the eggs one at a time. Fold in flour, cocoa, and a pinch of salt just until no dry streaks remain.",
        tip: "Do not taste raw batter; uncooked eggs and flour can carry harmful bacteria.",
      },
      {
        title: "Bake",
        instruction:
          "Spread batter evenly in the pan. Bake for 22–25 minutes. A toothpick in the center should come out with moist crumbs, not wet batter.",
        tip: "Use oven mitts and keep your face away when opening the oven.",
        timer: 1500,
      },
      {
        title: "Cool and slice",
        instruction:
          "Let brownies cool completely in the pan before lifting out with the paper and cutting into 8 squares.",
        tip: "Cooling helps fudgy brownies hold their shape. It usually takes about 45 minutes.",
      },
    ],
  },
];
export const recipes: Recipe[] = [...originalRecipes.map(enrichLegacyRecipe), ...library as Recipe[]];
export function getRecipe(id: string) {
  return recipes.find((r) => r.id === id);
}
export function filterRecipes(
  query: string,
  category: Category,
  difficulty = "All levels",
  maxTime = 0,
) {
  return searchCatalog(recipes, { ...defaultFilters, query, category, difficulty, maxTime });
}
export function moveStep(
  current: number,
  direction: "next" | "previous",
  count: number,
  confirmed: boolean,
) {
  return direction === "next" && !confirmed
    ? current
    : Math.max(0, Math.min(count - 1, current + (direction === "next" ? 1 : -1)));
}
