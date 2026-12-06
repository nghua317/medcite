import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { MantineProvider } from "@mantine/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

let vite;
let CitationResultPreview;
let SavedCitations;

before(async () => {
  vite = await createServer({
    configFile: false,
    appType: "custom",
    server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  ({ CitationResultPreview } = await vite.ssrLoadModule("/features/citation/citation-result-preview.tsx"));
  ({ SavedCitations } = await vite.ssrLoadModule("/features/citation/saved-citations.tsx"));
});

after(async () => vite?.close());

const metadata = {
  title: "Risk of Lyme Disease in New York",
  authors: ["First A", "Second B", "Third C", "Fourth D", "Fifth E", "Sixth F", "Seventh G"],
  journal: "Example Journal", journalAbbreviation: "", year: "2024",
  publicationDate: "", electronicPublicationDate: "", volume: "", issue: "", pages: "",
  doi: "", pubmedId: "",
};

function render(Component, props) {
  return renderToStaticMarkup(createElement(MantineProvider, null, createElement(Component, props)));
}

test("Show all authors is available only for NLM with more than six authors", () => {
  const citation = { text: "Citation", html: "Citation" };
  for (const [style, authors, visible] of [
    ["nlm", metadata.authors, true],
    ["nlm", metadata.authors.slice(0, 6), false],
    ["ama", metadata.authors, false],
    ["vancouver", metadata.authors, false],
  ]) {
    const html = render(CitationResultPreview, { metadata: { ...metadata, authors }, style, citation, inText: citation });
    assert.equal(html.includes("Show all authors"), visible, style);
  }
});

test("an incomplete active saved reference disables bulk actions and shows a notice", () => {
  for (const bulkActionsDisabled of [false, true]) {
    const html = render(SavedCitations, {
      entries: [{ id: "one", metadata }], style: "nlm", storageAvailable: true, bulkActionsDisabled,
    });
    for (const label of ["Copy all", "Export .ris", "Export .bib", "Clear all"]) {
      const button = (html.match(/<button\b[\s\S]*?<\/button>/g) ?? [])
        .find((markup) => markup.includes(`>${label}<`));
      assert.ok(button, label);
      assert.equal(/ disabled(?:="")?[ >]/.test(button), bulkActionsDisabled && label !== "Clear all", label);
    }
    assert.equal(html.includes("Finish the required fields in the active editor before copying or exporting all."), bulkActionsDisabled);
  }
});
