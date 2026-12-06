import type { Metadata } from "next";

export const siteOrigin = "https://citeease.com";
export const siteUrl = (path: string) => path === "/" ? siteOrigin : new URL(path, siteOrigin).href;

export function pageMetadata(path: string, title: string, description: string): Metadata {
  return { title: `${title} | MedCite`, description, alternates: { canonical: siteUrl(path) } };
}

export const generatorLinks = [
  { href: "/", label: "NLM Citation Generator" },
  { href: "/ama-citation-generator", label: "AMA 11th Citation Generator" },
  { href: "/vancouver-citation-generator", label: "Vancouver Citation Generator" },
  { href: "/pubmed-citation-generator", label: "PubMed Citation Generator" },
] as const;

export const guideLinks = [
  { href: "/guides/how-to-cite-medical-journal-article-nlm", title: "How to Cite a Medical Journal Article in NLM Style", description: "Build an NLM journal reference and check each bibliographic field." },
  { href: "/guides/find-a-doi", title: "How to Find a DOI for a Journal Article", description: "Find the DOI on a publisher page, in PubMed, or in Crossref." },
  { href: "/guides/check-a-generated-citation", title: "How to Check a Generated Medical Citation", description: "Compare a generated reference with the published article before using it." },
  { href: "/guides/ama-in-text-citation", title: "AMA In-Text Citation", description: "Place superscript reference numbers correctly and reuse numbers when a source comes up again." },
  { href: "/guides/vancouver-citation-style", title: "Vancouver Citation Style", description: "Number references, abbreviate journal names, and format dates and page ranges." },
  { href: "/guides/ama-vs-vancouver-vs-nlm", title: "AMA vs Vancouver vs NLM", description: "Compare the three styles using the same real medical article." },
] as const;
