import { getStoreSettings } from "@/lib/settings";
import { ShopContact } from "@/components/ShopContact";
import {
  buildBreadcrumbJsonLd,
  buildCanonicalMetadata,
  getSiteUrl,
} from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

export const dynamic = "force-dynamic";

export const metadata = buildCanonicalMetadata({
  title: "เกี่ยวกับเราและมาตรฐานความน่าเชื่อถือ",
  description:
    "รู้จักหอสะสม รัตนกาล กระบวนการตรวจสอบวัตถุสะสม เงื่อนไขการรับประกัน นโยบายคืนสินค้าภายใน 14 วัน การจัดส่งนิรภัย และช่องทางนัดชมวัตถุจริงเขตพระนคร",
  path: "/about",
});

export default async function AboutPage() {
  const settings = await getStoreSettings();
  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "หน้าแรก", path: "/" },
    { name: "เกี่ยวกับเรา", path: "/about" },
  ]);
  const aboutPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: `${siteUrl}/about`,
    name: `เกี่ยวกับ ${settings.brandNameTh} (${settings.brandNameEn})`,
    inLanguage: "th-TH",
    mainEntity: { "@id": `${siteUrl}/#organization` },
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-14">
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={aboutPageJsonLd} />
      <header className="pb-10 border-b border-border space-y-4 max-w-3xl">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          About The Archive • เกี่ยวกับ {settings.brandNameEn}
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold text-charcoal leading-snug">
          {settings.brandNameTh} — พื้นที่จัดแสดงและซื้อขายวัตถุสะสมบนหลักความโปร่งใส
        </h1>
        <p className="text-base sm:text-lg text-secondary leading-relaxed">
          เราก่อตั้งหอสะสม รัตนกาล ขึ้นเพื่อยกระดับการซื้อขายพระเครื่อง เหรียญกษาปณ์โบราณ
          เหรียญที่ระลึก และธนบัตรเก่า ให้มีมาตรฐานเดียวกับหอจดหมายเหตุและสถาบันประมูลสากล
          เน้นความซื่อสัตย์ต่อหลักฐาน ความชัดเจนของภาพถ่าย และการคุ้มครองสิทธิ์ผู้สะสมทุกขั้นตอน
        </p>
      </header>

      <section id="verification" className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-border">
        <div className="lg:col-span-4">
          <span className="font-editorial text-2xl text-brass-dark">01</span>
          <h2 className="text-xl font-semibold text-charcoal mt-1">
            กระบวนการตรวจสอบและการบันทึกทะเบียน
          </h2>
        </div>
        <div className="lg:col-span-8 space-y-4 text-base text-secondary leading-relaxed">
          <p>
            วัตถุสะสมทุกชิ้นที่ขึ้นทะเบียนบนเว็บไซต์จะถูกบันทึกภาพถ่ายความละเอียดสูงจากวัตถุจริงครบด้านหน้า
            ด้านหลัง และมุมรายละเอียดสำคัญ เพื่อให้ผู้สะสมสามารถซูมตรวจสอบร่องรอยพื้นผิว คราบความเก่า
            ลายน้ำ ตัวอักษร และหมายเลขกำกับได้อย่างอิสระ
          </p>
          <p>
            <strong>นโยบายความโปร่งใสด้านใบรับรอง:</strong>{" "}
            หอสะสมจะแสดงข้อมูลใบรับรองเฉพาะรายการที่มีเอกสารจริงจากสถาบันหรือสมาคมที่เชื่อถือได้เท่านั้น
            รายการที่ยังไม่มีใบรับรองจะระบุตามข้อเท็จจริงอย่างตรงไปตรงมาโดยไม่สร้างหลักฐานเทียม
          </p>
        </div>
      </section>

      <section id="warranty" className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-12 border-b border-border">
        <div className="lg:col-span-4">
          <span className="font-editorial text-2xl text-brass-dark">02</span>
          <h2 className="text-xl font-semibold text-charcoal mt-1">
            เงื่อนไขการรับประกันและนโยบายคืนสินค้า
          </h2>
        </div>
        <div className="lg:col-span-8 space-y-4 text-base text-secondary leading-relaxed">
          <p>
            เรารับประกันว่าวัตถุที่ส่งมอบคือวัตถุชิ้นเดียวกับภาพถ่ายและหมายเลขทะเบียนที่แสดงบนเว็บไซต์ทุกประการ
            หากผู้ซื้อได้รับสินค้าแล้วพบว่าสภาพไม่ตรงตามบันทึกทะเบียนหรือภาพถ่ายความละเอียดสูง
            สามารถแจ้งความประสงค์ขอคืนสินค้าได้ภายใน <strong>14 วันนับจากวันที่ได้รับพัสดุ</strong>{" "}
            โดยวัตถุต้องคงสภาพเดิมในตลับ/ซองโดยไม่ผ่านการล้างผิวหรือแก้ไขดัดแปลง
          </p>
        </div>
      </section>

      <section id="contact" className="scroll-mt-36 grid lg:grid-cols-2 gap-8 border-t border-border py-10">
        <div className="space-y-3">
          <h2 className="font-heritage-th text-3xl font-semibold">ติดต่อร้าน</h2>
          <p>{settings.galleryAddress}</p><p>{settings.officeHours}</p>
        </div>
        <div className="space-y-4">
          <p>สนใจชิ้นไหน แจ้งรหัสหรือส่งลิงก์หน้าสินค้าให้ร้านเช็กสถานะ ขอภาพเพิ่มเติม หรือนัดชมของจริงได้เลย</p>
          <ShopContact/>
        </div>
      </section>
    </div>
  );
}
