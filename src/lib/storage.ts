import {
  S3Client,
  GetObjectCommand,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "node:fs/promises";
import path from "node:path";

let client: S3Client | undefined;
function storage() {
  const { B2_ENDPOINT, B2_BUCKET, B2_KEY_ID, B2_APPLICATION_KEY } = process.env;
  if (
    !B2_ENDPOINT &&
    !process.env.VERCEL &&
    process.env.NODE_ENV !== "production"
  )
    return null;
  const region = B2_ENDPOINT?.match(
    /^https:\/\/s3\.([a-z0-9-]+)\.backblazeb2\.com\/?$/,
  )?.[1];
  if (!region || !B2_BUCKET || !B2_KEY_ID || !B2_APPLICATION_KEY)
    throw new Error("Incomplete B2 settings");
  client ??= new S3Client({
    endpoint: B2_ENDPOINT,
    region,
    forcePathStyle: true,
    credentials: {
      accessKeyId: B2_KEY_ID,
      secretAccessKey: B2_APPLICATION_KEY,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, Bucket: B2_BUCKET };
}
const local = (key: string) => path.join(process.cwd(), ".local-media", key);
export const types: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
  ".pdf": "application/pdf",
};

export async function putFile(Key: string, bytes: Buffer) {
  const s = storage();
  if (s) {
    await s.client.send(
      new PutObjectCommand({
        Bucket: s.Bucket,
        Key,
        Body: bytes,
        ContentType: types[path.extname(Key)] || "application/octet-stream",
        CacheControl: "private, no-store",
      }),
    );
  } else {
    await fs.mkdir(path.dirname(local(Key)), { recursive: true, mode: 0o700 });
    await fs.writeFile(local(Key), bytes, { mode: 0o600 });
  }
}

export async function readFile(Key: string) {
  const s = storage();
  if (!s) return fs.readFile(local(Key));
  const result = await s.client.send(
    new GetObjectCommand({ Bucket: s.Bucket, Key }),
  );
  if (!result.Body) throw new Error("Empty file");
  return Buffer.from(await result.Body.transformToByteArray());
}

export async function removePart(Key: string) {
  const s = storage();
  if (!s) return fs.unlink(local(Key));
  await s.client.send(new DeleteObjectCommand({ Bucket: s.Bucket, Key }));
}

export async function slipExists(
  url: string,
  userId: string,
  orderNumber: string,
) {
  const prefix = `/api/media/slips/${userId}_${orderNumber}_`;
  if (
    !url.startsWith(prefix) ||
    !/^[a-f0-9]{32}\.(png|jpe?g|webp)$/.test(url.slice(prefix.length))
  )
    return false;
  const Key = url.slice("/api/media/".length);
  const s = storage();
  try {
    if (s)
      await s.client.send(new HeadObjectCommand({ Bucket: s.Bucket, Key }));
    else await fs.access(local(Key));
    return true;
  } catch {
    return false;
  }
}

export async function mediaResponse(Key: string, privateSlip: boolean) {
  const s = storage();
  const headers = {
    "Cache-Control": privateSlip
      ? "private, no-store"
      : "public, max-age=86400",
    "Content-Type": types[path.extname(Key)],
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  };
  if (!s) return new Response(new Uint8Array(await readFile(Key)), { headers });
  const cmd = new GetObjectCommand({ Bucket: s.Bucket, Key });
  if (privateSlip) {
    const location = await getSignedUrl(s.client, cmd, { expiresIn: 60 });
    return new Response(null, {
      status: 302,
      headers: { ...headers, location },
    });
  }
  const result = await s.client.send(cmd);
  if (!result.Body) throw new Error("Empty file");
  return new Response(result.Body.transformToWebStream(), { headers });
}
