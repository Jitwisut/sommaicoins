"use client";
import { ShopContact } from "@/components/ShopContact";


import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, RotateCcw, LayoutGrid, List } from "lucide-react";
import { ProductCard, type ProductCardData } from "./ProductCard";
import {
  CONDITION_LABELS,
  PRODUCT_STATUS_LABELS,
  AUTHENTICITY_LABELS,
  formatThb,
} from "@/lib/format";
import type { ConditionGrade } from "@prisma/client";

interface CategorySummary {
  id: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  description: string;
  curatorialNote: string | null;
  _count: { products: number };
}

interface CatalogExplorerProps {
  initialProducts: ProductCardData[];
  categories: CategorySummary[];
  countries: string[];
  materials: string[];
  initialCategory?: string;
  initialQuery?: string;
  lockedCategory?: CategorySummary | null;
}

export function CatalogExplorer({
  initialProducts,
  categories,
  countries,
  materials,
  initialCategory = "all",
  initialQuery = "",
  lockedCategory = null,
}: CatalogExplorerProps) {
  const [products, setProducts] = useState<ProductCardData[]>(initialProducts);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const [q, setQ] = useState(initialQuery);
  const [category, setCategory] = useState(lockedCategory?.slug || initialCategory);
  const [country, setCountry] = useState("all");
  const [material, setMaterial] = useState("all");
  const [condition, setCondition] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [authenticity, setAuthenticity] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [year, setYear] = useState("");
  const [sort, setSort] = useState("featured");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const isFirstRenderRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const fetchFiltered = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setFailed(false);
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (category && category !== "all") params.set("category", category);
      if (country !== "all") params.set("country", country);
      if (material !== "all") params.set("material", material);
      if (condition !== "all") params.set("condition", condition);
      if (availability !== "all") params.set("availability", availability);
      if (authenticity !== "all") params.set("authenticity", authenticity);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (year) params.set("year", year);
      if (sort) params.set("sort", sort);

      const res = await fetch(`/api/products?${params.toString()}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Catalog request failed");
      const data = await res.json();
      if (!controller.signal.aborted) setProducts(data.products || []);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [q, category, country, material, condition, availability, authenticity, minPrice, maxPrice, year, sort]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchFiltered();
    }, 180);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [fetchFiltered]);

  const resetFilters = () => {
    setQ("");
    setCategory(lockedCategory?.slug || "all");
    setCountry("all");
    setMaterial("all");
    setCondition("all");
    setAvailability("all");
    setAuthenticity("all");
    setMinPrice("");
    setMaxPrice("");
    setYear("");
    setSort("featured");
  };

  const selectedCategoryObj =
    lockedCategory || categories.find((c) => c.slug === category) || null;

  return (
    <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      {/* Page Header — Double-Rule Fine Print Archival Header */}
      <div className="archival-rule py-6 space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="seal-mark" aria-hidden="true" />
          <p className="archival-label text-[11px] font-medium text-seal">
            {selectedCategoryObj
              ? `${selectedCategoryObj.nameEn}`
              : "Rattanakal Archive"}
          </p>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="font-heritage-th text-3xl sm:text-4xl font-semibold text-charcoal tracking-tight">
              {selectedCategoryObj
                ? selectedCategoryObj.nameTh
                : "วัตถุสะสมทั้งหมด"}
            </h1>
            <p className="text-base text-secondary mt-2 max-w-2xl">
              {selectedCategoryObj
                ? selectedCategoryObj.description
                : "ค้นหาด้วยชื่อ ปีที่สร้าง รุ่น หรือหมายเลขทะเบียน"}
            </p>
          </div>
          <p className="font-ui-en text-xs font-medium text-charcoal uppercase tracking-wider tabular-nums">
            {failed ? "" : loading ? "กำลังค้นหา…" : `พบ ${products.length} รายการ`}
          </p>
        </div>
      </div>

      {/* Prominent Senior-Friendly Search & Sort Bar */}
      <div className="py-6 border-b border-border flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-2xl">
          <Search
            className="w-5 h-5 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="catalog-search" className="sr-only">
            ค้นหาตามชื่อ ปี รุ่น วัด ผู้สร้าง หรือประเทศ
          </label>
          <input
            id="catalog-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ชื่อ ปี หรือหมายเลขทะเบียน"
            className="input-archival pl-11"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden btn-secondary px-4"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            ตัวกรองสินค้า
          </button>

          <div className="flex items-center gap-2 min-w-0 w-full order-last sm:order-none sm:w-auto">
            <label htmlFor="catalog-sort" className="text-sm font-medium text-secondary shrink-0">
              เรียงลำดับ:
            </label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input-archival min-w-0 sm:min-w-[200px]"
            >
              <option value="featured">รายการคัดสรรแนะนำ</option>
              <option value="newest">สินค้าเข้าใหม่ล่าสุด</option>
              <option value="price_asc">ราคา: ต่ำไปสูง</option>
              <option value="price_desc">ราคา: สูงไปต่ำ</option>
              <option value="year_asc">ปีที่สร้าง: เก่าที่สุดก่อน</option>
              <option value="year_desc">ปีที่สร้าง: ใหม่ที่สุดก่อน</option>
            </select>
          </div>

          <div
            role="group"
            aria-label="รูปแบบการแสดงรายการ"
            className="inline-flex ml-auto border border-border rounded-[4px] bg-surface p-1 shrink-0"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="แสดงแบบตารางภาพ (Grid View)"
              aria-pressed={viewMode === "grid"}
              className={`w-10 h-9 rounded-[3px] inline-flex items-center justify-center cursor-pointer transition-colors ${
                viewMode === "grid"
                  ? "bg-charcoal text-ivory"
                  : "text-secondary hover:text-charcoal"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="แสดงแบบรายการทะเบียน (List View)"
              aria-pressed={viewMode === "list"}
              className={`w-10 h-9 rounded-[3px] inline-flex items-center justify-center cursor-pointer transition-colors ${
                viewMode === "list"
                  ? "bg-charcoal text-ivory"
                  : "text-secondary hover:text-charcoal"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content + Elder-Friendly Structured Filter Sidebar */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside
          aria-label="ตัวกรองคอลเลกชัน"
          className={`lg:col-span-3 bg-surface border border-border rounded-[4px] p-6 space-y-6 ${
            mobileFiltersOpen ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h2 className="text-base font-semibold text-charcoal">
              ตัวกรองอย่างละเอียด
            </h2>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:text-charcoal cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              ล้างตัวกรอง
            </button>
          </div>

          {/* Category */}
          {!lockedCategory && (
            <div className="space-y-2">
              <label htmlFor="filter-category" className="block text-sm font-semibold text-charcoal">
                ประเภทวัตถุสะสม
              </label>
              <select
                id="filter-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-archival"
              >
                <option value="all">ทุกหมวดหมู่</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.nameTh} ({c._count.products})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Availability */}
          <div className="space-y-2">
            <label htmlFor="filter-availability" className="block text-sm font-semibold text-charcoal">
              สถานะสินค้าคงเหลือ
            </label>
            <select
              id="filter-availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              className="input-archival"
            >
              <option value="all">แสดงทุกรายการ</option>
              <option value="available">พร้อมให้สะสม (มีสินค้า)</option>
              <option value="sold">จองแล้ว / จำหน่ายแล้ว</option>
            </select>
          </div>

          {/* Authentication Status (Section 17) */}
          <div className="space-y-2">
            <label htmlFor="filter-auth" className="block text-sm font-semibold text-charcoal">
              สถานะการตรวจสอบ / ใบรับรอง
            </label>
            <select
              id="filter-auth"
              value={authenticity}
              onChange={(e) => setAuthenticity(e.target.value)}
              className="input-archival"
            >
              <option value="all">ทุกสถานะ</option>
              <option value="CERTIFIED">มีเอกสารใบรับรองแนบ</option>
              <option value="IN_HOUSE_INSPECTED">ผ่านการบันทึกสภาพโดยภัณฑารักษ์</option>
              <option value="UNATTACHED">ยังไม่มีใบรับรองสถาบันภายนอกแนบ</option>
            </select>
          </div>

          {/* Country */}
          <div className="space-y-2">
            <label htmlFor="filter-country" className="block text-sm font-semibold text-charcoal">
              ประเทศ / ยุคสมัย
            </label>
            <select
              id="filter-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="input-archival"
            >
              <option value="all">ทุกประเทศ</option>
              {countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Material */}
          <div className="space-y-2">
            <label htmlFor="filter-material" className="block text-sm font-semibold text-charcoal">
              วัสดุ
            </label>
            <select
              id="filter-material"
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              className="input-archival"
            >
              <option value="all">ทุกวัสดุ</option>
              {materials.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Condition */}
          <div className="space-y-2">
            <label htmlFor="filter-condition" className="block text-sm font-semibold text-charcoal">
              สภาพวัตถุ
            </label>
            <select
              id="filter-condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="input-archival"
            >
              <option value="all">ทุกระดับสภาพ</option>
              {(Object.keys(CONDITION_LABELS) as ConditionGrade[]).map((grade) => (
                <option key={grade} value={grade}>
                  {CONDITION_LABELS[grade].th}
                </option>
              ))}
            </select>
          </div>

          {/* Year */}
          <div className="space-y-2">
            <label htmlFor="filter-year" className="block text-sm font-semibold text-charcoal">
              ค้นหาตามปี (พ.ศ. หรือ ค.ศ.)
            </label>
            <input
              id="filter-year"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="เช่น 2465 หรือ 1911"
              className="input-archival"
            />
          </div>

          {/* Price Range */}
          <div className="space-y-2">
            <span className="block text-sm font-semibold text-charcoal">
              ช่วงราคา (บาท)
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="filter-min-price" className="sr-only">ราคาต่ำสุด</label>
                <input
                  id="filter-min-price"
                  type="number"
                  min={0}
                  step={500}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="ต่ำสุด"
                  className="input-archival text-sm"
                />
              </div>
              <div>
                <label htmlFor="filter-max-price" className="sr-only">ราคาสูงสุด</label>
                <input
                  id="filter-max-price"
                  type="number"
                  min={0}
                  step={500}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="สูงสุด"
                  className="input-archival text-sm"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          {failed ? (
            <div role="alert" className="py-8 space-y-4">
              <p>โหลดรายการไม่สำเร็จ กรุณาลองอีกครั้ง</p>
              <button onClick={fetchFiltered} className="btn-secondary">ลองอีกครั้ง</button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-[420px] bg-beige border border-border rounded-[4px] animate-pulse"
                />
              ))}
            </div>
          ) : products.length > 0 ? (
            viewMode === "grid" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              /* Editorial Auction-House Catalogue List View (Section 17) */
              <div className="bg-surface border border-border rounded-[4px] divide-y divide-border">
                {products.map((p) => {
                  const front = p.images.find((i) => i.role === "front") ?? p.images[0];
                  return (
                    <article
                      key={p.id}
                      className="p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5 hover:bg-ivory transition-colors"
                    >
                      <Link
                        href={`/items/${p.slug}`}
                        className="w-full sm:w-40 aspect-[4/3] bg-beige border border-border rounded-[2px] overflow-hidden shrink-0"
                      >
                        {front && (
                          <img
                            src={front.url}
                            alt={front.altTh || p.nameTh}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </Link>
                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="archival-label font-semibold text-brass-dark">
                            {p.catalogCode}
                          </span>
                          <span className="text-border-strong">|</span>
                          <span className="text-secondary">{p.category.nameTh}</span>
                          <span className="text-border-strong">|</span>
                          <span className="text-muted">
                            {PRODUCT_STATUS_LABELS[p.status]}
                          </span>
                        </div>
                        <Link href={`/items/${p.slug}`}>
                          <h3 className="text-lg font-semibold text-charcoal hover:text-olive">
                            {p.nameTh}
                          </h3>
                        </Link>
                        <p className="font-editorial italic text-sm text-secondary">
                          {p.nameEn}
                        </p>
                        <p className="text-xs text-muted">
                          {p.eraLabel} • {CONDITION_LABELS[p.conditionGrade].th} •{" "}
                          {AUTHENTICITY_LABELS[p.authenticityStatus] || p.authenticityStatus}
                        </p>
                      </div>
                      <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-border shrink-0">
                        <p className="font-ui-en text-xl font-semibold text-charcoal tabular-nums">
                          {formatThb(p.priceThb)}
                        </p>
                        <Link
                          href={`/items/${p.slug}`}
                          className="btn-secondary min-h-[38px] px-4 py-1.5 text-xs"
                        >
                          ตรวจชมรายละเอียด
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : selectedCategoryObj?.curatorialNote && !q && !minPrice && !maxPrice && !year ? (
            /* Authentic Curatorial Notice for Categories Awaiting Real Photography (Amulets, Buddha Statues, etc.) */
            <div className="bg-surface border border-border rounded-[4px] p-8 sm:p-10 space-y-8">
              <div className="space-y-3 border-b border-border pb-6">
                <span className="archival-label text-xs font-semibold text-brass-dark">
                  Curatorial Acquisition In Progress • การจัดทำทะเบียนวัตถุจริง
                </span>
                <h2 className="text-2xl font-semibold text-charcoal">
                  หมวด{selectedCategoryObj.nameTh} อยู่ระหว่างการบันทึกภาพถ่ายและตรวจสอบรายละเอียด
                </h2>
                <p className="text-base text-secondary leading-relaxed max-w-2xl">
                  {selectedCategoryObj.curatorialNote.replace("ท่านสามารถลงทะเบียนแจ้งความประสงค์เพื่อรับข้อมูลทันทีเมื่อเปิดให้บูชา", "ติดต่อร้านเพื่อสอบถามรายการที่กำลังตามหา")}
                </p>
              </div>

              <ShopContact/>
            </div>
          ) : (
            <div className="bg-surface border border-border rounded-[4px] p-12 text-center space-y-4">
              <p className="text-lg font-semibold text-charcoal">
                ไม่พบวัตถุสะสมที่ตรงกับเงื่อนไขการค้นหา
              </p>
              <p className="text-sm text-secondary">
                ลองปรับลดตัวกรองบางรายการ หรือค้นหาด้วยคำสำคัญอื่น
              </p>
              <button type="button" onClick={resetFilters} className="btn-secondary">
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
