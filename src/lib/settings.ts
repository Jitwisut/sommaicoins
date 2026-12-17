import { cache } from "react";
import { phoneHref, facebookLink } from "./contact";
import { prisma } from "./prisma";

export interface StoreSettingsMap {
  brandNameTh: string;
  brandNameEn: string;
  taglineTh: string;
  contactPhone: string;
  facebookUrl: string;
  contactEmail: string;
  contactLine: string;
  galleryAddress: string;
  officeHours: string;
  promptPayId: string;
  promptPayName: string;
  shippingFeeThb: number;
  freeShippingThresholdThb: number;
}

const DEFAULTS: StoreSettingsMap = {
  brandNameTh: "หอสะสม รัตนกาล",
  brandNameEn: "Rattanakal Archive",
  taglineTh: "หอจัดแสดงและซื้อขายวัตถุสะสมทางประวัติศาสตร์",
  contactPhone: "",
  facebookUrl: "",
  contactEmail: "curatorial@rattanakal.archive",
  contactLine: "@rattanakal.archive",
  galleryAddress:
    "อาคารหอสะสม รัตนกาล เขตพระนคร กรุงเทพมหานคร 10200 (นัดหมายเข้าชมล่วงหน้า)",
  officeHours: "อังคาร – อาทิตย์ เวลา 10:00 – 18:00 น. (ปิดวันจันทร์)",
  promptPayId: process.env.PROMPTPAY_ID || "",
  promptPayName: process.env.PROMPTPAY_MERCHANT_NAME || "RATTANAKAL ARCHIVE",
  shippingFeeThb: 150,
  freeShippingThresholdThb: 10000,
};

export const getStoreSettings = cache(
  async function getStoreSettings(): Promise<StoreSettingsMap> {
    const rows = await prisma.storeSetting.findMany();
    const map: Record<string, string> = {};
    for (const r of rows) {
      map[r.key] = r.value;
    }
    return {
      brandNameTh: map.brandNameTh || DEFAULTS.brandNameTh,
      brandNameEn: map.brandNameEn || DEFAULTS.brandNameEn,
      taglineTh: map.taglineTh || DEFAULTS.taglineTh,
      contactPhone: phoneHref(map.contactPhone || "")
        ? map.contactPhone.trim()
        : "",
      facebookUrl: facebookLink(map.facebookUrl || ""),
      contactEmail: map.contactEmail || DEFAULTS.contactEmail,
      contactLine: map.contactLine || DEFAULTS.contactLine,
      galleryAddress: map.galleryAddress || DEFAULTS.galleryAddress,
      officeHours: map.officeHours || DEFAULTS.officeHours,
      promptPayId: map.promptPayId || DEFAULTS.promptPayId,
      promptPayName: map.promptPayName || DEFAULTS.promptPayName,
      shippingFeeThb: Number(map.shippingFeeThb ?? DEFAULTS.shippingFeeThb),
      freeShippingThresholdThb: Number(
        map.freeShippingThresholdThb ?? DEFAULTS.freeShippingThresholdThb,
      ),
    };
  },
);
