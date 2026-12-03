"use client";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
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
  const [expanded, setExpanded] = useState(value);
  const encode = (category: string, sub = "") =>
    JSON.stringify([category, sub]);
  return (
    <div>
      <input type="hidden" name="category" value={value} />
      <input type="hidden" name="subcategory" value={subcategory} />
      <Select
        label="Категория"
        value={encode(value, subcategory)}
        onHighlight={(key) => {
          const [category] = JSON.parse(key);
          setExpanded(category);
        }}
        onChange={(key) => {
          const [category, sub] = JSON.parse(key);
          onChange(category, sub);
        }}
        options={[
          { value: encode(""), label: "Все категории" },
          ...categories.flatMap((category) => [
            {
              value: encode(category.name),
              label: category.name,
              display: (
                <CategoryPill name={category.name} color={category.color} />
              ),
              icon: category.subcategories.length ? (
                <ChevronRight size={14} aria-hidden="true" />
              ) : undefined,
            },
            ...(category.name === expanded ||
            (category.name === value && subcategory)
              ? category.subcategories.map((sub) => ({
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
              : []),
          ]),
        ]}
      />
    </div>
  );
}
