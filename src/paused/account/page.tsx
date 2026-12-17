"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Trash2, ShieldCheck } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { useStore } from "@/components/providers/StoreProvider";
import { formatThb, formatThaiDateTime, ORDER_STATUS_LABELS } from "@/lib/format";

interface OrderRow {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalThb: number;
  trackingNumber: string | null;
  createdAt: string;
  items: Array<{ productName: string; quantity: number }>;
}

interface AddressRow {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  subdistrict: string;
  district: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

interface InquiryRow {
  id: string;
  subject: string;
  message: string;
  status: string;
  adminReply: string | null;
  createdAt: string;
  product?: { nameTh: string; slug: string } | null;
}

export default function AccountPage() {
  const router = useRouter();
  const { user, loadingAuth, logout, refreshSession, showToast } = useStore();
  const [tab, setTab] = useState<"orders" | "addresses" | "inquiries" | "profile">("orders");

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address state
  const [addrForm, setAddrForm] = useState({
    label: "ที่อยู่จัดส่ง",
    recipientName: "",
    phone: "",
    addressLine1: "",
    subdistrict: "",
    district: "",
    province: "กรุงเทพมหานคร",
    postalCode: "",
  });

  const loadAll = useCallback(async () => {
    const [oRes, aRes, iRes] = await Promise.all([
      fetch("/api/orders", { cache: "no-store" }),
      fetch("/api/addresses", { cache: "no-store" }),
      fetch("/api/inquiries", { cache: "no-store" }),
    ]);
    if (oRes.ok) setOrders((await oRes.json()).orders || []);
    if (aRes.ok) setAddresses((await aRes.json()).addresses || []);
    if (iRes.ok) setInquiries((await iRes.json()).inquiries || []);
  }, []);

  useEffect(() => {
    if (!loadingAuth) {
      if (!user) {
        router.replace("/login?next=/account");
      } else {
        setFullName(user.fullName);
        setPhone(user.phone || "");
        setAddrForm((f) => ({ ...f, recipientName: user.fullName, phone: user.phone || "" }));
        loadAll();
      }
    }
  }, [user, loadingAuth, router, loadAll]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      if (res.ok) {
        await refreshSession();
        showToast("บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว");
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "ไม่สามารถบันทึกข้อมูลส่วนตัวได้");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(addrForm),
    });
    if (res.ok) {
      showToast("เพิ่มที่อยู่จัดส่งใหม่เรียบร้อยแล้ว");
      setAddrForm({
        label: "ที่อยู่จัดส่ง",
        recipientName: user?.fullName || "",
        phone: user?.phone || "",
        addressLine1: "",
        subdistrict: "",
        district: "",
        province: "กรุงเทพมหานคร",
        postalCode: "",
      });
      loadAll();
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถเพิ่มที่อยู่จัดส่งได้");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await fetch(`/api/addresses/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถลบที่อยู่จัดส่งได้");
      return;
    }
    showToast("ลบที่อยู่จัดส่งแล้ว");
    loadAll();
  };

  const handleSetDefaultAddress = async (id: string) => {
    const res = await fetch(`/api/addresses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDefault: true }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถเปลี่ยนที่อยู่หลักได้");
      return;
    }
    showToast("ตั้งเป็นที่อยู่หลักเรียบร้อยแล้ว");
    loadAll();
  };

  const handleSignOut = async () => {
    await logout();
    router.push("/");
  };

  if (loadingAuth || !user) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 py-16 text-secondary">
        กำลังโหลดบัญชีผู้ใช้งาน...
      </div>
    );
  }

  const isAdmin =
    user.role === "ADMIN" || user.role === "CURATOR" || user.role === "STAFF";

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      <div className="pb-6 border-b border-border flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="archival-label text-xs font-semibold text-brass-dark">
            Collector Account • บัญชีผู้สะสม
          </p>
          <h1 className="text-3xl font-semibold text-charcoal mt-1">{user.fullName}</h1>
          <p className="text-sm text-secondary">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link href="/admin" className="btn-brass text-sm px-5">
              <ShieldCheck className="w-4 h-4" />
              เข้าสู่ระบบหลังบ้าน (Admin)
            </Link>
          )}
          <button type="button" onClick={handleSignOut} className="btn-secondary text-sm px-4">
            <LogOut className="w-4 h-4" />
            ออกจากระบบ
          </button>
        </div>
      </div>

      {/* Editorial Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "orders" as const, label: `ประวัติการสั่งซื้อ (${orders.length})` },
          { id: "addresses" as const, label: `ที่อยู่จัดส่ง (${addresses.length})` },
          { id: "inquiries" as const, label: `ข้อความสอบถาม (${inquiries.length})` },
          { id: "profile" as const, label: "ข้อมูลส่วนตัว" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[42px] px-4 rounded-[4px] text-sm font-medium cursor-pointer transition-colors ${
              tab === t.id
                ? "bg-charcoal text-ivory"
                : "bg-surface border border-border text-secondary hover:text-charcoal"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-surface border border-border rounded-[4px] p-10 text-center space-y-3">
              <p className="font-semibold text-charcoal">ยังไม่มีประวัติคำสั่งซื้อ</p>
              <Link href="/catalog" className="btn-primary">
                สำรวจคอลเลกชัน
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface border border-border rounded-[4px] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-charcoal">{order.orderNumber}</span>
                    <span className="text-xs px-2.5 py-0.5 bg-beige border border-border rounded-[3px] font-medium text-charcoal">
                      {ORDER_STATUS_LABELS[order.status]}
                    </span>
                  </div>
                  <p className="text-sm text-secondary">
                    {order.items.map((i) => `${i.productName} (×${i.quantity})`).join(", ")}
                  </p>
                  <p className="text-xs text-muted">
                    {formatThaiDateTime(order.createdAt)}
                    {order.trackingNumber ? ` • เลขพัสดุ ${order.trackingNumber}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-lg font-semibold text-charcoal tabular-nums">
                    {formatThb(order.totalThb)}
                  </span>
                  <Link href={`/orders/${order.orderNumber}`} className="btn-secondary text-sm px-4">
                    ดูรายละเอียด / ชำระเงิน
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === "addresses" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-lg font-semibold text-charcoal">ที่อยู่ที่บันทึกไว้</h2>
            {addresses.length === 0 ? (
              <p className="text-sm text-secondary">ยังไม่มีที่อยู่จัดส่ง</p>
            ) : (
              addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-surface border border-border rounded-[4px] p-5 space-y-2 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-charcoal">
                      {addr.recipientName} ({addr.label})
                    </span>
                    {addr.isDefault && (
                      <span className="text-xs bg-olive text-ivory px-2 py-0.5 rounded-[3px]">
                        ที่อยู่หลัก
                      </span>
                    )}
                  </div>
                  <p className="text-secondary">
                    {addr.addressLine1} แขวง/ตำบล {addr.subdistrict} เขต/อำเภอ{" "}
                    {addr.district} {addr.province} {addr.postalCode}
                  </p>
                  <p className="text-xs text-muted">โทร: {addr.phone}</p>
                  <div className="pt-2 flex items-center gap-4 text-xs">
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        className="font-medium text-charcoal underline decoration-brass cursor-pointer"
                      >
                        ตั้งเป็นที่อยู่หลัก
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-danger inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      ลบ
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleAddAddress}
            className="lg:col-span-6 bg-surface border border-border rounded-[4px] p-6 space-y-3"
          >
            <h2 className="text-lg font-semibold text-charcoal mb-2">เพิ่มที่อยู่จัดส่งใหม่</h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="ป้ายชื่อ (เช่น บ้าน/ที่ทำงาน)"
                value={addrForm.label}
                onChange={(e) => setAddrForm({ ...addrForm, label: e.target.value })}
                className="input-archival"
              />
              <input
                required
                placeholder="ชื่อผู้รับ"
                value={addrForm.recipientName}
                onChange={(e) => setAddrForm({ ...addrForm, recipientName: e.target.value })}
                className="input-archival"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                required
                placeholder="เบอร์โทรศัพท์"
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
                className="input-archival"
              />
              <input
                required
                placeholder="รหัสไปรษณีย์"
                value={addrForm.postalCode}
                onChange={(e) => setAddrForm({ ...addrForm, postalCode: e.target.value })}
                className="input-archival"
              />
            </div>
            <input
              required
              placeholder="บ้านเลขที่ ซอย ถนน"
              value={addrForm.addressLine1}
              onChange={(e) => setAddrForm({ ...addrForm, addressLine1: e.target.value })}
              className="input-archival"
            />
            <div className="grid grid-cols-3 gap-3">
              <input
                required
                placeholder="แขวง/ตำบล"
                value={addrForm.subdistrict}
                onChange={(e) => setAddrForm({ ...addrForm, subdistrict: e.target.value })}
                className="input-archival"
              />
              <input
                required
                placeholder="เขต/อำเภอ"
                value={addrForm.district}
                onChange={(e) => setAddrForm({ ...addrForm, district: e.target.value })}
                className="input-archival"
              />
              <input
                required
                placeholder="จังหวัด"
                value={addrForm.province}
                onChange={(e) => setAddrForm({ ...addrForm, province: e.target.value })}
                className="input-archival"
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              บันทึกที่อยู่ใหม่
            </button>
          </form>
        </div>
      )}

      {/* Inquiries Tab */}
      {tab === "inquiries" && (
        <div className="space-y-4">
          {inquiries.length === 0 ? (
            <p className="text-sm text-secondary">ยังไม่มีประวัติข้อความสอบถาม</p>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="bg-surface border border-border rounded-[4px] p-5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-charcoal">{inq.subject}</h3>
                  <span className="text-xs px-2 py-0.5 bg-beige border border-border rounded-[3px]">
                    {inq.status === "REPLIED" ? "ตอบกลับแล้ว" : "รอภัณฑารักษ์ตอบกลับ"}
                  </span>
                </div>
                <p className="text-sm text-secondary">{inq.message}</p>
                {inq.adminReply && (
                  <div className="mt-3 p-4 bg-ivory border-l-2 border-olive text-sm">
                    <p className="text-xs font-semibold text-olive mb-1">
                      คำตอบจากภัณฑารักษ์ หอสะสมรัตนกาล:
                    </p>
                    <p className="text-charcoal">{inq.adminReply}</p>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Profile Tab */}
      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-lg bg-surface border border-border rounded-[4px] p-6 space-y-4"
        >
          <h2 className="text-lg font-semibold text-charcoal">แก้ไขข้อมูลส่วนตัว</h2>
          <div>
            <label className="block text-sm font-medium mb-1">อีเมล</label>
            <input disabled value={user.email} className="input-archival opacity-60" />
          </div>
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium mb-1">
              ชื่อ-นามสกุล
            </label>
            <input
              id="prof-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-archival"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-sm font-medium mb-1">
              เบอร์โทรศัพท์
            </label>
            <input
              id="prof-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-archival"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
          </button>
        </form>
      )}
    </div>
  );
}
