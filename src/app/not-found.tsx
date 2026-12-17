import Link from "next/link";

export default function NotFound() {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <p className="archival-label text-xs font-semibold text-brass-dark">
        404 • Archive Record Not Found
      </p>
      <h1 className="text-3xl font-semibold text-charcoal">
        ไม่พบหน้าหรือรายการวัตถุสะสมที่ท่านค้นหา
      </h1>
      <p className="text-sm text-secondary">
        รายการอาจถูกเคลื่อนย้ายออกจากคลังจัดแสดง หรือที่อยู่ URL ไม่ถูกต้อง
      </p>
      <div className="flex justify-center gap-3 pt-2">
        <Link href="/" className="btn-primary">
          กลับสู่หน้าแรก
        </Link>
        <Link href="/catalog" className="btn-secondary">
          สำรวจคอลเลกชัน
        </Link>
      </div>
    </div>
  );
}
