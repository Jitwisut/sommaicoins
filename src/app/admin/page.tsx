import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "ระบบหลังบ้านผู้ดูแล | Admin Dashboard",
  robots: NOINDEX_ROBOTS,
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdminRole(user.role)) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          403 • Role-Based Access Control
        </p>
        <h1 className="text-2xl font-semibold text-charcoal">
          บัญชีของท่านไม่มีสิทธิ์เข้าถึงระบบหลังบ้าน
        </h1>
        <p className="text-sm text-secondary">
          หน้านี้สงวนไว้สำหรับผู้ดูแลระบบ (ADMIN), ภัณฑารักษ์ (CURATOR) และเจ้าหน้าที่ (STAFF)
          เท่านั้น
        </p>
        <Link href="/" className="btn-primary">
          กลับสู่หน้าแรก
        </Link>
      </div>
    );
  }

  return <AdminDashboardClient currentUser={user} />;
}
