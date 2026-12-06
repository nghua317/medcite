import type { ArticleMetadata } from "@/features/citation/server/types";

type ExampleDetails = Pick<ArticleMetadata, "authors" | "title" | "doi" | "publicationDate" |
  "electronicPublicationDate" | "pubmedId" | "volume" | "issue" | "pages">;

function medicalExample(details: ExampleDetails): ArticleMetadata {
  return {
    ...details,
    year: details.publicationDate.slice(0, 4),
    journal: "The New England Journal of Medicine",
    journalAbbreviation: "N Engl J Med",
    publicationTypes: ["Journal Article", "Clinical Trial"],
    source: "pubmed",
  };
}

// Example author arrays contain the leading seven verified authors. All displayed styles truncate these references.
export const medicalExamples = [
  medicalExample({
    authors: ["Polack FP", "Thomas SJ", "Kitchin N", "Absalon J", "Gurtman A", "Lockhart S", "Perez JL"],
    title: "Safety and efficacy of the BNT162b2 mRNA Covid-19 vaccine",
    doi: "10.1056/NEJMoa2034577", publicationDate: "2020 Dec 31", electronicPublicationDate: "2020 Dec 10",
    pubmedId: "33301246", volume: "383", issue: "27", pages: "2603-2615",
  }),
  medicalExample({
    authors: ["Libster R", "Pérez Marc G", "Wappner D", "Coviello S", "Bianchi A", "Braem V", "Esteban I"],
    title: "Early high-titer plasma therapy to prevent severe Covid-19 in older adults",
    doi: "10.1056/NEJMoa2033700", publicationDate: "2021 Feb 18", electronicPublicationDate: "2021 Jan 6",
    pubmedId: "33406353", volume: "384", issue: "7", pages: "610-618",
  }),
  medicalExample({
    authors: ["Schmid P", "Cortes J", "Dent R", "McArthur H", "Pusztai L", "Kümmel S", "Denkert C"],
    title: "Overall survival with pembrolizumab in early-stage triple-negative breast cancer",
    doi: "10.1056/NEJMoa2409932", publicationDate: "2024 Nov 28", electronicPublicationDate: "2024 Sep 15",
    pubmedId: "39282906", volume: "391", issue: "21", pages: "1981-1991",
  }),
];
