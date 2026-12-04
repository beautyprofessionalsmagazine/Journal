"use client";
import { Shapes } from "lucide-react";
import { Select } from "@/shared/components/ui";
import { CategoryPill } from "./CategoryPill";
import type { CategorySettingsValue } from "../types/category-settings";

export function CategoryFilter({
  categories,
  value,
  subcategory,
  onChange,
}: {
  categories: CategorySettingsValue[];
  value: string;
  subcategory: string;
  onChange: (category: string, subcategory: string) => void;
}) {
  const encode = (category: string, sub = "") =>
    JSON.stringify([category, sub]);
  return (
    <div>
      <input type="hidden" name="category" value={value} />
      <input type="hidden" name="subcategory" value={subcategory} />
      <Select
        label="Категория"
        value={encode(value, subcategory)}
        onChange={(key) => {
          const [category, sub] = JSON.parse(key);
          onChange(category, sub);
        }}
        options={[
          { value: encode(""), label: "Все категории", icon: <Shapes size={16} aria-hidden="true" /> },
          ...categories.map((category) => (
            {
              value: encode(category.name),
              label: category.name,
              display: (
                <CategoryPill name={category.name} color={category.color} />
              ),
              children: category.subcategories.map((sub) => ({
                  value: encode(category.name, sub),
                  label: `${category.name}: ${sub}`,
                  display: (
                    <span className="category-suboption">
                      <CategoryPill
                        name={sub}
                        color={
                          category.subcategoryColors[sub] || category.color
                        }
                      />
                    </span>
                  ),
                }))
              ,
            })),
        ]}
      />
    </div>
  );
}
