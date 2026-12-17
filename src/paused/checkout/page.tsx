"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatThb } from "@/lib/format";

interface AddressRow {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  subdistrict: string;
  district: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

interface CheckoutItem {
  productId: string;
  catalogCode: string;
  nameTh: string;
  priceThb: number;
  quantity: number;
  imageUrl: string | null;
  available: boolean;
}

function CheckoutInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buyNowId = searchParams.get("buyNow");
  const { user, loadingAuth, refreshSession, showToast } = useStore();

  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [shippingFeeThb, setShippingFeeThb] = useState(150);
  const [freeShippingThresholdThb, setFreeShippingThresholdThb] = useState(10000);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [shippingMethod, setShippingMethod] = useState<
    "INSURED_EMS" | "ARMORED_COURIER_BKK" | "GALLERY_PICKUP"
  >("INSURED_EMS");
  const [customerNote, setCustomerNote] = useState("");
  const [showNewAddr, setShowNewAddr] = useState(false);

  // New address form
  const [label, setLabel] = useState("บ้านพัก");
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [subdistrict, setSubdistrict] = useState("");
  const [district, setDistrict] = useState("");
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [postalCode, setPostalCode] = useState("");
  const [savingAddr, setSavingAddr] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [addrRes, itemsRes, settingsRes] = await Promise.all([
        fetch("/api/addresses", { cache: "no-store" }),
        buyNowId
          ? fetch("/api/products", { cache: "no-store" })
          : fetch("/api/cart", { cache: "no-store" }),
        fetch("/api/settings/public", { cache: "no-store" }),
      ]);

      if (settingsRes.ok) {
        const sData = await settingsRes.json();
        if (typeof sData.shippingFeeThb === "number") {
          setShippingFeeThb(sData.shippingFeeThb);
        }
        if (typeof sData.freeShippingThresholdThb === "number") {
          setFreeShippingThresholdThb(sData.freeShippingThresholdThb);
        }
      }

      if (addrRes.ok) {
        const aData = await addrRes.json();
        const list: AddressRow[] = aData.addresses || [];
        setAddresses(list);
        if (list.length > 0) {
          setSelectedAddressId(list[0].id);
          setShowNewAddr(false);
        } else {
          setShowNewAddr(true);
        }
      }

