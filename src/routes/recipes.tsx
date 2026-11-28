import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { Discovery } from "@/components/discovery";
export const Route = createFileRoute("/recipes")({
  head: () => ({
    meta: [
      { title: "Beginner recipes — CookMate AI" },
      {
        name: "description",
        content:
          "Find simple breakfast, lunch, dinner, dessert, and healthy recipes. Filter by ingredients, difficulty, and cooking time.",
      },
      { property: "og:title", content: "Beginner recipes — CookMate AI" },
      {
        property: "og:description",
        content:
          "Six approachable recipes with complete ingredients and step-by-step cooking guidance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Recipes,
});
function Recipes() {
  return (
    <SiteShell>
      <main>
        <Discovery />
      </main>
    </SiteShell>
  );
}
