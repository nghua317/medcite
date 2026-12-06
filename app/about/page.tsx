import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { pageMetadata } from "@/app/site-info";

const title = "About MedCite";
const description = "A free citation generator for students and researchers working with English-language medical journal articles.";
export const metadata = pageMetadata("/about", "About", description);

export default function AboutPage() {
  return (
    <ContentPage section="about" title={title} description={description}>
      <h2>How MedCite works</h2>
      <p>Enter a DOI or PMID. MedCite retrieves bibliographic details from PubMed and can use Crossref for DOI lookups. Choose AMA 11th edition, Vancouver, or NLM to format the article.</p>
      <h2>Review before copying</h2>
      <p>Source records can be incomplete. Compare the reference with the journal article, then edit the fields if needed. Read the <Link href="/guides/check-a-generated-citation">citation checking guide</Link> for a field-by-field review.</p>
      <p>Visit the <Link href="/faq">FAQ</Link> for help, or <Link href="/contact">contact MedCite</Link> about a problem.</p>
    </ContentPage>
  );
}
