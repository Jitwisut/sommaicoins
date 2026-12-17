import { getCurrentUser, isAdminRole } from "@/lib/auth";
import { mediaResponse } from "@/lib/storage";

export async function GET(
  _req: Request,
  context: { params: Promise<{ bucket: string; name: string }> },
) {
  const { bucket, name } = await context.params;
  const missing = () =>
    new Response(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  if (bucket === "slips") {
    if (
      !/^[a-z0-9]+_RK\d{6}-[A-F0-9]{6}_[a-f0-9]{32}\.(png|jpe?g|webp)$/.test(
        name,
      )
    )
      return missing();
    const viewer = await getCurrentUser();
    if (
      !viewer ||
      !(name.startsWith(viewer.id + "_") || isAdminRole(viewer.role))
    )
      return missing();
  } else if (
    !["products", "certificates", "models"].includes(bucket) ||
    !/^[a-f0-9]{32}\.(png|jpe?g|webp|pdf|glb|gltf)$/.test(name)
  )
    return missing();
  try {
    return await mediaResponse(bucket + "/" + name, bucket === "slips");
  } catch {
    return missing();
  }
}
