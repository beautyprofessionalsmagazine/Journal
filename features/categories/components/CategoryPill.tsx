import { categoryColor, categoryTextColor } from "../lib/category-colors";
export function CategoryPill({
  name,
  color = categoryColor(name),
}: {
  name: string;
  color?: string;
}) {
  return (
    <span
      className="category-pill"
      style={{
        color: categoryTextColor(color),
        backgroundColor: `${color}14`,
        border: `1px solid ${color}40`,
      }}
    >
      {name}
    </span>
  );
}
