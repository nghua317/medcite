import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import test, { after, before } from "node:test";
import nextConfig from "../next.config.ts";

const require = createRequire(import.meta.url);
const externalUrl = process.env.MEDCITE_TEST_URL;
let baseUrl = externalUrl;
let server;

function mockMetadataProviders() {
  const fetchNetwork = globalThis.fetch;
  globalThis.fetch = (input, options) => {
    const url = new URL(typeof input === "object" && "url" in input ? input.url : String(input));
    if (url.hostname !== "eutils.ncbi.nlm.nih.gov") return fetchNetwork(input, options);
    const id = "33301246";
    if (url.pathname.endsWith("esearch.fcgi")) {
      return Promise.resolve(Response.json({ esearchresult: { idlist: [id] } }));
    }
    switch (url.searchParams.get("id")) {
      case "123": return Promise.resolve(Response.json({ error: "Service unavailable" }));
      case "124": return Promise.resolve(Response.json({ header: {} }));
      case "125": return Promise.resolve(Response.json({ result: { uids: [] } }));
    }
    return Promise.resolve(Response.json({ result: { [id]: {
      title: "Safety and efficacy of the BNT162b2 mRNA Covid-19 vaccine",
      fulljournalname: "The New England Journal of Medicine", source: "N Engl J Med",
      authors: [{ name: "Polack FP" }], pubtype: ["Journal Article"],
      pubdate: "2020 Dec 31", epubdate: "2020 Dec 10", volume: "383", issue: "27", pages: "2603-2615",
      articleids: [{ idtype: "doi", value: "10.1056/NEJMoa2034577" }],
    } } }));
  };
}

before(async () => {
  if (baseUrl) return;
  const preload = `data:text/javascript,${encodeURIComponent(`(${mockMetadataProviders})()`)}`;
  server = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", "0"], {
    env: {
      ...process.env,
      NEXT_TELEMETRY_DISABLED: "1",
      NODE_ENV: "development",
      NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import=${preload}`].filter(Boolean).join(" "),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise((resolve, reject) => {
    let output = "";
    const timeout = setTimeout(() => reject(new Error(`Next server startup timed out.\n${output}`)), 45_000);
    server.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    server.once("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Next server exited with code ${code}.\n${output}`));
    });
    const onOutput = (chunk) => {
      output += chunk;
      const url = output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      if (url && output.includes("Ready in")) {
        clearTimeout(timeout);
        baseUrl = url;
        resolve();
      }
    };
    server.stdout.on("data", onOutput);
    server.stderr.on("data", onOutput);
  });
}, { timeout: 50_000 });

after(() => server?.kill());

async function getPage(path) {
  const response = await fetch(new URL(path, baseUrl), { signal: AbortSignal.timeout(45_000) });
  return { response, html: await response.text() };
}

function schemaEntries(html) {
  return Array.from(html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g),
    ([, json]) => JSON.parse(json)["@graph"]).flat();
}

test("homepage HTML is not cached across frontend deployments", async () => {
  const rules = await nextConfig.headers();
  const homeRule = rules.find((rule) => rule.source === "/");
  const cacheHeader = homeRule?.headers.find((header) => header.key === "Cache-Control");
  assert.equal(cacheHeader?.value, "no-store, must-revalidate");
});

test("the NLM homepage supports DOI and PMID and exposes NLM examples and site schema", async () => {
  const { response, html } = await getPage("/");
  assert.equal(response.status, 200);
  assert.match(html, /<h1>NLM Citation Generator<\/h1>/);
  assert.match(html, /<title>NLM Citation Generator \| MedCite<\/title>/);
  assert.match(html, /NLM journal citation examples/);
  assert.match(html, /What are Epub and PMID in an NLM citation\?/);
  const form = html.match(/<form\b[\s\S]*?<\/form>/)?.[0] ?? "";
  assert.match(form, /DOI or PMID/);
  assert.match(html, /NEJM DOI/);
  assert.match(html, /PMID 33301246/);
  assert.deepEqual(schemaEntries(html).map((schema) => schema["@type"]).sort(),
    ["FAQPage", "Organization", "WebApplication", "WebSite"]);
});

