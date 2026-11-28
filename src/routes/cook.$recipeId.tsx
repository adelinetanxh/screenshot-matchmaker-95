import { createFileRoute, notFound } from "@tanstack/react-router";
import { getRecipe } from "@/lib/recipes";
import { SiteShell } from "@/components/site-shell";
import { CookingSession } from "@/components/cooking-session";
import { useEffect } from "react";
import { recordRecipeView } from "@/lib/recipe-history";
export const Route = createFileRoute("/cook/$recipeId")({
  loader: ({ params }) => {
    const recipe = getRecipe(params.recipeId);
    if (!recipe) throw notFound();
    return { recipe };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Cook ${loaderData?.recipe.title ?? "with your chef"} — CookMate AI` },
      {
        name: "description",
        content: `Cook ${loaderData?.recipe.title ?? "a beginner recipe"} with a patient AI voice chef, written instructions, and a cooking timer.`,
      },
      {
        property: "og:title",
        content: `Cook ${loaderData?.recipe.title ?? "with your chef"} — CookMate AI`,
      },
      {
        property: "og:description",
        content: "Hands-free cooking assistance, clear steps, and confidence in your kitchen.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Cook,
});
function Cook() {
  const { recipe } = Route.useLoaderData();
  useEffect(() => { recordRecipeView(recipe.id); }, [recipe.id]);
  return (
    <SiteShell>
      <CookingSession key={recipe.id} recipe={recipe} />
    </SiteShell>
  );
}
