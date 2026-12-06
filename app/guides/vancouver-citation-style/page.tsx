import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { medicalExamples } from "@/app/medical-examples";
import { pageMetadata } from "@/app/site-info";
import { formatCitation } from "@/features/citation/format-citation";

const path = "/guides/vancouver-citation-style";
const title = "Vancouver Citation Style";
const description = "Number your Vancouver in-text citations and format a medical journal reference with the right authors, journal abbreviation, date, and pages.";
export const metadata = pageMetadata(path, title, description);

export default function Page() {
  return (
    <ContentPage section="guides" articlePath={path} title={title} description={description}>
      <h2>Number sources in order of first mention</h2>
      <p>Write the number of the first reference in parentheses, for example, “The phase 3 trial reported its primary results (1).” Reuse (1) when discussing that study later. The numbered reference list follows the order of the first mention.</p>
      <h2>Build the journal reference</h2>
      <p>Use surnames and initials in the article’s author order. This preset lists the first six authors and adds <em>et al.</em> for longer author lists. Use the NLM journal abbreviation and include the available publication date, volume, issue, and pages.</p>
      <blockquote>{formatCitation(medicalExamples[0], "vancouver").text}</blockquote>
      <p>In this reference, the full range 2603–2615 is shortened to 2603–15. An article number can appear in the same position when the journal uses one.</p>
      <h2>Check the journal’s instructions</h2>
      <p>Journals may specify their own reference marker, author limit, or DOI presentation. Check the submission instructions alongside the <a href="https://www.icmje.org/recommendations/browse/manuscript-preparation/preparing-for-submission.html">ICMJE recommendations</a>.</p>
      <p><Link href="/vancouver-citation-generator">Generate a Vancouver reference</Link> or <Link href="/guides/ama-vs-vancouver-vs-nlm">compare the three formats</Link>.</p>
    </ContentPage>
  );
}
