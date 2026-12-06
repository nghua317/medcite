"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, Paper, TextInput } from "@mantine/core";
import type { ArticleMetadata, CitationLookupSuccess } from "./server/types";
import { citationStyles, formatCitation, formatInTextCitation, getMissingCitationFields, type CitationStyle, type FormattedCitation } from "./format-citation";
import { CitationResultPreview } from "./citation-result-preview";
import { SavedCitations, type SavedCitation, readSavedCitations, storageKey } from "./saved-citations";
import styles from "./citation.module.css";

const defaultExamples = [
  { label: "NEJM DOI", query: "10.1056/NEJMoa2034577" },
  { label: "PMID 33301246", query: "33301246" },
];

export function DoiWorkspace({
  defaultStyle = "nlm",
  showStyleSwitcher = false,
  inputLabel = "DOI or PMID",
  inputPlaceholder = "Paste an identifier or a DOI or PubMed link",
  examples = defaultExamples,
}: {
  defaultStyle?: CitationStyle;
  showStyleSwitcher?: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
  examples?: readonly { label: string; query: string }[];
}) {
  const [query, setQuery] = useState("");
  const [style, setStyle] = useState(defaultStyle);
  const [result, setResult] = useState<SavedCitation | null>(null);
  const [saved, setSaved] = useState<SavedCitation[]>([]);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saveEdits, setSaveEdits] = useState(true);
  const [showAllAuthors, setShowAllAuthors] = useState(false);
  const activeRequest = useRef(false);
  const resultCard = useRef<HTMLDivElement>(null);
  const savedRef = useRef<SavedCitation[]>([]);
  const metadata = result?.metadata;
  const citation = metadata ? formatCitation(metadata, style, { showAllAuthors }) : null;
  const savedIndex = saved.findIndex((entry) => entry.id === result?.id);
  const bulkActionsDisabled = savedIndex >= 0 && Boolean(metadata && getMissingCitationFields(metadata).length);
  const inText = formatInTextCitation(style, savedIndex < 0 ? 1 : savedIndex + 1);

  useEffect(() => {
    function syncSaved() {
      try {
        savedRef.current = readSavedCitations();
        setSaved(savedRef.current);
      } catch {
        setStorageAvailable(false);
      }
    }
    syncSaved();
    function syncFromOtherTab(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) syncSaved();
    }
    window.addEventListener("storage", syncFromOtherTab);
    return () => window.removeEventListener("storage", syncFromOtherTab);
  }, []);

  useEffect(() => {
    if (!resultCard.current) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultCard.current.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
  }, [result?.id]);

  function updateSaved(update: (current: SavedCitation[]) => SavedCitation[]) {
    let current = savedRef.current;
    if (storageAvailable) {
      try {
        current = readSavedCitations();
      } catch {
        setStorageAvailable(false);
      }
    }
    const next = update(current);
    savedRef.current = next;
    setSaved(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }

  async function lookup(value: string) {
    if (activeRequest.current) return;
    setError("");
    setFeedback("");
    setResult(null);
    setIsEditing(false);
    setSaveEdits(true);
    setShowAllAuthors(false);
    if (!value.trim()) {
      setError("Enter a DOI, DOI link, PMID, or PubMed link.");
      return;
    }

    activeRequest.current = true;
    setLoading(true);
    try {
      const response = await fetch("/api/citations/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: value }),
      });
      const payload = await response.json() as CitationLookupSuccess | {
        ok: false;
        error: { message: string };
      };
      if (!payload.ok) {
        setError(payload.error.message);
        return;
      }
      if (!response.ok) throw new Error("Lookup failed");

      const article = payload.metadata;
      const id = article.doi ? `doi:${article.doi.toLowerCase()}` : `pmid:${article.pubmedId}`;
      const entry = { id, metadata: article };
      let selected = entry;
      if (payload.citation) {
        updateSaved((current) => {
          const existing = current.find((item) =>
            item.id === id || (article.pubmedId && item.metadata.pubmedId === article.pubmedId),
          );
          if (existing?.edited) {
            selected = existing;
            return current;
          }
          if (existing) return current.map((item) => item.id === existing.id ? entry : item);
          return [...current, entry];
        });
      }
      setResult(selected);
    } catch {
      setError("We couldn’t complete the lookup. Please try again.");
    } finally {
      activeRequest.current = false;
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookup(query);
  }

  function updateMetadata(changes: Partial<ArticleMetadata>) {
    if (!result) return;
    const next = { ...result, edited: true, metadata: { ...result.metadata, ...changes } };
    setResult(next);
    setFeedback("");
    if (!saveEdits) return;
    updateSaved((current) => {
      const found = current.some((item) => item.id === next.id);
      const isComplete = getMissingCitationFields(next.metadata).length === 0;
      if (!isComplete) return current;
      return found ? current.map((item) => item.id === next.id ? next : item) : [...current, next];
    });
  }

  async function copy(citationToCopy: FormattedCitation, success: string) {
    setFeedback("");
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        try {
          await navigator.clipboard.write([new ClipboardItem({
            "text/plain": new Blob([citationToCopy.text], { type: "text/plain" }),
            "text/html": new Blob([citationToCopy.html], { type: "text/html" }),
          })]);
          setFeedback(success);
          return;
        } catch {
          // Some browsers expose rich clipboard APIs but decline the write.
        }
      }
      await navigator.clipboard.writeText(citationToCopy.text);
      setFeedback(success);
    } catch {
      setFeedback("Copy failed. Select the citation and copy it manually.");
    }
  }

  return (
    <div className={styles.workspace}>
      <Paper className={styles.searchPanel} radius="xl" withBorder>
        {showStyleSwitcher && (
          <div className={styles.pills} role="group" aria-label="Citation style">
            {Object.entries(citationStyles).map(([value, label]) => (
              <Button key={value} type="button" radius="xl" size="sm" className={styles.pill}
                aria-pressed={style === value}
                onClick={() => { setStyle(value as CitationStyle); setFeedback(""); }}>
                {label}
              </Button>
            ))}
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate>
          <label className={styles.label} htmlFor="citation-query">{inputLabel}</label>
          <div className={styles.form}>
            <TextInput id="citation-query" classNames={{ input: styles.input }}
              error={error || undefined}
              onChange={(event) => { setQuery(event.currentTarget.value); setError(""); }}
              placeholder={inputPlaceholder}
              autoComplete="off" spellCheck={false} maxLength={500}
              value={query} disabled={loading} />
            <Button className={`${styles.primaryButton} ${styles.submitButton}`}
              type="submit" size="lg" disabled={loading} aria-busy={loading}>
              {loading ? "Looking up…" : "Generate reference"}
            </Button>
          </div>
        </form>
        <div className={styles.samples}>
          <span>Try an example</span>
          {examples.map((sample) => (
            <Button key={sample.query} type="button" size="xs" radius="xl" variant="default"
              disabled={loading} onClick={() => { setQuery(sample.query); void lookup(sample.query); }}>
              {sample.label}
            </Button>
          ))}
        </div>
      </Paper>

      {metadata && citation && (
        <div className={styles.previewStack} ref={resultCard}>
          <CitationResultPreview metadata={metadata} citation={citation} inText={inText} style={style}
            isEditing={isEditing} showAllAuthors={showAllAuthors}
            onToggleAuthors={setShowAllAuthors} onToggleEdit={() => setIsEditing(!isEditing)}
            onCopyReference={() => void copy(citation, "Reference copied.")}
            onCopyInText={() => void copy(inText, "In-text citation copied.")}
            onUpdate={updateMetadata} />
          <p className={styles.sourceNote}>
            Metadata source: {metadata.source === "pubmed+crossref" ? "PubMed and Crossref" : metadata.source === "pubmed" ? "PubMed" : "Crossref"}.
          </p>
          {metadata.source === "crossref" && !metadata.journalAbbreviation.trim() && (
            <p className={styles.sourceNote}>
              Check the <a href="https://www.ncbi.nlm.nih.gov/nlmcatalog/journals">NLM journal abbreviation</a> and add it in Edit details.
            </p>
          )}
        </div>
      )}
      <div role="status" className={feedback ? styles.copyFeedback : undefined}>{feedback}</div>
      <SavedCitations entries={saved} style={style} showAllAuthors={showAllAuthors} storageAvailable={storageAvailable}
        bulkActionsDisabled={bulkActionsDisabled}
        onCopy={(formatted) => void copy(formatted, "Saved references copied.")}
        onEdit={(entry) => {
          if (activeRequest.current) return;
          setFeedback("");
          setResult(entry);
          setIsEditing(true);
          setSaveEdits(true);
          const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          resultCard.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
        }}
        onRemove={(id) => {
          if (result?.id === id) setSaveEdits(false);
          updateSaved((entries) => entries.filter((entry) => entry.id !== id));
        }}
        onClear={() => { setSaveEdits(false); updateSaved(() => []); }} />
    </div>
  );
}
