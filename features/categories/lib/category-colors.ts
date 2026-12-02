export const categoryColors = [
  "#69447d",
  "#85452f",
  "#286957",
  "#8a3658",
  "#395d85",
  "#716126",
];
export function categoryColor(name: string) {
  const names = [
    "Fashion",
    "Runway",
    "Shopping",
    "Beauty",
    "Culture",
    "Living",
  ];
  return categoryColors[Math.max(0, names.indexOf(name))];
}
