"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";

export function ContactInquiryForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSending(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: name,
          senderEmail: email,
          senderPhone: phone,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถส่งข้อความได้");
      } else {
        setSent(true);
      }
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="bg-beige border border-olive p-6 rounded-[4px] space-y-2">
        <div className="flex items-center gap-2 text-olive font-semibold">
          <Check className="w-5 h-5" />
          <span>ได้รับข้อความของท่านเรียบร้อยแล้ว</span>
        </div>
        <p className="text-sm text-secondary">
          ฝ่ายทะเบียนและภัณฑารักษ์จะติดต่อกลับตามช่องทางที่ท่านระบุภายในวันทำการ
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p className="text-sm text-danger bg-beige border border-danger px-4 py-2.5 rounded-[4px]">
          {error}
        </p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="about-name" className="block text-sm font-medium mb-1">
            ชื่อ-นามสกุล *
          </label>
          <input
            id="about-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-archival"
          />
        </div>
        <div>
          <label htmlFor="about-phone" className="block text-sm font-medium mb-1">
            เบอร์โทรศัพท์
          </label>
          <input
            id="about-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="input-archival"
          />
        </div>
      </div>
      <div>
        <label htmlFor="about-email" className="block text-sm font-medium mb-1">
          อีเมลติดต่อกลับ *
        </label>
        <input
          id="about-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-archival"
        />
      </div>
      <div>
        <label htmlFor="about-subject" className="block text-sm font-medium mb-1">
          หัวข้อ *
        </label>
        <input
          id="about-subject"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="เช่น นัดหมายตรวจชมวัตถุจริง หรือสอบถามเกี่ยวกับการรับประกัน"
          className="input-archival"
        />
      </div>
      <div>
        <label htmlFor="about-msg" className="block text-sm font-medium mb-1">
          รายละเอียด *
        </label>
        <textarea
          id="about-msg"
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="input-archival"
        />
      </div>
      <button type="submit" disabled={sending} className="btn-primary px-8">
        {sending ? "กำลังส่ง..." : "ส่งข้อความถึงหอสะสม"}
      </button>
    </form>
  );
}
