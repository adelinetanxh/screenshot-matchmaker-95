import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Mic, Lightbulb } from "lucide-react";
import { getRecipe } from "@/lib/recipes";
import { SiteShell } from "@/components/site-shell";
import { IngredientList } from "@/components/ingredient-list";
import { Button } from "@/components/ui/button";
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
              {r.category} · {r.difficulty} friendly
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
            <Button asChild variant="hero">
              <Link to="/cook/$recipeId" params={{ recipeId: r.id }}>
                <Mic />
                Cook with your AI chef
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
          </section>
        </div>
      </main>
    </SiteShell>
  );
}
