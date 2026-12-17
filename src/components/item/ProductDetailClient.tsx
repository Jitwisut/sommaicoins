"use client";
import { ShopContact } from "@/components/ShopContact";

import { Progress } from "../Progress";
import React, { useState, useRef } from "react";
import Link from "@/components/NavigationLink";
import {
  ZoomIn,
  ZoomOut,
  Box,
  Image as ImageIcon,
  ShieldCheck,
  FileCheck2,
  X,
  Maximize2,
} from "lucide-react";
import type {
  ArtifactType3D,
  ConditionGrade,
  ProductStatus,
} from "@prisma/client";
import { MuseumSpecimenViewer } from "@/components/three/MuseumSpecimenViewer";
import {
  ProductCard,
  type ProductCardData,
} from "@/components/catalog/ProductCard";
import {
  formatThb,
  formatThaiDate,
  CONDITION_LABELS,
  PRODUCT_STATUS_LABELS,
  AUTHENTICITY_LABELS,
} from "@/lib/format";

export interface DetailedProduct {
  id: string;
  catalogCode: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  subtitle: string | null;
  yearBE: number | null;
  yearCE: number | null;
  eraLabel: string;
  edition: string | null;
  makerOrMint: string;
  country: string;
  material: string;
  dimensions: string;
  weight: string | null;
  serialNumber: string | null;
  conditionGrade: ConditionGrade;
  conditionNote: string;
  history: string;
  provenanceNote: string;
  priceThb: number;
  stock: number;
  status: ProductStatus;
  authenticityStatus: string;
  artifactType3D: ArtifactType3D;
  modelGlbUrl: string | null;
  textureFrontUrl: string | null;
  textureBackUrl: string | null;
  textureFrontBump: string | null;
  textureBackBump: string | null;
  is3DPhotoMapped: boolean;
  category: {
    slug: string;
    nameTh: string;
    nameEn: string;
  };
  images: Array<{
    id: string;
    url: string;
    highResUrl: string;
    role: string;
    altTh: string;
  }>;
  certificates: Array<{
    id: string;
    issuerName: string;
    certificateNo: string;
    issuedDate: string | null;
    gradeOrVerdict: string;
    documentUrl: string | null;
    verificationUrl: string | null;
    notes: string | null;
  }>;
}