      if (itemsRes.ok) {
        const iData = await itemsRes.json();
        if (buyNowId) {
          const found = (iData.products || []).find(
            (p: { id: string }) => p.id === buyNowId
          );
          if (found) {
            setItems([
              {
                productId: found.id,
                catalogCode: found.catalogCode,
                nameTh: found.nameTh,
                priceThb: found.priceThb,
                quantity: 1,
                imageUrl: found.images?.[0]?.url ?? null,
                available: found.status === "AVAILABLE" && found.stock > 0,
              },
            ]);
          }
        } else {
          if (typeof iData.shippingFeeThb === "number") {
            setShippingFeeThb(iData.shippingFeeThb);
          }
          if (typeof iData.freeShippingThresholdThb === "number") {
            setFreeShippingThresholdThb(iData.freeShippingThresholdThb);
          }
          setItems(
            (iData.items || []).map(
              (row: {
                productId: string;
                quantity: number;
                product: {
                  catalogCode: string;
                  nameTh: string;
                  priceThb: number;
                  status: string;
                  stock: number;
                  images: Array<{ url: string }>;
                };
              }) => ({
                productId: row.productId,
                catalogCode: row.product.catalogCode,
                nameTh: row.product.nameTh,
                priceThb: row.product.priceThb,
                quantity: row.quantity,
                imageUrl: row.product.images?.[0]?.url ?? null,
                available:
                  row.product.status === "AVAILABLE" &&
                  row.product.stock >= row.quantity,
              })
            )
          );
        }
      }
    } finally {
      setLoading(false);
    }
  }, [buyNowId]);

  useEffect(() => {
    if (!loadingAuth) {
      if (!user) {
        router.replace(
          `/login?next=${encodeURIComponent(buyNowId ? `/checkout?buyNow=${buyNowId}` : "/checkout")}`
        );
      } else {
        setRecipientName(user.fullName);
        setPhone(user.phone || "");
        loadData();
      }
    }
  }, [user, loadingAuth, buyNowId, router, loadData]);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAddr(true);
    setError(null);
    try {
      const res = await fetch("/api/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          recipientName,
          phone,
          addressLine1,
          subdistrict,
          district,
          province,
          postalCode,
          isDefault: addresses.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถบันทึกที่อยู่ได้");
        return;
      }
      setAddresses((prev) => [data.address, ...prev]);
      setSelectedAddressId(data.address.id);
      setShowNewAddr(false);
      showToast("บันทึกที่อยู่จัดส่งเรียบร้อยแล้ว");
    } finally {
      setSavingAddr(false);
    }
  };

  const hasUnavailableItem = items.some((i) => !i.available);
  const subtotalThb = items.reduce((sum, i) => sum + i.priceThb * i.quantity, 0);
  const shippingThb =
    shippingMethod === "GALLERY_PICKUP"
      ? 0
      : shippingMethod === "ARMORED_COURIER_BKK"
        ? 450
        : subtotalThb >= freeShippingThresholdThb
          ? 0
          : shippingFeeThb;
  const totalThb = subtotalThb + shippingThb;

  const handlePlaceOrder = async () => {
    setError(null);
    if (hasUnavailableItem) {
      setError("มีวัตถุสะสมที่ถูกจองหรือหมดสต็อกแล้ว กรุณานำออกหรือเลือกวัตถุรายการอื่น");
      return;
    }
    if (shippingMethod !== "GALLERY_PICKUP" && !selectedAddressId) {
      setError("กรุณาเลือกหรือเพิ่มที่อยู่จัดส่งก่อนยืนยันคำสั่งซื้อ");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          buyNowProductId: buyNowId || undefined,
          addressId:
            shippingMethod === "GALLERY_PICKUP" ? undefined : selectedAddressId,
          shippingMethod,
          customerNote,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถสร้างคำสั่งซื้อได้");
        return;
      }
      await refreshSession();
      showToast(`สร้างคำสั่งซื้อ ${data.order.orderNumber} เรียบร้อยแล้ว`);
      router.push(`/orders/${data.order.orderNumber}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingAuth || loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 py-16 text-secondary">
        กำลังเตรียมข้อมูลการสั่งซื้อ...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-semibold text-charcoal">ไม่พบรายการสำหรับชำระเงิน</h1>
        <Link href="/catalog" className="btn-primary">
          กลับไปยังคอลเลกชัน
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <div className="pb-6 border-b border-border space-y-1.5">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          Secure Acquisition • ยืนยันคำสั่งซื้อและชำระเงิน
        </p>
        <h1 className="text-3xl font-semibold text-charcoal">ดำเนินการสั่งซื้อ</h1>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 text-sm text-danger bg-beige border border-danger px-4 py-3.5 rounded-[4px]"
        >
          {error}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Shipping & Address */}
        <div className="lg:col-span-7 space-y-8">
          {/* Step 1: Delivery Method */}
          <section className="bg-surface border border-border rounded-[4px] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-charcoal">1. เลือกรูปแบบการส่งมอบ</h2>
            <div className="space-y-3">
              {[
                {
                  id: "INSURED_EMS" as const,
                  title: "พัสดุด่วน EMS นิรภัยพร้อมประกันภัย",
                  desc: `บรรจุกันกระแทกหลายชั้น จัดส่งทั่วประเทศ (ฟรีเมื่อยอดครบ ${formatThb(freeShippingThresholdThb)})`,
                  price:
                    subtotalThb >= freeShippingThresholdThb
                      ? "ฟรี"
                      : formatThb(shippingFeeThb),
                },
                {
                  id: "ARMORED_COURIER_BKK" as const,
                  title: "พนักงานส่งมอบเฉพาะเขตกรุงเทพฯ และปริมณฑล",
                  desc: "นัดเวลาส่งมอบถึงมือผู้รับโดยตรงพร้อมใบรับมอบ",
                  price: "฿450",
                },
                {
                  id: "GALLERY_PICKUP" as const,
                  title: "นัดรับมอบด้วยตนเอง ณ หอสะสม รัตนกาล (เขตพระนคร)",
                  desc: "ตรวจชมสภาพวัตถุจริงร่วมกับภัณฑารักษ์ก่อนรับมอบ",
                  price: "ฟรี",
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-start justify-between gap-4 p-4 rounded-[4px] border cursor-pointer transition-colors ${
                    shippingMethod === opt.id
                      ? "bg-ivory border-charcoal"
                      : "bg-surface border-border hover:border-border-strong"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethod === opt.id}
                      onChange={() => setShippingMethod(opt.id)}
                      className="mt-1 accent-charcoal"
                    />
                    <div>
                      <p className="text-sm font-semibold text-charcoal">{opt.title}</p>
                      <p className="text-xs text-secondary mt-0.5">{opt.desc}</p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-charcoal shrink-0">
                    {opt.price}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Step 2: Shipping Address */}
          {shippingMethod !== "GALLERY_PICKUP" && (
            <section className="bg-surface border border-border rounded-[4px] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-charcoal">2. ที่อยู่จัดส่ง</h2>
                <button
                  type="button"
                  onClick={() => setShowNewAddr((v) => !v)}
                  className="text-sm font-medium text-charcoal inline-flex items-center gap-1 underline decoration-brass cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {showNewAddr ? "เลือกจากที่อยู่ที่บันทึกไว้" : "เพิ่มที่อยู่ใหม่"}
                </button>
              </div>

              {!showNewAddr && addresses.length > 0 ? (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex items-start gap-3 p-4 rounded-[4px] border cursor-pointer ${
                        selectedAddressId === addr.id
                          ? "bg-ivory border-charcoal"
                          : "border-border hover:border-border-strong"
                      }`}
                    >
                      <input
                        type="radio"
                        name="addressId"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                        className="mt-1 accent-charcoal"
                      />
                      <div className="text-sm space-y-0.5">
                        <p className="font-semibold text-charcoal">
                          {addr.recipientName} ({addr.label}) • {addr.phone}
                        </p>
                        <p className="text-secondary">
                          {addr.addressLine1} {addr.addressLine2 || ""} แขวง/ตำบล{" "}
                          {addr.subdistrict} เขต/อำเภอ {addr.district} {addr.province}{" "}
                          {addr.postalCode}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <form onSubmit={handleSaveAddress} className="space-y-3 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">ป้ายชื่อที่อยู่</label>
                      <input
                        required
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        className="input-archival"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">ชื่อผู้รับ *</label>
                      <input
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        className="input-archival"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">เบอร์โทรศัพท์ *</label>
                      <input
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="input-archival"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">รหัสไปรษณีย์ *</label>
                      <input
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="input-archival"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">บ้านเลขที่ อาคาร ถนน *</label>
                    <input
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      className="input-archival"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium mb-1">แขวง/ตำบล *</label>
                      <input
                        required
                        value={subdistrict}
                        onChange={(e) => setSubdistrict(e.target.value)}
                        className="input-archival"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">เขต/อำเภอ *</label>
                      <input
                        required
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="input-archival"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">จังหวัด *</label>
                      <input
                        required
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className="input-archival"
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={savingAddr} className="btn-secondary">
                    {savingAddr ? "กำลังบันทึก..." : "บันทึกและใช้ที่อยู่นี้"}
                  </button>
                </form>
              )}
            </section>
          )}

          {/* Step 3: Payment Info & Note */}
          <section className="bg-surface border border-border rounded-[4px] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-charcoal">
              {shippingMethod === "GALLERY_PICKUP" ? "2" : "3"}. ช่องทางชำระเงินและหมายเหตุ
            </h2>
            <div className="p-4 bg-ivory border border-charcoal rounded-[4px] space-y-1">
              <p className="text-sm font-semibold text-charcoal">
                PromptPay QR มาตรฐาน (สร้างรหัสชำระเงินตรงตามยอดจากเซิร์ฟเวอร์)
              </p>
              <p className="text-xs text-secondary">
                เมื่อยืนยันคำสั่งซื้อ ระบบจะล็อกสต็อกวัตถุสะสมของท่านทันทีและแสดงรหัส PromptPay QR
                พร้อมช่องทางแนบหลักฐานการโอนโดยไม่จัดเก็บข้อมูลบัตรเครดิต
              </p>
            </div>
            <div>
              <label htmlFor="order-note" className="block text-sm font-medium mb-1">
                หมายเหตุเพิ่มเติมถึงภัณฑารักษ์ (ถ้ามี)
              </label>
              <textarea
                id="order-note"
                rows={3}
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="เช่น ช่วงเวลาสะดวกรับพัสดุ หรือคำขอนัดตรวจชม"
                className="input-archival"
              />
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-surface border border-border rounded-[4px] p-6 sm:p-7 space-y-5 lg:sticky lg:top-[128px]">
          <h2 className="text-lg font-semibold text-charcoal pb-3 border-b border-border">
            สรุปรายการวัตถุสะสม ({items.length})
          </h2>

          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li key={item.productId} className="py-3.5 flex gap-3.5 items-center">
                <div className="w-16 h-14 bg-beige border border-border rounded-[2px] overflow-hidden shrink-0">
                  {item.imageUrl && (
                    <img
                      src={item.imageUrl}
                      alt={item.nameTh}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-brass-dark font-semibold">{item.catalogCode}</p>
                  <p className="text-sm font-medium text-charcoal truncate">{item.nameTh}</p>
                  <p className="text-xs text-muted">จำนวน {item.quantity} ชิ้น</p>
                  {!item.available && (
                    <p className="text-xs font-semibold text-danger mt-0.5">
                      ไม่ว่างให้สั่งซื้อ (ถูกจองหรือจำหน่ายแล้ว)
                    </p>
                  )}
                </div>
                <p className="text-sm font-semibold text-charcoal tabular-nums">
                  {formatThb(item.priceThb * item.quantity)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="pt-4 border-t border-border space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-secondary">ราคารวมวัตถุสะสม</dt>
              <dd className="font-semibold tabular-nums">{formatThb(subtotalThb)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-secondary">ค่าจัดส่งและประกันภัย</dt>
              <dd className="font-semibold tabular-nums">
                {shippingThb === 0 ? "ฟรี" : formatThb(shippingThb)}
              </dd>
            </div>
            <div className="pt-3 border-t border-border flex justify-between items-baseline">
              <dt className="text-base font-semibold text-charcoal">ยอดชำระสุทธิ</dt>
              <dd className="text-2xl font-semibold text-charcoal tabular-nums">
                {formatThb(totalThb)}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={submitting || hasUnavailableItem}
            onClick={handlePlaceOrder}
            className="btn-primary w-full"
          >
            {hasUnavailableItem
              ? "มีรายการไม่พร้อมจำหน่าย"
              : submitting
                ? "กำลังล็อกสต็อกและสร้าง PromptPay QR..."
                : "ยืนยันคำสั่งซื้อและรับรหัส PromptPay QR"}
          </button>

          <div className="flex items-start gap-2 text-xs text-secondary pt-2">
            <ShieldCheck className="w-4 h-4 text-olive shrink-0 mt-0.5" />
            <p>
              ป้องกันการสั่งซื้อซ้ำด้วย Idempotency Key และล็อกสต็อกบนฐานข้อมูล PostgreSQL แบบทันที
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto px-4 py-16 text-secondary">กำลังโหลด...</div>}>
      <CheckoutInner />
    </Suspense>
  );
}