test("lookup API rejects title search requests", async () => {
  const lookup = await fetch(new URL("/api/citations/lookup", baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: "medical education", kind: "title" }),
  });
  const payload = await lookup.json();
  assert.equal(lookup.status, 400);
  assert.equal(payload.error.code, "INVALID_DOI");
  assert.match(payload.error.message, /PMID/);
});

test("lookup API returns the same NLM-compatible payload for legacy DOI requests and PMID queries",
  { skip: Boolean(externalUrl) }, async () => {
    const requests = [
      { doi: "https://doi.org/10.1056/nejmoa2034577" },
      { query: "PMID: 33301246" },
      { query: "https://pubmed.ncbi.nlm.nih.gov/33301246/" },
    ];
    const results = [];
    for (const payload of requests) {
      const response = await fetch(new URL("/api/citations/lookup", baseUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      assert.equal(response.status, 200);
      results.push(await response.json());
    }
    assert.deepEqual(results[0], results[1]);
    assert.deepEqual(results[0], results[2]);
    const [{ ok, doi, metadata, citation, formattingStatus }] = results;
    assert.equal(ok, true);
    assert.equal(doi, "10.1056/NEJMoa2034577");
    assert.equal(metadata.source, "pubmed");
    assert.equal(formattingStatus, "ready");
    assert.match(citation, /2020 Dec 31;383\(27\):2603-15\. doi: 10\.1056\/NEJMoa2034577\. Epub 2020 Dec 10\. PMID: 33301246\.$/);
  },
);

test("PMID lookup reports upstream failures as 502 and missing records as 404",
  { skip: Boolean(externalUrl) }, async () => {
    for (const [query, status, code] of [
      ["123", 502, "UPSTREAM_FAILURE"],
      ["124", 502, "UPSTREAM_FAILURE"],
      ["125", 404, "NOT_FOUND"],
    ]) {
      const response = await fetch(new URL("/api/citations/lookup", baseUrl), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      assert.equal(response.status, status, query);
      assert.equal((await response.json()).error.code, code);
    }
  },
);

const toolTitles = {
  "/ama-citation-generator": "AMA 11th Edition Citation Generator",
  "/vancouver-citation-generator": "Vancouver Citation Generator",
  "/pubmed-citation-generator": "PubMed Citation Generator",
};
const toolPages = Object.keys(toolTitles);

const guides = [
  "/guides/how-to-cite-medical-journal-article-nlm",
  "/guides/find-a-doi",
  "/guides/check-a-generated-citation",
  "/guides/ama-in-text-citation",
  "/guides/vancouver-citation-style",
  "/guides/ama-vs-vancouver-vs-nlm",
];

const infoPages = ["/guides", "/faq", "/about", "/contact", "/privacy", "/terms"];

test("all public pages have a main landmark and a canonical URL listed in the sitemap", async () => {
  const { response, html: sitemap } = await getPage("/sitemap.xml");
  assert.equal(response.status, 200);
  assert.equal((sitemap.match(/<loc>https:\/\/citeease\.com<\/loc>/g) ?? []).length, 1);
  assert.doesNotMatch(sitemap, /\/nlm-citation-generator/);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/citeease\.com\/tools<\/loc>/);
  for (const path of ["/", ...toolPages, ...guides, ...infoPages]) {
    const { response, html } = await getPage(path);
    const url = path === "/" ? "https://citeease.com" : `https://citeease.com${path}`;
    assert.equal(response.status, 200, path);
    assert.doesNotMatch(html, /href="\/tools"/, path);
    assert.match(html, /<main[ >]/, path);
    assert.match(html, /<h1[ >]/, path);
    assert.ok(html.includes(`rel="canonical" href="${url}"`), `missing canonical for ${path}`);
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `missing sitemap URL for ${path}`);
  }
});

test("the removed tools directory returns a 404 without linking back to itself", async () => {
  const { response, html } = await getPage("/tools");
  assert.equal(response.status, 404);
  assert.doesNotMatch(html, /href="\/tools"/);
});

test("the old NLM route permanently redirects to the homepage", async () => {
  const response = await fetch(new URL("/nlm-citation-generator", baseUrl), { redirect: "manual" });
  assert.equal(response.status, 308);
  assert.equal(response.headers.get("location"), "/");
});

test("only the PubMed tool offers style switching and defaults to NLM", async () => {
  for (const path of ["/", ...toolPages]) {
    const { html } = await getPage(path);
    const switcher = html.match(/<div[^>]*aria-label="Citation style"[^>]*>(.*?)<\/div>/s)?.[1];
    if (path === "/pubmed-citation-generator") {
      assert.match(switcher ?? "", /aria-pressed="true"[^>]*>(?:(?!<\/button>)[\s\S])*NLM<\/span>/);
      assert.match(switcher, /AMA 11th/);
      assert.match(switcher, /Vancouver/);
    } else {
      assert.equal(switcher, undefined, path);
    }
  }
});

test("tool pages show FAQ and example content", async () => {
  for (const path of toolPages) {
    const { html } = await getPage(path);
    const schema = schemaEntries(html);
    assert.deepEqual(schema.map((entry) => entry["@type"]).sort(), ["BreadcrumbList", "FAQPage", "WebApplication"]);
    for (const entry of schema.find((entry) => entry["@type"] === "FAQPage").mainEntity) {
      assert.ok(html.includes(entry.name), path);
      assert.ok(html.includes(entry.acceptedAnswer.text), path);
    }
    assert.match(html, /aria-expanded="false"/);
    for (const pmid of ["33301246", "33406353", "39282906"]) {
      assert.ok(html.includes(`href="https://pubmed.ncbi.nlm.nih.gov/${pmid}/"`), path);
    }
  }
});

test("each tool shows a two-level breadcrumb in the page and its structured data", async () => {
  for (const [path, title] of Object.entries(toolTitles)) {
    const { html } = await getPage(path);
    const breadcrumb = html.match(/<nav[^>]*aria-label="Breadcrumb"[^>]*>(.*?)<\/nav>/s)?.[1];
    assert.equal(breadcrumb, `<a href="/">Home</a><span aria-current="page">${title}</span>`);
    const schema = schemaEntries(html).find((entry) => entry["@type"] === "BreadcrumbList");
    assert.deepEqual(schema?.itemListElement, [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://citeease.com" },
      { "@type": "ListItem", position: 2, name: title, item: `https://citeease.com${path}` },
    ]);
  }
});

test("the PubMed workspace leads with PMID while the citation style pages keep the default input", async () => {
  for (const path of ["/", ...toolPages]) {
    const { html } = await getPage(path);
    const workspace = html.match(/<section id="citation-tool"[^>]*>(.*?)<\/section>/s)?.[1] ?? "";
    const pubmed = path === "/pubmed-citation-generator";
    const label = pubmed ? "PMID or PubMed link" : "DOI or PMID";
    const placeholder = pubmed
      ? "Paste a PMID (e.g. 33301246) or PubMed link (DOI also works)"
      : "Paste an identifier or a DOI or PubMed link";
    assert.ok(workspace.includes(`for="citation-query">${label}</label>`), path);
    assert.ok(workspace.includes(`placeholder="${placeholder}"`), path);
    const examples = workspace.split("Try an example")[1] ?? "";
    const exampleLabels = Array.from(examples.matchAll(/>(NEJM DOI|PMID \d+)</g), ([, label]) => label);
    assert.deepEqual(exampleLabels, pubmed ? ["PMID 33301246", "PMID 33406353"] : ["NEJM DOI", "PMID 33301246"], path);
  }
});

test("the guide index links all guides and each guide exposes article and breadcrumb schema", async () => {
  const { html: index } = await getPage("/guides");
  for (const path of guides) {
    assert.ok(index.includes(`href="${path}"`), path);
    const { html } = await getPage(path);
    assert.deepEqual(schemaEntries(html).map((entry) => entry["@type"]).sort(), ["Article", "BreadcrumbList"], path);
    assert.match(html, /href="\/(#citation-tool|(?:ama|vancouver)-citation-generator)"/, path);
    assert.doesNotMatch(html, /href="\/nlm-citation-generator"/, path);
  }
});

test("legacy guides describe PMID lookup and browser storage where relevant", async () => {
  for (const path of ["/guides/find-a-doi", "/guides/how-to-cite-medical-journal-article-nlm"]) {
    const { html } = await getPage(path);
    assert.match(html, /PMID or (?:a )?PubMed (?:article )?URL/);
    assert.doesNotMatch(html, /version requires a DOI/);
  }
  for (const path of ["/guides/check-a-generated-citation", "/guides/how-to-cite-medical-journal-article-nlm"]) {
    const { html } = await getPage(path);
    assert.match(html, /saved in this browser/);
    assert.match(html, /Clear all/);
    assert.doesNotMatch(html, /on the page only|not saved after you leave/);
  }
});

test("tool FAQs explain author truncation and reserve Show all authors for NLM", async () => {
  for (const [path, expected, supportsOverride] of [
    ["/ama-citation-generator", /first three followed by et al\./, false],
    ["/vancouver-citation-generator", /first six followed by et al\./, false],
    ["/", /Show all authors/, true],
  ]) {
    const { html } = await getPage(path);
    const answers = schemaEntries(html).find((entry) => entry["@type"] === "FAQPage").mainEntity
      .map(({ acceptedAnswer }) => acceptedAnswer.text).join(" ");
    assert.match(answers, expected);
    assert.equal(answers.includes("Show all authors"), supportsOverride);
    assert.doesNotMatch(answers, /You can show the full author list/);
  }
});

test("standalone FAQ schema matches every rendered FAQ question and answer", async () => {
  const { html } = await getPage("/faq");
  const schema = schemaEntries(html).find((entry) => entry["@type"] === "FAQPage");
  const plainText = (markup) => markup.replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
  const rendered = Array.from(html.matchAll(/aria-controls="([^"]+)"[^>]*>(.*?)<span aria-hidden="true">.*?<\/button><\/h3><div id="\1"[^>]*><p>(.*?)<\/p>/gs),
    ([, , question, answer]) => ({
      "@type": "Question", name: plainText(question),
      acceptedAnswer: { "@type": "Answer", text: plainText(answer) },
    }));
  assert.equal(rendered.length, 5);
  assert.deepEqual(schema?.mainEntity, rendered);
});

