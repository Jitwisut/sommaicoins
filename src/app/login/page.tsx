"use client";

import React, { useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";

function LoginFormInner() {
  const router = useRouter();

  const { refreshSession, showToast } = useStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [opening, startTransition] = React.useTransition();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถเข้าสู่ระบบได้");
        return;
      }
      await refreshSession();
      showToast(`ยินดีต้อนรับคุณ ${data.user.fullName}`);
      startTransition(() => {
        router.replace("/admin");
        router.refresh();
      });
    } catch { setError("เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง"); } finally {
      setLoading(false);
    }
  };

  return (
    <div className="office-login max-w-md mx-auto px-4 py-14 lg:py-20">
      <div className="bg-surface border border-border rounded-[4px] p-7 sm:p-9 space-y-6">
        <div className="space-y-1.5 border-b border-border pb-5">
          <p className="archival-label text-xs font-semibold text-brass-dark">
            สำหรับผู้ดูแลร้าน
          </p>
          <h1 className="text-2xl font-semibold text-charcoal">เข้าสู่ระบบ</h1>
          <p className="text-sm text-secondary">
            เข้าสู่ระบบเพื่อจัดการสินค้าและช่องทางติดต่อร้าน
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="text-sm text-danger bg-beige border border-danger px-4 py-3 rounded-[4px]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-charcoal mb-1.5">
              อีเมล
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-archival"
              placeholder="name@example.com"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-charcoal mb-1.5">
              รหัสผ่าน
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-archival"
              placeholder="กรอกรหัสผ่านของท่าน"
            />
          </div>

          <button type="submit" disabled={loading || opening} className="btn-primary w-full mt-2">
            {opening ? "กำลังเปิดหลังบ้าน…" : loading ? "กำลังตรวจสอบ…" : "เข้าสู่ระบบ"}
          </button>
        </form>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-20 text-center text-secondary">กำลังโหลด...</div>}>
      <LoginFormInner />
    </Suspense>
  );
}
