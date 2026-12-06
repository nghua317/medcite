import type { ArticleMetadata } from "./server/types";

export const citationStyles = {
  ama: "AMA 11th",
  vancouver: "Vancouver",
  nlm: "NLM",
} as const;

export type CitationStyle = keyof typeof citationStyles;
export type FormattedCitation = { text: string; html: string };

export function getMissingCitationFields(metadata: ArticleMetadata) {
  const missing: Array<"authors" | "title" | "journal" | "year"> = [];
  if (!metadata.authors.some((author) => author.trim())) missing.push("authors");
  if (!metadata.title.trim()) missing.push("title");
  if (!journalName(metadata).trim()) missing.push("journal");
  if (!metadata.year.trim()) missing.push("year");
  return missing;
}

function journalName(metadata: ArticleMetadata) {
  return metadata.journalAbbreviation.trim() || metadata.journal;
}

function clean(value: string) {
  return value.replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "");
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function fullPageRange(value: string) {
  return value.replace(/^([A-Za-z]*)(\d+)\s*[-–]\s*([A-Za-z]*)(\d+)$/, (range, prefix: string, start: string, endPrefix: string, end: string) => {
    if (endPrefix && prefix !== endPrefix) return range;
    if (end.length >= start.length) return `${prefix}${start}-${prefix}${end}`;
    const unit = 10 ** end.length;
    const expanded = Math.floor(Number(start) / unit) * unit + Number(end);
    const lastPage = expanded < Number(start) ? expanded + unit : expanded;
    return `${prefix}${start}-${prefix}${String(lastPage).padStart(start.length, "0")}`;
  });
}

function shortenPageRange(value: string) {
  return fullPageRange(value).replace(/^([A-Za-z]*)(\d+)-\1(\d+)$/, (range, prefix: string, first: string, last: string) => {
    if (first.length !== last.length) return range;
    let shared = 0;
    while (shared < last.length - 1 && first[shared] === last[shared]) shared += 1;
    return `${prefix}${first}-${last.slice(shared)}`;
  });
}

export function formatCitation(
  metadata: ArticleMetadata,
  style: CitationStyle,
  { showAllAuthors = false }: { showAllAuthors?: boolean } = {},
): FormattedCitation {
  if (getMissingCitationFields(metadata).length) return { text: "", html: "" };

  const ama = style === "ama";
  const authorNames = metadata.authors.map((name) =>
    clean(name).replace(/\s+(\p{Lu}\.(?:\s*\p{Lu}\.?)*)(?=\s|$)/gu, (_, initials: string) =>
      ` ${initials.replace(/[.\s]/g, "")}`,
    ),
  ).filter(Boolean);
  const authors = authorNames.length > 6 && !(style === "nlm" && showAllAuthors)
    ? [...authorNames.slice(0, ama ? 3 : 6), "et al"].join(", ")
    : authorNames.join(", ");
  const title = clean(metadata.title);
  const start = `${authors}. ${title}${/[!?]$/.test(title) ? "" : "."}`;
  const journal = clean(journalName(metadata));
  const year = metadata.year.trim();
  const date = clean(metadata.publicationDate);
  const formattedDate = !ama && date.split(" ")[0] === year ? date : year;
  const pages = clean(metadata.pages);
  const location = [
    clean(metadata.volume),
    metadata.issue.trim() ? `(${clean(metadata.issue)})` : "",
    pages ? `:${ama ? fullPageRange(pages) : shortenPageRange(pages)}` : "",
  ].join("");
  let end = `${formattedDate}${location ? `;${location}` : ""}.`;
  if (metadata.doi.trim()) end += ama ? ` doi:${metadata.doi.trim()}` : ` doi: ${metadata.doi.trim()}.`;
  if (style === "nlm") {
    const epub = clean(metadata.electronicPublicationDate);
    if (epub && epub !== date) end += ` Epub ${epub}.`;
    if (metadata.pubmedId.trim()) end += ` PMID: ${clean(metadata.pubmedId)}.`;
  }
  return {
    text: `${start} ${journal}. ${end}`,
    html: `${escapeHtml(start)} ${ama ? `<i>${escapeHtml(journal)}</i>` : escapeHtml(journal)}. ${escapeHtml(end)}`,
  };
}

export function formatNlmCitation(metadata: ArticleMetadata, options?: { showAllAuthors?: boolean }) {
  return formatCitation(metadata, "nlm", options).text;
}

export function formatInTextCitation(style: CitationStyle, number = 1): FormattedCitation {
  const index = String(Number.isSafeInteger(number) && number > 0 ? number : 1);
  if (style !== "ama") return { text: `(${index})`, html: `(${index})` };
  return { text: index.replace(/\d/g, (digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]), html: `<sup>${index}</sup>` };
}
