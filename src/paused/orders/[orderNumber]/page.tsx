"use client";
import { uploadFileParts } from "@/lib/upload-client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Upload, Truck, ShieldCheck, AlertCircle } from "lucide-react";
import type { OrderStatus } from "@prisma/client";
import { useStore } from "@/components/providers/StoreProvider";
import { formatThb, formatThaiDateTime, ORDER_STATUS_LABELS } from "@/lib/format";

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotalThb: number;
  shippingThb: number;
  totalThb: number;
  shippingMethod: string;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  customerNote: string | null;
  createdAt: string;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  items: Array<{
    id: string;
    catalogCode: string;
    productName: string;
    unitPrice: number;
    quantity: number;
    imageUrl: string | null;
    product?: { slug: string };
  }>;
  transactions: Array<{
    id: string;
    provider: string;
    status: string;
    amountThb: number;
    promptPayRef: string | null;
    slipImageUrl: string | null;
    rejectionReason: string | null;
  }>;
}

const PROGRESS_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: "PENDING_PAYMENT", label: "สร้างคำสั่งซื้อ" },
  { status: "PAID", label: "ยืนยันชำระเงิน" },
  { status: "PREPARING", label: "บรรจุภัณฑ์นิรภัย" },
  { status: "SHIPPED", label: "อยู่ระหว่างจัดส่ง" },
  { status: "DELIVERED", label: "ส่งมอบเรียบร้อย" },
];

function stepIndexOf(status: OrderStatus): number {
  if (status === "PENDING_PAYMENT" || status === "SLIP_SUBMITTED") return 0;
  if (status === "PAID") return 1;
  if (status === "PREPARING") return 2;
  if (status === "SHIPPED") return 3;
  if (status === "DELIVERED") return 4;
  return -1;
}

