import { getStoreSettings } from "@/lib/settings";
import { formatThb } from "@/lib/format";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalMetadata,
  type FaqItem,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { ArchivalFaqSection } from "@/components/seo/ArchivalFaqSection";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "นโยบายการจัดส่งนิรภัยและการคืนสินค้า",
  description:
    "รายละเอียดการบรรจุภัณฑ์นิรภัย การจัดส่ง EMS พร้อมประกันภัย การรับมอบด้วยตนเองเขตพระนคร และเงื่อนไขการคืนสินค้าภายใน 14 วัน",
  path: "/policies/shipping-returns",
});

export default async function ShippingReturnsPolicyPage() {
  const settings = await getStoreSettings();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "หน้าแรก", path: "/" },
    { name: "นโยบายการจัดส่งนิรภัยและการคืนสินค้า", path: "/policies/shipping-returns" },
  ]);

  const shippingFaqs: FaqItem[] = [
    {
      question: "ค่าจัดส่งพัสดุด่วน EMS นิรภัยคิดเท่าไรและส่งฟรีเมื่อยอดเท่าไร?",
      answer: `ค่าจัดส่งพัสดุด่วน EMS นิรภัยพร้อมประกันภัยอยู่ที่ ${formatThb(settings.shippingFeeThb)} และจัดส่งฟรีทันทีเมื่อยอดคำสั่งซื้อครบ ${formatThb(settings.freeShippingThresholdThb)} ขึ้นไป`,
    },
    {
      question: "สามารถนัดรับวัตถุสะสมด้วยตนเองได้หรือไม่?",
      answer: `ได้ครับ ไม่มีค่าใช้จ่าย สามารถนัดหมายรับมอบและตรวจชมวัตถุจริงด้วยตนเองได้ที่ ${settings.galleryAddress} ในเวลาทำการ ${settings.officeHours}`,
    },
    {
      question: "ระยะเวลาการคืนสินค้าและคืนเงินใช้เวลากี่วัน?",
      answer:
        "ผู้ซื้อสามารถแจ้งคืนสินค้าได้ภายใน 14 วันนับจากวันที่ได้รับพัสดุ หากสภาพหรือรายละเอียดไม่ตรงตามภาพถ่ายทะเบียน โดยวัตถุต้องคงสภาพเดิมไม่ผ่านการล้างผิว และหอสะสมจะคืนเงินเต็มจำนวนภายใน 3–5 วันทำการหลังตรวจรับคืน",
    },
  ];

  return (
    <article className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-8">
      <JsonLd data={breadcrumbJsonLd} />

      <header className="pb-6 border-b border-border space-y-2">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          Policy 02 • Insured Shipping & 14-Day Return
        </p>
        <h1 className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal">
          นโยบายการจัดส่งนิรภัยและการคืนสินค้า
        </h1>
      </header>

      <section className="space-y-4 text-base text-secondary leading-relaxed">
        <h2 className="text-xl font-semibold text-charcoal">1. ช่องทางการส่งมอบ</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            <strong>พัสดุด่วน EMS นิรภัยพร้อมประกันภัย:</strong> บรรจุในตลับหรือซองปลอดกรดพร้อมกล่องกันกระแทก
            ค่าจัดส่งมาตรฐาน {formatThb(settings.shippingFeeThb)} และจัดส่งฟรีเมื่อยอดสั่งซื้อครบ{" "}
            {formatThb(settings.freeShippingThresholdThb)}
          </li>
          <li>
            <strong>พนักงานส่งมอบเฉพาะเขตกรุงเทพฯ และปริมณฑล:</strong> นัดเวลาส่งถึงมือผู้รับโดยตรงพร้อมใบรับมอบ (฿450)
          </li>
          <li>
            <strong>นัดรับมอบด้วยตนเอง ณ หอสะสม รัตนกาล (เขตพระนคร):</strong> ไม่มีค่าใช้จ่าย
            สามารถตรวจชมวัตถุจริงก่อนเซ็นรับมอบ
          </li>
        </ul>

        <h2 className="text-xl font-semibold text-charcoal pt-4">2. เงื่อนไขการคืนสินค้าภายใน 14 วัน</h2>
        <p>
          ผู้ซื้อมีสิทธิ์แจ้งคืนสินค้าได้ภายใน 14 วันนับจากวันที่ได้รับพัสดุ หากพบว่าสภาพวัตถุ
          หมายเลขธนบัตร หรือรายละเอียดไม่ตรงกับที่บันทึกในหน้าทะเบียนสินค้า โดยมีเงื่อนไขว่า
          วัตถุต้องคงสภาพเดิมในตลับ/ซอง ไม่ผ่านการขัดล้างผิว ทำความสะอาดด้วยสารเคมี หรือแกะเปลี่ยนกรอบ
        </p>
        <p>
          เมื่อหอสะสมได้รับและตรวจสอบสภาพวัตถุคืนเรียบร้อยแล้ว จะดำเนินการคืนเงินเต็มจำนวนภายใน 3–5 วันทำการ
        </p>
      </section>

      <ArchivalFaqSection
        eyebrow="Policy 02 / Key Answers"
        title="คำถามที่พบบ่อยด้านการจัดส่งและการคืนสินค้า"
        faqs={shippingFaqs}
        compact={true}
      />
    </article>
  );
}
