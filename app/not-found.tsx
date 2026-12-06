import Link from "next/link";
import type { Metadata } from "next";
import styles from "@/components/content-page.module.css";

const title = "Page Not Found | MedCite";
const description = "Find the medical citation generator or read the MedCite guides.";

export const metadata: Metadata = {
  title,
  description,
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className={styles.main}>
      <title>{title}</title>
      <meta name="description" content={description} />
      <header className={styles.hero}>
        <h1 className={styles.title}>Page not found</h1>
        <p className={styles.description}>{description}</p>
      </header>
      <div className={styles.content}>
        <p><Link href="/">Open the citation generator</Link></p>
        <p><Link href="/guides">Read the guides</Link></p>
      </div>
    </main>
  );
}
