import { ConditionGrade, OrderStatus, ProductStatus } from "@prisma/client";

export function formatThb(amount: number): string {
  return `฿${amount.toLocaleString("th-TH")}`;
}

export function formatThaiDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatThaiDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("th-TH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const CONDITION_LABELS: Record<ConditionGrade, { th: string; en: string }> = {
  MINT_UNC: { th: "ไม่ผ่านการใช้งาน (UNC)", en: "Uncirculated / Mint" },
  EXTREMELY_FINE: { th: "สวยคมชัดมาก (EF)", en: "Extremely Fine" },
  VERY_FINE: { th: "สวยสมบูรณ์ตามกาลเวลา (VF)", en: "Very Fine" },
  FINE: { th: "สภาพผ่านการใช้งาน (F)", en: "Fine" },
  CIRCULATED: { th: "สภาพหมุนเวียนตามอายุ", en: "Circulated" },
};

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  AVAILABLE: "พร้อมให้สะสม",
  RESERVED: "อยู่ระหว่างการจอง",
  SOLD: "จำหน่ายแล้ว",
  ARCHIVED: "จัดเก็บในคลังถาวร",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "รอชำระเงิน",
  SLIP_SUBMITTED: "แนบหลักฐานแล้ว รอตรวจสอบ",
  PAID: "ชำระเงินเรียบร้อย",
  PREPARING: "กำลังจัดเตรียมและบรรจุภัณฑ์นิรภัย",
  SHIPPED: "จัดส่งแล้ว",
  DELIVERED: "ผู้รับได้รับวัตถุแล้ว",
  CANCELLED: "ยกเลิกคำสั่งซื้อ",
  REFUNDED: "คืนเงินแล้ว",
};

export const AUTHENTICITY_LABELS: Record<string, string> = {
  CERTIFIED: "มีเอกสารใบรับรองแนบ",
  IN_HOUSE_INSPECTED: "ผ่านการบันทึกสภาพโดยภัณฑารักษ์",
  UNATTACHED: "ยังไม่มีใบรับรองสถาบันภายนอกแนบ",
};
