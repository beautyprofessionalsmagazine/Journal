import type { CSSProperties } from "react";
import type { AdTurn, Asset } from "./model";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((offset) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const light = "#f6ece6";
const dark = "#2a1a1e";
export function labelInk(edge: string) {
  const y = luminance(edge);
  if (y > 0.22 && (y + 0.05) / (luminance(dark) + 0.05) >= 4.5) return dark;
  if (y <= 0.22 && (luminance(light) + 0.05) / (y + 0.05) >= 4.5) return light;
  // Neither reference ink has AA contrast on some midtones.
  return y >= 0.175 ? "#000000" : "#ffffff";
}

export function creativeSource(asset: Asset, motion: boolean) {
  return !motion && asset.kind === "animated" ? asset.fallbackUrl || asset.url : asset.url;
}

function fileStyle(asset: Asset, device: "desktop" | "phone", motion: boolean) {
  const { edgeLeft, edgeRight, width, height } = asset;
  const hex = /^#[a-f0-9]{6}$/i;
  const known = edgeLeft && edgeRight && hex.test(edgeLeft) && hex.test(edgeRight);
  return {
    [`--${device}-image`]: known ? `url(${JSON.stringify(creativeSource(asset, motion))})` : "none",
    [`--${device}-width`]: width + "px",
    [`--${device}-ratio`]: `${width} / ${height}`,
    [`--${device}-left`]: known ? edgeLeft : undefined,
    [`--${device}-right`]: known ? edgeRight : undefined,
    [`--${device}-ink-left`]: known ? labelInk(edgeLeft) : light,
    [`--${device}-ink-right`]: known ? labelInk(edgeRight) : light,
    [`--${device}-padding`]: known ? "0px" : "8px",
    [`--${device}-outline`]: known ? "none" : "1px solid rgb(255 255 255 / .16)",
  };
}

export function bannerStyle(turn: AdTurn, motion: boolean): CSSProperties {
  return {
    ...fileStyle(turn.desktop, "desktop", motion),
    ...fileStyle(turn.mobile, "phone", motion),
  };
}
