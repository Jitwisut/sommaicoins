import QRCode from "qrcode";

/**
 * Standard Thai PromptPay EMVCo QR Payload Generator (Merchant-Presented Mode)
 * Strictly computed on the server using verified database order totals.
 */

function formatTlv(id: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${id}${len}${value}`;
}

function crc16CcittFalse(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function sanitizePromptPayTarget(target: string): { subTag: string; formatted: string } {
  const digits = target.replace(/[^0-9]/g, "");
  if (digits.length === 13) {
    // National ID or Tax ID
    return { subTag: "02", formatted: digits };
  }
  if (digits.length === 15) {
    // e-Wallet ID
    return { subTag: "03", formatted: digits };
  }
  // 10-digit Thai mobile number -> 0066 + 9 digits
  const normalized = digits.startsWith("0")
    ? `0066${digits.slice(1)}`
    : digits.startsWith("66")
      ? `00${digits}`
      : `0066${digits}`;
  return { subTag: "01", formatted: normalized.slice(0, 13) };
}

export function generatePromptPayPayload(target: string, amountThb: number): string {
  const { subTag, formatted } = sanitizePromptPayTarget(target);
  const merchantAccountInfo =
    formatTlv("00", "A000000677010111") + formatTlv(subTag, formatted);

  const parts = [
    formatTlv("00", "01"), // Payload Format Indicator
    formatTlv("01", "12"), // Dynamic QR (single-use exact amount)
    formatTlv("29", merchantAccountInfo), // PromptPay Merchant Account Info
    formatTlv("53", "764"), // Currency: THB (ISO 4217)
    formatTlv("54", amountThb.toFixed(2)), // Transaction Amount
    formatTlv("58", "TH"), // Country Code
  ];

  const payloadWithoutCrc = parts.join("") + "6304";
  const crc = crc16CcittFalse(payloadWithoutCrc);
  return payloadWithoutCrc + crc;
}

export async function generatePromptPayQrSvg(payload: string): Promise<string> {
  return QRCode.toString(payload, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 280,
    color: {
      dark: "#141513",
      light: "#F7F5F0",
    },
  });
}

export async function generatePromptPayQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 300,
    color: {
      dark: "#141513",
      light: "#F7F5F0",
    },
  });
}

export interface PaymentInitResult {
  provider: string;
  qrPayload: string;
  promptPayRef: string;
  providerTxId: string | null;
}

// Offline reconciliation only. No gateway is contacted.
export async function initiatePromptPayPayment(params: {
  orderNumber: string;
  amountThb: number;
  promptPayId: string;
}): Promise<PaymentInitResult> {
  if (!/^(0[689]\d{8}|\d{13})$/.test(params.promptPayId)) throw new Error("Missing PromptPay configuration");
  return {provider:"promptpay_manual", qrPayload:generatePromptPayPayload(params.promptPayId,params.amountThb),
    promptPayRef:"PP-"+params.orderNumber,providerTxId:null};
}
