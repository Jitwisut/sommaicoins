import { ShopContact } from "@/components/ShopContact";
import Link from "next/link";
import type { StoreSettingsMap } from "@/lib/settings";

export function SiteFooter({ settings }: { settings: StoreSettingsMap }) {
  return (
    <footer className="bg-charcoal text-ivory border-t-2 border-seal">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#2D2F2B]">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="w-8 h-8 bg-seal text-surface flex items-center justify-center font-heritage-th text-xs font-semibold leading-none shrink-0"
              >
                รัตน
              </span>
              <div>
                <h2 className="font-heritage-th text-xl font-semibold tracking-wide text-ivory">
                  {settings.brandNameTh}
                </h2>
                <p className="font-editorial italic text-xs text-[#C9AA6E]">
                  {settings.brandNameEn}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#C4BFB4] leading-relaxed">
              {settings.taglineTh} มุ่งเน้นความโปร่งใสในการตรวจสอบวัตถุจริง
              การบันทึกภาพถ่ายความละเอียดสูง และมาตรฐานการจัดส่งนิรภัยสำหรับนักสะสมทุกระดับ
            </p>
            <p className="text-xs text-[#9C978C] leading-relaxed">
              {settings.galleryAddress}
            </p>
          </div>

          {/* Categories */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="archival-label text-[11px] text-[#C9AA6E] font-medium">
              Collections / หมวดจัดแสดง
            </h3>
            <ul className="space-y-2 text-sm text-[#D6D2C6]">
              <li>
                <Link href="/category/amulets" className="hover:text-ivory transition-colors">
                  พระเครื่อง
                </Link>
              </li>
              <li>
                <Link href="/category/buddha-statues" className="hover:text-ivory transition-colors">
                  พระบูชา
                </Link>
              </li>
              <li>
                <Link href="/category/coins" className="hover:text-ivory transition-colors">
                  เหรียญกษาปณ์โบราณ
                </Link>
              </li>
              <li>
                <Link href="/category/commemorative-coins" className="hover:text-ivory transition-colors">
                  เหรียญที่ระลึก
                </Link>
              </li>
              <li>
                <Link href="/category/thai-banknotes" className="hover:text-ivory transition-colors">
                  ธนบัตรไทยโบราณ
                </Link>
              </li>
              <li>
                <Link href="/category/rare-collectibles" className="hover:text-ivory transition-colors">
                  ของสะสมหายาก
                </Link>
              </li>
            </ul>
          </div>

          {/* Policies & Editorial */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="archival-label text-[11px] text-[#C9AA6E] font-medium">
              Archive / นโยบาย
            </h3>
            <ul className="space-y-2 text-sm text-[#D6D2C6]">
              <li>
                <Link href="/articles" className="hover:text-ivory transition-colors">
                  บทความและประวัติศาสตร์
                </Link>
              </li>
              <li>
                <Link href="/policies/authentication" className="hover:text-ivory transition-colors">
                  นโยบายการตรวจสอบความแท้
                </Link>
              </li>
              <li>
                <Link href="/policies/shipping-returns" className="hover:text-ivory transition-colors">
                  การจัดส่งนิรภัยและการคืนสินค้า
                </Link>
              </li>
              <li>
                <Link href="/policies/privacy" className="hover:text-ivory transition-colors">
                  นโยบายความเป็นส่วนตัว
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="archival-label text-[11px] text-[#C9AA6E] font-medium">
              Concierge / ติดต่อภัณฑารักษ์
            </h3>
            <dl className="space-y-2">
              <dt className="sr-only">ช่องทางติดต่อ</dt>
              <dd className="flex flex-col items-start"><ShopContact compact dark/></dd>
              <dt className="sr-only">เวลาทำการ</dt>
              <dd className="text-sm">{settings.officeHours}</dd>
            </dl>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9C978C]">
          <p>
            © {new Date().getFullYear()} {settings.brandNameTh} ({settings.brandNameEn}).
            ภาพถ่ายวัตถุทุกชิ้นบันทึกจากสินค้าจริงในคลังสะสม
          </p>
          <p className="font-ui-en text-[11px] tracking-wider uppercase">
            RATTANAKAL ARCHIVE
          </p>
        </div>
      </div>
    </footer>
  );
}
