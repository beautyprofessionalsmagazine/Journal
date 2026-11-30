/** No credentials, protocol-relative URLs, control characters or pasted citation suffixes. */
export function isSafeArticleLink(value: string) {
  const href = value.trim();
  if (!href || /[\u0000-\u0020\\]/.test(href) || /\(date|%28date/i.test(href))
    return false;
  if (href.startsWith("#")) return true;
  if (href.startsWith("/")) return !href.startsWith("//");
  try {
    const u = new URL(href);
    if (u.protocol === "mailto:")
      return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u.pathname);
    return (
      ["https:", "http:"].includes(u.protocol) &&
      !u.username &&
      !u.password &&
      !!u.hostname &&
      !u.hostname.includes("@")
    );
  } catch {
    return false;
  }
}
export function normalizeArticleLink(value: string) {
  const href = value.trim();
  if (/^[^\s@/:]+@[^\s@/]+\.[^\s@/]+$/.test(href)) return `mailto:${href}`;
  return !href ||
    href.startsWith("/") ||
    href.startsWith("#") ||
    /^[a-z][a-z0-9+.-]*:/i.test(href)
    ? href
    : `https://${href}`;
}
