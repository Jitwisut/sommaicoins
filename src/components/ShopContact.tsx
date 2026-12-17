"use client";

import { createContext, useContext, useState } from "react";
import { Phone, Facebook, Copy, Check } from "lucide-react";
import { phoneHref } from "@/lib/contact";

const Contact = createContext({ phone: "", facebook: "" });
export function ContactProvider({
  value,
  children,
}: {
  value: { phone: string; facebook: string };
  children: React.ReactNode;
}) {
  return <Contact.Provider value={value}>{children}</Contact.Provider>;
}

export function ShopContact({
  code,
  compact = false,
  dark = false,
}: {
  code?: string;
  compact?: boolean;
  dark?: boolean;
}) {
  const { phone, facebook } = useContext(Contact);
  const [copied, setCopied] = useState("");
  const tel = phoneHref(phone);
  if (!tel && !facebook)
    return compact ? null : (
      <p className="text-sm text-muted">ขณะนี้ยังไม่เปิดรับการติดต่อ</p>
    );
  const link = dark
    ? "inline-flex items-center gap-2 min-h-10 hover:underline"
    : "btn-secondary px-3 flex-auto";
  return (
    <div className={compact ? "contents" : "space-y-3"}>
      {code && (
        <div className="flex flex-wrap gap-x-3 items-center text-sm">
          <span>
            สนใจชิ้นนี้ แจ้งรหัส{" "}
            <strong className="font-ui-en select-all">{code}</strong>
          </span>
          <button
            type="button"
            className="inline-flex items-center gap-1 min-h-9 text-seal cursor-pointer"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setCopied(code);
              } catch {
                setCopied("error");
              }
            }}
          >
            {copied === code ? (
              <>
                <Check size={15} />
                คัดลอกแล้ว
              </>
            ) : (
              <>
                <Copy size={15} />
                {copied === "error" ? "เลือกข้อความเพื่อคัดลอก" : "คัดลอกรหัส"}
              </>
            )}
          </button>
        </div>
      )}
      <div className={compact ? "contents" : "flex flex-wrap gap-2"}>
        {facebook && (
          <a
            href={facebook}
            target="_blank"
            rel="noopener noreferrer"
            className={dark ? link : "btn-primary flex-auto px-3"}
          >
            <Facebook size={17} aria-hidden="true" />{" "}
            {compact ? "Facebook" : "ทัก Facebook"}
          </a>
        )}
        {tel && (
          <a href={tel} className={link} aria-label={`โทร ${phone}`}>
            <Phone size={16} aria-hidden="true" />{" "}
            {compact && !dark ? "โทร" : phone}
          </a>
        )}
      </div>
    </div>
  );
}
