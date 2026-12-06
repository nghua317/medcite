import type { MetadataRoute } from "next";
import { generatorLinks, guideLinks, siteUrl } from "./site-info";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    ...generatorLinks.map(({ href }) => href),
    "/guides", ...guideLinks.map(({ href }) => href), "/faq", "/about", "/contact", "/privacy", "/terms",
  ];
  return routes.map((route) => ({ url: siteUrl(route) }));
}
