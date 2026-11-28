import { createFileRoute } from "@tanstack/react-router";
import { SiteShell } from "@/components/site-shell";
import { Discovery } from "@/components/discovery";
export const Route = createFileRoute("/recipes")({
  head: () => ({
    meta: [
      { title: "100 Home Cooking Recipes — CookMate AI" },
      {
        name: "description",
        content:
          "Explore 100 complete home cooking recipes. Search ingredients and filter cuisine, meals, dietary preferences, preparation time and difficulty. Cook any recipe with AI.",
      },
      { property: "og:title", content: "100 Home Cooking Recipes — CookMate AI" },
      {
        property: "og:description",
        content:
          "100 distinct recipes with food photographs, complete ingredients, equipment, estimated nutrition, food safety and step-by-step AI cooking guidance.",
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
