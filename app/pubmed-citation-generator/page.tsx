import { ToolPage } from "@/components/tool-page";
import { pageMetadata } from "@/app/site-info";
import { toolPages } from "@/app/tool-page-content";

const content = toolPages.pubmed;
export const metadata = pageMetadata(content.path, content.title, content.description);

export default function Page() {
  return (
    <ToolPage content={content} input={{
      inputLabel: "PMID or PubMed link",
      inputPlaceholder: "Paste a PMID (e.g. 33301246) or PubMed link (DOI also works)",
      examples: [
        { label: "PMID 33301246", query: "33301246" },
        { label: "PMID 33406353", query: "33406353" },
      ],
    }} />
  );
}
