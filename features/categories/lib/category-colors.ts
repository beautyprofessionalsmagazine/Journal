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
  "#801D3D", "#626B4D", "#356DA0", "#98600F", "#34774D", "#6C4B94",
  "#B83D3D", "#247C86", "#A34172", "#746044", "#4D5970", "#333333",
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

export const isCategoryColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);
function luminance(hex: string) {
  const values = hex.slice(1).match(/../g)!.map(channel => { const c = parseInt(channel,16)/255; return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4; });
  return .2126*values[0]+.7152*values[1]+.0722*values[2];
}
export function colorInk(hex: string) { return luminance(hex) > .179 ? "#111111" : "#FFFFFF"; }
/** Light tags keep arbitrary editor-selected hues readable. */
export function categoryTextColor(hex: string) {
  if(!isCategoryColor(hex)) return categoryColors[0];
  let channels=hex.slice(1).match(/../g)!.map(c=>parseInt(c,16));
  let result=hex;
  while(luminance(result)>.12) { channels=channels.map(c=>Math.floor(c*.9));result="#"+channels.map(c=>c.toString(16).padStart(2,"0")).join(""); }
  return result;
}