test("the header renders a collapsed Tools dropdown and the footer links the NLM homepage", async () => {
  const { html: home } = await getPage("/");
  const nav = home.match(/<nav[^>]*aria-label="Main navigation"[^>]*>(.*?)<\/nav>/s)?.[1] ?? "";
  assert.match(nav, /href="\/">Home<\/a>[\s\S]*<button[^>]*aria-expanded="false"[^>]*>Tools[\s\S]*href="\/guides">Guides<\/a>[\s\S]*href="\/about">About<\/a>/);
  const dropdownId = nav.match(/<button[^>]*aria-controls="([^"]+)"/)?.[1];
  assert.ok(dropdownId);
  const dropdown = nav.match(/<ul[^>]*\bhidden(?:="")?[^>]*>(.*?)<\/ul>/s)?.[0] ?? "";
  assert.ok(dropdown.includes(`id="${dropdownId}"`));
  const links = [
    ["/ama-citation-generator", "AMA 11th Citation Generator"],
    ["/vancouver-citation-generator", "Vancouver Citation Generator"],
    ["/pubmed-citation-generator", "PubMed Citation Generator"],
  ];
  const footer = home.match(/<footer\b[\s\S]*?<\/footer>/)?.[0] ?? "";
  const readLinks = (markup) => Array.from(markup.matchAll(/<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/g),
    ([, href, label]) => [href, label]);
  const footerTools = footer.match(/<h2>Tools<\/h2><ul>(.*?)<\/ul>/s)?.[1] ?? "";
  assert.deepEqual(readLinks(dropdown), links);
  assert.deepEqual(readLinks(footerTools), [["/", "NLM Citation Generator"], ...links]);
  assert.doesNotMatch(home, /href="\/nlm-citation-generator"/);
});

test("the FAQ and 404 render expected links and metadata", async () => {
  const { html: faq } = await getPage("/faq");
  assert.match(faq, /<button[^>]*aria-expanded="false"[^>]*aria-controls=/);
  assert.equal((faq.match(/href="\/#citation-tool"/g) ?? []).length, 1);
  const { response, html } = await getPage("/missing-page-for-medcite-tests");
  assert.equal(response.status, 404);
  assert.match(html, /<title>Page Not Found \| MedCite<\/title>/);
  assert.match(html, /<meta name="description" content="Find the medical citation generator/);
  assert.match(html, /<meta name="robots" content="[^"]*noindex/);
});
