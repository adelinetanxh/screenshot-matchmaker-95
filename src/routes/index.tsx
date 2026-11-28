import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Mic, Sparkles, Check, Sprout, ChefHat, Heart, AudioLines } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteShell } from "@/components/site-shell";
import { Discovery } from "@/components/discovery";
import kitchen from "@/assets/kitchen.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CookMate AI — A little guidance. A lot more confidence." },
      {
        name: "description",
        content:
          "Learn to cook with beginner-friendly recipes and a patient AI voice chef. Discover simple meals and cook step by step.",
      },
      { property: "og:title", content: "CookMate AI — Cook with confidence" },
      {
        property: "og:description",
        content:
          "Your friendly AI chef, simple recipes, and a little more confidence in the kitchen.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Index() {
  return (
    <SiteShell>
      <main>
        <section className="hero">
          <img
            className="hero-photo"
            src={kitchen.url}
            alt="Fresh tomato and basil spaghetti on a sunlit kitchen table"
          />
          <div className="page-width hero-inner">
            <span className="eyebrow">
              <Sparkles size={13} /> Your kitchen companion
            </span>
            <h1>
              Learn to Cook.
              <br />
              Speak to Your Chef.
              <br />
              <em>Cook with Confidence.</em>
            </h1>
            <p className="hero-copy">
              Good food starts with a little confidence.
              <br />
              Meet your patient, always-there AI chef — and turn
              <br className="hidden sm:block" /> everyday ingredients into something you’re proud
              of.
            </p>
            <div className="hero-actions">
              <Button asChild variant="hero">
                <Link to="/cook/$recipeId" params={{ recipeId: "tomato-basil-pasta" }}>
                  <Mic />
                  Start Cooking <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-12 px-5">
                <Link to="/recipes">Explore recipes</Link>
              </Button>
            </div>
            <p className="hero-note">
              <Check size={13} />
              No experience needed <span className="mx-1">·</span> No app to install{" "}
              <span className="mx-1">·</span> Just you & your kitchen
            </p>
          </div>
          <div className="hero-caption">
            <span className="caption-icon">
              <AudioLines size={19} />
            </span>
            <div>
              <strong>“What should I do next, Chef?”</strong>
              <p>A little help, right when you need it.</p>
            </div>
          </div>
        </section>
        <div className="assurance-strip">
          <span>
            <Sprout />
            Made for beginners
          </span>
          <span>
            <Mic />
            Your voice, your pace
          </span>
          <span>
            <ChefHat />
            Guidance at every step
          </span>
          <span>
            <Heart />
            Real food. Real confidence.
          </span>
        </div>
        <Discovery home />
        <section className="pace-band">
          <div className="page-width pace-inner">
            <div>
              <h2>Your kitchen. Your pace.</h2>
              <p>No rush, no pressure. Just one delicious step at a time.</p>
            </div>
            <Button variant="hero" asChild>
              <Link to="/cook/$recipeId" params={{ recipeId: "scrambled-eggs" }}>
                <ChefHat /> Cook something simple <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </SiteShell>
  );
}
