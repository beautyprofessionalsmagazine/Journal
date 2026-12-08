import type { Asset } from "./model";
import { assetLabels } from "./labels";
export function assetName(asset: Asset) {
  return (
    asset.name ||
    `${assetLabels[asset.kind]}${asset.width ? ` ${asset.width} × ${asset.height}` : ""}`
  );
}
