import assert from "node:assert/strict";
import test from "node:test";
import { findInCrossref, findInPubMed, findInPubMedByPmid } from "./providers.ts";

test("Crossref fallback fetches metadata for the exact DOI", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (input) => {
    requestedUrl = new URL(input);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        message: {
          DOI: "10.1000/Example.1",
          type: "journal-article",
          title: ["A medical study"],
          "container-title": ["Example Medical Journal"],
          author: [{ given: "Jane A", family: "Smith" }],
          "published-print": { "date-parts": [[2024, 5]] },
        },
      }),
    };
  };

  try {
    const result = await findInCrossref("10.1000/example.1");

    assert.equal(requestedUrl.pathname, "/works/10.1000%2Fexample.1");
    assert.equal(result.metadata.title, "A medical study");
    assert.equal(result.metadata.doi, "10.1000/Example.1");
    assert.equal(result.isJournalArticle, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("PMID lookup goes directly to ESummary and preserves its canonical DOI", async (context) => {
  const requests = [];
  context.mock.method(globalThis, "fetch", async (url) => {
    requests.push(new URL(url));
    return Response.json({
      result: { 33301246: {
        title: "A medical study", fulljournalname: "Example Medical Journal",
        source: "Example Med J", pubtype: ["Journal Article"], pubdate: "2020 Dec 31",
        authors: [{ name: "Polack FP" }],
        articleids: [{ idtype: "doi", value: "10.1056/NEJMoa2034577" }],
      } },
    });
  });
  const result = await findInPubMedByPmid("33301246");
  assert.equal(requests.length, 1);
  assert.equal(requests[0].pathname, "/entrez/eutils/esummary.fcgi");
  assert.equal(requests[0].searchParams.get("id"), "33301246");
  assert.equal(result.metadata.pubmedId, "33301246");
  assert.equal(result.metadata.doi, "10.1056/NEJMoa2034577");
  assert.equal(result.isJournalArticle, true);
});

test("Crossref uses article-number when page is blank and prefers page when present", async (context) => {
  const doi = "10.1000/example.1";
  for (const [page, expected] of [[undefined, "e012345"], ["  ", "e012345"], ["e123-5", "e123-5"]]) {
    const fetch = context.mock.method(globalThis, "fetch", async () => Response.json({
      message: { DOI: doi, type: "journal-article", page, "article-number": "e012345" },
    }));
    assert.equal((await findInCrossref(doi)).metadata.pages, expected);
    fetch.mock.restore();
  }
});

test("PubMed ESummary rejects upstream errors and malformed envelopes", async (context) => {
  for (const payload of [{ error: "Service unavailable", result: {} }, {}, { result: [] }, null]) {
    const fetch = context.mock.method(globalThis, "fetch", async () => Response.json(payload));
    await assert.rejects(findInPubMedByPmid("123"));
    fetch.mock.restore();
  }
});

test("PubMed ESummary returns no entry for a missing PMID or an HTTP 404", async (context) => {
  const fetch = context.mock.method(globalThis, "fetch", async () => Response.json({
    result: { uids: ["123"], 123: { error: "cannot get document summary" } },
  }));
  assert.equal(await findInPubMedByPmid("123"), null);
  fetch.mock.restore();
  context.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));
  assert.equal(await findInPubMedByPmid("123"), null);
});

test("a PubMed DOI lookup rejects a conflicting record even when it is the only result", async (context) => {
  context.mock.method(globalThis, "fetch", async (url) => Response.json(
    new URL(url).pathname.endsWith("esearch.fcgi")
      ? { esearchresult: { idlist: ["123"] } }
      : { result: { 123: { articleids: [{ idtype: "doi", value: "10.1000/other" }] } } },
  ));
  assert.equal(await findInPubMed("10.1000/Example.1"), null);
});

test("Crossref fallback rejects a record whose DOI does not match", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ message: { DOI: "10.1000/other" } }),
  });

  try {
    assert.equal(await findInCrossref("10.1000/requested"), null);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
