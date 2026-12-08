export function measurablePath(path: string) {
  return (
    path.length <= 600 &&
    !path.includes("?") &&
    !path.includes("#") &&
    /^\/(?:articles(?:\/[^/]+)?|category\/[^/]+|lookbook|current-issue|about|contacts|advertise|where-to-find|subscribe|archive|collaboration|shopping|photovogue|video|careers|privacy-policy|user-agreement|account)?$/.test(
      path,
    )
  );
}
export function durationLabel(ms: number) {
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} мин ${s % 60} с` : `${s} с`;
}
