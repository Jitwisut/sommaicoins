"use client";
import { uploadFileParts } from "@/lib/upload-client";

import React, { useState, useEffect, useCallback } from "react";
import { Plus, Upload, Trash2, Star, Sparkles } from "lucide-react";
import type {
  ArtifactType3D,
  ConditionGrade,
  ProductStatus,
} from "@prisma/client";
import { formatThb, PRODUCT_STATUS_LABELS } from "@/lib/format";
import { useStore } from "@/components/providers/StoreProvider";

interface AdminProduct {
  id: string;
  catalogCode: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  categoryId: string;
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
  isFeatured: boolean;
  isNewArrival: boolean;
  isHeroShowcase: boolean;
  artifactType3D: ArtifactType3D;
  modelGlbUrl: string | null;
  authenticityStatus: string;
  category: { id: string; nameTh: string; slug: string };
  images: Array<{ id: string; url: string; role: string }>;
  certificates: Array<{
    id: string;
    issuerName: string;
    certificateNo: string;
  }>;
}

interface AdminCategory {
  id: string;
  slug: string;
  nameTh: string;
  nameEn: string;
  description: string;
  displayOrder: number;
  isVisible: boolean;
  curatorialNote: string | null;
  _count: { products: number };
}

interface AdminCert {
  id: string;
  productId: string;
  issuerName: string;
  certificateNo: string;
  gradeOrVerdict: string;
  documentUrl: string | null;
  verificationUrl: string | null;
  product: { catalogCode: string; nameTh: string };
}

interface AdminArticle {
  id: string;
  slug: string;
  titleTh: string;
  titleEn: string | null;
  category: string;
  eraTag: string | null;
  excerpt: string;
  content: string;
  isPublished: boolean;
}

