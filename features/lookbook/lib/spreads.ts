export type Spread = [number | null, number | null];

export function magazineSpreads(count: number): Spread[] {
  if (count < 1) return [];
  const spreads: Spread[] = [[null, 1]];
  for (let i = 2; i < count; i += 2)
    spreads.push([i, i + 1 < count ? i + 1 : null]);
  if (count > 1) spreads.push([count, null]);
  return spreads;
}