export default function OrderDetailPage() {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = params.orderNumber;
  const { showToast } = useStore();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [promptPayName, setPromptPayName] = useState("");
  const [promptPayId, setPromptPayId] = useState("");
  const [sandboxEnabled, setSandboxEnabled] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [authRequired, setAuthRequired] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAuthRequired(false);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) setAuthRequired(true);
        setError(data.error || "ไม่พบคำสั่งซื้อนี้");
        return;
      }
      setOrder(data.order);
      setQrDataUrl(data.qrDataUrl || null);
      setPromptPayName(data.promptPayName || "RATTANAKAL ARCHIVE");
      setPromptPayId(data.promptPayId || "");
      setSandboxEnabled(Boolean(data.sandboxEnabled));
    } finally {
      setLoading(false);
    }
  }, [orderNumber]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleSlipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
        const {ok, data:upData} = await uploadFileParts(file, "slips", orderNumber);
      if (!ok) {
        showToast(upData.error || "ไม่สามารถอัปโหลดสลิปได้");
        return;
      }

      const subRes = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit_slip", slipImageUrl: upData.url }),
      });
      if (subRes.ok) {
        showToast("ส่งหลักฐานการชำระเงินเรียบร้อยแล้ว ฝ่ายทะเบียนกำลังตรวจสอบ");
        await loadOrder();
      } else {
        const subData = await subRes.json().catch(() => ({}));
        showToast(subData.error || "ไม่สามารถบันทึกหลักฐานการโอนได้");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSandboxConfirm = async () => {
    setActionBusy(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sandbox_confirm" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "เกิดข้อผิดพลาด");
      } else {
        showToast("ยืนยันการชำระเงิน PromptPay (โหมดทดสอบ E2E) สำเร็จ");
        await loadOrder();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!confirm("ต้องการยกเลิกคำสั่งซื้อนี้และคืนสต็อกวัตถุสะสมกลับเข้าคลังใช่หรือไม่?")) {
      return;
    }
    setActionBusy(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "ไม่สามารถยกเลิกได้");
      } else {
        showToast("ยกเลิกคำสั่งซื้อและคืนสต็อกเรียบร้อยแล้ว");
        await loadOrder();
      }
    } finally {
      setActionBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1100px] mx-auto px-4 py-16 text-secondary">
        กำลังโหลดรายละเอียดคำสั่งซื้อ...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-semibold text-charcoal">{error || "ไม่พบคำสั่งซื้อ"}</p>
        {authRequired ? (
          <Link
            href={`/login?next=${encodeURIComponent(`/orders/${orderNumber}`)}`}
            className="btn-primary"
          >
            เข้าสู่ระบบเพื่อดูคำสั่งซื้อ
          </Link>
        ) : (
          <Link href="/account" className="btn-primary">
            ไปยังบัญชีผู้ใช้งาน
          </Link>
        )}
      </div>
    );
  }

  const latestTx = order.transactions[0];
  const currentStep = stepIndexOf(order.status);
  const needsPayment =
    order.status === "PENDING_PAYMENT" || order.status === "SLIP_SUBMITTED";

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-border flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="archival-label text-xs font-semibold text-brass-dark">
            Order Record • เลขที่คำสั่งซื้อ
          </p>
          <h1 className="text-3xl font-semibold text-charcoal">{order.orderNumber}</h1>
          <p className="text-sm text-secondary">
            สั่งซื้อเมื่อ {formatThaiDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="px-3.5 py-1.5 bg-olive text-ivory text-sm font-medium rounded-[4px]">
            {ORDER_STATUS_LABELS[order.status]}
          </span>
          <Link href="/account" className="btn-secondary px-4 text-sm">
            ประวัติคำสั่งซื้อทั้งหมด
          </Link>
        </div>
      </div>

      {/* Order Tracking Stepper */}
      {order.status !== "CANCELLED" && order.status !== "REFUNDED" && (
        <section
          aria-label="สถานะการดำเนินการและจัดส่ง"
          className="bg-surface border border-border rounded-[4px] p-6"
        >
          <ol className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {PROGRESS_STEPS.map((step, idx) => {
              const done = idx <= currentStep;
              return (
                <li key={step.status} className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-7 h-7 rounded-[3px] flex items-center justify-center text-xs font-semibold border ${
                        done
                          ? "bg-olive text-ivory border-olive"
                          : "bg-ivory text-muted border-border"
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : idx + 1}
                    </span>
                    <span
                      className={`h-[1px] flex-1 hidden sm:block ${
                        idx < currentStep ? "bg-olive" : "bg-border"
                      }`}
                    />
                  </div>
                  <span
                    className={`text-xs sm:text-sm ${
                      done ? "font-semibold text-charcoal" : "text-muted"
                    }`}
                  >
                    {step.label}
                  </span>
                </li>
              );
            })}
          </ol>

          {order.trackingNumber && (
            <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center gap-3 text-sm bg-beige px-4 py-3 rounded-[4px]">
              <Truck className="w-4 h-4 text-olive" />
              <span className="text-secondary">ผู้ให้บริการจัดส่ง:</span>
              <strong>{order.trackingCarrier || "ไปรษณีย์ไทย EMS นิรภัย"}</strong>
              <span className="text-border-strong">|</span>
              <span className="text-secondary">หมายเลขพัสดุ:</span>
              <strong className="text-charcoal tracking-wider">{order.trackingNumber}</strong>
            </div>
          )}
        </section>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: PromptPay QR Payment Panel (when awaiting payment) OR Payment Receipt */}
        <div className="lg:col-span-6 space-y-6">
          {needsPayment ? (
            <section className="bg-surface border border-border rounded-[4px] p-6 sm:p-8 space-y-6">
              <div className="border-b border-border pb-4">
                <p className="archival-label text-xs font-semibold text-brass-dark">
                  Thai PromptPay Standard • ชำระเงินด้วยพร้อมเพย์
                </p>
                <h2 className="text-xl font-semibold text-charcoal mt-1">
                  สแกน QR Code เพื่อชำระยอด {formatThb(order.totalThb)}
                </h2>
                <p className="text-xs text-secondary mt-1">
                  ชื่อบัญชีรับเงิน: {promptPayName} ({promptPayId}) • รหัสอ้างอิง{" "}
                  {latestTx?.promptPayRef}
                </p>
              </div>

              {latestTx?.rejectionReason && (
                <div className="flex items-start gap-2.5 text-sm text-danger bg-beige border border-danger p-4 rounded-[4px]">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">หลักฐานการโอนก่อนหน้าไม่ผ่านการตรวจสอบ</p>
                    <p className="text-xs mt-0.5">{latestTx.rejectionReason}</p>
                  </div>
                </div>
              )}

              {qrDataUrl && (
                <div className="flex flex-col items-center bg-ivory border border-border p-6 rounded-[4px]">
                  <img
                    src={qrDataUrl}
                    alt={`PromptPay QR Code สำหรับคำสั่งซื้อ ${order.orderNumber}`}
                    className="w-[240px] h-[240px] object-contain"
                  />
                  <p className="mt-3 text-lg font-semibold text-charcoal tabular-nums">
                    ยอดชำระสุทธิ {formatThb(order.totalThb)}
                  </p>
                  <p className="text-xs text-muted mt-0.5">
                    EMVCo PromptPay Dynamic QR คำนวณยอดจากฝั่งเซิร์ฟเวอร์
                  </p>
                </div>
              )}

              {/* Upload Payment Slip */}
              <div className="space-y-3 pt-2">
                <label className="block text-sm font-semibold text-charcoal">
                  แนบหลักฐานการโอนเงิน (สลิปธนาคาร)
                </label>
                <label className="flex items-center justify-center gap-2 min-h-[48px] px-4 border border-dashed border-charcoal bg-ivory hover:bg-beige rounded-[4px] text-sm font-medium text-charcoal cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-brass-dark" />
                  <span>
                    {uploading
                      ? "กำลังอัปโหลดหลักฐาน..."
                      : latestTx?.slipImageUrl
                        ? "อัปโหลดสลิปใหม่แทนไฟล์เดิม"
                        : "เลือกไฟล์ภาพสลิป (.jpg, .png, .webp)"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading}
                    onChange={handleSlipUpload}
                    className="sr-only"
                  />
                </label>

                {latestTx?.slipImageUrl && (
                  <div className="p-3 bg-beige border border-olive/40 rounded-[4px] flex items-center justify-between text-xs">
                    <span className="text-olive font-semibold">
                      แนบสลิปเรียบร้อยแล้ว รอภัณฑารักษ์ตรวจสอบ
                    </span>
                    <a
                      href={latestTx.slipImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline text-charcoal"
                    >
                      ดูภาพสลิป
                    </a>
                  </div>
                )}
              </div>

              {/* Sandbox E2E Verification Button (only when PAYMENT_PROVIDER=promptpay_sandbox) */}
              {sandboxEnabled && (
                <div className="pt-4 border-t border-border space-y-2.5">
                  <p className="text-xs text-secondary">
                    <strong>โหมดทดสอบ Payment Gateway (Sandbox):</strong>{" "}
                    สำหรับจำลองการแจ้งยืนยันชำระเงิน PromptPay จากผู้ให้บริการอัตโนมัติ (E2E Testing)
                  </p>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleSandboxConfirm}
                    className="btn-brass w-full text-sm"
                  >
                    {actionBusy
                      ? "กำลังดำเนินการ..."
                      : "จำลองยืนยันการชำระ PromptPay สำเร็จ (Sandbox E2E)"}
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-border">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleCancelOrder}
                  className="text-xs text-danger hover:underline cursor-pointer"
                >
                  ยกเลิกคำสั่งซื้อนี้ (และคืนสต็อกสินค้า)
                </button>
              </div>
            </section>
          ) : (
            <section className="bg-surface border border-border rounded-[4px] p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2.5 text-olive">
                <ShieldCheck className="w-6 h-6" />
                <h2 className="text-xl font-semibold">
                  {order.status === "CANCELLED"
                    ? "คำสั่งซื้อถูกยกเลิกแล้ว"
                    : "ยืนยันการชำระเงินเรียบร้อยแล้ว"}
                </h2>
              </div>
              {order.paidAt && (
                <p className="text-sm text-secondary">
                  ชำระเงินเมื่อ {formatThaiDateTime(order.paidAt)} ยอดสุทธิ{" "}
                  <strong className="text-charcoal">{formatThb(order.totalThb)}</strong>
                </p>
              )}
              {latestTx?.slipImageUrl && (
                <a
                  href={latestTx.slipImageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-sm font-medium text-charcoal underline decoration-brass"
                >
                  เปิดดูหลักฐานการโอนที่แนบไว้
                </a>
              )}
            </section>
          )}
        </div>

        {/* Right: Items & Delivery Info */}
        <div className="lg:col-span-6 space-y-6">
          <section className="bg-surface border border-border rounded-[4px] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-charcoal pb-3 border-b border-border">
              รายการวัตถุสะสมในคำสั่งซื้อ
            </h2>
            <ul className="divide-y divide-border">
              {order.items.map((item) => (
                <li key={item.id} className="py-3.5 flex gap-4 items-center">
                  <div className="w-16 h-14 bg-beige border border-border rounded-[2px] overflow-hidden shrink-0">
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-brass-dark">{item.catalogCode}</p>
                    {item.product?.slug ? (
                      <Link
                        href={`/items/${item.product.slug}`}
                        className="text-sm font-semibold text-charcoal hover:text-olive block truncate"
                      >
                        {item.productName}
                      </Link>
                    ) : (
                      <p className="text-sm font-semibold text-charcoal truncate">
                        {item.productName}
                      </p>
                    )}
                    <p className="text-xs text-muted">จำนวน {item.quantity} ชิ้น</p>
                  </div>
                  <p className="text-sm font-semibold tabular-nums">
                    {formatThb(item.unitPrice * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <dl className="pt-4 border-t border-border space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-secondary">ราคารวมสินค้า</dt>
                <dd className="tabular-nums">{formatThb(order.subtotalThb)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-secondary">ค่าจัดส่งและประกันภัย</dt>
                <dd className="tabular-nums">
                  {order.shippingThb === 0 ? "ฟรี" : formatThb(order.shippingThb)}
                </dd>
              </div>
              <div className="pt-2 border-t border-border flex justify-between text-base font-semibold">
                <dt>ยอดรวมสุทธิ</dt>
                <dd className="tabular-nums">{formatThb(order.totalThb)}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-surface border border-border rounded-[4px] p-6 space-y-2 text-sm">
            <h2 className="text-base font-semibold text-charcoal pb-2 border-b border-border">
              ข้อมูลการจัดส่ง
            </h2>
            <p className="font-semibold text-charcoal">{order.shippingName}</p>
            <p className="text-secondary">โทร: {order.shippingPhone}</p>
            <p className="text-secondary leading-relaxed">{order.shippingAddress}</p>
            {order.customerNote && (
              <p className="pt-2 text-xs text-muted">หมายเหตุ: {order.customerNote}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
