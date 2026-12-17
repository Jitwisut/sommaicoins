"use client";
import { ShopContact } from "@/components/ShopContact";

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import Link from "@/components/NavigationLink";
import {
  ArrowLeft,
  ExternalLink,
  FileCheck2,
} from "lucide-react";
import type {
  ArtifactType3D,
  ConditionGrade,
  ProductStatus,
  ShowcaseTheme,
} from "@prisma/client";
import { COLLECTION_THEMES, getThemeCssVars } from "@/lib/collection-themes";
import { MuseumSpecimenViewer } from "@/components/three/MuseumSpecimenViewer";
import type { CameraPreset } from "@/components/three/MuseumSpecimenCanvas";
import {
  formatThb,
  CONDITION_LABELS,
  PRODUCT_STATUS_LABELS,
  AUTHENTICITY_LABELS,
} from "@/lib/format";

export interface ShowcaseProduct {
  id: string;
  catalogCode: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  subtitle: string | null;
  categorySlug: string;
  categoryNameTh: string;
  categoryNameEn: string;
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
  denomination: string | null;
  signatures: string | null;
  gradeInfo: string | null;
  temple: string | null;
  moldType: string | null;
  consecrator: string | null;
  defectNotes: string | null;
  conditionGrade: ConditionGrade;
  conditionNote: string;
  history: string;
  provenanceNote: string;
  priceThb: number;
  stock: number;
  status: ProductStatus;
  authenticityStatus: string;
  showcaseTheme: ShowcaseTheme;
  showcaseScale: number;
  showcaseOffsetY: number;
  showcaseCameraAngle: string;
  showcaseCutoutUrl: string;
  showcaseHeadlineTh: string;
  showcaseSubwordTh: string;
  showcaseHeadlineEn: string;
  showcaseSubwordEn: string;
  artifactType3D: ArtifactType3D;
  modelGlbUrl: string | null;
  textureFrontUrl: string | null;
  textureBackUrl: string | null;
  textureFrontBump: string | null;
  textureBackBump: string | null;
  is3DPhotoMapped: boolean;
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
    gradeOrVerdict: string;
  }>;
}

interface InspectionTabDef {
  id: string;
  label: string;
  camera: CameraPreset;
  photoRole?: "front" | "back" | "detail";
}

function getInspectionTabs(item: ShowcaseProduct): InspectionTabDef[] {
  if (
    item.showcaseTheme === "AMULET_CLAY" ||
    item.showcaseTheme === "AMULET_METAL" ||
    item.categorySlug === "amulets" ||
    item.categorySlug === "buddha-statues"
  ) {
    return [
      { id: "front", label: "ด้านหน้า", camera: "front", photoRole: "front" },
      { id: "back", label: "ด้านหลัง", camera: "back", photoRole: "back" },
      { id: "edge", label: "ขอบและด้านข้าง", camera: "edge", photoRole: "detail" },
      { id: "material", label: "รายละเอียดเนื้อ", camera: "detail", photoRole: "front" },
      { id: "history", label: "ประวัติ", camera: "reset" },
      { id: "cert", label: "ใบรับรอง", camera: "reset" },
    ];
  }
  if (item.artifactType3D === "BANKNOTE" || item.showcaseTheme === "ANTIQUE_BANKNOTE") {
    return [
      { id: "front", label: "ด้านหน้า", camera: "front", photoRole: "front" },
      { id: "back", label: "ด้านหลัง", camera: "back", photoRole: "back" },
      { id: "serial", label: "หมายเลข", camera: "detail", photoRole: "front" },
      { id: "pattern", label: "รายละเอียดลวดลาย", camera: "detail", photoRole: "detail" },
      { id: "paper", label: "สภาพกระดาษ", camera: "edge", photoRole: "back" },
      { id: "history", label: "ประวัติ", camera: "reset" },
    ];
  }
  // Coins (Silver / Bronze / Commemorative)
  return [
    { id: "front", label: "ด้านหน้า", camera: "front", photoRole: "front" },
    { id: "back", label: "ด้านหลัง", camera: "back", photoRole: "back" },
    { id: "edge", label: "ขอบเหรียญ", camera: "edge", photoRole: "detail" },
    { id: "mint", label: "รายละเอียดการผลิต", camera: "detail", photoRole: "front" },
    { id: "history", label: "ประวัติ", camera: "reset" },
    { id: "condition", label: "การประเมินสภาพ", camera: "reset" },
  ];
}

