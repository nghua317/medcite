import { Button, Paper } from "@mantine/core";
import { exportBibtex, exportRis } from "./export-citations";
import { formatCitation, type CitationStyle, type FormattedCitation } from "./format-citation";
import type { ArticleMetadata } from "./server/types";
import styles from "./citation.module.css";

export type SavedCitation = { id: string; metadata: ArticleMetadata; edited?: boolean };
export const storageKey = "medcite-saved-citations-v1";

export function readSavedCitations(): SavedCitation[] {
  const value = window.localStorage.getItem(storageKey);
  if (!value) return [];
  try {
    const entries: unknown = JSON.parse(value);
    if (!Array.isArray(entries)) return [];
    const fields = ["doi", "title", "journal", "journalAbbreviation", "year", "publicationDate",
      "electronicPublicationDate", "pubmedId", "volume", "issue", "pages"] as const;
    return entries.filter((entry) => entry && typeof entry.id === "string" && entry.metadata &&
      fields.every((field) => typeof entry.metadata[field] === "string") &&
      Array.isArray(entry.metadata.authors) &&
      entry.metadata.authors.every((author: unknown) => typeof author === "string"));
  } catch {
    return [];
  }
}

type SavedCitationsProps = {
  entries: SavedCitation[];
  style: CitationStyle;
  showAllAuthors: boolean;
  storageAvailable: boolean;
  bulkActionsDisabled: boolean;
  onCopy: (citation: FormattedCitation) => void;
  onRemove: (id: string) => void;
  onEdit: (entry: SavedCitation) => void;
  onClear: () => void;
};

function download(content: string, extension: "ris" | "bib") {
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `medcite-references.${extension}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SavedCitations({
  entries, style, showAllAuthors, storageAvailable, bulkActionsDisabled, onCopy, onRemove, onEdit, onClear,
}: SavedCitationsProps) {
  if (!entries.length) return null;
  const references = entries.map(({ metadata }) => formatCitation(metadata, style, { showAllAuthors }));
  const articles = entries.map(({ metadata }) => metadata);

  return (
    <Paper component="section" className={styles.savedCard} radius="lg" withBorder aria-labelledby="saved-title">
      <h2 id="saved-title" className={styles.resultTitle}>Saved references</h2>
      <p className={styles.helperText}>{storageAvailable ? "Saved locally in this browser. No account required." : "Browser storage is unavailable. References are held on this page."}</p>
      {bulkActionsDisabled && (
        <p className={styles.helperText} role="status">
          Finish the required fields in the active editor before copying or exporting all.
        </p>
      )}
      <div className={styles.actions}>
        <Button variant="default" size="xs" disabled={bulkActionsDisabled} onClick={() => onCopy({
          text: references.map(({ text }, index) => `${index + 1}. ${text}`).join("\n\n"),
          html: `<ol>${references.map(({ html }) => `<li>${html}</li>`).join("")}</ol>`,
        })}>Copy all</Button>
        <Button variant="default" size="xs" disabled={bulkActionsDisabled}
          onClick={() => download(exportRis(articles), "ris")}>Export .ris</Button>
        <Button variant="default" size="xs" disabled={bulkActionsDisabled}
          onClick={() => download(exportBibtex(articles), "bib")}>Export .bib</Button>
        <Button variant="default" size="xs" onClick={onClear}>Clear all</Button>
      </div>
      <ol className={styles.savedList}>
        {entries.map((entry, index) => (
          <li key={entry.id}>
            <div className={styles.savedItem}>
              <span dangerouslySetInnerHTML={{ __html: references[index].html }} />
              <div className={styles.actions}>
                <Button variant="default" size="xs" aria-label={`Edit ${entry.metadata.title}`}
                  onClick={() => onEdit(entry)}>Edit</Button>
                <Button variant="default" size="xs" aria-label={`Remove ${entry.metadata.title}`}
                  onClick={() => onRemove(entry.id)}>Remove</Button>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Paper>
  );
}
