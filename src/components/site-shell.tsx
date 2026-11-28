import { Link, useLocation } from "@tanstack/react-router";
import { ChefHat, ArrowRight, Mic } from "lucide-react";
import { Button } from "./ui/button";
import type { ReactNode } from "react";
export function Logo() {
  return (
    <Link to="/" className="wordmark" aria-label="CookMate AI home">
      <ChefHat className="logo-icon" />
      <span>CookMate</span>
      <span className="logo-ai">AI</span>
    </Link>
  );
}
export function SiteShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <>
      <header className="site-header">
        <div className="page-width header-inner">
          <Logo />
          <nav className="main-nav" aria-label="Main navigation">
            <Link to="/" className={`nav-link ${pathname === "/" ? "active" : ""}`}>
              Home
            </Link>
            <Link
              to="/recipes"
              className={`nav-link ${pathname.startsWith("/recipe") ? "active" : ""}`}
            >
              Recipes
            </Link>
          </nav>
          <Button asChild variant="hero" className="header-cta">
            <Link to="/cook/$recipeId" params={{ recipeId: "tomato-basil-pasta" }}>
              <Mic /> Let’s cook <ArrowRight />
            </Link>
          </Button>
        </div>
      </header>
      {children}
      <footer className="site-footer">
        <div className="page-width footer-inner">
          <Logo />
          <p>A little guidance. A lot more confidence.</p>
          <p>© {2026} CookMate AI</p>
        </div>
      </footer>
    </>
  );
}
