"use client";

import { useId, useState, type ReactNode } from "react";
import styles from "./content-page.module.css";

export function Faq({ items }: { items: readonly { question: string; answer: ReactNode }[] }) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className={styles.faq}>
      {items.map(({ question, answer }, index) => {
        const panelId = `${id}-${index}`;
        const expanded = open === index;
        return (
          <div className={styles.faqItem} key={question}>
            <h3>
              <button type="button" className={styles.faqToggle} id={`${panelId}-button`}
                aria-expanded={expanded} aria-controls={panelId}
                onClick={() => setOpen(expanded ? null : index)}>
                {question}<span aria-hidden="true">{expanded ? "−" : "+"}</span>
              </button>
            </h3>
            <div id={panelId} aria-labelledby={`${panelId}-button`} hidden={!expanded}>
              <p>{answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
