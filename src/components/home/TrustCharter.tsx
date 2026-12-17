import { ShopContact } from "@/components/ShopContact";
import Link from "next/link";
import type { StoreSettingsMap } from "@/lib/settings";

const PILLARS = [
  {
    no: "I",
    title: "กระบวนการตรวจสอบและบันทึกภาพจริง",
    body: "วัตถุทุกชิ้นถูกถ่ายภาพความละเอียดสูงครบทุกด้านภายใต้แสงธรรมชาติและแสงพิพิธภัณฑ์ โดยไม่มีการตกแต่งลบตำหนิหรือใช้ภาพสังเคราะห์แทนสภาพจริง",
  },
  {
    no: "II",
    title: "ความโปร่งใสด้านแหล่งที่มา",
    body: "ระบุข้อมูลปีที่สร้าง รุ่น โรงกษาปณ์ หมายเลขธนบัตร และประวัติการเก็บรักษาตามหลักฐานที่ตรวจสอบได้ ไม่สร้างเรื่องราวหรือแหล่งที่มาเกินจริง",
  },
  {
    no: "III",
    title: "หลักฐานใบรับรองตามข้อเท็จจริง",
    body: "แสดงเอกสารรับรองเฉพาะรายการที่มีใบรับรองจริงจากสถาบันหรือสมาคมที่ตรวจสอบได้ รายการที่ยังไม่มีใบรับรองจะแจ้งสถานะตามความจริงอย่างชัดเจน",
  },
  {
    no: "IV",
    title: "การรับประกันและคืนสินค้าภายใน 14 วัน",
    body: "คุ้มครองสิทธิ์ผู้ซื้อด้วยการรับประกันความตรงตามภาพถ่ายและรายละเอียดทะเบียน สามารถแจ้งตรวจสอบและคืนสินค้าได้ภายใน 14 วันหากสภาพไม่ตรงตามบันทึก",
  },
  {
    no: "V",
    title: "สอบถามก่อนนัดรับ",
    body: "แจ้งรหัสวัตถุเพื่อเช็กสถานะล่าสุดและตกลงวิธีรับสินค้ากับร้านโดยตรง",
  },
  {
    no: "VI",
    title: "นัดหมายตรวจชมและติดต่อภัณฑารักษ์",
    body: "ผู้สนใจสามารถส่งคำสอบถามขอภาพถ่ายมุมเฉพาะ นัดตรวจวัตถุจริง ณ หอสะสม หรือขอคำปรึกษาก่อนตัดสินใจเช่าบูชาและสะสมได้โดยตรง",
  },
];

export function TrustCharter({ settings }: { settings: StoreSettingsMap }) {
  return (
    <section
      aria-labelledby="trust-charter-heading"
      className="bg-olive text-ivory border-b border-charcoal"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-[#2E3E37]">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="seal-mark" aria-hidden="true" />
              <span className="archival-label text-[11px] text-[#C9AA6E]">
                Curatorial Charter / มาตรฐานหอสะสม
              </span>
            </div>
            <h2
              id="trust-charter-heading"
              className="font-heritage-th text-3xl sm:text-4xl font-semibold text-ivory leading-snug"
            >
              มาตรฐานความน่าเชื่อถือและความโปร่งใสของหอสะสม
            </h2>
          </div>
          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            <p className="text-base text-[#D3CFC4] leading-relaxed">
              ในตลาดวัตถุสะสมที่มีคุณค่าทางประวัติศาสตร์ ความเชื่อมั่นไม่ได้เกิดจากคำโฆษณา
              หากแต่เกิดจากความซื่อสัตย์ต่อข้อเท็จจริง การเปิดเผยรายละเอียดทุกจุดอย่างตรงไปตรงมา
              และกระบวนการซื้อขายที่ตรวจสอบได้ทุกขั้นตอน
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 font-ui-en text-xs text-[#C9AA6E] border-t border-[#2E3E37] pt-4">
              <ShopContact compact dark/>
            </div>
          </div>
        </div>

        {/* Crisp Architectural 2x3 Hairline Print Grid */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#2E3E37]">
          {PILLARS.map((p) => (
            <div
              key={p.no}
              className="p-6 sm:p-7 border-r border-b border-[#2E3E37] space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-editorial italic text-2xl text-[#C9AA6E]">
                  {p.no}.
                </span>
                <span className="w-1.5 h-1.5 bg-seal" aria-hidden="true" />
              </div>
              <h3 className="font-heritage-th text-lg font-semibold text-ivory leading-snug">
                {p.title}
              </h3>
              <p className="text-sm text-[#C4C1B6] leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-sm text-[#D3CFC4]">
            อ่านรายละเอียดนโยบายการตรวจสอบความแท้ การคืนสินค้า และการจัดส่งนิรภัยฉบับเต็ม
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/policies/authentication"
              className="inline-flex items-center justify-center min-h-[44px] px-6 bg-ivory text-charcoal hover:bg-seal hover:text-ivory rounded-[2px] text-sm font-medium transition-colors"
            >
              นโยบายการตรวจสอบความแท้
            </Link>
            <Link
              href="/about#contact"
              className="inline-flex items-center justify-center min-h-[44px] px-5 border border-[#5B6B63] text-ivory hover:border-ivory rounded-[2px] text-sm font-medium transition-colors"
            >
              ติดต่อภัณฑารักษ์
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
