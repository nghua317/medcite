"use client";

import { useId, useRef, useState } from "react";
import styles from "./brand-header.module.css";
import Link from "next/link";
import { generatorLinks } from "@/app/site-info";

const toolLinks = generatorLinks.filter(({ href }) => href !== "/");

export function BrandHeader() {
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsId = useId();
  const toolsButton = useRef<HTMLButtonElement>(null);

  return (
    <header className={styles.header}>
      <Link className={styles.brand} href="/" aria-label="MedCite home">
        <span className={styles.mark} aria-hidden="true">
          M
        </span>
        <span>MedCite</span>
      </Link>
      <nav className={styles.navigation} aria-label="Main navigation">
        <Link href="/">Home</Link>
        <div className={styles.dropdown}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setToolsOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || !toolsOpen) return;
            event.preventDefault();
            setToolsOpen(false);
            toolsButton.current?.focus();
          }}>
          <button ref={toolsButton} className={styles.toolsButton} type="button"
            aria-expanded={toolsOpen} aria-controls={toolsId}
            onClick={() => setToolsOpen((open) => !open)}>
            Tools <span aria-hidden="true">▾</span>
          </button>
          <ul id={toolsId} className={styles.toolLinks} hidden={!toolsOpen}>
            {toolLinks.map(({ href, label }) => (
              <li key={href}><Link href={href} onClick={() => setToolsOpen(false)}>{label}</Link></li>
            ))}
          </ul>
        </div>
        <Link href="/guides">Guides</Link>
        <Link href="/about">About</Link>
      </nav>
    </header>
  );
}
