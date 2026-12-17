"use client";

import React, { useState, useEffect, useRef, Component } from "react";
import dynamic from "next/dynamic";
import {
  Pause,
  Play,
  Image as ImageIcon,
  Box,
  Maximize2,
  X,
  RotateCcw,
} from "lucide-react";
import type { Specimen3DProps, CameraPreset } from "./MuseumSpecimenCanvas";

const MuseumSpecimenCanvas = dynamic(() => import("./MuseumSpecimenCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-secondary">
      <div className="w-8 h-8 border border-brass animate-spin rounded-[2px]" />
      <p className="text-xs">กำลังจัดเตรียมมุมมอง 3 มิติ...</p>
    </div>
  ),
});

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

interface ViewerProps extends Specimen3DProps {
  fallbackFrontUrl: string;
  fallbackBackUrl?: string | null;
  titleTh: string;
  isPhotoMapped?: boolean;
  heightClass?: string;
  showCameraBar?: boolean;
  borderless?: boolean;
  panelTextColor?: string;
  panelBorderColor?: string;
}

export function MuseumSpecimenViewer({
  artifactType,
  textureFrontUrl,
  textureBackUrl,
  textureFrontBump,
  textureBackBump,
  modelGlbUrl,
  fallbackFrontUrl,
  fallbackBackUrl,
  titleTh,
  isPhotoMapped = true,
  cameraPreset: externalPreset,
  cameraTrigger: externalTrigger = 0,
  backgroundColor = "#E6E0D3",
  showPedestal = true,
  scrollProgress = 0,
  allowZoom = true,
  heightClass = "h-[420px] sm:h-[500px] lg:h-[560px]",
  showCameraBar = true,
  borderless = false,
  panelTextColor = "#22231F",
  panelBorderColor = "#D1CCC1",
}: ViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"3d" | "2d">("3d");
  const [autoRotate, setAutoRotate] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [staticSide, setStaticSide] = useState<"front" | "back">("front");
  const [webglReady, setWebglReady] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const [preset, setPreset] = useState<CameraPreset>(externalPreset || "front");
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    if (externalPreset) {
      setPreset(externalPreset);
      setTrigger((t) => t + 1);
      if (externalPreset !== "reset") {
        setAutoRotate(false);
      }
    }
  }, [externalPreset, externalTrigger]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    if (mq.matches) setAutoRotate(false);

    try {
      const testCanvas = document.createElement("canvas");
      const gl = testCanvas.getContext("webgl2") || testCanvas.getContext("webgl");
      if (!gl) {
        setWebglReady(false);
        setMode("2d");
      }
      if (
        typeof navigator.hardwareConcurrency === "number" &&
        navigator.hardwareConcurrency <= 2
      ) {
        setMode("2d");
      }
    } catch {
      setWebglReady(false);
      setMode("2d");
    }

    const onVisibility = () => setIsPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    let observer: IntersectionObserver | null = null;
    if (containerRef.current && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => setIsPaused(document.hidden || !entry.isIntersecting),
        { threshold: 0.05 }
      );
      observer.observe(containerRef.current);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer?.disconnect();
    };
  }, []);

  const canRender3D =
    webglReady &&
    artifactType !== "NONE" &&
    (artifactType === "GLB_MODEL" ? Boolean(modelGlbUrl) : Boolean(textureFrontUrl));

  const chooseAngle = (next: CameraPreset) => {
    setPreset(next);
    setTrigger((t) => t + 1);
    setAutoRotate(next === "reset" && !reducedMotion);
  };

  const staticFallback = (
    <div
      style={{ backgroundColor }}
      className="w-full h-full flex flex-col items-center justify-center p-5 relative"
    >
      <img
        src={staticSide === "back" && fallbackBackUrl ? fallbackBackUrl : fallbackFrontUrl}
        alt={`${titleTh} — ภาพถ่ายจริง`}
        className="max-h-[82%] max-w-[88%] object-contain rounded-[3px] border border-border"
      />
      {fallbackBackUrl && (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStaticSide("front")}
            className={`px-3 py-1.5 text-xs rounded-[4px] border cursor-pointer ${
              staticSide === "front"
                ? "bg-charcoal text-ivory border-charcoal"
                : "bg-ivory text-charcoal border-border"
            }`}
          >
            ด้านหน้าจริง
          </button>
          <button
            type="button"
            onClick={() => setStaticSide("back")}
            className={`px-3 py-1.5 text-xs rounded-[4px] border cursor-pointer ${
              staticSide === "back"
                ? "bg-charcoal text-ivory border-charcoal"
                : "bg-ivory text-charcoal border-border"
            }`}
          >
            ด้านหลังจริง
          </button>
        </div>
      )}
    </div>
  );

  const canvasNode =
    mode === "3d" && canRender3D ? (
      <WebGLErrorBoundary fallback={staticFallback}>
        <MuseumSpecimenCanvas
          artifactType={artifactType}
          textureFrontUrl={textureFrontUrl}
          textureBackUrl={textureBackUrl}
          textureFrontBump={textureFrontBump}
          textureBackBump={textureBackBump}
          modelGlbUrl={modelGlbUrl}
          cameraPreset={preset}
          cameraTrigger={trigger}
          backgroundColor={backgroundColor}
          showPedestal={showPedestal}
          scrollProgress={scrollProgress}
          allowZoom={allowZoom}
          autoRotate={autoRotate}
          reducedMotion={reducedMotion}
          isPaused={isPaused && !fullscreen}
        />
      </WebGLErrorBoundary>
    ) : (
      staticFallback
    );

  return (
    <>
      <div
        ref={containerRef}
        style={{ backgroundColor }}
        className={`relative w-full ${heightClass} ${
          borderless ? "" : "border border-border rounded-[6px]"
        } flex flex-col overflow-hidden`}
      >
        {/* Pure, Unobstructed 3D Vitrine Canvas */}
        <div className="relative flex-1 min-h-0 w-full">{canvasNode}</div>

        {/* Single Unified Architectural Control Bar below canvas (Zero floating overlay clutter!) */}
        {showCameraBar && (
          <div
            style={{
              borderColor: borderless ? panelBorderColor : "#D1CCC1",
              color: borderless ? panelTextColor : "#22231F",
            }}
            className={`px-3 py-2.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs ${
              borderless ? "" : "bg-surface"
            }`}
          >
            {/* Angle Presets */}
            <div className="flex flex-wrap items-center gap-1">
              {mode === "3d" && canRender3D ? (
                (
                  [
                    ["front", "ด้านหน้า"],
                    ["back", "ด้านหลัง"],
                    ["edge", "มุมขอบ"],
                    ["reset", "รีเซ็ต"],
                  ] as Array<[CameraPreset, string]>
                ).map(([angle, label]) => {
                  const isActive = preset === angle && angle !== "reset";
                  return (
                    <button
                      key={angle}
                      type="button"
                      onClick={() => chooseAngle(angle)}
                      style={
                        isActive
                          ? {
                              backgroundColor: borderless ? panelTextColor : "#22231F",
                              color: borderless ? backgroundColor : "#F3F0E8",
                              borderColor: borderless ? panelTextColor : "#22231F",
                            }
                          : {
                              borderColor: borderless ? panelBorderColor : "#D1CCC1",
                              color: borderless ? panelTextColor : "#22231F",
                            }
                      }
                      className="h-8 px-2.5 text-[11px] font-medium rounded-[4px] border inline-flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-80"
                    >
                      {angle === "reset" && <RotateCcw className="w-3 h-3" />}
                      {label}
                    </button>
                  );
                })
              ) : (
                <span className="text-[11px] opacity-80">ภาพถ่ายความละเอียดสูงจากวัตถุจริง</span>
              )}
            </div>

            {/* Utility Controls: Auto-rotate, 3D/Photo switch, Fullscreen */}
            <div className="flex items-center gap-1.5">
              {mode === "3d" && canRender3D && (
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  aria-label={autoRotate ? "หยุดหมุนอัตโนมัติ" : "เริ่มหมุนอัตโนมัติ"}
                  style={{
                    borderColor: borderless ? panelBorderColor : "#D1CCC1",
                    color: borderless ? panelTextColor : "#22231F",
                  }}
                  className="h-8 w-8 border rounded-[4px] inline-flex items-center justify-center cursor-pointer hover:opacity-80"
                >
                  {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              )}

              {canRender3D && (
                <button
                  type="button"
                  onClick={() => setMode((m) => (m === "3d" ? "2d" : "3d"))}
                  style={{
                    borderColor: borderless ? panelBorderColor : "#D1CCC1",
                    color: borderless ? panelTextColor : "#22231F",
                  }}
                  className="h-8 px-2.5 border rounded-[4px] inline-flex items-center gap-1.5 text-[11px] font-medium cursor-pointer hover:opacity-80"
                >
                  {mode === "3d" ? (
                    <>
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>ภาพถ่ายจริง</span>
                    </>
                  ) : (
                    <>
                      <Box className="w-3.5 h-3.5" />
                      <span>ชม 3D</span>
                    </>
                  )}
                </button>
              )}

              {mode === "3d" && canRender3D && (
                <button
                  type="button"
                  onClick={() => setFullscreen(true)}
                  aria-label="เปิด 3D เต็มหน้าจอ"
                  style={{
                    borderColor: borderless ? panelBorderColor : "#D1CCC1",
                    color: borderless ? panelTextColor : "#22231F",
                  }}
                  className="h-8 w-8 border rounded-[4px] inline-flex items-center justify-center cursor-pointer hover:opacity-80"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Quiet Transparency Disclosure Line */}
        {showCameraBar && (
          <div
            style={{ color: borderless ? panelTextColor : "#5C5D55" }}
            className="px-3 pb-2 text-[10px] opacity-75 flex items-center justify-between gap-2"
          >
            <span>ลากหมุน 360° • เลื่อนล้อเมาส์เพื่อซูม</span>
            <span>
              {artifactType === "GLB_MODEL" && modelGlbUrl
                ? "โมเดลสแกน 3 มิติจริง"
                : isPhotoMapped
                  ? "มุมมอง 3 มิติจากภาพถ่ายจริง"
                  : "ภาพถ่ายวัตถุจริง"}
            </span>
          </div>
        )}
      </div>

      {/* Fullscreen 3D Inspection Modal */}
      {fullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`ตรวจชม 3 มิติเต็มจอ: ${titleTh}`}
          className="fixed inset-0 z-50 bg-charcoal p-4 sm:p-6 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between text-ivory">
            <div>
              <p className="text-sm font-semibold">{titleTh}</p>
              <p className="text-xs text-[#C6C2B7]">
                ลากเพื่อหมุน 360° • ซูมเข้าออกได้ • เลือกมุมกล้องด้านล่าง
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFullscreen(false)}
              aria-label="ปิดโหมดเต็มจอ"
              className="w-10 h-10 bg-ivory text-charcoal rounded-[4px] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 rounded-[6px] overflow-hidden border border-[#3C3D38] relative">
            <MuseumSpecimenCanvas
              artifactType={artifactType}
              textureFrontUrl={textureFrontUrl}
              textureBackUrl={textureBackUrl}
              textureFrontBump={textureFrontBump}
              textureBackBump={textureBackBump}
              modelGlbUrl={modelGlbUrl}
              cameraPreset={preset}
              cameraTrigger={trigger}
              backgroundColor={backgroundColor}
              showPedestal={showPedestal}
              allowZoom={true}
              autoRotate={autoRotate}
              reducedMotion={reducedMotion}
              isPaused={false}
            />
            <div className="absolute bottom-4 left-4 flex items-center gap-1.5 bg-ivory border border-border p-1.5 rounded-[4px]">
              {(
                [
                  ["front", "ด้านหน้า"],
                  ["back", "ด้านหลัง"],
                  ["edge", "มุมขอบ"],
                  ["detail", "ซูมใกล้"],
                  ["reset", "รีเซ็ต"],
                ] as Array<[CameraPreset, string]>
              ).map(([angle, label]) => (
                <button
                  key={angle}
                  type="button"
                  onClick={() => chooseAngle(angle)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-[3px] cursor-pointer ${
                    preset === angle && angle !== "reset"
                      ? "bg-charcoal text-ivory"
                      : "text-charcoal hover:bg-beige"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
