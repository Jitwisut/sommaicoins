import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

const PRIVATE_PATHS = [
  "/admin",
  "/api/",
  "/account",
  "/cart",
  "/checkout",
  "/wishlist",
  "/login",
  "/register",
  "/orders/",
];

const PUBLIC_ALLOW = ["/", "/llms.txt", "/llms-full.txt"];

/**
 * Search Engine (SEO) + AI Search / Answer Engine (AEO & GEO) Crawler Policy
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_PATHS,
      },
      // Explicitly welcome major AI Search & Citation Crawlers for GEO/AEO visibility
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "GPTBot",
          "PerplexityBot",
          "Claude-SearchBot",
          "ClaudeBot",
          "Google-Extended",
          "Applebot",
        ],
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
