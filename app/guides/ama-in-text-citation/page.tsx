import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { pageMetadata } from "@/app/site-info";

const path = "/guides/ama-in-text-citation";
const title = "AMA In-Text Citation";
const description = "Use AMA 11th edition superscript numbers, place them around punctuation, and keep them matched with your reference list.";
export const metadata = pageMetadata(path, title, description);

export default function Page() {
  return (
    <ContentPage section="guides" articlePath={path} title={title} description={description}>
      <h2>Assign a number at first mention</h2>
      <p>Give the first source you cite number 1 and the next new source number 2. Reuse a source’s original number each time it appears. List your references in that same order.</p>
      <h2>Place the superscript by the claim</h2>
      <p>Place the number after a period or comma, and before a colon or semicolon.</p>
      <ul>
        <li>After a period: The investigators reported results from the phase 3 trial.<sup>1</sup></li>
        <li>Before a colon: The trial reported two primary outcomes<sup>1</sup>: safety and efficacy.</li>
        <li>Several references together: See the pooled evidence.<sup>1,3–5</sup></li>
      </ul>
      <h2>Check that the marker and reference match</h2>
      <p>Use the <Link href="/ama-citation-generator">AMA citation generator</Link> to copy a superscript marker and a formatted reference. Set the marker to the source’s position in your manuscript. If you move a paragraph or insert a source, review the numbering in both places.</p>
      <p>See also the <a href="https://library.une.edu/research-skills/citations/ama-style/">University of New England AMA style guide</a> and our <Link href="/guides/ama-vs-vancouver-vs-nlm">comparison of medical citation styles</Link>.</p>
    </ContentPage>
  );
}
