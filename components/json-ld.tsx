import { siteUrl } from "@/app/site-info";

export type Breadcrumb = { href: string; label: string };

export function breadcrumbSchema(items: Breadcrumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map(({ href, label }, index) => ({
      "@type": "ListItem", position: index + 1, name: label, item: siteUrl(href),
    })),
  };
}

export function faqPageSchema(items: readonly { question: string; answer: string }[]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map(({ question, answer }) => ({
      "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

export function JsonLd({ entries }: { entries: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": entries }).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
