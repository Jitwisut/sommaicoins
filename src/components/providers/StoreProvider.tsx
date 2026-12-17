"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import Link from "next/link";
import type { UserRole } from "@prisma/client";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
}

export interface FlyToCartOptions {
  imageUrl?: string | null;
  sourceRect?: { left: number; top: number; width: number; height: number } | null;
}

interface FlyingArtifact {
  id: number;
  imageUrl: string;
  startX: number;
  startY: number;
  startSize: number;
  endX: number;
  endY: number;
}

interface StoreContextValue {
  user: SessionUser | null;
  loadingAuth: boolean;
  cartCount: number;
  cartPulse: boolean;
  wishlistIds: string[];
  toastMessage: string | null;
  toastShowCartLink: boolean;
  showToast: (msg: string, showCartLink?: boolean) => void;
  refreshSession: () => Promise<void>;
  addToCart: (
    productId: string,
    quantity?: number,
    flyOptions?: FlyToCartOptions
  ) => Promise<{ ok: boolean; error?: string; requireLogin?: boolean }>;
  toggleWishlist: (
    productId: string
  ) => Promise<{ ok: boolean; saved?: boolean; requireLogin?: boolean }>;
  logout: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

function FlyToCartAnimator({
  item,
  onComplete,
}: {
  item: FlyingArtifact;
  onComplete: () => void;
}) {
  const elRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) {
      onComplete();
      return;
    }

    const duration = 740;
    const startTime = performance.now();
    // Quadratic Bezier control point arcs gently upward toward the cart indicator
    const ctrlX = (item.startX + item.endX) * 0.5;
    const ctrlY = Math.min(item.startY, item.endY) - 90;

    let rafId = 0;
    const tick = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / duration);
      // Cubic ease-in-out
      const t =
        rawT < 0.5
          ? 4 * rawT * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 3) / 2;

      const inv = 1 - t;
      const x = inv * inv * item.startX + 2 * inv * t * ctrlX + t * t * item.endX;
      const y = inv * inv * item.startY + 2 * inv * t * ctrlY + t * t * item.endY;
      const scale = 1 - t * 0.84;
      const opacity = rawT > 0.78 ? Math.max(0, 1 - (rawT - 0.78) / 0.22) : 0.96;

      el.style.transform = `translate3d(${x - item.startSize / 2}px, ${
        y - item.startSize / 2
      }px, 0) scale(${scale})`;
      el.style.opacity = String(opacity);

      if (rawT < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onComplete();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [item, onComplete]);

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        width: `${item.startSize}px`,
        height: `${item.startSize}px`,
        zIndex: 80,
        pointerEvents: "none",
        willChange: "transform, opacity",
      }}
    >
      <img
        src={item.imageUrl}
        alt=""
        className="w-full h-full object-contain"
      />
    </div>
  );
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [cartPulse, setCartPulse] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastShowCartLink, setToastShowCartLink] = useState(false);
  const [flying, setFlying] = useState<FlyingArtifact | null>(null);

  const toastTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const showToast = useCallback((msg: string, showCartLink = false) => {
    setToastMessage(msg);
    setToastShowCartLink(showCartLink);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 4200);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
        setCartCount(data.cartCount ?? 0);
        setWishlistIds(data.wishlistIds ?? []);
      }
    } catch {
      // ignore network error on background refresh
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const triggerCartPulse = useCallback(() => {
    setCartPulse(true);
    setTimeout(() => setCartPulse(false), 380);
  }, []);

  const addToCart = useCallback(
    async (productId: string, quantity = 1, flyOptions?: FlyToCartOptions) => {
      // Strictly validate stock & confirm on server BEFORE playing any fly-to-bag animation
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });
      const data = await res.json();
      if (res.status === 401) {
        return { ok: false, error: data.error, requireLogin: true };
      }
      if (!res.ok) {
        showToast(data.error || "ไม่สามารถเพิ่มลงตะกร้าได้");
        return { ok: false, error: data.error };
      }

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const targetEl =
        typeof document !== "undefined"
          ? document.getElementById("nav-cart-target")
          : null;

      if (
        !prefersReduced &&
        flyOptions?.imageUrl &&
        flyOptions?.sourceRect &&
        targetEl
      ) {
        const targetRect = targetEl.getBoundingClientRect();
        const startSize = Math.min(180, Math.max(96, flyOptions.sourceRect.width * 0.45));
        setFlying({
          id: Date.now(),
          imageUrl: flyOptions.imageUrl,
          startX: flyOptions.sourceRect.left + flyOptions.sourceRect.width / 2,
          startY: flyOptions.sourceRect.top + flyOptions.sourceRect.height / 2,
          startSize,
          endX: targetRect.left + targetRect.width / 2,
          endY: targetRect.top + targetRect.height / 2,
        });
      } else {
        await refreshSession();
        triggerCartPulse();
        showToast(data.message || "เพิ่มรายการลงตะกร้าเรียบร้อยแล้ว", true);
      }

      return { ok: true };
    },
    [refreshSession, showToast, triggerCartPulse]
  );

  const handleFlyComplete = useCallback(async () => {
    setFlying(null);
    await refreshSession();
    triggerCartPulse();
    showToast("เพิ่มวัตถุสะสมลงตะกร้าเรียบร้อยแล้ว", true);
  }, [refreshSession, triggerCartPulse, showToast]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (res.status === 401) {
        return { ok: false, requireLogin: true };
      }
      if (!res.ok) {
        showToast(data.error || "เกิดข้อผิดพลาด");
        return { ok: false };
      }
      setWishlistIds((prev) =>
        data.saved
          ? Array.from(new Set([...prev, productId]))
          : prev.filter((id) => id !== productId)
      );
      showToast(data.saved ? "บันทึกในรายการโปรดแล้ว" : "นำออกจากรายการโปรดแล้ว");
      return { ok: true, saved: data.saved };
    },
    [showToast]
  );

  const logout = useCallback(async () => {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error("Logout failed");
    setUser(null);
    setCartCount(0);
    setWishlistIds([]);
    showToast("ออกจากระบบเรียบร้อยแล้ว");
  }, [showToast]);

  return (
    <StoreContext.Provider
      value={{
        user,
        loadingAuth,
        cartCount,
        cartPulse,
        wishlistIds,
        toastMessage,
        toastShowCartLink,
        showToast,
        refreshSession,
        addToCart,
        toggleWishlist,
        logout,
      }}
    >
      {children}

      {flying && (
        <FlyToCartAnimator
          key={flying.id}
          item={flying}
          onComplete={handleFlyComplete}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="notice fixed bottom-6 right-6 z-70 max-w-md bg-olive text-ivory border border-brass px-5 py-3.5 rounded-[5px] text-sm font-medium flex items-center gap-4"
        >
          <span>{toastMessage}</span>
          {toastShowCartLink && (
            <Link
              href="/cart"
              className="shrink-0 underline underline-offset-4 decoration-brass text-ivory font-semibold hover:text-beige"
            >
              ดูตะกร้า
            </Link>
          )}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
