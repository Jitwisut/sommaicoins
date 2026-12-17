"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "@/components/providers/StoreProvider";

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/account";
  const { refreshSession, showToast } = useStore();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถสมัครสมาชิกได้");
        return;
      }
      await refreshSession();
      showToast("สมัครสมาชิกเรียบร้อยแล้ว ยินดีต้อนรับสู่หอสะสม รัตนกาล");
      router.push(nextUrl);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14 lg:py-20">
      <div className="bg-surface border border-border rounded-[4px] p-7 sm:p-9 space-y-6">
        <div className="space-y-1.5 border-b border-border pb-5">
          <p className="archival-label text-xs font-semibold text-brass-dark">
            Collector Registration • ลงทะเบียนสมาชิก
          </p>
          <h1 className="text-2xl font-semibold text-charcoal">สมัครสมาชิกหอสะสม</h1>
          <p className="text-sm text-secondary">
            เพื่อบันทึกรายการโปรด จัดการที่อยู่จัดส่งนิรภัย และติดตามประวัติการสะสมของท่าน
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
            <label htmlFor="reg-name" className="block text-sm font-medium text-charcoal mb-1.5">
              ชื่อ-นามสกุล *
            </label>
            <input
              id="reg-name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-archival"
              placeholder="เช่น สมชาย วัฒนากูล"
            />
          </div>
          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-charcoal mb-1.5">
              อีเมล *
            </label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-phone" className="block text-sm font-medium text-charcoal mb-1.5">
              เบอร์โทรศัพท์
            </label>
            <input
              id="reg-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-archival"
              placeholder="08x-xxx-xxxx"
            />
          </div>
          <div>
            <label htmlFor="reg-pass" className="block text-sm font-medium text-charcoal mb-1.5">
              รหัสผ่าน (อย่างน้อย 8 ตัวอักษร) *
            </label>
            <input
              id="reg-pass"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-archival"
            />
          </div>
          <div>
            <label htmlFor="reg-confirm" className="block text-sm font-medium text-charcoal mb-1.5">
              ยืนยันรหัสผ่าน *
            </label>
            <input
              id="reg-confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input-archival"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? "กำลังลงทะเบียน..." : "ยืนยันการสมัครสมาชิก"}
          </button>
        </form>

        <div className="pt-4 border-t border-border text-sm text-secondary text-center">
          เป็นสมาชิกอยู่แล้ว?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(nextUrl)}`}
            className="text-charcoal font-semibold underline underline-offset-4 decoration-brass"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-20 text-center text-secondary">กำลังโหลด...</div>}>
      <RegisterFormInner />
    </Suspense>
  );
}
