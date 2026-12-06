import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import { pageMetadata } from "@/app/site-info";

const description = "Terms for using the MedCite citation generator and its reference exports.";
export const metadata = pageMetadata("/terms", "Terms", description);

export default function Page() {
  return (
    <ContentPage section="terms" title="Terms of Use" description={description}>
      <h2>Using MedCite</h2>
      <p>MedCite provides a free tool for retrieving and formatting journal article references. You may use generated citations and exports in your own work.</p>
      <h2>Review of references</h2>
      <p>Lookup results depend on available bibliographic records. You are responsible for checking citation details against the original article and applying the requirements of your course, journal, or publisher.</p>
      <h2>Service availability</h2>
      <p>Lookups depend on external databases and may be interrupted. Keep a separate copy of any references you need to retain.</p>
      <p>See <Link href="/privacy">Privacy</Link> for information about lookups and saved references.</p>
    </ContentPage>
  );
}
