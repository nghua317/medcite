import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { pageMetadata } from "@/app/site-info";

const description = "How MedCite uses lookup identifiers and stores saved references in your browser.";
export const metadata = pageMetadata("/privacy", "Privacy", description);

export default function Page() {
  return (
    <ContentPage section="privacy" title="Privacy" description={description}>
      <h2>Article lookup</h2>
      <p>The website sends the DOI or PMID you enter to the MedCite lookup endpoint. It uses the identifier to request article details from PubMed and, for DOI lookups when needed, Crossref.</p>
      <h2>Saved references</h2>
      <p>Your saved references and edits use this browser’s local storage. Anyone with access to the same browser profile may see them. Clear the list from the tool or remove this website’s data in your browser settings.</p>
      <h2>Copies and downloads</h2>
      <p>Copying and exporting run in your browser. A downloaded file or clipboard entry is managed by your device or the app you paste into.</p>
      <p>For questions about this page, see <Link href="/contact">Contact</Link>.</p>
    </ContentPage>
  );
}
