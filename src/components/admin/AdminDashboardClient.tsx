"use client";
import { CredentialsForm } from "./CredentialsForm";
import { useRouter } from "next/navigation";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  BarChart3,
  Package,
  FolderTree,
  FileCheck2,
  BookOpen,
  Users,
  Settings,
  ClipboardList,
  Layers,
} from "lucide-react";
import type { UserRole } from "@prisma/client";
import type { AuthUser } from "@/lib/auth";
import { formatThaiDateTime } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";
import { AdminProductsPanel } from "./AdminProductsPanel";
import { AdminShowcasePanel } from "./AdminShowcasePanel";

type AdminTab =
  | "overview"
  | "showcase"
  | "products"
  | "categories"
  | "certificates"
  | "articles"
  | "users"
  | "settings"
  | "audit";

interface OverviewData {
  kpis: {
    totalProducts: number;
    availableProducts: number;
    soldProducts: number;
  };
  recentAuditLogs: Array<{
    id: string;
    action: string;
    actorEmail: string | null;
    summary: string;
    createdAt: string;
  }>;
}

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  _count: { orders: number; inquiries: number };
}

interface AuditLogRow {
  id: string;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
}

export function AdminDashboardClient({
  currentUser,
}: {
  currentUser: AuthUser;
}) {
  const { showToast, logout } = useStore();
  const router = useRouter();
  const [savingSettings, setSavingSettings] = useState(false);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [settingsForm, setSettingsForm] = useState<Record<string, string>>({});

  const loadTab = useCallback(async (target: AdminTab) => {
    if (target === "overview") {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) setOverview(await res.json());
    } else if (target === "users") {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      if (res.ok) setUsers((await res.json()).users || []);
    } else if (target === "settings") {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      if (res.ok) {
        const s = (await res.json()).settings || {};
        const stringified: Record<string, string> = {};
        for (const [k, v] of Object.entries(s))
          stringified[k] = String(v ?? "");
        setSettingsForm(stringified);
      }
    } else if (target === "audit") {
      const res = await fetch("/api/admin/audit-logs", { cache: "no-store" });
      if (res.ok) setAuditLogs((await res.json()).logs || []);
    }
  }, []);

  useEffect(() => {
    loadTab(tab);
  }, [tab, loadTab]);

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "overview", label: "ภาพรวม", icon: BarChart3 },
    { id: "showcase", label: "ตั้งค่า Showcase 5 ชิ้น", icon: Layers },
    { id: "products", label: "สินค้า สต็อก และ 3D", icon: Package },
    { id: "categories", label: "หมวดหมู่สินค้า", icon: FolderTree },
    { id: "certificates", label: "ใบรับรองสินค้า", icon: FileCheck2 },
    { id: "articles", label: "บทความประวัติศาสตร์", icon: BookOpen },
    { id: "users", label: "บัญชีและสิทธิ์", icon: Users },
    { id: "settings", label: "ตั้งค่าร้านค้า", icon: Settings },
    { id: "audit", label: "Audit Logs", icon: ClipboardList },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
      {/* Top Bar */}
      <div className="pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="archival-label text-xs font-semibold text-brass-dark">
            Curatorial Back-Office • ระบบหลังบ้านหอสะสม
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-charcoal mt-1">
            ระบบบริหารจัดการ หอสะสม รัตนกาล
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button
            type="button"
            className="underline cursor-pointer"
            onClick={async () => {
              await logout();
              router.replace("/");
              router.refresh();
            }}
          >
            ออกจากระบบ
          </button>
          <span className="px-3 py-1.5 bg-olive text-ivory rounded-[4px] font-semibold">
            {currentUser.role} • {currentUser.fullName}
          </span>
          <Link
            href="/"
            className="btn-secondary text-xs min-h-[36px] px-4 py-1.5"
          >
            กลับหน้าเว็บไซต์
          </Link>
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Compact Performance-First Sidebar */}
        <aside className="lg:col-span-3 bg-surface border border-border rounded-[4px] p-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-[4px] text-sm font-medium flex items-center gap-2.5 cursor-pointer transition-colors ${
                  active
                    ? "bg-charcoal text-ivory"
                    : "text-secondary hover:bg-beige hover:text-charcoal"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Active Panel */}
        <section className="lg:col-span-9 min-w-0">
          {/* OVERVIEW */}
          {tab === "overview" && overview && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    label: "วัตถุสะสมทั้งหมด",
                    value: overview.kpis.totalProducts,
                    sub: "รายการในแค็ตตาล็อก",
                  },
                  {
                    label: "พร้อมจำหน่าย",
                    value: overview.kpis.availableProducts,
                    sub: "รายการที่ยังมีสินค้า",
                  },
                  {
                    label: "จำหน่ายแล้ว",
                    value: overview.kpis.soldProducts,
                    sub: "รายการที่ปิดการขายแล้ว",
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-surface border border-border rounded-[4px] p-5 space-y-1"
                  >
                    <p className="text-xs text-muted">{kpi.label}</p>
                    <p className="text-2xl font-semibold text-charcoal tabular-nums">
                      {kpi.value}
                    </p>
                    <p className="text-xs text-secondary">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-5">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setTab("settings")}
                >
                  ตั้งค่า Facebook และเบอร์โทร
                </button>
                <div className="bg-surface border border-border p-5 space-y-3">
                  <h2 className="text-base font-semibold text-charcoal">
                    กิจกรรมระบบล่าสุด (Audit)
                  </h2>
                  <div className="divide-y divide-border text-xs">
                    {overview.recentAuditLogs.slice(0, 7).map((l) => (
                      <div key={l.id} className="py-2.5 space-y-0.5">
                        <div className="flex justify-between gap-2">
                          <span className="font-semibold text-brass-dark">
                            {l.action}
                          </span>
                          <span className="text-muted">
                            {formatThaiDateTime(l.createdAt)}
                          </span>
                        </div>
                        <p className="text-charcoal">{l.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SHOWCASE 5-ITEM CONFIGURATOR */}
          {tab === "showcase" && <AdminShowcasePanel />}

          {/* PRODUCTS / CATEGORIES / CERTIFICATES / ARTICLES */}
          {(tab === "products" ||
            tab === "categories" ||
            tab === "certificates" ||
            tab === "articles") && <AdminProductsPanel activeTab={tab} />}

          {/* USERS & RBAC */}
          {tab === "users" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-charcoal">
                รายชื่อลูกค้าและการกำหนดสิทธิ์ผู้ดูแล (RBAC)
              </h2>
              <div className="bg-surface border border-border rounded-[4px] overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-beige text-xs text-secondary">
                      <th className="p-3.5">ชื่อ / อีเมล</th>
                      <th className="p-3.5">บทบาท (Role)</th>
                      <th className="p-3.5">คำสั่งซื้อ</th>
                      <th className="p-3.5">สถานะ</th>
                      <th className="p-3.5 text-right">
                        ปรับสิทธิ์ (เฉพาะ ADMIN)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="p-3.5">
                          <p className="font-semibold text-charcoal">
                            {u.fullName}
                          </p>
                          <p className="text-xs text-muted">{u.email}</p>
                        </td>
                        <td className="p-3.5">
                          <span className="text-xs font-semibold px-2 py-0.5 bg-beige border border-border rounded-[3px]">
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3.5 text-xs tabular-nums">
                          {u._count.orders}
                        </td>
                        <td className="p-3.5 text-xs">
                          {u.isActive ? "ปกติ" : "ระงับใช้งาน"}
                        </td>
                        <td className="p-3.5 text-right">
                          {currentUser.role === "ADMIN" ? (
                            <select
                              value={u.role}
                              disabled={u.id === currentUser.id}
                              onChange={async (e) => {
                                const res = await fetch("/api/admin/users", {
                                  method: "PATCH",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    id: u.id,
                                    role: e.target.value,
                                  }),
                                });
                                if (res.ok) {
                                  showToast("ปรับสิทธิ์ผู้ใช้เรียบร้อยแล้ว");
                                  loadTab("users");
                                }
                              }}
                              className="border border-border bg-ivory px-2 py-1 rounded-[3px] text-xs"
                            >
                              <option value="CUSTOMER">CUSTOMER</option>
                              <option value="STAFF">STAFF</option>
                              <option value="CURATOR">CURATOR</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                          ) : (
                            <span className="text-xs text-muted">
                              เฉพาะ ADMIN
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {tab === "settings" && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSavingSettings(true);
                try {
                  const res = await fetch("/api/admin/settings", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(settingsForm),
                  });
                  const data = await res.json();
                  if (!res.ok)
                    return showToast(data.error || "บันทึกไม่สำเร็จ");
                  setSettingsForm(data.settings);
                  router.refresh();
                  showToast("บันทึกช่องทางติดต่อและข้อมูลร้านแล้ว");
                } catch {
                  showToast("เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง");
                } finally {
                  setSavingSettings(false);
                }
              }}
              className="max-w-2xl bg-surface border border-border rounded-[4px] p-6 space-y-4"
            >
              <h2 className="text-xl font-semibold text-charcoal pb-3 border-b border-border">
                ตั้งค่าร้านค้าและช่องทางติดต่อ
              </h2>
              <p className="text-sm text-secondary">
                ปุ่มติดต่อจะแสดงที่หน้าแรก หน้าสินค้าและหน้าติดต่อร้าน
                เว้นว่างเพื่อซ่อนแต่ละช่องทาง
              </p>
              {[
                ["facebookUrl", "ลิงก์ Facebook หรือ Messenger"],
                ["contactPhone", "เบอร์โทรศัพท์"],
                ["brandNameTh", "ชื่อร้านภาษาไทย"],
                ["brandNameEn", "ชื่อร้านภาษาอังกฤษ"],
                ["galleryAddress", "ที่ตั้งร้าน"],
                ["officeHours", "เวลาทำการ"],
              ].map(([key, label]) => (
                <div key={key}>
                  <label
                    htmlFor={key}
                    className="block text-sm font-medium text-charcoal mb-1"
                  >
                    {label}
                  </label>
                  <input
                    id={key}
                    disabled={savingSettings || currentUser.role !== "ADMIN"}
                    type={
                      key === "facebookUrl"
                        ? "url"
                        : key === "contactPhone"
                          ? "tel"
                          : "text"
                    }
                    placeholder={
                      key === "facebookUrl"
                        ? "https://www.facebook.com/ชื่อเพจ หรือ https://m.me/ชื่อเพจ"
                        : key === "contactPhone"
                          ? "08X-XXX-XXXX"
                          : ""
                    }
                    value={settingsForm[key] || ""}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        [key]: e.target.value,
                      }))
                    }
                    className="input-archival text-sm"
                  />
                </div>
              ))}
              <button
                type="submit"
                disabled={
                  savingSettings ||
                  !settingsForm.brandNameTh ||
                  currentUser.role !== "ADMIN"
                }
                className="btn-primary"
              >
                บันทึกการตั้งค่าทั้งหมด
              </button>
            </form>
          )}

          {tab === "settings" && currentUser.role === "ADMIN" && (
            <CredentialsForm email={currentUser.email} />
          )}

          {/* AUDIT LOGS */}
          {tab === "audit" && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-charcoal">
                บันทึกประวัติการใช้งานระบบ (Immutable Audit Logs)
              </h2>
              <div className="bg-surface border border-border rounded-[4px] overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-beige text-secondary">
                      <th className="p-3">วัน-เวลา</th>
                      <th className="p-3">ผู้ดำเนินการ</th>
                      <th className="p-3">กิจกรรม</th>
                      <th className="p-3">รายละเอียด</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="p-3 whitespace-nowrap text-muted">
                          {formatThaiDateTime(log.createdAt)}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="font-medium text-charcoal">
                            {log.actorEmail || "SYSTEM"}
                          </span>
                          {log.actorRole && (
                            <span className="ml-1.5 text-[10px] text-brass-dark">
                              ({log.actorRole})
                            </span>
                          )}
                        </td>
                        <td className="p-3 whitespace-nowrap font-semibold text-olive">
                          {log.action}
                        </td>
                        <td className="p-3 text-charcoal">{log.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
