import { ToolPage } from "@/components/tool-page";
import { pageMetadata } from "@/app/site-info";
import { toolPages } from "@/app/tool-page-content";

const content = toolPages.vancouver;
export const metadata = pageMetadata(content.path, content.title, content.description);

export default function Page() {
  return <ToolPage content={content} />;
}
