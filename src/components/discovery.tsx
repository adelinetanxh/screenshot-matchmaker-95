import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Search,
  Utensils,
  Coffee,
  Soup,
  CookingPot,
  CakeSlice,
  Leaf,
  Clock,
  Signal,
  ArrowUpRight,
  Sprout,
  X,
  ArrowRight,
} from "lucide-react";
import { Button } from "./ui/button";
import { categories, filterRecipes, type Category } from "@/lib/recipes";
const icons = [Utensils, Coffee, Soup, CookingPot, CakeSlice, Leaf];
export function Discovery({ home = false }: { home?: boolean }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category>("All recipes");
  const [difficulty, setDifficulty] = useState("All levels");
  const [maxTime, setMaxTime] = useState(0);
  const filtered = filterRecipes(query, category, difficulty, maxTime);
  return (
    <section className="discovery page-width" id="recipes">
      <div className="section-top">
        <div>
          <h2>{home ? "What sounds good today?" : "Find your next kitchen win"}</h2>
          <p className="section-subtitle">Simple ingredients. Small steps. Something delicious.</p>
        </div>
        <div className="search-box">
          <Search />
          <input
            aria-label="Search recipes"
            placeholder="Search recipes or ingredients..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <Button
              variant="ghost"
              size="icon"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      <div className="category-list" aria-label="Recipe categories">
        {categories.map((c, i) => {
          const Icon = icons[i] ?? Utensils;
          return (
            <Button
              key={c}
              variant={category === c ? "categoryActive" : "category"}
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
            >
              <Icon />
              {c}
            </Button>
          );
        })}
      </div>
      {!home && (
        <div className="filter-bar">
          <p className="text-xs text-muted-foreground">
            {filtered.length} recipes to feel good about
          </p>
          <div className="flex gap-2">
            <select
              aria-label="Filter difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option>All levels</option>
              <option>Beginner</option>
              <option>Easy</option>
            </select>
            <select
              aria-label="Filter cooking time"
              value={maxTime}
              onChange={(e) => setMaxTime(Number(e.target.value))}
            >
              <option value={0}>Any cooking time</option>
              <option value={15}>15 minutes or less</option>
              <option value={30}>30 minutes or less</option>
            </select>
          </div>
        </div>
      )}
      <div className="recipe-grid">
        {filtered.map((r) => (
          <article className="recipe-card" key={r.id}>
            <Link
              to="/recipe/$recipeId"
              params={{ recipeId: r.id }}
              className="recipe-image-wrap"
              aria-label={`View ${r.title}`}
            >
              <img src={r.image} alt={r.title} loading="lazy" />
              <span className="difficulty-label">
                <Sprout size={12} />
                {r.difficulty} friendly
              </span>
            </Link>
            <div className="recipe-body">
              <span className="recipe-category">{r.category}</span>
              <h3>
                <Link to="/recipe/$recipeId" params={{ recipeId: r.id }}>
                  {r.title}
                </Link>
              </h3>
              <div className="recipe-meta">
                <span>
                  <Clock />
                  {r.prep + r.cook} min
                </span>
                <span>
                  <Signal />
                  {r.difficulty}
                </span>
                <span>
                  <Utensils />
                  {r.servings} servings
                </span>
              </div>
              <div className="card-bottom">
                <span>{r.tags[0]}</span>
                <Link to="/recipe/$recipeId" params={{ recipeId: r.id }}>
                  Let’s make it <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <Soup className="mx-auto mb-4 text-primary" />
          <h3 className="font-display text-xl">Nothing on the menu just yet</h3>
          <p className="text-sm text-muted-foreground mt-2 mb-5">
            Try another ingredient or loosen your filters.
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setQuery("");
              setCategory("All recipes");
              setDifficulty("All levels");
              setMaxTime(0);
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
      {home && (
        <div className="flex justify-center mt-7">
          <Button variant="link" asChild>
            <Link to="/recipes">
              Explore all recipes <ArrowRight />
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}
