import Link from "next/link";
import type { ComponentProps } from "react";
import { DoiWorkspace } from "@/features/citation/doi-workspace";
import { formatCitation } from "@/features/citation/format-citation";
import { Faq } from "./faq";
import { breadcrumbSchema, faqPageSchema, JsonLd } from "./json-ld";
import { generatorLinks, siteUrl } from "@/app/site-info";
import { medicalExamples } from "@/app/medical-examples";
import type { ToolPageContent } from "@/app/tool-page-content";
import styles from "./tool-page.module.css";

export function ToolPage({ content, input }: {
  content: ToolPageContent;
  input?: Pick<ComponentProps<typeof DoiWorkspace>, "inputLabel" | "inputPlaceholder" | "examples">;
}) {
  const { title, description, path, defaultStyle, exampleHeading, faq } = content;
  const isHome = path === "/";
  const isPubMed = path === "/pubmed-citation-generator";
  const breadcrumbs = [
    { href: "/", label: "Home" },
    { href: path, label: title },
  ];
  const schemas = [
    {
      "@type": "WebApplication", "@id": `${siteUrl(path)}#app`, url: siteUrl(path), name: title,
      description, applicationCategory: "EducationalApplication", operatingSystem: "Any",
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    },
    faqPageSchema(faq),
    ...(isHome ? [
      { "@type": "WebSite", "@id": `${siteUrl("/")}#website`, name: "MedCite", url: siteUrl("/") },
      { "@type": "Organization", "@id": `${siteUrl("/")}#organization`, name: "MedCite", url: siteUrl("/") },
    ] : [breadcrumbSchema(breadcrumbs)]),
  ];

  const tools = (
    <ul className={styles.links}>
      {generatorLinks.filter(({ href }) => href !== path).map(({ href, label }) => (
        <li key={href}><Link href={href}>{label}</Link></li>
      ))}
    </ul>
  );

  return (
    <main className={styles.main}>
      <JsonLd entries={schemas} />
      {!isHome && (
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          {breadcrumbs.slice(0, -1).map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          <span aria-current="page">{title}</span>
        </nav>
      )}
      <header className={styles.hero}>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>

      <section id="citation-tool" aria-label="Medical article citation tool">
        <DoiWorkspace key={path} defaultStyle={defaultStyle} showStyleSwitcher={isPubMed} {...input} />
      </section>

      <div className={styles.content}>
        <section aria-labelledby="example-heading">
          <h2 id="example-heading">{exampleHeading}</h2>
          <ol className={styles.examples}>
            {medicalExamples.map((article) => (
              <li key={article.pubmedId}>
                <p dangerouslySetInnerHTML={{ __html: formatCitation(article, defaultStyle).html }} />
                <a href={`https://pubmed.ncbi.nlm.nih.gov/${article.pubmedId}/`}>
                  {isPubMed ? `PMID ${article.pubmedId}` : "View PubMed record"}
                </a>
              </li>
            ))}
          </ol>
          <p>Compare the generated details with the published article and check your course or journal’s citation rules.</p>
        </section>

        <section aria-labelledby="tool-faq">
          <h2 id="tool-faq">Frequently asked questions</h2>
          <Faq items={faq} />
        </section>

        <section aria-labelledby="tool-resources">
          <h2 id="tool-resources">More citation help</h2>
          <p><Link href={content.guideHref}>{content.guideLabel}</Link></p>
          {tools}
        </section>
      </div>
    </main>
  );
}
