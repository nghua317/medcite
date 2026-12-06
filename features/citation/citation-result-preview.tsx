import { Alert, Button, Checkbox, Paper, Textarea, TextInput } from "@mantine/core";
import { citationStyles, getMissingCitationFields, type CitationStyle, type FormattedCitation } from "./format-citation";
import type { ArticleMetadata } from "./server/types";
import styles from "./citation.module.css";

type CitationResultPreviewProps = {
  metadata: ArticleMetadata;
  citation: FormattedCitation;
  inText: FormattedCitation;
  style: CitationStyle;
  isEditing: boolean;
  showAllAuthors: boolean;
  onToggleAuthors: (checked: boolean) => void;
  onCopyReference: () => void;
  onCopyInText: () => void;
  onToggleEdit: () => void;
  onUpdate: (changes: Partial<ArticleMetadata>) => void;
};

const detailFields = [
  ["electronicPublicationDate", "Epub date", "2020 Dec 10"],
  ["volume", "Volume"],
  ["issue", "Issue"],
  ["pages", "Pages or article number"],
  ["doi", "DOI"],
  ["pubmedId", "PMID"],
] as const;

export function CitationResultPreview({
  metadata, citation, inText, style, isEditing, showAllAuthors,
  onToggleAuthors, onCopyReference, onCopyInText, onToggleEdit, onUpdate,
}: CitationResultPreviewProps) {
  const missingFields = getMissingCitationFields(metadata);
  const authorCount = metadata.authors.filter((author) => author.trim()).length;
  const showAuthorToggle = style === "nlm" && authorCount > 6;

  return (
    <Paper className={styles.resultCard} radius="lg" withBorder>
      <div className={styles.resultHeader}>
        <h2 className={styles.resultTitle}>Your {citationStyles[style]} reference</h2>
        <div className={styles.actions}>
          <Button className={styles.primaryButton} disabled={!citation.text} onClick={onCopyReference}>Copy reference</Button>
          <Button variant="default" disabled={!citation.text} onClick={onCopyInText}>Copy in-text</Button>
        </div>
      </div>

      {citation.text ? (
        <>
          <div className={styles.citationText} aria-live="polite" dangerouslySetInnerHTML={{ __html: citation.html }} />
          <p className={styles.inText}>
            <strong>In-text example</strong>{" "}
            {style === "ama" ? "…in the phase 3 trial." : "…in the phase 3 trial "}
            <span dangerouslySetInnerHTML={{ __html: inText.html }} />
            {style !== "ama" && "."}
          </p>
        </>
      ) : (
        <Alert className={styles.citationText} color="yellow" title="Complete the required details" variant="light">
          In Edit details, add the missing fields to generate a reference: {missingFields.join(", ")}.
        </Alert>
      )}

      <div className={styles.resultControls}>
        <Button className={styles.editButton} aria-expanded={isEditing} aria-controls="citation-details"
          onClick={onToggleEdit} variant="subtle">
          {isEditing ? "Done editing" : "Edit details"}
        </Button>
        {showAuthorToggle && (
          <Checkbox checked={showAllAuthors} onChange={(event) => onToggleAuthors(event.currentTarget.checked)}
            label="Show all authors" size="sm" />
        )}
      </div>

      <div id="citation-details" hidden={!isEditing}>
        {isEditing && (
          <div className={styles.editor}>
            <p className={styles.editorHint}>Compare these details with the published article before using the reference.</p>
            <Textarea label="Authors (one per line)" value={metadata.authors.join("\n")}
              onChange={(event) => onUpdate({ authors: event.currentTarget.value.split("\n") })}
              autosize minRows={2} />
            <TextInput label="Article title" value={metadata.title}
              onChange={(event) => onUpdate({ title: event.currentTarget.value })} />
            <TextInput label="Journal name" value={metadata.journal}
              onChange={(event) => onUpdate({ journal: event.currentTarget.value })} />
            <TextInput label="Journal abbreviation" value={metadata.journalAbbreviation}
              description="Used in formatted references when present."
              onChange={(event) => onUpdate({ journalAbbreviation: event.currentTarget.value })} />
            <div className={styles.editGrid}>
              <TextInput label="Year" value={metadata.year}
                onChange={(event) => {
                  const year = event.currentTarget.value;
                  const publicationDate = /^\d{4}$/.test(year)
                    ? metadata.publicationDate.replace(/^\d{4}(?=\s|$)/, year)
                    : metadata.publicationDate;
                  onUpdate({ year, publicationDate });
                }} />
              <TextInput label="Publication date" value={metadata.publicationDate} placeholder="2020 Dec 31"
                onChange={(event) => {
                  const publicationDate = event.currentTarget.value;
                  const year = publicationDate.trim().match(/^\d{4}(?=\s|$)/)?.[0];
                  onUpdate(year ? { publicationDate, year } : { publicationDate });
                }} />
              {detailFields.map(([key, label, placeholder]) => (
                <TextInput key={key} label={label} placeholder={placeholder} value={metadata[key]}
                  onChange={(event) => onUpdate({ [key]: event.currentTarget.value })} />
              ))}
            </div>
          </div>
        )}
      </div>
    </Paper>
  );
}
