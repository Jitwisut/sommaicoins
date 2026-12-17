"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { ProductCard, type ProductCardData } from "@/components/catalog/ProductCard";

interface WishlistRow {
  id: string;
  product: ProductCardData;
}

export default function WishlistPage() {
  const { user, loadingAuth } = useStore();
  const [items, setItems] = useState<WishlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!loadingAuth) {
      if (user) loadWishlist();
      else setLoading(false);
    }
  }, [user, loadingAuth, loadWishlist]);

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="pb-8 border-b border-border space-y-2">
        <p className="archival-label text-xs font-semibold text-brass-dark">
          Curated Watchlist • รายการโปรด
        </p>
        <h1 className="text-3xl font-semibold text-charcoal">รายการวัตถุสะสมที่บันทึกไว้</h1>
      </div>

      {!loadingAuth && !user ? (
        <div className="mt-10 bg-surface border border-border rounded-[4px] p-10 text-center space-y-4 max-w-xl mx-auto">
          <p className="text-lg font-semibold text-charcoal">
            กรุณาเข้าสู่ระบบเพื่อดูรายการโปรดของท่าน
          </p>
          <p className="text-sm text-secondary">
            รายการโปรดจะถูกบันทึกเชื่อมโยงกับบัญชีสมาชิกเพื่อให้ท่านกลับมาพิจารณาได้ทุกอุปกรณ์
          </p>
          <Link href="/login?next=/wishlist" className="btn-primary">
            เข้าสู่ระบบ
          </Link>
        </div>
      ) : loading ? (
        <div className="mt-10 text-secondary">กำลังโหลดรายการโปรด...</div>
      ) : items.length === 0 ? (
        <div className="mt-10 bg-surface border border-border rounded-[4px] p-12 text-center space-y-4">
          <p className="text-lg font-semibold text-charcoal">ยังไม่มีรายการโปรดที่บันทึกไว้</p>
          <p className="text-sm text-secondary">
            กดปุ่มรูปหัวใจบนวัตถุสะสมที่สนใจเพื่อเก็บไว้เปรียบเทียบและติดตามสถานะ
          </p>
          <Link href="/catalog" className="btn-primary">
            สำรวจคอลเลกชัน
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {items.map((row) => (
            <ProductCard key={row.id} product={row.product} />
          ))}
        </div>
      )}
    </div>
  );
}
