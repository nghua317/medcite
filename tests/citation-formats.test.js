import assert from "node:assert/strict";
import test from "node:test";
import { formatCitation, formatInTextCitation } from "../features/citation/format-citation.ts";
import { formatNlmCitation } from "../features/citation/format-nlm.ts";
import { parsePmid } from "../features/citation/server/pmid.ts";
import { exportBibtex, exportRis } from "../features/citation/export-citations.ts";

const article = {
  doi: "10.1056/NEJMoa2034577",
  title: "Safety and Efficacy of the BNT162b2 mRNA COVID-19 Vaccine",
  authors: ["Polack FP", "Thomas SJ", "Kitchin N", "Absalon J", "Gurtman A", "Lockhart S", "Perez JL"],
  journal: "The New England Journal of Medicine", journalAbbreviation: "N Engl J Med",
  year: "2020", publicationDate: "2020 Dec 31", electronicPublicationDate: "2020 Dec 10",
  pubmedId: "33301246", volume: "383", issue: "27", pages: "2603-2615",
  publicationTypes: ["Journal Article"], source: "pubmed",
};

test("AMA formats seven authors, journal italics, full pages and canonical DOI", () => {
  const citation = formatCitation(article, "ama");
  assert.equal(citation.text, "Polack FP, Thomas SJ, Kitchin N, et al. Safety and Efficacy of the BNT162b2 mRNA COVID-19 Vaccine. N Engl J Med. 2020;383(27):2603-2615. doi:10.1056/NEJMoa2034577");
  assert.match(citation.html, /<i>N Engl J Med<\/i>\./);
  assert.equal(formatCitation({ ...article, pages: "2603-15" }, "ama").text, citation.text);
  assert.deepEqual(formatInTextCitation("ama"), { text: "¹", html: "<sup>1</sup>" });
});

test("all styles preserve title capitalization and normalize whitespace and trailing periods", () => {
  for (const style of ["ama", "vancouver", "nlm"]) {
    for (const title of ["Risk of Lyme Disease in New York", "iPhone use among people with Lyme disease"]) {
      const citation = formatCitation({ ...article, title: `  ${title.replace(" ", "\t\n")}...  ` }, style);
      assert.ok(citation.text.includes(`. ${title}. N Engl J Med.`), citation.text);
    }
  }
});

test("AMA lists all six authors and always truncates seven to three", () => {
  assert.match(formatCitation({ ...article, authors: article.authors.slice(0, 6) }, "ama").text, /Lockhart S\. Safety/);
  assert.match(formatCitation(article, "ama", { showAllAuthors: true }).text, /^Polack FP, Thomas SJ, Kitchin N, et al\. Safety/);
});

test("Vancouver uses six authors, full date, shortened pages and spaced DOI", () => {
  const { text, html } = formatCitation(article, "vancouver");
  assert.match(text, /Lockhart S, et al\. .* N Engl J Med\. 2020 Dec 31;383\(27\):2603-15\. doi: 10\.1056\/NEJMoa2034577\.$/);
  assert.equal(html, text);
  assert.match(formatCitation({ ...article, authors: article.authors.slice(0, 6) }, "vancouver").text, /Lockhart S\. Safety/);
  assert.equal(formatCitation(article, "vancouver", { showAllAuthors: true }).text, text);
  assert.equal(formatInTextCitation("vancouver").text, "(1)");
});

test("NLM adds Epub and PMID, uses a year fallback, and escapes editable HTML", () => {
  const citation = formatCitation({ ...article, publicationDate: "", journalAbbreviation: "<Journal>" }, "nlm");
  assert.match(citation.text, /Lockhart S, et al\. .*2020;383\(27\):2603-15\. doi: 10\.1056\/NEJMoa2034577\. Epub 2020 Dec 10\. PMID: 33301246\.$/);
  assert.match(citation.html, /&lt;Journal&gt;/);
  assert.match(formatCitation(article, "nlm", { showAllAuthors: true }).text, /Perez JL\. Safety/);
  assert.equal(formatInTextCitation("nlm").text, "(1)");
  assert.equal(formatNlmCitation(article), formatCitation(article, "nlm").text);
});

