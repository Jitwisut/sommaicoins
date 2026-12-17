import type { ShowcaseTheme } from "@prisma/client";

export interface CollectionThemePalette {
  id: ShowcaseTheme;
  labelTh: string;
  labelEn: string;
  panel: string;
  text: string;
  accent: string;
  border: string;
  muted: string;
  watermark: string;
  buttonBg: string;
  buttonText: string;
  isDarkPanel: boolean;
}

/**
 * Rich Museum Vitrine Solid Color System
 * High-contrast dark lacquer/vault cabinets over crisp Mulberry Rag paper (#F7F5F0)
 * so real metallic silver, bronze, clay, and aged cotton banknotes stand out unmistakably.
 */
export const COLLECTION_THEMES: Record<ShowcaseTheme, CollectionThemePalette> = {
  AMULET_CLAY: {
    id: "AMULET_CLAY",
    labelTh: "พระเครื่องเนื้อผง",
    labelEn: "Sacred Clay Amulets",
    panel: "#392F26",
    text: "#F5F0E6",
    accent: "#D3B37E",
    border: "#5A4B3E",
    muted: "#D6CBB8",
    watermark: "rgba(245, 240, 230, 0.06)",
    buttonBg: "#F5F0E6",
    buttonText: "#141513",
    isDarkPanel: true,
  },
  AMULET_METAL: {
    id: "AMULET_METAL",
    labelTh: "พระเครื่องเนื้อโลหะ",
    labelEn: "Sacred Metal Amulets",
    panel: "#181917",
    text: "#F5F2EB",
    accent: "#C8A763",
    border: "#363834",
    muted: "#CAC6BC",
    watermark: "rgba(245, 242, 235, 0.06)",
    buttonBg: "#F5F2EB",
    buttonText: "#141513",
    isDarkPanel: true,
  },
  SILVER_COIN: {
    id: "SILVER_COIN",
    labelTh: "เหรียญเงิน",
    labelEn: "Historic Silver Coins",
    panel: "#232A30",
    text: "#F5F2EB",
    accent: "#C9AA6E",
    border: "#3D4750",
    muted: "#C7CFD6",
    watermark: "rgba(245, 242, 235, 0.06)",
    buttonBg: "#F5F2EB",
    buttonText: "#141513",
    isDarkPanel: true,
  },
  BRONZE_COIN: {
    id: "BRONZE_COIN",
    labelTh: "เหรียญทองแดง",
    labelEn: "Bronze & Copper Medals",
    panel: "#4F211C",
    text: "#F7F2EA",
    accent: "#DFB885",
    border: "#743931",
    muted: "#E2CFC2",
    watermark: "rgba(247, 242, 234, 0.07)",
    buttonBg: "#F7F2EA",
    buttonText: "#141513",
    isDarkPanel: true,
  },
  ANTIQUE_BANKNOTE: {
    id: "ANTIQUE_BANKNOTE",
    labelTh: "ธนบัตรเก่า",
    labelEn: "Historic Siam Banknotes",
    panel: "#1A3128",
    text: "#F5F2EB",
    accent: "#C5B48B",
    border: "#324F43",
    muted: "#C8D5CE",
    watermark: "rgba(245, 242, 235, 0.06)",
    buttonBg: "#F5F2EB",
    buttonText: "#141513",
    isDarkPanel: true,
  },
};

export function getThemeCssVars(theme: ShowcaseTheme): React.CSSProperties {
  const p = COLLECTION_THEMES[theme] ?? COLLECTION_THEMES.SILVER_COIN;
  return {
    "--collection-panel": p.panel,
    "--collection-text": p.text,
    "--collection-accent": p.accent,
    "--collection-border": p.border,
    "--collection-muted": p.muted,
    "--collection-watermark": p.watermark,
  } as React.CSSProperties;
}
