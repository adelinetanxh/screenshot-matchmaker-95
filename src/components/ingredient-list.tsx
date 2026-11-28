import type { Recipe } from "@/lib/recipes";
export function IngredientList({ recipe }: { recipe: Recipe }) {
  return (
    <div className="ingredient-list">
      {recipe.ingredients.map((i) => (
        <div className="ingredient-row" key={i.name}>
          <label>
            <input type="checkbox" />
            {i.name}
          </label>
          <span>{i.amount}</span>
        </div>
      ))}
    </div>
  );
}
