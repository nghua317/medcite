export function parsePmid(input: unknown): string | null {
  const value = typeof input === "number" && Number.isSafeInteger(input)
    ? String(input)
    : typeof input === "string" ? input.trim() : "";
  if (value.length > 500) return null;
  const direct = value.match(/^(?:PMID:\s*)?([1-9]\d{0,11})$/i);
  if (direct) return direct[1];
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    if (url.host !== "pubmed.ncbi.nlm.nih.gov" || url.username || url.password) return null;
    return url.pathname.match(/^\/([1-9]\d{0,11})\/?$/)?.[1] ?? null;
  } catch {
    return null;
  }
}
