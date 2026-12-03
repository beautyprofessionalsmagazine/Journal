export const categoryColors = [
  "#69447d",
  "#85452f",
  "#286957",
  "#8a3658",
  "#395d85",
  "#716126",
  "#3A2640",
  "#6E5A68",
  "#763f61",
  "#385b65",
  "#4c6443",
  "#7b4f3d",
  "#5c5688",
  "#8b3d45",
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
