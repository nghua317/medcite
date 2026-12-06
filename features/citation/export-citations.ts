import type { ArticleMetadata } from "./server/types";
import { fullPageRange } from "./format-citation.ts";

const pageRange = /^([A-Za-z]*\d+)-([A-Za-z]*\d+)$/;

function singleLine(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function authorParts(name: string) {
  return singleLine(name).match(/^(.+?) ([A-Z]{1,4})(?: (Jr|Sr|II|III|IV))?$/);
}

export function exportRis(articles: ArticleMetadata[]) {
  return articles.map((article) => {
    const pages = fullPageRange(singleLine(article.pages));
    const range = pages.match(pageRange);
    const start = range?.[1] ?? pages;
    const end = range?.[2] ?? "";
    const fields = [
      ["TI", article.title], ["JF", article.journal], ["JA", article.journalAbbreviation],
      ["PY", article.year], ["DA", article.publicationDate], ["VL", article.volume],
      ["IS", article.issue], ["SP", start], ["EP", end], ["DO", article.doi],
      ["AN", article.pubmedId],
    ];
    const authors = article.authors.map(singleLine).filter(Boolean).map((name) => {
      const parts = authorParts(name);
      return parts ? parts.slice(1).filter(Boolean).join(", ") : name;
    });
    const lines = ["TY  - JOUR", ...authors.map((name) => `AU  - ${name}`)];
    for (const [tag, value] of fields) {
      if (singleLine(value)) lines.push(`${tag}  - ${singleLine(value)}`);
    }
    return [...lines, "ER  - "].join("\r\n");
  }).join("\r\n\r\n");
}

function escapeBibtex(value: string) {
  const escapes: Record<string, string> = {
    "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "%": "\\%", "&": "\\&",
    "_": "\\_", "#": "\\#", "$": "\\$", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}",
  };
  return singleLine(value).replace(/[\\{}%&_#$~^]/g, (character) => escapes[character]);
}

export function exportBibtex(articles: ArticleMetadata[]) {
  const counts = new Map<string, number>();
  return articles.map((article) => {
    const authors = article.authors.map(singleLine).filter(Boolean);
    const firstAuthor = authors[0] ?? "";
    const authorKey = (authorParts(firstAuthor)?.[1] ?? firstAuthor).normalize("NFKD")
      .replace(/[^a-z0-9]/gi, "").toLowerCase() || "article";
    const base = `${authorKey}${article.year.replace(/\D/g, "")}`;
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    const key = count === 1 ? base : `${base}-${count}`;
    const fields = [
      ["title", article.title], ["journal", article.journal.trim() || article.journalAbbreviation],
      ["year", article.year], ["volume", article.volume], ["number", article.issue],
      ["pages", fullPageRange(singleLine(article.pages)).replace(pageRange, "$1--$2")],
      ["doi", article.doi], ["pmid", article.pubmedId],
    ];
    const lines = fields.filter(([, value]) => singleLine(value))
      .map(([name, value]) => `  ${name} = {${escapeBibtex(value)}}`);
    if (authors.length) {
      const names = authors.map((name) => {
        const parts = authorParts(name);
        return parts
          ? escapeBibtex([parts[1], parts[3], parts[2]].filter(Boolean).join(", "))
          : `{${escapeBibtex(name)}}`;
      });
      lines.unshift(`  author = {${names.join(" and ")}}`);
    }
    return `@article{${key},\n${lines.join(",\n")}\n}`;
  }).join("\n\n");
}
