"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Trash2, ArrowRight, ShieldCheck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatThb } from "@/lib/format";

interface CartRow {
  id: string;
  productId: string;
  quantity: number;
  product: {
    id: string;
    catalogCode: string;
    slug: string;
    nameTh: string;
    eraLabel: string;
    priceThb: number;
    stock: number;
    status: string;
    category: { nameTh: string; slug: string };
    images: Array<{ url: string; altTh: string }>;
  };
}

export default function CartPage() {
  const { user, loadingAuth, refreshSession, showToast } = useStore();
  const [items, setItems] = useState<CartRow[]>([]);
  const [subtotalThb, setSubtotalThb] = useState(0);
  const [shippingThb, setShippingThb] = useState(0);
  const [totalThb, setTotalThb] = useState(0);
  const [freeThreshold, setFreeThreshold] = useState(10000);
  const [loading, setLoading] = useState(true);

  const loadCart = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setSubtotalThb(data.subtotalThb || 0);
        setShippingThb(data.shippingThb || 0);
        setTotalThb(data.totalThb || 0);
        setFreeThreshold(data.freeShippingThresholdThb || 10000);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!loadingAuth) {
      if (user) loadCart();
      else setLoading(false);
    }
  }, [user, loadingAuth, loadCart]);

  const updateQty = async (productId: string, quantity: number) => {
    const res = await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, quantity }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "ไม่สามารถปรับจำนวนได้");
    }
    await Promise.all([loadCart(), refreshSession()]);
  };

  const removeItem = async (productId: string) => {
    const res = await fetch(`/api/cart?productId=${encodeURIComponent(productId)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถนำรายการออกจากตะกร้าได้");
      return;
    }
    showToast("นำรายการออกจากตะกร้าแล้ว");
    await Promise.all([loadCart(), refreshSession()]);
  };

  const hasUnavailable = items.some(
    (row) => row.product.status !== "AVAILABLE" || row.product.stock < row.quantity
  );

  return (
    <div className="max-w-[1300px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="pb-8 border-b border-border space-y-2">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          Acquisition Bag • ตะกร้าสินค้า
        </p>
        <h1 className="text-3xl font-semibold text-charcoal">รายการในตะกร้าของท่าน</h1>
      </div>

      {!loadingAuth && !user ? (
        <div className="mt-10 bg-surface border border-border rounded-[4px] p-10 text-center space-y-4 max-w-xl mx-auto">
          <p className="text-lg font-semibold text-charcoal">
            กรุณาเข้าสู่ระบบเพื่อจัดการตะกร้าสินค้า
          </p>
          <p className="text-sm text-secondary">
            ระบบจะเชื่อมโยงตะกร้าและตรวจสอบสถานะสต็อก 1 ต่อ 1 ผ่านบัญชีผู้สะสมของท่าน
          </p>
          <Link href="/login?next=/cart" className="btn-primary">
            เข้าสู่ระบบ
          </Link>
        </div>
      ) : loading ? (
        <div className="mt-10 text-secondary">กำลังโหลดตะกร้าสินค้า...</div>
      ) : items.length === 0 ? (
        <div className="mt-10 bg-surface border border-border rounded-[4px] p-12 text-center space-y-4">
          <p className="text-lg font-semibold text-charcoal">ตะกร้าสินค้าของท่านยังว่างอยู่</p>
          <p className="text-sm text-secondary">
            เลือกชมเหรียญกษาปณ์ เหรียญที่ระลึก และธนบัตรรัฐบาลสยามในคลังสะสมของเรา
          </p>
          <Link href="/catalog" className="btn-primary">
            สำรวจคอลเลกชัน
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Items List */}
          <div className="lg:col-span-8 bg-surface border border-border rounded-[4px] divide-y divide-border">
            {items.map((row) => {
              const p = row.product;
              const unavailable = p.status !== "AVAILABLE" || p.stock < row.quantity;
              return (
                <div
                  key={row.id}
                  className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5 items-start"
                >
                  <Link
                    href={`/items/${p.slug}`}
                    className="w-full sm:w-32 aspect-[4/3] bg-beige border border-border rounded-[2px] overflow-hidden shrink-0"
                  >
                    {p.images[0] && (
                      <img
                        src={p.images[0].url}
                        alt={p.images[0].altTh}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </Link>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="archival-label text-[11px] font-semibold text-brass-dark">
                        {p.catalogCode} • {p.category.nameTh}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(p.id)}
                        aria-label={`ลบ ${p.nameTh} ออกจากตะกร้า`}
                        className="text-muted hover:text-danger p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <Link
                      href={`/items/${p.slug}`}
                      className="text-base font-semibold text-charcoal hover:text-olive block"
                    >
                      {p.nameTh}
                    </Link>
                    <p className="text-xs text-muted">{p.eraLabel}</p>

                    {unavailable && (
                      <p className="text-xs font-semibold text-danger">
                        คำเตือน: วัตถุชิ้นนี้ถูกจองหรือหมดสต็อกแล้ว กรุณานำออกจากตะกร้าก่อนชำระเงิน
                      </p>
                    )}

                    <div className="pt-3 flex flex-wrap items-center justify-between gap-4">
                      <div className="inline-flex items-center border border-border rounded-[4px] bg-ivory">
                        <button
                          type="button"
                          onClick={() => updateQty(p.id, row.quantity - 1)}
                          aria-label="ลดจำนวน"
                          className="w-9 h-9 text-charcoal hover:bg-beige cursor-pointer"
                        >
                          −
                        </button>
                        <span className="w-10 text-center text-sm font-semibold tabular-nums">
                          {row.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={row.quantity >= p.stock}
                          onClick={() => updateQty(p.id, row.quantity + 1)}
                          aria-label="เพิ่มจำนวน"
                          className="w-9 h-9 text-charcoal hover:bg-beige disabled:opacity-35 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-semibold text-charcoal tabular-nums">
                          {formatThb(p.priceThb * row.quantity)}
                        </p>
                        {p.stock === 1 && (
                          <p className="text-[11px] text-muted">วัตถุเฉพาะชิ้น (1 ชิ้นในคลัง)</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Panel */}
          <aside className="lg:col-span-4 bg-surface border border-border rounded-[4px] p-6 sm:p-7 space-y-5">
            <h2 className="text-lg font-semibold text-charcoal pb-3 border-b border-border">
              สรุปยอดคำสั่งซื้อ
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-secondary">มูลค่าวัตถุสะสม</dt>
                <dd className="font-semibold text-charcoal tabular-nums">
                  {formatThb(subtotalThb)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-secondary">ค่าจัดส่งนิรภัย EMS (เริ่มต้น)</dt>
                <dd className="font-semibold text-charcoal tabular-nums">
                  {shippingThb === 0 ? "ฟรี" : formatThb(shippingThb)}
                </dd>
              </div>
              <div className="pt-3 border-t border-border flex justify-between items-baseline">
                <dt className="text-base font-semibold text-charcoal">ยอดรวมโดยประมาณ</dt>
                <dd className="text-2xl font-semibold text-charcoal tabular-nums">
                  {formatThb(totalThb)}
                </dd>
              </div>
            </dl>

            {subtotalThb < freeThreshold && (
              <p className="text-xs text-secondary bg-beige border border-border p-3 rounded-[4px]">
                สะสมเพิ่มเติมอีก {formatThb(freeThreshold - subtotalThb)} เพื่อรับสิทธิ์จัดส่งนิรภัย EMS ฟรี
              </p>
            )}

            {hasUnavailable ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-danger bg-beige border border-danger p-3 rounded-[4px]">
                  กรุณานำรายการที่ไม่พร้อมจำหน่ายออกจากตะกร้าก่อนดำเนินการสั่งซื้อ
                </p>
                <button
                  type="button"
                  disabled
                  className="btn-primary w-full opacity-50 cursor-not-allowed"
                >
                  ไม่สามารถดำเนินการสั่งซื้อได้
                </button>
              </div>
            ) : (
              <Link href="/checkout" className="btn-primary w-full">
                ดำเนินการสั่งซื้อและชำระเงิน
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}

            <div className="pt-3 border-t border-border flex items-start gap-2.5 text-xs text-secondary">
              <ShieldCheck className="w-4 h-4 text-olive shrink-0 mt-0.5" />
              <p>
                ระบบจะคำนวณยอดชำระและล็อกสต็อกวัตถุ 1 ต่อ 1 บนเซิร์ฟเวอร์ทันทีเมื่อยืนยันคำสั่งซื้อ
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