test("supplement page ranges retain their prefix and follow each style’s range convention", () => {
  assert.match(formatCitation({ ...article, pages: "S281-8" }, "ama").text, /:S281-S288\./);
  assert.match(formatCitation({ ...article, pages: "S281 – S288" }, "nlm").text, /:S281-8\./);
  assert.match(formatCitation({ ...article, pages: "S10-5" }, "ama").text, /:S10-S15\./);
  assert.match(formatCitation({ ...article, pages: "e123-5" }, "ama").text, /:e123-e125\./);
  assert.match(formatCitation({ ...article, pages: "e123 – e125" }, "vancouver").text, /:e123-5\./);
  assert.match(formatCitation({ ...article, pages: "e012345" }, "ama").text, /:e012345\./);
});

test("PMID parsing accepts the three supported forms and rejects unrelated URLs", () => {
  for (const query of [33301246, "33301246", " PMID: 33301246 ", "https://pubmed.ncbi.nlm.nih.gov/33301246/?from=other"]) {
    assert.equal(parsePmid(query), "33301246");
  }
  for (const query of ["0", "33301246a", "https://example.org/33301246", "https://pubmed.ncbi.nlm.nih.gov/33301246/related/", "10.1056/NEJMoa2034577", 3.1]) {
    assert.equal(parsePmid(query), null);
  }
});

test("RIS and BibTeX export structured metadata and retain all authors", () => {
  const ris = exportRis([article]);
  assert.match(ris, /^TY  - JOUR\r?\n/);
  assert.match(ris, /AU  - Perez, JL/);
  assert.match(ris, /SP  - 2603\r?\nEP  - 2615/);
  assert.match(ris, /DO  - 10\.1056\/NEJMoa2034577/);
  assert.match(ris, /ER  -\s*$/);
  const bib = exportBibtex([article, article]);
  assert.match(bib, /@article\{polack2020,/);
  assert.match(bib, /@article\{polack2020-2,/);
  assert.match(bib, /and Perez, JL/);
  assert.match(bib, /pages = \{2603--2615\}/);
  assert.match(bib, /doi = \{10\.1056\/NEJMoa2034577\}/);
  const supplement = { ...article, pages: "S281-8", authors: ["Frenck RW Jr", "National Heart and Lung Institute"] };
  assert.match(exportRis([supplement]), /SP  - S281\r?\nEP  - S288/);
  assert.match(exportBibtex([supplement]), /author = \{Frenck, Jr, RW and \{National Heart and Lung Institute\}\}/);
  assert.match(exportBibtex([supplement]), /pages = \{S281--S288\}/);
});

test("RIS and BibTeX retain lowercase page prefixes and keep a single article number intact", () => {
  const range = { ...article, pages: "e123-5" };
  const supplement = { ...article, pages: "S10-5" };
  const articleNumber = { ...article, pages: "e012345" };
  assert.match(exportRis([range]), /SP  - e123\r\nEP  - e125\r\n/);
  assert.match(exportRis([supplement]), /SP  - S10\r\nEP  - S15\r\n/);
  assert.match(exportBibtex([range]), /pages = \{e123--e125\}/);
  assert.match(exportRis([articleNumber]), /SP  - e012345\r\n/);
  assert.doesNotMatch(exportRis([articleNumber]), /^EP  -/m);
});

test("BibTeX uses the journal abbreviation when the full journal name is blank", () => {
  assert.match(exportBibtex([{ ...article, journal: "" }]), /journal = \{N Engl J Med\}/);
  assert.match(exportBibtex([{ ...article, journal: "  " }]), /journal = \{N Engl J Med\}/);
  assert.match(exportBibtex([article]), /journal = \{The New England Journal of Medicine\}/);
});
