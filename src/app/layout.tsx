import type { Metadata } from "next";
import { Anuphan, Taviraj, Bodoni_Moda, DM_Mono } from "next/font/google";
import "./globals.css";
import "./archive.css";
import { ContactProvider } from "@/components/ShopContact";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getStoreSettings } from "@/lib/settings";
import {
  DEFAULT_OG_IMAGE,
  absoluteUrl,
  buildOrganizationGraph,
  getSiteUrl,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-anuphan",
  display: "swap",
});

const taviraj = Taviraj({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-taviraj",
  display: "swap",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-bodoni",
  display: "swap",
});

const dmMono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-dm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "หอสะสม รัตนกาล | Rattanakal Archive — วัตถุสะสมทางประวัติศาสตร์",
    template: "%s | หอสะสม รัตนกาล",
  },
  description:
    "หอจัดแสดงและซื้อขายพระเครื่อง พระบูชา เหรียญกษาปณ์โบราณ เหรียญที่ระลึก และธนบัตรรัฐบาลสยาม พร้อม Interactive 3D Heritage Showcase ภาพถ่ายความละเอียดสูง และมาตรฐานความโปร่งใสด้านหลักฐาน",
  keywords: [
    "หอสะสม รัตนกาล",
    "Rattanakal Archive",
    "เหรียญกษาปณ์โบราณ",
    "เหรียญเงินโบราณ",
    "ธนบัตรรัฐบาลสยาม",
    "ธนบัตรเก่า",
    "เหรียญที่ระลึก รัชกาลที่ 9",
    "พระเครื่อง",
    "พระบูชา",
    "ของสะสมโบราณ",
    "Thai antique coins",
    "Siam banknotes",
  ],
  authors: [{ name: "ฝ่ายภัณฑารักษ์ หอสะสม รัตนกาล" }],
  creator: "หอสะสม รัตนกาล | Rattanakal Archive",
  publisher: "หอสะสม รัตนกาล | Rattanakal Archive",
  metadataBase: new URL(getSiteUrl()),
  alternates: {
    types: {
      "text/plain": [{ url: "/llms.txt", title: "Rattanakal Archive LLMs.txt" }],
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: "หอสะสม รัตนกาล | Rattanakal Archive",
    title: "หอสะสม รัตนกาล | Rattanakal Archive — วัตถุสะสมทางประวัติศาสตร์",
    description:
      "หอจัดแสดงและซื้อขายเหรียญกษาปณ์โบราณ เหรียญที่ระลึก ธนบัตรรัฐบาลสยาม พระเครื่อง และของสะสมทรงคุณค่า พร้อมมุมมอง 3 มิติและภาพถ่ายจากวัตถุจริง",
    url: getSiteUrl(),
    images: [
      {
        url: absoluteUrl(DEFAULT_OG_IMAGE),
        alt: "หอสะสม รัตนกาล — วัตถุสะสมทางประวัติศาสตร์",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "หอสะสม รัตนกาล | Rattanakal Archive",
    description:
      "หอจัดแสดงและซื้อขายเหรียญกษาปณ์โบราณ เหรียญที่ระลึก ธนบัตรรัฐบาลสยาม และวัตถุสะสมทางประวัติศาสตร์",
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getStoreSettings();

  return (
    <html
      lang="th"
      className={`${anuphan.variable} ${taviraj.variable} ${bodoni.variable} ${dmMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-ivory text-charcoal antialiased">
        <JsonLd data={buildOrganizationGraph(settings)} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-charcoal focus:text-ivory focus:px-4 focus:py-2 focus:rounded-[2px]"
        >
          ข้ามไปยังเนื้อหาหลัก
        </a>
        <StoreProvider>
          <ContactProvider value={{phone:settings.contactPhone, facebook:settings.facebookUrl}}>
          <SiteHeader settings={{brandNameTh:settings.brandNameTh, brandNameEn:settings.brandNameEn, officeHours:settings.officeHours}} />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter settings={settings} />
          </ContactProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