export function ProductDetailClient({
  product,
  related,
}: {
  product: DetailedProduct;
  related: ProductCardData[];
}) {
  const [viewMode, setViewMode] = useState<"photo" | "3d">("photo");
  const [selectedImgIdx, setSelectedImgIdx] = useState(0);
  const [zoomLevel, setZoomLevel] = useState<1 | 2.2 | 3.5>(1);
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });
  const lightbox = useRef<HTMLDialogElement>(null);
  const [loaded, setLoaded] = useState("");
  const [broken, setBroken] = useState("");
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  function selectImage(index: number) {
    setSelectedImgIdx((index + product.images.length) % product.images.length);
    setZoomLevel(1);
    setPanOrigin({ x: 50, y: 50 });
  }

  const activeImg = product.images[selectedImgIdx] ?? product.images[0];
  const source =
    zoomLevel > 1 ? activeImg?.highResUrl || activeImg?.url : activeImg?.url;
  const frontImg =
    product.images.find((i) => i.role === "front") ?? product.images[0];
  const backImg = product.images.find((i) => i.role === "back");

  const isAvailable = product.status === "AVAILABLE" && product.stock > 0;

  const has3D =
    product.artifactType3D !== "NONE" &&
    (product.artifactType3D === "GLB_MODEL"
      ? Boolean(product.modelGlbUrl)
      : Boolean(product.textureFrontUrl));

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (zoomLevel === 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(
      0,
      Math.min(100, ((e.clientX - rect.left) / rect.width) * 100),
    );
    const y = Math.max(
      0,
      Math.min(100, ((e.clientY - rect.top) / rect.height) * 100),
    );
    setPanOrigin({ x, y });
  };

  const cycleZoom = () => {
    setZoomLevel((z) => (z === 1 ? 2.2 : z === 2.2 ? 3.5 : 1));
  };

  const roleLabel = (role: string, idx: number) => {
    if (role === "front") return "ด้านหน้า";
    if (role === "back") return "ด้านหลัง";
    if (role === "side") return "มุมข้าง";
    return `มุมที่ ${idx + 1}`;
  };

  return (
    <div className="archive-page dossier">
      {/* Archival Breadcrumb */}
      <nav
        aria-label="เส้นทางหน้าเว็บ"
        className="text-sm text-secondary mb-6 flex flex-wrap items-center gap-2"
      >
        <Link href="/" className="hover:text-charcoal">
          หน้าแรก
        </Link>
        <span className="text-border-strong">/</span>
        <Link href="/catalog" className="hover:text-charcoal">
          คอลเลกชัน
        </Link>
        <span className="text-border-strong">/</span>
        <Link
          href={`/category/${product.category.slug}`}
          className="hover:text-charcoal"
        >
          {product.category.nameTh}
        </Link>
        <span className="text-border-strong">/</span>
        <span className="text-charcoal font-medium">{product.catalogCode}</span>
      </nav>

      {/* Main Split Inspection Gallery + Archival Acquisition Column */}
      <div className="dossier-grid">
        {/* Left: Optical Inspection & 3D Specimen Viewer (7 cols) */}
        <div className="gallery">
          {/* View Mode Switcher */}
          <div className="gallery-tools">
            <div className="inline-flex border border-border rounded-[4px] bg-surface p-1">
              <button
                type="button"
                aria-pressed={viewMode === "photo"}
                onClick={() => setViewMode("photo")}
                className={`min-h-[38px] px-4 rounded-[3px] text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                  viewMode === "photo"
                    ? "bg-charcoal text-ivory"
                    : "text-secondary hover:text-charcoal"
                }`}
              >
                <ImageIcon className="w-4 h-4" aria-hidden="true" />
                ภาพถ่าย
              </button>
              {has3D && (
                <button
                  type="button"
                  aria-pressed={viewMode === "3d"}
                  onClick={() => setViewMode("3d")}
                  className={`min-h-[38px] px-4 rounded-[3px] text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    viewMode === "3d"
                      ? "bg-charcoal text-ivory"
                      : "text-secondary hover:text-charcoal"
                  }`}
                >
                  <Box className="w-4 h-4" aria-hidden="true" />
                  ดู 3D
                </button>
              )}
            </div>

            {viewMode === "photo" && activeImg && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`เปลี่ยนกำลังขยาย ปัจจุบัน ${zoomLevel} เท่า`}
                  onClick={cycleZoom}
                  className="min-h-[38px] px-3.5 bg-surface border border-border hover:border-charcoal rounded-[4px] text-xs font-medium text-charcoal inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {zoomLevel === 1 ? (
                    <ZoomIn
                      className="w-4 h-4 text-brass-dark"
                      aria-hidden="true"
                    />
                  ) : (
                    <ZoomOut
                      className="w-4 h-4 text-brass-dark"
                      aria-hidden="true"
                    />
                  )}
                  {zoomLevel}×
                </button>
                <button
                  type="button"
                  onClick={() => lightbox.current?.showModal()}
                  aria-label="เปิดภาพเต็มหน้าจอ"
                  className="min-h-[38px] px-3 bg-surface border border-border hover:border-charcoal rounded-[4px] text-xs font-medium text-charcoal inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">เต็มจอ</span>
                </button>
              </div>
            )}
          </div>

          {/* Primary Stage */}
          {viewMode === "3d" && has3D ? (
            <MuseumSpecimenViewer
              artifactType={product.artifactType3D}
              textureFrontUrl={product.textureFrontUrl}
              textureBackUrl={product.textureBackUrl}
              textureFrontBump={product.textureFrontBump}
              textureBackBump={product.textureBackBump}
              modelGlbUrl={product.modelGlbUrl}
              fallbackFrontUrl={frontImg?.highResUrl || frontImg?.url || ""}
              fallbackBackUrl={backImg?.highResUrl || backImg?.url || null}
              titleTh={product.nameTh}
              isPhotoMapped={product.is3DPhotoMapped}
              allowZoom={true}
              heightClass="h-[460px] sm:h-[540px]"
            />
          ) : (
            <div className="space-y-3">
              {/* Zoomable High-Res Inspection Frame */}
              <div
                data-pdp-main-visual
                onClick={() => {
                  if (!swiped.current && activeImg) cycleZoom();
                }}
                onPointerDown={(e) => {
                  swiped.current = false;
                  start.current = { x: e.clientX, y: e.clientY };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (zoomLevel > 1) handlePointerMove(e);
                  if (
                    start.current &&
                    Math.hypot(
                      e.clientX - start.current.x,
                      e.clientY - start.current.y,
                    ) > 8
                  )
                    swiped.current = true;
                }}
                onPointerCancel={() => {
                  start.current = null;
                }}
                onPointerUp={(e) => {
                  if (!start.current) return;
                  const dx = e.clientX - start.current.x;
                  if (
                    zoomLevel === 1 &&
                    Math.abs(dx) > 45 &&
                    Math.abs(dx) > Math.abs(e.clientY - start.current.y) &&
                    product.images.length > 1
                  )
                    selectImage(selectedImgIdx - Math.sign(dx));
                  start.current = null;
                }}
                onMouseLeave={() => {
                  if (zoomLevel > 1) setPanOrigin({ x: 50, y: 50 });
                }}
                role="button"
                aria-disabled={!activeImg}
                tabIndex={activeImg ? 0 : -1}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    cycleZoom();
                  }
                }}
                aria-label="คลิกเพื่อขยายหรือย่อภาพตรวจสอบรายละเอียดพื้นผิวและตัวอักษร"
                className={`plate-view relative aspect-[4/3] overflow-hidden select-none ${
                  zoomLevel === 1
                    ? "cursor-zoom-in touch-pan-y"
                    : "cursor-zoom-out touch-none"
                }`}
              >
                {activeImg && (
                  <img
                    src={source}
                    draggable={false}
                    key={source}
                    onLoad={() => {
                      setLoaded(source);
                      setBroken("");
                    }}
                    onError={() => {
                      setBroken(source);
                      setLoaded("");
                    }}
                    alt={activeImg.altTh}
                    style={{
                      transform: `scale(${zoomLevel})`,
                      transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                    }}
                    className="w-full h-full object-contain transition-transform duration-150"
                  />
                )}
                {!activeImg || broken === source ? (
                  <span className="image-message" role="alert">
                    ไม่มีภาพที่แสดงได้
                  </span>
                ) : (
                  loaded !== source && (
                    <span className="image-message">
                      <Progress>กำลังโหลดภาพ…</Progress>
                    </span>
                  )
                )}
              </div>
              <div className="plate-caption" aria-live="polite">
                <span>
                  {activeImg &&
                    `${selectedImgIdx + 1} / ${product.images.length} · ${roleLabel(activeImg.role, selectedImgIdx)}`}
                </span>
                <span>
                  {zoomLevel === 1
                    ? "แตะภาพเพื่อขยาย"
                    : `${zoomLevel}× · เลื่อนดูรายละเอียด`}
                </span>
              </div>
              <div className="angle-strip">
                {product.images.map((img, idx) => {
                  const selected = idx === selectedImgIdx;
                  return (
                    <button
                      key={img.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => selectImage(idx)}
                      className={`group text-left bg-surface border rounded-[4px] overflow-hidden cursor-pointer transition-colors ${
                        selected
                          ? "border-charcoal ring-1 ring-charcoal"
                          : "border-border hover:border-border-strong"
                      }`}
                    >
                      <div className="aspect-square bg-beige overflow-hidden">
                        <img
                          src={img.url}
                          alt={img.altTh}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="block text-[11px] text-center py-1 text-secondary font-medium">
                        {roleLabel(img.role, idx)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        {/* Historical Provenance & Narrative (Left Column Continuation on Desktop) */}
        <div className="history-notes">
          <section className="bg-surface border border-border rounded-[4px] p-6 sm:p-8 space-y-3">
            <p className="archival-label text-xs font-semibold text-brass-dark">
              History
            </p>
            <h2 className="text-xl font-semibold text-charcoal">
              ประวัติความเป็นมา
            </h2>
            <p className="text-base text-secondary leading-relaxed whitespace-pre-line">
              {product.history}
            </p>
          </section>

          <section className="bg-surface border border-border rounded-[4px] p-6 sm:p-8 space-y-5">
            <div>
              <p className="archival-label text-xs font-semibold text-brass-dark">
                Provenance
              </p>
              <h2 className="text-xl font-semibold text-charcoal mt-1">
                แหล่งที่มาและใบรับรอง
              </h2>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-charcoal">
                บันทึกแหล่งที่มา
              </h3>
              <p className="text-sm sm:text-base text-secondary leading-relaxed">
                {product.provenanceNote}
              </p>
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-charcoal">
                  สถานะใบรับรอง
                </h3>
                <span className="text-xs font-semibold px-2.5 py-1 bg-beige border border-border rounded-[3px] text-charcoal">
                  {AUTHENTICITY_LABELS[product.authenticityStatus] ||
                    product.authenticityStatus}
                </span>
              </div>

              {product.certificates.length > 0 ? (
                <div className="space-y-3">
                  {product.certificates.map((cert) => (
                    <div
                      key={cert.id}
                      className="bg-ivory border border-olive/40 p-4 rounded-[4px] space-y-1.5 text-sm"
                    >
                      <div className="flex items-center gap-2 font-semibold text-olive">
                        <FileCheck2 className="w-4 h-4 text-brass-dark" />
                        <span>{cert.issuerName}</span>
                      </div>
                      <p className="text-charcoal">
                        เลขที่ใบรับรอง: <strong>{cert.certificateNo}</strong> •
                        ผลตรวจ: <strong>{cert.gradeOrVerdict}</strong>
                      </p>
                      {cert.issuedDate && (
                        <p className="text-xs text-muted">
                          วันที่ออกเอกสาร: {formatThaiDate(cert.issuedDate)}
                        </p>
                      )}
                      {cert.notes && (
                        <p className="text-xs text-secondary">{cert.notes}</p>
                      )}
                      <div className="flex gap-4 pt-1">
                        {cert.documentUrl && (
                          <a
                            href={cert.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-charcoal underline decoration-brass"
                          >
                            เปิดดูเอกสารใบรับรอง
                          </a>
                        )}
                        {cert.verificationUrl && (
                          <a
                            href={cert.verificationUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-charcoal underline decoration-brass"
                          >
                            ตรวจสอบบนเว็บไซต์สถาบัน
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-secondary bg-beige/70 border border-border p-4 rounded-[4px]">
                  รายการนี้ยังไม่มีเอกสารใบรับรองจากสถาบันภายนอกแนบ
                  หอสะสมแสดงสถานะตามข้อเท็จจริง
                  ผู้ซื้อสามารถตรวจสอบภาพถ่ายขยายความละเอียดสูงทุกมุม
                  หรือติดต่อนัดตรวจสภาพจริงก่อนการรับมอบได้
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Right: Archival Dossier, Pricing & Purchase Actions (5 cols) */}
        <div className="specimen-info">
          <div className="space-y-5">
            {/* Catalog Code & Status */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
              <span className="archival-label text-xs font-semibold text-brass-dark">
                {product.catalogCode}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-[3px] border ${
                  isAvailable
                    ? "bg-ivory text-olive border-olive/40"
                    : "bg-charcoal text-ivory border-charcoal"
                }`}
              >
                {PRODUCT_STATUS_LABELS[product.status]}
              </span>
            </div>

            {/* Titles */}
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-[26px] font-semibold text-charcoal leading-snug">
                {product.nameTh}
              </h1>
              <p className="font-editorial italic text-lg text-secondary leading-snug">
                {product.nameEn}
              </p>
              {product.subtitle && (
                <p className="text-sm text-muted pt-1">{product.subtitle}</p>
              )}
            </div>

            {/* Price & 1-of-1 Stock Lock Notice */}
            <div className="specimen-price">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-secondary">
                  ราคาสะสม
                </span>
                <span className="text-3xl font-semibold text-charcoal tabular-nums">
                  {formatThb(product.priceThb)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-secondary pt-1 border-t border-border">
                <span>จำนวนคงเหลือในคลัง</span>
                <span className="font-semibold text-charcoal">
                  {isAvailable
                    ? product.stock === 1
                      ? "1 ชิ้น"
                      : `${product.stock} ชิ้น`
                    : "0 ชิ้น (ไม่ว่างให้จอง)"}
                </span>
              </div>
            </div>

            <ShopContact code={product.catalogCode} />
            {/* Archival Specifications Table */}
            <div className="pt-4 border-t border-border">
              <h2 className="text-sm font-semibold text-charcoal mb-3">
                ข้อมูลทะเบียนและลักษณะทางกายภาพ
              </h2>
              <dl className="divide-y divide-border text-sm">
                <SpecRow
                  label="ปีที่สร้าง / ออกใช้"
                  value={`${product.yearBE ? `พ.ศ. ${product.yearBE}` : ""}${
                    product.yearBE && product.yearCE ? " / " : ""
                  }${product.yearCE ? `ค.ศ. ${product.yearCE}` : ""}`}
                />
                <SpecRow label="ยุคสมัย" value={product.eraLabel} />
                {product.edition && (
                  <SpecRow label="รุ่น / แบบ" value={product.edition} />
                )}
                {product.serialNumber && (
                  <SpecRow
                    label="หมายเลข / โค้ด"
                    value={product.serialNumber}
                    highlight
                  />
                )}
                <SpecRow
                  label="โรงกษาปณ์ / ผู้ผลิต"
                  value={product.makerOrMint}
                />
                <SpecRow label="ประเทศ" value={product.country} />
                <SpecRow label="วัสดุ" value={product.material} />
                <SpecRow label="ขนาด" value={product.dimensions} />
                {product.weight && (
                  <SpecRow label="น้ำหนัก" value={product.weight} />
                )}
                <SpecRow
                  label="ระดับสภาพ"
                  value={CONDITION_LABELS[product.conditionGrade].th}
                />
              </dl>

              <div className="mt-4 p-3.5 bg-ivory border border-border rounded-[4px]">
                <p className="text-xs font-semibold text-charcoal mb-1">
                  หมายเหตุสภาพวัตถุจริง
                </p>
                <p className="text-xs text-secondary leading-relaxed">
                  {product.conditionNote}
                </p>
              </div>
            </div>

            {/* Safe Delivery Guarantee */}
            <div className="pt-4 border-t border-border flex items-start gap-3 text-xs text-secondary">
              <ShieldCheck
                className="w-5 h-5 text-olive shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="leading-relaxed">
                ส่งมอบพร้อมตลับ/ซองป้องกัน บรรจุภัณฑ์กันกระแทก ประกันภัยพัสดุ
                และรับประกันความตรงตามภาพถ่ายจริง คืนได้ภายใน 14
                วันตามเงื่อนไขหอสะสม
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Related Artifacts */}
      {related.length > 0 && (
        <section
          aria-labelledby="related-heading"
          className="mt-16 pt-12 border-t border-border"
        >
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="archival-label text-xs font-semibold text-brass-dark">
                Related Archive
              </p>
              <h2
                id="related-heading"
                className="text-2xl font-semibold text-charcoal mt-1"
              >
                วัตถุสะสมที่เกี่ยวข้อง
              </h2>
            </div>
            <Link
              href={`/category/${product.category.slug}`}
              className="text-sm font-medium text-charcoal underline underline-offset-4 decoration-brass"
            >
              ดูทั้งหมดในหมวดนี้
            </Link>
          </div>
          <div className="lot-grid">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Fullscreen High-Res Inspection Lightbox */}
      {activeImg && (
        <dialog
          ref={lightbox}
          role="dialog"
          aria-modal="true"
          aria-label="ภาพขยายความละเอียดสูงเต็มหน้าจอ"
          className="inspection bg-charcoal p-4 sm:p-8"
        >
          <div className="flex items-center justify-between text-ivory pb-4 border-b border-[#3D3F3A]">
            <div>
              <p className="text-sm font-semibold">{product.nameTh}</p>
              <p className="text-xs text-[#C8C4B8]">{activeImg.altTh}</p>
            </div>
            <button
              type="button"
              onClick={() => lightbox.current?.close()}
              className="w-11 h-11 bg-ivory text-charcoal rounded-[4px] inline-flex items-center justify-center cursor-pointer"
              aria-label="ปิดหน้าต่างขยายภาพ"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center overflow-auto py-4">
            <img
              loading="lazy"
              src={activeImg.highResUrl || activeImg.url}
              alt={activeImg.altTh}
              className="max-h-full max-w-full object-contain rounded-[2px]"
            />
          </div>
        </dialog>
      )}
    </div>
  );
}

function SpecRow({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="py-2.5 flex items-start justify-between gap-4">
      <dt className="text-muted shrink-0">{label}</dt>
      <dd
        className={`text-right ${
          highlight
            ? "font-semibold text-brass-dark"
            : "text-charcoal font-medium"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
