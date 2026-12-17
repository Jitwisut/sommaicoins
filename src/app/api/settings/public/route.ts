import { NextResponse } from "next/server";
import { getStoreSettings } from "@/lib/settings";

/**
 * Public non-sensitive store configuration for Checkout shipping calculations.
 * Never exposes secrets, API keys, or private admin fields.
 */
export async function GET() {
  const settings = await getStoreSettings();
  return NextResponse.json({
    shippingFeeThb: settings.shippingFeeThb,
    freeShippingThresholdThb: settings.freeShippingThresholdThb,
    brandNameTh: settings.brandNameTh,
    brandNameEn: settings.brandNameEn,
  });
}
