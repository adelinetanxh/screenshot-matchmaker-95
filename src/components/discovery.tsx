import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search, Utensils, Coffee, Soup, CookingPot, CakeSlice, Leaf, Clock, Signal, Sprout, X, ArrowRight, Shuffle, ChevronLeft, ChevronRight, Mic, Globe } from "lucide-react";
import { Button } from "./ui/button";
import { categories, recipes } from "@/lib/recipes";
import { defaultFilters, PAGE_SIZE, paginateRecipes, searchCatalog, type DiscoveryFilters } from "@/lib/recipe-search";
import { readRecipeHistory, type RecipeHistory } from "@/lib/recipe-history";

const categoryIcons = { "All recipes": Utensils, Breakfast: Coffee, Lunch: Soup, Dinner: CookingPot, "Asian cuisine": Globe, "Western cuisine": Globe, "Vegetarian Meals": Sprout, Desserts: CakeSlice, "Healthy Meals": Leaf };
const cuisines = [...new Set(recipes.map((r) => r.cuisine))].sort();
export function Discovery({ home = false }: { home?: boolean }) {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(defaultFilters);
  const [page, setPage] = useState(1);
  const [view, setView] = useState("all");
  const [history, setHistory] = useState<RecipeHistory>({ recent: [], views: {} });
  useEffect(() => { setHistory(readRecipeHistory()); }, []);
  const update = <K extends keyof DiscoveryFilters>(key: K, value: DiscoveryFilters[K]) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };
  const searched = searchCatalog(recipes, filters, history.views);
  const filtered = view === "featured" ? searched.filter((r) => r.featured) : view === "recent" ? searched.filter((r) => history.recent.includes(r.id)).sort((a, b) => history.recent.indexOf(a.id) - history.recent.indexOf(b.id)) : searched;
  const pages = Math.ceil(filtered.length / PAGE_SIZE);
  const currentPage = Math.min(page, pages || 1);
  const visible = paginateRecipes(filtered, home ? 1 : currentPage);
  const reset = () => { setFilters(defaultFilters); setView("all"); setPage(1); };
  return (
    <section className="discovery page-width" id="recipes">
      <div className="section-top">
        <div>
          <span className="eyebrow">{recipes.length} recipes · Your everyday kitchen</span>
          <h2>{home ? "What sounds good today?" : "CookMate recipe library"}</h2>
          <p className="section-subtitle">From your first breakfast to a new family favorite.</p>
        </div>
        <div className="search-box">
          <Search />
          <input aria-label="Search recipes" placeholder="Chicken and eggs, or dinner under 30 minutes…" value={filters.query} onChange={(e) => update("query", e.target.value)} />
          {filters.query && <Button variant="ghost" size="icon" aria-label="Clear search" onClick={() => update("query", "")}><X /></Button>}
        </div>
      </div>
      <div className="category-list" aria-label="Recipe categories">
        {categories.map((c) => { const Icon = categoryIcons[c]; return <Button key={c} variant={filters.category === c ? "categoryActive" : "category"} onClick={() => update("category", c)} aria-pressed={filters.category === c}><Icon />{c === "Desserts" ? "Desserts & snacks" : c}</Button>; })}
      </div>
      {!home && <>
        <div className="library-controls">
          <div className="library-views" aria-label="Recipe collections">
            {[['all', 'All recipes'], ['featured', 'Featured'], ['recent', 'Recently viewed']].map(([value, label]) => <Button key={value} variant={view === value ? "categoryActive" : "ghost"} onClick={() => { if (value) setView(value); setPage(1); }} aria-pressed={view === value}>{label}</Button>)}
          </div>
          <Button variant="outline" disabled={!filtered.length} onClick={() => { const pick = filtered[Math.floor(Math.random() * filtered.length)]; if (pick) void navigate({ to: "/recipe/$recipeId", params: { recipeId: pick.id } }); }}><Shuffle />Surprise me</Button>
        </div>
        <div className="library-filters">
          <label>Cuisine<select aria-label="Filter cuisine" value={filters.cuisine} onChange={(e) => update("cuisine", e.target.value)}><option>All cuisines</option>{cuisines.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label>Difficulty<select aria-label="Filter difficulty" value={filters.difficulty} onChange={(e) => update("difficulty", e.target.value)}><option>All levels</option><option>Beginner</option><option>Easy</option><option>Intermediate</option></select></label>
          <label>Preparation<select aria-label="Filter preparation time" value={filters.maxPreparation} onChange={(e) => update("maxPreparation", Number(e.target.value))}><option value={0}>Any prep time</option><option value={10}>Up to 10 minutes</option><option value={20}>Up to 20 minutes</option><option value={30}>Up to 30 minutes</option></select></label>
          <label>Total active time<select aria-label="Filter cooking time" value={filters.maxTime} onChange={(e) => update("maxTime", Number(e.target.value))}><option value={0}>Any active time</option><option value={15}>Up to 15 minutes</option><option value={30}>Up to 30 minutes</option><option value={60}>Up to 60 minutes</option></select></label>
          <label>Dietary preference<select aria-label="Filter dietary preference" value={filters.dietary} onChange={(e) => update("dietary", e.target.value)}><option>Any diet</option><option>Vegetarian</option><option>Vegan</option><option>Dairy-free</option><option>Gluten-free</option></select></label>
          <label>Sort by<select aria-label="Sort recipes" value={filters.sort} onChange={(e) => update("sort", e.target.value)}><option value="popular">Popularity</option><option value="fastest">Cooking time</option></select></label>
        </div>
        <div className="results-bar"><p aria-live="polite">{filtered.length} {filtered.length === 1 ? "recipe" : "recipes"}{filtered.length > 0 && ` · Showing ${(currentPage - 1) * PAGE_SIZE + 1}–${Math.min(currentPage * PAGE_SIZE, filtered.length)}`}</p><Button variant="ghost" size="sm" onClick={reset}><X />Reset filters</Button></div>
      </>}
      <div className="recipe-grid">
        {visible.map((r) => <article className="recipe-card" key={r.id}>
          <Link to="/recipe/$recipeId" params={{ recipeId: r.id }} className="recipe-image-wrap" aria-label={`View ${r.title}`}><img src={r.image} alt={r.title} loading="lazy" /><span className="difficulty-label"><Sprout size={12} />{r.difficulty}</span></Link>
          <div className="recipe-body">
            <span className="recipe-category">{r.cuisine} · {r.category === "Desserts" ? "Desserts & snacks" : r.category}</span>
            <h3><Link to="/recipe/$recipeId" params={{ recipeId: r.id }}>{r.title}</Link></h3>
            <div className="recipe-meta"><span><Clock />{r.prep + r.cook} min</span><span><Signal />{r.difficulty}</span><span><Utensils />{r.servings} servings</span></div>
            {r.additionalTime && <p className="additional-time">+ {r.additionalTime}</p>}
            <div className="card-bottom"><span>{r.dietary[0] ?? r.tags[0] ?? "Home favorite"}</span><Button asChild variant="link" size="sm"><Link to="/cook/$recipeId" params={{ recipeId: r.id }} aria-label={`Cook ${r.title} with AI`}><Mic size={14} />Cook with AI</Link></Button></div>
          </div>
        </article>)}
      </div>
      {!filtered.length && <div className="empty-state"><Soup className="mx-auto mb-4 text-primary" /><h3 className="font-display text-xl">{view === "recent" && !history.recent.length ? "Your kitchen story starts here" : "Nothing matches just yet"}</h3><p className="text-sm text-muted-foreground mt-2 mb-5">{view === "recent" && !history.recent.length ? "No recently viewed recipes." : "Try another ingredient or loosen your filters."}</p><Button variant="outline" onClick={reset}>Browse all recipes</Button></div>}
      {!home && pages > 1 && <nav className="recipe-pagination" aria-label="Recipe pagination"><Button variant="outline" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}><ChevronLeft />Previous</Button><span>Page {currentPage} of {pages}</span><Button variant="outline" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next<ChevronRight /></Button></nav>}
      {home && <div className="flex justify-center mt-7"><Button variant="link" asChild><Link to="/recipes">Explore all {recipes.length} recipes<ArrowRight /></Link></Button></div>}
    </section>
  );
}
