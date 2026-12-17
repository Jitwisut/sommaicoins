"use client";
import { uploadFileParts } from "@/lib/upload-client";

import React, { useState, useEffect, useCallback } from "react";
import { Upload, Check } from "lucide-react";
import type { ShowcaseTheme } from "@prisma/client";
import { COLLECTION_THEMES } from "@/lib/collection-themes";
import { useStore } from "@/components/providers/StoreProvider";

interface ShowcaseAdminRow {
  id: string;
  catalogCode: string;
  nameTh: string;
  isHeroShowcase: boolean;
  heroOrder: number;
  showcaseTheme: ShowcaseTheme;
  showcaseScale: number;
  showcaseOffsetY: number;
  showcaseCameraAngle: string;
  showcaseCutoutUrl: string | null;
  showcaseHeadlineTh: string | null;
  showcaseSubwordTh: string | null;
  showcaseHeadlineEn: string | null;
  showcaseSubwordEn: string | null;
  artifactType3D: string;
  modelGlbUrl: string | null;
  images: Array<{ url: string }>;
}

export function AdminShowcasePanel({
  run,
}: {
  run: (message: string, action: () => Promise<unknown>) => Promise<void>;
}) {
  const { showToast } = useStore();
  const [products, setProducts] = useState<ShowcaseAdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, Partial<ShowcaseAdminRow>>
  >({});

  const [failed, setFailed] = useState(false);
  const load = useCallback(async (refresh = false) => {
    if (!refresh) setLoading(true);
    setFailed(false);
    try {
      const res = await fetch("/api/admin/products", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const sorted: ShowcaseAdminRow[] = (data.products || []).sort(
        (a: ShowcaseAdminRow, b: ShowcaseAdminRow) => {
          if (a.isHeroShowcase !== b.isHeroShowcase)
            return a.isHeroShowcase ? -1 : 1;
          return (a.heroOrder || 99) - (b.heroOrder || 99);
        },
      );
      setProducts(sorted);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const getVal = <K extends keyof ShowcaseAdminRow>(
    p: ShowcaseAdminRow,
    key: K,
  ): ShowcaseAdminRow[K] => {
    const d = drafts[p.id];
    if (d && d[key] !== undefined) return d[key] as ShowcaseAdminRow[K];
    return p[key];
  };

  const setField = (id: string, patch: Partial<ShowcaseAdminRow>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch },
    }));
  };

  const saveRow = async (p: ShowcaseAdminRow) => {
    setSavingId(p.id);
    try {
      const payload = {
        isHeroShowcase: getVal(p, "isHeroShowcase"),
        heroOrder: Number(getVal(p, "heroOrder") || 0),
        showcaseTheme: getVal(p, "showcaseTheme"),
        showcaseScale: Number(getVal(p, "showcaseScale") || 1.0),
        showcaseOffsetY: Number(getVal(p, "showcaseOffsetY") || 0),
        showcaseCameraAngle: getVal(p, "showcaseCameraAngle") || "front",
        showcaseCutoutUrl: getVal(p, "showcaseCutoutUrl"),
        showcaseHeadlineTh: getVal(p, "showcaseHeadlineTh"),
        showcaseSubwordTh: getVal(p, "showcaseSubwordTh"),
        showcaseHeadlineEn: getVal(p, "showcaseHeadlineEn"),
        showcaseSubwordEn: getVal(p, "showcaseSubwordEn"),
      };
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        showToast(
          `บันทึกการตั้งค่า Showcase ของ ${p.catalogCode} เรียบร้อยแล้ว`,
        );
        setDrafts((prev) => {
          const next = { ...prev };
          delete next[p.id];
          return next;
        });
        await load(true);
      } else {
        const d = await res.json();
        showToast(d.error || "บันทึกไม่สำเร็จ");
      }
    } finally {
      setSavingId(null);
    }
  };

  const uploadCutout = async (id: string, file: File) => {
    const { ok, data } = await uploadFileParts(file, "products");
    if (ok && data.url) {
      setField(id, { showcaseCutoutUrl: data.url });
      showToast(
        "อัปโหลดภาพ Preview ไดคัทเรียบร้อย กดบันทึกเพื่อนำไปแสดงบนหน้าแรก",
      );
    } else {
      showToast(data.error || "อัปโหลดไม่สำเร็จ");
    }
  };

  if (failed)
    return (
      <div role="alert">
        โหลดข้อมูลไม่สำเร็จ{" "}
        <button className="btn-secondary" onClick={() => load()}>
          ลองใหม่
        </button>
      </div>
    );
  if (loading) {
    return <p className="text-sm text-secondary py-8">กำลังโหลดสไลด์…</p>;
  }

  const activeCount = products.filter((p) =>
    getVal(p, "isHeroShowcase"),
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="archival-label text-xs font-semibold text-brass-dark">
            Showcase
          </p>
          <h2 className="text-xl font-semibold text-charcoal mt-0.5">
            เลือกวัตถุจัดแสดงบนหน้าแรก
          </h2>
          <p className="text-xs text-secondary mt-1">
            เลือกภาพ ธีมสี และลำดับการแสดง แล้วบันทึกทีละชิ้น
          </p>
        </div>
        <span className="px-3 py-1.5 bg-olive text-ivory text-xs font-semibold rounded-[4px]">
          เปิดแสดง {activeCount} / 5 ชิ้น
        </span>
      </div>

      <div className="space-y-4">
        {products.map((p) => {
          const enabled = getVal(p, "isHeroShowcase");
          const themeId = getVal(p, "showcaseTheme");
          const palette =
            COLLECTION_THEMES[themeId] ?? COLLECTION_THEMES.SILVER_COIN;
          const previewUrl = getVal(p, "showcaseCutoutUrl") || p.images[0]?.url;

          return (
            <div
              key={p.id}
              className={`bg-surface border rounded-[5px] p-5 space-y-4 ${
                enabled ? "border-charcoal" : "border-border "
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    style={{ backgroundColor: palette.panel }}
                    className="w-16 h-16 rounded-[5px] border border-border flex items-center justify-center p-1.5 shrink-0"
                  >
                    {previewUrl && (
                      <img
                        src={previewUrl}
                        alt={p.nameTh}
                        className="max-w-full max-h-full object-contain"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-brass-dark">
                      {p.catalogCode}
                    </p>
                    <p className="font-semibold text-charcoal truncate max-w-md">
                      {p.nameTh}
                    </p>
                    <p className="text-xs text-muted">
                      3D: {p.modelGlbUrl ? "GLB จริง" : p.artifactType3D} •
                      ธีมสี: {palette.labelTh} ({palette.panel})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-charcoal cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        setField(p.id, { isHeroShowcase: e.target.checked })
                      }
                      className="w-4 h-4 accent-charcoal"
                    />
                    แสดงในสไลด์
                  </label>
                  <button
                    type="button"
                    disabled={savingId === p.id}
                    onClick={() => run("กำลังบันทึกสไลด์…", () => saveRow(p))}
                    className="btn-primary min-h-[38px] px-4 py-1.5 text-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {savingId === p.id ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
                  </button>
                </div>
              </div>

              {enabled && (
                <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      ลำดับแสดง (1–5)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={getVal(p, "heroOrder")}
                      onChange={(e) =>
                        setField(p.id, { heroOrder: Number(e.target.value) })
                      }
                      className="input-archival text-xs min-h-[38px]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      ธีมสีพื้นหลัง
                    </label>
                    <select
                      value={themeId}
                      onChange={(e) =>
                        setField(p.id, {
                          showcaseTheme: e.target.value as ShowcaseTheme,
                        })
                      }
                      className="input-archival text-xs min-h-[38px]"
                    >
                      {(Object.keys(COLLECTION_THEMES) as ShowcaseTheme[]).map(
                        (k) => (
                          <option key={k} value={k}>
                            {COLLECTION_THEMES[k].labelTh} (
                            {COLLECTION_THEMES[k].panel})
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      ขนาดวัตถุ Scale (0.75 – 1.25)
                    </label>
                    <input
                      type="number"
                      step={0.02}
                      min={0.6}
                      max={1.4}
                      value={getVal(p, "showcaseScale")}
                      onChange={(e) =>
                        setField(p.id, {
                          showcaseScale: Number(e.target.value),
                        })
                      }
                      className="input-archival text-xs min-h-[38px]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      ตำแหน่งแนวตั้ง Offset Y (px) / มุมกล้อง
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        value={getVal(p, "showcaseOffsetY")}
                        onChange={(e) =>
                          setField(p.id, {
                            showcaseOffsetY: Number(e.target.value),
                          })
                        }
                        className="input-archival text-xs min-h-[38px]"
                      />
                      <select
                        value={getVal(p, "showcaseCameraAngle")}
                        onChange={(e) =>
                          setField(p.id, {
                            showcaseCameraAngle: e.target.value,
                          })
                        }
                        className="input-archival text-xs min-h-[38px]"
                      >
                        <option value="front">Front</option>
                        <option value="back">Back</option>
                        <option value="edge">Edge</option>
                        <option value="detail">Detail</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      พาดหัวไทย (คำหลัก)
                    </label>
                    <input
                      value={getVal(p, "showcaseHeadlineTh") || ""}
                      onChange={(e) =>
                        setField(p.id, { showcaseHeadlineTh: e.target.value })
                      }
                      className="input-archival text-xs min-h-[38px]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      พาดหัวไทย (คำเน้น Serif)
                    </label>
                    <input
                      value={getVal(p, "showcaseSubwordTh") || ""}
                      onChange={(e) =>
                        setField(p.id, { showcaseSubwordTh: e.target.value })
                      }
                      className="input-archival text-xs min-h-[38px]"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      พาดหัวอังกฤษ (Editorial)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        placeholder="Word 1"
                        value={getVal(p, "showcaseHeadlineEn") || ""}
                        onChange={(e) =>
                          setField(p.id, { showcaseHeadlineEn: e.target.value })
                        }
                        className="input-archival text-xs min-h-[38px]"
                      />
                      <input
                        placeholder="Word 2"
                        value={getVal(p, "showcaseSubwordEn") || ""}
                        onChange={(e) =>
                          setField(p.id, { showcaseSubwordEn: e.target.value })
                        }
                        className="input-archival text-xs min-h-[38px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-secondary mb-1">
                      ภาพไดคัทโปร่งใส (.png/.webp)
                    </label>
                    <label className="flex items-center justify-center gap-1.5 min-h-[38px] border border-dashed border-border-strong bg-ivory rounded-[4px] cursor-pointer px-2">
                      <Upload className="w-3.5 h-3.5 text-brass-dark" />
                      <span>เปลี่ยนภาพ Preview</span>
                      <input
                        type="file"
                        accept="image/png,image/webp,image/jpeg"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f)
                            run("กำลังอัปโหลด…", () => uploadCutout(p.id, f));
                        }}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
