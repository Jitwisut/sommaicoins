"use client";

import type { ComponentProps } from "react";
import { createPortal } from "react-dom";
import Link, { useLinkStatus } from "next/link";
import { Progress } from "./Progress";

function PendingNavigation() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return createPortal(
    <div className="operation"><Progress>กำลังเปิดหน้า…</Progress></div>,
    document.body,
  );
}

// Keep redirects and missing items outside a streaming loading boundary.
export default function NavigationLink({ children, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props}>{children}<PendingNavigation /></Link>;
}
