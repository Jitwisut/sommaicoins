"use client";
import { ShopContact } from "@/components/ShopContact";

import React, { useState } from "react";
import Link from "@/components/NavigationLink";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import type { StoreSettingsMap } from "@/lib/settings";

const NAV_LINKS = [
  { href: "/", label: "หน้าแรก" },
  { href: "/category/amulets", label: "พระเครื่อง" },
  { href: "/category/coins", label: "เหรียญเก่า" },
  { href: "/category/thai-banknotes", label: "ธนบัตร" },
  { href: "/catalog", label: "คอลเลกชัน" },
  { href: "/articles", label: "บทความ" },
  { href: "/about", label: "เกี่ยวกับเรา" },
];

export function SiteHeader({ settings }: { settings: Pick<StoreSettingsMap,"brandNameTh"|"brandNameEn"|"officeHours"> }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const isAdmin =
    user && (user.role === "ADMIN" || user.role === "CURATOR" || user.role === "STAFF");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(q ? `/catalog?q=${encodeURIComponent(q)}` : "/catalog");
  };

  return (
    <header className="sticky top-0 z-40 bg-ivory border-b border-charcoal">
      {/* Top Sumi Ink Archival Ledger Strip */}
      <div className="hidden sm:block bg-charcoal text-[#D7D2C7] text-[11px]">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-10 min-h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 truncate">
            <span className="seal-mark" aria-hidden="true" />
            <span className="archival-label tracking-[0.16em] text-ivory font-medium">
              {settings.brandNameEn}
            </span>
            <span className="hidden sm:inline text-[#4B4D47]">/</span>
            <span className="hidden sm:inline truncate text-[#C5C0B5]">
              {settings.officeHours}
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0 font-ui-en">
            <ShopContact compact dark/>
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 text-[#DFB885] hover:text-ivory transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-sans">ระบบหลังบ้าน</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Fine-Press Masthead Navigation */}
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-10">
        <div className="h-[68px] sm:h-[74px] flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Crest with Traditional Cinnabar Chop Seal */}
          <Link
            href="/"
            className="flex items-center gap-2.5 sm:gap-3 group min-w-0 shrink py-1"
            aria-label={`${settings.brandNameTh} — หน้าแรก`}
          >
            <span
              aria-hidden="true"
              className="w-7 h-7 sm:w-8 sm:h-8 bg-seal text-surface flex items-center justify-center font-heritage-th text-[11px] sm:text-xs font-semibold leading-none tracking-tighter border border-seal-dark shrink-0"
            >
              รัตน
            </span>
            <span className="flex flex-col leading-snug min-w-0">
              <span className="font-heritage-th text-[17px] sm:text-[21px] font-semibold tracking-tight text-charcoal group-hover:text-seal transition-colors truncate">
                <span className="max-[360px]:hidden">{settings.brandNameTh}</span>
                <span className="min-[360px]:hidden">รัตนกาล</span>
              </span>
              <span className="max-[360px]:hidden font-editorial italic text-[10px] sm:text-[11px] text-muted mt-0.5 truncate">
                {settings.brandNameEn}
              </span>
            </span>
          </Link>

          {/* Desktop Navigation — Sharp ink typography + Cinnabar active underline */}
          <nav aria-label="เมนูหลัก" className="hidden xl:flex items-center gap-6">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-2 text-[14.5px] tracking-wide transition-colors ${
                    active
                      ? "text-charcoal font-semibold"
                      : "text-secondary hover:text-charcoal font-normal"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-[2px] bg-seal"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => { setMobileOpen(false); setSearchOpen((v) => !v); }}
              aria-label="เปิดช่องค้นหาวัตถุสะสม"
              aria-expanded={searchOpen}
              className="w-10 h-10 sm:min-w-[42px] sm:min-h-[42px] inline-flex items-center justify-center text-charcoal hover:bg-beige rounded-[2px] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <Link href="/about#contact" className="text-sm text-seal font-medium whitespace-nowrap border-b border-seal py-1">ติดต่อร้าน</Link>
            <button
              type="button"
              onClick={() => { setSearchOpen(false); setMobileOpen((v) => !v); }}
              aria-label={mobileOpen ? "ปิดเมนู" : "เปิดเมนูนำทาง"}
              aria-expanded={mobileOpen}
              className="xl:hidden w-10 h-10 sm:min-w-[42px] sm:min-h-[42px] inline-flex items-center justify-center text-charcoal hover:bg-beige rounded-[2px] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-charcoal bg-surface">
          <form
            onSubmit={handleSearch}
            className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-4 flex flex-col sm:flex-row gap-3"
          >
            <label htmlFor="header-search-input" className="sr-only">
              ค้นหาตามชื่อ รุ่น ปี พ.ศ./ค.ศ. ประเทศ หรือหมายเลขธนบัตร
            </label>
            <input
              id="header-search-input"
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ชื่อ ปี หรือหมายเลขทะเบียน"
              className="input-archival flex-1"
            />
            <div className="flex gap-2">
              <button type="submit" className="btn-primary px-6">
                ค้นหา
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="btn-secondary px-4"
              >
                ปิด
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen && (
        <nav
          aria-label="เมนูนำทางมือถือ"
          className="xl:hidden max-h-[calc(100dvh-108px)] overflow-y-auto border-t border-charcoal bg-ivory"
        >
          <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-4 flex flex-col divide-y divide-border">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`py-3.5 text-base flex items-center justify-between ${
                    active ? "font-semibold text-charcoal" : "text-secondary"
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="seal-mark" />}
                </Link>
              );
            })}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="py-3.5 text-base font-semibold text-seal"
              >
                ระบบหลังบ้านผู้ดูแล (Admin Dashboard)
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
