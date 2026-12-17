import Link from "next/link";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalMetadata,
  type FaqItem,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArchivalFaqSection } from "@/components/seo/ArchivalFaqSection";

export const metadata = buildCanonicalMetadata({
  title: "นโยบายการตรวจสอบความแท้และใบรับรอง",
  description:
    "หลักปฏิบัติและมาตรฐานความโปร่งใสในการตรวจสอบวัตถุสะสม ใบรับรองสถาบันสากล (NGC, PCGS, PMG) และภาพถ่ายความละเอียดสูงของ หอสะสม รัตนกาล",
  path: "/policies/authentication",
});

const AUTH_FAQS: FaqItem[] = [
  {
    question: "หอสะสม รัตนกาล ออกใบรับรองความแท้เองหรือไม่?",
    answer:
      "หอสะสมแสดงเอกสารใบรับรองเฉพาะที่ออกโดยสถาบันตรวจเกรดระดับสากล (เช่น NGC, PCGS, PMG) หรือสมาคมผู้นิยมพระเครื่องพระบูชาไทยเท่านั้น รายการใดที่ยังไม่มีใบรับรองจากสถาบันภายนอกจะระบุสถานะตามข้อเท็จจริงโดยไม่สร้างเอกสารเทียม",
  },
  {
    question: "ภาพถ่ายและมุมมอง 3 มิติบนเว็บไซต์ผ่านการรีทัชหรือตกแต่งหรือไม่?",
    answer:
      "ไม่ผ่านการรีทัชลบร่องรอยหรือคราบความเก่า ภาพถ่ายทุกชิ้นบันทึกจากวัตถุจริงครบด้านหน้า ด้านหลัง และจุดรายละเอียด และหากเป็นการแสดงผล 3 มิติจากภาพถ่ายจริง ระบบจะแจ้งกำกับอย่างชัดเจนทุกครั้ง",
  },
  {
    question: "หากตรวจสอบพบว่าวัตถุที่ได้รับไม่ตรงตามทะเบียนจะได้รับการคุ้มครองอย่างไร?",
    answer:
      "ผู้ซื้อสามารถแจ้งตรวจสอบและขอคืนสินค้าเต็มจำนวนได้ภายใน 14 วันนับจากวันที่ได้รับพัสดุ ตามเงื่อนไขนโยบายการคืนสินค้าของหอสะสม",
  },
];

export default function AuthenticationPolicyPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "หน้าแรก", path: "/" },
    { name: "นโยบายการตรวจสอบความแท้และใบรับรอง", path: "/policies/authentication" },
  ]);

  return (
    <article className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <JsonLd data={breadcrumbJsonLd} />

      <header className="pb-6 border-b border-border space-y-2">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          Policy 01 • Authentication & Provenance Standard
        </p>
        <h1 className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal">
          นโยบายการตรวจสอบความแท้และใบรับรอง
        </h1>
      </header>

      <section className="space-y-4 text-base text-secondary leading-relaxed">
        <h2 className="text-xl font-semibold text-charcoal">1. ความโปร่งใสต่อข้อเท็จจริง</h2>
        <p>
          หอสะสม รัตนกาล ยึดถือหลักความซื่อสัตย์ต่อข้อมูลทางประวัติศาสตร์อย่างเคร่งครัด
          รายการใดที่มีใบรับรองจากสถาบันตรวจเกรดระดับสากล (เช่น NGC, PCGS, PMG)
          หรือเอกสารรับรองจากสมาคมผู้นิยมพระเครื่องพระบูชาไทย จะแสดงเลขที่ใบรับรอง
          ชื่อผู้ออกเอกสาร และภาพเอกสารจริงกำกับไว้อย่างชัดเจน
        </p>
        <p>
          สำหรับรายการที่ยังไม่มีเอกสารใบรับรองจากสถาบันภายนอกแนบ หอสะสมจะระบุสถานะว่า
          <strong> “ยังไม่มีใบรับรองสถาบันภายนอกแนบ”</strong> ตามความจริงโดยไม่สร้างเอกสารเทียม
          พร้อมเปิดให้ผู้ซื้อตรวจสอบภาพถ่ายความละเอียดสูงทุกมุม หรือนัดหมายตรวจสภาพจริงก่อนการส่งมอบ
        </p>

        <h2 className="text-xl font-semibold text-charcoal pt-4">
          2. มาตรฐานการถ่ายภาพและมุมมอง 3 มิติ
        </h2>
        <p>
          ภาพถ่ายสินค้าทุกชิ้นบันทึกจากวัตถุจริงโดยไม่มีการตกแต่งลบรอยตำหนิ รอยหมุนเวียน หรือคราบความเก่า
          และในกรณีที่ใช้มุมมอง 3 มิติจากภาพถ่ายจริง ระบบจะแสดงข้อความกำกับอย่างโปร่งใสทุกครั้ง
          เพื่อให้ผู้ซื้อยึดภาพถ่ายความละเอียดสูงเป็นเกณฑ์พิจารณาหลัก
        </p>

        <h2 className="text-xl font-semibold text-charcoal pt-4">
          3. การคุ้มครองสิทธิ์ผู้ซื้อ
        </h2>
        <p>
          หากผู้ซื้อตรวจสอบพบว่าวัตถุที่ได้รับไม่ตรงกับภาพถ่าย หมายเลขทะเบียน หรือข้อมูลที่ระบุไว้บนเว็บไซต์
          สามารถยื่นขอตรวจสอบและคืนสินค้าเต็มจำนวนได้ภายใน 14 วันตาม{" "}
          <Link
            href="/policies/shipping-returns"
            className="text-charcoal font-semibold underline decoration-brass"
          >
            นโยบายการจัดส่งและการคืนสินค้า
          </Link>
        </p>
      </section>

      <ArchivalFaqSection
        eyebrow="Policy 01 / Key Answers"
        title="คำถามที่พบบ่อยด้านการตรวจสอบความแท้"
        faqs={AUTH_FAQS}
        compact={true}
      />
    </article>
  );
}
