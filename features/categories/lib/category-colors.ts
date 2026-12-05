const legacyCategoryColors = [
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
// Serialized colors use approved hex values; CSS primitives own visual usage elsewhere.
export const categoryColors = [
  "#801D3D", "#711A36", "#61162E", "#4F1226", "#626B4D", "#4A513B",
  "#380D1B", "#565E44", "#3D4230", "#2B2F22",
];
// Existing saved category settings remain valid until an editor chooses a replacement.
export const supportedCategoryColors = [...categoryColors, ...legacyCategoryColors];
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
