import type { MetadataProviderResult } from "./types";

const NCBI_BASE_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const CROSSREF_BASE_URL = "https://api.crossref.org/works";
const PROVIDER_TIMEOUT_MS = 10_000;

async function getJson(url: URL): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
  });

  if (response.status === 404) return undefined;
  if (!response.ok) {
    throw new Error(`Metadata provider returned HTTP ${response.status}`);
  }

  return response.json();
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function extractYear(value: string): string {
  return value.match(/\b\d{4}\b/)?.[0] ?? "";
}

function formatCrossrefName(author: CrossrefAuthor) {
  const initials = (author.given ?? "")
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase())
    .join("");
  return [author.family, initials].filter(Boolean).join(" ") || author.name || "";
}

export async function findInPubMed(doi: string): Promise<MetadataProviderResult | null> {
  const searchUrl = new URL(`${NCBI_BASE_URL}/esearch.fcgi`);
  searchUrl.searchParams.set("db", "pubmed");
  searchUrl.searchParams.set("term", `${doi}[AID]`);
  searchUrl.searchParams.set("retmode", "json");
  searchUrl.searchParams.set("retmax", "2");

  const searchPayload = asRecord(await getJson(searchUrl));
  const searchResult = asRecord(searchPayload?.esearchresult);
  const ids = asStringList(searchResult?.idlist);
  if (ids.length === 0) return null;

  return getPubMedSummary(ids, doi);
}

export async function findInPubMedByPmid(pmid: string) {
  return getPubMedSummary([pmid]);
}

function articleDoi(summary: Record<string, unknown>) {
  const ids = Array.isArray(summary.articleids) ? summary.articleids : [];
  return asString(ids.map(asRecord).find((item) => asString(item?.idtype).toLowerCase() === "doi")?.value);
}

async function getPubMedSummary(ids: string[], doi?: string): Promise<MetadataProviderResult | null> {
  const summaryUrl = new URL(`${NCBI_BASE_URL}/esummary.fcgi`);
  summaryUrl.searchParams.set("db", "pubmed");
  summaryUrl.searchParams.set("id", ids.join(","));
  summaryUrl.searchParams.set("retmode", "json");

  const payload = await getJson(summaryUrl);
  if (payload === undefined) return null;
  const summaryPayload = asRecord(payload);
  const summaryRoot = asRecord(summaryPayload?.result);
  if (!summaryRoot || (summaryPayload && "error" in summaryPayload)) {
    throw new Error("PubMed returned an invalid summary response");
  }
  const summaries = ids
    .flatMap((id) => {
      const summary = asRecord(summaryRoot[id]);
      return summary && !summary.error ? [{ id, summary }] : [];
    });

  const selected = doi
    ? summaries.find(({ summary }) => articleDoi(summary).toLowerCase() === doi.toLowerCase()) ??
      (ids.length === 1 && summaries[0] && !articleDoi(summaries[0].summary) ? summaries[0] : undefined)
    : summaries[0];
  if (!selected) return null;
  const { id, summary } = selected;

  const journal = asString(summary.fulljournalname) || asString(summary.source);
  const journalAbbreviation = asString(summary.source);
  const publicationTypes = asStringList(summary.pubtype);
  const languageValues = asStringList(summary.lang);
  const language = languageValues[0] ?? "";
  const title = asString(summary.title);
  const authors = Array.isArray(summary.authors)
    ? summary.authors
        .map((author) => asString(asRecord(author)?.name))
        .filter(Boolean)
    : [];

  const metadata = {
    doi: articleDoi(summary) || doi || "",
    title,
    authors,
    journal,
    year: extractYear(asString(summary.pubdate)),
    publicationDate: asString(summary.pubdate),
    electronicPublicationDate: asString(summary.epubdate),
    pubmedId: id,
    journalAbbreviation,
    volume: asString(summary.volume),
    issue: asString(summary.issue),
    pages: asString(summary.pages),
    language: language || undefined,
    publicationTypes,
  };

  const normalizedLanguage = language.toLowerCase();
  const hasPublicationTypes = publicationTypes.length > 0;
  const isJournalArticleType = publicationTypes.some(
    (type) => type.trim().toLowerCase() === "journal article",
  );
  return {
    metadata,
    isJournalArticle:
      (!normalizedLanguage || ["en", "eng", "english"].includes(normalizedLanguage)) &&
      (hasPublicationTypes ? isJournalArticleType : Boolean(journal)),
  };
}

type CrossrefAuthor = { given?: string; family?: string; name?: string };

export async function findInCrossref(
  doi: string,
): Promise<MetadataProviderResult | null> {
  const url = new URL(`${CROSSREF_BASE_URL}/${encodeURIComponent(doi)}`);
  const payload = asRecord(await getJson(url));
  const message = asRecord(payload?.message);
  const canonicalDoi = asString(message?.DOI);
  if (!message || canonicalDoi.toLowerCase() !== doi.toLowerCase()) return null;

  const titles = Array.isArray(message.title) ? message.title : [];
  const journals = Array.isArray(message["container-title"])
    ? message["container-title"]
    : [];
  const authors = Array.isArray(message.author)
    ? (message.author as CrossrefAuthor[]).map(formatCrossrefName).filter(Boolean)
    : [];
  const date = asRecord(message["published-print"]) ??
    asRecord(message["published-online"]) ??
    asRecord(message.created);
  const onlineDate = asRecord(message["published-online"]);
  const printDate = asRecord(message["published-print"]);
  const dateParts = Array.isArray(date?.["date-parts"])
    ? (date?.["date-parts"] as unknown[])[0]
    : undefined;
  const year = Array.isArray(dateParts) ? String(dateParts[0] ?? "") : "";
  const printDateParts = Array.isArray(printDate?.["date-parts"])
    ? (printDate?.["date-parts"] as unknown[])[0]
    : undefined;
  const onlineDateParts = Array.isArray(onlineDate?.["date-parts"])
    ? (onlineDate?.["date-parts"] as unknown[])[0]
    : undefined;
  const formatDateParts = (parts: unknown) => {
    if (!Array.isArray(parts) || parts.length === 0) return "";
    const [dateYear, dateMonth, dateDay] = parts;
    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    return [
      String(dateYear),
      typeof dateMonth === "number" ? monthNames[dateMonth - 1] : "",
      typeof dateDay === "number" ? String(dateDay) : "",
    ].filter(Boolean).join(" ");
  };
  const pages = asString(message.page) || asString(message["article-number"]);
  const articleType = asString(message.type);
  const language = asString(message.language);

  return {
    metadata: {
      doi: canonicalDoi,
      title: asString(titles[0]),
      authors,
      journal: asString(journals[0]),
      journalAbbreviation: asString(
        (Array.isArray(message["short-container-title"])
          ? message["short-container-title"]
          : [])[0],
      ),
      year,
      publicationDate: formatDateParts(printDateParts) || formatDateParts(dateParts),
      electronicPublicationDate: formatDateParts(onlineDateParts),
      pubmedId: "",
      volume: asString(message.volume),
      issue: asString(message.issue),
      pages,
      language: language || undefined,
      publicationTypes: articleType ? [articleType] : [],
    },
    isJournalArticle:
      articleType === "journal-article" &&
      (!language || ["en", "eng", "english"].includes(language.toLowerCase())),
  };
}
