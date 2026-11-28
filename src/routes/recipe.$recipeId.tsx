import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Mic, Lightbulb } from "lucide-react";
import { getRecipe } from "@/lib/recipes";
import { SiteShell } from "@/components/site-shell";
import { IngredientList } from "@/components/ingredient-list";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { recordRecipeView } from "@/lib/recipe-history";
export const Route = createFileRoute("/recipe/$recipeId")({
  loader: ({ params }) => {
    const recipe = getRecipe(params.recipeId);
    if (!recipe) throw notFound();
    return { recipe };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.recipe.title ?? "Recipe unavailable"} — CookMate AI` },
      {
        name: "description",
        content: loaderData?.recipe.description ?? "Discover beginner recipes with CookMate AI.",
      },
      {
        property: "og:title",
        content: `${loaderData?.recipe.title ?? "Recipe unavailable"} — CookMate AI`,
      },
      {
        property: "og:description",
        content: loaderData?.recipe.description ?? "Discover beginner recipes with CookMate AI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecipeDetails,
});
function RecipeDetails() {
  const { recipe: r } = Route.useLoaderData();
  useEffect(() => { recordRecipeView(r.id); }, [r.id]);
  return (
    <SiteShell>
      <main className="page-width detail-page">
        <Link to="/recipes" className="back-link">
          <ArrowLeft size={15} />
          Back to recipes
        </Link>
        <div className="detail-top">
          <img className="detail-image" src={r.image} alt={r.title} />
          <div className="detail-copy">
            <span className="eyebrow">
              {r.cuisine} · {r.category} · {r.difficulty}
            </span>
            <h1>{r.title}</h1>
            <p>{r.description}</p>
            <div className="detail-stats">
              <div>
                <span>Preparation</span>
                <strong>{r.prep} minutes</strong>
              </div>
              <div>
                <span>Cooking</span>
                <strong>{r.cook} minutes</strong>
              </div>
              <div>
                <span>Difficulty</span>
                <strong>{r.difficulty}</strong>
              </div>
              <div>
                <span>Servings</span>
                <strong>{r.servings} people</strong>
              </div>
            </div>
            <div className="tag-list">
              {r.tags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            {r.additionalTime && <p className="recipe-resting">Additional time: {r.additionalTime}</p>}
            <Button asChild variant="hero">
              <Link to="/cook/$recipeId" params={{ recipeId: r.id }}>
                <Mic />
                Cook with AI
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
        <div className="recipe-content">
          <section>
            <h2>What you’ll need</h2>
            <p className="text-xs text-muted-foreground mb-2">For {r.servings} servings</p>
            <IngredientList recipe={r} />
            <div className="recipe-information">
              <h2>Equipment</h2>
              <ul>{r.equipment.map((item) => <li key={item}>{item}</li>)}</ul>
              <h2>Cooking temperature</h2>
              <p>{r.temperature}</p>
              <h2>Estimated nutrition</h2>
              <p className="nutrition-note">Per serving · Estimates, not exact values</p>
              <dl className="nutrition-grid">
                <div><dt>Energy</dt><dd>{r.nutrition.calories} kcal</dd></div>
                <div><dt>Protein</dt><dd>{r.nutrition.protein} g</dd></div>
                <div><dt>Carbohydrates</dt><dd>{r.nutrition.carbs} g</dd></div>
                <div><dt>Fat</dt><dd>{r.nutrition.fat} g</dd></div>
              </dl>
              <p className="nutrition-note">{r.nutrition.label}</p>
              {r.dietary.length > 0 && <p className="nutrition-note">Dietary tags assume the listed ingredients. Check packaged foods for allergens and certified gluten-free labels where needed.</p>}
            </div>
          </section>
          <section>
            <h2>Let’s make it</h2>
            {r.steps.map((s, i) => (
              <div className="instruction-row" key={s.title}>
                <span className="step-number">{i + 1}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.instruction}</p>
                  <div className="tip">
                    <Lightbulb />
                    {s.tip}
                  </div>
                </div>
              </div>
            ))}
            <div className="recipe-information">
              <h2>Cook’s tips</h2>
              <ul>{r.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
              <h2>Common mistakes & fixes</h2>
              {r.mistakes.map((m) => <div className="recipe-fix" key={m.problem}><h3>{m.problem}</h3><p>{m.fix}</p></div>)}
              <h2>Food safety</h2>
              <ul>{r.safety.map((s) => <li key={s}>{s}</li>)}</ul>
              <p className="recipe-attribution">Safety guidance: <a href="https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures" target="_blank" rel="noreferrer">FoodSafety.gov temperatures</a> · <a href="https://www.foodsafety.gov/blog/leftovers-gift-keeps-giving" target="_blank" rel="noreferrer">Leftover storage</a></p>
              {r.source && <p className="recipe-attribution"><a href={r.source.url} target="_blank" rel="noreferrer">{r.source.name}</a> · Quantities and guidance adapted for home cooking.</p>}
            </div>
          </section>
        </div>
      </main>
    </SiteShell>
  );
}
