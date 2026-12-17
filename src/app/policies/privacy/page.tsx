import { buildBreadcrumbJsonLd, buildCanonicalMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export const metadata = buildCanonicalMetadata({
  title: "นโยบายความเป็นส่วนตัว (PDPA)",
  description:
    "แนวทางการจัดเก็บและคุ้มครองข้อมูลส่วนบุคคลตามมาตรฐาน PDPA การติดต่อร้านผ่าน Facebook และโทรศัพท์ ของ หอสะสม รัตนกาล",
  path: "/policies/privacy",
});

export default function PrivacyPolicyPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "หน้าแรก", path: "/" },
    { name: "นโยบายความเป็นส่วนตัว (PDPA)", path: "/policies/privacy" },
  ]);

  return (
    <article className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <JsonLd data={breadcrumbJsonLd} />

      <header className="pb-6 border-b border-border space-y-2">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          Policy 03 • Personal Data Protection (PDPA)
        </p>
        <h1 className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal">
          นโยบายความเป็นส่วนตัวและการคุ้มครองข้อมูล
        </h1>
      </header>

      <section className="space-y-4 text-base text-secondary leading-relaxed">
        <h2 className="text-xl font-semibold">การติดต่อร้าน</h2>
        <p>คุณดูสินค้าได้โดยไม่ต้องสมัครสมาชิก เว็บไซต์นี้ไม่รับชำระเงินหรือรับอัปโหลดสลิปจากลูกค้า</p>
        <p>เมื่อกดปุ่ม Facebook คุณจะไปยังบริการของ Meta ซึ่งมีนโยบายความเป็นส่วนตัวของตนเอง ปุ่มโทรศัพท์จะเปิดแอปโทรออกบนอุปกรณ์ที่รองรับ</p>
        <p>ร้านใช้ข้อมูลที่คุณแจ้งผ่านช่องทางเหล่านี้เพื่อตอบข้อซักถามและประสานการนัดหมาย หากต้องการสอบถามเรื่องข้อมูลส่วนบุคคล โปรดติดต่อร้านผ่านช่องทางเดียวกัน</p>
      </section>
    </article>
  );
}
