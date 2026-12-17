import React from "react";
import { serializeJsonLd } from "@/lib/seo";

/**
 * Safe JSON-LD Script renderer with HTML character escaping
 * to prevent script-tag breakout while keeping valid JSON-LD for search & AI engines.
 */
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
