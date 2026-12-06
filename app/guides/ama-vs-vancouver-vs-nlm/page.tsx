import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import styles from "@/components/content-page.module.css";
import { medicalExamples } from "@/app/medical-examples";
import { pageMetadata } from "@/app/site-info";
import { citationStyles, formatCitation, type CitationStyle } from "@/features/citation/format-citation";

const path = "/guides/ama-vs-vancouver-vs-nlm";
const title = "AMA vs Vancouver vs NLM";
const description = "Compare how the three citation styles handle author lists, dates, journal abbreviations, page ranges, and in-text numbers.";
export const metadata = pageMetadata(path, title, description);

const differences = [
  ["In-text example", "…in the trial.¹", "…in the trial (1).", "…in the trial (1)."],
  ["Seven or more authors", "First 3, then et al.", "First 6, then et al.", "First 6, then et al."],
  ["Journal title", "Italic abbreviation", "Plain abbreviation", "Plain abbreviation"],
  ["Date", "Year", "Year, month, and day when available", "Year, month, and day when available"],
  ["Example pages", "2603–2615", "2603–15", "2603–15"],
  ["Identifiers", "DOI with no space after doi:", "DOI with a space after doi:", "DOI, plus Epub and PMID when available"],
];

export default function Page() {
  return (
    <ContentPage section="guides" articlePath={path} title={title} description={description}>
      <h2>How the MedCite presets differ</h2>
      <div className={styles.tableScroll} role="region" aria-label="Citation style comparison" tabIndex={0}>
        <table className={styles.comparisonTable}>
          <thead><tr><th scope="col">Reference detail</th><th scope="col">AMA 11th</th><th scope="col">Vancouver</th><th scope="col">NLM</th></tr></thead>
          <tbody>
            {differences.map(([label, ama, vancouver, nlm]) => (
              <tr key={label}><th scope="row">{label}</th><td>{ama}</td><td>{vancouver}</td><td>{nlm}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>One medical article in all three styles</h2>
      {(Object.keys(citationStyles) as CitationStyle[]).map((style) => (
        <section key={style}>
          <h3>{citationStyles[style]}</h3>
          <p dangerouslySetInnerHTML={{ __html: formatCitation(medicalExamples[0], style).html }} />
        </section>
      ))}
      <p><a href="https://pubmed.ncbi.nlm.nih.gov/33301246/">View the original PubMed record</a>.</p>
      <h2>Choose a style for your submission</h2>
      <p>Use the style named in the assignment or author instructions. NLM’s <a href="https://www.ncbi.nlm.nih.gov/books/NBK7256/"><em>Citing Medicine</em></a> documents several in-text systems. This tool previews the numbered parenthetical form for NLM.</p>
      <p>Try the <Link href="/ama-citation-generator">AMA generator</Link>, <Link href="/vancouver-citation-generator">Vancouver generator</Link>, or <Link href="/">NLM generator</Link>.</p>
    </ContentPage>
  );
}
