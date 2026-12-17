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
  const count = items.length;
  const [position, setPosition] = useState(0);
  const indexAt = (n: number) => ((n % count) + count) % count;
  const activeIndex = indexAt(position);
  const activeItem = items[activeIndex];
  const [live3DOnStage, setLive3DOnStage] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [morphOriginRect, setMorphOriginRect] = useState<DOMRect | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    start: number;
    stride: number;
    axis: "x" | "y" | null;
  } | null>(null);
  const moved = useRef(false);
  const wheel = useRef({ time: 0, total: 0, locked: false });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setAutoplay(false);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const step = useCallback(
    (delta: number) => {
      if (count < 2 || drag.current) return;
      setAutoplay(false);
      setLive3DOnStage(false);
      setPosition((n) => n + delta);
    },
    [count],
  );

  useEffect(() => {
    if (!autoplay || count < 2 || reducedMotion || inspectOpen || live3DOnStage)
      return;
    const stop = () => {
      if (document.hidden) setAutoplay(false);
    };
    document.addEventListener("visibilitychange", stop);
    const id = window.setInterval(() => setPosition((n) => n + 1), 8000);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", stop);
    };
  }, [autoplay, count, reducedMotion, inspectOpen, live3DOnStage]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0 || live3DOnStage || inspectOpen) return;
    moved.current = false;
    const target = e.target as Element;
    if (count < 2 || target.closest("a,button:not([data-photo])")) return;
    const stride =
      e.currentTarget.querySelector<HTMLElement>("[data-stride]")
        ?.offsetWidth || 320;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: e.timeStamp,
      stride,
      axis: null,
    };
    (target.closest("[data-photo]") || e.currentTarget).setPointerCapture(
      e.pointerId,
    );
    setAutoplay(false);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x,
      dy = e.clientY - d.y;
    if (!d.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 6) {
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      moved.current = true;
    }
    if (d.axis !== "x") return;
    e.currentTarget.dataset.dragging = "true";
    e.currentTarget.style.setProperty(
      "--drag",
      String(Math.max(-1, Math.min(1, dx / d.stride))),
    );
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    e.currentTarget.style.removeProperty("--drag");
    if (e.type !== "pointerup" || d.axis !== "x") return;
    const dx = e.clientX - d.x;
    const speed = Math.abs(dx) / Math.max(1, e.timeStamp - d.start);
    if (
      Math.abs(dx) > Math.min(75, d.stride * 0.22) ||
      (Math.abs(dx) > 20 && speed > 0.42)
    )
      step(dx < 0 ? 1 : -1);
  };
  const openInspectionMorph = () => {
    setAutoplay(false);
    setLive3DOnStage(false);
    setMorphOriginRect(panelRef.current?.getBoundingClientRect() ?? null);
    setInspectOpen(true);
  };
  if (!activeItem) return null;
  const theme =
    COLLECTION_THEMES[activeItem.showcaseTheme] ??
    COLLECTION_THEMES.SILVER_COIN;
  const number = (n: number) => String(n).padStart(2, "0");
  const offsets = count === 1 ? [0] : [-3, -2, -1, 0, 1, 2, 3];
  return (
    <section
      className="cabinet"
      aria-label="วัตถุสะสมแนะนำ"
      aria-roledescription="สไลด์"
      style={getThemeCssVars(activeItem.showcaseTheme)}
      onKeyDown={(e) => {
        if (inspectOpen || live3DOnStage || e.altKey || e.ctrlKey || e.metaKey)
          return;
        if (e.key === "ArrowRight") step(1);
        else if (e.key === "ArrowLeft") step(-1);
        else return;
        e.preventDefault();
      }}
    >
      <div className="cabinet-heading">
        <span className="seal-mark" />
        <span>คัดจากหอสะสม</span>
        <span className="cabinet-line" />
        <span className="font-editorial italic">Rattanakal Archive</span>
      </div>
      <div
        className="cabinet-stage"
        data-live={live3DOnStage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onWheel={(e) => {
          if (
            live3DOnStage ||
            e.ctrlKey ||
            Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.25
          )
            return;
          const w = wheel.current;
          if (e.timeStamp - w.time > 170) {
            w.total = 0;
            w.locked = false;
          }
          w.time = e.timeStamp;
          w.total += e.deltaX * (e.deltaMode === 1 ? 16 : 1);
          if (!w.locked && Math.abs(w.total) > 38) {
            w.locked = true;
            step(Math.sign(w.total));
          }
        }}
      >
        <span data-stride aria-hidden="true" />
        <div ref={panelRef} className="cabinet-panel">
          <div className="cabinet-top">
            <div>
              <p
                className="font-ui-en text-xs tracking-wider"
                style={{ color: theme.accent }}
              >
                {activeItem.catalogCode}
              </p>
              <p className="text-xs mt-1">
                {activeItem.country}
                {activeItem.yearBE ? ` · พ.ศ. ${activeItem.yearBE}` : ""}
              </p>
            </div>
            {(activeItem.modelGlbUrl || activeItem.textureFrontUrl) && (
              <button
                type="button"
                className="cabinet-view"
                aria-pressed={live3DOnStage}
                onClick={() => {
                  setAutoplay(false);
                  setLive3DOnStage((v) => !v);
                }}
              >
                {live3DOnStage ? (
                  <>
                    <ImageIcon size={15} />
                    ภาพถ่าย
                  </>
                ) : (
                  <>
                    <Box size={15} />
                    ดูแบบ 3D
                  </>
                )}
              </button>
            )}
          </div>
          <div className="cabinet-window">
            {live3DOnStage && (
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
            )}
          </div>
          <div className="cabinet-caption">
            <div
              aria-live={autoplay ? "off" : "polite"}
              aria-atomic="true"
              className="cabinet-description"
            >
              <h2
                key={activeItem.id}
                className="cabinet-copy font-heritage-th font-medium"
                title={activeItem.nameTh}
              >
                {activeItem.nameTh}
              </h2>
              <div className="flex justify-between items-center gap-2 mt-2">
                <span className="text-xs" style={{ color: theme.muted }}>
                  {activeItem.stock < 1 && activeItem.status === "AVAILABLE"
                    ? "สินค้าหมด"
                    : PRODUCT_STATUS_LABELS[activeItem.status]}
                </span>
                <strong className="font-editorial text-2xl font-medium">
                  {formatThb(activeItem.priceThb)}
                </strong>
              </div>
            </div>
            <div className="cabinet-actions">
              <button type="button" onClick={openInspectionMorph}>
                ดูรายละเอียด
              </button>
              <ShopContact compact />
            </div>
          </div>
        </div>
        <div className="cabinet-rail">
          {offsets.map((offset) => {
            const slot = position + offset;
            const item = items[indexAt(slot)];
            const photo = [item.showcaseCutoutUrl, item.images[0]?.url].find(
              (url) => url && !failedImages.includes(url),
            );
            const center = offset === 0;
            if (center && live3DOnStage) return null;
            return (
              <button
                type="button"
                key={slot}
                data-photo
                data-offset={offset}
                className="cabinet-object"
                tabIndex={center ? 0 : -1}
                aria-hidden={!center}
                aria-label={center ? "ขยายภาพและดูรายละเอียด" : item.nameTh}
                style={{ "--slot": offset } as React.CSSProperties}
                onClick={(e) => {
                  if (e.detail && moved.current && !live3DOnStage) return;
                  if (center) openInspectionMorph();
                  else step(offset);
                }}
              >
                {photo ? (
                  <img
                    src={photo}
                    alt={item.nameTh}
                    draggable={false}
                    fetchPriority={center ? "high" : "auto"}
                    onError={() =>
                      setFailedImages((prev) =>
                        prev.includes(photo) ? prev : [...prev, photo],
                      )
                    }
                    style={{
                      transform: `translateY(${Math.max(-20, Math.min(20, item.showcaseOffsetY || 0))}px) scale(${Math.min(1.08, Math.max(0.85, item.showcaseScale || 1))})`,
                    }}
                  />
                ) : (
                  <span>{center ? "ยังไม่มีภาพถ่าย" : item.catalogCode}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="cabinet-footer">
        <div key={activeItem.id} className="cabinet-copy">
          <p className="font-editorial text-seal italic">
            {activeItem.showcaseHeadlineEn} — {activeItem.showcaseSubwordEn}
          </p>
          <h1 className="font-heritage-th">
            {activeItem.showcaseHeadlineTh}
            <em> {activeItem.showcaseSubwordTh}</em>
          </h1>
        </div>
        {count > 1 && (
          <div className="cabinet-controls">
            <span className="font-ui-en text-sm">
              {number(activeIndex + 1)}{" "}
              <span className="text-muted">/ {number(count)}</span>
            </span>
            <div className="flex flex-1">
              {items.map((item, i) => (
                <button
                  key={item.id}
                  className="cabinet-tick"
                  aria-current={activeIndex === i}
                  aria-label={item.nameTh}
                  onClick={() => {
                    const delta = i - activeIndex;
                    step(
                      Math.abs(delta) > count / 2
                        ? delta - Math.sign(delta) * count
                        : delta,
                    );
                  }}
                />
              ))}
            </div>
            {!reducedMotion && !live3DOnStage && (
              <button
                className="specimen-control"
                aria-label={autoplay ? "หยุดเลื่อน" : "เลื่อนอัตโนมัติ"}
                onClick={() => setAutoplay((v) => !v)}
              >
                {autoplay ? <Pause size={15} /> : <Play size={15} />}
              </button>
            )}
            <button
              className="specimen-control"
              aria-label="รายการก่อนหน้า"
              onClick={() => step(-1)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              className="specimen-control"
              aria-label="รายการถัดไป"
              onClick={() => step(1)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        )}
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
