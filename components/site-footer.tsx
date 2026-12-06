import Link from "next/link";
import { generatorLinks } from "@/app/site-info";
import styles from "./brand-header.module.css";

const columns = [
  { title: "Tools", links: generatorLinks },
  { title: "Resources", links: [{ href: "/guides", label: "Guides" }, { href: "/faq", label: "FAQ" }] },
  { title: "Company", links: [{ href: "/about", label: "About" }, { href: "/contact", label: "Contact" }] },
  { title: "Legal", links: [{ href: "/privacy", label: "Privacy" }, { href: "/terms", label: "Terms" }] },
];

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <nav className={styles.footerGrid} aria-label="Footer">
        {columns.map(({ title, links }) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul>
              {links.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}
            </ul>
          </section>
        ))}
      </nav>
      <p className={styles.footerBrand}>MedCite · citeease.com</p>
    </footer>
  );
}
