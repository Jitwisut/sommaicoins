"use client";
import { ShopContact } from "@/components/ShopContact";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Box,
  Play,
  Pause,
  Image as ImageIcon,
} from "lucide-react";
import { COLLECTION_THEMES, getThemeCssVars } from "@/lib/collection-themes";
import { MuseumSpecimenViewer } from "@/components/three/MuseumSpecimenViewer";
import {
  ProductInspectionMorph,
  type ShowcaseProduct,
} from "@/components/home/ProductInspectionMorph";
import { formatThb, PRODUCT_STATUS_LABELS } from "@/lib/format";

export function HeritageShowcase({ items }: { items: ShowcaseProduct[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [live3DOnStage, setLive3DOnStage] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [failedImages, setFailedImages] = useState<string[]>([]);

  // Morphing inspection state
  const [inspectOpen, setInspectOpen] = useState(false);
  const [morphOriginRect, setMorphOriginRect] = useState<DOMRect | null>(null);

  // Direct drag/swipe tracking
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const isDragging = useRef(false);
  const dragged = useRef(false);
  const dragStartX = useRef<number | null>(null);
  const dragStartY = useRef<number | null>(null);
  const dragLockedAxis = useRef<"x" | "y" | null>(null);

  const wheelCooldownRef = useRef(0);

  const panelRef = useRef<HTMLDivElement>(null);

  const count = items.length;
  const activeItem = items[activeIndex] ?? items[0];
  const theme =
    COLLECTION_THEMES[activeItem?.showcaseTheme ?? "SILVER_COIN"] ??
    COLLECTION_THEMES.SILVER_COIN;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);

    const sync = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const transitionToIndex = useCallback(
    (target: number) => {
      if (count < 2) return;
      setLive3DOnStage(false);
      setActiveIndex(((target % count) + count) % count);
    },
    [count],
  );

  const handleNext = useCallback(() => {
    setAutoplay(false);
    transitionToIndex(activeIndex + 1);
  }, [activeIndex, transitionToIndex]);

  const handlePrev = useCallback(() => {
    setAutoplay(false);
    transitionToIndex(activeIndex - 1);
  }, [activeIndex, transitionToIndex]);

  useEffect(() => {
    if (!autoplay || inspectOpen || reducedMotion || live3DOnStage) return;
    const onVis = () => {
      if (document.hidden) setAutoplay(false);
    };
    document.addEventListener("visibilitychange", onVis);
    const id = setInterval(() => {
      transitionToIndex(activeIndex + 1);
    }, 8000);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [
    autoplay,
    inspectOpen,
    reducedMotion,
    live3DOnStage,
    activeIndex,
    transitionToIndex,
  ]);

  const handleWheel = (e: React.WheelEvent) => {
    if (inspectOpen || live3DOnStage) return;
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absX > absY * 1.45 && absX > 28) {
      const now = Date.now();
      if (now - wheelCooldownRef.current < 650) return;
      wheelCooldownRef.current = now;
      setAutoplay(false);
      if (e.deltaX > 0) transitionToIndex(activeIndex + 1);
      else transitionToIndex(activeIndex - 1);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (live3DOnStage || inspectOpen) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, a") && !target.closest("[data-photo]")) return;
    (target.closest("[data-photo]") ?? e.currentTarget).setPointerCapture(
      e.pointerId,
    );
    dragged.current = false;
    dragStartX.current = e.clientX;
    dragStartY.current = e.clientY;
    dragLockedAxis.current = null;
    isDragging.current = true;
    setAutoplay(false);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (
      !isDragging.current ||
      dragStartX.current === null ||
      dragStartY.current === null
    )
      return;
    const dx = e.clientX - dragStartX.current;
    const dy = e.clientY - dragStartY.current;
    if (!dragLockedAxis.current && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      dragged.current = true;
      dragLockedAxis.current = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }
    if (dragLockedAxis.current === "x") {
      setDragOffsetPx(Math.max(-200, Math.min(200, dx * 0.72)));
    }
  };

  const endDrag = (event: React.PointerEvent) => {
    if (!isDragging.current) return;
    const offset = event.type === "pointercancel" ? 0 : dragOffsetPx;
    isDragging.current = false;
    setDragOffsetPx(0);
    dragStartX.current = null;
    dragStartY.current = null;
    dragLockedAxis.current = null;

    if (offset < -55) transitionToIndex(activeIndex + 1);
    else if (offset > 55) transitionToIndex(activeIndex - 1);
  };

  const openInspectionMorph = () => {
    setAutoplay(false);
    setLive3DOnStage(false);
    const rect = panelRef.current?.getBoundingClientRect() ?? null;
    setMorphOriginRect(rect);
    setInspectOpen(true);
  };

  if (!activeItem) return null;

  const available = activeItem.status === "AVAILABLE" && activeItem.stock > 0;
  const photo = [activeItem.showcaseCutoutUrl, activeItem.images[0]?.url].find(
    (url) => url && !failedImages.includes(url),
  );
  const number = (n: number) => String(n).padStart(2, "0");

  return (
    <section
      aria-label="วัตถุสะสมแนะนำ"
      style={getThemeCssVars(activeItem.showcaseTheme)}
      onWheel={handleWheel}
      onKeyDown={(event) => {
        if (inspectOpen || live3DOnStage) return;
        if (event.key === "ArrowRight") handleNext();
        else if (event.key === "ArrowLeft") handlePrev();
        else return;
        event.preventDefault();
      }}
      className="border-b border-border"
    >
      <div className="grid lg:grid-cols-[53%_47%]">
        <div
          ref={panelRef}
          className="relative select-none overflow-hidden flex flex-col justify-between px-5 sm:px-10 py-4 sm:py-7 transition-colors duration-500"
          style={{
            backgroundColor: theme.panel,
            color: theme.text,
            touchAction: live3DOnStage ? "auto" : "pan-y pinch-zoom",
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-ui-en text-xs tracking-widest">
              {activeItem.catalogCode}
            </span>
            <button
              type="button"
              onClick={() => {
                setAutoplay(false);
                setLive3DOnStage(!live3DOnStage);
              }}
              className="inline-flex items-center gap-2 text-sm border-b border-current/50 h-10 cursor-pointer"
            >
              {live3DOnStage ? (
                <>
                  <ImageIcon size={16} /> ภาพถ่าย
                </>
              ) : (
                <>
                  <Box size={16} /> ดูแบบ 3D
                </>
              )}
            </button>
          </div>
          <div
            key={activeItem.id}

            className="specimen-print relative h-[clamp(215px,59vw,355px)] lg:h-[clamp(370px,33vw,550px)] my-3 lg:my-8"
            style={{ transform: `translateX(${dragOffsetPx}px)` }}
          >
            {live3DOnStage ? (
              <MuseumSpecimenViewer
                artifactType={activeItem.artifactType3D}
                textureFrontUrl={activeItem.textureFrontUrl}
                textureBackUrl={activeItem.textureBackUrl}
                textureFrontBump={activeItem.textureFrontBump}
                textureBackBump={activeItem.textureBackBump}
                modelGlbUrl={activeItem.modelGlbUrl}
                fallbackFrontUrl={
                  activeItem.images[0]?.url || activeItem.showcaseCutoutUrl
                }
                fallbackBackUrl={
                  activeItem.images.find((i) => i.role === "back")?.url || null
                }
                titleTh={activeItem.nameTh}
                isPhotoMapped={activeItem.is3DPhotoMapped}
                backgroundColor={theme.panel}
                showPedestal={false}
                showCameraBar={false}
                borderless={true}
                allowZoom={false}
                heightClass="h-full"
              />
            ) : photo ? (
              <button
                data-photo
                type="button"
                className="block w-full h-full cursor-zoom-in px-2"
                aria-label="ขยายภาพและดูรายละเอียด"
                onClick={(e) => {
                  if (!dragged.current || e.detail === 0) openInspectionMorph();
                }}
              >
                <img
                  src={photo}
                  alt={activeItem.nameTh}
                  draggable={false}
                  fetchPriority="high"
                  onError={() => setFailedImages((prev) => [...prev, photo])}
                  className="block w-full h-full object-contain drop-shadow-[0_16px_16px_rgba(0,0,0,0.32)]"
                  style={{
                    transform: `translateY(${activeItem.showcaseOffsetY || 0}px) scale(${Math.min(1.1, Math.max(0.85, activeItem.showcaseScale || 1))})`,
                  }}
                />
              </button>
            ) : (
              <p className="grid place-items-center h-full">ยังไม่มีภาพถ่าย</p>
            )}
          </div>
          {count > 1 && (
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                className="specimen-control"
                aria-label="รายการก่อนหน้า"
                onClick={handlePrev}
              >
                <ChevronLeft size={21} />
              </button>
              <span className="font-ui-en text-xs">
                {number(activeIndex + 1)} / {number(count)}
              </span>
              <div className="flex flex-1">
                {items.map((item, index) => (
                  <button
                    key={item.id}
                    aria-label={item.nameTh}
                    aria-current={index === activeIndex}
                    onClick={() => {
                      setAutoplay(false);
                      transitionToIndex(index);
                    }}
                    className="flex-1 h-11 flex items-center cursor-pointer"
                  >
                    <span
                      className={
                        index === activeIndex
                          ? "w-full h-[2px] bg-current"
                          : "w-full h-px bg-current/30"
                      }
                    />
                  </button>
                ))}
              </div>
              {!reducedMotion && !live3DOnStage && (
                <button
                  className="specimen-control"
                  aria-label={autoplay ? "หยุดเลื่อน" : "เลื่อนอัตโนมัติ"}
                  onClick={() => setAutoplay(!autoplay)}
                >
                  {autoplay ? <Pause size={16} /> : <Play size={16} />}
                </button>
              )}
              <button
                className="specimen-control"
                aria-label="รายการถัดไป"
                onClick={handleNext}
              >
                <ChevronRight size={21} />
              </button>
            </div>
          )}
        </div>
        <div className="self-center px-5 sm:px-12 lg:px-[5vw] py-7 sm:py-12 min-w-0">
          <div className="max-w-xl mx-auto lg:mx-0" aria-live="polite">
            <div className="flex items-center gap-3 text-seal text-sm font-medium">
              <span className="w-8 h-px bg-seal" />
              {activeItem.showcaseHeadlineTh}
              {activeItem.showcaseSubwordTh}
              <span className="font-editorial italic hidden sm:inline">
                {activeItem.showcaseHeadlineEn} {activeItem.showcaseSubwordEn}
              </span>
            </div>
            <h1 className="font-heritage-th font-medium text-[clamp(1.7rem,3vw,3.45rem)] leading-[1.36] mt-4 [overflow-wrap:anywhere]">
              {activeItem.nameTh.split(" ").map((word, index) => (
                <React.Fragment key={index}>
                  {index > 0 && " "}
                  <span className="inline-block max-w-full">{word}</span>
                </React.Fragment>
              ))}
            </h1>
            <p className="text-secondary mt-3 text-sm sm:text-base">
              {activeItem.country}
              {activeItem.yearBE && ` · พ.ศ. ${activeItem.yearBE}`}
              {activeItem.yearCE && ` / ค.ศ. ${activeItem.yearCE}`}
            </p>
            <p className="hidden sm:block text-secondary leading-relaxed mt-6 max-w-lg">
              {activeItem.conditionNote}
            </p>
            <div className="border-t border-border mt-6 sm:mt-9 pt-4 flex items-center justify-between gap-3">
              <strong className="font-editorial text-3xl font-semibold">
                {formatThb(activeItem.priceThb)}
              </strong>
              <span className="text-sm text-muted">
                {!available && activeItem.status === "AVAILABLE"
                  ? "สินค้าหมด"
                  : PRODUCT_STATUS_LABELS[activeItem.status]}
              </span>
            </div>
            <div className="flex flex-wrap gap-3 mt-5">
              <button
                className="btn-brass flex-auto px-3"
                onClick={openInspectionMorph}
              >
                ดูรายละเอียด
              </button>
              <ShopContact compact/>
            </div>
          </div>
        </div>
      </div>
      {inspectOpen && (
        <ProductInspectionMorph
          product={activeItem}
          originRect={morphOriginRect}
          onCloseComplete={() => setInspectOpen(false)}
        />
      )}
    </section>
  );
}
