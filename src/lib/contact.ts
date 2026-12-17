export function phoneHref(raw: string) {
  const value = raw.trim().replace(/[ ()-]/g, "");
  return /^(?:0|\+66)[2-9]\d{7,8}$/.test(value) && value !== "020002465"
    ? "tel:" + value
    : "";
}

export function facebookLink(raw: string) {
  if (!raw.trim()) return "";
  try {
    const url = new URL(raw.trim());
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      ![
        "facebook.com",
        "www.facebook.com",
        "m.facebook.com",
        "fb.com",
        "www.fb.com",
        "m.me",
      ].includes(url.hostname) ||
      url.pathname === "/" ||
      /^\/(l\.php|login|sharer|dialog|redirect)(\/|$)/i.test(url.pathname)
    )
      return "";
    return url.href;
  } catch {
    return "";
  }
}
