import type { CitationStyle } from "@/features/citation/format-citation";

export type ToolPageContent = {
  path: string;
  title: string;
  description: string;
  defaultStyle: CitationStyle;
  exampleHeading: string;
  guideHref: string;
  guideLabel: string;
  faq: readonly { question: string; answer: string }[];
};

export const toolPages = {
  ama: {
    path: "/ama-citation-generator",
    title: "AMA 11th Edition Citation Generator",
    description: "Generate AMA 11th edition references from a medical journal DOI or PMID, with italic journal abbreviations and superscript in-text citations.",
    defaultStyle: "ama",
    exampleHeading: "AMA 11th edition citation examples",
    guideHref: "/guides/ama-in-text-citation",
    guideLabel: "How to use AMA in-text citations",
    faq: [
      { question: "How many authors are listed in an AMA 11th edition reference?", answer: "List all authors when there are six or fewer. With seven or more, list the first three followed by et al." },
      { question: "How do I format an AMA journal reference?", answer: "Use an italic journal abbreviation, publication year, volume and issue where available, and the full page range. Put the DOI immediately after doi: and leave the DOI without a final period." },
      { question: "Where does an AMA in-text citation go?", answer: "Use a superscript number after periods and commas, and before colons and semicolons. Reuse the number each time you cite the same source." },
    ],
  },
  vancouver: {
    path: "/vancouver-citation-generator",
    title: "Vancouver Citation Generator",
    description: "Create Vancouver references and numbered in-text citations for medical journal articles from a DOI, PMID, or PubMed link.",
    defaultStyle: "vancouver",
    exampleHeading: "Vancouver journal citation examples",
    guideHref: "/guides/vancouver-citation-style",
    guideLabel: "Read the Vancouver citation style guide",
    faq: [
      { question: "How do Vancouver in-text citations work?", answer: "Number sources in the order you first cite them. The generator previews the number in parentheses, such as (1). Check your journal’s preferred marker and punctuation." },
      { question: "How does Vancouver format a page range?", answer: "The reference drops repeated leading digits from the ending page. For example, the range 2603–2615 is written 2603–15." },
      { question: "How many authors appear in a Vancouver reference?", answer: "The generator lists all authors when there are six or fewer. With seven or more, it lists the first six followed by et al." },
    ],
  },
  nlm: {
    path: "/",
    title: "NLM Citation Generator",
    description: "Format medical journal articles in NLM style from a DOI or PMID, including publication date, journal abbreviation, and Epub and PMID details when available.",
    defaultStyle: "nlm",
    exampleHeading: "NLM journal citation examples",
    guideHref: "/guides/how-to-cite-medical-journal-article-nlm",
    guideLabel: "Read the NLM journal citation guide",
    faq: [
      { question: "What are Epub and PMID in an NLM citation?", answer: "Epub gives the date the article was published online before its issue date. PMID is the article’s PubMed record number. The NLM preset includes these details when available and skips an Epub date that duplicates the publication date." },
      { question: "What if only the publication year is available?", answer: "The NLM preset uses the available year. Add the month and day in Edit details if you can verify them against the journal or PubMed record." },
      { question: "Can I include every author in an NLM reference?", answer: "Yes. For references with more than six authors, select Show all authors to include the full list." },
      { question: "How do I find the NLM abbreviation for a journal?", answer: "Search the NLM Catalog by journal title or ISSN. Copy the NLM title abbreviation into Edit details so the reference uses it." },
    ],
  },
  pubmed: {
    path: "/pubmed-citation-generator",
    title: "PubMed Citation Generator",
    description: "Paste a PMID or PubMed article link to retrieve a record directly from PubMed and create an AMA, Vancouver, or NLM citation.",
    defaultStyle: "nlm",
    exampleHeading: "PubMed citation examples by PMID",
    guideHref: "/guides/check-a-generated-citation",
    guideLabel: "How to check a generated citation",
    faq: [
      { question: "Where do I find the PMID?", answer: "Look for the PMID in the PubMed record details or the number in its article URL. For example, the number in pubmed.ncbi.nlm.nih.gov/33301246/ is 33301246." },
      { question: "Can I cite a PubMed article that has no DOI?", answer: "Yes. Look up the article with its PMID. The generator formats the available journal details and leaves out the DOI when the record does not supply one." },
      { question: "Which citation styles can I use with a PMID?", answer: "Choose AMA 11th, Vancouver, or NLM above the search field. You can switch styles after lookup without fetching the article again." },
    ],
  },
} as const satisfies Record<string, ToolPageContent>;