export function ProductInspectionMorph({
  product,
  originRect,
  onCloseComplete,
}: {
  product: ShowcaseProduct;
  originRect: DOMRect | null;
  onCloseComplete: () => void;
}) {
  const theme = COLLECTION_THEMES[product.showcaseTheme] ?? COLLECTION_THEMES.SILVER_COIN;
  const tabs = getInspectionTabs(product);

  const leftPanelRef = useRef<HTMLDivElement>(null);
  const viewerBoxRef = useRef<HTMLDivElement>(null);
  const backBtnRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isClosingRef = useRef(false);

  const [isOpen, setIsOpen] = useState(false);
  const [activeTabId, setActiveTabId] = useState(tabs[0].id);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("front");
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const isAvailable = product.status === "AVAILABLE" && product.stock > 0;
  const frontImg = product.images.find((i) => i.role === "front") ?? product.images[0];
  const backImg = product.images.find((i) => i.role === "back");

  const dialogRef = useRef<HTMLDialogElement>(null);

  // Lock body scroll while morph inspector is open + focus Back control for WCAG keyboard flow
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    backBtnRef.current?.focus({ preventScroll: true });
    return () => {
      dialog?.close();
      document.body.style.overflow = prevOverflow;
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // FLIP Opening Animation: measure final Left Panel rect, invert back to originRect, play smoothly!
  useLayoutEffect(() => {
    const panelEl = leftPanelRef.current;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!panelEl || !originRect || prefersReduced) {
      setIsOpen(true);
      return;
    }

    const finalRect = panelEl.getBoundingClientRect();
    const dx = originRect.left - finalRect.left;
    const dy = originRect.top - finalRect.top;
    const sx = originRect.width / Math.max(finalRect.width, 1);
    const sy = originRect.height / Math.max(finalRect.height, 1);

    panelEl.style.transition = "none";
    panelEl.style.transformOrigin = "top left";
    panelEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
    panelEl.style.borderRadius = "10px";

    // Force layout flush
    panelEl.getBoundingClientRect();

    requestAnimationFrame(() => {
      panelEl.style.transition =
        "transform 660ms cubic-bezier(0.65, 0, 0.35, 1), border-radius 660ms cubic-bezier(0.65, 0, 0.35, 1)";
      panelEl.style.transform = "translate3d(0, 0, 0) scale(1, 1)";
      panelEl.style.borderRadius = "0px";
      setIsOpen(true);
    });
  }, [originRect]);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    setIsOpen(false);

    const panelEl = leftPanelRef.current;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!panelEl || !originRect || prefersReduced) {
      onCloseComplete();
      return;
    }

    const finalRect = panelEl.getBoundingClientRect();
    const dx = originRect.left - finalRect.left;
    const dy = originRect.top - finalRect.top;
    const sx = originRect.width / Math.max(finalRect.width, 1);
    const sy = originRect.height / Math.max(finalRect.height, 1);

    panelEl.style.transition =
      "transform 560ms cubic-bezier(0.65, 0, 0.35, 1), border-radius 560ms cubic-bezier(0.65, 0, 0.35, 1)";
    panelEl.style.transformOrigin = "top left";
    panelEl.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`;
    panelEl.style.borderRadius = "10px";

    closeTimerRef.current = setTimeout(() => {
      onCloseComplete();
    }, 570);
  }, [originRect, onCloseComplete]);

  // Escape key closes morph inspector cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose]);

  const handleSelectTab = (t: InspectionTabDef) => {
    setActiveTabId(t.id);
    setCameraPreset(t.camera);
    setCameraTrigger((c) => c + 1);
  };

  // Pick matching real photo for current inspection tab
  const currentTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const tabPhoto =
    currentTab.photoRole === "back" && backImg
      ? backImg
      : currentTab.photoRole === "detail"
        ? product.images.find((i) => i.role === "detail") ?? frontImg
        : frontImg;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => e.preventDefault()}
      aria-modal="true"
      aria-label={`ตรวจสอบวัตถุสะสม: ${product.nameTh}`}
      style={getThemeCssVars(product.showcaseTheme)}
      className="fixed inset-0 w-full h-dvh max-w-none max-h-none m-0 p-0 text-charcoal open:flex flex-col lg:flex-row bg-ivory overflow-y-auto lg:overflow-hidden"
    >
      {/* LEFT PANEL (46% Desktop / Top Stage Mobile) — Morphs directly from Exhibition Panel */}
      <div
        ref={leftPanelRef}
        style={{
          backgroundColor: theme.panel,
          color: theme.text,
        }}
        className="w-full lg:w-[46%] lg:h-full shrink-0 flex flex-col justify-between p-5 sm:p-7 lg:p-8 relative"
      >
        {/* Top Controls inside Morphed Exhibition Panel */}
        <div
          className={`flex items-center justify-between gap-3 transition-opacity duration-400 ${
            isOpen ? "opacity-100 delay-200" : "opacity-0"
          }`}
        >
          <button
            ref={backBtnRef}
            type="button"
            onClick={handleClose}
            style={{
              borderColor: theme.border,
              color: theme.text,
            }}
            className="min-h-[42px] px-3.5 border rounded-[4px] inline-flex items-center gap-2 text-sm font-medium hover:opacity-80 cursor-pointer transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับ<span className="hidden sm:inline">สู่คอลเลกชัน</span></span>
          </button>

          <span
            style={{ color: theme.accent }}
            className="archival-label text-xs font-semibold"
          >
            {product.catalogCode}<span className="hidden sm:inline"> • {theme.labelTh}</span>
          </span>
        </div>

        {/* Central Interactive 3D Specimen Viewer (synced with Inspection Tabs, clean integrated controls) */}
        <div
          ref={viewerBoxRef}
          className={`my-2 flex-1 min-h-[340px] lg:min-h-0 transition-opacity duration-500 ${
            isOpen ? "opacity-100 delay-150" : "opacity-0"
          }`}
        >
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
            cameraPreset={cameraPreset}
            cameraTrigger={cameraTrigger}
            backgroundColor={theme.panel}
            panelTextColor={theme.text}
            panelBorderColor={theme.border}
            showPedestal={false}
            borderless={true}
            allowZoom={true}
            heightClass="h-[360px] sm:h-[430px] lg:h-full"
          />
        </div>

        {/* Bottom Placard inside Left Panel */}
        <div
          style={{ borderColor: theme.border }}
          className={`pt-4 border-t flex flex-wrap items-end justify-between gap-4 transition-all duration-400 ${
            isOpen ? "opacity-100 translate-y-0 delay-250" : "opacity-0 translate-y-3"
          }`}
        >
          <div className="min-w-0">
            <p style={{ color: theme.muted }} className="text-xs">
              {product.eraLabel}
            </p>
            <p className="text-base sm:text-lg font-semibold leading-snug truncate max-w-[380px]">
              {product.nameTh}
            </p>
          </div>
          <p className="font-ui-en text-2xl font-semibold tabular-nums shrink-0">
            {formatThb(product.priceThb)}
          </p>
        </div>
      </div>

      {/* RIGHT PANEL (54% Desktop / Below Mobile) — Inspection Tabs, Verified Facts & Actions */}
      <div
        className={`w-full lg:w-[54%] lg:h-full lg:overflow-y-auto bg-ivory border-t lg:border-t-0 lg:border-l border-border p-6 sm:p-8 lg:p-10 transition-all duration-500 ${
          isOpen ? "opacity-100 translate-x-0 delay-150" : "opacity-0 lg:translate-x-8"
        }`}
      >
        <div className="max-w-2xl space-y-6">
          {/* Header & Availability */}
          <div className="space-y-2 pb-5 border-b border-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="seal-mark" aria-hidden="true" />
                <span className="archival-label text-[11px] font-medium text-seal">
                  {product.categoryNameEn} / {product.categoryNameTh}
                </span>
              </div>
              <span
                className={`font-ui-en text-[11px] uppercase tracking-wider px-2.5 py-1 border ${
                  isAvailable
                    ? "bg-surface text-charcoal border-charcoal"
                    : "bg-charcoal text-ivory border-charcoal"
                }`}
              >
                {PRODUCT_STATUS_LABELS[product.status]}
              </span>
            </div>
            <h2 className="font-heritage-th text-2xl sm:text-[28px] font-semibold text-charcoal leading-snug">
              {product.nameTh}
            </h2>
            <p className="font-editorial italic text-lg text-secondary">
              {product.nameEn}
            </p>
          </div>

          {/* SECTION 13: Product Inspection Tabs (Underline Navigation synced with 3D Camera) */}
          <div>
            <p className="text-xs text-muted mb-2">
              เลือกมุมตรวจสอบ — กล้อง 3 มิติและภาพถ่ายจริงจะเปลี่ยนตามหัวข้อที่เลือก
            </p>
            <div
              role="tablist"
              aria-label="แท็บตรวจสอบรายละเอียดวัตถุ"
              className="flex flex-wrap gap-x-5 gap-y-1 border-b border-border"
            >
              {tabs.map((t) => {
                const active = t.id === activeTabId;
                return (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => handleSelectTab(t)}
                    className={`relative py-3 text-sm transition-colors cursor-pointer ${
                      active
                        ? "text-charcoal font-semibold"
                        : "text-secondary hover:text-charcoal"
                    }`}
                  >
                    {t.label}
                    {active && (
                      <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-seal" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Content Crossfade Region */}
          <div
            key={activeTabId}
            className="min-h-[210px] space-y-4 transition-opacity duration-300"
          >
            {(activeTabId === "front" ||
              activeTabId === "back" ||
              activeTabId === "edge" ||
              activeTabId === "serial" ||
              activeTabId === "pattern" ||
              activeTabId === "paper" ||
              activeTabId === "material" ||
              activeTabId === "mint") && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                {tabPhoto && (
                  <div className="sm:col-span-5 bg-beige border border-border rounded-[3px] overflow-hidden">
                    <img
                      src={tabPhoto.url}
                      alt={tabPhoto.altTh}
                      className="w-full aspect-[4/3] object-cover"
                    />
                    <p className="text-[11px] text-secondary px-3 py-1.5 bg-surface border-t border-border">
                      ภาพถ่ายจริง ({currentTab.label})
                    </p>
                  </div>
                )}

                <div className="sm:col-span-7 space-y-2.5 text-sm">
                  {activeTabId === "front" && (
                    <>
                      <h3 className="font-semibold text-charcoal">
                        รายละเอียดด้านหน้าวัตถุ
                      </h3>
                      <p className="text-secondary leading-relaxed">
                        {product.subtitle || product.conditionNote}
                      </p>
                      <dl className="pt-2 border-t border-border space-y-1.5 text-xs">
                        <Row k="ปีที่สร้าง" v={`${product.yearBE ? `พ.ศ. ${product.yearBE}` : ""} ${product.yearCE ? `/ ค.ศ. ${product.yearCE}` : ""}`} />
                        {product.denomination && <Row k="มูลค่าหน้าเหรียญ/ธนบัตร" v={product.denomination} />}
                        {product.temple && <Row k="วัด / สถานที่จัดสร้าง" v={product.temple} />}
                        {product.moldType && <Row k="พิมพ์ / รุ่น" v={product.moldType} />}
                      </dl>
                    </>
                  )}

                  {activeTabId === "back" && (
                    <>
                      <h3 className="font-semibold text-charcoal">
                        รายละเอียดด้านหลังวัตถุ
                      </h3>
                      <p className="text-secondary leading-relaxed">
                        {backImg
                          ? "บันทึกภาพด้านหลังของวัตถุจริงโดยไม่ผ่านการตกแต่ง เพื่อตรวจสอบลวดลาย จารึก และร่องรอยธรรมชาติ"
                          : "ธนบัตรแบบ 1 พิมพ์ด้านเดียว (Uniface) ด้านหลังเป็นเนื้อกระดาษฝ้ายเปล่าตามรูปแบบดั้งเดิมของรัฐบาลสยาม"}
                      </p>
                      <dl className="pt-2 border-t border-border space-y-1.5 text-xs">
                        <Row k="ผู้ผลิต / โรงกษาปณ์" v={product.makerOrMint} />
                        <Row k="ประเทศ" v={product.country} />
                      </dl>
                    </>
                  )}

                  {(activeTabId === "edge" || activeTabId === "paper") && (
                    <>
                      <h3 className="font-semibold text-charcoal">
                        {activeTabId === "paper"
                          ? "สภาพเนื้อกระดาษและขอบธนบัตร"
                          : "ลักษณะขอบ ความหนา และโครงสร้าง"}
                      </h3>
                      <p className="text-secondary leading-relaxed">
                        {product.conditionNote}
                      </p>
                      <dl className="pt-2 border-t border-border space-y-1.5 text-xs">
                        <Row k="วัสดุ" v={product.material} />
                        <Row k="ขนาด" v={product.dimensions} />
                        {product.weight && <Row k="น้ำหนัก" v={product.weight} />}
                      </dl>
                    </>
                  )}

                  {activeTabId === "serial" && (
                    <>
                      <h3 className="font-semibold text-charcoal">
                        หมายเลขธนบัตรและลายเซ็นบนฉบับจริง
                      </h3>
                      <dl className="space-y-2 text-sm">
                        <Row
                          k="หมายเลขฉบับจริง"
                          v={product.serialNumber || "ไม่มีหมายเลขกำกับ"}
                          accent
                        />
                        {product.signatures && <Row k="ลายเซ็นบนธนบัตร" v={product.signatures} />}
                        <Row k="แบบ / รุ่น" v={product.edition || "-"} />
                      </dl>
                    </>
                  )}

                  {(activeTabId === "mint" ||
                    activeTabId === "pattern" ||
                    activeTabId === "material") && (
                    <>
                      <h3 className="font-semibold text-charcoal">
                        ข้อมูลการผลิตและวัสดุ
                      </h3>
                      <dl className="space-y-1.5 text-xs">
                        <Row k="ผู้ผลิต / โรงกษาปณ์" v={product.makerOrMint} />
                        <Row k="วัสดุ" v={product.material} />
                        <Row k="ขนาด" v={product.dimensions} />
                        {product.weight && <Row k="น้ำหนัก" v={product.weight} />}
                        {product.edition && <Row k="รุ่น" v={product.edition} />}
                        {product.consecrator && <Row k="ผู้จัดสร้าง/ปลุกเสก" v={product.consecrator} />}
                      </dl>
                    </>
                  )}
                </div>
              </div>
            )}

            {activeTabId === "history" && (
              <div className="space-y-3 text-sm">
                <h3 className="font-semibold text-charcoal">ประวัติความเป็นมาที่ตรวจสอบได้</h3>
                <p className="text-secondary leading-relaxed whitespace-pre-line">
                  {product.history}
                </p>
                <div className="pt-3 border-t border-border">
                  <p className="text-xs font-semibold text-charcoal mb-1">บันทึกแหล่งที่มา</p>
                  <p className="text-xs text-secondary leading-relaxed">
                    {product.provenanceNote}
                  </p>
                </div>
              </div>
            )}

            {(activeTabId === "condition" || activeTabId === "cert") && (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-charcoal">
                    การประเมินสภาพและสถานะใบรับรอง
                  </h3>
                  <span className="text-xs px-2.5 py-1 bg-beige border border-border rounded-[3px] font-medium">
                    {CONDITION_LABELS[product.conditionGrade].th}
                  </span>
                </div>
                <p className="text-secondary leading-relaxed">{product.conditionNote}</p>
                <div className="p-4 bg-surface border border-border rounded-[4px] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-charcoal">
                    <FileCheck2 className="w-4 h-4 text-brass-dark" />
                    <span>
                      {AUTHENTICITY_LABELS[product.authenticityStatus] ||
                        product.authenticityStatus}
                    </span>
                  </div>
                  {product.certificates.length > 0 ? (
                    product.certificates.map((c) => (
                      <p key={c.id} className="text-xs text-secondary">
                        • {c.issuerName} เลขที่ <strong>{c.certificateNo}</strong> ({c.gradeOrVerdict})
                      </p>
                    ))
                  ) : (
                    <p className="text-xs text-secondary">
                      ยังไม่มีใบรับรองจากสถาบันภายนอกแนบ หอสะสมแสดงสถานะตามข้อเท็จจริง
                      และเปิดโอกาสให้ผู้ซื้อตรวจสอบภาพถ่ายความละเอียดสูงหรือนัดชมวัตถุจริงก่อนรับมอบ
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Purchase & Action Bar */}
          <div className="pt-5 border-t border-border space-y-3">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <p className="text-xs text-muted">ราคาสะสม</p>
                <p className="font-ui-en text-3xl font-semibold text-charcoal tabular-nums">
                  {formatThb(product.priceThb)}
                </p>
              </div>
              <p className="text-xs text-secondary">
                {isAvailable
                  ? `คงเหลือ ${product.stock} ชิ้น`
                  : "วัตถุชิ้นนี้ไม่ว่างให้จอง"}
              </p>
            </div>

            <ShopContact code={product.catalogCode}/>
            <div className="flex">
              <Link
                href={`/items/${product.slug}`}
                className="text-xs font-medium text-charcoal underline underline-offset-4 decoration-brass inline-flex items-center gap-1 ml-auto py-2"
              >
                <span>เปิดหน้าข้อมูลและซูมขยายเต็มหน้า</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

    </dialog>
  );
}

function Row({
  k,
  v,
  accent = false,
}: {
  k: string;
  v: string;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted shrink-0">{k}</dt>
      <dd
        className={`text-right ${
          accent ? "font-semibold text-brass-dark" : "text-charcoal font-medium"
        }`}
      >
        {v}
      </dd>
    </div>
  );
}
