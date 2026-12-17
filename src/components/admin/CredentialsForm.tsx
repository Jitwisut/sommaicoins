"use client";

import { useState, type FormEvent } from "react";

export function CredentialsForm({ email }: { email: string }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const newPassword = fields.get("newPassword");
    if (newPassword !== fields.get("confirmPassword"))
      return setError("รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน");
    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/admin/credentials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: fields.get("email"),
          currentPassword: fields.get("currentPassword"),
          newPassword,
        }),
      });
      if (!res.ok) {
        setError((await res.json()).error || "บันทึกไม่สำเร็จ");
        setSaving(false);
        return;
      }
      window.location.replace("/login?next=/admin");
    } catch {
      setError("เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 max-w-2xl bg-surface border border-border rounded-[4px] p-6 space-y-4">
      <h2 className="text-xl font-semibold text-charcoal pb-3 border-b border-border">บัญชีผู้ดูแลของฉัน</h2>
      <p className="text-sm text-secondary">เมื่อบันทึกแล้ว คุณจะออกจากระบบทุกอุปกรณ์และต้องเข้าสู่ระบบอีกครั้ง</p>
      <label className="block text-sm">
        อีเมลเข้าสู่ระบบ
        <input name="email" type="email" autoComplete="username" defaultValue={email} required maxLength={254} className="input-archival mt-1" />
      </label>
      {[
        ["currentPassword", "รหัสผ่านปัจจุบัน"],
        ["newPassword", "รหัสผ่านใหม่ (16–128 ตัวอักษร)"],
        ["confirmPassword", "ยืนยันรหัสผ่านใหม่"],
      ].map(([name, label]) => (
        <label key={name} className="block text-sm">
          {label}
          <input type="password" name={name} required maxLength={128}
            minLength={name === "currentPassword" ? 1 : 16}
            autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
            className="input-archival mt-1" />
        </label>
      ))}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <button className="btn-primary" disabled={saving} type="submit">
        {saving ? "กำลังบันทึก…" : "เปลี่ยนรหัสผ่านและออกจากระบบ"}
      </button>
    </form>
  );
}
