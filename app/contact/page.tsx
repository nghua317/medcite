import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { pageMetadata } from "@/app/site-info";

const description = "Help with citation formatting, metadata corrections, and lookup problems.";
export const metadata = pageMetadata("/contact", "Contact", description);
export const dynamic = "force-dynamic";

export default function Page() {
  const configuredEmail = process.env.SITE_CONTACT_EMAIL?.trim() ?? "";
  const email = /^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/.test(configuredEmail) ? configuredEmail : "";

  return (
    <ContentPage section="contact" title="Contact MedCite" description={description}>
      {email ? (
        <>
          <p>Email <a href={`mailto:${email}`}>{email}</a> for questions about MedCite.</p>
          <p>For a citation issue, include the DOI or PMID, the citation style you selected, and the field you want us to check.</p>
        </>
      ) : (
        <p>A public contact address is currently unavailable. The <Link href="/faq">citation tool FAQ</Link> covers common lookup, formatting, and saving questions.</p>
      )}
      <p>To correct a reference now, open Edit details after lookup and compare the result with the published article.</p>
    </ContentPage>
  );
}
