import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { Faq } from "@/components/faq";
import { faqPageSchema, JsonLd } from "@/components/json-ld";
import { pageMetadata } from "@/app/site-info";

const title = "Frequently Asked Questions";
const description = "Answers about DOI and PMID lookups, citation styles, editable details, and references saved in your browser.";
export const metadata = pageMetadata("/faq", "Citation Tool FAQ", description);

const items = [
  {
    question: "What can I look up?",
    answer: "Enter a DOI, DOI link, PMID, or PubMed URL for an English medical journal article.",
    link: { href: "/guides/find-a-doi", label: "Find a DOI" },
  },
  {
    question: "Which styles are available?",
    answer: "The generator formats AMA 11th, Vancouver, and NLM references. Follow your course or journal’s instructions.",
    link: { href: "/guides/ama-vs-vancouver-vs-nlm", label: "Compare the styles" },
  },
  {
    question: "How do I check a generated reference?",
    answer: "Compare the authors, title, journal, date, and page numbers with the published article. Open Edit details to make corrections.",
    link: { href: "/guides/check-a-generated-citation", label: "Read the citation checking guide" },
  },
  { question: "What does a missing-detail notice mean?", answer: "One or more required fields are blank. Some articles have an article number in place of pages, and some records provide only a year. Check the publication before filling a field." },
  { question: "Where are my saved references stored?", answer: "Generated references and edits to saved items are stored in this browser. Use Clear all to empty the list or export RIS or BibTeX to keep a separate copy." },
];

export default function FaqPage() {
  const schema = faqPageSchema(items.map(({ question, answer, link }) => ({
    question, answer: link ? `${answer} ${link.label}.` : answer,
  })));
  return (
    <ContentPage section="faq" title={title} description={description}>
      <JsonLd entries={[schema]} />
      <h2>Lookup and formatting</h2>
      <Faq items={items.map(({ question, answer, link }) => ({
        question, answer: link ? <>{answer} <Link href={link.href}>{link.label}</Link>.</> : answer,
      }))} />
      <p><Link href="/guides">Browse all citation guides</Link> or <Link href="/#citation-tool">open the citation tool</Link>.</p>
    </ContentPage>
  );
}
