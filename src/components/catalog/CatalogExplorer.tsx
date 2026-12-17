"use client";
import { ShopContact } from "@/components/ShopContact";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Progress } from "../Progress";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import { ProductCard, type ProductCardData } from "./ProductCard";
import { CONDITION_LABELS, AUTHENTICITY_LABELS } from "@/lib/format";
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
  const [category, setCategory] = useState(
    lockedCategory?.slug || initialCategory,
  );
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
  const [filtersOpen, setFiltersOpen] = useState(false);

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
  }, [
    q,
    category,
    country,
    material,
    condition,
    availability,
    authenticity,
    minPrice,
    maxPrice,
    year,
    sort,
  ]);

  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    setLoading(true);
    setFailed(false);
    const timer = setTimeout(() => {
      fetchFiltered();
    }, 180);
    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
      abortRef.current = null;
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

  const activeFilters = [
    { label: country, remove: () => setCountry("all") },
    { label: material, remove: () => setMaterial("all") },
    {
      label: CONDITION_LABELS[condition as ConditionGrade]?.th,
      remove: () => setCondition("all"),
    },
    {
      label:
        availability === "available"
          ? "พร้อมให้สะสม"
          : availability === "sold"
            ? "จองหรือขายแล้ว"
            : "",
      remove: () => setAvailability("all"),
    },
    {
      label: AUTHENTICITY_LABELS[authenticity],
      remove: () => setAuthenticity("all"),
    },
    { label: minPrice && `จาก ฿${minPrice}`, remove: () => setMinPrice("") },
    { label: maxPrice && `ถึง ฿${maxPrice}`, remove: () => setMaxPrice("") },
    { label: year && `ปี ${year}`, remove: () => setYear("") },
  ].filter((item) => item.label && item.label !== "all");
  const filterCount = activeFilters.length;

  return (
    <div className="registry archive-page">
      <header className="archive-title">
        <div>
          <p>
            <i className="seal-mark" />{" "}
            {selectedCategoryObj?.nameEn || "The Collection"}
          </p>
          <h1>{selectedCategoryObj?.nameTh || "วัตถุสะสมทั้งหมด"}</h1>
        </div>
        <div className="result-count" aria-live="polite">
          {loading ? (
            <Progress>กำลังค้นหา…</Progress>
          ) : (
            !failed && (
              <>
                <b>{products.length}</b> รายการ
              </>
            )
          )}
        </div>
      </header>
      {lockedCategory && (
        <p className="mb-5 text-secondary">{lockedCategory.description}</p>
      )}
      {!lockedCategory && (
        <nav className="collection-index" aria-label="เลือกหมวดหมู่">
          {[{ slug: "all", nameTh: "ทั้งหมด" }, ...categories].map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={category === c.slug}
              onClick={(e) => {
                setCategory(c.slug);
                e.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                });
              }}
            >
              {c.nameTh}
            </button>
          ))}
        </nav>
      )}
      <div className="registry-tools">
        <div className="relative">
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

        <div className="registry-options">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            aria-controls="filters"
            className="btn-secondary px-4"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            ตัวกรอง {filterCount > 0 && `(${filterCount})`}
          </button>

          <div className="min-w-0">
            <label htmlFor="catalog-sort" className="sr-only">
              เรียงลำดับ:
            </label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input-archival"
            >
              <option value="featured">คัดสรรแนะนำ</option>
              <option value="newest">เข้าใหม่ล่าสุด</option>
              <option value="price_asc">ราคา: ต่ำไปสูง</option>
              <option value="price_desc">ราคา: สูงไปต่ำ</option>
              <option value="year_asc">ปีเก่าก่อน</option>
              <option value="year_desc">ปีใหม่ก่อน</option>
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

      <div>
        <aside id="filters" hidden={!filtersOpen} aria-label="ตัวกรองคอลเลกชัน">
          {/* Availability */}
          <div className="space-y-2">
            <label
              htmlFor="filter-availability"
              className="block text-sm font-semibold text-charcoal"
            >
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
            <label
              htmlFor="filter-auth"
              className="block text-sm font-semibold text-charcoal"
            >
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
              <option value="IN_HOUSE_INSPECTED">
                ผ่านการบันทึกสภาพโดยภัณฑารักษ์
              </option>
              <option value="UNATTACHED">
                ยังไม่มีใบรับรองสถาบันภายนอกแนบ
              </option>
            </select>
          </div>

          {/* Country */}
          <div className="space-y-2">
            <label
              htmlFor="filter-country"
              className="block text-sm font-semibold text-charcoal"
            >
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
            <label
              htmlFor="filter-material"
              className="block text-sm font-semibold text-charcoal"
            >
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
            <label
              htmlFor="filter-condition"
              className="block text-sm font-semibold text-charcoal"
            >
              สภาพวัตถุ
            </label>
            <select
              id="filter-condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              className="input-archival"
            >
              <option value="all">ทุกระดับสภาพ</option>
              {(Object.keys(CONDITION_LABELS) as ConditionGrade[]).map(
                (grade) => (
                  <option key={grade} value={grade}>
                    {CONDITION_LABELS[grade].th}
                  </option>
                ),
              )}
            </select>
          </div>

          {/* Year */}
          <div className="space-y-2">
            <label
              htmlFor="filter-year"
              className="block text-sm font-semibold text-charcoal"
            >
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
                <label htmlFor="filter-min-price" className="sr-only">
                  ราคาต่ำสุด
                </label>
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
                <label htmlFor="filter-max-price" className="sr-only">
                  ราคาสูงสุด
                </label>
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
          <div className="filter-actions">
            <button type="button" onClick={resetFilters}>
              <RotateCcw size={15} /> ล้างทั้งหมด
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                setFiltersOpen(false);
                document
                  .querySelector<HTMLButtonElement>('[aria-controls="filters"]')
                  ?.focus();
              }}
            >
              ดูผลลัพธ์ {loading ? "…" : products.length}
            </button>
          </div>
        </aside>

        {!filtersOpen && filterCount > 0 && (
          <div className="filter-summary">
            {activeFilters.map(({ label, remove }, index) => (
              <button
                key={index}
                onClick={remove}
                aria-label={`ลบตัวกรอง ${label}`}
              >
                {label}
                <X size={14} />
              </button>
            ))}
          </div>
        )}
        {/* Results Grid */}
        <div className="registry-results" aria-busy={loading}>
          {failed ? (
            <div role="alert" className="py-8 space-y-4">
              <p>โหลดรายการไม่สำเร็จ กรุณาลองอีกครั้ง</p>
              <button onClick={fetchFiltered} className="btn-secondary">
                ลองอีกครั้ง
              </button>
            </div>
          ) : products.length > 0 || loading ? (
            <div className={viewMode === "grid" ? "lot-grid" : "lot-list"}>
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
              {loading && (
                <div className="results-wait">
                  <Progress>กำลังอัปเดตรายการ…</Progress>
                </div>
              )}
            </div>
          ) : selectedCategoryObj?.curatorialNote && !q && !filterCount ? (
            /* Authentic Curatorial Notice for Categories Awaiting Real Photography (Amulets, Buddha Statues, etc.) */
            <div className="bg-surface border border-border rounded-[4px] p-8 sm:p-10 space-y-8">
              <div className="space-y-3 border-b border-border pb-6">
                <span className="archival-label text-xs font-semibold text-brass-dark">
                  Curatorial Acquisition In Progress • การจัดทำทะเบียนวัตถุจริง
                </span>
                <h2 className="text-2xl font-semibold text-charcoal">
                  หมวด{selectedCategoryObj.nameTh}{" "}
                  อยู่ระหว่างการบันทึกภาพถ่ายและตรวจสอบรายละเอียด
                </h2>
                <p className="text-base text-secondary leading-relaxed max-w-2xl">
                  {selectedCategoryObj.curatorialNote.replace(
                    "ท่านสามารถลงทะเบียนแจ้งความประสงค์เพื่อรับข้อมูลทันทีเมื่อเปิดให้บูชา",
                    "ติดต่อร้านเพื่อสอบถามรายการที่กำลังตามหา",
                  )}
                </p>
              </div>

              <ShopContact />
            </div>
          ) : (
            <div className="bg-surface border border-border rounded-[4px] p-12 text-center space-y-4">
              <p className="text-lg font-semibold text-charcoal">
                ไม่พบวัตถุสะสมที่ตรงกับเงื่อนไขการค้นหา
              </p>
              <p className="text-sm text-secondary">
                ลองปรับลดตัวกรองบางรายการ หรือค้นหาด้วยคำสำคัญอื่น
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="btn-secondary"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