export function AdminProductsPanel({
  activeTab,
  run,
}: {
  run: (message: string, action: () => Promise<unknown>) => Promise<void>;
  activeTab: "products" | "categories" | "certificates" | "articles";
}) {
  const { showToast } = useStore();
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [certs, setCerts] = useState<AdminCert[]>([]);
  const [articles, setArticles] = useState<AdminArticle[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // Add Product drawer state
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [editStatus, setEditStatus] = useState<ProductStatus>("AVAILABLE");

  const [newProd, setNewProd] = useState({
    catalogCode: "",
    slug: "",
    nameTh: "",
    nameEn: "",
    categoryId: "",
    yearBE: "",
    yearCE: "",
    eraLabel: "",
    edition: "",
    makerOrMint: "",
    country: "ประเทศไทย",
    material: "",
    dimensions: "",
    serialNumber: "",
    conditionNote: "",
    history: "",
    provenanceNote: "เก็บรักษาในชุดสะสมส่วนบุคคล บันทึกภาพจากวัตถุจริง",
    priceThb: "5000",
    stock: "1",
    imageUrl: "",
    modelGlbUrl: "",
  });

  // New Category form
  const [catForm, setCatForm] = useState({
    slug: "",
    nameTh: "",
    nameEn: "",
    description: "",
    curatorialNote: "",
  });

  // New Certificate form
  const [certForm, setCertForm] = useState({
    productId: "",
    issuerName: "",
    certificateNo: "",
    gradeOrVerdict: "",
    documentUrl: "",
    verificationUrl: "",
    notes: "",
  });

  // New Article form
  const [artForm, setArtForm] = useState({
    slug: "",
    titleTh: "",
    titleEn: "",
    category: "ประวัติศาสตร์วัตถุสะสม",
    eraTag: "",
    excerpt: "",
    content: "",
  });

  const [failed, setFailed] = useState(false);
  const loadAll = useCallback(async (refresh = false) => {
    if (!refresh) setLoading(true);
    setFailed(false);
    try {
      const [pRes, cRes, certRes, aRes] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
        fetch("/api/admin/certificates", { cache: "no-store" }),
        fetch("/api/admin/articles", { cache: "no-store" }),
      ]);
      if (![pRes, cRes, certRes, aRes].every((r) => r.ok)) throw new Error();
      {
        const pd = await pRes.json();
        setProducts(pd.products || []);
        if (pd.products?.[0]) {
          setCertForm((f) =>
            f.productId ? f : { ...f, productId: pd.products[0].id },
          );
        }
      }
      {
        const cd = await cRes.json();
        setCategories(cd.categories || []);
        if (cd.categories?.[0]) {
          setNewProd((f) =>
            f.categoryId ? f : { ...f, categoryId: cd.categories[0].id },
          );
        }
      }
      setCerts((await certRes.json()).certificates || []);
      setArticles((await aRes.json()).articles || []);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const uploadFile = async (
    file: File,
    bucket: "products" | "models" | "certificates",
  ) => {
    const { ok, data } = await uploadFileParts(file, bucket);
    if (!ok) {
      showToast(data.error || "อัปโหลดไฟล์ไม่สำเร็จ");
      return null;
    }
    return data.url as string;
  };

  const quickPatchProduct = async (
    id: string,
    body: Record<string, unknown>,
  ) => {
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      showToast("อัปเดตข้อมูลสินค้าเรียบร้อยแล้ว");
      await loadAll(true);
      return true;
    } else {
      const d = await res.json();
      showToast(d.error || "อัปเดตไม่สำเร็จ");
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        catalogCode: newProd.catalogCode,
        slug: newProd.slug,
        nameTh: newProd.nameTh,
        nameEn: newProd.nameEn,
        categoryId: newProd.categoryId,
        yearBE: newProd.yearBE ? Number(newProd.yearBE) : null,
        yearCE: newProd.yearCE ? Number(newProd.yearCE) : null,
        eraLabel: newProd.eraLabel,
        edition: newProd.edition || null,
        makerOrMint: newProd.makerOrMint,
        country: newProd.country,
        material: newProd.material,
        dimensions: newProd.dimensions,
        serialNumber: newProd.serialNumber || null,
        conditionNote: newProd.conditionNote,
        history: newProd.history,
        provenanceNote: newProd.provenanceNote,
        priceThb: Number(newProd.priceThb),
        stock: Number(newProd.stock),
        artifactType3D: newProd.modelGlbUrl ? "GLB_MODEL" : "NONE",
        modelGlbUrl: newProd.modelGlbUrl || null,
        images: newProd.imageUrl
          ? [
              {
                url: newProd.imageUrl,
                highResUrl: newProd.imageUrl,
                role: "front",
                altTh: newProd.nameTh,
              },
            ]
          : [],
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "ไม่สามารถเพิ่มสินค้าได้");
      return;
    }
    showToast("เพิ่มรายการสินค้าใหม่เรียบร้อยแล้ว");
    setShowNewProduct(false);
    await loadAll(true);
  };

  const handleAttachProductMedia = async (
    productId: string,
    file: File,
    kind: "image" | "glb",
  ) => {
    const url = await uploadFile(file, kind === "glb" ? "models" : "products");
    if (!url) return;
    if (kind === "glb") {
      await quickPatchProduct(productId, {
        modelGlbUrl: url,
        artifactType3D: "GLB_MODEL",
      });
    } else {
      await quickPatchProduct(productId, {
        addImage: {
          url,
          highResUrl: url,
          role: "detail",
          altTh: "ภาพถ่ายเพิ่มเติม",
        },
      });
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...catForm,
        displayOrder: categories.length + 1,
        isVisible: true,
      }),
    });
    if (res.ok) {
      showToast("บันทึกหมวดหมู่เรียบร้อยแล้ว");
      setCatForm({
        slug: "",
        nameTh: "",
        nameEn: "",
        description: "",
        curatorialNote: "",
      });
      await loadAll(true);
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถบันทึกหมวดหมู่ได้");
    }
  };

  const handleCreateCert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(certForm),
    });
    if (res.ok) {
      showToast("แนบเอกสารใบรับรองเรียบร้อยแล้ว");
      setCertForm((f) => ({
        ...f,
        issuerName: "",
        certificateNo: "",
        gradeOrVerdict: "",
        documentUrl: "",
        verificationUrl: "",
        notes: "",
      }));
      await loadAll(true);
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถแนบใบรับรองได้");
    }
  };

  const handleDeleteCert = async (id: string) => {
    const res = await fetch(
      `/api/admin/certificates?id=${encodeURIComponent(id)}`,
      {
        method: "DELETE",
      },
    );
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถลบเอกสารใบรับรองได้");
      return;
    }
    showToast("ลบเอกสารใบรับรองแล้ว");
    await loadAll(true);
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/articles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...artForm, isPublished: true }),
    });
    if (res.ok) {
      showToast("เผยแพร่บทความเรียบร้อยแล้ว");
      setArtForm({
        slug: "",
        titleTh: "",
        titleEn: "",
        category: "ประวัติศาสตร์วัตถุสะสม",
        eraTag: "",
        excerpt: "",
        content: "",
      });
      await loadAll(true);
    } else {
      const data = await res.json().catch(() => ({}));
      showToast(data.error || "ไม่สามารถเผยแพร่บทความได้");
    }
  };

  if (failed)
    return (
      <div role="alert">
        โหลดข้อมูลไม่สำเร็จ{" "}
        <button className="btn-secondary" onClick={() => loadAll()}>
          ลองใหม่
        </button>
      </div>
    );
  if (loading) {
    return (
      <p className="text-sm text-secondary py-8">กำลังโหลดข้อมูลทะเบียน...</p>
    );
  }

  /* 1. PRODUCTS, STOCK, 3D MODELS & HOMEPAGE CURATION */
  if (activeTab === "products") {
    const term = search.trim().toLowerCase();
    const matches = products.filter((p) =>
      [p.catalogCode, p.nameTh, p.category.nameTh].some((value) =>
        value.toLowerCase().includes(term),
      ),
    );
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-charcoal">
              ทะเบียนสินค้า · {products.length} รายการ
            </h2>
            <p className="text-xs text-secondary mt-0.5">
              จัดการราคา จำนวนคงเหลือ ภาพถ่าย และโมเดล 3D
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewProduct((v) => !v)}
            className="btn-primary text-sm"
          >
            <Plus className="w-4 h-4" />
            {showNewProduct ? "ปิดแบบฟอร์ม" : "เพิ่มสินค้า"}
          </button>
        </div>

        {showNewProduct && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              run("กำลังบันทึก…", () => handleCreateProduct(e));
            }}
            className="bg-surface border border-charcoal rounded-[4px] p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-charcoal border-b border-border pb-2">
              ลงทะเบียนวัตถุสะสมรายการใหม่
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="รหัสทะเบียน (เช่น RK-AM-2515-014)"
                value={newProd.catalogCode}
                onChange={(e) =>
                  setNewProd({ ...newProd, catalogCode: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                required
                placeholder="Slug URL (ภาษาอังกฤษ เช่น somdej-2515)"
                value={newProd.slug}
                onChange={(e) =>
                  setNewProd({ ...newProd, slug: e.target.value })
                }
                className="input-archival text-sm"
              />
              <select
                value={newProd.categoryId}
                onChange={(e) =>
                  setNewProd({ ...newProd, categoryId: e.target.value })
                }
                className="input-archival text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameTh}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                required
                placeholder="ชื่อสินค้าภาษาไทย *"
                value={newProd.nameTh}
                onChange={(e) =>
                  setNewProd({ ...newProd, nameTh: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                required
                placeholder="ชื่อสินค้าภาษาอังกฤษ *"
                value={newProd.nameEn}
                onChange={(e) =>
                  setNewProd({ ...newProd, nameEn: e.target.value })
                }
                className="input-archival text-sm"
              />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <input
                type="number"
                placeholder="ปี พ.ศ."
                value={newProd.yearBE}
                onChange={(e) =>
                  setNewProd({ ...newProd, yearBE: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                type="number"
                placeholder="ปี ค.ศ."
                value={newProd.yearCE}
                onChange={(e) =>
                  setNewProd({ ...newProd, yearCE: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                required
                type="number"
                placeholder="ราคา (บาท) *"
                value={newProd.priceThb}
                onChange={(e) =>
                  setNewProd({ ...newProd, priceThb: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                required
                type="number"
                placeholder="จำนวนสต็อก *"
                value={newProd.stock}
                onChange={(e) =>
                  setNewProd({ ...newProd, stock: e.target.value })
                }
                className="input-archival text-sm"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="ยุคสมัย (เช่น รัชกาลที่ 9 พ.ศ. 2515)"
                value={newProd.eraLabel}
                onChange={(e) =>
                  setNewProd({ ...newProd, eraLabel: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                required
                placeholder="วัด / โรงกษาปณ์ / ผู้สร้าง *"
                value={newProd.makerOrMint}
                onChange={(e) =>
                  setNewProd({ ...newProd, makerOrMint: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                required
                placeholder="วัสดุ *"
                value={newProd.material}
                onChange={(e) =>
                  setNewProd({ ...newProd, material: e.target.value })
                }
                className="input-archival text-sm"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                required
                placeholder="ขนาด (เช่น 2.4 × 3.6 ซม.)"
                value={newProd.dimensions}
                onChange={(e) =>
                  setNewProd({ ...newProd, dimensions: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                placeholder="รุ่น / พิมพ์"
                value={newProd.edition}
                onChange={(e) =>
                  setNewProd({ ...newProd, edition: e.target.value })
                }
                className="input-archival text-sm"
              />
              <input
                placeholder="หมายเลข / โค้ดกำกับ"
                value={newProd.serialNumber}
                onChange={(e) =>
                  setNewProd({ ...newProd, serialNumber: e.target.value })
                }
                className="input-archival text-sm"
              />
            </div>
            <textarea
              required
              rows={2}
              placeholder="หมายเหตุสภาพวัตถุจริง *"
              value={newProd.conditionNote}
              onChange={(e) =>
                setNewProd({ ...newProd, conditionNote: e.target.value })
              }
              className="input-archival text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="ประวัติความเป็นมาที่ตรวจสอบได้ *"
              value={newProd.history}
              onChange={(e) =>
                setNewProd({ ...newProd, history: e.target.value })
              }
              className="input-archival text-sm"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <label className="flex items-center gap-2 border border-dashed border-border-strong p-3 rounded-[4px] text-xs cursor-pointer bg-ivory">
                <Upload className="w-4 h-4 text-brass-dark" />
                <span>
                  {newProd.imageUrl
                    ? `อัปโหลดภาพหลักแล้ว: ${newProd.imageUrl}`
                    : "อัปโหลดภาพถ่ายสินค้าจริง (.jpg/.png/.webp)"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) =>
                    run("กำลังอัปโหลด…", async () => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const url = await uploadFile(f, "products");
                        if (url) setNewProd((p) => ({ ...p, imageUrl: url }));
                      }
                    })
                  }
                />
              </label>
              <label className="flex items-center gap-2 border border-dashed border-border-strong p-3 rounded-[4px] text-xs cursor-pointer bg-ivory">
                <Upload className="w-4 h-4 text-brass-dark" />
                <span>
                  {newProd.modelGlbUrl
                    ? `อัปโหลดโมเดล 3D แล้ว: ${newProd.modelGlbUrl}`
                    : "อัปโหลดโมเดล 3D จริง (.glb/.gltf — ไม่บังคับ)"}
                </span>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  className="sr-only"
                  onChange={(e) =>
                    run("กำลังอัปโหลด…", async () => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const url = await uploadFile(f, "models");
                        if (url)
                          setNewProd((p) => ({ ...p, modelGlbUrl: url }));
                      }
                    })
                  }
                />
              </label>
            </div>

            <button type="submit" className="btn-primary text-sm">
              บันทึกและขึ้นทะเบียนสินค้า
            </button>
          </form>
        )}

        <div className="inventory-tools">
          <input
            type="search"
            aria-label="ค้นหาในทะเบียนสินค้า"
            placeholder="ค้นหาชื่อ รหัส หรือหมวดหมู่"
            className="input-archival"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span role="status">
            {matches.length ? `พบ ${matches.length} รายการ` : "ไม่พบสินค้า"}
          </span>
        </div>
        <div className="bg-surface border border-border rounded-[4px] overflow-x-auto">
          <table className="inventory w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-beige text-xs text-secondary uppercase">
                <th className="p-3.5">วัตถุสะสม</th>
                <th className="p-3.5">หมวดหมู่</th>
                <th className="p-3.5">ราคา / สต็อก</th>
                <th className="p-3.5">สถานะ</th>
                <th className="p-3.5">หน้าแรก & 3D</th>
                <th className="p-3.5 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {matches.map((p) => {
                const isEditing = editingId === p.id;
                return (
                  <tr key={p.id} className="hover:bg-ivory/60">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3 min-w-[240px]">
                        <div className="w-12 h-10 bg-beige border border-border rounded-[2px] overflow-hidden shrink-0">
                          {p.images[0] && (
                            <img
                              src={p.images[0].url}
                              alt={p.nameTh}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-brass-dark">
                            {p.catalogCode}
                          </p>
                          <p className="font-medium text-charcoal truncate max-w-[260px]">
                            {p.nameTh}
                          </p>
                          <p className="text-[11px] text-muted">
                            <span className="compact-category">
                              {p.category.nameTh} ·{" "}
                            </span>
                            ภาพ {p.images.length} มุม • ใบรับรอง{" "}
                            {p.certificates.length}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 text-xs text-secondary whitespace-nowrap">
                      {p.category.nameTh}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      {isEditing ? (
                        <div className="flex flex-col gap-1.5">
                          <input
                            type="number"
                            aria-label="ราคา (บาท)"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="border border-charcoal bg-ivory px-2 py-1 rounded-[3px] w-28 text-xs"
                          />
                          <input
                            type="number"
                            aria-label="จำนวนคงเหลือ"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            className="border border-charcoal bg-ivory px-2 py-1 rounded-[3px] w-20 text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <p className="font-semibold tabular-nums">
                            {formatThb(p.priceThb)}
                          </p>
                          <p className="text-xs text-muted">
                            คงเหลือ {p.stock} ชิ้น
                          </p>
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      {isEditing ? (
                        <select
                          aria-label="สถานะสินค้า"
                          value={editStatus}
                          onChange={(e) =>
                            setEditStatus(e.target.value as ProductStatus)
                          }
                          className="border border-charcoal bg-ivory px-2 py-1 rounded-[3px] text-xs"
                        >
                          <option value="AVAILABLE">พร้อมให้สะสม</option>
                          <option value="RESERVED">จองแล้ว</option>
                          <option value="SOLD">จำหน่ายแล้ว</option>
                          <option value="ARCHIVED">จัดเก็บถาวร</option>
                        </select>
                      ) : (
                        <span className="text-xs px-2 py-1 bg-beige border border-border rounded-[3px] font-medium">
                          {PRODUCT_STATUS_LABELS[p.status]}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          aria-pressed={p.isFeatured}
                          onClick={() =>
                            run("กำลังบันทึก…", () =>
                              quickPatchProduct(p.id, {
                                isFeatured: !p.isFeatured,
                              }),
                            )
                          }
                          className={`px-2 py-1 text-[11px] rounded-[3px] border cursor-pointer inline-flex items-center gap-1 ${
                            p.isFeatured
                              ? "bg-olive text-ivory border-olive"
                              : "bg-ivory text-secondary border-border"
                          }`}
                        >
                          <Star className="w-3 h-3" />
                          คัดสรร
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            run("กำลังบันทึก…", () =>
                              quickPatchProduct(p.id, {
                                isHeroShowcase: !p.isHeroShowcase,
                              }),
                            )
                          }
                          className={`px-2 py-1 text-[11px] rounded-[3px] border cursor-pointer inline-flex items-center gap-1 ${
                            p.isHeroShowcase
                              ? "bg-brass text-surface border-brass"
                              : "bg-ivory text-secondary border-border"
                          }`}
                        >
                          <Sparkles className="w-3 h-3" />
                          สไลด์
                        </button>
                      </div>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap space-x-2">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              run("กำลังบันทึก…", async () => {
                                if (
                                  await quickPatchProduct(p.id, {
                                    priceThb: Number(editPrice),
                                    stock: Number(editStock),
                                    status: editStatus,
                                  })
                                )
                                  setEditingId(null);
                              })
                            }
                            className="px-2.5 py-1 bg-charcoal text-ivory text-xs rounded-[3px] cursor-pointer"
                          >
                            บันทึก
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 border border-border text-xs rounded-[3px] cursor-pointer"
                          >
                            ยกเลิก
                          </button>
                        </>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setEditPrice(String(p.priceThb));
                              setEditStock(String(p.stock));
                              setEditStatus(p.status);
                            }}
                            className="text-xs font-medium text-charcoal underline decoration-brass cursor-pointer"
                          >
                            แก้ราคา/สต็อก
                          </button>
                          <label className="text-xs text-secondary hover:text-charcoal cursor-pointer underline">
                            +ภาพ
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f)
                                  run("กำลังอัปโหลดภาพ…", () =>
                                    handleAttachProductMedia(p.id, f, "image"),
                                  );
                              }}
                            />
                          </label>
                          <label className="text-xs text-secondary hover:text-charcoal cursor-pointer underline">
                            +.glb
                            <input
                              type="file"
                              accept=".glb,.gltf"
                              className="sr-only"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f)
                                  run("กำลังอัปโหลดโมเดล…", () =>
                                    handleAttachProductMedia(p.id, f, "glb"),
                                  );
                              }}
                            />
                          </label>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  /* 2. CATEGORIES */
  if (activeTab === "categories") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-xl font-semibold text-charcoal">
            หมวดหมู่จัดแสดง ({categories.length})
          </h2>
          <div className="bg-surface border border-border rounded-[4px] divide-y divide-border">
            {categories.map((c) => (
              <div
                key={c.id}
                className="p-4 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="font-semibold text-charcoal">
                    {c.nameTh}{" "}
                    <span className="text-xs text-muted">
                      ({c.nameEn} • /{c.slug})
                    </span>
                  </p>
                  <p className="text-xs text-secondary mt-1">{c.description}</p>
                </div>
                <span className="text-xs bg-beige border border-border px-2.5 py-1 rounded-[3px] shrink-0">
                  {c._count.products} รายการ
                </span>
              </div>
            ))}
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run("กำลังบันทึก…", () => handleCreateCategory(e));
          }}
          className="lg:col-span-5 bg-surface border border-border rounded-[4px] p-6 space-y-3 h-fit"
        >
          <h3 className="text-base font-semibold text-charcoal">
            เพิ่มหมวดหมู่ใหม่
          </h3>
          <input
            required
            placeholder="Slug (เช่น porcelain)"
            value={catForm.slug}
            onChange={(e) => setCatForm({ ...catForm, slug: e.target.value })}
            className="input-archival text-sm"
          />
          <input
            required
            placeholder="ชื่อหมวดหมู่ภาษาไทย"
            value={catForm.nameTh}
            onChange={(e) => setCatForm({ ...catForm, nameTh: e.target.value })}
            className="input-archival text-sm"
          />
          <input
            required
            placeholder="ชื่อภาษาอังกฤษ"
            value={catForm.nameEn}
            onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
            className="input-archival text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="คำอธิบายหมวดหมู่"
            value={catForm.description}
            onChange={(e) =>
              setCatForm({ ...catForm, description: e.target.value })
            }
            className="input-archival text-sm"
          />
          <button type="submit" className="btn-primary w-full text-sm">
            สร้างหมวดหมู่
          </button>
        </form>
      </div>
    );
  }

  /* 3. CERTIFICATES */
  if (activeTab === "certificates") {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-xl font-semibold text-charcoal">
            ทะเบียนใบรับรองสินค้าจริง ({certs.length} เอกสาร)
          </h2>
          {certs.length === 0 ? (
            <p className="text-sm text-secondary bg-surface border border-border p-6 rounded-[4px]">
              ยังไม่มีใบรับรองแนบในระบบ (ระบบจะไม่สร้างใบรับรองปลอมโดยอัตโนมัติ
              สามารถแนบเอกสารใบรับรองจริงได้จากแบบฟอร์มด้านขวา)
            </p>
          ) : (
            <div className="space-y-3">
              {certs.map((c) => (
                <div
                  key={c.id}
                  className="bg-surface border border-border rounded-[4px] p-4 flex items-start justify-between gap-4"
                >
                  <div className="text-sm space-y-1">
                    <p className="font-semibold text-charcoal">
                      {c.issuerName} — เลขที่ {c.certificateNo}
                    </p>
                    <p className="text-xs text-secondary">
                      วัตถุ: {c.product.catalogCode} ({c.product.nameTh}) •
                      ผลตรวจ: <strong>{c.gradeOrVerdict}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("ลบใบรับรองนี้ใช่ไหม"))
                        run("กำลังลบ…", () => handleDeleteCert(c.id));
                    }}
                    className="text-danger p-1.5 cursor-pointer"
                    aria-label="ลบใบรับรอง"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            run("กำลังบันทึก…", () => handleCreateCert(e));
          }}
          className="lg:col-span-5 bg-surface border border-border rounded-[4px] p-6 space-y-3 h-fit"
        >
          <h3 className="text-base font-semibold text-charcoal">
            แนบเอกสารใบรับรองจริง
          </h3>
          <select
            value={certForm.productId}
            onChange={(e) =>
              setCertForm({ ...certForm, productId: e.target.value })
            }
            className="input-archival text-sm"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.catalogCode} — {p.nameTh}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="ชื่อสถาบัน/สมาคมผู้ออกใบรับรอง (เช่น NGC, PCGS, PMG)"
            value={certForm.issuerName}
            onChange={(e) =>
              setCertForm({ ...certForm, issuerName: e.target.value })
            }
            className="input-archival text-sm"
          />
          <input
            required
            placeholder="เลขที่ใบรับรอง *"
            value={certForm.certificateNo}
            onChange={(e) =>
              setCertForm({ ...certForm, certificateNo: e.target.value })
            }
            className="input-archival text-sm"
          />
          <input
            required
            placeholder="เกรดหรือผลการรับรอง *"
            value={certForm.gradeOrVerdict}
            onChange={(e) =>
              setCertForm({ ...certForm, gradeOrVerdict: e.target.value })
            }
            className="input-archival text-sm"
          />
          <input
            placeholder="ลิงก์ตรวจสอบออนไลน์ของสถาบัน (ถ้ามี)"
            value={certForm.verificationUrl}
            onChange={(e) =>
              setCertForm({ ...certForm, verificationUrl: e.target.value })
            }
            className="input-archival text-sm"
          />
          <label className="flex items-center gap-2 border border-dashed border-border-strong p-3 rounded-[4px] text-xs cursor-pointer bg-ivory">
            <Upload className="w-4 h-4 text-brass-dark" />
            <span>
              {certForm.documentUrl
                ? "อัปโหลดไฟล์ใบรับรองแล้ว"
                : "อัปโหลดภาพหรือ PDF ใบรับรองจริง"}
            </span>
            <input
              type="file"
              accept="image/*,.pdf"
              className="sr-only"
              onChange={(e) =>
                run("กำลังอัปโหลด…", async () => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const url = await uploadFile(f, "certificates");
                    if (url) setCertForm((c) => ({ ...c, documentUrl: url }));
                  }
                })
              }
            />
          </label>
          <button type="submit" className="btn-primary w-full text-sm">
            บันทึกใบรับรอง
          </button>
        </form>
      </div>
    );
  }

  /* 4. ARTICLES CMS */
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-6 space-y-3">
        <h2 className="text-xl font-semibold text-charcoal">
          บทความและประวัติศาสตร์ ({articles.length})
        </h2>
        <div className="bg-surface border border-border rounded-[4px] divide-y divide-border">
          {articles.map((a) => (
            <div
              key={a.id}
              className="p-4 flex items-start justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-brass-dark">
                  {a.category}
                </p>
                <p className="font-semibold text-charcoal text-sm mt-0.5">
                  {a.titleTh}
                </p>
                <p className="text-xs text-muted mt-1 line-clamp-2">
                  {a.excerpt}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  run("กำลังลบ…", async () => {
                    if (!confirm("ลบบทความนี้ใช่ไหม")) return;
                    const res = await fetch(
                      `/api/admin/articles?id=${encodeURIComponent(a.id)}`,
                      { method: "DELETE" },
                    );
                    if (!res.ok) {
                      const data = await res.json().catch(() => ({}));
                      showToast(data.error || "ไม่สามารถลบบทความได้");
                      return;
                    }
                    showToast("ลบบทความเรียบร้อยแล้ว");
                    await loadAll(true);
                  })
                }
                className="text-danger p-1.5 cursor-pointer"
                aria-label="ลบบทความ"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("กำลังบันทึก…", () => handleCreateArticle(e));
        }}
        className="lg:col-span-6 bg-surface border border-border rounded-[4px] p-6 space-y-3 h-fit"
      >
        <h3 className="text-base font-semibold text-charcoal">
          เขียนบทความประวัติศาสตร์ใหม่
        </h3>
        <input
          required
          placeholder="Slug URL (ภาษาอังกฤษ เช่น history-of-siam-coins)"
          value={artForm.slug}
          onChange={(e) => setArtForm({ ...artForm, slug: e.target.value })}
          className="input-archival text-sm"
        />
        <input
          required
          placeholder="หัวข้อบทความภาษาไทย *"
          value={artForm.titleTh}
          onChange={(e) => setArtForm({ ...artForm, titleTh: e.target.value })}
          className="input-archival text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            required
            placeholder="หมวดบทความ"
            value={artForm.category}
            onChange={(e) =>
              setArtForm({ ...artForm, category: e.target.value })
            }
            className="input-archival text-sm"
          />
          <input
            placeholder="ช่วงยุคสมัย (เช่น พ.ศ. 2445–2479)"
            value={artForm.eraTag}
            onChange={(e) => setArtForm({ ...artForm, eraTag: e.target.value })}
            className="input-archival text-sm"
          />
        </div>
        <textarea
          required
          rows={2}
          placeholder="บทคัดย่อ *"
          value={artForm.excerpt}
          onChange={(e) => setArtForm({ ...artForm, excerpt: e.target.value })}
          className="input-archival text-sm"
        />
        <textarea
          required
          rows={5}
          placeholder="เนื้อหาบทความฉบับเต็ม (รองรับหัวข้อย่อยด้วย ### ) *"
          value={artForm.content}
          onChange={(e) => setArtForm({ ...artForm, content: e.target.value })}
          className="input-archival text-sm"
        />
        <button type="submit" className="btn-primary w-full text-sm">
          เผยแพร่บทความ
        </button>
      </form>
    </div>
  );
}
