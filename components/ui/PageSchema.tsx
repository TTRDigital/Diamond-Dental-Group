import type { Seo } from "@/lib/types";
import { seoSchemaNodes } from "@/lib/schema";
import { JsonLd, PageJsonLd } from "@/components/ui/JsonLd";

/**
 * The structured data stored on the page in the CMS (seo.schema). Renders nothing when it is empty or not valid JSON-LD.
 * Also prints the page's structured data from seo/overrides.json, if it has any there (it then replaces every other block).
 */
export function PageSchema({ seo, path }: { seo: Seo; path: string }) {
  const nodes = seoSchemaNodes(seo.schema);
  return (
    <>
      <PageJsonLd path={path} />
      {nodes ? nodes.map((n, i) => <JsonLd key={i} data={n} />) : null}
    </>
  );
}
