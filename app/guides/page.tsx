import Link from "next/link";
import { ContentPage } from "@/components/content-page";
import styles from "@/components/content-page.module.css";
import { guideLinks, pageMetadata } from "@/app/site-info";

const title = "Medical Citation Guides";
const description = "Learn how to find a DOI, check article details, and cite medical journal articles in AMA, Vancouver, or NLM style.";
export const metadata = pageMetadata("/guides", title, description);

export default function GuidesPage() {
  return (
    <ContentPage section="guides" isGuideIndex title={title} description={description}>
      <ul className={styles.linkList}>
        {guideLinks.map(({ href, title, description }) => (
          <li key={href}>
            <h2><Link href={href}>{title}</Link></h2>
            <p>{description}</p>
          </li>
        ))}
      </ul>
      <p>Ready to format an article? <Link href="/#citation-tool">Open the citation generator</Link>.</p>
    </ContentPage>
  );
}
