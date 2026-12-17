export const partSize = 4 * 1024 * 1024;
export async function uploadFileParts(
  file: File,
  bucket: string,
  orderNumber = "",
) {
  const uploadId = crypto.randomUUID();
  const count = Math.max(1, Math.ceil(file.size / partSize));
  try {
    for (let index = 0; index < count; index++) {
      const fd = new FormData();
      fd.append("bucket", bucket);
      fd.append("orderNumber", orderNumber);
      fd.append("uploadId", uploadId);
      fd.append("index", String(index));
      fd.append("size", String(file.size));
      fd.append(
        "file",
        file.slice(index * partSize, (index + 1) * partSize),
        file.name,
      );
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok || index === count - 1) return { ok: res.ok, data };
    }
  } catch {
    /* non-JSON platform error or interrupted network */
  }
  return {
    ok: false,
    data: { error: "อัปโหลดไม่สำเร็จ กรุณาตรวจการเชื่อมต่อแล้วลองใหม่" },
  };
}
