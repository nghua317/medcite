import type { ReactNode } from "react";
import Link from "next/link";
import { breadcrumbSchema, JsonLd } from "./json-ld";
import { siteUrl } from "@/app/site-info";
import styles from "./content-page.module.css";

type ContentPageProps = {
  title: string;
  description: string;
  section: "guides" | "about" | "faq" | "tools" | "privacy" | "terms" | "contact";
  articlePath?: string;
  isGuideIndex?: boolean;
  children: ReactNode;
};

const sectionLabels = {
  guides: "Citation Guides",
  about: "About",
  faq: "FAQ",
  tools: "Tools",
  privacy: "Privacy",
  terms: "Terms",
  contact: "Contact",
};

export function ContentPage({
  title,
  description,
  section,
  articlePath,
  isGuideIndex = false,
  children,
}: ContentPageProps) {
  return (
    <main className={styles.main}>
        {articlePath && <JsonLd entries={[
          { "@type": "Article", headline: title, description, mainEntityOfPage: siteUrl(articlePath), author: { "@type": "Organization", name: "MedCite", url: siteUrl("/") } },
          breadcrumbSchema([{ href: "/", label: "Home" }, { href: "/guides", label: sectionLabels.guides }, { href: articlePath, label: title }]),
        ]} />}
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          {section === "guides" && !isGuideIndex ? (
            <>
              <Link href="/guides">{sectionLabels.guides}</Link>
              <span aria-current="page">{title}</span>
            </>
          ) : (
            <span aria-current="page">{sectionLabels[section]}</span>
          )}
        </nav>
        <header className={styles.hero}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.description}>{description}</p>
        </header>
        <div className={styles.content}>{children}</div>
    </main>
  );
}

export function ToolCallout() {
  return (
    <aside className={styles.callout}>
      <h2>Ready to create a reference?</h2>
      <p>Look up a source, review its details, and copy the available citation.</p>
      <Link className={styles.actionLink} href="/#citation-tool">
        Go to the citation tool
      </Link>
    </aside>
  );
}
